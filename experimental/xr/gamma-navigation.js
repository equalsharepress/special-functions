// Viewpoint transforms independent of session or hardware.
import * as THREE from 'three';
const up=new THREE.Vector3(0,1,0),forward=new THREE.Vector3(0,0,-1);
export function horizontalForward(pose){
 const d=forward.clone().applyQuaternion(pose.quat);d.y=0;
 return d.lengthSq()<.001?forward.clone():d.normalize();
}
export function yawOf(d){return Math.atan2(-d.x,-d.z);}
export const SURFACE_SCALES=Object.freeze([1,2,4]);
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
export function isDoubleSelection(previous,next,markerHit=false){
 if(!previous||!next||previous.source!==next.source)return false;
 const dt=next.time-previous.time;
 if(dt<0||dt>500)return false;
 if(markerHit)return true;
 const tolerance=THREE.MathUtils.clamp(next.distance*.045,.12,.65);
 return previous.point.distanceTo(next.point)<=tolerance;
}
