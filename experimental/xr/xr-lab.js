// Minimal XR-only runtime, shared by the two experimental pages.
// No dependencies on the mobile explorations or registry.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {applySingleGrab,applyDualGrab} from './grab-transforms.js';
import {createCloudSkyTexture} from './sky-texture.js';
export { THREE };

const Y = new THREE.Vector3(0,1,0);
const forward = new THREE.Vector3(0,0,-1);
const clamp = THREE.MathUtils.clamp;
const v3 = () => new THREE.Vector3();
const q4 = () => new THREE.Quaternion();

export class SpatialPanel {
  constructor(width=.90,height=.90) {
    // Keep logical drawing coordinates and hit boxes at 1024; render at 2x density.
    this.canvas=document.createElement('canvas'); this.canvas.width=this.canvas.height=2048;
    this.ctx=this.canvas.getContext('2d',{alpha:false}); this.ctx.setTransform(2,0,0,2,0,0);
    this.texture=new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace=THREE.SRGBColorSpace;
    this.texture.minFilter=THREE.LinearMipmapLinearFilter;
    this.texture.magFilter=THREE.LinearFilter;
    this.expandedGeometry=new THREE.PlaneGeometry(width,height);
    this.collapsedGeometry=new THREE.CircleGeometry(.105,64);
    this.mesh=new THREE.Mesh(this.expandedGeometry,new THREE.MeshBasicMaterial({
      map:this.texture,side:THREE.FrontSide,toneMapped:false,depthTest:false,depthWrite:false,
      // Queue after transparent scene elements, but explicitly disable blending.
      transparent:true,opacity:1,blending:THREE.NoBlending
    }));
    // Draw after the floor grid and controller rays, not just opaque sculpture geometry.
    this.mesh.renderOrder=1000;
    this.mesh.visible=false; this.buttons=[]; this.hover=null; this.draw=null;
    this.collapsed=false;this.page='main';this.optionsDraw=null;
    this.onExit=()=>{};this.exitPending=false;this.exitLabel='Exit to browser';
  }
  configure(draw) {this.draw=draw; this.redraw();}
  configureOptions(draw){this.optionsDraw=draw;this.redraw();}
  setPage(page){
    if(!['main','options'].includes(page)||page===this.page)return;
    this.page=page;this.hover=null;this.redraw();
  }
  setCollapsed(collapsed){
    if(this.collapsed===collapsed)return;
    this.collapsed=collapsed;this.hover=null;
    this.mesh.geometry=collapsed?this.collapsedGeometry:this.expandedGeometry;
    this.redraw();
  }
  redraw() {
    const c=this.ctx; this.buttons=[];
    c.globalAlpha=1;c.globalCompositeOperation='source-over';
    c.fillStyle='#182631'; c.fillRect(0,0,1024,1024);
    if(this.collapsed){
      // The circle geometry clips the canvas: there are no invisible square hit targets.
      c.fillStyle=this.hover==='open-menu'?'#4a8185':'#263f4b';c.fillRect(0,0,1024,1024);
      c.strokeStyle='#89c1c4';c.lineWidth=25;c.beginPath();c.arc(512,512,484,0,Math.PI*2);c.stroke();
      c.strokeStyle='#f0f8f9';c.lineWidth=46;c.lineCap='round';
      for(const y of [350,512,674]){c.beginPath();c.moveTo(300,y);c.lineTo(724,y);c.stroke();}
      c.lineCap='butt';
      this.buttons.push({id:'open-menu',x:0,y:0,w:1024,h:1024,action:()=>this.setCollapsed(false)});
    }else{
      c.strokeStyle='#4d6d7c';c.lineWidth=5;c.strokeRect(4,4,1016,1016);
      if(this.page==='main'){if(this.draw)this.draw(this);}
      else if(this.optionsDraw)this.optionsDraw(this);
      this.button('collapse','×',890,20,98,80,()=>this.setCollapsed(true));
      this.button('options',this.page==='main'?'Options':'Back',54,914,300,76,()=>this.setPage(this.page==='main'?'options':'main'));
      this.button('exit',this.exitLabel,370,914,600,76,()=>this.onExit(),{disabled:this.exitPending});
    }
    this.texture.needsUpdate=true;
  }
  text(text,x,y,size=40,color='#edf4f7',weight=500,align='left') {
    const c=this.ctx;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
    c.font=weight+' '+size+'px system-ui, sans-serif';c.fillText(text,x,y);
  }
  button(id,text,x,y,w,h,action,{active=false,disabled=false}={}) {
    const c=this.ctx,hover=this.hover===id&&!disabled;
    c.fillStyle=disabled?'#202e36':hover?'#4a8185':active?'#31696b':'#304550';
    c.strokeStyle=disabled?'#35454b':hover?'#b1f6ee':active?'#8dd9d1':'#577380';c.lineWidth=3;
    c.beginPath();c.roundRect(x,y,w,h,14);c.fill();c.stroke();
    this.text(text,x+w/2,y+h/2,38,disabled?'#728993':'#f0f8f9',600,'center');
    this.buttons.push({id,x,y,w,h,action,disabled});
  }
  hit(uv) {
    if(!uv)return null;const x=uv.x*1024,y=(1-uv.y)*1024;
    return this.buttons.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h&&!b.disabled)||null;
  }
  setHover(id){if(this.hover!==id){this.hover=id;this.redraw();}}
}

export function createLab({onObjectSelect=()=>{},onInputChange=()=>{},onFrame=()=>{},drawExtraOptions=null}={}) {
  const stage=document.querySelector('#stage'), status=document.querySelector('#status'), enter=document.querySelector('#enter');
  const scene=new THREE.Scene(); scene.background=new THREE.Color('#18232e');scene.fog=new THREE.Fog('#18232e',7,22);
  const camera=new THREE.PerspectiveCamera(43,1,.025,50);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local-floor');
  renderer.xr.setFramebufferScaleFactor(1);stage.prepend(renderer.domElement);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=true;controls.dampingFactor=.12;controls.minDistance=.55;controls.maxDistance=9;controls.maxPolarAngle=Math.PI*.94;
  scene.add(new THREE.HemisphereLight(0xffffff,0x667b92,1.45));
  const key=new THREE.DirectionalLight(0xffffff,2.2);key.position.set(-3,6,4);scene.add(key);
  const fill=new THREE.DirectionalLight(0xbde5f6,.75);fill.position.set(4,3,-5);scene.add(fill);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(70,70),new THREE.MeshStandardMaterial({color:0x202e39,roughness:1}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-.012;scene.add(floor);
  const grid=new THREE.GridHelper(16,32,0x47616c,0x344852);grid.material.transparent=true;grid.material.opacity=.65;scene.add(grid);
  // World-oriented sky: follows viewer translation but never head rotation.
  const sky=new THREE.Mesh(new THREE.SphereGeometry(39,64,32),new THREE.MeshBasicMaterial({
    side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false
  }));
  sky.renderOrder=-100;sky.frustumCulled=false;sky.visible=false;scene.add(sky);
  const environment={ground:true,sky:'plain'};
  const groundToggle=document.getElementById('ground-toggle'),skyToggle=document.getElementById('sky-toggle');
  function syncEnvironment(){
    floor.visible=grid.visible=environment.ground;
    sky.visible=environment.sky==='clouds';
    if(sky.visible&&!sky.material.map){
      sky.material.map=createCloudSkyTexture();sky.material.needsUpdate=true;
    }
    scene.fog.color.set(sky.visible?'#2b3b4c':'#18232e');
    if(groundToggle){groundToggle.textContent='Ground: '+(environment.ground?'On':'Off');groundToggle.setAttribute('aria-pressed',environment.ground);}
    if(skyToggle){skyToggle.textContent='Sky: '+(sky.visible?'Clouds':'Plain');skyToggle.setAttribute('aria-pressed',sky.visible);}
  }
  function setGround(value){environment.ground=Boolean(value);syncEnvironment();panel.redraw();}
  function setSky(value){if(!['plain','clouds'].includes(value))return;environment.sky=value;syncEnvironment();panel.redraw();}
  groundToggle?.addEventListener('click',()=>setGround(!environment.ground));
  skyToggle?.addEventListener('click',()=>setSky(environment.sky==='plain'?'clouds':'plain'));
  const root=new THREE.Group();scene.add(root);
  const object=new THREE.Group();root.add(object);
  const panel=new SpatialPanel();root.add(panel.mesh);
  panel.texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  panel.onExit=exitVR;
  panel.configureOptions(p=>{
    p.text('Options',54,59,50,'#f1f8fa',700);
    p.text('Ground plane and grid',54,155,40,'#e6f4f4',600);
    p.button('ground-on','On',54,202,445,92,()=>setGround(true),{active:environment.ground});
    p.button('ground-off','Off',525,202,445,92,()=>setGround(false),{active:!environment.ground});
    p.text('Sky background',54,354,40,'#e6f4f4',600);
    p.button('sky-plain','Plain',54,400,445,92,()=>setSky('plain'),{active:environment.sky==='plain'});
    p.button('sky-clouds','Clouds',525,400,445,92,()=>setSky('clouds'),{active:environment.sky==='clouds'});
    if(drawExtraOptions)drawExtraOptions(p);
  });
  syncEnvironment();
  const home=new THREE.Vector3(-.45,1.33,-1.65),homeScale=.52;
  let anchored=false,starting=false,supported=false,currentSession=null,ending=false;
  let grabbing=new Set(),baseline=null,grabMode='move';
  const controllers=[];
  const raycaster=new THREE.Raycaster();
  const direction=v3(),origin=v3(),center=v3(),hitPoint=v3(),pickSphere=new THREE.Sphere();
  const worldQ=q4(),rootQ=q4();
  function setStatus(s){status.textContent=s;}
  function resetPose(){
    grabbing.clear();baseline=null;object.position.copy(home);object.quaternion.identity();object.scale.setScalar(homeScale);
    panel.mesh.position.set(.64,home.y,-1.65);panel.mesh.quaternion.identity();
  }
  function desktopView(){
    root.position.set(0,0,0);root.rotation.set(0,0,0);home.set(0,1.33,-1.65);resetPose();
    camera.position.set(1.1,1.97,1.08);camera.up.copy(Y);controls.target.copy(home);
    controls.enabled=true;controls.update();panel.mesh.visible=false;panel.setCollapsed(false);panel.setPage('main');
  }
  function anchor(frame){
    const pose=frame.getViewerPose(renderer.xr.getReferenceSpace());if(!pose)return;
    const p=pose.transform.position,q=pose.transform.orientation;
    direction.copy(forward).applyQuaternion(new THREE.Quaternion(q.x,q.y,q.z,q.w));direction.y=0;
    if(direction.lengthSq()>.01)direction.normalize();else direction.copy(forward);
    root.position.set(p.x,0,p.z);root.rotation.set(0,Math.atan2(-direction.x,-direction.z),0);
    // Place at a comfortable height for a seated or standing viewer.
    home.set(-.45,clamp(p.y-.12,.70,1.65),-1.65);
    grabMode='move';panel.setCollapsed(false);panel.setPage('main');panel.exitPending=false;panel.exitLabel='Exit to browser';panel.redraw();
    resetPose();panel.mesh.visible=true;root.updateMatrixWorld(true);anchored=true;
  }
  function ray(c) {
    c.ray.updateWorldMatrix(true,false);
    c.ray.getWorldPosition(origin);c.ray.getWorldQuaternion(worldQ);
    direction.copy(forward).applyQuaternion(worldQ).normalize();
    raycaster.set(origin,direction);return raycaster;
  }
  function intersect(c) {
    const r=ray(c);
    const panelHit=panel.mesh.visible?r.intersectObject(panel.mesh,false)[0]:null;
    object.getWorldPosition(center);pickSphere.center.copy(center);pickSphere.radius=object.scale.x*1.05;
    const objPoint=r.ray.intersectSphere(pickSphere,hitPoint);
    const objDist=objPoint?objPoint.distanceTo(origin):Infinity;
    // A spatial menu is drawn on top of the sculpture, so its visible surface also wins selection.
    if(panelHit)return {type:'panel',distance:panelHit.distance,button:panel.hit(panelHit.uv)};
    if(objPoint)return {type:'object',distance:objDist};
    return null;
  }
  function gripPose(c){
    const tracked=c.grip.visible?c.grip:c.ray;
    tracked.updateWorldMatrix(true,false);
    const pos=tracked.getWorldPosition(v3());root.worldToLocal(pos);
    const quat=tracked.getWorldQuaternion(q4());
    root.getWorldQuaternion(rootQ);quat.premultiply(rootQ.invert());
    return {pos,quat};
  }
  function pointerPoint(c,depth){
    const point=ray(c).ray.at(depth,v3());return root.worldToLocal(point);
  }
  function captureBaseline(){
    const active=[...grabbing];const poses=active.map(gripPose);
    baseline=active.length?{active,poses,position:object.position.clone(),rotation:object.quaternion.clone(),scale:object.scale.x,depth:null,point:null}:null;
    if(!baseline||active.length!==1)return;
    // Near grabs translate with the hand; distant grabs track the pointing ray at a fixed depth.
    // Retain the original object-to-anchor offset, avoiding a snap when grip is pressed.
    if(poses[0].pos.distanceTo(object.position)>object.scale.x+.13){
      const c=active[0],r=ray(c);object.getWorldPosition(center);
      baseline.depth=clamp(center.clone().sub(r.ray.origin).dot(r.ray.direction),.15,5);
      baseline.point=pointerPoint(c,baseline.depth);
    }else baseline.point=poses[0].pos.clone();
  }
  function setGrabMode(mode){
    if(!['move','turn'].includes(mode)||grabMode===mode)return;
    grabMode=mode;captureBaseline();panel.redraw();
  }
  function startGrab(c){
    if(!anchored||grabbing.has(c))return;
    const target=intersect(c),p=gripPose(c).pos;
    if(grabbing.size===0&&target?.type!=='object'&&p.distanceTo(object.position)>object.scale.x+.13)return;
    grabbing.add(c);captureBaseline();
  }
  function endGrab(c){if(grabbing.delete(c))captureBaseline();}
  function updateGrab(){
    if(!baseline)return;
    const b=baseline,poses=b.active.map(gripPose);
    if(poses.length===1){
      const point=b.depth===null?poses[0].pos:pointerPoint(b.active[0],b.depth);
      applySingleGrab(object,b,poses[0],point,grabMode);
    }else if(!applyDualGrab(object,b,poses)){
      captureBaseline();return;
    }
    // Keep a remotely grabbed object in a recoverable working volume.
    object.position.x=clamp(object.position.x,-2.5,2.5);
    object.position.y=clamp(object.position.y,.15,3);
    object.position.z=clamp(object.position.z,-4.5,-.25);
  }
  function makeController(i) {
    const rayGroup=renderer.xr.getController(i),grip=renderer.xr.getControllerGrip(i);
    const geometry=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,0,-.025),new THREE.Vector3(0,0,-1)]);
    const line=new THREE.Line(geometry,new THREE.LineBasicMaterial({color:0x9fefe5,transparent:true,opacity:.72}));line.scale.z=3;rayGroup.add(line);
    const gripMarker=new THREE.Mesh(new THREE.SphereGeometry(.027,32,24),new THREE.MeshStandardMaterial({color:0xa3c9d8}));grip.add(gripMarker);
    scene.add(rayGroup,grip);
    const c={ray:rayGroup,grip,line,connected:false,handedness:'',source:null};controllers.push(c);
    rayGroup.addEventListener('connected',e=>{c.connected=true;c.source=e.data;c.handedness=e.data.handedness||'';onInputChange(controllers);});
    rayGroup.addEventListener('disconnected',()=>{c.connected=false;c.source=null;endGrab(c);onInputChange(controllers);});
    rayGroup.addEventListener('selectstart',()=>{if(!anchored||grabbing.has(c))return;const target=intersect(c);
      if(target?.type==='panel'){target.button?.action();panel.redraw();}
      else if(target?.type==='object')onObjectSelect();
    });
    rayGroup.addEventListener('squeezestart',()=>startGrab(c));
    rayGroup.addEventListener('squeezeend',()=>endGrab(c));
    return c;
  }
  makeController(0);makeController(1);
  function updateRays(){
    let hover=null;
    for(const c of controllers){
      c.line.visible=c.connected&&c.ray.visible;
      if(!c.line.visible){endGrab(c);continue;}
      const target=intersect(c);
      c.line.scale.z=target?Math.max(.05,target.distance):3;
      c.line.material.color.set(grabbing.has(c)?0xffcc8c:target?.button?0xc4fff2:0x9fefe5);
      if(target?.button)hover=target.button.id;
    }
    panel.setHover(hover);
  }
  function resize(){
    if(renderer.xr.isPresenting)return;
    const w=stage.clientWidth,h=stage.clientHeight;if(w<2||h<2)return;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage);
  desktopView();resize();
  renderer.setAnimationLoop((time,frame)=>{
    if(renderer.xr.isPresenting){
      if(!anchored&&frame)anchor(frame);
      if(anchored){updateRays();updateGrab();}
    }else controls.update();
    if(sky.visible){
      if(renderer.xr.isPresenting&&frame){
        const reference=renderer.xr.getReferenceSpace();
        const pose=reference?frame.getViewerPose(reference):null;
        if(pose){const p=pose.transform.position;sky.position.set(p.x,p.y,p.z);}
      }else sky.position.copy(camera.position);
    }
    onFrame(time,frame);
    renderer.render(scene,camera);
  });
  async function checkSupport(){
    if(!window.isSecureContext){enter.textContent='HTTPS required';setStatus('Immersive VR requires HTTPS. Desktop preview is available.');return;}
    if(!navigator.xr){enter.textContent='VR unavailable';setStatus('No WebXR device found. Desktop preview is available.');return;}
    try{supported=await navigator.xr.isSessionSupported('immersive-vr');}
    catch(e){console.warn(e);supported=false;}
    enter.disabled=!supported;enter.textContent=supported?'Enter VR':'VR unavailable';
    setStatus(supported?'Immersive VR available. Enter with a clear space and controllers.':'Immersive VR is not supported here. Desktop preview is available.');
  }
  async function exitVR(){
    if(!currentSession||ending)return;
    ending=true;panel.exitPending=true;panel.exitLabel='Exiting…';panel.redraw();
    try{await currentSession.end();}
    catch(e){
      ending=false;panel.exitPending=false;panel.exitLabel='Exit failed · retry';panel.redraw();
      setStatus('Could not exit VR: '+e.message);
    }
  }
  function restore(){
    currentSession=null;starting=false;ending=false;anchored=false;grabbing.clear();baseline=null;
    panel.exitPending=false;panel.exitLabel='Exit to browser';panel.setHover(null);
    desktopView();resize();enter.disabled=!supported;enter.textContent=supported?'Enter VR':'VR unavailable';
    setStatus('VR session ended. Desktop preview restored.');
  }
  renderer.xr.addEventListener('sessionend',restore);
  enter.addEventListener('click',async()=>{
    if(currentSession){await exitVR();return;}
    if(!supported||starting)return;
    starting=true;enter.disabled=true;setStatus('Starting immersive session…');
    let session;
    try{
      session=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor']});
      currentSession=session;
      controls.enabled=false;camera.position.set(0,0,0);camera.quaternion.identity();
      anchored=false;await renderer.xr.setSession(session);
      // Try less peripheral resolution reduction; monitor headset frame rate.
      renderer.xr.setFoveation(.1);enter.textContent='Exit VR';enter.disabled=false;setStatus('Immersive session active.');
    }catch(e){
      console.error(e);if(session)try{await session.end();}catch{}
      restore();setStatus('Could not enter VR: '+e.message);
    }finally{starting=false;}
  });
  checkSupport();
  return {scene,renderer,camera,object,panel,controllers,resetPose,resetView:desktopView,setGrabMode,getGrabMode:()=>grabMode};
}
