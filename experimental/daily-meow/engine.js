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
  // Among equally short paths, prefer one whose least familiar intermediate
  // word is still familiar; break ties by total log popularity.
  const route=(start,target)=>{
    const d=distances(target);
    if(!d.has(start)) return null;
    const memo=new Map([[target,{path:[target],floor:Infinity,score:0}]]);
    function best(w){
      if(memo.has(w))return memo.get(w);
      let winner=null;
      for(const n of neighbors(w)){
        if(d.get(n)!==d.get(w)-1)continue;
        const suffix=best(n),p=n===target?Infinity:(popularity[n]||0);
        const option={path:[w,...suffix.path],floor:Math.min(p,suffix.floor),score:suffix.score+(n===target?0:Math.log1p(p))};
        if(!winner||option.floor>winner.floor||option.floor===winner.floor&&(option.score>winner.score||option.score===winner.score&&option.path.join().localeCompare(winner.path.join())<0))winner=option;
      }
      memo.set(w,winner);
      return winner;
    }
    return best(start).path;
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
  // Replay the rally into a route stack. Immediate reversals pop the stack,
  // but the complete rally remains unchanged so every shot is counted.
  function rallyRoute(path){
    const trail=[];
    for(const word of path){
      if(trail.length>1&&word===trail.at(-2))trail.pop();
      else trail.push(word);
    }
    return trail;
  }
  globalThis.MEOW_ENGINE={rallyRoute,dictionary,neighbors,distances,route,swap,cyclePar,isSolved,changeCount,localDate,dateShift,displayDate};
})();
