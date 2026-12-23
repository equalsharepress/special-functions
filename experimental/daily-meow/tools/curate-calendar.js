/* One-time launch-calendar editor. Input tables are deliberately authored, not
 * runtime generators. This tool uses constraint search to select clue sets and
 * floor layouts, then writes literal dated puzzle records for editorial review.
 * Usage: node tools/curate-calendar.js --write   (before Christmas 2026 launch).
 * Do not rerun against released dates; future editors should append new records.
 */
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
require('../lexicon');require('../engine');require('../logic');
require('../puzzles');require('../logic-puzzles');
const E=MEOW_ENGINE,L=MEOW_LOGIC;
const launch='2026-12-25',end='2027-02-28';
const outWords=MEOW_EDITIONS.filter(e=>e.date>=launch&&e.date<='2027-01-03');
const outLogic=Object.fromEntries(Object.entries(MEOW_LOGIC_EDITIONS).filter(([d])=>d>=launch&&d<='2027-01-03'));
const tables=f=>fs.readFileSync(__dirname+'/../editorial/'+f,'utf8').trim().split('\n').map(x=>x.split('|'));
let wordRows=tables('word-calendar.psv'),logicRows=tables('logic-calendar.psv');
assert.equal(wordRows.length,56);assert.equal(logicRows.length,56);
let seed=0x5a17f00d;
function rand(){let t=seed+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const cap=s=>s[0].toUpperCase()+s.slice(1);
function clueText(p,c){
 const [da,ia]=c.a,[db,ib]=c.b;
 const person=i=>p.names[i], item=i=>'the '+p.items[i].toLowerCase(), room=i=>'the '+p.rooms[i].toLowerCase();
 const time=i=>p.times[i]==='Evening'?'in the evening':'at '+p.times[i].toLowerCase();
 const incident=([d,i])=>d===0?person(i)+"'s caper":d===1?'the '+p.items[i].toLowerCase()+' incident':'the incident in '+room(i);
 if(c.op==='same'||c.op==='not'){
  const neg=c.op==='not',verb=neg?'was not':'was';
  if(da===0&&db===1)return person(ia)+(neg?' did not move ':' moved ')+item(ib)+'.';
  if(da===0&&db===2)return person(ia)+"'s caper "+verb+' in '+room(ib)+'.';
  if(da===1&&db===2)return cap(item(ia))+' '+verb+' moved in '+room(ib)+'.';
  if(db===3)return cap(incident(c.a))+' '+(neg?'did not occur':'occurred')+' '+time(ib)+'.';
 }
 const a=cap(incident(c.a)),b=incident(c.b);
 if(c.op==='next')return a+' took place immediately before '+b+'.';
 const variants=[a+' happened before '+b+'.',cap(b)+' happened after '+incident(c.a)+'.',a+' preceded '+b+'.'];
 return variants[Math.floor(rand()*variants.length)];
}
const permutations=n=>{const out=[];function recur(a,l){if(!l.length){out.push(a);return}for(const i of l)recur([...a,i],l.filter(j=>i!==j))}recur([],Array.from({length:n},(_,i)=>i));return out};
function makeCase(title,story,human,items,rooms,index){
 const names=human==='Both'?['Marigold','Winston','Barb','Gary']:['Marigold','Winston',human],n=names.length;
 const p={title,story,names,items,rooms,times:n===4?['Breakfast','Lunch','Tea time','Evening']:['Breakfast','Lunch','Evening'],clues:[]};
 assert.equal(items.length,n);assert.equal(rooms.length,n);
 const perms=permutations(n),all=[];for(const a of perms)for(const b of perms)for(const c of perms)all.push(a.map((v,i)=>[v,b[i],c[i]]));
 const solution=all[Math.floor(rand()*all.length)],refs=Array.from({length:4*n},(_,i)=>[Math.floor(i/n),i%n]),pool=[];
 for(const a of refs)for(const b of refs){
  if(a[0]<b[0])for(const op of ['same','not']){const c={op,a,b};if(L.clueFits(solution,c))pool.push(c)}
  if(a[0]<3&&b[0]<3&&a!==b)for(const op of ['before','next']){const c={op,a,b};if(L.clueFits(solution,c))pool.push(c)}
 }
 let left=all,anchor=null;
 if(index%3!==2||n===4){const anchors=pool.filter(c=>c.op==='same'&&c.a[0]===0);anchor=anchors[Math.floor(rand()*anchors.length)];p.clues.push(anchor);left=left.filter(r=>L.clueFits(r,anchor))}
 while(left.length>1){
  let best=null;for(const c of pool){if(p.clues.includes(c))continue;
   const fit=left.filter(r=>L.clueFits(r,c));if(fit.length===left.length)continue;
   const score=Math.abs(fit.length/left.length-(n===3?.42:.49))+(c.op==='same'?.025:c.op==='next'?.025:0)+rand()*.20;
   if(!best||score<best.score)best={c,fit,score};
  }
  assert(best);p.clues.push(best.c);left=best.fit;
 }
 // Remove logical redundancies except a deliberate initial direct clue.
 for(let j=p.clues.length-1;j>=0;j--){if(p.clues[j]===anchor)continue;let c=p.clues.splice(j,1)[0];if(L.solveCase(p).length!==1)p.clues.splice(j,0,c)}
 p.clues=shuffle(p.clues).map(c=>({...c,text:clueText(p,c)}));
 assert.equal(L.solveCase(p).length,1);
 return p
}
function turns(q){return q.slice(2).filter((v,i)=>v-q[i+1]!==q[i+1]-q[i]).length}
const types=['plant','yarn','stool','mouse','book','basket','turtle'];
const boardKeys=new Set();
function canonical(p){
 const n=p.size,keys=[];
 for(let flip=0;flip<2;flip++)for(let rot=0;rot<4;rot++){
  const f=i=>{let x=i%n,y=Math.floor(i/n);if(flip)x=n-1-x;for(let j=0;j<rot;j++)[x,y]=[n-1-y,x];return y*n+x};
  keys.push(JSON.stringify([n,p.blocks.map(([i])=>f(i)).sort((a,b)=>a-b),p.ends.map(pair=>pair.map(f).sort((a,b)=>a-b)).sort((a,b)=>a[0]-b[0])]))
 }return keys.sort()[0]
}
for(const {cradle} of Object.values(outLogic))boardKeys.add(canonical(cradle));
function makeBoard(size,title,caption,required,index){
 const n=size*size,tiles=Array.from({length:n},(_,i)=>i),parity=i=>(Math.floor(i/size)+i%size)%2;
 for(let attempt=0;attempt<100000;attempt++){
  const shuffled=shuffle(tiles),count=size===6?5+Math.floor(rand()*4):7+Math.floor(rand()*3);
  const blocked=shuffled.slice(0,count).sort((a,b)=>a-b),ends=[shuffled.slice(count,count+2),shuffled.slice(count+2,count+4)];
  if(ends.some(([a,b])=>L.adjacent(a,b,size)))continue;
  const open=new Set(shuffled.slice(count)),ep=new Set(ends.flat());
  if([...open].some(i=>L.neighbors(i,size).filter(j=>open.has(j)).length<(ep.has(i)?1:2)))continue;
  if([...open].reduce((s,i)=>s+(parity(i)?-1:1),0)!==ends.reduce((s,[a,b])=>s+(parity(a)===parity(b)?parity(a)?-1:1:0),0))continue;
  // Curate obstacle types so the caption/title always fits the actual board.
  let decor=[required,required,...shuffle(types.filter(x=>x!==required))];
  while(decor.length<count)decor.push(types[Math.floor(rand()*types.length)]);
  decor=shuffle(decor.slice(0,count));
  const p={size,blocks:blocked.map((v,j)=>[v,decor[j]]),ends,title,caption},k=canonical(p);
  if(boardKeys.has(k))continue;
  const sol=L.solveTrails(p);
  if(sol.length!==1||!sol[0].every(q=>q.length>=(size===6?8:11)&&turns(q)>=(size===6?4:5)))continue;
  boardKeys.add(k);return p;
 }
 throw Error('No unique board for '+title)
}
// New Year's Eve is still opening week. Keep the holiday setting but use three suspects.
outLogic['2026-12-31'].suspects=makeCase('Midnight Mischief','Three party objects went on unauthorized outings. The editors refuse to make resolutions.','Gary',['Bell','Paper hat','Clock'],['Hall','Den','Kitchen'],0);
const bigDays=new Set(['2027-01-12','2027-01-22','2027-02-01','2027-02-11','2027-02-21']);
for(let i=0;i<wordRows.length;i++){
 const date=E.dateShift('2027-01-04',i),[a,b,c,d,start,target]=wordRows[i];
 assert.equal(a.length,b.length,date+' word lengths');
 assert.equal(new Set([...a].map((v,j)=>v+b[j])).size,a.length,date+' paired columns must be distinguishable');
 const route=E.route(start,target);assert(route&&route.length>=5&&route.length<=8,date+' Dink difficulty');
 let order;do{order=shuffle(Array.from({length:a.length},(_,j)=>j))}while(E.cyclePar(order)<Math.max(3,a.length-3));
 outWords.push({date,purr:{words:[a,b],clues:[c,d],order},dink:[start,target]});
 const [title,story,human,items,rooms,boardTitle,caption,required]=logicRows[i];
 const suspects=makeCase(title,story,human,items.split(','),rooms.split(','),i),cradle=makeBoard(bigDays.has(date)?7:6,boardTitle,caption,required,i);
 outLogic[date]={suspects,cradle};console.log(date,a+'/'+b,route.length-1,suspects.names.length,suspects.clues.length,cradle.size);
}
assert.equal(outWords.at(-1).date,end);
assert.equal(outWords.length,Object.keys(outLogic).length);
if(process.argv.includes('--write')){
 fs.writeFileSync(__dirname+'/../puzzles.js','/* Curated calendar: Christmas launch through February 2027. */\nglobalThis.MEOW_EDITIONS = [\n'+outWords.map(e=>'  '+JSON.stringify(e)).join(',\n')+'\n];\n');
 fs.writeFileSync(__dirname+'/../logic-puzzles.js','/* Curated, solver-verified daily mysteries and floor plans. */\nglobalThis.MEOW_LOGIC_EDITIONS = {\n'+Object.entries(outLogic).map(([date,e])=>'  '+JSON.stringify(date)+':'+JSON.stringify(e)).join(',\n')+'\n};\n')
}
