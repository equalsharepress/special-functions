// Tests use the pinned Three.js package; no browser or headset required.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {evaluateGamma,buildGammaLandscape,travelAllowed,QUALITY} from './gamma-model.js';
import {horizontalForward,yawOf,terrainPlacement,scaleAbout,turnAbout,SURFACE_SCALES,SNAP_ANGLE,snapTurnInput,isDoubleSelection,planGlide,glideSample,glidePeakSpeed,GLIDE_MAX_SPEED,markerRayHit,stickMoveInput,stickSpeed,surfaceStep,steeringInput,rampAxis,SMOOTH_TURN_SPEED} from './gamma-navigation.js';
const close=(a,b,t=1e-10)=>assert.ok(Math.abs(a-b)<t*Math.max(1,Math.abs(b)),a+' vs '+b);
for(const kind of ['euler','hadamard']){
 for(let n=1;n<=5;n++){
  let factorial=1;for(let i=2;i<n;i++)factorial*=i;
  close(evaluateGamma(kind,n,0).real,factorial);
 }
 for(const [x,y] of [[-3.2,1.7],[-.3,.4],[1.3,2.4],[3.1,.5]]){
  const p=evaluateGamma(kind,x,y),q=evaluateGamma(kind,x,-y);
  close(p.real,q.real);close(p.imag,-q.imag);
  if(kind==='euler'){
   const a=evaluateGamma(kind,x+1,y);close(a.real,x*p.real-y*p.imag);close(a.imag,x*p.imag+y*p.real);
  }
 }
}
close(evaluateGamma('hadamard',0,0).real,Math.log(2));
assert.equal(evaluateGamma('euler',-2,0).magnitude,Infinity);
close(evaluateGamma('euler',-2,1e-6).magnitude*1e-6,.5,1e-5);
assert.ok(travelAllowed(evaluateGamma('euler',-7.709,5.4232)));
assert.ok(!travelAllowed(evaluateGamma('euler',0,0)));
assert.ok(!travelAllowed(evaluateGamma('euler',4.5,6.3)));
let counts={};
for(const kind of ['euler','hadamard'])for(const quality of Object.keys(QUALITY)){
 const model=buildGammaLandscape(kind,quality);
 assert.equal(model.surfaces.length,kind==='euler'?19:2);
 let triangles=0,partialAlpha=false;
 for(const {mesh,logs,phases} of model.surfaces){
  const g=mesh.geometry,{position,color,normal,phaseUnit}=g.attributes;
  assert.equal(position.count,logs.length);assert.equal(position.count,phases.length);
  assert.equal(position.count,color.count);assert.equal(position.count,normal.count);assert.equal(position.count,phaseUnit.count);
  assert.ok(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite));
  for(const i of g.index.array){assert.ok(i<position.count);assert.ok(Number.isFinite(logs[i]));}
  if(color.itemSize===4)for(let i=0;i<color.count;i++){const a=color.getW(i);assert.ok(a>=0&&a<=1);if(a>.01&&a<.99)partialAlpha=true;}
  triangles+=g.index.count/3;
 }
 assert.ok(partialAlpha);assert.equal(model.triangles,triangles);
 model.setColorMode('stone');model.setColorMode('phase');
 model.setContour('mag',true);model.setContour('phase',true);assert.ok(model.contourSegments()>0);
 model.setContour('mag',false);model.setContour('phase',false);assert.equal(model.contourSegments(),0);
 counts[kind+' '+quality]=triangles;model.dispose();
}
assert.ok(counts['euler high']>counts['euler standard']);assert.ok(counts['hadamard high']>counts['hadamard standard']);
const vector=(x,y,z)=>new THREE.Vector3(x,y,z);
const viewer={pos:vector(2,1.6,-3),quat:new THREE.Quaternion().setFromAxisAngle(vector(0,1,0),.7)};
const yaw=yawOf(horizontalForward(viewer))+Math.PI/4;
const p=evaluateGamma('euler',-4.2,.9),surface=terrainPlacement(viewer,'surface',yaw,p);
const map=(v,t)=>v.multiplyScalar(t.scale).applyQuaternion(t.quaternion).add(t.position);
assert.ok(map(vector(p.re,p.magnitude,p.im),surface).distanceTo(vector(2,0,-3))<1e-12);
const overview=terrainPlacement(viewer,'overview',yaw,p);
const expected=viewer.pos.clone().addScaledVector(horizontalForward(viewer),2.45);expected.y-=.5;
assert.ok(map(vector(-2.05,4,0),overview).distanceTo(expected)<1e-12);
// All sizes place the selected mathematical point under the tracked floor.
for(const size of SURFACE_SCALES){
 const t=terrainPlacement(viewer,'surface',yaw,p,size);
 assert.equal(t.scale,size);
 assert.ok(map(vector(p.re,p.magnitude,p.im),t).distanceTo(vector(2,0,-3))<1e-12);
}
assert.equal(terrainPlacement(viewer,'overview',yaw,p,4).scale,overview.scale);
// If the visitor has walked away from the initial anchor, use their current pivot.
const walked=vector(2.8,0,-2.5);
const inverse=(v,t)=>v.sub(t.position).applyQuaternion(t.quaternion.clone().invert()).divideScalar(t.scale);
const beneath=inverse(walked.clone(),surface);
const enlarged=scaleAbout(surface,walked,4);
assert.ok(map(beneath.clone(),enlarged).distanceTo(walked)<1e-12);
const turned=turnAbout(enlarged,viewer.pos,SNAP_ANGLE);
const headLocal=inverse(viewer.pos.clone(),enlarged);
assert.ok(map(headLocal.clone(),turned).distanceTo(viewer.pos)<1e-12);
const unturned=turnAbout(turned,viewer.pos,-SNAP_ANGLE);
assert.ok(unturned.position.distanceTo(enlarged.position)<1e-12);
assert.ok(Math.abs(Math.abs(unturned.quaternion.dot(enlarged.quaternion))-1)<1e-12);
assert.equal(turned.scale,4);
// Standard thumbstick only; one discrete turn per push and neutral release.
const gamepad=x=>({mapping:'xr-standard',axes:[0,0,x,0]});
assert.deepEqual(snapTurnInput(gamepad(0),true),{latched:false,direction:0});
assert.deepEqual(snapTurnInput(gamepad(.8),false),{latched:true,direction:1});
assert.deepEqual(snapTurnInput(gamepad(.8),true),{latched:true,direction:0});
assert.deepEqual(snapTurnInput(gamepad(-.8),true),{latched:true,direction:0});
assert.deepEqual(snapTurnInput(gamepad(.2),true),{latched:false,direction:0});
assert.deepEqual(snapTurnInput(gamepad(-.8),false),{latched:true,direction:-1});
assert.deepEqual(snapTurnInput({mapping:'',axes:[0,0,1,0]},false),{latched:false,direction:0});
assert.deepEqual(snapTurnInput({mapping:'xr-standard',axes:[1,0]},false),{latched:false,direction:0});
// No second activation on a different controller, late press, or distant point.
const hit=(source,time,pt,distance=3)=>({source,time,point:pt,distance});
const tap=hit('left',1000,vector(0,0,0));
assert.ok(isDoubleSelection(tap,hit('left',1300,vector(.1,0,0))));
assert.ok(isDoubleSelection(tap,hit('left',1400,vector(1,0,0)),true));
assert.ok(!isDoubleSelection(tap,hit('right',1300,vector(0,0,0)),true));
assert.ok(!isDoubleSelection(tap,hit('left',1501,vector(0,0,0)),true));
assert.ok(!isDoubleSelection(tap,hit('left',1300,vector(1,0,0))));
assert.ok(!isDoubleSelection(null,hit('left',1300,vector(0,0,0))));
// Glide: a nontrivial 3D slope, independent of frame rate, physical scale,
 // smooth endpoints, bounded speed and no passage through a forbidden region.
assert.deepEqual(SURFACE_SCALES,[1,2,4,8,16]);
const evaluate=(re,im)=>({re,im,magnitude:re*re+im*im});
const allowed=p=>Number.isFinite(p.magnitude)&&p.magnitude<=15;
const a={re:0,im:0,height:0},b=evaluate(1,.1);
for(const scale of SURFACE_SCALES){
 const path=planGlide(a,b,scale,evaluate,allowed);
 assert.ok(path);assert.ok(path.length>Math.hypot(1,.1)*scale);
 assert.ok(glideSample(path,0).distanceTo(vector(0,0,0))<1e-10);
 assert.ok(glideSample(path,path.duration).distanceTo(vector(1,1.01,.1))<1e-10);
 let last=glideSample(path,0);
 const dt=path.duration/1000;
 for(let k=1;k<=1000;k++){
  const next=glideSample(path,k*dt);
  close(next.y,evaluate(next.x,next.z).magnitude);
  assert.ok(next.distanceTo(last)*scale/dt<glidePeakSpeed(path.length)*1.04);
  last=next;
 }
}
const euler=(re,im)=>evaluateGamma('euler',re,im);
const hadamard=(re,im)=>evaluateGamma('hadamard',re,im);
for(const e of [euler,hadamard]){
 const p=e(-4.2,.9),dst=e(-3.8,1.1);
 const plan=planGlide({...p,height:p.magnitude},dst,16,e,travelAllowed,[-8,-7,-6,-5,-4,-3,-2,-1,0]);
 assert.ok(plan&&plan.length>0);
 close(glideSample(plan,plan.duration).y,dst.magnitude);
}
const left=euler(-8.1,0),right=euler(-7.9,0);
assert.ok(travelAllowed(left)&&travelAllowed(right));
assert.equal(planGlide({...left,height:left.magnitude},right,16,euler,travelAllowed,[-8]),null);
const bad=euler(0,0);
assert.equal(planGlide({...left,height:left.magnitude},bad,1,euler,travelAllowed,[0]),null);
assert.equal(planGlide({...a,height:3},b,1,evaluate,allowed),null);
const offset=planGlide({...a,height:.03},b,16,evaluate,allowed);
assert.ok(offset);close(glideSample(offset,0).y,.03);close(glideSample(offset,offset.duration).y,b.magnitude);
const closePole=euler(-.07,.04),basePole=euler(-.4,.35);
const climbing=planGlide({...basePole,height:basePole.magnitude},closePole,8,euler,travelAllowed,[0]);
assert.ok(climbing&&climbing.length>8*(closePole.magnitude-basePole.magnitude));
// Long glides reach a substantially higher peak; short glides are still
// gentle near their endpoints. Smootherstep has zero endpoint acceleration.
assert.ok(glidePeakSpeed(100)>glidePeakSpeed(1)*3);
assert.equal(glidePeakSpeed(1e5),GLIDE_MAX_SPEED);
const long=planGlide({re:0,im:0,height:0},{re:10,im:0,magnitude:0},16,(re,im)=>({re,im,magnitude:0}),()=>true);
assert.ok(long.duration<20);
assert.ok(glideSample(long,long.duration*.01).x<.001);
assert.ok(glideSample(long,long.duration*.99).x>9.999);
// Expanded ray tolerance works even when the ray misses the rendered marker;
// never match a marker behind the controller or beyond ray range.
const ray=new THREE.Ray(vector(0,0,0),vector(0,0,-1));
assert.ok(markerRayHit(ray,vector(.14,0,-3),.1,1,800));
assert.ok(markerRayHit(ray,vector(2,0,-100),.8,16,800));
assert.ok(!markerRayHit(ray,vector(8,0,-100),.8,16,800));
assert.ok(!markerRayHit(ray,vector(0,0,3),.1,1,800));
assert.ok(!markerRayHit(ray,vector(0,0,-900),.8,16,800));
assert.ok(isDoubleSelection(tap,hit('left',1300,vector(3,0,0),100),false,16));
assert.ok(!isDoubleSelection(tap,hit('left',1300,vector(3,0,0),100),false,1));
assert.ok(!isDoubleSelection(tap,hit('right',1300,vector(0,0,0),100),true,16));
const pad=(x,y)=>({mapping:'xr-standard',axes:[0,0,x,y]});
assert.deepEqual(stickMoveInput(pad(0,-1),false),{ready:false,amount:0});
assert.deepEqual(stickMoveInput(pad(0,0),false),{ready:true,amount:0});
assert.deepEqual(stickMoveInput(pad(0,-1),true),{ready:true,amount:1});
assert.deepEqual(stickMoveInput(pad(0,1),true),{ready:true,amount:-1});
assert.deepEqual(stickMoveInput(pad(.9,.5),true),{ready:true,amount:0});
assert.ok(stickMoveInput(pad(0,-.5),true).amount<.2);
assert.equal(stickSpeed(16),12);
for(const scale of SURFACE_SCALES){
 const budget=stickSpeed(scale)/72;
 const pt=surfaceStep({re:0,im:0,height:.01},{re:1,im:1},budget,scale,evaluate,allowed);
 assert.ok(pt&&pt.re>0&&pt.im>0&&pt.distance<=budget*1.001);
 close(pt.height,evaluate(pt.re,pt.im).magnitude+.01);
}
const peak=surfaceStep({...basePole,height:basePole.magnitude},{re:1,im:-1},.2,16,euler,travelAllowed,[0]);
assert.ok(peak&&peak.distance<=.201&&travelAllowed(euler(peak.re,peak.im)));
assert.equal(surfaceStep({re:0,im:0,height:0},{re:1,im:0},1,1,euler,travelAllowed,[0]),null);
assert.equal(surfaceStep({...a,height:3},{re:1,im:0},1,1,evaluate,allowed),null);
const back=surfaceStep({re:0,im:0,height:0},{re:-1,im:0},.2,1,evaluate,allowed);
assert.ok(back&&back.re<0&&back.distance<=.201);
const across=surfaceStep({...left,height:left.magnitude},{re:1,im:0},.5,1,euler,travelAllowed,[-8]);
assert.ok(across&&across.re<-8&&travelAllowed(euler(across.re,across.im)));
// Continuous seated steering: independent axes, intentional neutral
// activation, both directions, independent release and a bounded yaw ramp.
assert.deepEqual(steeringInput(pad(.7,-.7),false),{ready:false,move:0,turn:0});
assert.deepEqual(steeringInput(pad(0,0),false),{ready:true,move:0,turn:0});
const diagonal=steeringInput(pad(.7,-.7),true);
assert.ok(diagonal.move>0&&diagonal.turn>0);
close(diagonal.move,diagonal.turn);
assert.ok(steeringInput(pad(-.7,.7),true).move<0&&steeringInput(pad(-.7,.7),true).turn<0);
assert.deepEqual(steeringInput(pad(1,0),true),{ready:true,move:0,turn:1});
assert.deepEqual(steeringInput(pad(0,-1),true),{ready:true,move:1,turn:0});
assert.deepEqual(steeringInput(pad(.1,-.2),true),{ready:true,move:0,turn:0});
assert.deepEqual(steeringInput({mapping:'',axes:[0,0,1,-1]},true),{ready:false,move:0,turn:0});
assert.ok(steeringInput(pad(0,-.5),true).move*stickSpeed(4)>(1/3)**2*5);
assert.equal(stickSpeed(1),3);close(SMOOTH_TURN_SPEED*180/Math.PI,60);
let velocity=0,omega=0;
for(let i=0;i<60;i++){
 velocity=rampAxis(velocity,diagonal.move*stickSpeed(16),stickSpeed(16),1/60);
 omega=rampAxis(omega,diagonal.turn*SMOOTH_TURN_SPEED,SMOOTH_TURN_SPEED,1/60);
}
close(velocity,diagonal.move*stickSpeed(16));close(omega,diagonal.turn*SMOOTH_TURN_SPEED);
assert.equal(rampAxis(velocity,0,stickSpeed(16),1/60),0);
assert.equal(rampAxis(omega,0,SMOOTH_TURN_SPEED,1/60),0);
assert.ok(rampAxis(omega,-SMOOTH_TURN_SPEED,SMOOTH_TURN_SPEED,1/60)<0);
// Turning around the tracked head keeps floor coordinates invariant while
// the next move follows the new heading rather than the old one.
let pose=terrainPlacement(viewer,'surface',yaw,p,16);
const floor=vector(viewer.pos.x,0,viewer.pos.z);
const before=inverse(floor.clone(),pose);
const dir0=horizontalForward(viewer).applyQuaternion(pose.quaternion.clone().invert());
pose=turnAbout(pose,viewer.pos,SMOOTH_TURN_SPEED/60);
assert.ok(inverse(floor.clone(),pose).distanceTo(before)<1e-10);
const dir1=horizontalForward(viewer).applyQuaternion(pose.quaternion.clone().invert());
assert.ok(dir1.distanceTo(dir0)>0);
const move=surfaceStep({re:before.x,im:before.z,height:before.y},{re:dir1.x,im:dir1.z},.1,16,euler,travelAllowed,[-8,-7,-6,-5,-4,-3,-2,-1,0]);
assert.ok(move&&Math.hypot(move.re-before.x,move.im-before.z)>0);
const delta=before.clone().sub(vector(move.re,move.height,move.im)).multiplyScalar(pose.scale).applyQuaternion(pose.quaternion);
pose={...pose,position:pose.position.clone().add(delta)};
assert.ok(inverse(floor.clone(),pose).distanceTo(vector(move.re,move.height,move.im))<1e-10);
console.log('Continuous steering, simultaneous motion, floor pivot, and independent stop tests passed.');
console.log('Scaled marker, smoother glide and stick motion tests passed.');
console.log('Glide path tests passed (all scales, steep ascent, exact surface endpoints, restricted poles, speed and offset).');
console.log('Gamma numerical, mesh, contour, viewpoint, scale, snap-turn and double-selection tests passed:',counts);
