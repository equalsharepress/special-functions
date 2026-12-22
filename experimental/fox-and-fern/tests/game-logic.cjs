const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const source=html.match(/<script>([\s\S]*?)<\/script>/)[1];
class El {
 constructor(){this.children=[];this.classList={add(){},remove(){},toggle(){}};this.style={setProperty(){}};this.dataset={};this.attrs={};this.className='';}
 addEventListener(type,fn){this["on"+type]=fn} setAttribute(k,v){this.attrs[k]=v} removeAttribute(k){delete this.attrs[k];if(k==='src')delete this.src} append(...c){c.forEach(el=>el.parent=this);this.children.push(...c)} replaceChildren(){this.children=[]}
 querySelectorAll(sel){const match=el=>sel.startsWith('.')?el.className.split(' ').includes(sel.slice(1)):sel==='[data-camera]'?!!el.dataset.camera:false;return this.children.flatMap(el=>[...(match(el)?[el]:[]),...el.querySelectorAll(sel)])}
 showModal(){this.open=true} close(){this.open=false} querySelector(){return new El()} scrollIntoView(){} remove(){if(this.parent)this.parent.children=this.parent.children.filter(el=>el!==this)}
 getBoundingClientRect(){return{left:0,top:0,width:400,height:500}}
 setPointerCapture(){} hasPointerCapture(){return false}
 closest(){return null}
}
function harness(saved,withAudio=false,session={}){
 class FakeAudio{constructor(){this.paused=true;this.src='';this.volume=1;this.loop=false}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}}

 const all=new Map(),get=id=>{if(!all.has(id))all.set(id,new El());return all.get(id)};
 const store=saved?{'fox-and-fern.high-lake.v1':JSON.stringify(saved)}:{};
 const canvasCtx=new Proxy({getImageData(){return {data:new Uint8ClampedArray(144*144*4)}} , createLinearGradient(){return {addColorStop(){}}}}, {get(t,p){return p in t?t[p]:()=>{}},set(t,p,v){t[p]=v;return true}});
 const doc={hidden:false,getElementById:get,querySelectorAll:()=>[],createElement(tag){const e=new El();if(tag==='canvas'){e.getContext=()=>canvasCtx;e.toDataURL=()=>'data:image/png;base64,abc'}return e}};
 const ctx=vm.createContext({document:doc,localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},sessionStorage:{getItem:k=>session[k],setItem:(k,v)=>session[k]=v,removeItem:k=>delete session[k]},Path2D:class{},console,clearTimeout(){},setTimeout(){},window:{scrollTo(){},Audio:withAudio?FakeAudio:undefined},confirm:()=>true});
 vm.runInContext(source,ctx);
 return{all,get,store,session,run:s=>vm.runInContext(s,ctx)}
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
assert.equal(get('journal-progress').textContent,'6 / 60');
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
assert.equal(run('state.sound'),true);run('document.getElementById("sound-toggle").onclick()');assert.equal(run('state.sound'),false);run('document.getElementById("sound-toggle").onclick()');assert.equal(run('state.sound'),true);
resumed=harness(JSON.parse(store['fox-and-fern.high-lake.v1']));
assert.equal(resumed.run('state.sound'),true);
assert.equal(resumed.run('state.activeTrail'),'shore');
assert.equal(resumed.run('state.round.found[0]'),wildlifeId);
run('renderTrails()');assert.equal(get('trail-list').children.length,7);
assert.equal(get('trail-list').children.filter(b=>b.disabled).length,3);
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
assert.equal(get('haven-world').children.find(el=>el.dataset.build==='hammock').children[0].dataset.sprite,'spring-reading-nook');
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
assert(run('observe.has("ghostplant") && !observe.has("ramps") && observe.has("goose") && !observe.has("mittens")'));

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
console.log('9,000 randomized walks across nine trails, seasons and seasonal habitats, garden growth, unlocks, scoring, habitat visibility, flora/wildlife sightings, journal, sound and legacy/multi-trail saves, camera bounds, pinch and drag passed (mock DOM/canvas).');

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
assert.equal(kr('state.leaves'),16);assert.equal(kr('served.first'),false);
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
assert.equal(migrated.run('state.pantry.greens'),1);
migrated.run('save()');
assert.equal(harness(JSON.parse(migrated.store['fox-and-fern.high-lake.v1'])).run('state.pantry.mushrooms'),2);
kr('document.getElementById("reset").onclick()');
assert.equal(kr('Object.values(state.pantry).reduce((a,b)=>a+b,0)'),0);
assert.equal(kr('state.cooked.soup||0'),0);
console.log('Cottage entry, food targets, exact-once ingredient credit, optional cooking, no spend until completion, first/repeat rewards, garden harvest and season behavior, pantry/cook save migration and reset passed.');

// Clues are per-find, kept in the save, with no loss to discoveries, pantry or finish bonus.
const h=harness(),hr=h.run,hg=h.get;
hr('state.round.targets.sort((a,b)=>Number(!foodMap[a])-Number(!foodMap[b]));renderForest()');
let firstClue=hr('state.round.targets[0]');
hg('hint').onclick();hg('hint').onclick();
assert.equal(hr('state.round.hinted.length'),1);
assert.equal(hr('state.leaves'),0);
let clueResume=harness(JSON.parse(h.store['fox-and-fern.high-lake.v1']));
assert.equal(clueResume.run('state.round.hinted[0]'),firstClue);
clueResume.run('gather(state.round.targets[0],{classList:{remove(){},add(){}}})');
assert.equal(clueResume.run('state.leaves'),0);
assert.equal(clueResume.run('Object.values(state.pantry).reduce((a,b)=>a+b,0)'),1);
assert.equal(clueResume.run('state.discoveries.length'),1);
clueResume.run('state.round.targets.forEach(id=>gather(id,{classList:{remove(){},add(){}}}))');
assert.equal(clueResume.run('state.leaves'),26);assert(clueResume.get('rewardtext').textContent.startsWith('26 leaves'));
clueResume.run('state.round=freshRound();renderForest();for(let i=0;i<6;i++){document.getElementById("hint").onclick();gather(state.round.targets.find(id=>!state.round.found.includes(id)),{classList:{remove(){},add(){}}})}');
assert.equal(clueResume.run('state.leaves'),32);assert.equal(clueResume.run('roundLeaves(state.round)'),6);
assert(clueResume.get('rewardtext').textContent.startsWith('6 leaves'));
assert.equal(clueResume.run('state.trips'),2);
const oldClue=JSON.parse(clueResume.store['fox-and-fern.high-lake.v1']);delete oldClue.round.hinted;delete oldClue.rounds.mosswood.hinted;
assert.equal(harness(oldClue).run('state.leaves'),32);
assert.equal(harness(oldClue).run('state.round.hinted.length'),0);

// Two community-inspired outings, guaranteed friend sighting and apples, then an optional picnic.
const o=harness(),or=o.run,og=o.get;
assert.equal(or('switchTrail("orchard")'),false);assert.equal(or('switchTrail("tabletop")'),false);
assert.equal(or('openPicnic()'),false);
or('state.trips=7;state.round=freshRound();state.round.targets.forEach(id=>gather(id,{classList:{remove(){},add(){}}}))');
assert.equal(or('state.round.newTrail'),'orchard');assert(or('switchTrail("orchard")'));
assert(or('state.round.targets.includes("badger") && state.round.targets.includes("apple")'));
assert(or('wildlife.has("badger") && observe.has("appleblossom")'));
or('gather("badger",{classList:{remove(){},add(){}}});openTab("haven")');assert(or('metBadger()'));assert.equal(og('friend-outing').hidden,false);
og('buildings').children[0].children[2].onclick();
assert(og('haven-world').children.some(el=>el.dataset.build==='badger'));
or('gather("apple",{classList:{remove(){},add(){}}});state.round.targets.forEach(id=>gather(id,{classList:{remove(){},add(){}}}));state.round=freshRound("orchard",metBadger());state.round.targets.forEach(id=>gather(id,{classList:{remove(){},add(){}}}))');
assert.equal(or('state.trips'),10);assert.equal(or('state.round.newTrail'),'tabletop');
assert(or('switchTrail("tabletop")'));assert.equal(or('openPicnic()'),false);
or('state.round.targets.forEach(id=>gather(id,{classList:{remove(){},add(){}}}))');
assert(or('state.picnicUnlocked'));assert.equal(og('to-picnic').hidden,false);
const beforePicnic=or('JSON.stringify([state.leaves,state.pantry,state.cooked])');
assert(or('openPicnic()'));assert.equal(og('picnic').hidden,false);assert(or('state.picnicVisited'));
assert.equal(og('picnic-menu').children.length,1);
assert.equal(or('choosePicnicDish("cider")'),false);or('chatBadger()');
assert(og('picnic-note').textContent.includes('crisp apples'));or('chatBadger()');assert(og('picnic-note').textContent.includes('lovely spot'));
assert.equal(or('JSON.stringify([state.leaves,state.pantry,state.cooked])'),beforePicnic);
or('state.cooked.cider=1;choosePicnicDish("cider")');assert.equal(og('picnic-menu').children.length,2);
const storedPicnic=harness(JSON.parse(o.store['fox-and-fern.high-lake.v1']));
assert(storedPicnic.run('state.picnicUnlocked && state.picnicVisited'));assert.equal(storedPicnic.run('state.picnicDish'),'cider');
assert(or('walkTableTop()'));assert.equal(or('state.round.found.length'),0);assert.equal(og('forage').hidden,false);
or('state.ambient=true;openTab("haven");setSeason("winter")');assert.equal(or('soundtrack()'),'winter');
or('setSeason("summer")');assert.equal(or('soundtrack()'),'shore');
or('openTab("kitchen")');assert.equal(or('soundtrack()'),'hearth');
or('openPicnic()');assert.equal(or('soundtrack()'),'woods');
or('openTab("journal")');assert.equal(or('soundtrack()'),null);
og('ambient-toggle').onclick();assert.equal(or('state.ambient'),false);
og('ambient-toggle').onclick();assert.equal(or('state.ambient'),true);
assert.equal(harness(JSON.parse(o.store['fox-and-fern.high-lake.v1'])).run('state.ambient'),true);
assert.equal(harness().run('state.ambient'),true);
console.log('Clued finds, persisted hints, all-clue completion bonus, orchard unlock and guaranteed apple/Badger, Table Top, picnic availability and freely shared cooked recipes, chat, save migration, soundtrack routing and toggle passed.');

// Simulated browser media element: no autoplay, scene changes, background pause and journal silence.
const a=harness(undefined,true),ar=a.run,ag=a.get;
ar('state.ambient=true;syncAmbient()');assert.equal(ar('ambientPlayer'),null);
ar('syncAmbient(true)');assert.equal(ar('ambientPlayer.src'),'ambience-woods.mp3?v=8');assert.equal(ar('ambientPlayer.paused'),false);
ar('openTab("haven")');assert.equal(ar('ambientPlayer.src'),'ambience-shore.mp3?v=8');
ar('setSeason("winter")');assert.equal(ar('ambientPlayer.src'),'ambience-winter.mp3?v=8');
ar('document.hidden=true;syncAmbient()');assert.equal(ar('ambientPlayer.paused'),true);
ar('document.hidden=false;syncAmbient()');assert.equal(ar('ambientPlayer.paused'),false);
ar('openTab("journal")');assert.equal(ar('ambientPlayer.paused'),true);
ag('ambient-toggle').onclick();assert.equal(ar('state.ambient'),false);
ar('openTab("forage")');assert.equal(ar('ambientPlayer.paused'),true);
console.log('Optional audio waits for a gesture, follows area and season, pauses when hidden or in the journal, and disables cleanly (mock media element).');

// v0.7: depth-sensitive sizes, first-time story encounter, orientation and seasonal gifts.
const v7=harness(),vr=v7.run,vg=v7.get;
assert(vr('visualWidth({id:"snowshoes",y:49,r:0})>visualWidth({id:"acorn",y:49,r:0})'));
assert(vr('visualWidth({id:"mittens",y:80,r:0})>visualWidth({id:"mittens",y:40,r:0})'));
assert(vr('visualWidth({id:"badger",y:40,r:0})>visualWidth({id:"chipmunk",y:40,r:0})'));
let right=0,left=0;
for(let i=0;i<500;i++){
 assert(vr('(()=>{const first=freshRound("orchard"),later=freshRound("orchard",true),top=freshRound("tabletop",true),winter=freshRound("winter");return first.targets.includes("badger")&&first.targets.includes("apple")&&first.items.find(x=>x.id==="badger").y<=54.1+1e-8&&first.items.every(x=>x.y>=51.9-1e-8)&&!later.items.some(x=>x.id==="badger")&&!top.items.some(x=>x.id==="badger")&&winter.items.every(x=>x.y<=(farLimit[x.id]??100)+1.100001)&&validRound(later,"orchard")&&later.targets.includes("apple")})()'));
 right+=vr('freshRound("orchard").items.find(x=>x.id==="badger").flip===1')?1:0;
 left+=vr('freshRound("orchard").items.find(x=>x.id==="badger").flip===-1')?1:0;
}
assert(right>0&&left>0);
assert(vr('observe.has("frog")&&observe.has("hummingbird")&&trailById("meadow").pool.includes("hummingbird")&&trailById("shore").pool.includes("frog")'));
vr('state.trips=10');assert(!vr('switchTrail("tabletop")'));assert(vr('switchTrail("orchard")'));
vr('gather("badger",{classList:{add(){},remove(){}}})');assert(vr('metBadger()&&trailUnlocked(trailById("tabletop"))'));
vr('state.round.targets.forEach(id=>gather(id,{classList:{add(){},remove(){}}}));document.getElementById("new-round").onclick()');
assert(vr('!state.round.items.some(x=>x.id==="badger")'));
vr('state.built=["cottage","vegetables","garden","turtleshore"];state.woodlandFinds.pinecone=1;state.discoveries.push("frog","hummingbird");setSeason("winter")');
assert(vr('seasonalHabitat(upgrades.find(x=>x.id==="vegetables")).visitors[0].note.includes("snow")'));
vg('haven-world').children.find(x=>x.dataset.build==='squirrel').onclick();
const gift=vg('haven-message').children[1].children[2];assert.equal(gift.textContent,'Share a pinecone · +4 leaves ›');const beforeGift=vr('state.leaves');gift.onclick();assert.equal(vr('state.woodlandFinds.pinecone'),0);assert.equal(vr('state.leaves'),beforeGift+4);
assert.equal(harness(JSON.parse(v7.store['fox-and-fern.high-lake.v1'])).run('state.woodlandFinds.pinecone'),0);
vr('setSeason("summer")');assert(vg('haven-world').children.some(x=>x.dataset.build==='frog'));assert(vg('haven-world').children.some(x=>x.dataset.build==='hummingbird'));
assert(vr('seasonalHabitat(upgrades.find(x=>x.id==="vegetables")).visitors[0].flip===-1'));
assert(vr('seasonalHabitat(upgrades.find(x=>x.id==="cottage")).visitors[0].flip===-1'));
vr('forestCamera.zoom(9);havenCamera.zoom(9);kitchenCamera.zoom(9)');
assert(vr('forestCamera.get().z===4.3&&havenCamera.get().z===4.3&&kitchenCamera.get().z===3.2'));
const migratedGift=JSON.parse(v7.store['fox-and-fern.high-lake.v1']);delete migratedGift.woodlandFinds;if(!migratedGift.discoveries.includes('acorn'))migratedGift.discoveries.push('acorn');
assert.equal(harness(migratedGift).run('state.woodlandFinds.acorn'),1);
console.log('500 additional randomized v0.7 orchard/winter layouts, size/depth limits, two directions, first-only Badger, Table Top story gate, seasonal gifts and migration, new wildlife visitors, extended zoom passed.');

// 0.8: settings, upgrades, gifts, deferred painted artwork, revised orchard + Table Top migrations.
const h8=harness(),r8=h8.run,g8=h8.get;
assert(r8('state.sound&&state.motion&&state.ambient'));
assert.equal(g8('forest-world').dataset.motion,'on');
g8('motion-toggle').onclick();assert(!r8('state.motion'));g8('motion-toggle').onclick();assert(r8('state.motion'));assert.equal(g8('haven-world').dataset.motion,'on');
assert(harness(JSON.parse(h8.store['fox-and-fern.high-lake.v1'])).run('state.motion'));
g8('motion-toggle').onclick();assert(!r8('state.motion'));
assert(r8('(()=>{artPending.add("fern-summer");const el=image("fern-summer");const unsourced=!el.src;artPending.delete("fern-summer");setSprite(el,"fern-summer");return unsourced&&!!el.src})()'));
r8('state.built=["cottage","vegetables","hammock"];state.builtAt={cottage:0,vegetables:0,hammock:0};state.trips=11;state.leaves=500;renderHaven()');
assert(!g8('buildings').children.some(el=>el.id==='upgrade-cottage'||el.id==='upgrade-vegetables'));
assert(!r8('renovate("cottage")'));r8('state.discoveries.push("badger");renderHaven()');
assert(g8('buildings').children.some(el=>el.id==='upgrade-cottage'));
assert(r8('renovate("cottage")'));assert.equal(r8('state.leaves'),320);
assert.equal(r8('state.built.length'),3);assert(!r8('renovate("cottage")'));
assert.equal(g8('haven-world').children.filter(el=>el.dataset.build==='cottage').length,1);
assert.equal(g8('haven-world').children.find(el=>el.dataset.build==='cottage').children[0].dataset.sprite,'shared-cottage');
assert.equal(g8('haven-world').children.find(el=>el.dataset.build==='badger').style.left,'47%');
r8('setSeason("winter")');assert.equal(g8('haven-world').children.find(el=>el.dataset.build==='cottage').children[0].dataset.sprite,'winter-shared-cottage');
r8('state.trips=12;state.harvestReady=1;setSeason("summer")');assert(r8('renovationAvailable("vegetables")'));
assert(r8('renovate("vegetables")'));assert.equal(r8('state.leaves'),170);assert.equal(r8('state.harvestReady'),1);
assert.equal(g8('haven-world').children.find(el=>el.dataset.build==='vegetables').children[0].dataset.sprite,'expanded-vegetables');
r8('state.round=freshRound();state.round.targets.forEach(id=>gather(id,{classList:{add(){},remove(){}}}))');assert.equal(r8('state.harvestReady'),3);
r8('setSeason("winter")');assert.equal(g8('haven-world').children.find(el=>el.dataset.build==='vegetables').children[0].dataset.sprite,'winter-expanded-vegetables');
assert(harness(JSON.parse(h8.store['fox-and-fern.high-lake.v1'])).run('state.renovations.cottage&&state.renovations.vegetables&&state.harvestReady===3'));
r8('setSeason("summer");state.woodlandFinds={acorn:1,pinecone:1};renderHaven()');
const beforeGifts=r8('state.leaves');g8('haven-world').children.find(el=>el.dataset.build==='squirrel').onclick();
const hazel8=g8('haven-message').children[1].children[2];assert(hazel8.textContent.includes('pinecone'));hazel8.onclick();hazel8.onclick();assert.equal(r8('state.leaves'),beforeGifts+4);
assert.equal(r8('state.woodlandFinds.acorn'),1);assert.equal(r8('state.woodlandFinds.pinecone'),0);
g8('haven-world').children.find(el=>el.dataset.build==='chipmunk').onclick();const chip8=g8('haven-message').children[1].children[2];assert(chip8.textContent.includes('acorn'));chip8.onclick();
assert.equal(r8('state.leaves'),beforeGifts+8);assert.equal(r8('state.woodlandFinds.acorn'),0);
assert(r8('!document.getElementById("haven-world").querySelectorAll(".shimmer").length'));
r8('state.picnicUnlocked=true;state.cooked={soup:1,crumble:1,pie:1,cider:1};openPicnic()');
for(const [dish,needle] of [['soup','garden greens'],['crumble','oat topping'],['pie','pot pie'],['cider','spiced cider']]){assert(r8('choosePicnicDish("'+dish+'")'));assert(g8('picnic-note').textContent.includes(needle));r8('chatBadger()');assert(g8('picnic-note').textContent.includes(needle))}
assert(r8('!trailById("tabletop").pool.includes("badger")'));
assert(r8('(()=>{const old=freshRound("tabletop",true);delete old.layoutVersion;const original=old.items.find(x=>!old.targets.includes(x.id));original.id="badger";const normalized=normalizeRound(old,"tabletop");return validRound(normalized,"tabletop")&&!normalized.items.some(x=>x.id==="badger")&&normalized.targets.join()===old.targets.join()})()'));
assert(r8('(()=>{const old=freshRound("tabletop",true);delete old.layoutVersion;const target=old.targets[0];old.items.find(x=>x.id===target).id="badger";old.targets[0]="badger";old.hinted=["badger"];const normalized=normalizeRound(old,"tabletop");return validRound(normalized,"tabletop")&&!normalized.targets.includes("badger")&&normalized.hinted[0]===normalized.targets[0]})()'));
assert(r8('(()=>{const old=freshRound("orchard");delete old.layoutVersion;old.items.forEach(x=>x.y=36);old.found=["apple"];const next=normalizeRound(old,"orchard");return next.found[0]==="apple"&&next.items.every(x=>x.y>=51.899)&&next.items.find(x=>x.id==="badger").y<=54.101})()'));
console.log('v0.8: default chimes, optional motion, deferred painted sprite, cottage and garden upgrade unlocks, prices, season art, persistent renovations, doubled future harvests, exact-once gifts, food-specific dialogue, no shimmer and legacy layout migration passed.');

// v0.9: spring/summer/autumn produce, greenhouse, sustainable ramps and extra trails.
const n9=harness(),r9=n9.run,g9=n9.get;
assert(r9('state.sound&&state.motion&&state.ambient'));
assert(!r9('switchTrail("hammocktrail")'));r9('state.trips=12');assert(r9('switchTrail("hammocktrail")'));assert(!r9('switchTrail("canoe")'));
r9('state.trips=16');assert(r9('switchTrail("canoe")'));assert.equal(g9('forest-bg').src,'canoe-trail.webp');
assert(r9('state.round.targets.includes("blueflag")&&observe.has("blueflag")&&state.round.items.every(i=>i.x<34||i.x>66)'));
assert(r9('foodMap.ramps==="greens"&&!observe.has("ramps")&&data.ramps.note.includes("Leave bulbs")'));
r9('state.built=["cottage","vegetables","garden","clinic"];state.builtAt={cottage:0,vegetables:0,garden:0,clinic:0};state.trips=18;state.leaves=1000;state.round=freshRound("canoe");setSeason("spring");renderHaven()');
assert(r9('renovationAvailable("vegetables")&&renovationAvailable("garden")&&renovationAvailable("clinic")'));
assert.equal(g9('haven-world').children.find(el=>el.dataset.build==='clinic').children[0].dataset.sprite,'clinic');
r9('setSeason("winter")');assert.equal(g9('haven-world').children.find(el=>el.dataset.build==='clinic').children[0].dataset.sprite,'winter-refuge');
assert(r9('renovate("vegetables")&&renovate("garden")&&renovate("clinic")'));
assert.equal(r9('state.leaves'),530);assert.equal(g9('haven-world').children.find(el=>el.dataset.build==='clinic').children[0].dataset.sprite,'winter-expanded-clinic');
r9('state.round.targets.forEach(id=>gather(id,{classList:{add(){},remove(){}}}))');
assert.equal(r9('state.greenhouseReady'),1);assert(r9('canHarvest()'));const greensBefore=r9('state.pantry.greens');
assert(r9('collectHarvest()'));assert.equal(r9('state.pantry.greens'),greensBefore+1);assert.equal(r9('state.greenhouseReady'),0);assert(!r9('canGatherFlowers()'));
for(const [season,crop,dish] of [['spring','peas','peasoup'],['summer','tomatoes','tomatotart'],['autumn','squash','squashroast']]){
 r9('setSeason("'+season+'");state.round=freshRound("canoe");state.round.targets.forEach(id=>gather(id,{classList:{remove(){},add(){}}}))');
 assert.equal(r9('state.harvestReady'),2);assert(r9('collectHarvest()'));assert.equal(r9('state.pantry.'+crop),2);
 assert.equal(r9('state.flowerReady'),2);assert(r9('collectFlowers()'));assert.equal(r9('state.flowerReady'),0);
 const before=r9('state.leaves');r9('chooseRecipe("'+dish+'");addIngredient("'+crop+'");addIngredient("staples");stir();stir();stir()');assert.equal(r9('state.leaves'),before+8);
 r9('chooseRecipe("'+dish+'");addIngredient("'+crop+'");addIngredient("staples");stir();stir();stir()');assert.equal(r9('state.leaves'),before+12);
}
assert(r9('Object.values(state.flowers).reduce((a,b)=>a+b,0)>=6'));r9('openTab("refuge")');assert.equal(g9('refuge').hidden,false);
r9('state.flowers={violet:3,susan:3,clover:3,aster:3};addFlower("violet");addFlower("susan");removeFlower(0)');
assert.equal(r9('state.flowers.violet'),3);assert(!r9('finishBouquet()'));
r9('addFlower("clover");addFlower("aster");addFlower("violet")');assert.equal(r9('arrangement.length'),4);
const preBouquet=r9('state.leaves');assert(r9('finishBouquet()'));assert.equal(r9('state.leaves'),preBouquet+8);
assert.equal(r9('state.flowers.violet'),2);assert.equal(r9('state.lastBouquet.length'),4);assert(!r9('finishBouquet()'));
g9('new-bouquet').onclick();r9('addFlower("violet");addFlower("susan");addFlower("clover");addFlower("aster");finishBouquet()');
assert.equal(r9('state.leaves'),preBouquet+12);assert.equal(r9('state.bouquets'),2);
const n9saved=harness(JSON.parse(n9.store['fox-and-fern.high-lake.v1']));
assert(n9saved.run('state.renovations.clinic&&state.renovations.garden&&state.renovations.vegetables&&state.bouquets===2&&state.lastBouquet.length===4'));
n9saved.run('openTab("refuge")');assert(n9saved.run('bouquetServed'));assert.equal(n9saved.get('new-bouquet').hidden,false);
// God mode opens all trails, matures gardens, fills inventory, safely survives a same-tab reload,
// and never writes sandbox points, ingredients or builds into the real save.
const god=harness(),gr=god.run,gg=god.get;
gr('state.leaves=27;save()');const norm=god.store['fox-and-fern.high-lake.v1'];
assert(gr('toggleTestMode()'));assert(!gg('test-indicator').hidden);
assert(gr('state.leaves>=10000&&trails.every(trailUnlocked)&&state.picnicUnlocked&&Object.values(state.pantry).every(n=>n===99)&&Object.values(state.flowers).every(n=>n===99)'));
gr('openTab("haven")');gg('buildings').children.find(el=>el.id==='build-vegetables').children[2].onclick();
assert(gr('gardenAge()>=2&&canHarvest()&&renovate("vegetables")'));assert.equal(god.store['fox-and-fern.high-lake.v1'],norm);
gr('switchTrail("canoe");save()');
const reloadedGod=harness(JSON.parse(norm),false,god.session);
assert(reloadedGod.run('testMode&&state.activeTrail==="canoe"&&state.renovations.vegetables'));
reloadedGod.run('document.getElementById("reset").onclick()');
assert(reloadedGod.run('testMode&&state.leaves>=10000'));assert.equal(reloadedGod.store['fox-and-fern.high-lake.v1'],norm);
assert.equal(reloadedGod.run('toggleTestMode()'),false);assert.equal(reloadedGod.run('state.leaves'),27);assert.equal(reloadedGod.run('state.built.length'),0);
assert.equal(reloadedGod.store['fox-and-fern.high-lake.v1'],norm);assert.equal(Object.keys(god.session).length,0);
console.log('v0.9: new trail unlocks/iris and shoreline positions, default settings, seasonal crops and recipes, greenhouse and flower yields, all habitat upgrades, bouquet consume-on-finish and persistence, reversible isolated testing sandbox passed.');

// 1.0: keep late surprises hidden, preserve seasonal tree ownership, and let scenery motion be independent.
const h10=harness(),r10=h10.run,g10=h10.get;
r10('renderTrails();renderHaven()');
assert.equal(g10('trail-list').children.length,4);assert.equal(g10('trail-list').children.filter(b=>b.disabled).length,3);
assert.equal(g10('buildings').children.length,7);assert.equal(g10('haven-progress').textContent,'0 / 7 built');
assert(!g10('buildings').children.some(b=>b.id==='build-friendship-tree'));
for(let walks=0;walks<=20;walks++){
 r10('state.trips='+walks+';renderTrails()');
 const open=r10('trails.filter(trailUnlocked).length'),locked=g10('trail-list').children.filter(b=>b.disabled).length;
 assert.equal(locked,Math.min(3,9-open));assert.equal(g10('trail-list').children.length,open+locked);
}
r10('state.trips=11;state.leaves=400;renderHaven()');assert(!g10('buildings').children.some(b=>b.id==='build-friendship-tree'));
r10('state.trips=12;setSeason("winter")');const treeRow=g10('buildings').children.find(b=>b.id==='build-friendship-tree');
assert(treeRow);assert.equal(treeRow.children[1].children[0].textContent,'Christmas tree');assert.equal(g10('haven-progress').textContent,'0 / 8 built');
assert(!g10('haven-world').children.some(b=>b.dataset.build==='friendship-tree'));treeRow.children[2].onclick();
assert.equal(r10('state.leaves'),280);treeRow.children[2].onclick();assert.equal(r10('state.leaves'),280);
let tree=g10('haven-world').children.find(b=>b.dataset.build==='friendship-tree');
assert.equal(tree.children[0].dataset.sprite,'winter-friendship-tree');assert.equal(tree.querySelectorAll('.tree-light').length,8);
assert.equal(tree.style.left,'61%');assert.equal(tree.style.top,'28%');
r10('setSeason("summer")');
tree=g10('haven-world').children.find(b=>b.dataset.build==='friendship-tree');assert.equal(tree.children[0].dataset.sprite,'friendship-tree');
assert.equal(tree.querySelectorAll('.tree-light').length,0);assert.equal(g10('buildings').children.find(b=>b.id==='build-friendship-tree').children[1].children[0].textContent,'Friendship tree');
const re10=harness(JSON.parse(h10.store['fox-and-fern.high-lake.v1']));assert(re10.run('state.built.includes("friendship-tree")&&state.scenery'));
r10('switchTrail("winter");setSeason("winter");renderForest()');
assert.equal(g10('forest-world').querySelectorAll('.flake').length,18);
assert.equal(g10('haven-world').querySelectorAll('.flake').length,18);
g10('scenery-toggle').onclick();assert(r10('!state.scenery&&state.motion&&state.ambient&&state.sound'));
assert.equal(g10('forest-world').querySelectorAll('.ambient-layer').length,0);assert.equal(g10('haven-world').querySelectorAll('.ambient-layer').length,0);
assert.equal(g10('haven-world').dataset.scenery,'off');
assert(!harness(JSON.parse(h10.store['fox-and-fern.high-lake.v1'])).run('state.scenery'));
g10('scenery-toggle').onclick();assert(r10('state.scenery'));assert.equal(g10('forest-world').querySelectorAll('.flake').length,18);
r10('state.activeTrail="mosswood";state.round=freshRound();renderForest()');
assert.equal(g10('forest-world').querySelectorAll('.fall-leaf').length,5);
// The scene uses a winter-only window overlay and individual stems attached to a fixed-mouth vessel.
r10('state.built.push("clinic");state.flowers={violet:2,susan:2,clover:2,aster:2};openTab("refuge");addFlower("violet");addFlower("susan");addFlower("aster")');
let w=g10('refuge-world');assert.equal(w.querySelectorAll('.refuge-window').length,1);
assert.equal(w.querySelectorAll('.refuge-window')[0].src,'refuge-winter-window.webp');
assert.equal(w.querySelectorAll('.refuge-vase')[0].dataset.sprite,'refuge-vase');
assert.equal(w.querySelectorAll('.bouquet-stem').length,3);
assert.deepEqual(w.querySelectorAll('.bouquet-stem').map(e=>e.dataset.sprite),['stem-violet','stem-susan','stem-aster']);
assert(r10('finishBouquet()'));r10('setSeason("summer");openTab("refuge")');
assert.equal(w.querySelectorAll('.refuge-window').length,0);assert.equal(w.querySelectorAll('.bouquet-stem').length,3);
assert.equal(r10('state.bouquets'),1);assert.equal(r10('state.lastBouquet.length'),3);
const old10=JSON.parse(h10.store['fox-and-fern.high-lake.v1']);delete old10.scenery;
assert(harness(old10).run('state.scenery'));
for(const asset of ['refuge-room.webp','refuge-winter-window.webp','refuge-vase.webp','friendship-tree.webp','bouquet-stems.webp']){
 const data=fs.readFileSync(require('path').join(__dirname,'..',asset));assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');
}
console.log('1.0: progressive locked-trail reveal at every stage, hidden tree, exact-once build and seasonal skins, separate persisted scenery settings, winter refuge view and anchored flower sprites, persisted bouquet, and new WebP assets passed.');
