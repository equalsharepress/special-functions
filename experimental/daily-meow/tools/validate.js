/* Run with node tools/validate.js from the project directory. */
const assert=require('node:assert/strict');
require('../lexicon.js');require('../engine.js');require('../puzzles.js');require('../logic.js');require('../logic-puzzles.js');
const E=globalThis.MEOW_ENGINE, editions=globalThis.MEOW_EDITIONS;
const seen=new Set(), dinkPairs=new Set(), purrPairs=new Set();
assert.equal(editions.length,66);
assert.equal(editions[0].date,"2026-12-25");
assert.equal(editions.at(-1).date,"2027-02-28");
for(let i=0;i<editions.length;i++){
 const e=editions[i],p=e.purr;
 assert(!seen.has(e.date));seen.add(e.date);
 if(i)assert.equal(E.dateShift(editions[i-1].date,1),e.date);
 assert.equal(p.words[0].length,p.words[1].length);
 const n=p.words[0].length;
 assert.deepEqual([...p.order].sort((a,b)=>a-b),Array.from({length:n},(_,i)=>i));
 assert.equal(new Set([...p.words[0]].map((letter,i)=>letter+p.words[1][i])).size,n,'Every column must be unique');
 assert(E.cyclePar(p.order)>0);
 let order=p.order,swaps=0;
 while(!E.isSolved(order)){const i=order.findIndex((n,i)=>n!==i);order=E.swap(order,i,order.indexOf(i));swaps++}
 assert.equal(swaps,E.cyclePar(p.order));
 assert(e.dink.every(w=>E.dictionary.has(w)));
 const dinkKey=[...e.dink].sort().join("|");assert(!dinkPairs.has(dinkKey));dinkPairs.add(dinkKey);
 const purrKey=[...p.words].sort().join("|");assert(!purrPairs.has(purrKey));purrPairs.add(purrKey);
 const route=E.route(...e.dink);
 assert(route?.length>1);
 assert.equal(route[0],e.dink[0]);assert.equal(route.at(-1),e.dink[1]);
 assert(route.every((w,i)=>!i||E.changeCount(w,route[i-1])===1));
 assert.equal(route.length-1,E.distances(e.dink[1]).get(e.dink[0]));
 if(e.date>'2026-12-22')assert(route.length-1>=4,'Revised editions must be Par 4 or above');
 console.log(e.date+'  Purr par '+swaps+'  Dink par '+(route.length-1)+'  '+route.join(' → '));
}
assert.deepEqual(editions.find(e=>e.date==='2027-01-03').dink,['dink','soft']);
console.log(editions.length+' editions verified.');

assert.deepEqual(E.rallyRoute(['pick','pack','back','pack','pick']),['pick']);
assert.deepEqual(E.rallyRoute(['pick','pack','back','pack','pact']),['pick','pack','pact']);
const L=globalThis.MEOW_LOGIC,logic=globalThis.MEOW_LOGIC_EDITIONS;
for(const [date,{suspects,cradle}] of Object.entries(logic)){
 assert(seen.has(date),'Logic puzzle must have a word-puzzle edition');
 const n=suspects.names.length;
 assert.equal(n,3,date+" must have three suspects");
 assert.deepEqual(suspects.times,["Breakfast","Lunch","Dinner"]);
 const legacy={...suspects,times:["Breakfast","Lunch","Evening"],clues:suspects.clues.map(c=>({...c,text:c.text.replace(/at dinner/g,"in the evening")}))};
 assert.equal(L.normalizeCaseKey(JSON.stringify(legacy)),JSON.stringify(suspects));
 for(const list of [suspects.names,suspects.items,suspects.rooms,suspects.times])assert.equal(new Set(list).size,n);
 for(const cl of suspects.clues)assert(cl.text&&[cl.a,cl.b].every(([d,i])=>d>=0&&d<=3&&i>=0&&i<n));
 const sol=L.solveCase(suspects);assert.equal(sol.length,1,date+' mystery must have a unique answer');
 assert(L.caseSolved(suspects,sol[0]));
 let marks=L.marksFromRows(suspects.names.map(()=>[-1,-1,-1]),n);
 assert(L.validMarks(suspects,marks,L.rowsFromMarks(marks)));
 marks=L.cycleMark(marks,0,0,0);assert.equal(marks[0][0][0],1);
 marks=L.cycleMark(marks,0,0,0);assert.equal(marks[0][0][0],2);
 marks=L.cycleMark(marks,0,0,1);marks=L.cycleMark(marks,0,0,1);
 assert.equal(marks[0][0][0],0);assert.equal(L.rowsFromMarks(marks)[0][0],1);
 marks=L.cycleMark(marks,0,0,1);assert.equal(L.rowsFromMarks(marks)[0][0],-1);
 const migrated=L.marksFromRows(sol[0],n);
 assert(L.validMarks(suspects,migrated,sol[0]));assert(L.caseSolved(suspects,L.rowsFromMarks(migrated)));
 assert.equal(cradle.size,6,date+" must have a 6×6 board");
 const geometry=L.cradleKey(cradle);
 assert.equal(L.normalizeCradleKey(JSON.stringify(cradle)),geometry,'Migrate legacy full-puzzle keys');
 const decoration={...cradle,title:'Different title',caption:'Different caption',blocks:cradle.blocks.map(([i])=>[i,'turtle'])};
 assert.equal(L.cradleKey(decoration),geometry,'Cosmetic edits must preserve progress');
 assert.notEqual(L.cradleKey({...cradle,size:cradle.size+1}),geometry,'Geometry edits must invalidate progress');
 assert(cradle.blocks.every(([,type])=>['plant','yarn','stool','mouse','book','basket','turtle'].includes(type)));
 if(/yarn/i.test(cradle.title))assert(cradle.blocks.some(([,t])=>t==='yarn'));
 if(/plant/i.test(cradle.title))assert(cradle.blocks.some(([,t])=>t==='plant'));
 if(/shell|slow and steady/i.test(cradle.title))assert(cradle.blocks.some(([,t])=>t==='turtle'));
 const bad=sol[0].map(r=>r.slice());bad[0][0]=bad[1][0];assert(!L.caseSolved(suspects,bad));
 const cells=[...cradle.blocks.map(b=>b[0]),...cradle.ends.flat()];
 assert.equal(new Set(cells).size,cells.length);assert(cells.every(v=>v>=0&&v<cradle.size**2));
 const paths=L.solveTrails(cradle);assert.equal(paths.length,1,date+' floor plan must have one solution');
 assert(L.trailsSolved(cradle,paths[0]));
 let trails=cradle.ends.map(pair=>[pair[0]]);
 for(let k=0;k<2;k++)for(const c of paths[0][k].slice(1)){
  const step=L.trailStep(cradle,trails,k,c,false);assert(step);trails=step.paths;
 }
 assert(L.trailsSolved(cradle,trails));
 const shorter=L.trailStep(cradle,paths[0],1,paths[0][1][0],true);assert(shorter.paths[1].length===1&&!L.trailsSolved(cradle,shorter.paths));
 console.log(date+'  Mystery '+n+' suspects / '+suspects.clues.length+' clues  Cradle '+cradle.size+'×'+cradle.size+' / '+(cradle.size**2-cradle.blocks.length)+' tiles');
}
assert.equal(Object.keys(logic).length,editions.length);
console.log(Object.keys(logic).length+' logic editions verified; each has exactly one solution per game.');
