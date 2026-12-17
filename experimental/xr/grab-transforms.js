// Pure pose updates in the lab's coordinate frame; independent of XR hardware.
// The baseline is captured on grip start and whenever the set of grips changes.
import * as THREE from 'three';

export function applySingleGrab(object,b,pose,point,mode){
  object.scale.setScalar(b.scale);
  if(mode==='turn'){
    // Rotate in place about the sculpture's center, never orbit around the controller.
    object.position.copy(b.position);
    object.quaternion.copy(pose.quat).multiply(b.poses[0].quat.clone().invert()).multiply(b.rotation);
  }else{
    // Translate along the change in the grab anchor, preserving orientation and scale.
    object.position.copy(b.position).add(point).sub(b.point);
    object.quaternion.copy(b.rotation);
  }
}
export function applyDualGrab(object,b,poses){
  const oldVector=b.poses[1].pos.clone().sub(b.poses[0].pos);
  const newVector=poses[1].pos.clone().sub(poses[0].pos);
  const d0=oldVector.length(),d=newVector.length();
  if(d0<.06||d<.04)return false;
  const rotation=new THREE.Quaternion().setFromUnitVectors(oldVector.normalize(),newVector.normalize());
  const middle=b.poses[0].pos.clone().add(b.poses[1].pos).multiplyScalar(.5);
  const nextMiddle=poses[0].pos.clone().add(poses[1].pos).multiplyScalar(.5);
  // Scale and turn about the object center; only midpoint displacement translates it.
  object.position.copy(b.position).add(nextMiddle).sub(middle);
  object.quaternion.copy(rotation).multiply(b.rotation);
  object.scale.setScalar(THREE.MathUtils.clamp(b.scale*d/d0,.16,1.10));
  return true;
}
