// Terrain-specific experiment. Shares the established XR spatial panel, sky,
// Three.js pin, and session conventions, but not the sculpture grab runtime.
import {THREE,SpatialPanel} from './xr-lab.js?v=0.3';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createCloudSkyTexture} from './sky-texture.js';
import {buildGammaLandscape,evaluateGamma,travelAllowed} from './gamma-model.js?v=0.1';
import {horizontalForward,yawOf,terrainPlacement,scaleAbout,turnAbout,SURFACE_SCALES,SNAP_ANGLE,snapTurnInput,isDoubleSelection,planGlide,glideSample,markerRayHit,stickMoveInput,stickSpeed,surfaceStep,steeringInput,rampAxis,SMOOTH_TURN_SPEED} from './gamma-navigation.js?v=0.5';
const $=id=>document.getElementById(id);
const stage=$('stage'),enter=$('enter'),status=$('status'),canvasHint=$('hint');
const state={kind:'euler',quality:'high',color:'phase',ground:true,sky:'clouds',view:'overview',stats:false,magLines:false,phaseLines:false,seated:false,surfaceScale:1,travelMode:"hop",stickMove:true,turnMode:"smooth"};
const start={re:-7.709,im:5.4232};
const scene=new THREE.Scene();scene.background=new THREE.Color('#18232e');
scene.fog=new THREE.FogExp2('#2b3b4c',.022);
const camera=new THREE.PerspectiveCamera(48,1,.025,300);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local-floor');renderer.xr.setFramebufferScaleFactor(1);
stage.prepend(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);
controls.enableDamping=true;controls.dampingFactor=.12;controls.minDistance=2;controls.maxDistance=100;
const ambient=new THREE.AmbientLight(0xffffff,1.85),key=new THREE.DirectionalLight(0xffffff,1.5),fill=new THREE.DirectionalLight(0xb7c6d3,0);
key.position.set(-6,14,8);fill.position.set(8,7,-13);scene.add(ambient,key,fill);
const world=new THREE.Group();scene.add(world);
const ground=new THREE.Group();world.add(ground);
const plane=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.MeshBasicMaterial({color:0x293b49,side:THREE.DoubleSide}));
plane.rotation.x=-Math.PI/2;plane.position.y=-.20;ground.add(plane);
const grid=new THREE.GridHelper(80,80,0x506776,0x354b5d);
grid.position.y=-.195;grid.material.transparent=true;grid.material.opacity=.48;ground.add(grid);
const sky=new THREE.Mesh(new THREE.SphereGeometry(170,64,32),new THREE.MeshBasicMaterial({side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false}));
sky.renderOrder=-100;sky.frustumCulled=false;scene.add(sky);
// Gamma uses a completely hidden menu instead of the shared collapsed circle.
class TerrainPanel extends SpatialPanel {
 setCollapsed(collapsed){if(collapsed){this.mesh.visible=false;this.setHover(null);}else super.setCollapsed(false);}
}
const panel=new TerrainPanel();panel.texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());scene.add(panel.mesh);
const marker=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false,depthWrite:false}));
marker.visible=false;marker.renderOrder=10;scene.add(marker);
const raycaster=new THREE.Raycaster();raycaster.far=800;
const hoverRay=new THREE.Raycaster(),pointer=new THREE.Vector2();
const v=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const up=v(0,1,0),forward=v(0,0,-1),q=new THREE.Quaternion();
let landscape=null,selection=null,selectedLocal=null,buildMs=0,busy=false,session=null,supported=false,starting=false,ending=false,anchored=false;
let viewer=null,groundAt=start,groundYaw=-.8024,groundPitch=.3240,terrainYaw=0;
let frameCount=0,statsStart=0,callbackHz=0;
let lastTap=null,optionsSection='navigation',glide=null,travelMessage='';
let stickVelocity=0,turnVelocity=0,lastMotionTime=null;const desktopKeys=new Set();
const eulerPoles=[-8,-7,-6,-5,-4,-3,-2,-1,0];
const clamp=THREE.MathUtils.clamp;
const fmt=(n,d=3)=>Number.isFinite(n)?(Math.abs(n)<10**(-d-1)?0:n).toFixed(d):'—';
const valFmt=n=>Number.isFinite(n)&&n!==0&&(Math.abs(n)<.001||Math.abs(n)>=1e5)?n.toExponential(2):fmt(n);
const zText=(p,format=fmt)=>format(p.re)+' '+(p.im>=0?'+':'−')+' '+format(Math.abs(p.im))+'i';
function statusText(s){status.textContent=s;}
function validSelection(){return travelAllowed(selection);}
function clearSelection(){travelMessage='';selection=null;selectedLocal=null;marker.visible=false;lastTap=null;}
function updateMarker(){
 if(!selectedLocal){marker.visible=false;return;}
 world.updateMatrixWorld(true);marker.position.copy(world.localToWorld(selectedLocal.clone()));
 sizeMarker();
 marker.visible=true;marker.updateMatrixWorld(true);
}
function sizeMarker(){
 const size=renderer.xr.isPresenting?(state.view==='overview'?.022:clamp((viewer?.pos.distanceTo(marker.position)||0)*.012,.065,.10*state.surfaceScale)):.07;
 marker.scale.setScalar(size);marker.updateMatrixWorld(true);
}
function sync(){
 for(const [id,on] of Object.entries({euler:state.kind==='euler',hadamard:state.kind==='hadamard',phase:state.color==='phase',stone:state.color==='stone',overview:state.view==='overview',surface:state.view==='surface',
 'ground-toggle':state.ground,'sky-toggle':state.sky==='clouds','mesh-toggle':state.quality==='high','stats-toggle':state.stats,'mag-lines':state.magLines,'phase-lines':state.phaseLines,standing:!state.seated,seated:state.seated,'scale-1':state.surfaceScale===1,'scale-2':state.surfaceScale===2,'scale-4':state.surfaceScale===4,'scale-8':state.surfaceScale===8,'scale-16':state.surfaceScale===16,'travel-hop':state.travelMode==='hop','travel-glide':state.travelMode==='glide','stick-on':state.stickMove,'stick-off':!state.stickMove,'turn-smooth':state.turnMode==='smooth','turn-snap':state.turnMode==='snap'})){
  $(id).setAttribute('aria-pressed',String(on));
 }
 $('ground-toggle').textContent='Plane: '+(state.ground?'On':'Off');
 $('sky-toggle').textContent='Sky: '+(state.sky==='clouds'?'Clouds':'Plain');
 $('mesh-toggle').textContent='Mesh: '+(state.quality==='high'?'High':'Standard');
 $('stats-toggle').textContent='Diagnostics: '+(state.stats?'On':'Off');
 $('travel').disabled=busy||!validSelection();
 $('travel').textContent=glide?'Stop travel':'Go to point';
 $('turn-controls').hidden=!state.seated||state.view!=='surface';
 $('scale-note').textContent=state.surfaceScale+' m per mathematical unit'+(state.view==='overview'?' · applies on surface':'');
 $('euler').disabled=$('hadamard').disabled=$('mesh-toggle').disabled=$('mag-lines').disabled=$('phase-lines').disabled=busy;
 $('legend').hidden=state.color!=='phase';
 $('function-note').textContent=state.kind==='euler'?'Euler Γ: pole tips fade above height 15.':'Hadamard H is entire; high wings fade for display.';
 $('readout').textContent=selection?'z = '+zText(selection)+'\n'+(state.kind==='euler'?'Γ':'H')+' ≈ '+zText({re:selection.real,im:selection.imag},valFmt)+'\nMagnitude '+valFmt(selection.magnitude)+' · phase '+fmt(selection.phase)+' rad':'Select a point on the surface to inspect it.';
 $('travel-note').textContent=travelMessage||(selection&&!validSelection()?'Travel unavailable at high or boundary points.':'');
 canvasHint.textContent=state.view==='overview'?'Drag to orbit · Scroll/pinch to zoom · Double-click to travel':glide?'Gliding · Click to stop':'Drag to look · '+(state.stickMove?'W/S move · ':'')+(state.seated?'A/D turn · ':'')+'Double-click to '+(state.travelMode==='glide'?'glide':'travel');
 $('stats').hidden=!state.stats;
 updateStatsText();panel.redraw();
}
function updateStatsText(){
 $('stats').textContent=(landscape?landscape.triangles.toLocaleString():'—')+' mesh triangles · '+(landscape?landscape.contourSegments().toLocaleString():'—')+' contour segments · '+(callbackHz?Math.round(callbackHz):'—')+' callbacks/s · build '+Math.round(buildMs)+' ms';
}
function environment(){
 ground.visible=state.ground;sky.visible=state.sky==='clouds';
 if(sky.visible&&!sky.material.map){sky.material.map=createCloudSkyTexture();sky.material.needsUpdate=true;}
 scene.fog.color.set(sky.visible?'#2b3b4c':'#18232e');sync();
}
function setColor(mode){
 state.color=mode;landscape?.setColorMode(mode);
 ambient.intensity=mode==='phase'?1.85:.78;key.intensity=mode==='phase'?1.5:2.4;fill.intensity=mode==='phase'?0:.55;sync();
}
function actualPoint(p){return evaluateGamma(state.kind,p.re,p.im);}
function updateDesktopView(resetLook=true){
 world.position.set(0,0,0);world.quaternion.identity();world.scale.setScalar(1);
 camera.far=300;sky.scale.setScalar(1);camera.up.copy(up);camera.fov=state.view==='overview'?48:70;camera.updateProjectionMatrix();
 controls.enabled=state.view==='overview';scene.fog.density=state.view==='overview'?.014:.022;
 if(state.view==='overview'){
  camera.position.set(-22,26,22);controls.target.set(-2.05,8,0);controls.update();
 }else{
  const p=actualPoint(groundAt);
  camera.position.set(p.re,Math.min(15,p.magnitude)+.65/state.surfaceScale,p.im);
  if(resetLook){groundYaw=-.8024;groundPitch=.324;}
  lookGround();
 }
 world.updateMatrixWorld(true);updateMarker();sync();
}
function lookGround(){
 const cp=Math.cos(groundPitch);
 camera.lookAt(camera.position.clone().add(v(cp*Math.cos(groundYaw),Math.sin(groundPitch),cp*Math.sin(groundYaw))));
}
function readViewer(frame){
 const ref=renderer.xr.getReferenceSpace(),p=ref&&frame?.getViewerPose(ref);
 if(!p)return null;
 const a=p.transform.position,b=p.transform.orientation;
 return {pos:v(a.x,a.y,a.z),quat:new THREE.Quaternion(b.x,b.y,b.z,b.w)};
}
function placeMenu(centered=true){
 if(!viewer)return;
 const d=horizontalForward(viewer),right=d.clone().cross(up).normalize();
 panel.mesh.position.copy(viewer.pos).addScaledVector(d,1.55).addScaledVector(right,centered?0:.47);
 panel.mesh.position.y=viewer.pos.y-.12;
 panel.mesh.quaternion.setFromAxisAngle(up,yawOf(d));
 panel.mesh.visible=true;panel.setHover(null);
}
function updateXRView(align=false){
 if(!viewer)return;
 const direction=horizontalForward(viewer);
 // Align the entry view with the original mobile start direction (+Re, -Im).
 // Subsequent selected-point travel keeps the terrain orientation fixed.
 if(align)terrainYaw=yawOf(direction)+Math.PI/4;
 scene.fog.density=.022/(state.view==='surface'?state.surfaceScale:1);
 sky.scale.setScalar(state.view==='surface'?Math.max(1,state.surfaceScale/4):1);
 applyPlacement(terrainPlacement(viewer,state.view,terrainYaw,actualPoint(groundAt),state.surfaceScale));
 sync();
}
function setView(mode,p=start){
 stopGlide();resetStick();travelMessage='';lastTap=null;state.view=mode;groundAt=p;
 if(renderer.xr.isPresenting){if(anchored)updateXRView(mode==='overview'||p===start);}
 else updateDesktopView(p===start);
}
function placementNow(){return {position:world.position,quaternion:world.quaternion,scale:world.scale.x};}
function applyPlacement(p){
 world.position.copy(p.position);world.quaternion.copy(p.quaternion);world.scale.setScalar(p.scale);
 world.updateMatrixWorld(true);updateMarker();
}
function setSeated(seated){
 stopGlide();resetStick();state.seated=seated;lastTap=null;
 for(const c of controllers)c.turnLatched=true;
 sync();
}
function setScale(scale){
 if(!SURFACE_SCALES.includes(scale)||scale===state.surfaceScale)return;
 stopGlide();resetStick();state.surfaceScale=scale;lastTap=null;
 if(state.view==='surface'){
  if(renderer.xr.isPresenting&&anchored&&viewer){
   applyPlacement(scaleAbout(placementNow(),v(viewer.pos.x,0,viewer.pos.z),scale));scene.fog.density=.022/scale;sky.scale.setScalar(Math.max(1,scale/4));
  }else if(!renderer.xr.isPresenting)updateDesktopView(false);
 }
 sync();
}
function turnBy(delta){
 if(!state.seated||state.view!=='surface'||!delta)return;
 if(renderer.xr.isPresenting&&anchored&&viewer){
  // Inverse view rotation: turn the world about the viewer's own vertical axis.
  applyPlacement(turnAbout(placementNow(),viewer.pos,delta));terrainYaw+=delta;sky.rotation.y+=delta;
 }else if(!renderer.xr.isPresenting){groundYaw+=delta;lookGround();}
}
function turnView(direction){
 if(!state.seated||state.view!=='surface')return;
 stopGlide();resetStick();lastTap=null;turnBy(direction*SNAP_ANGLE);
}
function setTurnMode(mode){
 stopGlide();resetStick();state.turnMode=mode;lastTap=null;
 for(const c of controllers)c.turnLatched=true;
 sync();
}
function setTravelMode(mode){
 stopGlide();resetStick();travelMessage='';state.travelMode=mode;lastTap=null;sync();
}
function resetStick(){
 stickVelocity=turnVelocity=0;desktopKeys.clear();
 for(const c of controllers)c.moveReady=false;
}
function setStickMove(enabled){
 resetStick();state.stickMove=enabled;travelMessage='';lastTap=null;sync();
}
function stopGlide(message=''){
 if(!glide)return false;
 glide=null;lastTap=null;travelMessage=message;sync();return true;
}
function travel(){
 if(stopGlide('Travel stopped.'))return;
 if(busy||!validSelection())return;
 resetStick();const target={re:selection.re,im:selection.im};
 if(state.travelMode==='hop'||state.view!=='surface'){
  setView('surface',target);return;
 }
 const xr=renderer.xr.isPresenting;
 if(xr&&(!viewer||!anchored))return;
 const local=xr?world.worldToLocal(v(viewer.pos.x,0,viewer.pos.z)):camera.position.clone().sub(v(0,.65/state.surfaceScale,0));
 const plan=planGlide({re:local.x,im:local.z,height:local.y},selection,state.surfaceScale,
  (re,im)=>actualPoint({re,im}),travelAllowed,state.kind==='euler'?eulerPoles:[]);
 if(!plan){
  travelMessage='Glide blocked or too short. Use Hop or choose another point.';sync();return;
 }
 glide={plan,elapsed:0,lastTime:null,point:plan.nodes[0].p.clone(),xr};
 lastTap=null;travelMessage='Gliding. Trigger or grip to stop.';
 if(xr){panel.mesh.visible=false;panel.setHover(null);}
 sync();
}
function advanceGlide(time){
 if(!glide)return;
 const g=glide;
 if(g.lastTime===null){g.lastTime=time;return;}
 // Do not catch up with a big movement after a slow or suspended frame.
 g.elapsed+=clamp((time-g.lastTime)/1000,0,.05);g.lastTime=time;
 const next=glideSample(g.plan,g.elapsed);
 if(!next){stopGlide('Glide blocked. Choose Hop or another point.');return;}
 if(g.xr){
  // Move the terrain incrementally; never replace real tracked head motion.
  const delta=g.point.clone().sub(next).multiplyScalar(world.scale.x).applyQuaternion(world.quaternion);
  world.position.add(delta);world.updateMatrixWorld(true);updateMarker();
 }else{
  camera.position.copy(next).add(v(0,.65/state.surfaceScale,0));lookGround();
 }
 g.point.copy(next);groundAt={re:next.x,im:next.z};
 if(g.elapsed>=g.plan.duration)stopGlide('Arrived.');
}
function updateStick(time,tracked){
 const dt=lastMotionTime===null?0:clamp((time-lastMotionTime)/1000,0,.05);lastMotionTime=time;
 const xr=renderer.xr.isPresenting;
 const canMove=state.stickMove,canTurn=state.seated&&state.turnMode==='smooth';
 if((!canMove&&!canTurn)||state.view!=='surface'||busy||ending||(xr&&(!tracked||!anchored||panel.mesh.visible))){
  resetStick();return;
 }
 let amount=0,turn=0;
 if(xr){
  for(const c of controllers){
   if(!c.connected)continue;
   let move=0,steer=0;
   if(canTurn){
    const input=steeringInput(c.source?.gamepad,c.moveReady);c.moveReady=input.ready;
    move=canMove?input.move:0;steer=input.turn;
   }else{
    const input=stickMoveInput(c.source?.gamepad,c.moveReady);c.moveReady=input.ready;
    move=canMove?input.amount:0;
   }
   // Choose a coherent vector from one controller, not conflicting hands.
   if(Math.hypot(move,steer)>Math.hypot(amount,turn)){amount=move;turn=steer;}
  }
 }else{
  if(canMove)amount=(desktopKeys.has('w')?1:0)-(desktopKeys.has('s')?1:0);
  if(canTurn)turn=(desktopKeys.has('d')?1:0)-(desktopKeys.has('a')?1:0);
 }
 if(!amount&&!turn){stickVelocity=turnVelocity=0;return;}
 if(!dt)return;
 stopGlide();lastTap=null;
 const maxSpeed=stickSpeed(state.surfaceScale);
 stickVelocity=rampAxis(stickVelocity,amount*maxSpeed,maxSpeed,dt);
 turnVelocity=rampAxis(turnVelocity,turn*SMOOTH_TURN_SPEED,SMOOTH_TURN_SPEED,dt);
 // Turn about the tracked viewer first, then move along the newly rotated
 // horizontal heading; turning alone never slides the point underfoot.
 if(turnVelocity)turnBy(turnVelocity*dt);
 if(!stickVelocity)return;
 const local=xr?world.worldToLocal(v(viewer.pos.x,0,viewer.pos.z)):camera.position.clone().sub(v(0,.65/state.surfaceScale,0));
 const direction=xr?horizontalForward(viewer).applyQuaternion(world.quaternion.clone().invert()):v(Math.cos(groundYaw),0,Math.sin(groundYaw));
 const sign=Math.sign(stickVelocity);
 const next=surfaceStep({re:local.x,im:local.z,height:local.y},{re:sign*direction.x,im:sign*direction.z},
  Math.abs(stickVelocity)*dt,state.surfaceScale,(re,im)=>actualPoint({re,im}),travelAllowed,state.kind==='euler'?eulerPoles:[]);
 if(!next){
  stickVelocity=0;
  if(travelMessage!=='Movement blocked. Try Hop or another direction.'){
   travelMessage='Movement blocked. Try Hop or another direction.';sync();
  }
  return;
 }
 if(travelMessage){travelMessage='';sync();}
 if(xr){
  world.position.add(local.clone().sub(v(next.re,next.height,next.im)).multiplyScalar(world.scale.x).applyQuaternion(world.quaternion));
  world.updateMatrixWorld(true);updateMarker();
 }else{camera.position.set(next.re,next.height+.65/state.surfaceScale,next.im);lookGround();}
 groundAt={re:next.re,im:next.im};
}
function changeMesh(kind,quality){
 if(busy||(kind===state.kind&&quality===state.quality&&landscape))return;
 stopGlide();resetStick();busy=true;sync();statusText('Building landscape…');panel.redraw();
 // Allow the loading indication to be rendered before the synchronous build.
 setTimeout(()=>{
  try{
   const t=performance.now(),next=buildGammaLandscape(kind,quality),kindChanged=kind!==state.kind;
   next.setContour('mag',state.magLines);next.setContour('phase',state.phaseLines);buildMs=performance.now()-t;
   if(landscape){world.remove(landscape.group);landscape.dispose();}
   landscape=next;world.add(landscape.group);state.kind=kind;state.quality=quality;
   clearSelection();landscape.setColorMode(state.color);
   if(state.view==='surface'&&!travelAllowed(actualPoint(groundAt)))groundAt=start;
   if(kindChanged&&state.view==='surface'){
    if(renderer.xr.isPresenting){if(anchored)updateXRView(false);}
    else updateDesktopView(false);
   }
   statusText(session?'Immersive session active.':supported?'Immersive VR available.':'Desktop preview available.');
  }catch(e){console.error(e);statusText('Terrain build failed: '+e.message);}
  finally{busy=false;sync();}
 },40);
}
function toggleContour(type){
 if(busy||!landscape)return;
 stopGlide();resetStick();const name=type==='mag'?'magLines':'phaseLines';state[name]=!state[name];
 busy=true;sync();
 setTimeout(()=>{
  try{landscape.setContour(type,state[name]);}
  catch(e){state[name]=false;statusText('Contour error: '+e.message);}
  finally{busy=false;sync();}
 },40);
}
function inspect(ray,source){
 if(!landscape||busy){lastTap=null;return;}
 travelMessage='';
 const time=performance.now();
 // Second activation uses the marker's pointing cone, not its exact
 // rendered triangles. This is important on large, distant landscapes.
 const scale=renderer.xr.isPresenting?world.scale.x:1;
 if(marker.visible&&validSelection()&&markerRayHit(ray.ray,marker.position,marker.scale.x,scale,ray.far)){
  const next={source,time,point:marker.position.clone(),distance:ray.ray.origin.distanceTo(marker.position)};
  if(isDoubleSelection(lastTap,next,true,scale)){lastTap=null;travel();return;}
 }
 // A first activation on the visible marker remains an ordinary inspection.
 const sphereHit=marker.visible&&ray.intersectObject(marker,false)[0];
 if(sphereHit&&selection){
  const next={source,time,point:marker.position.clone(),distance:sphereHit.distance};
  if(validSelection()&&isDoubleSelection(lastTap,next,true,scale)){lastTap=null;travel();return;}
  lastTap=next;return;
 }
 world.updateMatrixWorld(true);
 const hits=ray.intersectObjects(landscape.surfaces.map(s=>s.mesh),false);
 for(const hit of hits){
  const local=world.worldToLocal(hit.point.clone());
  if(local.y>=24.5)continue;
  const p=actualPoint({re:local.x,im:local.z});
  if(!Number.isFinite(p.magnitude)||p.magnitude>=25)continue;
  const next={source,time,point:hit.point.clone(),distance:hit.distance};
  if(validSelection()&&travelAllowed(p)&&isDoubleSelection(lastTap,next,false,scale)){lastTap=null;travel();return;}
  selection=p;selectedLocal=local;lastTap=next;updateMarker();sync();return;
 }
 lastTap=null;
}
panel.configure(p=>{
 p.text('Gamma landscape',54,59,50,'#f1f8fa',700);
 const row=(id1,label1,id2,label2,y,a,b,active1,active2,disabled=false)=>{
  p.button(id1,label1,54,y,445,86,a,{active:active1,disabled});
  p.button(id2,label2,525,y,445,86,b,{active:active2,disabled});
 };
 row('euler','Euler Γ','hadamard','Hadamard H',128,()=>changeMesh('euler',state.quality),()=>changeMesh('hadamard',state.quality),state.kind==='euler',state.kind==='hadamard',busy);
 row('phase','Phase color','stone','Stone',232,()=>setColor('phase'),()=>setColor('stone'),state.color==='phase',state.color==='stone');
 row('overview','Overview','surface','Start on surface',336,()=>setView('overview'),()=>setView('surface'),state.view==='overview',state.view==='surface');
 p.text(busy?'Building mesh…':selection?'z = '+zText(selection):'Point at terrain and trigger',54,480,40,'#a9ede4',600);
 if(selection){
  p.text((state.kind==='euler'?'Γ':'H')+' ≈ '+zText({re:selection.real,im:selection.imag},valFmt),54,535,36);
  p.text('|value| '+valFmt(selection.magnitude)+'   ·   arg '+fmt(selection.phase),54,585,36);
 }
 if(state.seated&&state.view==='surface'){
  p.button('turn-left','← 30°',54,650,190,90,()=>turnView(-1));
  p.button('travel',glide?'Stop travel':'Go to point',260,650,504,90,travel,{disabled:busy||!validSelection()});
  p.button('turn-right','30° →',780,650,190,90,()=>turnView(1));
 }else p.button('travel',glide?'Stop travel':'Go to point',54,650,916,90,travel,{disabled:busy||!validSelection()});
 row('mag-lines','Magnitude lines','phase-lines','Phase lines',750,()=>toggleContour('mag'),()=>toggleContour('phase'),state.magLines,state.phaseLines,busy);
 p.text(travelMessage.startsWith('Glide blocked')?'Glide blocked; choose Hop or another point.':travelMessage||(selection&&!validSelection()?'High or edge point; choose another.':(state.stickMove?'Grip: menu · Stick ↑↓ · Double trigger: travel':'Grip: menu · Double trigger: travel')),54,869,30,'#bdd4db');
});
panel.configureOptions(p=>{
 p.text('Options',54,59,50,'#f1f8fa',700);
 p.button('navigation-options','Navigation',54,108,445,75,()=>{optionsSection='navigation';panel.redraw();},{active:optionsSection==='navigation'});
 p.button('display-options','Display',525,108,445,75,()=>{optionsSection='display';panel.redraw();},{active:optionsSection==='display'});
 if(optionsSection==='navigation'){
  p.text('Exploration posture',54,214,34,'#e6f4f4',600);
  p.button('standing','Standing',54,242,445,64,()=>setSeated(false),{active:!state.seated});
  p.button('seated','Seated',525,242,445,64,()=>setSeated(true),{active:state.seated});
  p.text('Relative landscape size · '+state.surfaceScale+' m/unit',54,334,34,'#e6f4f4',600);
  for(const [i,scale] of SURFACE_SCALES.entries()){
   p.button('scale-'+scale,scale+'×',54+i*185,362,176,64,()=>setScale(scale),{active:state.surfaceScale===scale});
  }
  p.text('Double-trigger travel',54,454,34,'#e6f4f4',600);
  p.button('travel-hop','Hop',54,482,445,64,()=>setTravelMode('hop'),{active:state.travelMode==='hop'});
  p.button('travel-glide','Glide',525,482,445,64,()=>setTravelMode('glide'),{active:state.travelMode==='glide'});
  p.text('Thumbstick movement',54,574,34,'#e6f4f4',600);
  p.button('stick-on','On',54,602,445,64,()=>setStickMove(true),{active:state.stickMove});
  p.button('stick-off','Off',525,602,445,64,()=>setStickMove(false),{active:!state.stickMove});
  p.text('Seated rotation',54,694,34,'#e6f4f4',600);
  p.button('turn-smooth','Smooth',54,722,445,64,()=>setTurnMode('smooth'),{active:state.turnMode==='smooth'});
  p.button('turn-snap','30° snap',525,722,445,64,()=>setTurnMode('snap'),{active:state.turnMode==='snap'});
  p.text(state.seated&&state.turnMode==='smooth'?'Hide menu; stick ↑↓ move, ←→ turn together.':state.seated?'Hide menu to move; left/right: 30° turns.':'Hide menu; stick ↑↓ to move, turn physically.',54,837,31,'#bdd4db');
  p.text('Release stick to stop · Grip: show/hide menu.',54,875,29,'#bdd4db');
 }else{
  const pair=(label,y,a,b,active,fn,off=false)=>{
   p.text(label,54,y+40,34,'#e6f4f4',600);
   p.button(label+'-a',a,400,y,270,80,()=>fn(true),{active,disabled:off});
   p.button(label+'-b',b,686,y,284,80,()=>fn(false),{active:!active,disabled:off});
  };
  pair('Coordinate plane',220,'On','Off',state.ground,a=>{state.ground=a;environment();});
  pair('Sky',335,'Clouds','Plain',state.sky==='clouds',a=>{state.sky=a?'clouds':'plain';environment();});
  pair('Mesh detail',450,'High','Standard',state.quality==='high',a=>changeMesh(state.kind,a?'high':'standard'),busy);
  pair('Diagnostics',565,'On','Off',state.stats,a=>{state.stats=a;sync();});
  if(state.stats){
   p.text((landscape?landscape.triangles.toLocaleString():'—')+' triangles · '+(landscape?landscape.contourSegments().toLocaleString():'—')+' lines',54,755,34,'#bdd4db');
   p.text((callbackHz?Math.round(callbackHz):'—')+' callbacks/s · build '+Math.round(buildMs)+' ms',54,802,36,'#bdd4db');
  }else p.text('High is the default; Standard is available.',54,775,34,'#bdd4db');
 }
});
panel.onExit=exitVR;
const controllers=[];
for(let i=0;i<2;i++){
 const ray=renderer.xr.getController(i),grip=renderer.xr.getControllerGrip(i);
 const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([v(0,0,-.025),v(0,0,-1)]),new THREE.LineBasicMaterial({color:0x9fefe5,transparent:true,opacity:.72}));
 ray.add(line);grip.add(new THREE.Mesh(new THREE.SphereGeometry(.027,32,24),new THREE.MeshStandardMaterial({color:0xa3c9d8})));
 scene.add(ray,grip);const c={ray,grip,line,connected:false,source:null,turnLatched:true,moveReady:false};controllers.push(c);
 ray.addEventListener('connected',e=>{c.connected=true;c.source=e.data;c.turnLatched=true;c.moveReady=false;});
 ray.addEventListener('disconnected',()=>{c.connected=false;c.source=null;c.turnLatched=true;c.moveReady=false;stickVelocity=turnVelocity=0;if(lastTap?.source===c)lastTap=null;});
 ray.addEventListener('squeezestart',()=>{if(anchored){
  stopGlide('Travel stopped.');resetStick();lastTap=null;
  if(panel.mesh.visible){panel.mesh.visible=false;panel.setHover(null);}
  else{panel.setCollapsed(false);placeMenu();panel.redraw();}
 }});
 ray.addEventListener('selectstart',()=>{
  if(!anchored)return;
  resetStick();if(stopGlide('Travel stopped.'))return;
  setRay(raycaster,c);
  const hit=panel.mesh.visible?raycaster.intersectObject(panel.mesh,false)[0]:null;
  if(hit){lastTap=null;panel.hit(hit.uv)?.action();panel.redraw();}else inspect(raycaster,c);
 });
}
function setRay(r,c){
 c.ray.updateWorldMatrix(true,false);
 c.ray.getWorldQuaternion(q);r.set(c.ray.getWorldPosition(v()),forward.clone().applyQuaternion(q).normalize());
}
function updateSnapTurns(){
 if(state.turnMode!=='snap'||!state.seated||state.view!=='surface'||busy||ending)return;
 let direction=0;
 for(const c of controllers){
  if(!c.connected)continue;
  const gp=c.source?.gamepad;
  if(state.stickMove&&gp?.mapping==='xr-standard'&&gp.axes.length>=4&&Math.abs(gp.axes[3])>Math.abs(gp.axes[2])){if(Math.abs(gp.axes[2])>.35)c.turnLatched=true;continue;}
  const step=snapTurnInput(gp,c.turnLatched);c.turnLatched=step.latched;
  if(!direction&&step.direction)direction=step.direction;
 }
 if(direction&&state.seated&&state.view==='surface')turnView(direction);
}
function updateRays(){
 let hover=null;
 for(const c of controllers){
  c.line.visible=c.connected&&c.ray.visible;if(!c.line.visible)continue;
  setRay(hoverRay,c);const hit=panel.mesh.visible?hoverRay.intersectObject(panel.mesh,false)[0]:null;
  c.line.scale.z=hit?Math.max(.05,hit.distance):state.view==='overview'?3:12*state.surfaceScale;
  const b=hit&&panel.hit(hit.uv);c.line.material.color.set(b?0xc4fff2:0x9fefe5);if(b)hover=b.id;
 }
 panel.setHover(hover);
}
let pointerDown=null;
const canvas=renderer.domElement;
canvas.tabIndex=0;canvas.setAttribute('aria-label','Interactive Gamma landscape; click and use W/S to move, A/D to turn in seated mode.');
canvas.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();
 if(renderer.xr.isPresenting||state.view!=='surface')return;
 if(state.stickMove&&(k==='w'||k==='s')){e.preventDefault();desktopKeys.add(k);}
 if(state.seated&&(k==='a'||k==='d')){
  e.preventDefault();
  if(state.turnMode==='smooth')desktopKeys.add(k);
  else if(!e.repeat)turnView(k==='d'?1:-1);
 }
});
window.addEventListener('keyup',e=>desktopKeys.delete(e.key.toLowerCase()));
canvas.addEventListener('blur',()=>{desktopKeys.clear();stickVelocity=turnVelocity=0;});
window.addEventListener('blur',()=>{desktopKeys.clear();stickVelocity=turnVelocity=0;});
canvas.addEventListener('pointerdown',e=>{
 if(renderer.xr.isPresenting||e.button!==0)return;
 canvas.focus({preventScroll:true});desktopKeys.clear();stickVelocity=turnVelocity=0;
 if(stopGlide('Travel stopped.')){pointerDown=null;return;}
 if(pointerDown){pointerDown.drag=true;lastTap=null;return;}
 pointerDown={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,drag:false};
});
canvas.addEventListener('pointermove',e=>{
 if(pointerDown?.id!==e.pointerId)return;
 const p=pointerDown;if(Math.hypot(e.clientX-p.x,e.clientY-p.y)>5){p.drag=true;lastTap=null;}
 if(state.view==='surface'&&p.drag){
  groundYaw-=(e.clientX-p.lastX)*.0045;
  groundPitch=clamp(groundPitch+(e.clientY-p.lastY)*.0045,-1.48,1.48);lookGround();
 }
 p.lastX=e.clientX;p.lastY=e.clientY;
});
canvas.addEventListener('pointerup',e=>{
 if(pointerDown?.id!==e.pointerId)return;
 const p=pointerDown;pointerDown=null;
 if(p.drag||Math.hypot(e.clientX-p.x,e.clientY-p.y)>5){lastTap=null;return;}
 const r=canvas.getBoundingClientRect();pointer.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);
 raycaster.setFromCamera(pointer,camera);inspect(raycaster,'desktop:'+e.pointerType);
});
canvas.addEventListener('pointercancel',()=>{pointerDown=null;lastTap=null;});
canvas.addEventListener('pointerleave',()=>{if(state.view==='surface')pointerDown=null;});
$('euler').onclick=()=>changeMesh('euler',state.quality);$('hadamard').onclick=()=>changeMesh('hadamard',state.quality);
$('mag-lines').onclick=()=>toggleContour('mag');$('phase-lines').onclick=()=>toggleContour('phase');
$('phase').onclick=()=>setColor('phase');$('stone').onclick=()=>setColor('stone');
$('overview').onclick=()=>setView('overview');$('surface').onclick=()=>setView('surface');$('travel').onclick=travel;
$('standing').onclick=()=>setSeated(false);$('seated').onclick=()=>setSeated(true);
for(const scale of SURFACE_SCALES)$('scale-'+scale).onclick=()=>setScale(scale);
$('turn-smooth').onclick=()=>setTurnMode('smooth');$('turn-snap').onclick=()=>setTurnMode('snap');
$('stick-on').onclick=()=>setStickMove(true);$('stick-off').onclick=()=>setStickMove(false);
$('travel-hop').onclick=()=>setTravelMode('hop');$('travel-glide').onclick=()=>setTravelMode('glide');
$('turn-left').onclick=()=>turnView(-1);$('turn-right').onclick=()=>turnView(1);
$('ground-toggle').onclick=()=>{state.ground=!state.ground;environment();};
$('sky-toggle').onclick=()=>{state.sky=state.sky==='clouds'?'plain':'clouds';environment();};
$('mesh-toggle').onclick=()=>changeMesh(state.kind,state.quality==='high'?'standard':'high');
$('stats-toggle').onclick=()=>{state.stats=!state.stats;sync();};
function resize(){
 if(renderer.xr.isPresenting)return;
 const w=stage.clientWidth,h=stage.clientHeight;if(w<2||h<2)return;
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);
async function checkSupport(){
 if(!window.isSecureContext){enter.textContent='HTTPS required';statusText('Secure HTTPS required for immersive VR.');return;}
 try{supported=!!navigator.xr&&await navigator.xr.isSessionSupported('immersive-vr');}catch(e){console.warn(e);}
 enter.disabled=!supported;enter.textContent=supported?'Enter VR':'VR unavailable';
 statusText(supported?'Immersive VR available.':'Immersive VR unavailable here; desktop preview available.');
}
async function exitVR(){
 if(!session||ending)return;
 ending=true;resetStick();panel.exitPending=true;panel.exitLabel='Exiting…';panel.redraw();
 try{await session.end();}catch(e){ending=false;panel.exitPending=false;panel.exitLabel='Exit failed · retry';panel.redraw();statusText(e.message);}
}
function restore(){
 stopGlide();resetStick();lastMotionTime=null;travelMessage='';session=null;starting=ending=anchored=false;viewer=null;lastTap=null;sky.rotation.y=0;panel.mesh.visible=false;panel.exitPending=false;panel.exitLabel='Exit to browser';
 panel.setCollapsed(false);panel.setPage('main');panel.setHover(null);
 updateDesktopView();resize();enter.disabled=!supported;enter.textContent=supported?'Enter VR':'VR unavailable';statusText('VR ended. Desktop preview restored.');
}
renderer.xr.addEventListener('sessionend',restore);
enter.onclick=async()=>{
 if(session){await exitVR();return;}if(!supported||starting||busy)return;
 starting=true;enter.disabled=true;statusText('Starting immersive session…');
 try{
  session=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor']});
  controls.enabled=false;camera.position.set(0,0,0);camera.quaternion.identity();camera.fov=48;camera.far=1200;camera.updateProjectionMatrix();
  anchored=false;resetStick();lastMotionTime=null;await renderer.xr.setSession(session);renderer.xr.setFoveation(.1);
  enter.textContent='Exit VR';enter.disabled=false;statusText('Immersive session active.');
 }catch(e){console.error(e);if(session)try{await session.end();}catch{}restore();statusText('Could not enter VR: '+e.message);}
 finally{starting=false;}
};
renderer.setAnimationLoop((time,frame)=>{
 if(renderer.xr.isPresenting){
  const tracked=readViewer(frame);viewer=tracked||viewer;
  if(!tracked)stopGlide('Tracking interrupted; travel stopped.');
  if(viewer&&!anchored){
   anchored=true;lastTap=null;optionsSection='navigation';panel.setCollapsed(false);panel.setPage('main');panel.exitPending=false;panel.exitLabel='Exit to browser';
   updateXRView(true);placeMenu(false);
  }
  if(anchored){if(tracked)updateSnapTurns();updateStick(time,tracked);if(tracked)advanceGlide(time);updateRays();if(marker.visible)sizeMarker();}
  if(viewer)sky.position.copy(viewer.pos);
 }else{
  updateStick(time,null);advanceGlide(time);if(controls.enabled)controls.update();
  sky.position.copy(camera.position);
 }
 renderer.render(scene,camera);
 if(!statsStart)statsStart=time;frameCount++;
 if(time-statsStart>=1250){
  callbackHz=frameCount*1000/(time-statsStart);statsStart=time;frameCount=0;
  if(state.stats){updateStatsText();if(panel.page==='options'&&optionsSection==='display'&&!panel.collapsed&&panel.mesh.visible)panel.redraw();}
 }
});
environment();updateDesktopView();resize();changeMesh(state.kind,state.quality);checkSupport();
