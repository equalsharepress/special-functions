(() => {
'use strict';
const E=globalThis.MEOW_ENGINE, editions=globalThis.MEOW_EDITIONS;
const byDate=new Map(editions.map(x=>[x.date,x]));
const KEY='daily-meow:edition-v1';
const $=id=>document.getElementById(id);
let saved={real:{},preview:{}};
try{const x=JSON.parse(localStorage.getItem(KEY)||'null');if(x&&typeof x==='object'&&x.real&&x.preview)saved=x}catch{}
let storageOK=true;
function save(){try{localStorage.setItem(KEY,JSON.stringify(saved))}catch{storageOK=false}}
let date=E.localDate(), preview=false, game=null, selected=-1, message='', bad=false;
const edition=()=>byDate.get(date);
const bucket=()=>preview?saved.preview:saved.real;
const names={purr:'Purrmutations',dink:'Dink'};
const completed=s=>!!s?.finished;
// Preserve already published puzzles and discard only incompatible future preview progress.
function puzzleKey(g,e=edition()){
  if(!e)return null;
  return JSON.stringify(g==='purr'?[e.purr.words,e.purr.order]:e.dink);
}
function stateFor(g){
  const s=bucket()[date]?.[g];
  return s&&validState(g,s)?s:null;
}
function fresh(g){
  const base={moves:0,hints:0,undos:0,finished:false,puzzleKey:puzzleKey(g)};
  return g==='purr'?{...base,order:edition().purr.order.slice(),history:[]}:{...base,path:[edition().dink[0]]};
}
function validState(g,s){
  if(!edition()||!s||(s.puzzleKey?s.puzzleKey!==puzzleKey(g):date>'2026-12-22')||!Number.isInteger(s.moves)||s.moves<0||!Number.isInteger(s.hints)||s.hints<0||!Number.isInteger(s.undos)||s.undos<0)return false;
  if(g==='purr'){
    const n=edition().purr.order.length, validOrder=o=>Array.isArray(o)&&o.length===n&&new Set(o).size===n&&o.every(v=>Number.isInteger(v)&&v>=0&&v<n);
    return validOrder(s.order)&&Array.isArray(s.history)&&s.history.every(validOrder)&&s.moves>=s.history.length&&!!s.finished===E.isSolved(s.order);
  }
  return Array.isArray(s.path)&&s.path.length&&s.path[0]===edition().dink[0]&&s.path.every((w,i)=>E.dictionary.has(w)&&(!i||E.changeCount(w,s.path[i-1])===1))&&s.moves>=s.path.length-1&&!!s.finished===(s.path.at(-1)===edition().dink[1]);
}
function state(g=game){
  const b=bucket();b[date]??={};const s=b[date][g];
  if(!validState(g,s))b[date][g]=fresh(g);
  else if(!s.puzzleKey)s.puzzleKey=puzzleKey(g);
  return b[date][g];
}
function newButton(text,cls,callback){
  const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=text;b.addEventListener('click',callback);return b;
}
function el(tag,cls,text){
  const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;
}
function status(g){const s=stateFor(g);return completed(s)?'Solved ✓':s?.moves||s?.hints?'Continue →':'Play ↗'}
function editionNumber(){return editions.findIndex(e=>e.date===date)+1}
function label(){return preview?'Preview edition · '+E.displayDate(date):E.displayDate(date)}
function showHome(){
  game=null;selected=-1;message='';bad=false;
  $('app').classList.remove('game-open');$('home').hidden=false;$('game').hidden=true;$('homeBtn').tabIndex=-1;
  $('editionLabel').textContent=label();$('editionNo').textContent=edition()?('Edition '+String(editionNumber()).padStart(3,'0')):'';
  const finished=['purr','dink'].filter(g=>completed(stateFor(g))).length;
  $('completion').replaceChildren();
  if(edition()){
    for(const g of ['purr','dink'])$('completion').append(el('span','dot'+(completed(stateFor(g))?' done':'')));
    $('completion').append(el('span','',finished+' / 2 solved'));$('completion').setAttribute('aria-label',finished+' of 2 puzzles solved');
  }
  $('posters').hidden=!edition();$('noEdition').hidden=!!edition();
  if(!edition())$('noEdition').textContent='No edition for this date yet. Visit the Archive to play earlier puzzles or preview test editions.';
  $('purrStatus').textContent=status('purr');$('dinkStatus').textContent=status('dink');
  window.scrollTo(0,0);
}
function openGame(g){
  if(!edition())return;
  game=g;selected=g==='dink'?0:-1;message='';bad=false;
  $('home').hidden=true;$('game').hidden=false;$('app').classList.add('game-open');$('homeBtn').tabIndex=0;
  $('gameTitle').textContent=names[g];$('gameEdition').textContent=(preview?'PREVIEW · ':'')+'EDITION '+String(editionNumber()).padStart(3,'0');
  $('gameArt').className='art game-art '+(g==='purr'?'purr-art':'dink-art');
  $('gameIntro').textContent=g==='purr'?'Tap two letter columns to swap them. Solve both clues.':'Change one letter per shot to reach the target word.';
  $('purrPanel').hidden=g!=='purr';$('dinkPanel').hidden=g!=='dink';
  state();render();window.scrollTo(0,0);
}
function par(){
  return game==='purr'?E.cyclePar(edition().purr.order):E.distances(edition().dink[1]).get(edition().dink[0]);
}
function updateFeedback(){
  $('feedback').textContent=message||(!state().finished?(game==='purr'?'Choose two columns.':'Choose a letter tile, then a new letter.'):'');
  $('feedback').classList.toggle('bad',bad);
}
function feedback(text,error=false){message=text;bad=error;updateFeedback()}
function finishIfSolved(s){
  const done=game==='purr'?E.isSolved(s.order):s.path.at(-1)===edition().dink[1];
  if(done){s.finished=true;s.finishedAt=new Date().toISOString();s.perfect=s.moves===par()&&s.hints===0&&s.undos===0;message='';selected=-1}
}
function render(){
  const s=state();
  $('scoreLabel').textContent=(game==='purr'?'Swaps ':'Shots ')+s.moves;
  $('parLabel').textContent='Par '+par();
  $('feedback').hidden=s.finished;
  if(game==='purr')renderPurr(s);else renderDink(s);
  updateFeedback();renderResult(s);
}
function renderPurr(s){
  const p=edition().purr;
  $('clueOne').textContent=p.clues[0];$('clueTwo').textContent=p.clues[1];
  const container=$('columns');container.replaceChildren();container.style.setProperty('--n',s.order.length);
  s.order.forEach((index,i)=>{
    const b=newButton('','pair'+(selected===i?' selected':''),()=>selectColumn(i));
    b.append(el('span','letter or',p.words[0][index]),el('span','letter bl',p.words[1][index]));
    b.setAttribute('aria-label','Column '+(i+1)+': '+p.words[0][index]+' and '+p.words[1][index]);
    b.setAttribute('aria-pressed',String(selected===i));b.disabled=s.finished;container.append(b);
  });
}
function selectColumn(i){
  const s=state();if(s.finished)return;
  if(selected===i){selected=-1;message='';render();return}
  if(selected<0){selected=i;message='Choose another column to swap.';bad=false;render();return}
  s.order=E.swap(s.order,selected,i);s.moves++;
  selected=-1;message='';bad=false;finishIfSolved(s);save();render();
}
function renderDink(s){
  const [start,goal]=edition().dink;
  $('target').replaceChildren(...[...goal.toUpperCase()].map(l=>el('span','court-tile fixed',l)));
  $('current').replaceChildren();
  const word=s.path.at(-1);
  [...word].forEach((l,i)=>{
    const b=newButton(l.toUpperCase(),'court-tile'+(i===selected&&!s.finished?' selected':''),()=>{selected=i;message='';bad=false;render()});
    b.setAttribute('aria-label','Letter '+(i+1)+': '+l.toUpperCase());b.setAttribute('aria-pressed',String(i===selected));b.disabled=s.finished;$('current').append(b);
  });
  const keyboard=$('keyboard');keyboard.hidden=s.finished;keyboard.replaceChildren();
  for(const row of ['qwertyuiop','asdfghjkl','zxcvbnm']){
    const r=el('div','key-row');
    for(const l of row){const b=newButton(l.toUpperCase(),'key',()=>shoot(l));b.disabled=s.finished;b.setAttribute('aria-label','Change selected letter to '+l.toUpperCase());r.append(b)}
    keyboard.append(r);
  }
  const path=$('path');path.hidden=s.finished;path.replaceChildren();
  s.path.forEach((w,i)=>{if(i)path.append(el('span','path-arrow','→'));path.append(el('span','chip',w.toUpperCase()))});
}
function shoot(letter){
  if(game!=='dink'||!(/^[a-z]$/.test(letter)))return;
  const s=state();if(s.finished)return;
  const current=s.path.at(-1);if(selected<0)selected=0;
  if(letter===current[selected]){feedback('Choose a different letter.');return}
  const next=current.slice(0,selected)+letter+current.slice(selected+1);
  if(!E.dictionary.has(next)){feedback(next.toUpperCase()+' is not in the word list.',true);return}
  // The word graph is undirected: backtracking is legal, but each shot counts.
  s.path.push(next);s.moves++;message='';bad=false;finishIfSolved(s);save();render();
}
function renderResult(s){
  const box=$('result');box.hidden=!s.finished;box.replaceChildren();if(!s.finished)return;
  const top=el('div','result-top');const art=el('div','art cats-art');art.setAttribute('aria-hidden','true');
  const copy=el('div','');copy.append(el('h2','',s.perfect?(game==='purr'?'Purrfect!':'Perfect rally!'):'Nicely played!'));
  copy.append(el('p','',s.moves+' '+(game==='purr'?'swaps':'shots')+' · Par '+par()+(s.hints?' · '+s.hints+' hints':'')));
  top.append(art,copy);box.append(top);
  box.append(el('p','',s.perfect?'Marigold: “You deserve a treat.” Winston: “We deserve a treat.”':'Winston: “Excellent. Now we can get back to napping.”'));
  if(game==='dink'){
    box.append(el('p','optimal','Your rally: '+s.path.map(w=>w.toUpperCase()).join(' → ')));
    if(!s.perfect)box.append(el('p','optimal','One optimal rally: '+E.route(...edition().dink).map(w=>w.toUpperCase()).join(' → ')));
  }
  const buttons=el('div','result-actions');
  const games=['purr','dink'], i=games.indexOf(game), next=games.slice(i+1).concat(games.slice(0,i)).find(g=>!completed(stateFor(g)));
  if(next)buttons.append(newButton('Next puzzle →','action',()=>openGame(next)));
  buttons.append(newButton('Back to front page',next?'action secondary':'action',showHome));
  box.append(buttons);
  // If a small screen cannot fit even the compact result, bring it into view.
  requestAnimationFrame(()=>{if(!box.hidden&&box.getBoundingClientRect().bottom>window.innerHeight)box.scrollIntoView({block:'end',behavior:'auto'})});
}
function openDialog(title,children){
  $('dialogTitle').textContent=title;$('dialogContent').replaceChildren(...children);
  if(!$('dialog').open)$('dialog').showModal();
}
function closeDialog(){if($('dialog').open)$('dialog').close()}
function archive(){
  const today=E.localDate(),wrap=el('div','');
  const options=el('div','test-options');const label=el('label','');
  const check=document.createElement('input');check.type='checkbox';check.checked=preview;label.append(check,document.createTextNode('Test mode: preview future editions'));options.append(label,el('p','tiny','Test mode uses separate saved progress and never counts toward real statistics.'));
  function fill(){
    wrap.replaceChildren();
    const allowed=editions.filter(e=>check.checked||e.date<=today).slice().reverse();
    if(!allowed.length)wrap.append(el('p','dialog-copy','No editions have been released yet.'));
    for(const e of allowed){
      const b=newButton('','archive-row'+(date===e.date&&preview===check.checked?' current':''),()=>{preview=check.checked;date=e.date;closeDialog();showHome()});
      b.append(el('span','',E.displayDate(e.date)));
      const data=(check.checked?saved.preview:saved.real)[e.date]||{};
      b.append(el('span','tiny',['purr','dink'].filter(g=>completed(data[g])&&(data[g].puzzleKey?data[g].puzzleKey===puzzleKey(g,e):e.date<='2026-12-22')).length+'/2'));
      wrap.append(b);
    }
  }
  check.addEventListener('change',fill);fill();
  const todayButton=newButton('Return to today','action secondary',()=>{date=today;preview=false;closeDialog();showHome()});
  todayButton.style.marginTop='12px';openDialog('Puzzle archive',[wrap,options,todayButton]);
}
function stats(){
  const real=saved.real,today=E.localDate();const daily=d=>['purr','dink'].every(g=>completed(real[d]?.[g]));
  const finished=Object.entries(real).filter(([d])=>d<=today).flatMap(([d,v])=>['purr','dink'].map(g=>v[g]).filter(completed));
  let d=today,streak=0;if(!daily(d))d=E.dateShift(d,-1);
  while(daily(d)){streak++;d=E.dateShift(d,-1)}
  const grid=el('div','stats-grid');
  for(const [n,label] of [[finished.length,'Puzzles solved'],[finished.filter(s=>s.perfect).length,'Perfect games'],[Object.keys(real).filter(d=>d<=today&&daily(d)).length,'Full editions'],[streak,'Day streak']]){
    const stat=el('div','stat');stat.append(el('strong','',String(n)),el('span','',label));grid.append(stat);
  }
  openDialog('Your statistics',[grid,el('p','dialog-copy',storageOK?'Complete both daily puzzles to extend your edition streak. Progress is stored on this device.':'Local storage is unavailable; progress may be lost when you close this page.')]);
}
$('homeBtn').addEventListener('click',showHome);
$('archiveBtn').addEventListener('click',archive);
$('statsBtn').addEventListener('click',stats);
$('dialogClose').addEventListener('click',closeDialog);
$('dialog').addEventListener('click',e=>{if(e.target===$('dialog'))closeDialog()});
document.querySelectorAll('[data-game]').forEach(b=>b.addEventListener('click',()=>openGame(b.dataset.game)));
document.addEventListener('keydown',e=>{
  if(!game||$('dialog').open||game!=='dink'||state().finished||e.ctrlKey||e.metaKey||e.altKey)return;
  if(/^[a-z]$/i.test(e.key)){e.preventDefault();shoot(e.key.toLowerCase())}
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();selected=(selected+(e.key==='ArrowLeft'?3:1))%4;render()}
});
let lastToday=E.localDate();
document.addEventListener('visibilitychange',()=>{
  const now=E.localDate();if(!document.hidden&&now!==lastToday){if(!preview&&date===lastToday){date=now;closeDialog();showHome()}lastToday=now}
});
showHome();
})();
