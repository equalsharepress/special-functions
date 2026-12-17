import {THREE,createLab} from './xr-lab.js?v=0.2';
const $=id=>document.getElementById(id);
const colors=[0x83d6cd,0xe5ae6f,0xa5a5ef,0xe57b8c];
let count=0,lab;
const material=new THREE.MeshStandardMaterial({color:colors[0],roughness:.55,metalness:.08});
function color(){count++;material.color.setHex(colors[count%colors.length]);$('count').textContent=count;lab.panel.redraw();}
lab=createLab({onObjectSelect:color,onInputChange:()=>lab?.panel.redraw()});
const cube=new THREE.Mesh(new THREE.BoxGeometry(1.14,1.14,1.14),material);lab.object.add(cube);
const edges=new THREE.LineSegments(new THREE.EdgesGeometry(cube.geometry),new THREE.LineBasicMaterial({color:0xf0f8f8,transparent:true,opacity:.70}));cube.add(edges);
const ring=new THREE.Mesh(new THREE.TorusGeometry(.95,.016,8,96),new THREE.MeshStandardMaterial({color:0x89a9ba,roughness:.85}));
ring.rotation.x=Math.PI/2;lab.object.add(ring);
const ring2=ring.clone();ring2.rotation.set(0,0,0);lab.object.add(ring2);
$('color').onclick=color;$('reset').onclick=()=>lab.resetPose();
lab.panel.configure(p=>{
  p.text('WebXR test scene',54,73,52,'#f1f8fa',700);
  p.text('Trigger: select   ·   Grip: grab',54,151,36,'#bdd4db');
  p.text('Point and grip to move or turn.',54,207,35,'#bdd4db');
  p.text('Both grips: scale and turn.',54,263,35,'#bdd4db');
  p.text('Trigger selections: '+count,54,335,44);
  const names=lab.controllers.filter(c=>c.connected).map(c=>c.handedness||'controller');
  p.text('Connected: '+(names.join(', ')||'none'),54,400,36,'#bdd4db');
  p.button('color','Change color',54,465,916,100,color);
  p.text('Single-grip mode',54,617,39,'#e6f4f4',600);
  const mode=lab.getGrabMode();
  p.button('move-grip','Move',54,665,445,94,()=>lab.setGrabMode('move'),{active:mode==='move'});
  p.button('turn-grip','Turn',525,665,445,94,()=>lab.setGrabMode('turn'),{active:mode==='turn'});
  p.button('reset','Reset pose',54,790,916,100,()=>lab.resetPose());
});
