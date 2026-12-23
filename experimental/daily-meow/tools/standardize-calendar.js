/* Targeted pre-launch edition revision; only replace 4-suspect cases and
 * 7×7 boards, preserving all other puzzle structures and word puzzles.
 * Run with --write before the first release, not against published editions.
 */
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {makeCase,makeBoard,canonical,boardKeys}=require('./curate-calendar');
const data=globalThis.MEOW_LOGIC_EDITIONS, tables=fs.readFileSync(__dirname+'/../editorial/logic-calendar.psv','utf8').trim().split('\n').map(x=>x.split('|'));
const E=globalThis.MEOW_ENGINE,L=globalThis.MEOW_LOGIC;
boardKeys.clear();
for(const {cradle} of Object.values(data))if(cradle.size===6)boardKeys.add(canonical(cradle));
let cases=0,boards=0,renamed=0;
for(const [date,{suspects,cradle}] of Object.entries(data)){
 const i=tables.findIndex((_,i)=>E.dateShift('2027-01-04',i)===date),row=tables[i];
 if(suspects.names.length===4){
  const [title,story,human,items,rooms]=row||['The Dink Incident','There has been a disturbance in the racket department. The cats claim it was a fair serve.','Barb','Paddle,Ball,Towel','Hall,Porch,Den'];
  data[date].suspects=makeCase(title,story,human,items.split(','),rooms.split(','),cases*3);
  cases++;
 }else if(suspects.times[2]==='Evening'){
  suspects.times[2]='Dinner';for(const clue of suspects.clues)clue.text=clue.text.replace(/in the evening/g,'at dinner');
  renamed++;
 }
 if(cradle.size!==6){
  // Preserve the captions and their associated decoration, including the
  // special terrapin board originally scheduled for January 2.
  const required=row?.[7]||'turtle';
  data[date].cradle=makeBoard(6,cradle.title,cradle.caption,required,boards);
  boards++;
 }
 const p=data[date];assert.deepEqual(p.suspects.times,['Breakfast','Lunch','Dinner']);
 assert.equal(p.suspects.names.length,3);assert.equal(L.solveCase(p.suspects).length,1);
 assert.equal(p.cradle.size,6);assert.equal(L.solveTrails(p.cradle).length,1);
}
console.log('Rebuilt',cases,'cases and',boards,'boards; renamed time in',renamed,'cases.');
if(process.argv.includes('--write'))fs.writeFileSync(__dirname+'/../logic-puzzles.js','/* Curated, solver-verified daily mysteries and floor plans. */\nglobalThis.MEOW_LOGIC_EDITIONS = {\n'+Object.entries(data).map(([date,e])=>'  '+JSON.stringify(date)+':'+JSON.stringify(e)).join(',\n')+'\n};\n');
