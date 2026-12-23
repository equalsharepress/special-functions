/* UI-independent logic puzzle solvers and validation. */
(() => {
'use strict';
function permutations(n){const out=[];function recur(a,left){if(!left.length){out.push(a);return}for(const i of left)recur([...a,i],left.filter(j=>j!==i))}recur([],Array.from({length:n},(_,i)=>i));return out}
// A case has four dimensions, names in the first, with one-to-one associations.
// Clues reference [dimension,index]. Time is dimension 3, in chronological order.
function clueFits(rows,c){
  const place=([d,v])=>d===0?v:rows.findIndex(r=>r[d-1]===v);
  const a=place(c.a),b=place(c.b);
  if(c.op==='same')return a===b;
  if(c.op==='not')return a!==b;
  if(c.op==='before')return rows[a][2]<rows[b][2];
  if(c.op==='next')return rows[a][2]+1===rows[b][2];
  throw Error('Unknown clue '+c.op);
}
function validCaseRows(p,rows){const n=p.names.length;return Array.isArray(rows)&&rows.length===n&&rows.every(r=>Array.isArray(r)&&r.length===3&&r.every(v=>Number.isInteger(v)&&v>=-1&&v<n))}
// Scratchpad marks: 0 undecided, 1 crossed out, 2 confirmed.
function marksFromRows(rows,n){return rows.map(row=>row.map(v=>Array.from({length:n},(_,j)=>v===j?2:0)))}
function rowsFromMarks(marks){return marks.map(row=>row.map(cell=>cell.indexOf(2)))}
function validMarks(p,marks,rows){
 const n=p.names.length;
 return Array.isArray(marks)&&marks.length===n&&marks.every(row=>Array.isArray(row)&&row.length===3&&row.every(cell=>Array.isArray(cell)&&cell.length===n&&cell.every(v=>[0,1,2].includes(v))&&cell.filter(v=>v===2).length<=1))&&JSON.stringify(rowsFromMarks(marks))===JSON.stringify(rows)
}
function cycleMark(marks,i,d,j){
 const next=marks.map(row=>row.map(cell=>cell.slice())),cell=next[i][d],v=(cell[j]+1)%3;
 // An affirmative selection replaces only the previous affirmative mark in this
 // cell. Cross-outs elsewhere are the player's own deductions, never auto-filled.
 if(v===2)for(let k=0;k<cell.length;k++)if(cell[k]===2)cell[k]=0;
 cell[j]=v;return next
}
function completeCase(p,rows){return validCaseRows(p,rows)&&[0,1,2].every(d=>rows.every(r=>r[d]>=0)&&new Set(rows.map(r=>r[d])).size===p.names.length)}
function caseSolved(p,rows){return completeCase(p,rows)&&p.clues.every(c=>clueFits(rows,c))}
function solveCase(p,limit=2){
 const n=p.names.length,perms=permutations(n),out=[];
 for(const a of perms)for(const b of perms)for(const c of perms){const rows=a.map((v,i)=>[v,b[i],c[i]]);if(p.clues.every(cl=>clueFits(rows,cl))){out.push(rows);if(out.length>=limit)return out}}
 return out;
}
const adjacent=(a,b,n)=>Math.abs(Math.floor(a/n)-Math.floor(b/n))+Math.abs(a%n-b%n)===1;
function neighbors(i,n){return [i-n,i+n,i%n?i-1:-1,i%n<n-1?i+1:-1].filter(j=>j>=0&&j<n*n)}
// The time-label change from Evening to Dinner is purely editorial for an
// otherwise unchanged three-suspect case. Preserve its preview marks.
function normalizeCaseKey(key){
 try{
  const p=JSON.parse(key);
  if(p?.names?.length===3&&JSON.stringify(p.times)==='["Breakfast","Lunch","Evening"]'){
   p.times[2]='Dinner';
   for(const c of p.clues)c.text=c.text.replace(/in the evening/g,'at dinner');
  }
  return JSON.stringify(p)
 }catch{return null}
}
// Only geometry is part of a Cradle puzzle's identity. Art and story edits
// are cosmetic, so an existing trail remains valid even when a mouse becomes yarn.
function cradleKey(p){return JSON.stringify([p.size,p.blocks.map(b=>b[0]).sort((a,b)=>a-b),p.ends])}
function normalizeCradleKey(key){
 try{const p=JSON.parse(key);return Array.isArray(p)?key:cradleKey(p)}catch{return null}
}
function validTrails(p,paths){
 const n=p.size,blocks=new Set(p.blocks.map(b=>b[0]));
 if(!Array.isArray(paths)||paths.length!==2)return false;
 const seen=new Set();
 for(let k=0;k<2;k++){
  const path=paths[k], [start,end]=p.ends[k];
  if(!Array.isArray(path)||!path.length||path[0]!==start)return false;
  for(let i=0;i<path.length;i++){
   const v=path[i];if(!Number.isInteger(v)||v<0||v>=n*n||blocks.has(v)||seen.has(v)||p.ends[1-k].includes(v)||v===end&&i!==path.length-1||i&&!adjacent(v,path[i-1],n))return false;
   seen.add(v);
  }
 }
 return true;
}
function trailsSolved(p,paths){return validTrails(p,paths)&&paths.every((path,k)=>path.at(-1)===p.ends[k][1])&&paths[0].length+paths[1].length===p.size*p.size-p.blocks.length}
// Enumerate the first cat's simple paths, then Hamiltonian paths of the remaining floor.
// Used offline to guarantee each published pair of trails is unique.
function solveTrails(p,limit=2){
 const n=p.size,blocks=new Set(p.blocks.map(b=>b[0])),[a,b]=p.ends,open=n*n-blocks.size,out=[];
 const allowed=Array.from({length:n*n},(_,i)=>!blocks.has(i));
 const near=Array.from({length:n*n},(_,i)=>neighbors(i,n).filter(j=>allowed[j]));
 function second(path,visited){
  const x=path.at(-1);
  if(x===b[1]){if(visited.size===open)out.push(path.slice());return}
  for(const y of near[x])if(!visited.has(y)){visited.add(y);path.push(y);second(path,visited);path.pop();visited.delete(y);if(out.length>=limit)return}
 }
 // Count all paired solutions by combining each first path with its second paths.
 const results=[];
 function first(path,used){
  const x=path.at(-1);
  if(x===a[1]){out.length=0;const visited=new Set(used);visited.add(b[0]);second([b[0]],visited);for(const q of out){results.push([path.slice(),q]);if(results.length>=limit)break}return}
  for(const y of near[x])if(!used.has(y)&&!b.includes(y)){used.add(y);path.push(y);first(path,used);path.pop();used.delete(y);if(results.length>=limit)return}
 }
 first([a[0]],new Set([a[0]]));return results;
}
// Apply a single tap or drag step. Rewind by touching an existing trail; no hidden hints.
function trailStep(p,paths,active,cell,begin=false){
 if(!Number.isInteger(cell)||cell<0||cell>=p.size*p.size||p.blocks.some(b=>b[0]===cell))return null;
 const owner=paths.findIndex(path=>path.includes(cell));
 if(owner>=0){if(!begin&&owner!==active)return null;const at=paths[owner].indexOf(cell);if(!begin&&at!==paths[owner].length-2)return null;const next=paths.map(a=>a.slice());next[owner]=next[owner].slice(0,at+1);return {paths:next,active:owner}}
 if(active<0||!adjacent(paths[active].at(-1),cell,p.size)||paths[active].at(-1)===p.ends[active][1]||p.ends[1-active].includes(cell))return null;
 const next=paths.map(a=>a.slice());next[active].push(cell);return {paths:next,active};
}
globalThis.MEOW_LOGIC={normalizeCaseKey,marksFromRows,rowsFromMarks,validMarks,cycleMark,clueFits,validCaseRows,completeCase,caseSolved,solveCase,adjacent,neighbors,cradleKey,normalizeCradleKey,validTrails,trailsSolved,solveTrails,trailStep};
})();
