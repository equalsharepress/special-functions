/* Run with node tools/validate.js from the project directory. */
const assert=require('node:assert/strict');
require('../lexicon.js');require('../engine.js');require('../puzzles.js');
const E=globalThis.MEOW_ENGINE, editions=globalThis.MEOW_EDITIONS;
const seen=new Set();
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
 const route=E.route(...e.dink);
 assert(route?.length>1);
 assert.equal(route[0],e.dink[0]);assert.equal(route.at(-1),e.dink[1]);
 assert(route.every((w,i)=>!i||E.changeCount(w,route[i-1])===1));
 assert.equal(route.length-1,E.distances(e.dink[1]).get(e.dink[0]));
 if(e.date>'2026-12-22')assert(route.length-1>=4,'Revised editions must be Par 4 or above');
 console.log(e.date+'  Purr par '+swaps+'  Dink par '+(route.length-1)+'  '+route.join(' → '));
}
console.log(editions.length+' editions verified.');
