/* Shared, UI-independent puzzle logic. */
(() => {
  'use strict';
  const {words, popularity} = globalThis.MEOW_LEXICON;
  const dictionary = new Set(words);
  const A = 'abcdefghijklmnopqrstuvwxyz';
  const graph = new Map();
  const cache = new Map();
  const neighbors = word => {
    if (!graph.has(word)) {
      const list = [];
      for (let i=0;i<word.length;i++) for (const c of A) {
        if (c===word[i]) continue;
        const w=word.slice(0,i)+c+word.slice(i+1);
        if (dictionary.has(w)) list.push(w);
      }
      graph.set(word,list);
    }
    return graph.get(word);
  };
  const distances = target => {
    if (cache.has(target)) return cache.get(target);
    const dist=new Map([[target,0]]), queue=[target];
    for(let i=0;i<queue.length;i++) {
      const w=queue[i];
      for(const n of neighbors(w)) if(!dist.has(n)) {
        dist.set(n,dist.get(w)+1); queue.push(n);
      }
    }
    cache.set(target,dist); return dist;
  };
  const route=(start,target)=>{
    const d=distances(target);
    if(!d.has(start)) return null;
    const path=[start];
    while(path.at(-1)!==target){
      const w=path.at(-1);
      const options=neighbors(w).filter(n=>d.get(n)===d.get(w)-1)
        .sort((a,b)=>(popularity[b]||0)-(popularity[a]||0)||a.localeCompare(b));
      path.push(options[0]);
    }
    return path;
  };
  function swap(order, i, j){const a=order.slice();[a[i],a[j]]=[a[j],a[i]];return a}
  function cyclePar(order) {
    const seen=new Set();let cycles=0;
    for(let i=0;i<order.length;i++) if(!seen.has(i)){
      cycles++;let j=i;while(!seen.has(j)){seen.add(j);j=order[j]}
    }
    return order.length-cycles;
  }
  function isSolved(order){return order.every((n,i)=>n===i)}
  const changeCount=(a,b)=>a.length===b.length?[...a].filter((c,i)=>c!==b[i]).length:Infinity;
  const localDate=(date=new Date())=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  const dateShift=(date,n)=>{const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
  const displayDate=(date)=>new Date(date+'T12:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});
  globalThis.MEOW_ENGINE={dictionary,neighbors,distances,route,swap,cyclePar,isSolved,changeCount,localDate,dateShift,displayDate};
})();
