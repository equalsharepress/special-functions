(() => {
'use strict';
const E=globalThis.MEOW_ENGINE, L=globalThis.MEOW_LOGIC;
const editions=globalThis.MEOW_EDITIONS.map(e=>({...e,...globalThis.MEOW_LOGIC_EDITIONS[e.date]}));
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
const names={purr:'Purrmutations',dink:'Dink',suspects:'The Usual Suspects',cradle:"Cat's Cradle"};
const gameKeys=Object.keys(names), gamesFor=(e=edition())=>e?gameKeys.filter(g=>e[g]):[];
const artClasses={purr:'purr-art',dink:'dink-art',suspects:'suspects-art',cradle:'cradle-art'};
const intro={purr:'Tap two letter columns to swap them. Solve both clues.',dink:'Change one letter per shot to reach the target word.',suspects:'Match each suspect to an object, a room and a time.',cradle:'Find two trails that cover the entire floor.'};
let activeTrail=-1,drag=null;
// Temporary visual comparisons are confined to the separate preview mode.
const previewShading={obstacles:false,endpoints:false,trails:true};
const completed=s=>!!s?.finished;
// Preserve already published puzzles and discard only incompatible future preview progress.
function puzzleKey(g,e=edition()){
  if(!e?.[g])return null;
  return g==='cradle'?L.cradleKey(e.cradle):JSON.stringify(g==='purr'?[e.purr.words,e.purr.order]:e[g]);
}
function keyMatches(g,s,e=edition()){
  if(!e?.[g]||!s)return false;
  if(!s.puzzleKey)return e.date<='2026-12-22'&&['purr','dink'].includes(g);
  return (g==='cradle'?L.normalizeCradleKey(s.puzzleKey):s.puzzleKey)===puzzleKey(g,e);
}
function stateFor(g){
  const s=bucket()[date]?.[g];
  return s&&validState(g,s)?s:null;
}
function fresh(g){
  const base={moves:0,hints:0,undos:0,finished:false,puzzleKey:puzzleKey(g)};
  if(g==='suspects'){
    const n=edition().suspects.names.length,rows=edition().suspects.names.map(()=>[-1,-1,-1]);
    return {...base,rows,marks:L.marksFromRows(rows,n),checks:0};
  }
  if(g==='cradle')return {...base,paths:edition().cradle.ends.map(pair=>[pair[0]])};
  return g==='purr'?{...base,order:edition().purr.order.slice(),history:[]}:{...base,path:[edition().dink[0]]};
}
function validState(g,s){
  if(!edition()?.[g]||!s||!keyMatches(g,s)||!Number.isInteger(s.moves)||s.moves<0||!Number.isInteger(s.hints)||s.hints<0||!Number.isInteger(s.undos)||s.undos<0)return false;
  if(g==='suspects')return s.puzzleKey===puzzleKey(g)&&L.validCaseRows(edition().suspects,s.rows)&&Number.isInteger(s.checks)&&s.checks>=0&&(!s.marks||L.validMarks(edition().suspects,s.marks,s.rows))&&(!s.finished||L.caseSolved(edition().suspects,s.rows));
  if(g==='cradle')return L.validTrails(edition().cradle,s.paths)&&!!s.finished===L.trailsSolved(edition().cradle,s.paths);
  if(g==='purr'){
    const n=edition().purr.order.length, validOrder=o=>Array.isArray(o)&&o.length===n&&new Set(o).size===n&&o.every(v=>Number.isInteger(v)&&v>=0&&v<n);
    return validOrder(s.order)&&Array.isArray(s.history)&&s.history.every(validOrder)&&s.moves>=s.history.length&&!!s.finished===E.isSolved(s.order);
  }
  return Array.isArray(s.path)&&s.path.length&&s.path[0]===edition().dink[0]&&s.path.every((w,i)=>E.dictionary.has(w)&&(!i||E.changeCount(w,s.path[i-1])===1))&&s.moves>=s.path.length-1&&!!s.finished===(s.path.at(-1)===edition().dink[1]);
}
function state(g=game){
  const b=bucket();b[date]??={};const s=b[date][g];
  if(!validState(g,s))b[date][g]=fresh(g);
  else if(s.puzzleKey!==puzzleKey(g))s.puzzleKey=puzzleKey(g);
  // Carry old dropdown selections into confirmed marks without losing progress.
  if(g==='suspects'&&!b[date][g].marks)b[date][g].marks=L.marksFromRows(b[date][g].rows,edition().suspects.names.length);
  return b[date][g];
}
function newButton(text,cls,callback){
  const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=text;b.addEventListener('click',callback);return b;
}
function el(tag,cls,text){
  const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;
}
function status(g){const s=stateFor(g);return completed(s)?'Solved ✓':s?.moves||s?.hints||s?.rows?.some(r=>r.some(v=>v>=0))||s?.paths?.some(p=>p.length>1)?'Continue →':'Play ↗'}
function editionNumber(){return editions.findIndex(e=>e.date===date)+1}
function label(){return preview?'Preview edition · '+E.displayDate(date):E.displayDate(date)}
function showHome(){
  game=null;selected=-1;message='';bad=false;
  $('app').classList.remove('game-open');$('home').hidden=false;$('game').hidden=true;$('homeBtn').tabIndex=-1;
  $('editionLabel').textContent=label();$('editionNo').textContent=edition()?('Edition '+String(editionNumber()).padStart(3,'0')):'';
  const games=gamesFor(),finished=games.filter(g=>completed(stateFor(g))).length;
  $('completion').replaceChildren();
  if(edition()){
    for(const g of games)$('completion').append(el('span','dot'+(completed(stateFor(g))?' done':'')));
    $('completion').append(el('span','',finished+' / '+games.length+' solved'));$('completion').setAttribute('aria-label',finished+' of '+games.length+' puzzles solved');
  }
  $('posters').hidden=!edition();$('noEdition').hidden=!!edition();
  if(!edition())$('noEdition').textContent='No edition for this date yet. Visit the Archive to play earlier puzzles or preview test editions.';
  for(const g of gameKeys){document.querySelector('[data-game='+g+']').hidden=!games.includes(g);$(g+'Status').textContent=status(g)}
  window.scrollTo(0,0);
}
function openGame(g){
  if(!gamesFor().includes(g))return;
  activeTrail=-1;drag=null;game=g;selected=g==='dink'?0:-1;message='';bad=false;
  $('home').hidden=true;$('game').hidden=false;$('app').classList.add('game-open');$('homeBtn').tabIndex=0;
  $('gameTitle').textContent=names[g];$('gameEdition').textContent=(preview?'PREVIEW · ':'')+'EDITION '+String(editionNumber()).padStart(3,'0');
  $('gameArt').className='art game-art '+artClasses[g];
  $('gameIntro').textContent=intro[g];
  for(const key of gameKeys)$(key+'Panel').hidden=key!==g;
  if(g==='cradle')buildCradle();
  if(g==='suspects')buildCase();
  state();render();window.scrollTo(0,0);
}
function par(){
  return game==='purr'?E.cyclePar(edition().purr.order):E.distances(edition().dink[1]).get(edition().dink[0]);
}
function updateFeedback(){
  $('feedback').textContent=message||(!state().finished?({purr:'Choose two columns.',dink:'Choose a letter tile, then a new letter.',suspects:'',cradle:''}[game]):'');
  $('feedback').classList.toggle('bad',bad);
  $('feedback').hidden=state().finished||(!['purr','dink'].includes(game)&&!message);
}
function feedback(text,error=false){message=text;bad=error;updateFeedback()}
function finishIfSolved(s){
  const done=game==='purr'?E.isSolved(s.order):s.path.at(-1)===edition().dink[1];
  if(done){s.finished=true;s.finishedAt=new Date().toISOString();s.perfect=s.moves===par()&&s.hints===0&&s.undos===0;message='';selected=-1}
}
function render(){
  const s=state();
  if(game==='purr'||game==='dink'){
    $('scoreLabel').textContent=(game==='purr'?'Swaps ':'Shots ')+s.moves;
    $('parLabel').textContent='Par '+par();
  }
  if(game==='purr')renderPurr(s);else if(game==='dink')renderDink(s);
  else if(game==='suspects')renderCase(s);else renderCradle(s);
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
  $('reverseBar').hidden=s.finished;$('reverseShot').disabled=s.finished||E.rallyRoute(s.path).length<2;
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
$('reverseShot').addEventListener('click',()=>{
  if(game!=='dink')return;
  const s=state(),route=E.rallyRoute(s.path);if(s.finished||route.length<2)return;
  const previous=route.at(-2),current=s.path.at(-1);
  selected=[...current].findIndex((c,i)=>c!==previous[i]);
  s.path.push(previous);s.moves++;message='Reversed one shot.';bad=false;finishIfSolved(s);save();render();
});
// The scratchpad records deductions, never evaluates individual marks.
function buildCase(){
  const p=edition().suspects;
  $('caseTitle').textContent=p.title;$('caseStory').textContent=p.story+' Each suspect moved a different object, in a different room, at a different time.';
  $('caseClues').replaceChildren(...p.clues.map(c=>el('li','',c.text)));
  const form=$('caseForm');form.replaceChildren();
  const table=el('table','scratch-table'),thead=el('thead'),head=el('tr'),tbody=el('tbody');
  const empty=el('th','suspect-column','');empty.setAttribute('scope','col');head.append(empty);
  const categories=[['Object',p.items],['Room',p.rooms],['Time',p.times]];
  for(const [label] of categories){const th=el('th','',label);th.setAttribute('scope','col');head.append(th)}
  thead.append(head);table.append(thead,tbody);
  p.names.forEach((name,i)=>{
    const row=el('tr'),heading=el('th','scratch-suspect');heading.setAttribute('scope','row');heading.setAttribute('aria-label',name);heading.dataset.suspect=name.toLowerCase();
    const full=el('span','suspect-full',name),initial=el('abbr','suspect-initial',name[0]);initial.title=name;
    heading.append(full,initial);row.append(heading);
    categories.forEach(([label,values],d)=>{
      const cell=el('td','scratch-cell');
      values.forEach((value,j)=>{
        const b=newButton(value,'scratch-choice',()=>markChoice(i,d,j));
        b.dataset.row=i;b.dataset.col=d;b.dataset.choice=j;
        cell.append(b);
      });row.append(cell);
    });tbody.append(row);
  });
  form.append(table);
}
function markChoice(i,d,j){
  const s=state();if(s.finished)return;
  s.marks=L.cycleMark(s.marks,i,d,j);s.rows=L.rowsFromMarks(s.marks);s.moves++;
  message='';bad=false;save();render();
}
function renderCase(s){
  const p=edition().suspects,filled=s.rows.flat().filter(v=>v>=0).length;
  $('scoreLabel').textContent=p.names.length+' suspects · '+p.clues.length+' clues';
  $('parLabel').textContent=filled+' / '+p.names.length*3+' confirmed';
  const cats=['Object','Room','Time'],values=[p.items,p.rooms,p.times];
  for(const b of $('caseForm').querySelectorAll('.scratch-choice')){
    const i=Number(b.dataset.row),d=Number(b.dataset.col),j=Number(b.dataset.choice),v=s.marks[i][d][j];
    b.classList.toggle('choice-crossed',v===1);
    b.classList.toggle('choice-confirmed',v===2);
    b.setAttribute('aria-label',p.names[i]+', '+cats[d]+': '+values[d][j]+' — '+['possible, tap to rule out','ruled out, tap to confirm','confirmed, tap to clear'][v]);
    b.disabled=s.finished;
  }
  $('caseCheck').hidden=s.finished;$('caseCheck').disabled=filled<p.names.length*3;
  $('caseForm').classList.toggle('case-closed',s.finished);
}
$('caseCheck').addEventListener('click',()=>{
  if(game!=='suspects')return;const s=state(),p=edition().suspects;if(s.finished)return;
  if(!L.completeCase(p,s.rows)){feedback('Each object, room and time must be used exactly once.',true);return}
  s.checks++;
  if(L.caseSolved(p,s.rows)){s.finished=true;s.finishedAt=new Date().toISOString();s.perfect=false;message='';bad=false}
  else {message='Not quite. One or more clues do not fit your deductions.';bad=true}
  save();render();
});
// The board keeps real buttons for keyboard and tap accessibility; directional
// pawprints mark the trails, and pointer capture lets a finger draw continuously.
const obstacleLabels={plant:'Houseplant',yarn:'Ball of yarn',stool:'Stool',mouse:'Toy mouse',book:'Book',basket:'Basket',turtle:'Toy terrapin'};
const catNames=['Marigold','Winston'];
function piece(name){
  const img=el('img','board-piece piece-'+name);img.src='assets/pieces-'+name+'.webp';img.alt='';img.draggable=false;return img
}
function buildCradle(){
  const p=edition().cradle,board=$('cradleBoard');
  $('cradleTitle').textContent=p.title;$('cradleCaption').textContent=p.caption;
  board.replaceChildren();board.style.setProperty('--size',p.size);
  $('cradleStyleTest').hidden=!preview;applyCradleShading();
  for(let i=0;i<p.size*p.size;i++){
    const block=p.blocks.find(b=>b[0]===i),b=newButton('','floor-tile',e=>{if(!e.detail)moveTrail(i,true)});
    b.dataset.cell=i;
    const contents=el('span','tile-contents');b.append(contents);
    if(block){b.classList.add('obstacle-tile');b.disabled=true;contents.append(piece(block[1]));}
    else{
      const start=p.ends.findIndex(pair=>pair[0]===i),bed=p.ends.findIndex(pair=>pair[1]===i);
      if(start>=0)contents.append(piece(start?'winston':'marigold'));
      if(bed>=0)contents.append(piece(bed?'black-bed':'orange-bed'));
      if(start>=0||bed>=0)b.classList.add('endpoint-tile',(start>=0?start:bed)?'endpoint-black':'endpoint-orange');
    }
    board.append(b);
  }
}
function renderCradle(s){
  const p=edition().cradle,board=$('cradleBoard'),used=s.paths[0].length+s.paths[1].length,open=p.size*p.size-p.blocks.length;
  $('scoreLabel').textContent=used+' / '+open+' tiles';
  $('parLabel').textContent=s.paths.filter((q,k)=>q.at(-1)===p.ends[k][1]).length+' / 2 cats home';
  for(const b of board.children){
    const i=Number(b.dataset.cell),block=p.blocks.find(b=>b[0]===i),contents=b.lastElementChild;
    if(block){b.setAttribute('aria-label',obstacleLabels[block[1]]+', row '+(Math.floor(i/p.size)+1)+', column '+(i%p.size+1));continue}
    for(const t of [...b.querySelectorAll('.trail-paw')])t.remove();
    b.classList.remove('trail-orange','trail-black','trail-active','trail-tip');
    const k=s.paths.findIndex(q=>q.includes(i)),start=p.ends.findIndex(pair=>pair[0]===i),bed=p.ends.findIndex(pair=>pair[1]===i);
    let label=start>=0?catNames[start]+' start':bed>=0?catNames[bed]+' bed':'Open floor';
    if(k>=0){
      const q=s.paths[k],j=q.indexOf(i);
      b.classList.add(k?'trail-black':'trail-orange');
      if(activeTrail===k&&!s.finished)b.classList.add('trail-active');
      if(q.at(-1)===i&&!s.finished)b.classList.add('trail-tip');
      if(start<0&&bed<0){
        // Stagger two prints on the incoming/outgoing halves of each tile.
        // Their toes follow the direction of walking, including at corners.
        const vectors={north:[0,-1,0],east:[1,0,90],south:[0,1,180],west:[-1,0,270]};
        function paw(v,incoming){
          const dir=v===i-p.size?'north':v===i+p.size?'south':v===i-1?'west':'east';
          const [x,y,angle]=vectors[dir],mark=el('span','trail-paw');
          mark.style.setProperty('--paw-x',(50+x*22-y*8)+'%');mark.style.setProperty('--paw-y',(50+y*22+x*8)+'%');
          mark.style.setProperty('--paw-angle',(angle+(incoming?180:0))+'deg');
          b.insertBefore(mark,contents);
        }
        if(q[j-1]!==undefined)paw(q[j-1],true);
        if(q[j+1]!==undefined)paw(q[j+1],false);
      }
      label+=(start<0&&bed<0?', '+catNames[k]+' trail':'');
    }
    b.setAttribute('aria-label',label+', row '+(Math.floor(i/p.size)+1)+', column '+(i%p.size+1));
    b.disabled=s.finished;
  }
  board.classList.toggle('cradle-solved',s.finished);$('cradleInstructions').hidden=s.finished;
}
function applyCradleShading(){
  const b=$('cradleBoard');
  const options=preview?previewShading:{obstacles:false,endpoints:false,trails:true};
  for(const [key,id] of [['obstacles','shadeObstacles'],['endpoints','shadeEndpoints'],['trails','shadeTrails']]){
    b.classList.toggle('shade-'+key,options[key]);$(id).checked=options[key];
  }
}
for(const [key,id] of [['obstacles','shadeObstacles'],['endpoints','shadeEndpoints'],['trails','shadeTrails']])$(id).addEventListener('change',()=>{
  if(!preview||game!=='cradle')return;previewShading[key]=$(id).checked;applyCradleShading();
});
function moveTrail(cell,begin){
  if(game!=='cradle')return false;
  const s=state(),p=edition().cradle;if(s.finished)return false;
  const step=L.trailStep(p,s.paths,activeTrail,cell,begin);if(!step)return false;
  const changed=JSON.stringify(s.paths)!==JSON.stringify(step.paths);
  activeTrail=step.active;s.paths=step.paths;if(changed)s.moves++;
  message='';bad=false;
  if(L.trailsSolved(p,s.paths)){s.finished=true;s.finishedAt=new Date().toISOString();s.perfect=false;activeTrail=-1;drag=null}
  else if(s.paths.every((q,k)=>q.at(-1)===p.ends[k][1]))message='Both cats are home, but some tiles are still empty. Shorten a trail and try another route.';
  save();render();return true;
}
const board=$('cradleBoard');
board.addEventListener('pointerdown',e=>{
  const b=e.target.closest('[data-cell]');if(!b||b.disabled||e.button!==0||drag)return;
  e.preventDefault();const cell=Number(b.dataset.cell);if(!moveTrail(cell,true)||state().finished)return;
  drag={id:e.pointerId,last:cell};board.setPointerCapture(e.pointerId);
});
board.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-cell]');
  if(!b||!board.contains(b)||b.disabled)return;
  const cell=Number(b.dataset.cell);if(cell===drag.last)return;
  const s=state(),n=edition().cradle.size,from=s.paths[activeTrail]?.at(-1);
  // Interpolate rapid straight drags over more than one square.
  if(from!==undefined&&(Math.floor(from/n)===Math.floor(cell/n)||from%n===cell%n)){
    const stride=Math.floor(from/n)===Math.floor(cell/n)?Math.sign(cell-from):Math.sign(cell-from)*n;
    if(stride)for(let v=from+stride;;v+=stride){if(!moveTrail(v,false)||!drag||v===cell)break}
  }else moveTrail(cell,false);
  if(drag)drag.last=cell;
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])board.addEventListener(type,e=>{if(drag?.id===e.pointerId)drag=null});
function renderResult(s){
  const box=$('result');box.hidden=!s.finished;box.replaceChildren();if(!s.finished)return;
  const top=el('div','result-top');const art=el('div','art cats-art');art.setAttribute('aria-hidden','true');
  const copy=el('div','');const titles={suspects:'Case closed!',cradle:'Home sweet home!'};
  copy.append(el('h2','',titles[game]||(s.perfect?(game==='purr'?'Purrfect!':'Perfect rally!'):'Nicely played!')));
  copy.append(el('p','',game==='suspects'?'Every clue accounted for.':game==='cradle'?'Every tile covered. Both cats tucked in.':s.moves+' '+(game==='purr'?'swaps':'shots')+' · Par '+par()+(s.hints?' · '+s.hints+' hints':'')));
  top.append(art,copy);box.append(top);
  box.append(el('p','',game==='suspects'?'Marigold: “We have a lead.” Winston: “I have an alibi.”':game==='cradle'?'Winston: “Finally, a puzzle with a sensible ending.”':s.perfect?'Marigold: “You deserve a treat.” Winston: “We deserve a treat.”':'Winston: “Excellent. Now we can get back to napping.”'));
  if(game==='dink'){
    box.append(el('p','optimal','Your rally: '+s.path.map(w=>w.toUpperCase()).join(' → ')));
    if(!s.perfect)box.append(el('p','optimal','One optimal rally: '+E.route(...edition().dink).map(w=>w.toUpperCase()).join(' → ')));
  }
  const buttons=el('div','result-actions');
  const games=gamesFor(), i=games.indexOf(game), next=games.slice(i+1).concat(games.slice(0,i)).find(g=>!completed(stateFor(g)));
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
      b.append(el('span','tiny',gamesFor(e).filter(g=>completed(data[g])&&keyMatches(g,data[g],e)).length+'/'+gamesFor(e).length));
      wrap.append(b);
    }
  }
  check.addEventListener('change',fill);fill();
  const todayButton=newButton('Return to today','action secondary',()=>{date=today;preview=false;closeDialog();showHome()});
  todayButton.style.marginTop='12px';openDialog('Puzzle archive',[wrap,options,todayButton]);
}
function stats(){
  const real=saved.real,today=E.localDate();
  const daily=d=>{const games=gamesFor(byDate.get(d));return !!games.length&&games.every(g=>completed(real[d]?.[g])&&keyMatches(g,real[d][g],byDate.get(d)))};
  const finished=Object.entries(real).filter(([d])=>d<=today).flatMap(([d,v])=>gamesFor(byDate.get(d)).filter(g=>completed(v[g])&&keyMatches(g,v[g],byDate.get(d))).map(g=>v[g]));
  let d=today,streak=0;if(!daily(d))d=E.dateShift(d,-1);
  while(daily(d)){streak++;d=E.dateShift(d,-1)}
  const grid=el('div','stats-grid');
  for(const [n,label] of [[finished.length,'Puzzles solved'],[finished.filter(s=>s.perfect).length,'Perfect word games'],[Object.keys(real).filter(d=>d<=today&&daily(d)).length,'Full editions'],[streak,'Day streak']]){
    const stat=el('div','stat');stat.append(el('strong','',String(n)),el('span','',label));grid.append(stat);
  }
  openDialog('Your statistics',[grid,el('p','dialog-copy',storageOK?'Complete all puzzles in an edition to extend your edition streak. Progress is stored on this device.':'Local storage is unavailable; progress may be lost when you close this page.')]);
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
