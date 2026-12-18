// Viewpoint transforms independent of session or hardware.
import * as THREE from 'three';
const up=new THREE.Vector3(0,1,0),forward=new THREE.Vector3(0,0,-1);
export function horizontalForward(pose){
 const d=forward.clone().applyQuaternion(pose.quat);d.y=0;
 return d.lengthSq()<.001?forward.clone():d.normalize();
}
export function yawOf(d){return Math.atan2(-d.x,-d.z);}
export const SURFACE_SCALES=Object.freeze([1,2,4,8,16]);
export function terrainPlacement(viewer,mode,yaw,point,surfaceScale=1){
 const quaternion=new THREE.Quaternion().setFromAxisAngle(up,yaw);
 const scale=mode==='overview'?.105:surfaceScale;
 let target,center;
 if(mode==='overview'){
  target=new THREE.Vector3(-2.05,4,0);
  center=viewer.pos.clone().addScaledVector(horizontalForward(viewer),2.45);center.y=viewer.pos.y-.50;
 }else{
  target=new THREE.Vector3(point.re,Math.min(15,point.magnitude),point.im);
  center=new THREE.Vector3(viewer.pos.x,0,viewer.pos.z);
 }
 const position=center.sub(target.multiplyScalar(scale).applyQuaternion(quaternion));
 return {position,quaternion,scale};
}

// A change of size about the tracked floor point preserves the local point underfoot.
// A horizontal turn about the viewer preserves their position relative to the terrain.
export function scaleAbout(placement,pivot,scale){
 const ratio=scale/placement.scale;
 return {position:placement.position.clone().sub(pivot).multiplyScalar(ratio).add(pivot),quaternion:placement.quaternion.clone(),scale};
}
export function turnAbout(placement,pivot,angle){
 const rotation=new THREE.Quaternion().setFromAxisAngle(up,angle);
 return {position:placement.position.clone().sub(pivot).applyQuaternion(rotation).add(pivot),
  quaternion:placement.quaternion.clone().premultiply(rotation),scale:placement.scale};
}
export const SNAP_ANGLE=Math.PI/6;
// Standard gamepad mapping: index 2 is horizontal primary thumbstick.
// Hysteresis: release to neutral before a second step. No continuous rotation.
export function snapTurnInput(gamepad,latched){
 const x=gamepad?.mapping==='xr-standard'&&gamepad.axes.length>=4?gamepad.axes[2]:0;
 if(Math.abs(x)<=.35)return {latched:false,direction:0};
 if(!latched&&Math.abs(x)>=.7)return {latched:true,direction:Math.sign(x)};
 return {latched,direction:0};
}
// Explicit second activation must be rapid, from the same input, and near the
// previous hit (or hit its visible marker). Tolerances use physical scene units.
export function isDoubleSelection(previous,next,markerHit=false,scale=1){
 if(!previous||!next||previous.source!==next.source)return false;
 const dt=next.time-previous.time;
 if(dt<0||dt>500)return false;
 if(markerHit)return true;
 const s=Math.max(1,scale);
 const tolerance=THREE.MathUtils.clamp(next.distance*.045,.12*Math.sqrt(s),.65*s);
 return previous.point.distanceTo(next.point)<=tolerance;
}


// Surface-following travel adapted from the mobile exploration. Parameterize
// by approximate 3D arc length (physical meters), not horizontal distance,
// so climbs and descents are not accelerated by steep slopes. The caller
// supplies the mathematical evaluator and visible-surface travel predicate.
// A longer journey is more like an express train: low speed for short
// trips, a much higher cruising speed for long trips, smooth zero-speed
// and zero-acceleration endpoints. Physical units, independent of scale.
export const GLIDE_MAX_SPEED=20;
export function glidePeakSpeed(length){return Math.min(GLIDE_MAX_SPEED,2.5+1.5*Math.sqrt(Math.max(0,length)));}
export function planGlide(start,target,scale,evaluate,allowed,poles=[]){
 const origin=evaluate(start.re,start.im);
 if(!allowed(origin)||!allowed(target)||!Number.isFinite(start.height))return null;
 const offset=start.height-origin.magnitude;
 // Room-scale walking may have moved the floor away from the surface.
 // Avoid a large surprise vertical correction; hop to re-anchor first.
 if(Math.abs(offset)*scale>1)return null;
 const dx=target.re-start.re,dz=target.im-start.im,d2=dx*dx+dz*dz;
 if(d2<1e-14)return null;
 const at=t=>{
  const p=evaluate(start.re+dx*t,start.im+dz*t);
  if(!allowed(p))return null;
  return new THREE.Vector3(p.re,p.magnitude+offset*(1-t),p.im);
 };
 // Include the closest approach to each Euler pole. A narrow singularity
 // could otherwise lie between two regular samples.
 const n=Math.max(1,Math.ceil(Math.sqrt(d2)/.005));
 const ts=Array.from({length:n+1},(_,i)=>i/n);
 for(const pole of poles){
  const t=((pole-start.re)*dx-start.im*dz)/d2;
  if(t>0&&t<1)ts.push(t);
 }
 ts.sort((a,b)=>a-b);
 const nodes=[];let length=0;
 function append(t,p){
  if(nodes.length)length+=p.distanceTo(nodes.at(-1).p)*scale;
  nodes.push({t,p,length});
 }
 // Refine steep or curved portions to maintain approximately uniform speed.
 function segment(a,pa,b,pb,depth=0){
  const m=(a+b)/2,pm=at(m);
  if(!pm)return false;
  const d1=pa.distanceTo(pm)*scale,d2=pm.distanceTo(pb)*scale;
  if(depth<24&&Math.max(d1,d2)>.10){
   return segment(a,pa,m,pm,depth+1)&&segment(m,pm,b,pb,depth+1);
  }
  if(depth<24&&(d1+d2-pa.distanceTo(pb)*scale)>.002){
   return segment(a,pa,m,pm,depth+1)&&segment(m,pm,b,pb,depth+1);
  }
  // If precision becomes insufficient at a very narrow singularity, stop.
  if(Math.max(d1,d2)>.20)return false;
  append(m,pm);append(b,pb);return true;
 }
 let a=0,pa=at(0);if(!pa)return null;append(a,pa);
 for(const b of ts){
  if(b<=a)continue;
  const pb=at(b);if(!pb||!segment(a,pa,b,pb))return null;
  a=b;pa=pb;
 }
 if(length<.025)return null;
 // Quintic smootherstep has maximum derivative 1.875.
 const duration=Math.max(.65,1.875*length/glidePeakSpeed(length));
 return {nodes,length,duration,at};
}
export function glideSample(plan,elapsed){
 const u=THREE.MathUtils.clamp(elapsed/plan.duration,0,1);
 const distance=plan.length*u*u*u*(10+u*(-15+6*u)),nodes=plan.nodes;
 let lo=0,hi=nodes.length-1;
 while(hi-lo>1){
  const m=(lo+hi)>>1;
  if(nodes[m].length<distance)lo=m;else hi=m;
 }
 const a=nodes[lo],b=nodes[hi];
 const f=b.length>a.length?(distance-a.length)/(b.length-a.length):0;
 return plan.at(a.t+(b.t-a.t)*f);
}


// Analytic second-trigger target. A ray may miss the small rendered mesh
// or strike a distant surface behind it. Pick against its center in the
// pointing cone first, using an angular tolerance and scaled physical cap.
export function markerRayHit(ray,center,radius,scale,far){
 const distance=center.clone().sub(ray.origin).dot(ray.direction);
 if(distance<=0||distance>far)return false;
 const tolerance=Math.max(radius*1.9,Math.min(.65*Math.max(1,scale),.045+distance*.025));
 return ray.distanceSqToPoint(center)<=tolerance*tolerance;
}
// Either controller uses the standard primary thumbstick. Vertical
// deflection is forward/back, with a dead zone and precision near center.
export function stickMoveInput(gamepad,ready){
 if(gamepad?.mapping!=='xr-standard'||gamepad.axes.length<4)return {ready:false,amount:0};
 const [x,y]=gamepad.axes.slice(2,4);
 if(Math.abs(x)<=.25&&Math.abs(y)<=.25)return {ready:true,amount:0};
 if(!ready||Math.abs(y)<=.25||Math.abs(y)<=Math.abs(x))return {ready,amount:0};
 const t=THREE.MathUtils.clamp((Math.abs(y)-.25)/.75,0,1);
 return {ready,amount:-Math.sign(y)*t**1.7};
}
export function stickSpeed(scale){return 3*Math.sqrt(scale);}
export const SMOOTH_TURN_SPEED=Math.PI/3; // 60 degrees/s at full horizontal deflection
function stickAxis(value,power){
 const t=THREE.MathUtils.clamp((Math.abs(value)-.25)/.75,0,1);
 return t?Math.sign(value)*t**power:0;
}
// Both axes remain independent in smooth seated mode: a diagonal input
// can drive and steer on the same controller. Require neutral after a
// mode/pose change; no drift when either axis is released.
export function steeringInput(gamepad,ready){
 if(gamepad?.mapping!=='xr-standard'||gamepad.axes.length<4)return {ready:false,move:0,turn:0};
 const [x,y]=gamepad.axes.slice(2,4);
 if(Math.abs(x)<=.25&&Math.abs(y)<=.25)return {ready:true,move:0,turn:0};
 if(!ready)return {ready:false,move:0,turn:0};
 return {ready,move:stickAxis(-y,1.7),turn:stickAxis(x,1.7)};
}
// Short onset ramp; immediate stop or direction change on release/reversal.
export function rampAxis(current,target,maxSpeed,dt){
 if(!target)return 0;
 if(Math.sign(current)!==Math.sign(target))current=0;
 const limit=4*maxSpeed*Math.max(0,dt);
 return current+THREE.MathUtils.clamp(target-current,-limit,limit);
}
export function surfaceStep(start,dir,budget,scale,evaluate,allowed,poles=[]){
 if(!(budget>0)||!(scale>0))return null;
 const a=evaluate(start.re,start.im);
 if(!allowed(a)||!Number.isFinite(start.height)||Math.abs(start.height-a.magnitude)*scale>1)return null;
 const norm=Math.hypot(dir.re,dir.im);
 if(norm<1e-9)return null;
 const dx=dir.re/norm,dz=dir.im/norm;
 // Try a full flat-ground step, shorten it until its sampled 3D arc
 // fits the physical speed budget and avoids forbidden regions.
 let h=budget/scale;
 for(let attempt=0;attempt<24;attempt++){
  if(h<1e-12)return null;
  const ts=[.25,.5,.75,1];
  for(const pole of poles){
   const t=((pole-a.re)*dx-a.im*dz)/h;
   if(t>0&&t<1)ts.push(t);
  }
  ts.sort((a,b)=>a-b);
  let prev=a,distance=0,end=null,valid=true;
  for(const t of ts){
   const p=evaluate(a.re+dx*h*t,a.im+dz*h*t);
   if(!allowed(p)){valid=false;break;}
   distance+=Math.hypot(p.re-prev.re,p.im-prev.im,p.magnitude-prev.magnitude)*scale;
   prev=p;end=p;
  }
  if(!valid){h*=.5;continue;}
  if(distance>budget*1.001){h*=Math.max(.05,.98*budget/distance);continue;}
  // Preserve the current tracked floor offset; no abrupt vertical re-anchor.
  return {re:end.re,im:end.im,height:start.height+end.magnitude-a.magnitude,distance};
 }
 return null;
}
