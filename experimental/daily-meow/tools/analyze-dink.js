require('../lexicon.js');
require('../engine.js');
const E=MEOW_ENGINE,W=[...E.dictionary], pop=MEOW_LEXICON.popularity, idx=new Map(W.map((w,i)=>[w,i]));
const adj=W.map(w=>E.neighbors(w).map(n=>idx.get(n))), n=W.length;
const cuts=[0,5,10,20,50,100], hist=Object.fromEntries(cuts.map(c=>[c,new Array(30).fill(0)])), sizes=Object.fromEntries(cuts.map(c=>[c,W.filter(w=>c===0||(pop[w]||0)>=c).length]));
for(let i=0;i<n;i++){
 const d=new Int16Array(n).fill(-1),q=new Int32Array(n);let tail=1;q[0]=i;d[i]=0;
 for(let k=0;k<tail;k++){const v=q[k];for(const a of adj[v])if(d[a]<0){d[a]=d[v]+1;q[tail++]=a}}
 for(let j=i+1;j<n;j++)if(d[j]>0){
  const p=Math.min(pop[W[i]]||0,pop[W[j]]||0);for(const c of cuts)if(c<=p)hist[c][d[j]]++;
 }
}
for(const c of cuts){const h=hist[c];console.log(JSON.stringify({cut:c,endpoints:sizes[c],reachable:h.reduce((a,b)=>a+b,0),par4:h[4],par5:h[5],par6plus:h.slice(6).reduce((a,b)=>a+b,0),par4plus:h.slice(4).reduce((a,b)=>a+b,0),par5plus:h.slice(5).reduce((a,b)=>a+b,0)}))}
