// Derived from explorations/spherical-harmonics-explorer.html at commit
// 21f7ff58b4f3d21dfe4c28070785edc774786105 (blob 669a89fcd67c2f2c327e11f7ca2ba2b7a7445eca).
// Same associated Legendre recurrence, normalization, signs, phase convention,
// mesh topology, and palette. XR adds a continuous sphere-to-radial morph and
// configurable sampling (v0.3 restores the original 160 x 256 default).
import * as THREE from 'three';
const TAU=2*Math.PI;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  // Associated Legendre polynomial including the Condon–Shortley (-1)^m.
  function associatedLegendre(n,k,x) {
    let pmm=1;
    if(k) {
      const t=Math.sqrt(Math.max(0,(1-x)*(1+x)));
      for(let j=1;j<=k;j++)pmm*=-(2*j-1)*t;
    }
    if(n===k)return pmm;
    let p0=pmm,p1=x*(2*k+1)*pmm;
    if(n===k+1)return p1;
    for(let ell=k+2;ell<=n;ell++){
      const next=((2*ell-1)*x*p1-(ell+k-1)*p0)/(ell-k);
      p0=p1;p1=next;
    }
    return p1;
  }
  function normalization(n,k,real) {
    let ratio=1; // (n-k)!/(n+k)!, without huge factorials
    for(let j=n-k+1;j<=n+k;j++) ratio/=j;
    return Math.sqrt((2*n+1)/(4*Math.PI)*ratio*(real&&k?2:1));
  }


export {associatedLegendre,normalization};
export const HARMONIC_RESOLUTIONS=Object.freeze({standard:Object.freeze([120,192]),high:Object.freeze([160,256])});
export function harmonicGeometry({n,m,basis,morph},nTheta=160,nPhi=256) {
  if(!Number.isInteger(n)||n<0||n>12||!Number.isInteger(m)||Math.abs(m)>n)throw new RangeError("Invalid n,m");
  if(!['real','complex'].includes(basis)||!Number.isFinite(morph)||morph<0||morph>1)throw new RangeError("Invalid representation");
  if(!Number.isInteger(nTheta)||!Number.isInteger(nPhi)||nTheta<2||nPhi<3||(nTheta+1)*(nPhi+1)>65535)throw new RangeError("Invalid mesh resolution");
  const positive=new THREE.Color(0x18839c),negative=new THREE.Color(0xd65f4e);
  const neutral=new THREE.Color(0xf0eee9),scratchColor=new THREE.Color();
  const phaseColor=new THREE.Color();
    const complex=basis==="complex",k=Math.abs(m);
    const norm=normalization(n,k,!complex);
    // Seam vertices are duplicated for texture/color continuity and averaged normals.
    const cols=nPhi+1,vertexCount=(nTheta+1)*cols;
    const positions=new Float32Array(3*vertexCount);
    const colors=new Float32Array(3*vertexCount);
    const values=new Float64Array(vertexCount);
    const phases=complex?new Float64Array(vertexCount):null;
    let maxAbs=0;
    for(let i=0;i<=nTheta;i++) {
      const theta=Math.PI*i/nTheta;
      const leg=norm*associatedLegendre(n,k,Math.cos(theta));
      for(let j=0;j<=nPhi;j++) {
        const phi=TAU*j/nPhi,index=i*cols+j;
        if(complex) {
          // Y_n^k = N P_n^k(cos θ) e^{ikφ}; Y_n^{-k}=(-1)^k conjugate(Y_n^k).
          // Condon–Shortley is already included in associatedLegendre().
          values[index]=Math.abs(leg);
          phases[index]=m*phi+(leg<0?Math.PI:0)+(m<0&&(k%2)?Math.PI:0);
        }else {
          values[index]=leg*(k===0?1:m>0?Math.cos(k*phi):Math.sin(k*phi));
        }
        maxAbs=Math.max(maxAbs,Math.abs(values[index]));
      }
    }
    maxAbs=Math.max(maxAbs,1e-15);
    for(let i=0;i<=nTheta;i++) {
      const theta=Math.PI*i/nTheta,sinTheta=Math.sin(theta),cosTheta=Math.cos(theta);
      for(let j=0;j<=nPhi;j++) {
        const index=i*cols+j,value=values[index];
        const amplitude=clamp(Math.abs(value)/maxAbs,0,1);
        const radius=(1-morph)+morph*amplitude;
        const phi=TAU*j/nPhi;
        positions[3*index]=radius*sinTheta*Math.cos(phi);
        positions[3*index+1]=radius*sinTheta*Math.sin(phi);
        positions[3*index+2]=radius*cosTheta;
        if(complex) {
          const hue=((phases[index]/TAU)%1+1)%1;
          phaseColor.setHSL(hue,.78,.53);
          scratchColor.copy(neutral).lerp(phaseColor,Math.pow(amplitude,.53));
        } else {
          scratchColor.copy(neutral).lerp(value>=0?positive:negative,Math.pow(amplitude,.58));
        }
        scratchColor.toArray(colors,3*index);
      }
    }
    const indices=new Uint16Array(nTheta*nPhi*6);
    let p=0;
    for(let i=0;i<nTheta;i++)for(let j=0;j<nPhi;j++){
      const a=i*cols+j,b=a+cols;
      indices[p++]=a;indices[p++]=b;indices[p++]=a+1;
      indices[p++]=b;indices[p++]=b+1;indices[p++]=a+1;
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.BufferAttribute(positions,3));
    geo.setAttribute("color",new THREE.BufferAttribute(colors,3));
    geo.setIndex(new THREE.BufferAttribute(indices,1));
    geo.computeVertexNormals();
    // Avoid a false longitudinal crease where φ=0 wraps to 2π.
    const normals=geo.attributes.normal;
    for(let i=0;i<=nTheta;i++) {
      const a=i*cols,b=a+nPhi;
      const x=normals.getX(a)+normals.getX(b),y=normals.getY(a)+normals.getY(b),z=normals.getZ(a)+normals.getZ(b);
      const size=Math.hypot(x,y,z)||1;
      normals.setXYZ(a,x/size,y/size,z/size);
      normals.setXYZ(b,x/size,y/size,z/size);
    }
    normals.needsUpdate=true;

  return geo;
}
