const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const source=html.match(/<script>([\s\S]*?)<\/script>/)[1];
class El {
 constructor(){this.children=[];this.classList={add(){},remove(){}};this.style={setProperty(){}};this.dataset={};}
 addEventListener(type,fn){this["on"+type]=fn} setAttribute(){} append(...c){this.children.push(...c)} replaceChildren(){this.children=[]}
 querySelectorAll(){return []} querySelector(){return new El()} scrollIntoView(){} remove(){}
}
const all=new Map(),get=id=>{if(!all.has(id))all.set(id,new El());return all.get(id)};
const store={};
const canvasCtx=new Proxy({getImageData(){return {data:new Uint8ClampedArray(144*144*4)}} , createLinearGradient(){return {addColorStop(){}}}}, {get(t,p){return p in t?t[p]:()=>{}},set(t,p,v){t[p]=v;return true}});
const doc={getElementById:get,querySelectorAll:()=>[],createElement(tag){const e=new El();if(tag==='canvas'){e.getContext=()=>canvasCtx;e.toDataURL=()=>'data:image/png;base64,abc'}return e}};
const ctx=vm.createContext({document:doc,localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},Path2D:class{},console,clearTimeout(){},setTimeout(){},window:{scrollTo(){}},confirm:()=>true});
vm.runInContext(source,ctx);
const run=s=>vm.runInContext(s,ctx);
for(let i=0;i<500;i++) {
 const result=run('(()=>{const r=freshRound();return valid({...initial(),round:r}) && r.targets.every(id=>r.items.some(x=>x.id===id))})()');
 assert(result);
}
run('state.round.targets.forEach(id=>gather(id,new (class {constructor(){this.classList={add(){},remove(){}}}})()))');
assert.equal(run('state.leaves'),30);
assert.equal(run('state.trips'),1);
assert.equal(run('state.discoveries.length'),6);
run('gather(state.round.targets[0], {classList:{remove(){},add(){}}})');
assert.equal(run('state.leaves'),30);
run('renderHaven()');
const garden=all.get('buildings').children[0];
assert.equal(garden.children[2].disabled,false);
garden.children[2].onclick();
assert.equal(run('state.leaves'),6);
assert.equal(run('state.built[0]'),'garden');
assert.equal(JSON.parse(store['fox-and-fern.high-lake.v1']).leaves,6);
run('renderJournal()');
assert.equal(all.get('journal-progress').textContent,'6 / 15');
run('document.getElementById("new-round").onclick()');
assert.equal(run('state.round.found.length'),0);
assert.equal(run('state.leaves'),6);
assert.equal(run('valid(state)'),true);
console.log('500 randomized trails, scoring, repeat/duplicate guard, building, journal, persistence and new round passed (mock DOM/canvas).');
