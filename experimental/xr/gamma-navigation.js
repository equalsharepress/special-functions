// Viewpoint transforms independent of session or hardware.
import * as THREE from 'three';
const up=new THREE.Vector3(0,1,0),forward=new THREE.Vector3(0,0,-1);
export function horizontalForward(pose){
 const d=forward.clone().applyQuaternion(pose.quat);d.y=0;
 return d.lengthSq()<.001?forward.clone():d.normalize();
}
export function yawOf(d){return Math.atan2(-d.x,-d.z);}
export function terrainPlacement(viewer,mode,yaw,point){
 const quaternion=new THREE.Quaternion().setFromAxisAngle(up,yaw);
 const scale=mode==='overview'?.105:1;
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
