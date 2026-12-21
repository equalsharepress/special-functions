const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const source=html.match(/<script>([\s\S]*?)<\/script>/)[1];
class El {
 constructor(){this.children=[];this.classList={add(){},remove(){},toggle(){}};this.style={setProperty(){}};this.dataset={};this.attrs={};this.className='';}
 addEventListener(type,fn){this["on"+type]=fn} setAttribute(k,v){this.attrs[k]=v} append(...c){c.forEach(el=>el.parent=this);this.children.push(...c)} replaceChildren(){this.children=[]}
 querySelectorAll(sel){const match=el=>sel.startsWith('.')?el.className.split(' ').includes(sel.slice(1)):sel==='[data-camera]'?!!el.dataset.camera:false;return this.children.flatMap(el=>[...(match(el)?[el]:[]),...el.querySelectorAll(sel)])}
 showModal(){this.open=true} close(){this.open=false} querySelector(){return new El()} scrollIntoView(){} remove(){if(this.parent)this.parent.children=this.parent.children.filter(el=>el!==this)}
 getBoundingClientRect(){return{left:0,top:0,width:400,height:500}}
 setPointerCapture(){} hasPointerCapture(){return false}
 closest(){return null}
}
function harness(saved){
 const all=new Map(),get=id=>{if(!all.has(id))all.set(id,new El());return all.get(id)};
 const store=saved?{'fox-and-fern.high-lake.v1':JSON.stringify(saved)}:{};
 const canvasCtx=new Proxy({getImageData(){return {data:new Uint8ClampedArray(144*144*4)}} , createLinearGradient(){return {addColorStop(){}}}}, {get(t,p){return p in t?t[p]:()=>{}},set(t,p,v){t[p]=v;return true}});
 const doc={getElementById:get,querySelectorAll:()=>[],createElement(tag){const e=new El();if(tag==='canvas'){e.getContext=()=>canvasCtx;e.toDataURL=()=>'data:image/png;base64,abc'}return e}};
 const ctx=vm.createContext({document:doc,localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},Path2D:class{},console,clearTimeout(){},setTimeout(){},window:{scrollTo(){}},confirm:()=>true});
 vm.runInContext(source,ctx);
 return{all,get,store,run:s=>vm.runInContext(s,ctx)}
}
const {all,get,store,run}=harness();
for(let i=0;i<1000;i++){
 assert(run('trails.every(t=>{const r=freshRound(t.id);return validRound(r,t.id) && r.targets.every(id=>r.items.some(x=>x.id===id)) && r.targets.some(id=>t.signature.includes(id)) && r.items.every(a=>r.items.every(b=>a===b || Math.abs(a.x-b.x)>9 || Math.abs(a.y-b.y)>9))})'));
}
// Initial map has no unbuilt overlays, and cottage is explicitly free.
run('renderHaven()');
assert.equal(get('haven-world').querySelectorAll('.map-marker').length,0);
assert.equal(get('buildings').children.length,7);
const cottage=get('buildings').children[0];
assert.equal(cottage.children[2].disabled,false);
cottage.children[2].onclick();
assert.equal(run('state.leaves'),0);
assert.equal(run('state.built[0]'),'cottage');
assert.equal(get('haven-world').querySelectorAll('.map-marker').length,2);
assert.equal(get('haven-progress').textContent,'1 / 7 built');
// Score exactly once; all six discoveries are retained.
run('state.round.targets.forEach(id=>gather(id,new (class {constructor(){this.classList={add(){},remove(){}}}})()))');
assert.equal(run('state.leaves'),30);
assert.equal(run('state.trips'),1);
assert.equal(run('state.discoveries.length'),6);
run('gather(state.round.targets[0], {classList:{remove(){},add(){}}})');
assert.equal(run('state.leaves'),30);
run('renderHaven()');
const garden=get('buildings').children[1];
assert.equal(garden.children[2].disabled,false);
garden.children[2].onclick();
assert.equal(run('state.leaves'),6);
assert.equal(run('state.built[1]'),'garden');
assert.equal(get('haven-world').querySelectorAll('.map-marker').length,5);
assert.equal(get('haven-progress').textContent,'2 / 7 built');
assert.equal(JSON.parse(store['fox-and-fern.high-lake.v1']).leaves,6);
run('renderJournal()');
assert.equal(get('journal-progress').textContent,'6 / 48');
run('document.getElementById("new-round").onclick()');
assert.equal(run('state.round.found.length'),0);
assert.equal(run('state.leaves'),6);
assert.equal(run('valid(state)'),true);
// v0.1 saves with an already-built paid habitat are valid with v0.2 too.
const legacy=JSON.parse(store['fox-and-fern.high-lake.v1']);legacy.built=['garden'];legacy.leaves=17;delete legacy.rounds;delete legacy.activeTrail;delete legacy.sound;delete legacy.round.trail;delete legacy.season;delete legacy.builtAt;
legacy.round=JSON.parse(run('JSON.stringify((()=>{const r=freshRound();const ids=treasures.slice(0,15).map(t=>t[0]);r.items.forEach((v,i)=>v.id=ids[i]);r.targets=ids.slice(0,6);r.found=[];return r})())'));delete legacy.round.trail;legacy.discoveries=legacy.round.targets.slice();
const old=harness(legacy);
assert.equal(old.run('state.leaves'),17);
assert.equal(old.run('state.built[0]'),'garden');
assert.equal(old.run('state.discoveries.length'),6);
assert.equal(old.run('state.season'),'summer');
// Unlock trails, keep unfinished walks when moving between trails, and persist them.
assert.equal(run('switchTrail("meadow")'),false);
run('state.round.targets.forEach(id=>gather(id,{classList:{add(){},remove(){}}}))');
assert.equal(run('state.trips'),2);
assert.equal(run('state.round.newTrail'),'meadow');
assert.equal(run('switchTrail("meadow")'),true);
assert.equal(get('trail-title').textContent,'Berry Meadow');
assert.equal(run('switchTrail("shore")'),false);
run('gather(state.round.targets[0],{classList:{add(){},remove(){}}})');
const foundId=run('state.round.found[0]');
const savedMeadow=run('JSON.stringify(state.round.items)');
run('switchTrail("mosswood");switchTrail("meadow")');
assert.equal(run('state.round.found[0]'),foundId);
assert.equal(run('JSON.stringify(state.round.items)'),savedMeadow);
let resumed=harness(JSON.parse(store['fox-and-fern.high-lake.v1']));
assert.equal(resumed.run('state.activeTrail'),'meadow');
assert.equal(resumed.run('state.round.found[0]'),foundId);
run('state.round.targets.forEach(id=>gather(id,{classList:{add(){},remove(){}}}));for(let i=0;i<2;i++){state.round=freshRound(state.activeTrail);state.round.targets.forEach(id=>gather(id,{classList:{add(){},remove(){}}}))}');
assert.equal(run('state.trips'),5);
assert.equal(run('switchTrail("shore")'),true);
assert.equal(get('forest-bg').src,'willow-shore.webp');
// Turtle and dragonfly are sighted, not harvested.
run('while(!state.round.targets.some(id=>wildlife.has(id)))state.round=freshRound("shore");renderForest()');
const wildlifeId=run('state.round.targets.find(id=>wildlife.has(id))');
const seen=get('forest-world').children.find(b=>b.dataset.id===wildlifeId);
let seenClass;
seen.classList.add=c=>seenClass=c;
seen.onclick();
assert.equal(seenClass,'seen');assert.equal(seen.disabled,true);
run('renderForest()');assert(get('forest-world').children.find(b=>b.dataset.id===wildlifeId).className.includes('seen'));
run('document.getElementById("sound-toggle").onclick()');assert.equal(run('state.sound'),true);
resumed=harness(JSON.parse(store['fox-and-fern.high-lake.v1']));
assert.equal(resumed.run('state.sound'),true);
assert.equal(resumed.run('state.activeTrail'),'shore');
assert.equal(resumed.run('state.round.found[0]'),wildlifeId);
run('renderTrails()');assert.equal(get('trail-list').children.length,5);
assert.equal(get('trail-list').children.filter(b=>b.disabled).length,1);
assert.equal(run('switchTrail("winter")'),false);
// All three new habitats purchase and show visitors only after purchase.
run('state.leaves=500;renderHaven()');
for (const id of ['hammock','vegetables','turtleshore']) {
 const row=get('buildings').children.find(el=>el.id==='build-'+id);
 assert(!get('haven-world').children.some(el=>el.dataset.build===id));
 row.children[2].onclick();assert(get('haven-world').children.some(el=>el.dataset.build===id));
}
assert.equal(run('state.leaves'),320);
// Season options are free and preserve ownership, score, and the active walk.
const beforeSeason=run('JSON.stringify([state.built,state.leaves,state.round])');
run('renderSeasons()');assert.equal(get('season-grid').children.length,4);
run('setSeason("winter")');
assert.equal(get('haven-bg').src,'haven-pond-winter.webp');
assert.equal(get('haven-world').children.find(el=>el.dataset.build==='hammock').children[0].dataset.sprite,'winter-hammock');
assert.equal(get('haven-world').children.find(el=>el.dataset.build==='fox').children[0].dataset.sprite,'fern-winter');
assert(!get('haven-world').children.some(el=>['turtle','goose','goslings','chipmunk','monarch','butterflies'].includes(el.dataset.build)));
assert.equal(get('buildings').children.find(el=>el.id==='build-hammock').children[1].children[0].textContent,'Winter resting nook');
assert.equal(run('JSON.stringify([state.built,state.leaves,state.round])'),beforeSeason);
run('setSeason("spring")');
assert.equal(get('haven-bg').src,'haven-pond-spring.webp');
assert(get('haven-world').children.some(el=>el.dataset.build==='goslings'));
assert.equal(get('haven-world').children.find(el=>el.dataset.build==='hammock').children[0].dataset.sprite,'spring-hammock');
assert.equal(get('haven-world').children.find(el=>el.dataset.build==='vegetables').children[0].dataset.sprite,'spring-vegetables');
run('setSeason("autumn")');assert.equal(get('haven-bg').src,'haven-pond-autumn.webp');
assert.equal(get('haven-world').children.find(el=>el.dataset.build==='hammock').children[0].dataset.sprite,'autumn-hammock');
run('setSeason("summer")');assert.equal(get('haven-world').children.find(el=>el.dataset.build==='hammock').children[0].dataset.sprite,'hammock');
assert.equal(get('haven-world').children.find(el=>el.dataset.build==='vegetables').children[0].dataset.sprite,'spring-vegetables');
assert.equal(run('gardenAge()'),0);
run('state.round.targets.forEach(id=>gather(id,{classList:{add(){},remove(){}}}));state.round=freshRound(state.activeTrail);state.round.targets.forEach(id=>gather(id,{classList:{add(){},remove(){}}}));renderHaven()');
assert.equal(run('state.trips'),7);
assert.equal(run('gardenAge()'),2);
assert.equal(get('haven-world').children.find(el=>el.dataset.build==='vegetables').children[0].dataset.sprite,'vegetables');
assert.equal(run('switchTrail("winter")'),true);
assert.equal(get('forest-bg').src,'winter-trail.webp');
assert(run('state.round.targets.some(id=>trailById("winter").signature.includes(id))'));
assert.equal(run('switchTrail("spring")'),true);
assert.equal(get('forest-bg').src,'spring-trail.webp');
run('setSeason("winter")');
resumed=harness(JSON.parse(store['fox-and-fern.high-lake.v1']));
assert.equal(resumed.run('state.season'),'winter');assert.equal(resumed.run('state.activeTrail'),'spring');
assert.equal(resumed.run('gardenAge()'),2);
assert.equal(run('data.scarf.name'),'Fleece scarf');
assert(run('observe.has("ghostplant") && observe.has("ramps") && observe.has("goose") && !observe.has("mittens")'));

// Camera math: preserve focal point, enforce boundaries, and depth increases toward foreground.
assert(run('(()=>{const c=zoomAbout({z:1,x:0,y:0},2,.25,.65);return c.z===2 && Math.abs(c.x+.25)<1e-9 && Math.abs(c.y+.65)<1e-9})()'));
assert(run('(()=>{const c=cameraMath(2,1,-5);return c.x===0&&c.y===-1&&c.z===2})()'));
assert(run('depthWidth(20,70)>depthWidth(20,34)'));
assert(run('(()=>{havenCamera.zoom(2);havenCamera.reset();return havenCamera.get().z===1&&havenCamera.get().x===0&&havenCamera.get().y===0})()'));
// Exercise the gesture event handlers with synthetic pointers on the mocked stage.
const scene=get('forest'),target=new El();
const event=(pointerId,clientX,clientY)=>({pointerId,clientX,clientY,pointerType:'touch',target,button:0,cancelable:true,preventDefault(){},stopImmediatePropagation(){}});
scene.onpointerdown(event(1,100,100));scene.onpointerdown(event(2,200,100));scene.onpointermove(event(2,300,100));
assert(run('forestCamera.get().z>1.9'));
scene.onpointerup(event(2,300,100));scene.onpointerup(event(1,100,100));
const before=run('forestCamera.get().x');scene.onpointerdown(event(3,180,200));scene.onpointermove(event(3,110,200));scene.onpointerup(event(3,110,200));
assert(run('forestCamera.get().x')<before);
console.log('5,000 randomized walks across five trails, seasons and seasonal habitats, garden growth, unlocks, scoring, habitat visibility, flora/wildlife sightings, journal, sound and legacy/multi-trail saves, camera bounds, pinch and drag passed (mock DOM/canvas).');

// Cottage kitchen, pantry migration, garden harvests and repeatable recipes.
const k=harness(),kr=k.run,kg=k.get;
kr('openTab("kitchen")');assert.equal(kg('kitchen').hidden,true);
kr('renderHaven()');kg('buildings').children[0].children[2].onclick();
assert.equal(kr('state.built.includes("cottage")'),true);kg('haven-world').children.find(el=>el.dataset.build==='cottage').onclick();
assert.equal(kg('kitchen').hidden,false);assert.equal(kr('chooseRecipe("crumble")'),false);
assert(kr('trails.every(t=>!t.pool.some(id=>foodMap[id])||freshRound(t.id).targets.some(id=>foodMap[id]))'));
assert(kr('Object.keys(foodMap).every(id=>!observe.has(id))'));
kr('let foodTarget=state.round.targets.find(id=>foodMap[id]);gather(foodTarget,{classList:{add(){},remove(){}}});gather(foodTarget,{classList:{add(){},remove(){}}})');
assert.equal(kr('Object.values(state.pantry).reduce((a,b)=>a+b,0)'),1);
assert.equal(kr('state.leaves'),4);
kr('state.pantry.berries=4;state.pantry.mushrooms=2;state.pantry.apples=1;save();openTab("kitchen")');
assert(kr('chooseRecipe("crumble")'));assert.equal(kr('stir()'),false);
assert(kr('addIngredient("berries")'));assert(kr('addIngredient("berries")'));
assert.equal(kr('addIngredient("berries")'),false);assert(kr('addIngredient("staples")'));
assert.equal(kr('state.pantry.berries'),4);
kr('openTab("haven");openTab("kitchen")');assert(kr('allAdded()'));
kr('stir();stir()');assert.equal(kr('state.pantry.berries'),4);
assert.equal(kr('state.cooked.crumble||0'),0);
const unfinished=harness(JSON.parse(k.store['fox-and-fern.high-lake.v1']));
assert.equal(unfinished.run('state.pantry.berries'),4);
kr('stir()');assert.equal(kr('state.pantry.berries'),2);
assert.equal(kr('state.cooked.crumble'),1);assert.equal(kr('state.leaves'),12);
assert.equal(kr('served.first'),true);
kr('chooseRecipe("crumble");addIngredient("berries");addIngredient("berries");addIngredient("staples");stir();stir();stir()');
assert.equal(kr('state.pantry.berries'),0);assert.equal(kr('state.cooked.crumble'),2);
assert.equal(kr('state.leaves'),12);assert.equal(kr('served.first'),false);
assert.equal(kr('chooseRecipe("soup")'),false);
// From a new garden, two walks mature it; winter neither creates nor consumes harvest credits.
kr('state.leaves=100;openTab("haven")');kg('buildings').children.find(el=>el.id==='build-vegetables').children[2].onclick();
assert.equal(kr('canHarvest()'),false);
kr('state.round.targets.forEach(id=>gather(id,{classList:{add(){},remove(){}}}))');
assert.equal(kr('state.harvestReady'),0);
kr('state.round=freshRound();state.round.targets.forEach(id=>gather(id,{classList:{add(){},remove(){}}}))');
assert.equal(kr('state.harvestReady'),1);
kr('setSeason("winter");state.round=freshRound();state.round.targets.forEach(id=>gather(id,{classList:{add(){},remove(){}}}))');
assert.equal(kr('state.harvestReady'),1);assert.equal(kr('collectHarvest()'),false);
kr('setSeason("spring")');assert(kr('collectHarvest()'));assert.equal(kr('state.harvestReady'),0);
assert.equal(kr('state.pantry.greens'),1);assert.equal(kr('state.pantry.vegetables'),1);
assert.equal(kr('collectHarvest()'),false);
kr('openTab("kitchen");chooseRecipe("soup");addIngredient("greens");addIngredient("vegetables");addIngredient("staples");stir();stir();stir()');
assert.equal(kr('state.cooked.soup'),1);assert.equal(kr('state.pantry.vegetables'),0);
const savedKitchen=harness(JSON.parse(k.store['fox-and-fern.high-lake.v1']));
assert.equal(savedKitchen.run('state.cooked.crumble'),2);assert.equal(savedKitchen.run('state.cooked.soup'),1);assert.equal(savedKitchen.run('state.pantry.greens'),0);
const older=JSON.parse(k.store['fox-and-fern.high-lake.v1']);
delete older.pantry;delete older.cooked;delete older.harvestReady;older.discoveries=['morel','chanterelle','blueberry','apple','ghostplant','winterberry','ramps','goose'];
const migrated=harness(older);
assert.equal(migrated.run('state.pantry.mushrooms'),2);assert.equal(migrated.run('state.pantry.apples'),1);assert.equal(migrated.run('state.pantry.berries'),1);assert.equal(migrated.run('state.harvestReady'),1);
assert.equal(migrated.run('state.pantry.greens'),0);
migrated.run('save()');
assert.equal(harness(JSON.parse(migrated.store['fox-and-fern.high-lake.v1'])).run('state.pantry.mushrooms'),2);
kr('document.getElementById("reset").onclick()');
assert.equal(kr('Object.values(state.pantry).reduce((a,b)=>a+b,0)'),0);
assert.equal(kr('state.cooked.soup||0'),0);
console.log('Cottage entry, food targets, exact-once ingredient credit, optional cooking, no spend until completion, first/repeat rewards, garden harvest and season behavior, pantry/cook save migration and reset passed.');
