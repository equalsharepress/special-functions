import {THREE,createLab} from './xr-lab.js?v=0.3';
import {harmonicGeometry,HARMONIC_RESOLUTIONS} from './harmonics-model.js?v=0.3';
const $=id=>document.getElementById(id);
const state={n:3,m:2,basis:'real',morph:1,quality:'high'};
const lab=createLab({
  onFrame:()=>{if(scheduled)rebuild();},
  drawExtraOptions:p=>{
    p.text('Harmonic mesh detail',54,552,40,'#e6f4f4',600);
    p.button('mesh-standard','Standard',54,600,445,92,()=>change({quality:'standard'}),{active:state.quality==='standard'});
    p.button('mesh-high','High',525,600,445,92,()=>change({quality:'high'}),{active:state.quality==='high'});
    p.text(state.quality==='high'?'160 × 256 · 81,920 triangles':'120 × 192 · 46,080 triangles',54,742,36,'#bdd4db');
  }
});
const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,metalness:0,side:THREE.DoubleSide});
let mesh=null,scheduled=false;
function rebuild(){
  scheduled=false;
  const geometry=harmonicGeometry(state,...HARMONIC_RESOLUTIONS[state.quality]);
  if(!mesh){
    mesh=new THREE.Mesh(geometry,material);
    // The source model uses mathematical z-up. Rotate into XR's y-up frame.
    mesh.rotation.x=-Math.PI/2;lab.object.add(mesh);
  }else {mesh.geometry.dispose();mesh.geometry=geometry;}
}
function change(patch){
  Object.assign(state,patch);
  state.n=Math.max(0,Math.min(12,state.n));
  state.m=Math.max(-state.n,Math.min(state.n,state.m));
  state.morph=Math.max(0,Math.min(1,state.morph));
  sync();
  scheduled=true;
}
function morphLabel(){return state.morph===0?'Unit sphere':state.morph===1?'Radial':Math.round(state.morph*100)+'% radial';}
function sync(){
  $('n').textContent=state.n;$('m').textContent=state.m;
  $('n-minus').disabled=state.n===0;$('n-plus').disabled=state.n===12;
  $('m-minus').disabled=state.m===-state.n;$('m-plus').disabled=state.m===state.n;
  $('real').setAttribute('aria-pressed',state.basis==='real');
  $('complex').setAttribute('aria-pressed',state.basis==='complex');
  $('sphere').setAttribute('aria-pressed',state.morph===0);
  $('radial').setAttribute('aria-pressed',state.morph===1);
  $('morph').value=state.morph;$('morph-value').textContent=morphLabel();
  $('mesh-toggle').textContent='Mesh: '+(state.quality==='high'?'High':'Standard');
  $('mesh-toggle').setAttribute('aria-pressed',state.quality==='high');
  $('heading').textContent=(state.basis==='real'?'Real':'Complex')+' harmonic · n = '+state.n+', m = '+state.m;
  $('real-legend').hidden=state.basis!=='real';$('complex-legend').hidden=state.basis!=='complex';
  $('caption').textContent=state.basis==='real'?'Blue positive, red negative; pale near nodes. Radius interpolates between one and normalized magnitude.':'Hue encodes phase; pale near nodes. Radius interpolates between one and normalized magnitude. '+(state.m!==0?'Phase winds '+state.m+' times azimuthally.':'Axisymmetric.');
  lab.panel.redraw();
}
for(const key of ['n','m']){
  $(key+'-minus').onclick=()=>change({[key]:state[key]-1});
  $(key+'-plus').onclick=()=>change({[key]:state[key]+1});
}
$('real').onclick=()=>change({basis:'real'});$('complex').onclick=()=>change({basis:'complex'});
$('morph').oninput=e=>change({morph:Number(e.target.value)});
$('sphere').onclick=()=>change({morph:0});$('radial').onclick=()=>change({morph:1});
$('reset').onclick=()=>lab.resetPose();
$('mesh-toggle').onclick=()=>change({quality:state.quality==='high'?'standard':'high'});
lab.panel.configure(p=>{
  const {n,m,basis,morph}=state;
  p.text('Spherical harmonics',54,59,50,'#f1f8fa',700);
  p.text('n = '+n+'     m = '+m,54,128,44,'#a9ede4',600);
  const step=(key,label,value,y,min,max)=>{
    p.text(label,54,y+45,42);
    p.button(key+'-', '−',430,y,120,90,()=>change({[key]:value-1}),{disabled:value<=min});
    p.text(String(value),650,y+45,46,'#edf4f7',650,'center');
    p.button(key+'+', '+',750,y,220,90,()=>change({[key]:value+1}),{disabled:value>=max});
  };
  step('n','Degree n',n,184,0,12);step('m','Order m',m,290,-n,n);
  p.button('real','Real',54,414,445,88,()=>change({basis:'real'}),{active:basis==='real'});
  p.button('complex','Complex',525,414,445,88,()=>change({basis:'complex'}),{active:basis==='complex'});
  p.text('Geometry',54,559,38);
  p.text(morphLabel(),970,559,36,'#a9ede4',500,'right');
  p.button('sphere','Sphere',54,610,225,82,()=>change({morph:0}),{active:morph===0});
  p.button('morph-','−',294,610,125,82,()=>change({morph:Math.max(0,Math.round((morph-.1)*10)/10)}),{disabled:morph===0});
  p.button('morph+','+',434,610,125,82,()=>change({morph:Math.min(1,Math.round((morph+.1)*10)/10)}),{disabled:morph===1});
  p.button('radial','Radial',574,610,396,82,()=>change({morph:1}),{active:morph===1});
  if(basis==='real'){
    p.text('Blue  +',54,740,35,'#6ccee0',600);p.text('Red  −',330,740,35,'#f59a88',600);p.text('Pale: nodes',620,740,35,'#dce9ec');
  }else{
    p.text('Hue: phase',54,740,35,'#dce9ec',600);
    const c=p.ctx,g=c.createLinearGradient(380,0,970,0);
    for(let i=0;i<=6;i++)g.addColorStop(i/6,'hsl('+i*60+' 78% 53%)');
    c.fillStyle=g;c.fillRect(380,722,590,36);
  }
  const grabMode=lab.getGrabMode();
  p.button('move-grip','Move grip',54,800,250,90,()=>lab.setGrabMode('move'),{active:grabMode==='move'});
  p.button('turn-grip','Turn grip',320,800,250,90,()=>lab.setGrabMode('turn'),{active:grabMode==='turn'});
  p.button('reset','Reset pose',586,800,384,90,()=>lab.resetPose());
});
sync();rebuild();
