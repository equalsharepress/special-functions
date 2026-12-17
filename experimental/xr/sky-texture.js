// Derived from the original mobile spherical harmonics' seeded multiscale
// cloud texture. All generation is deterministic and is done only on demand.
import * as THREE from 'three';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function cloudSkyPixels(w=1024,h=512,seed=75121){
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<2||h<2)throw new RangeError('Invalid sky size');
  const pixels=new Uint8Array(w*h*4);
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  function layer(nx,ny){
    const values=Float32Array.from({length:nx*ny},rand);
    return (u,v)=>{
      const fx=u*nx,fy=Math.min(v*ny,ny-1.00001);
      const ix=Math.floor(fx),iy=Math.floor(fy);
      const tx=(fx-ix)**2*(3-2*(fx-ix)),ty=(fy-iy)**2*(3-2*(fy-iy));
      const a=values[iy*nx+(ix%nx)],b=values[iy*nx+((ix+1)%nx)];
      const cc=values[Math.min(iy+1,ny-1)*nx+(ix%nx)];
      const d=values[Math.min(iy+1,ny-1)*nx+((ix+1)%nx)];
      return (a+(b-a)*tx)*(1-ty)+(cc+(d-cc)*tx)*ty;
    };
  }
  const large=layer(10,5),medium=layer(26,13),fine=layer(54,27);
  const lerp=(a,b,t)=>a+(b-a)*t;
  for(let y=0;y<h;y++){
    const v=y/(h-1),horizon=Math.exp(-Math.pow((v-.51)/.235,2));
    const below=clamp((v-.56)/.28,0,1);
    const r=lerp(23,43,horizon)-6*below;
    const g=lerp(34,59,horizon)-7*below;
    const b=lerp(47,76,horizon)-8*below;
    // Fade longitude-dependent texture at the poles to avoid polar pinching.
    const polar=Math.sin(Math.PI*v);
    for(let x=0;x<w;x++){
      const u=x/w;
      const clouds=(large(u,v)-.5)*1.3+(medium(u,v)-.5)*.6+(fine(u,v)-.5)*.1;
      const haze=clouds*(6+15*horizon)*polar;
      const i=4*(y*w+x);
      pixels[i]=Math.round(clamp(r+haze,0,255));pixels[i+1]=Math.round(clamp(g+haze,0,255));
      pixels[i+2]=Math.round(clamp(b+haze*1.06,0,255));pixels[i+3]=255;
    }
  }
  return pixels;
}
export function createCloudSkyTexture(w=1024,h=512){
  const tex=new THREE.DataTexture(cloudSkyPixels(w,h),w,h,THREE.RGBAFormat);
  tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=THREE.RepeatWrapping;
  tex.flipY=true;tex.generateMipmaps=true;
  tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;
  tex.needsUpdate=true;return tex;
}
