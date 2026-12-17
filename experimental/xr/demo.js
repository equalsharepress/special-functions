import {THREE,createLab} from './xr-lab.js';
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
  p.text('Use both grips to scale and rotate.',54,207,33,'#bdd4db');
  p.text('Trigger selections: '+count,54,310,44);
  const names=lab.controllers.filter(c=>c.connected).map(c=>c.handedness||'controller');
  p.text('Connected: '+(names.join(', ')||'none'),54,378,36,'#bdd4db');
  p.button('color','Change color',54,470,916,115,color);
  p.button('reset','Reset pose',54,614,916,115,()=>lab.resetPose());
  p.text('Look around. Keep your horizon stable.',54,820,34,'#bdd4db');
  p.text('Exit with the headset system menu.',54,884,34,'#bdd4db');
});
