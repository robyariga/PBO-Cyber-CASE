import {test} from 'node:test';
import assert from 'node:assert/strict';
import {attempt,relationship,place} from '../../web/desk.js';
import {rank} from '../../web/shift.js';
import {readFileSync} from 'node:fs';

test('Permintaan menargetkan percobaan dan revisi yang dilihat',()=>{
 assert.deepEqual(attempt({id:412,desk:{revision:7}}),{runId:412,revision:7});
});
test('Keterangan hubungan tidak menafsirkan HTML',()=>{
 assert.equal(relationship({a:{label:'<A>'},b:{label:'B'}},{from:'a',kind:'mendukung',to:'b'}),'&lt;A&gt; → mendukung → B');
});
test('Papan awal memisahkan perangkat, waktu, saksi, dugaan dan bukti',()=>{
 for(const row of JSON.parse(readFileSync(new URL('../../src/java/database/seed.json',import.meta.url),'utf8'))){
  const pts=Array.from({length:5+row.evidences.length+row.hypotheses.length},(_,i)=>place(i));
  assert.equal(new Set(pts.map(p=>JSON.stringify(p))).size,pts.length);
  assert.ok(pts.every(p=>p.x>=0&&p.y>=0&&p.x<=804&&p.y<=456));
  assert.ok(row.actions.includes(row.safeAction)&&row.consequence!==row.resolution);
 }
});
test('Pangkat berkembang melewati level lama',()=>assert.notEqual(rank(4),rank(6)));