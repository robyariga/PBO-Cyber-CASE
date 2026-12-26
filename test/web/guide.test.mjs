import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {explain,glossary,nextStep,tutorialPage} from '../../web/guide.js';

const cases=JSON.parse(readFileSync(new URL('../../src/java/database/seed.json',import.meta.url),'utf8'));

test('One destination at a time, including when a case is investigated out of order',()=>{
  assert.equal(nextStep(null).target,'board');
  for(const scenario of cases){
    const a=structuredClone(scenario);
    a.evidences[1].analyzed=true;
    assert.equal(nextStep(a).target,a.npc);
    a.interviewed=true;
    for(const i of [0,2]){
      assert.equal(nextStep(a).target,a.evidences[i].station);
      a.evidences[i].analyzed=true;
    }
    assert.equal(nextStep(a).target,'journal');
    assert.equal(nextStep(a,true).target,'report');
  }
});

test('All simulated times are WIB, including each raw event and matching testimony',()=>{
  const times=['02:14','10:44','09:31'];
  for(const [i,c] of cases.entries()){
    const time=times[i];
    assert.ok(c.description.includes(time.replace(':','.')+' WIB'));
    assert.ok(c.npcDialog.includes('WIB'));
    assert.ok(c.evidences.some(e=>e.raw.includes(time+':')));
    assert.doesNotMatch(JSON.stringify(c),/UTC|\dZ\b|\b\d{2}:\d{2}:\d{2}(?! WIB)/);
  }
  assert.match(cases[0].evidences[2].raw,/08.00–16.00 WIB/);
});

test('Glossary annotates plain text once per term and escapes untrusted input',()=>{
  for(const term of Object.keys(glossary)){
    const html=explain(`${term.toUpperCase()} dan ${term}`);
    assert.equal(html.split('data-term=').length,2);
    assert.ok(html.includes(`data-term="${term}"`));
  }
  assert.equal(explain('<img src="x">'),'&lt;img src=&quot;x&quot;&gt;');
  assert.equal(explain('hashing'),'hashing');
});

test('The short tutorial can be skipped and replayed during an investigation',()=>{
  assert.match(tutorialPage(1).html,/Lewati tutorial/);
  assert.match(tutorialPage(2).html,/data-tour="retry"/);
  assert.match(tutorialPage(3,false).html,/Buka Papan misi/);
  assert.match(tutorialPage(3,true).html,/Kembali ke kasus/);
});
