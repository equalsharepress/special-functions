/* Offline, reproducible prototype generator. The output is curated and committed
   as literal date-indexed records; never regenerate a published edition. */
require('../logic.js');
const L=globalThis.MEOW_LOGIC;
let seed=812623;function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const cast=['Marigold','Winston','Barb','Gary'];
const cases=[
 ['2026-12-22','The Pickleball Predicament','One missing ball, two wandering objects. The editors deny everything.','Barb',['Pickleball','Yarn','Sock'],['Hall','Sunroom','Kitchen']],
 ['2026-12-23','The Great Sock Escape','Three things went walkies without permission. Apparently the laundry has legs.','Gary',['Sock','Ribbon','Spoon'],['Laundry','Hall','Den']],
 ['2026-12-24','A Wrap on the Knuckles','The gift-wrapping committee has misplaced some vital supplies. Winston calls it a paper trail.','Barb',['Ribbon','Tape','Gift tag'],['Den','Hall','Kitchen']],
 ['2026-12-25','A Very Merry Mix-up','Four holiday objects migrated across the house. Nobody admits to sleighing the decorations.','Both',['Bell','Bow','Card','Mitten'],['Hall','Den','Kitchen','Porch']],
 ['2026-12-26','The Unusual Bread Crumb','The kitchen has become a scene of grain concern. Marigold is following the crumbs.','Gary',['Cracker','Napkin','Spoon'],['Kitchen','Den','Sunroom']],
 ['2026-12-27','The Plant Department','A few gardening supplies have put down roots in unexpected places.','Barb',['Seed packet','Watering can','Glove'],['Porch','Sunroom','Hall']],
 ['2026-12-28','The Dink Incident','There has been a disturbance in the racket department. The cats claim it was a fair serve.','Both',['Paddle','Ball','Towel','Cap'],['Hall','Porch','Den','Kitchen']],
 ['2026-12-29','A Tangled Tale','The crafting basket was left unattended. The evidence is rather stringy.','Gary',['Yarn','Ribbon','Swatch'],['Den','Hall','Sunroom']],
 ['2026-12-30','A Brew-haha','The morning ritual went slightly off script. A mug is not necessarily the culprit.','Barb',['Mug','Coaster','Teaspoon'],['Kitchen','Porch','Den']],
 ['2026-12-31','Midnight Mischief','Four ceremonial objects have gone on unauthorized outings. Auld Lang Signs of mischief.','Both',['Bell','Paper hat','Confetti','Clock'],['Hall','Den','Kitchen','Sunroom']],
 ['2027-01-01','A Clean Slate','Good intentions were made. Three household objects made other plans.','Gary',['Notebook','Pencil','Calendar'],['Den','Kitchen','Hall']],
 ['2027-01-02','The Cozy Conspiracy','Something is afoot, possibly in a slipper. The cats are staying warm and silent.','Barb',['Slipper','Scarf','Blanket'],['Den','Hall','Porch']],
 ['2027-01-03','The Purr-fect Page Turner','Things were borrowed from the reading nook and not returned. Winston has booked an alibi.','Gary',['Bookmark','Glasses','Book'],['Den','Sunroom','Kitchen']]
];
function reference(p,d,v){return d===0?p.names[v]+"'s incident":d===1?'the '+p.items[v].toLowerCase()+' incident':d===2?'the incident in the '+p.rooms[v].toLowerCase():'the '+p.times[v].toLowerCase()+' incident'}
function timeRef(p,r){return r[0]===3?p.times[r[1]].toLowerCase():reference(p,...r)}
function clueText(p,c){
 const a=reference(p,...c.a),b=reference(p,...c.b),cap=s=>s[0].toUpperCase()+s.slice(1);
 if(c.op==='before'||c.op==='next')return cap(a)+' happened '+(c.op==='next'?'immediately ':'')+'before '+timeRef(p,c.b)+'.';
 const [da,va]=c.a,[db,vb]=c.b;
 const neg=c.op==='not';
 if(db===3)return cap(a)+' '+(neg?'did not happen':'happened')+' at '+p.times[vb].toLowerCase()+'.';
 if(da===0&&db===1)return p.names[va]+(neg?' did not move the ':' moved the ')+p.items[vb].toLowerCase()+'.';
 if(db===2)return cap(a)+(neg?' was not':' was')+' in the '+p.rooms[vb].toLowerCase()+'.';
 if(da===0&&db===2)return p.names[va]+(neg?' was not':' was')+' in the '+p.rooms[vb].toLowerCase()+'.';
 return cap(a)+(neg?' was not ':' was ')+b+'.';
}
const perm=n=>{let result=[];function f(a,l){if(!l.length)result.push(a);else for(const v of l)f([...a,v],l.filter(x=>x!==v))}f([],Array.from({length:n},(_,i)=>i));return result}
function generateCase([date,title,story,human,items,rooms]){
 const names=human==='Both'?cast:cast.slice(0,2).concat(human),n=names.length,times=n===4?['Breakfast','Lunch','Tea time','Evening']:['Breakfast','Lunch','Evening'];
 const p={title,story,names,items,rooms,times,clues:[]};
 const perms=perm(n),all=[];for(const a of perms)for(const b of perms)for(const c of perms)all.push(a.map((v,i)=>[v,b[i],c[i]]));
 const solution=all[Math.floor(random()*all.length)],refs=Array.from({length:4*n},(_,i)=>[Math.floor(i/n),i%n]);
 const pool=[];
 for(const a of refs)for(const b of refs){
  if(a[0]<b[0])for(const op of ['same','not']){const c={op,a,b};if(L.clueFits(solution,c))pool.push(c)}
  if(a[0]<3&&b[0]<3&&a[0]!==b[0])for(const op of ['before','next']){const c={op,a,b};if(L.clueFits(solution,c))pool.push(c)}
 }
 let left=all;
 while(left.length>1){
  const candidates=pool.map(c=>({c,fit:left.filter(r=>L.clueFits(r,c))})).filter(x=>x.fit.length<left.length);
  for(const x of candidates){const frac=x.fit.length/left.length;const target=n===3?.46:.54;
   x.score=Math.abs(frac-target)+(x.c.op==='same'?.12:0)+(x.c.op==='not'?.035:0)+random()*.12;
  }
  candidates.sort((a,b)=>a.score-b.score);
  const choice=candidates[0];p.clues.push(choice.c);left=choice.fit;
 }
 // Delete redundant clues, to prevent a lucky direct clue from making other clues gratuitous.
 for(let i=p.clues.length-1;i>=0;i--){const saved=p.clues.splice(i,1)[0];if(L.solveCase(p).length!==1)p.clues.splice(i,0,saved)}
 p.clues=shuffle(p.clues).map(c=>({...c,text:clueText(p,c)}));
 return p;
}
const scenes=[
 ['A Quiet Corner','The shortest nap is not always the shortest route.'],
 ['Yarn to Be Wild','No tangled whiskers, please.'],
 ['Plant Parenthood','Mind the leaves. The cats have been warned.'],
 ['Christmas Cushion','All paths lead to a silent night.'],
 ['Room for a Nap','Winston reserves the right to sleep on arrival.'],
 ['The Sunny Spot','Marigold is plotting a sunbeam interception.'],
 ['The Long Way Home','A little exercise before a very long nap.'],
 ['A Minor Obstacle','A mouse in the house is no excuse to miss bedtime.'],
 ['Round the Rug','The rug has already had enough traffic.'],
 ['The Last Lap','Two cats, twelve resolutions, approximately zero ambition.'],
 ['New Year, Same Nap','A fresh route to an old favorite.'],
 ['Paws and Reflect','A little detour builds character. Apparently.'],
 ['Rest Assured','Winston has strong opinions about cushion placement.']
];
const obstacleTypes=['plant','yarn','stool','mouse','book','basket'];
function turns(path,n){return path.slice(2).filter((v,i)=>v-path[i+1]!==path[i+1]-path[i]).length}
function generateBoard(i){
 const size=[3,6,9,12].includes(i)?6:5, n=size*size, tiles=Array.from({length:n},(_,x)=>x);
 for(let tries=0;tries<30000;tries++){
  const shuffled=shuffle(tiles),count=size===6?7+Math.floor(random()*3):3+Math.floor(random()*3);
  const blocks=shuffled.slice(0,count).sort((a,b)=>a-b).map((v,j)=>[v,obstacleTypes[(i+j)%obstacleTypes.length]]);
  const endpoints=shuffled.slice(count,count+4),ends=[endpoints.slice(0,2),endpoints.slice(2)];
  if(ends.some(([a,b])=>L.adjacent(a,b,size)))continue;
  const p={size,blocks,ends,title:scenes[i][0],caption:scenes[i][1]};
  const sol=L.solveTrails(p);
  if(sol.length!==1||!sol[0].every(q=>q.length>=6&&turns(q,size)>=3))continue;
  // Reject a board where one cat has only a one-dimensional path.
  return p;
 }
 throw Error('No board '+i);
}
const output={};
for(let i=0;i<cases.length;i++){
 let date=cases[i][0],suspects=generateCase(cases[i]),cradle=generateBoard(i);
 output[date]={suspects,cradle};console.error(date,suspects.names.length,suspects.clues.length,cradle.size,L.solveTrails(cradle)[0].map(a=>a.length));
}
console.log('/* Curated, solver-verified daily mysteries and floor plans. */\nglobalThis.MEOW_LOGIC_EDITIONS = '+JSON.stringify(output,null,2)+';');
