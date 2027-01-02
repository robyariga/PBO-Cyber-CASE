import test from 'node:test';
import assert from 'node:assert/strict';
import {achievements,badges,victory} from '../../web/campaign.js';

function game(score){
  const complete=score>=70;
  return {user:{displayName:'<Pemain>'},progress:{xp:(200+score)*5},
    campaign:{complete,passed:complete?3:2,total:200+score,grade:'Istimewa',
      analyzed:8,evidenceCount:9,interviews:3,skills:[{name:'Log',done:2,required:3,tip:'Baca log.'}],
      certificate:complete?'CC-012345':null,completedAt:'2026-12-27 12:00:00'},
    cases:[100,100,score].map((bestScore,i)=>({order:i+1,title:`Kasus ${i+1}`,bestScore}))};
}

test('Nine badges distinguish perfect score, completion and evidence coverage',()=>{
  assert.deepEqual(badges(game(65)).map(b=>b[3]),[true,true,true,false,true,false,false,false,false]);
  assert.deepEqual(badges(game(70)).map(b=>b[3]),[true,true,true,false,true,false,true,true,false]);
  const perfect=game(100);
  perfect.campaign.analyzed=9;
  assert.ok(badges(perfect).every(b=>b[3]));
});

test('Recap escapes the player name and highlights incomplete learning criteria',()=>{
  assert.match(victory(game(95)),/Selamat, &lt;Pemain&gt;!/);
  assert.match(victory(game(95)),/api\/certificate/);
  assert.doesNotMatch(victory(game(65)),/api\/certificate/);
  assert.match(achievements(game(95)),/Baca log/);
});

test('Victory offers achievements and a return to the office without dialogue controls',()=>{
  const html=victory(game(100));
  assert.deepEqual([...html.matchAll(/data-finale="([^"]+)"/g)].map(match=>match[1]),['badges','office']);
  assert.doesNotMatch(html,/pesan tim|lewati dialog/i);
});
