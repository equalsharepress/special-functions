/* Generate unique six-by-six replacements only for unreleased smaller boards.
   Usage: node tools/upgrade-cradle.js YYYY-MM-DD > reviewed-editions.js
   Review output before replacing logic-puzzles.js. A published puzzle is immutable. */
require('../logic.js');require('../logic-puzzles.js');
const L=globalThis.MEOW_LOGIC,editions=globalThis.MEOW_LOGIC_EDITIONS;
const cutoff=process.argv[2];
if(!/^\d{4}-\d{2}-\d{2}$/.test(cutoff||''))throw Error('Provide last published date');
let seed=6632274;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const types=['plant','yarn','stool','mouse','book','basket'];
function turns(q){return q.slice(2).filter((v,i)=>v-q[i+1]!==q[i+1]-q[i]).length}
for(const [date,e] of Object.entries(editions)){
 if(date<=cutoff||e.cradle.size===6)continue;
 let found=false;
 for(let attempt=0;attempt<30000;attempt++){
  const tiles=shuffle(Array.from({length:36},(_,i)=>i)),count=5+Math.floor(rand()*3);
  const blocks=tiles.slice(0,count).sort((a,b)=>a-b).map((i,k)=>[i,types[(k+Math.floor(rand()*types.length))%types.length]]);
  const ends=[tiles.slice(count,count+2),tiles.slice(count+2,count+4)];
  if(ends.some(([a,b])=>L.adjacent(a,b,6)))continue;
  const p={...e.cradle,size:6,blocks,ends},sol=L.solveTrails(p);
  if(sol.length!==1||!sol[0].every(q=>q.length>=8&&turns(q)>=4))continue;
  e.cradle=p;found=true;console.error(date,'6x6',count,'obstacles',sol[0].map(q=>q.length),attempt+' attempts');break;
 }
 if(!found)throw Error('No board '+date);
}
console.log('/* Curated, solver-verified daily mysteries and floor plans. */\nglobalThis.MEOW_LOGIC_EDITIONS = '+JSON.stringify(editions,null,2)+';');
