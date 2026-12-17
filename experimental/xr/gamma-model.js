// Snapshot-derived from explorations/gamma-landscape.html, blob fbd89c87de1674f2166a5b9468a78b0d0984e326.
// Mathematical evaluators, pole clipping/radial patches, Hadamard fade and phase/stone
// shading retained from the mobile exploration. No dependence on its UI.
import * as THREE from 'three';
export const DOMAIN=Object.freeze({xmin:-8.6,xmax:4.5,ymin:-6.3,ymax:6.3});
export const QUALITY=Object.freeze({
 standard:Object.freeze({nx:174,ny:139,poleAzimuth:48,poleOuterRings:10,poleInnerRings:28}),
 high:Object.freeze({nx:348,ny:278,poleAzimuth:80,poleOuterRings:16,poleInnerRings:46})
});
const poles = [-8, -7, -6, -5, -4, -3, -2, -1, 0];
const PI = Math.PI, TAU = 2 * PI;
const LOG_SQRT_2PI = 0.5 * Math.log(2 * PI);
const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028,
  771.32342877765313, -176.6150291621406, 12.507343278686905,
  -0.13857109526572012, 9.984369578019572e-6,
  1.5056327351493116e-7
];
const wrap = theta => Math.atan2(Math.sin(theta), Math.cos(theta));
// Actual, uncompressed |Gamma| at every mesh vertex; 1:1 spatial scale.
const heightOf = logAbs => Math.exp(logAbs);
// At true 1:1 height, pole tips turn transparent between 15 and 25.
// The radial meshes extend farther (to roughly height 32) so their open
// terminal rings are already completely invisible, never flat-capped.
// Euler: radial pole tips fade. Hadamard: the large, entire-function
// wings fade. Opaque and transparent surface pieces meet exactly at 15.
const POLE_FADE_START = 15;
const POLE_FADE_END = 25;
const poleOpacity = magnitude => {
  const t=clamp((magnitude-POLE_FADE_START)/
    (POLE_FADE_END-POLE_FADE_START),0,1);
  return 1-t*t*(3-2*t);
};
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));

// Return (log magnitude, continuously computed phase before wrapping).
// Reflection + Lanczos, with asymptotic behavior approaching the poles.
export function gammaLog(x, y) {
  if(y===0&&x<=0&&Number.isInteger(x))return [Infinity,NaN];
  if (x < 0.5) {
    const v = gammaLog(1 - x, -y);
    const sr = Math.sin(PI*x) * Math.cosh(PI*y);
    const si = Math.cos(PI*x) * Math.sinh(PI*y);
    return [Math.log(PI) - Math.log(Math.hypot(sr,si)) - v[0],
            -Math.atan2(si,sr) - v[1]];
  }
  const xr=x-1, xi=y;
  let ar=LANCZOS[0], ai=0;
  for (let k=1;k<LANCZOS.length;k++) {
    const dr=xr+k, di=xi, q=LANCZOS[k]/(dr*dr+di*di);
    ar+=q*dr; ai-=q*di;
  }
  const tr=xr+7.5, ti=xi;
  const lr=Math.log(Math.hypot(tr,ti)), li=Math.atan2(ti,tr);
  return [LOG_SQRT_2PI + (xr+0.5)*lr - xi*li - tr + Math.log(Math.hypot(ar,ai)),
          (xr+0.5)*li + xi*lr - ti + Math.atan2(ai,ar)];
}

// Hadamard's *entire* factorial interpolation.  Compute H(z) first at
// w = z-m with Re(w) <= -1/2 and then apply its exact recurrence:
//     H(w+1) = w H(w) + 1/Gamma(1-w).
// This evaluates the defining digamma formula only with arguments in the
// right half-plane, avoiding all removable singularities at positive integers.
// See also H(0)=log(2), H(1)=1, H(n)=(n-1)! for positive integers.
function digammaRight(re,im) {
  let sr=0,si=0;
  // Psi(z)=Psi(z+1)-1/z; shift to a region where the Bernoulli expansion
  // converges quickly and the truncated asymptotic remainder is tiny.
  while (re<11) {
    const d=re*re+im*im;
    sr-=re/d;si+=im/d;re+=1;
  }
  const d=re*re+im*im;
  const ur=re/d,ui=-im/d;
  const u2r=ur*ur-ui*ui,u2i=2*ur*ui;
  const u4r=u2r*u2r-u2i*u2i,u4i=2*u2r*u2i;
  const u6r=u4r*u2r-u4i*u2i,u6i=u4r*u2i+u4i*u2r;
  const u8r=u4r*u4r-u4i*u4i,u8i=2*u4r*u4i;
  const u10r=u8r*u2r-u8i*u2i,u10i=u8r*u2i+u8i*u2r;
  const u12r=u10r*u2r-u10i*u2i,u12i=u10r*u2i+u10i*u2r;
  return [sr+Math.log(Math.hypot(re,im)) -ur/2 -u2r/12+u4r/120-u6r/252+
    u8r/240-u10r/132+691*u12r/32760,
    si+Math.atan2(im,re) -ui/2 -u2i/12+u4i/120-u6i/252+
    u8i/240-u10i/132+691*u12i/32760];
}
function invGamma(re,im) {
  const [logAbs,phase]=gammaLog(re,im);
  // Reciprocal Gamma has exact zeros at the poles of Euler Gamma.
  if(logAbs===Infinity)return [0,0];
  const a=Math.exp(-logAbs);
  return [a*Math.cos(phase),-a*Math.sin(phase)];
}
export function hadamardLog(x,y) {
  const m=Math.max(0,Math.ceil(x+0.5));
  const wr=x-m;
  const aa=digammaRight(1-wr/2,-y/2);
  const bb=digammaRight((1-wr)/2,-y/2);
  const [gr,gi]=invGamma(1-wr,-y);
  const dr=(aa[0]-bb[0])/2,di=(aa[1]-bb[1])/2;
  let hr=dr*gr-di*gi,hi=dr*gi+di*gr;
  for(let j=0;j<m;j++) {
    const t=wr+j;
    const [er,ei]=invGamma(1-t,-y);
    const nr=t*hr-y*hi+er;
    hi=t*hi+y*hr+ei;
    hr=nr;
  }
  const magnitude=Math.hypot(hr,hi);
  return [Math.log(Math.max(magnitude,1e-290)),Math.atan2(hi,hr)];
}
export function evaluateGamma(kind,re,im){
 const [logAbs,raw]=(kind==='hadamard'?hadamardLog:gammaLog)(re,im);
 const magnitude=Math.exp(logAbs),phase=wrap(raw);
 return {re,im,logAbs,magnitude,phase,real:magnitude*Math.cos(phase),imag:magnitude*Math.sin(phase)};
}
export function travelAllowed(p){
 return !!p&&Number.isFinite(p.magnitude)&&p.magnitude<=15&&p.re>=DOMAIN.xmin+.02&&p.re<=DOMAIN.xmax-.02&&p.im>=DOMAIN.ymin+.02&&p.im<=DOMAIN.ymax-.02;
}
export function buildGammaLandscape(kind='euler',quality='standard'){
 if(!['euler','hadamard'].includes(kind)||!QUALITY[quality])throw new RangeError('Invalid Gamma landscape preset');
 const cfg={...DOMAIN,...QUALITY[quality],poleOuterRadius:.34,poleTopMagnitude:32};
 const group=new THREE.Group(),functionGroups={euler:group,hadamard:group};
 let buildingFunction=kind;
const surfaces=[]; // [{mesh,logs,phases,functionKey}], all in world-space geometry
const color=new THREE.Color();
function colorAt(phase) {
  const hue=((wrap(phase)/TAU)%1+1)%1;
  color.setHSL(hue,0.81,0.54,THREE.SRGBColorSpace);
  return [color.r,color.g,color.b];
}
function makeVertex(target,re,im,offsetX=0) {
  const [logAbs,ang]=gammaLog(re,im);
  if (!Number.isFinite(logAbs) || !Number.isFinite(ang)) throw Error('Nonfinite gamma sample');
  const phase=wrap(ang);
  target.pos.push(re-offsetX,heightOf(logAbs),im);
  target.col.push(...colorAt(phase));
  target.logs.push(logAbs);target.phases.push(phase);
  return target.logs.length-1;
}
function emptyMeshData() {return {pos:[],col:[],logs:[],phases:[],indices:[]};}
function finishMesh(data,xOffset=0) {
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(data.pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(data.col,3));
  geo.setIndex(data.indices);
  geo.computeVertexNormals();
  const mat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(geo,mat);
  mesh.position.x=xOffset;
  mesh.frustumCulled=false;
  functionGroups[buildingFunction].add(mesh);
  surfaces.push({mesh,logs:data.logs,phases:data.phases,functionKey:buildingFunction});
  return mesh;
}

// Clip regular-grid triangles exactly along the circle at each pole.
// This avoids the stair-step holes and unnecessary overlapping surfaces.

if(kind==='euler'){
const data=emptyMeshData();
const stride=cfg.nx+1;
const dx=(cfg.xmax-cfg.xmin)/cfg.nx, dz=(cfg.ymax-cfg.ymin)/cfg.ny;
for (let j=0;j<=cfg.ny;j++) {
  const im=cfg.ymin+j*dz;
  for (let i=0;i<=cfg.nx;i++) {
    const re=cfg.xmin+i*dx;
    const d=data.logs.length;
    // Sampling near exact poles is avoided; interiors are later discarded.
    if (poles.some(p=>Math.abs(re-p)<1e-12 && Math.abs(im)<1e-12)) {
      data.pos.push(re,0,im);data.col.push(0,0,0);
      data.logs.push(NaN);data.phases.push(0);
    } else makeVertex(data,re,im);
  }
}
const r2=cfg.poleOuterRadius**2;
function triangle(a,b,c) {
  const ids=[a,b,c];
  // Only one pole can intersect a triangle: centers are separated by 1,
  // while the radius is 0.34 and grid cells are much smaller.
  let nearPole=null;
  for (const p of poles) {
    if (ids.some(q=> {
      const xx=data.pos[3*q]-p,zz=data.pos[3*q+2];
      return xx*xx+zz*zz < (cfg.poleOuterRadius+Math.max(dx,dz))**2;
    })) { nearPole=p;break; }
  }
  if (nearPole===null) {data.indices.push(a,b,c);return;}
  const outside=q=>{
    const xx=data.pos[3*q]-nearPole,zz=data.pos[3*q+2];
    return xx*xx+zz*zz>=r2;
  };
  const flags=ids.map(outside);
  if (flags.every(Boolean)) {data.indices.push(a,b,c);return;}
  if (flags.every(v=>!v)) return;
  function intersection(p,q) {
    const ax=data.pos[3*p]-nearPole,az=data.pos[3*p+2];
    const bx=data.pos[3*q]-nearPole-ax,bz=data.pos[3*q+2]-az;
    const A=bx*bx+bz*bz, B=2*(ax*bx+az*bz),C=ax*ax+az*az-r2;
    const disc=Math.max(0,B*B-4*A*C);
    const u1=(-B-Math.sqrt(disc))/(2*A),u2=(-B+Math.sqrt(disc))/(2*A);
    const t=clamp((u1>=-1e-8&&u1<=1+1e-8)?u1:u2,0,1);
    const re=nearPole+ax+t*bx, im=az+t*bz;
    return makeVertex(data,re,im);
  }
  const clip=[];
  for (let k=0;k<3;k++) {
    const p=ids[(k+2)%3],q=ids[k];
    const op=flags[(k+2)%3],oq=flags[k];
    if (op && oq) clip.push(q);
    else if (op && !oq) clip.push(intersection(p,q));
    else if (!op && oq) clip.push(intersection(p,q),q);
  }
  for (let k=1;k+1<clip.length;k++) data.indices.push(clip[0],clip[k],clip[k+1]);
}
for (let j=0;j<cfg.ny;j++) for (let i=0;i<cfg.nx;i++) {
  const a=j*stride+i,b=a+1,d=a+stride,c=d+1;
  triangle(a,c,b);triangle(a,d,c);
}
finishMesh(data);

// Adaptive radial patches: climb each simple pole to a chosen magnitude
// threshold while keeping the tiny endpoint open. Heights use actual
// |Gamma|; all colors are evaluated directly, including the inner ring.
for (const p of poles) {
  const patch=emptyMeshData();
  const n=Math.abs(p);
  let logFactorial=0;
  for (let i=2;i<=n;i++) logFactorial+=Math.log(i);
  // Near z = -n, |Gamma(z)| ~ 1/(n! |z+n|).
  const rMin=Math.exp(-Math.log(cfg.poleTopMagnitude)-logFactorial);
  const rTransition=0.12;
  const radii=[];
  for (let j=0;j<=cfg.poleOuterRings;j++)
    radii.push(cfg.poleOuterRadius+(rTransition-cfg.poleOuterRadius)*j/cfg.poleOuterRings);
  for (let j=1;j<=cfg.poleInnerRings;j++)
    radii.push(rTransition*Math.pow(rMin/rTransition,j/cfg.poleInnerRings));
  const az=cfg.poleAzimuth;
  for (const r of radii) for (let k=0;k<az;k++) {
    const a=TAU*k/az;
    makeVertex(patch,p+r*Math.cos(a),r*Math.sin(a),p);
  }
  for (let j=0;j+1<radii.length;j++) for (let k=0;k<az;k++) {
    const kn=(k+1)%az;
    const a=j*az+k,b=(j+1)*az+k,c=j*az+kn,d=(j+1)*az+kn;
    patch.indices.push(a,b,c,b,d,c);
  }
  // Begin the transparent material a few units before the visible fade starts.
  // This ensures the material join stays completely opaque at every azimuth,
  // even around distant poles where the radial rings are coarsely spaced.
  // Both sections use the normals of the *complete* patch, so
  // there is no lighting discontinuity at the join. Vertex alpha removes
  // the artificial hard upper edge without suggesting a finite pole cap.
  const fullIndices=patch.indices;
  const splitRadius=Math.exp(-Math.log(10)-logFactorial);
  const splitRing=Math.max(1,Math.min(radii.length-2,
    radii.findIndex(r=>r<=splitRadius)));
  const baseIndices=[],tipIndices=[];
  for(let j=0;j+1<radii.length;j++) {
    const to=(j<splitRing?baseIndices:tipIndices);
    const offset=j*az;
    // Each ring band contains two triangles per azimuth segment.
    const from=offset*6,toIndex=(offset+az)*6;
    for(let k=from;k<toIndex;k++) to.push(fullIndices[k]);
  }
  const baseMesh=finishMesh(patch,p);
  const tipGeo=baseMesh.geometry.clone();
  baseMesh.geometry.setIndex(baseIndices);
  tipGeo.setIndex(tipIndices);
  const rgba=[];
  for(let j=0;j<patch.logs.length;j++) {
    const alpha=poleOpacity(Math.exp(patch.logs[j]));
    rgba.push(patch.col[3*j],patch.col[3*j+1],patch.col[3*j+2],alpha);
  }
  tipGeo.setAttribute('color',new THREE.Float32BufferAttribute(rgba,4));
  const tipMat=new THREE.MeshLambertMaterial({vertexColors:true,
    side:THREE.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true});
  const tipMesh=new THREE.Mesh(tipGeo,tipMat);
  tipMesh.position.x=p;
  tipMesh.frustumCulled=false;
  tipMesh.renderOrder=1;
  functionGroups.euler.add(tipMesh);
  surfaces.push({mesh:tipMesh,logs:patch.logs,phases:patch.phases,poleFade:true,functionKey:'euler'});
}
}else{
buildingFunction='hadamard';
const had=emptyMeshData();
const hStride=cfg.nx+1;
const hadAlpha=[];
for(let j=0;j<=cfg.ny;j++) {
  const im=cfg.ymin+j*(cfg.ymax-cfg.ymin)/cfg.ny;
  for(let i=0;i<=cfg.nx;i++) {
    const re=cfg.xmin+i*(cfg.xmax-cfg.xmin)/cfg.nx;
    const [logAbs,raw]=hadamardLog(re,im);
    const mag=Math.exp(logAbs);
    const phase=wrap(raw);
    had.pos.push(re,Math.min(mag,26),im);
    had.col.push(...colorAt(phase)); // EXACTLY 3 components per vertex.
    hadAlpha.push(poleOpacity(mag)); // Separate, one component per vertex.
    had.logs.push(logAbs);had.phases.push(phase);
  }
}

// Clip triangles precisely at height 15. This gives the solid surface a
// mathematically clean edge at the very start of the fade, removing the
// discontinuity at ~11.5 in v3.0. Crossing edges share interpolated vertices
// between the two pieces, so there is neither a gap nor an overlap.
const hadOpaqueIndices=[],hadFadeIndices=[];
const cutCache=new Map();
function edgeAtFade(a,b) {
  const key=a<b?`${a},${b}`:`${b},${a}`;
  if(cutCache.has(key)) return cutCache.get(key);
  const ya=had.pos[3*a+1],yb=had.pos[3*b+1];
  const t=(POLE_FADE_START-ya)/(yb-ya);
  const x=had.pos[3*a]+t*(had.pos[3*b]-had.pos[3*a]);
  const z=had.pos[3*a+2]+t*(had.pos[3*b+2]-had.pos[3*a+2]);
  // Phase is a circle, not a real-valued scalar: interpolate its complex
  // unit vector so the -pi / +pi branch cut does not create color seams.
  const cr=(1-t)*Math.cos(had.phases[a])+t*Math.cos(had.phases[b]);
  const ci=(1-t)*Math.sin(had.phases[a])+t*Math.sin(had.phases[b]);
  const phase=Math.atan2(ci,cr);
  const id=had.logs.length;
  had.pos.push(x,POLE_FADE_START,z);
  had.col.push(...colorAt(phase));
  had.logs.push(Math.log(POLE_FADE_START));had.phases.push(phase);
  hadAlpha.push(1);
  cutCache.set(key,id);
  return id;
}
function sliceHadTriangle(a,b,c,above) {
  const ids=[a,b,c],out=[];
  for(let k=0;k<3;k++) {
    const p=ids[k],q=ids[(k+1)%3];
    const hp=had.pos[3*p+1],hq=had.pos[3*q+1];
    const inP=above?hp>=POLE_FADE_START:hp<=POLE_FADE_START;
    const inQ=above?hq>=POLE_FADE_START:hq<=POLE_FADE_START;
    if(inP) out.push(p);
    if(inP!==inQ) out.push(edgeAtFade(p,q));
  }
  const dest=above?hadFadeIndices:hadOpaqueIndices;
  for(let k=1;k+1<out.length;k++)dest.push(out[0],out[k],out[k+1]);
}
for(let j=0;j<cfg.ny;j++) for(let i=0;i<cfg.nx;i++) {
  const a=j*hStride+i,b=a+1,d=a+hStride,c=d+1;
  for(const ids of [[a,c,b],[a,d,c]]) {
    sliceHadTriangle(...ids,false);
    sliceHadTriangle(...ids,true);
  }
}
// Compute normals on the full manifold for consistent lighting at the seam.
had.indices=[...hadOpaqueIndices,...hadFadeIndices];
const hadBase=finishMesh(had);
const hadTipGeo=hadBase.geometry.clone();
hadBase.geometry.setIndex(hadOpaqueIndices);
hadTipGeo.setIndex(hadFadeIndices);
const tipColors=new Float32Array(hadAlpha.length*4);
for(let i=0;i<hadAlpha.length;i++) {
  tipColors[4*i]=had.col[3*i];
  tipColors[4*i+1]=had.col[3*i+1];
  tipColors[4*i+2]=had.col[3*i+2];
  tipColors[4*i+3]=hadAlpha[i];
}
hadTipGeo.setAttribute('color',new THREE.Float32BufferAttribute(tipColors,4));
const hadTipMat=new THREE.MeshLambertMaterial({vertexColors:true,
  side:THREE.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true});
const hadTip=new THREE.Mesh(hadTipGeo,hadTipMat);
hadTip.frustumCulled=false;
hadTip.renderOrder=1;
functionGroups.hadamard.add(hadTip);
surfaces.push({mesh:hadTip,logs:had.logs,phases:had.phases,
  functionKey:'hadamard',heightFade:true});
buildingFunction='euler';
}
// The color wheel represents a periodic variable. Interpolating hue as
// ordinary RGB vertex colors can produce false diagonal/moire bands where
// phase wraps at +/-pi. Transfer the unit complex phase to the fragment
// shader, interpolate it across each triangle, and form the color there.
// Leave alpha in the standard Three.js vertex-color pipeline.
function installContinuousPhaseShader(material) {
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
attribute vec2 phaseUnit;
varying vec2 vPhaseUnit;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
vPhaseUnit=phaseUnit;`);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
varying vec2 vPhaseUnit;
vec3 continuousPhaseColor(vec2 p) {
float angle=atan(p.y,p.x);
float hue=fract(angle/6.283185307179586+1.0);
vec3 h=clamp(abs(mod(hue*6.0+vec3(0.0,4.0,2.0),6.0)-3.0)-1.0,0.0,1.0);
vec3 srgb=(vec3(0.54-0.46*0.81)+0.92*0.81*h);
vec3 linearLow=srgb/12.92;
vec3 linearHigh=pow((srgb+0.055)/1.055,vec3(2.4));
return mix(linearLow,linearHigh,step(vec3(0.04045),srgb));
}`)
      .replace('#include <color_fragment>',`#include <color_fragment>
diffuseColor.rgb=continuousPhaseColor(vPhaseUnit);`);
  };
  material.customProgramCacheKey=()=> 'gamma-continuous-phase-v1';
  material.needsUpdate=true;
}

// Two shading options, both using the same vertex positions/normals.
// Keep independent color buffers so switching modes never reevaluates Gamma.
// Pole tips retain the original fourth (opacity) channel in both styles.
const stoneLow=new THREE.Color(0x8799a1);
const stoneHigh=new THREE.Color(0xc7c3b4);
const stoneWork=new THREE.Color();
for(const surface of surfaces) {
  const geo=surface.mesh.geometry;
  const coords=geo.getAttribute('position');
  const phaseColors=geo.getAttribute('color');
  const channels=phaseColors.itemSize; // 3 for opaque ground, 4 for fading tips
  const stoneData=new Float32Array(coords.count*channels);
  for(let i=0;i<coords.count;i++) {
    const x=coords.getX(i)+surface.mesh.position.x;
    const z=coords.getZ(i),h=coords.getY(i);
    // Very gentle warm/cool mineral variation, without a noisy texture map.
    const blend=clamp((Math.log1p(Math.max(h,0))-0.15)/5.4,0,1)*0.55;
    stoneWork.copy(stoneLow).lerp(stoneHigh,blend);
    const grain=1+0.025*Math.sin(1.61*x+0.49*z)*Math.sin(1.28*z-0.43*x)
      +0.012*Math.sin(5.1*x+2.7*z);
    const index=i*channels;
    stoneData[index]=stoneWork.r*grain;
    stoneData[index+1]=stoneWork.g*grain;
    stoneData[index+2]=stoneWork.b*grain;
    if(channels===4)stoneData[index+3]=phaseColors.getW(i);
  }
  // Each mesh has precisely one periodic phase vector per position vertex.
  // RGBA is only used on the fading pieces; opaque pieces are RGB.
  if(phaseColors.count!==coords.count) throw Error('Gamma vertex-color layout mismatch');
  if(surface.logs.length!==coords.count) throw Error('Gamma phase layout mismatch');
  const vectors=new Float32Array(coords.count*2);
  for(let i=0;i<coords.count;i++) {
    vectors[2*i]=Math.cos(surface.phases[i]);
    vectors[2*i+1]=Math.sin(surface.phases[i]);
  }
  geo.setAttribute('phaseUnit',new THREE.Float32BufferAttribute(vectors,2));
  if(surface.heightFade) {
    if(channels!==4) throw Error('Hadamard wing opacity attribute missing');
    // The RGB+A attribute must contain actual fractional opacities.
    let hasPartialAlpha=false;
    for(let i=0;i<coords.count;i++) {
      const a=phaseColors.getW(i);
      if(a>0.01 && a<0.99) {hasPartialAlpha=true;break;}
    }
    if(!hasPartialAlpha) throw Error('Hadamard wing fade has no intermediate alpha');
  }
  surface.phaseColors=phaseColors;
  surface.stoneColors=new THREE.Float32BufferAttribute(stoneData,channels);
  surface.phaseMaterial=surface.mesh.material;
  installContinuousPhaseShader(surface.phaseMaterial);
  surface.stoneMaterial=new THREE.MeshStandardMaterial({
    vertexColors:true,side:THREE.DoubleSide,roughness:0.96,metalness:0,
    transparent:!!(surface.poleFade||surface.heightFade),
    depthWrite:!(surface.poleFade||surface.heightFade),
    forceSinglePass:!!(surface.poleFade||surface.heightFade)
  });
}
// Derive contour segments on each triangle in the actual rendered meshes.
// The steep pole meshes therefore also carry contours, without a height offset.
const logLevels=Array.from({length:13},(_,k)=>-12+2*k); // -12 ... +12
const phaseLevels=Array.from({length:8},(_,k)=>-PI+k*PI/4);
function makeContours(kind,whichFunction) {
  const levels=kind==='mag'?logLevels:phaseLevels;
  const out=[],contourColors=[];
  for (const {mesh,logs,phases,poleFade=false,heightFade=false,functionKey} of surfaces) {
    if (functionKey!==whichFunction) continue;
    const pp=mesh.geometry.getAttribute('position').array;
    const ids=mesh.geometry.index.array;
    const ox=mesh.position.x;
    function hit(a,b,L) {
      let u,v;
      if (kind==='mag') {u=logs[a]-L;v=logs[b]-L;}
      else {u=Math.sin(phases[a]-L);v=Math.sin(phases[b]-L);}
      if (!Number.isFinite(u)||!Number.isFinite(v)||u*v>=0) return null;
      const t=u/(u-v);
      if (kind==='phase') {
        const cs=(1-t)*Math.cos(phases[a]-L)+t*Math.cos(phases[b]-L);
        if (cs<=0) return null; // omit roots L+pi
      }
      return [pp[3*a]+ox+t*(pp[3*b]-pp[3*a]),
        pp[3*a+1]+t*(pp[3*b+1]-pp[3*a+1])+0.016,
        pp[3*a+2]+t*(pp[3*b+2]-pp[3*a+2])];
    }
    for (let ix=0;ix<ids.length;ix+=3) {
      const a=ids[ix],b=ids[ix+1],c=ids[ix+2];
      const V=kind==='mag'?logs:phases;
      const lo=Math.min(V[a],V[b],V[c]);
      const hi=Math.max(V[a],V[b],V[c]);
      for (const L of levels) {
        if (kind==='mag'&&(L<=lo||L>=hi)) continue;
        const seg=[];
        for (const [p,q] of [[a,b],[b,c],[c,a]]) {
          const result=hit(p,q,L);
          if (result) seg.push(result);
        }
        if (seg.length===2) {
          out.push(...seg[0],...seg[1]);
          const baseColor=kind==='mag'?[0.027,0.09,0.165]:[0.957,0.973,1];
          for (const xyz of seg) contourColors.push(...baseColor,
            (poleFade||heightFade)?poleOpacity(xyz[1]-0.016):1);
        }
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(out,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(contourColors,4));
  const mat=new THREE.LineBasicMaterial({vertexColors:true,
    opacity:kind==='mag'?0.62:0.65,transparent:true,depthWrite:false});
  const lines=new THREE.LineSegments(geo,mat);
  lines.frustumCulled=false;functionGroups[whichFunction].add(lines);
  return lines;
}
 const contourLines={mag:null,phase:null};
 function setContour(type,visible){
  if(!['mag','phase'].includes(type))throw new RangeError('Invalid contour type');
  if(visible&&!contourLines[type])contourLines[type]=makeContours(type,kind);
  if(contourLines[type])contourLines[type].visible=visible;
 }
 function contourSegments(){
  return Object.values(contourLines).reduce((n,line)=>n+(line?.visible?line.geometry.attributes.position.count/2:0),0);
 }
 let triangles=0;
 for(const s of surfaces)triangles+=s.mesh.geometry.index.count/3;
 function setColorMode(mode){
  for(const s of surfaces){
   s.mesh.geometry.setAttribute('color',mode==='phase'?s.phaseColors:s.stoneColors);
   s.mesh.material=mode==='phase'?s.phaseMaterial:s.stoneMaterial;
  }
 }
 function dispose(){
  for(const s of surfaces){s.mesh.geometry.dispose();s.phaseMaterial.dispose();s.stoneMaterial.dispose();}
  for(const line of Object.values(contourLines))if(line){line.geometry.dispose();line.material.dispose();}
  group.clear();
 }
 return {group,surfaces,triangles,setColorMode,setContour,contourSegments,dispose};
}
