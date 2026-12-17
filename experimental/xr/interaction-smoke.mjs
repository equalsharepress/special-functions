// Node tests (install the pinned three package locally). No XR hardware required.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {applySingleGrab,applyDualGrab} from './grab-transforms.js';
import {SpatialPanel} from './xr-lab.js';
import {cloudSkyPixels,createCloudSkyTexture} from './sky-texture.js';
const v=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const q=()=>new THREE.Quaternion();
const pose=(pos,quat=q())=>({pos,quat});
const eq=(a,b)=>assert.ok(a.distanceTo(b)<1e-10, JSON.stringify({actual:a.toArray(),expected:b.toArray()}));
const obj=new THREE.Object3D();
const base={position:v(-.5,1.2,-1.6),rotation:q(),scale:.52,poses:[pose(v(-.3,.9,0))],point:v(-.4,1,-1.6)};
const quarterTurn=q().setFromAxisAngle(v(0,1,0),Math.PI/2);
const shifted=pose(v(.2,1,0),quarterTurn);
applySingleGrab(obj,base,shifted,v(.1,1.2,-1.6),'move');
eq(obj.position,v(0,1.4,-1.6));
assert.ok(obj.quaternion.angleTo(base.rotation)<1e-10);
assert.equal(obj.scale.x,.52);
applySingleGrab(obj,base,shifted,v(.1,1.2,-1.6),'turn');
eq(obj.position,base.position);eq(v(1,0,0).applyQuaternion(obj.quaternion),v(0,0,-1));
const dual={...base,poses:[pose(v(-.2,0,0)),pose(v(.2,0,0))]};
assert.ok(applyDualGrab(obj,dual,[pose(v(0,-.4,0)),pose(v(0,.4,0))]));
eq(obj.position,dual.position);eq(v(1,0,0).applyQuaternion(obj.quaternion),v(0,1,0));assert.equal(obj.scale.x,1.04);
assert.ok(applyDualGrab(obj,dual,[pose(v(.8,1,1)),pose(v(1.2,1,1))]));
eq(obj.position,dual.position.clone().add(v(1,1,1)));assert.ok(Math.abs(obj.scale.x-.52)<1e-10);
assert.ok(!applyDualGrab(obj,dual,[pose(v()),pose(v(.01,0,0))]));
// Re-baselining at the current pose when dropping back to one grip has no jump.
const rebase={position:obj.position.clone(),rotation:obj.quaternion.clone(),scale:obj.scale.x,poses:[shifted],point:v(1,2,3)};
applySingleGrab(obj,rebase,shifted,rebase.point,'move');
eq(obj.position,rebase.position);assert.ok(obj.quaternion.angleTo(rebase.rotation)<1e-10);assert.equal(obj.scale.x,rebase.scale);
// Mock only the canvas drawing surface; use real Three.js geometry/textures.
const draw=()=>{};
const ctx={setTransform:draw,clearRect:draw,fillRect:draw,strokeRect:draw,beginPath:draw,arc:draw,stroke:draw,moveTo:draw,lineTo:draw,roundRect:draw,fill:draw,fillText:draw};
let contextOptions;
globalThis.document={createElement:()=>({getContext:(_,options)=>{contextOptions=options;return ctx;}})};
const panel=new SpatialPanel();
assert.equal(panel.canvas.width,2048);assert.equal(panel.canvas.height,2048);
assert.equal(contextOptions.alpha,false);
assert.equal(panel.mesh.material.opacity,1);assert.equal(panel.mesh.material.blending,THREE.NoBlending);
assert.equal(panel.mesh.material.transparent,true);assert.ok(panel.mesh.renderOrder>=1000);
let selected=0,exits=0,optionSelected=0;
panel.configure(p=>p.button('sample','Sample',54,150,300,80,()=>selected++));
panel.configureOptions(p=>p.button('sample-option','Sample option',54,202,445,92,()=>optionSelected++));
panel.onExit=()=>exits++;
function hit(x,y){return panel.hit({x:x/1024,y:1-y/1024});}
assert.equal(hit(150,180).id,'sample');hit(150,180).action();assert.equal(selected,1);
assert.equal(hit(940,60).id,'collapse');hit(940,60).action();
assert.equal(panel.collapsed,true);assert.equal(panel.mesh.geometry.type,'CircleGeometry');assert.equal(panel.buttons.length,1);
assert.equal(hit(512,512).id,'open-menu');hit(512,512).action();
assert.equal(panel.collapsed,false);assert.equal(panel.mesh.geometry.type,'PlaneGeometry');assert.equal(hit(512,950).id,'exit');
assert.equal(hit(180,950).id,'options');hit(180,950).action();
assert.equal(panel.page,'options');assert.equal(hit(150,180),null);
assert.equal(hit(150,240).id,'sample-option');hit(150,240).action();assert.equal(optionSelected,1);
hit(940,60).action();hit(512,512).action();assert.equal(panel.page,'options');
hit(180,950).action();assert.equal(panel.page,'main');assert.equal(hit(150,180).id,'sample');
hit(512,950).action();assert.equal(exits,1);
panel.exitPending=true;panel.redraw();assert.equal(hit(512,950),null);
panel.expandedGeometry.dispose();panel.collapsedGeometry.dispose();panel.mesh.material.dispose();panel.texture.dispose();
// Test the procedural sky independently of canvas or headset.
const w=1024,h=512,pixels=cloudSkyPixels(w,h);
assert.deepEqual(pixels,cloudSkyPixels(w,h),'deterministic sky');
let min=255,max=0;
for(let y=0;y<h;y++){
  for(let x=0;x<w;x++){
    const i=4*(y*w+x);
    assert.equal(pixels[i+3],255);
    min=Math.min(min,pixels[i]);max=Math.max(max,pixels[i]);
    if(y===0||y===h-1)assert.equal(pixels[i],pixels[4*y*w]);
  }
  for(let c=0;c<3;c++)assert.ok(Math.abs(pixels[4*y*w+c]-pixels[4*(y*w+w-1)+c])<=2,'longitude seam');
}
assert.ok(max-min>10,'visible variation');
const texture=createCloudSkyTexture(64,32);
assert.equal(texture.image.width,64);assert.equal(texture.image.height,32);
assert.equal(texture.wrapS,THREE.RepeatWrapping);assert.equal(texture.generateMipmaps,true);texture.dispose();
console.log('Interaction smoke tests passed: transforms, rebase, opaque panel, options/page navigation, collapse, exit, deterministic opaque sky.');
