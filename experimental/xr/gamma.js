// Terrain-specific experiment. Shares the established XR spatial panel, sky,
// Three.js pin, and session conventions, but not the sculpture grab runtime.
import {THREE,SpatialPanel} from './xr-lab.js?v=0.3';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createCloudSkyTexture} from './sky-texture.js';
import {buildGammaLandscape,evaluateGamma,travelAllowed} from './gamma-model.js?v=0.1';
import {horizontalForward,yawOf,terrainPlacement} from './gamma-navigation.js?v=0.1';
const $=id=>document.getElementById(id);
const stage=$('stage'),enter=$('enter'),status=$('status'),canvasHint=$('hint');
const state={kind:'euler',quality:'standard',color:'phase',ground:true,sky:'clouds',view:'overview',stats:false,magLines:false,phaseLines:false};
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
const panel=new SpatialPanel();panel.texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());scene.add(panel.mesh);
const marker=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false,depthWrite:false}));
marker.visible=false;marker.renderOrder=10;scene.add(marker);
const raycaster=new THREE.Raycaster();raycaster.far=150;
const hoverRay=new THREE.Raycaster(),pointer=new THREE.Vector2();
const v=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const up=v(0,1,0),forward=v(0,0,-1),q=new THREE.Quaternion();
let landscape=null,selection=null,selectedLocal=null,buildMs=0,busy=false,session=null,supported=false,starting=false,ending=false,anchored=false;
let viewer=null,groundAt=start,groundYaw=-.8024,groundPitch=.3240,terrainYaw=0;
let frameCount=0,statsStart=0,callbackHz=0;
const clamp=THREE.MathUtils.clamp;
const fmt=(n,d=3)=>Number.isFinite(n)?(Math.abs(n)<10**(-d-1)?0:n).toFixed(d):'—';
const valFmt=n=>Number.isFinite(n)&&n!==0&&(Math.abs(n)<.001||Math.abs(n)>=1e5)?n.toExponential(2):fmt(n);
const zText=(p,format=fmt)=>format(p.re)+' '+(p.im>=0?'+':'−')+' '+format(Math.abs(p.im))+'i';
function statusText(s){status.textContent=s;}
function validSelection(){return travelAllowed(selection);}
function clearSelection(){selection=null;selectedLocal=null;marker.visible=false;}
function updateMarker(){
 if(!selectedLocal){marker.visible=false;return;}
 world.updateMatrixWorld(true);marker.position.copy(world.localToWorld(selectedLocal.clone()));
 marker.scale.setScalar(renderer.xr.isPresenting?(state.view==='overview'?.022:.065):.07);
 marker.visible=true;
}
function sync(){
 for(const [id,on] of Object.entries({euler:state.kind==='euler',hadamard:state.kind==='hadamard',phase:state.color==='phase',stone:state.color==='stone',overview:state.view==='overview',surface:state.view==='surface',
 'ground-toggle':state.ground,'sky-toggle':state.sky==='clouds','mesh-toggle':state.quality==='high','stats-toggle':state.stats,'mag-lines':state.magLines,'phase-lines':state.phaseLines})){
  $(id).setAttribute('aria-pressed',String(on));
 }
 $('ground-toggle').textContent='Plane: '+(state.ground?'On':'Off');
 $('sky-toggle').textContent='Sky: '+(state.sky==='clouds'?'Clouds':'Plain');
 $('mesh-toggle').textContent='Mesh: '+(state.quality==='high'?'High':'Standard');
 $('stats-toggle').textContent='Diagnostics: '+(state.stats?'On':'Off');
 $('travel').disabled=busy||!validSelection();
 $('euler').disabled=$('hadamard').disabled=$('mesh-toggle').disabled=$('mag-lines').disabled=$('phase-lines').disabled=busy;
 $('legend').hidden=state.color!=='phase';
 $('function-note').textContent=state.kind==='euler'?'Euler Γ: pole tips fade above height 15.':'Hadamard H is entire; high wings fade for display.';
 $('readout').textContent=selection?'z = '+zText(selection)+'\n'+(state.kind==='euler'?'Γ':'H')+' ≈ '+zText({re:selection.real,im:selection.imag},valFmt)+'\nMagnitude '+valFmt(selection.magnitude)+' · phase '+fmt(selection.phase)+' rad':'Select a point on the surface to inspect it.';
 $('travel-note').textContent=selection&&!validSelection()?'Travel unavailable at high or boundary points.':'';
 canvasHint.textContent=state.view==='overview'?'Drag to orbit · Scroll or pinch to zoom · Click to inspect':'Drag to look · Click to inspect · Go to point to travel';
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
 camera.up.copy(up);camera.fov=state.view==='overview'?48:70;camera.updateProjectionMatrix();
 controls.enabled=state.view==='overview';scene.fog.density=state.view==='overview'?.014:.022;
 if(state.view==='overview'){
  camera.position.set(-22,26,22);controls.target.set(-2.05,8,0);controls.update();
 }else{
  const p=actualPoint(groundAt);
  camera.position.set(p.re,Math.min(15,p.magnitude)+.65,p.im);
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
function placeMenu(){
 if(!viewer)return;
 const d=horizontalForward(viewer),right=d.clone().cross(up).normalize();
 panel.mesh.position.copy(viewer.pos).addScaledVector(d,1.55).addScaledVector(right,.47);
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
 scene.fog.density=.022;
 const placement=terrainPlacement(viewer,state.view,terrainYaw,actualPoint(groundAt));
 world.quaternion.copy(placement.quaternion);world.scale.setScalar(placement.scale);world.position.copy(placement.position);
 world.updateMatrixWorld(true);updateMarker();placeMenu();sync();
}
function setView(mode,p=start){
 state.view=mode;groundAt=p;
 if(renderer.xr.isPresenting){if(anchored)updateXRView(mode==='overview'||p===start);}
 else updateDesktopView(p===start);
}
function travel(){
 if(busy||!validSelection())return;
 setView('surface',{re:selection.re,im:selection.im});
}
function changeMesh(kind,quality){
 if(busy||(kind===state.kind&&quality===state.quality&&landscape))return;
 busy=true;sync();statusText('Building landscape…');panel.redraw();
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
 const name=type==='mag'?'magLines':'phaseLines';state[name]=!state[name];
 busy=true;sync();
 setTimeout(()=>{
  try{landscape.setContour(type,state[name]);}
  catch(e){state[name]=false;statusText('Contour error: '+e.message);}
  finally{busy=false;sync();}
 },40);
}
function inspect(ray){
 if(!landscape||busy)return;
 world.updateMatrixWorld(true);
 const hits=ray.intersectObjects(landscape.surfaces.map(s=>s.mesh),false);
 for(const hit of hits){
  const local=world.worldToLocal(hit.point.clone());
  if(local.y>=24.5)continue;
  const p=actualPoint({re:local.x,im:local.z});
  if(!Number.isFinite(p.magnitude)||p.magnitude>=25)continue;
  selection=p;selectedLocal=local;updateMarker();sync();return;
 }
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
 p.button('travel','Go to point',54,650,916,90,travel,{disabled:busy||!validSelection()});
 row('mag-lines','Magnitude lines','phase-lines','Phase lines',750,()=>toggleContour('mag'),()=>toggleContour('phase'),state.magLines,state.phaseLines,busy);
 p.text(selection&&!validSelection()?'High or edge point; choose another.':'Trigger: inspect   ·   Grip: summon menu',54,869,32,'#bdd4db');
});
panel.configureOptions(p=>{
 p.text('Options',54,59,50,'#f1f8fa',700);
 const pair=(label,y,a,b,active,fn,off=false)=>{
  p.text(label,54,y,38,'#e6f4f4',600);
  p.button(label+'-a',a,54,y+42,445,80,()=>fn(true),{active,disabled:off});
  p.button(label+'-b',b,525,y+42,445,80,()=>fn(false),{active:!active,disabled:off});
 };
 pair('Coordinate plane',135,'On','Off',state.ground,a=>{state.ground=a;environment();});
 pair('Sky',285,'Clouds','Plain',state.sky==='clouds',a=>{state.sky=a?'clouds':'plain';environment();});
 pair('Mesh detail',435,'High','Standard',state.quality==='high',a=>changeMesh(state.kind,a?'high':'standard'),busy);
 pair('Diagnostics',585,'On','Off',state.stats,a=>{state.stats=a;sync();});
 if(state.stats){
  p.text((landscape?landscape.triangles.toLocaleString():'—')+' triangles · '+(landscape?landscape.contourSegments().toLocaleString():'—')+' lines',54,755,34,'#bdd4db');
  p.text((callbackHz?Math.round(callbackHz):'—')+' callbacks/s · build '+Math.round(buildMs)+' ms',54,802,36,'#bdd4db');
 }else p.text('Standard is the initial performance baseline.',54,775,34,'#bdd4db');
});
panel.onExit=exitVR;
const controllers=[];
for(let i=0;i<2;i++){
 const ray=renderer.xr.getController(i),grip=renderer.xr.getControllerGrip(i);
 const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([v(0,0,-.025),v(0,0,-1)]),new THREE.LineBasicMaterial({color:0x9fefe5,transparent:true,opacity:.72}));
 ray.add(line);grip.add(new THREE.Mesh(new THREE.SphereGeometry(.027,32,24),new THREE.MeshStandardMaterial({color:0xa3c9d8})));
 scene.add(ray,grip);const c={ray,grip,line,connected:false};controllers.push(c);
 ray.addEventListener('connected',()=>c.connected=true);
 ray.addEventListener('disconnected',()=>c.connected=false);
 ray.addEventListener('squeezestart',()=>{if(anchored){placeMenu();panel.setCollapsed(false);}});
 ray.addEventListener('selectstart',()=>{
  if(!anchored)return;
  setRay(raycaster,c);
  const hit=panel.mesh.visible?raycaster.intersectObject(panel.mesh,false)[0]:null;
  if(hit){panel.hit(hit.uv)?.action();panel.redraw();}else inspect(raycaster);
 });
}
function setRay(r,c){
 c.ray.updateWorldMatrix(true,false);
 c.ray.getWorldQuaternion(q);r.set(c.ray.getWorldPosition(v()),forward.clone().applyQuaternion(q).normalize());
}
function updateRays(){
 let hover=null;
 for(const c of controllers){
  c.line.visible=c.connected&&c.ray.visible;if(!c.line.visible)continue;
  setRay(hoverRay,c);const hit=panel.mesh.visible?hoverRay.intersectObject(panel.mesh,false)[0]:null;
  c.line.scale.z=hit?Math.max(.05,hit.distance):state.view==='overview'?3:12;
  const b=hit&&panel.hit(hit.uv);c.line.material.color.set(b?0xc4fff2:0x9fefe5);if(b)hover=b.id;
 }
 panel.setHover(hover);
}
let pointerDown=null;
const canvas=renderer.domElement;
canvas.addEventListener('pointerdown',e=>{
 if(renderer.xr.isPresenting||e.button!==0||pointerDown)return;
 pointerDown={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,drag:false};
});
canvas.addEventListener('pointermove',e=>{
 if(pointerDown?.id!==e.pointerId)return;
 const p=pointerDown;if(Math.hypot(e.clientX-p.x,e.clientY-p.y)>5)p.drag=true;
 if(state.view==='surface'&&p.drag){
  groundYaw-=(e.clientX-p.lastX)*.0045;
  groundPitch=clamp(groundPitch+(e.clientY-p.lastY)*.0045,-1.48,1.48);lookGround();
 }
 p.lastX=e.clientX;p.lastY=e.clientY;
});
canvas.addEventListener('pointerup',e=>{
 if(pointerDown?.id!==e.pointerId)return;
 const p=pointerDown;pointerDown=null;
 if(p.drag||Math.hypot(e.clientX-p.x,e.clientY-p.y)>5)return;
 const r=canvas.getBoundingClientRect();pointer.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);
 raycaster.setFromCamera(pointer,camera);inspect(raycaster);
});
canvas.addEventListener('pointercancel',()=>pointerDown=null);
canvas.addEventListener('pointerleave',()=>{if(state.view==='surface')pointerDown=null;});
$('euler').onclick=()=>changeMesh('euler',state.quality);$('hadamard').onclick=()=>changeMesh('hadamard',state.quality);
$('mag-lines').onclick=()=>toggleContour('mag');$('phase-lines').onclick=()=>toggleContour('phase');
$('phase').onclick=()=>setColor('phase');$('stone').onclick=()=>setColor('stone');
$('overview').onclick=()=>setView('overview');$('surface').onclick=()=>setView('surface');$('travel').onclick=travel;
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
 ending=true;panel.exitPending=true;panel.exitLabel='Exiting…';panel.redraw();
 try{await session.end();}catch(e){ending=false;panel.exitPending=false;panel.exitLabel='Exit failed · retry';panel.redraw();statusText(e.message);}
}
function restore(){
 session=null;starting=ending=anchored=false;viewer=null;panel.mesh.visible=false;panel.exitPending=false;panel.exitLabel='Exit to browser';
 panel.setCollapsed(false);panel.setPage('main');panel.setHover(null);
 updateDesktopView();resize();enter.disabled=!supported;enter.textContent=supported?'Enter VR':'VR unavailable';statusText('VR ended. Desktop preview restored.');
}
renderer.xr.addEventListener('sessionend',restore);
enter.onclick=async()=>{
 if(session){await exitVR();return;}if(!supported||starting||busy)return;
 starting=true;enter.disabled=true;statusText('Starting immersive session…');
 try{
  session=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor']});
  controls.enabled=false;camera.position.set(0,0,0);camera.quaternion.identity();camera.fov=48;camera.updateProjectionMatrix();
  anchored=false;await renderer.xr.setSession(session);renderer.xr.setFoveation(.1);
  enter.textContent='Exit VR';enter.disabled=false;statusText('Immersive session active.');
 }catch(e){console.error(e);if(session)try{await session.end();}catch{}restore();statusText('Could not enter VR: '+e.message);}
 finally{starting=false;}
};
renderer.setAnimationLoop((time,frame)=>{
 if(renderer.xr.isPresenting){
  viewer=readViewer(frame)||viewer;
  if(viewer&&!anchored){
   anchored=true;panel.setCollapsed(false);panel.setPage('main');panel.exitPending=false;panel.exitLabel='Exit to browser';
   updateXRView(true);
  }
  if(anchored)updateRays();
  if(viewer)sky.position.copy(viewer.pos);
 }else{
  if(controls.enabled)controls.update();
  sky.position.copy(camera.position);
 }
 renderer.render(scene,camera);
 if(!statsStart)statsStart=time;frameCount++;
 if(time-statsStart>=1250){
  callbackHz=frameCount*1000/(time-statsStart);statsStart=time;frameCount=0;
  if(state.stats){updateStatsText();if(panel.page==='options'&&!panel.collapsed&&panel.mesh.visible)panel.redraw();}
 }
});
environment();updateDesktopView();resize();changeMesh(state.kind,state.quality);checkSupport();
