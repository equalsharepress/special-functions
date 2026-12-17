// Optional developer-only test. Run from a checkout with Three.js 0.186.1
// installed as a local npm dependency. No build is needed to use the pages.
import assert from 'node:assert/strict';
import {harmonicGeometry,associatedLegendre,normalization,HARMONIC_RESOLUTIONS} from './harmonics-model.js';
assert.equal(associatedLegendre(1,1,0),-1);
assert.ok(Math.abs(normalization(0,0,false)-1/Math.sqrt(4*Math.PI))<1e-12);
const defaultMesh=harmonicGeometry({n:3,m:2,basis:'real',morph:1});
assert.equal(defaultMesh.index.count,160*256*6);defaultMesh.dispose();
let cases=0;
for(const resolution of Object.values(HARMONIC_RESOLUTIONS))for(const n of [0,1,5,12])for(const m of new Set([-n,0,n]))for(const basis of ['real','complex'])for(const morph of [0,.5,1]){
  const g=harmonicGeometry({n,m,basis,morph},...resolution);
  const pos=g.attributes.position.array,colors=g.attributes.color.array,normals=g.attributes.normal.array;
  let rmin=Infinity,rmax=0;
  for(let i=0;i<pos.length;i+=3){
    const r=Math.hypot(pos[i],pos[i+1],pos[i+2]);rmin=Math.min(rmin,r);rmax=Math.max(rmax,r);
  }
  assert.ok(pos.every(Number.isFinite)&&colors.every(Number.isFinite)&&normals.every(Number.isFinite),'finite geometry');
  assert.ok(Math.abs(rmax-1)<1e-5,'unit maximum radius');
  if(morph===0)assert.ok(Math.abs(rmin-1)<1e-5,'unit sphere');
  assert.ok(rmin>=1-morph-1e-5,'morph lower bound');
  assert.equal(g.index.count,resolution[0]*resolution[1]*6);
  g.dispose();cases++;
}
assert.throws(()=>harmonicGeometry({n:1,m:2,basis:'real',morph:1}),RangeError);
console.log('Harmonic geometry smoke tests passed:',cases,'cases');
