import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clipFor} from '../../web/voices.js';
import {greetings} from '../../web/greetings.js';
import {story,phase,route} from '../../web/path.js';
import {nextStep} from '../../web/guide.js';
const read=n=>readFileSync(new URL('../../src/java/database/'+n+'.json',import.meta.url),'utf8');
const book=JSON.parse(read('dialogue'));
const cases=JSON.parse(read('seed'));
test('Setiap ucapan cocok dengan satu klip lokal milik pembicara yang tepat',()=>{
 const unique=new Set();
 for(const [id,hello] of Object.entries(greetings)){
  for(const text of [...hello,...Object.values(book).flatMap(ch=>Object.values(ch[id]).map(p=>p.reply))]){
   const f=clipFor(id,text);
   assert.ok(f.startsWith(id+'-'));
   assert.ok(!unique.has(f));unique.add(f);
   const bytes=readFileSync(new URL('../../web/audio/id/'+f,import.meta.url));
   assert.equal(bytes.toString('ascii',0,4),'OggS');
   assert.ok(bytes.length>3000);
  }
  assert.equal(clipFor(id,'belum direkam'),undefined);
 }
});
test('Petunjuk mengantar ke saksi, bukti yang belum dibaca, perbandingan, lalu laporan',()=>{
 for(const c of cases){
  const a=structuredClone(c);a.analyzedCount=0;
  assert.match(phase(a,nextStep(a)),/1\/4/);
  assert.ok(route(a,nextStep(a)).toLowerCase().includes(c.npc));
  a.interviewed=true;
  for(const e of a.evidences){
   assert.match(phase(a,nextStep(a)),/2\/4/);
   assert.equal(nextStep(a).target,e.station);
   e.analyzed=true;a.analyzedCount++;
  }
  assert.ok(story(a).choices[story(a).correct]);
  assert.match(phase(a,nextStep(a)),/3\/4/);
  assert.match(phase(a,nextStep(a,true)),/4\/4/);
 }
});