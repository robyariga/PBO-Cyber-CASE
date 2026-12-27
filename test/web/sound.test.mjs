import test from 'node:test';
import assert from 'node:assert/strict';
import {GameSound,preferences} from '../../web/sound.js';

test('Start quiet and reject invalid persisted volume values',()=>{
  const initial=preferences();
  assert.equal(initial.enabled,false);
  assert.deepEqual(preferences({enabled:'false',music:NaN,effects:null}),initial);
  assert.deepEqual(preferences({enabled:true,effects:119,music:-1,ambience:8.7}),
    {enabled:true,effects:100,music:0,ambience:9});
});

test('A stride emits one step across many frames, stationary frames emit none',()=>{
  const audio=new GameSound(assert.fail);
  const played=[];
  audio.play=name=>played.push(name);
  for(let frame=0;frame<=120;frame++)audio.walk(frame*Math.PI/60);
  for(let frame=0;frame<60;frame++)audio.walk(2*Math.PI);
  assert.deepEqual(played,['step','step']);
});

test('Preferences survive logout for just the selected investigator',t=>{
  const storage=new Map();
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  t.after(()=>{
    if(old)Object.defineProperty(globalThis,'localStorage',old);
    else delete globalThis.localStorage;
  });
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)
  }});
  const audio=new GameSound(assert.fail);
  audio.setHidden(true);
  audio.login(3);
  audio.change('enabled',true);
  audio.change('effects',0);
  audio.change('music',42);
  audio.change('ambience',81);
  audio.logout();
  audio.login(4);
  assert.deepEqual(audio.settings,preferences());
  audio.login(3);
  assert.deepEqual(audio.settings,{enabled:true,music:42,ambience:81,effects:0});
  assert.equal(audio.mixer,null);
});

test('Unavailable audio does not break gameplay',()=>{
  let errors=0;
  const audio=new GameSound(()=>errors++);
  audio.login(1);
  audio.change('enabled',true);
  assert.equal(audio.settings.enabled,false);
  assert.equal(errors,1);
  audio.play('passed');
  audio.logout();
});
