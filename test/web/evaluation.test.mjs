import test from 'node:test';
import assert from 'node:assert/strict';
import {conclusionGuide,evaluationHtml} from '../../web/guide.js';

test('The writing guide covers activity, evidence, decision and action in order',()=>{
  assert.equal(conclusionGuide.match(/<li>/g).length,4);
  assert.match(conclusionGuide,/aktivitas.*bukti.*keputusan.*tindakan/s);
});

test('Score rows distinguish partial and zero credit and show only relevant advice',()=>{
  const html=evaluationHtml({
    score:80,passed:true,correctVerdict:true,xpEarned:400,
    breakdown:[
      {label:'Analisis bukti',points:30,maximum:30,advice:''},
      {label:'Rujukan bukti',points:10,maximum:15,advice:'Centang bukti.'},
      {label:'Kelengkapan alasan',points:0,maximum:15,advice:'Saran\nJelaskan hash.'}
    ],
    feedback:'Pembahasan'
  },'<b>teks pemain</b>');
  assert.match(html,/✓.*30\/30.*◐.*10\/15.*✗.*0\/15/s);
  assert.equal(html.match(/class="score-advice"/g).length,2);
  assert.match(html,/−5 poin.*−15 poin/s);
  assert.match(html,/data-term="hash"/);
  assert.match(html,/&lt;b&gt;teks pemain&lt;\/b&gt;/);
});

test('Perfect score shows encouragement instead of deductions',()=>{
  const html=evaluationHtml({score:100,passed:true,correctVerdict:true,xpEarned:0,
    breakdown:[{label:'Keputusan',points:35,maximum:35,advice:''}]},'');
  assert.doesNotMatch(html,/Hal yang perlu diperbaiki/);
  assert.match(html,/Semua poin berhasil/);
});
