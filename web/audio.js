import {GameSound} from './sound.js?v=gerak5';
import {clipFor} from './voices.js?v=gerak5';
// Klip pendek didekode satu kali. Setiap langkah memilih rekaman berbeda.
const samples=new Map();
const foley=['step1','step2','step3','step4','map','keys','ask','stamp','open'];
const levelsFX={step1:.69,step2:.67,step3:.64,step4:.67,map:.64,keys:.65,ask:.72,stamp:.59,open:.56};

export function mixer(pref){
 const engine=new GameSound(()=>{ctx=null;});
 let tune='sidik',stride=0,foot=0,loading=false;
 async function prepare(){
  if(loading||!ctx)return;
  loading=true;
  const decoder=ctx;
  await Promise.all(foley.map(async name=>{
   if(samples.has(name))return;
   try{
    const res=await fetch(new URL('audio/effects/'+name+'.ogg',import.meta.url));
    if(res.ok)samples.set(name,await decoder.decodeAudioData(await res.arrayBuffer()));
   }catch{}
  }));
  loading=false;
 }
 function sample(key){
  const buffer=samples.get(key);
  if(!buffer||!engine.mixer||ctx?.state!=='running')return false;
  const source=ctx.createBufferSource(),gain=ctx.createGain();
  source.buffer=buffer;gain.gain.value=levelsFX[key]||.6;
  if(key.startsWith('step'))source.playbackRate.value=.94+Math.random()*.12;
  source.connect(gain).connect(engine.mixer.buses.effects);source.start();
  return true;
 }
 function walk(phase){
  const current=Math.floor(phase/Math.PI);
  if(current===stride)return;
  stride=current;
  if(!on||!levels.effect||document.hidden)return;
  if(!sample('step'+(++foot%4+1)))engine.play('step');
 }

 const synth=window.speechSynthesis;
 synth?.getVoices();
 let active=null,on=false,classic=false,ctx,music,speaking=false,tense=false,started=false,voice;
 const levels={music:54,effect:72,ambience:35,dialog:78};
 const idKey=k=>'mix-'+active+'-'+k;
 function login(id){
  if(active===id)return;
  logout();active=id;
  engine.setHidden(true);engine.login(id);
  let saved=false;
  try{saved=localStorage.getItem(engine.key)!==null;}catch{}
  const initial=engine.settings;
  on=saved?initial.enabled:pref('sound')!=='no';
  const previous=pref(idKey('style'));
  tune=['jaga','classic','sidik'].includes(previous)?previous:'sidik';
  classic=tune==='classic';
  engine.classic=classic;
  const level=(key,base)=>{const v=Number(pref(key)??base);return Number.isFinite(v)?Math.min(100,Math.max(0,v)):base;};
  levels.music=saved?initial.music:level('music',54);
  levels.effect=saved?initial.effects:level('effect',72);
  levels.ambience=saved?initial.ambience:level('ambience',35);
  levels.dialog=level(idKey('dialog'),level('dialog',78));
  engine.settings={enabled:on,effects:levels.effect,music:levels.music,ambience:levels.ambience};
  if(navigator.userActivation?.hasBeenActive)start();
 }
 function logout(){
  pause();music=null;engine.logout();ctx=null;active=null;on=false;started=false;
 }
 function balance(){
  const m=levels.music*(speaking?.23:tense?.78:1);
  const a=levels.ambience*(speaking?.35:1);
  if(engine.mixer){
   engine.mixer.volume('music',classic?m:0);
   engine.mixer.volume('ambience',a);
   engine.mixer.softKeys=levels.dialog>0;
  }
  if(!music)return;
  music.volume=on&&!classic?m/100:0;
  music.playbackRate=tense?1.06:1;
 }
 function start(){
  if(!active||!on||document.hidden)return;
  started=true;
  if(!ctx||ctx.state!=='running'){
   engine.settings.enabled=true;
   engine.setHidden(false);
   ctx=engine.mixer?.ctx;
   if(ctx)prepare();
  }
  if(classic){balance();return;}
  if(typeof Audio!=='function')return;
  if(!music){
   music=new Audio(new URL('audio/'+tune+'.ogg',import.meta.url));
   music.loop=true;
  }
  balance();
  if(music.paused)music.play().catch(()=>{});
 }
 function stopVoice(){
  const prev=voice;voice=null;
  if(prev instanceof HTMLAudioElement){prev.pause();prev.removeAttribute('src');prev.load();}
  else if(prev)synth?.cancel();
  speaking=false;balance();
 }
 function pause(){stopVoice();music?.pause();engine.setHidden(true);ctx=null;}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else if(started)start();});
 window.addEventListener('pagehide',pause);
 window.addEventListener('pageshow',()=>{if(started)start();});
 const voices=()=>synth?.getVoices().filter(v=>/^id[-_]/i.test(v.lang))||[];
 function speak(npc,text,notify=()=>{}){
  stopVoice();
  if(!on||!levels.dialog||document.hidden){notify('Suara mati');return;}
  function read(){
   if(!voices().length){notify('Teks saja');return;}
   try{
    const u=voice=new SpeechSynthesisUtterance(text);
    const i={raka:0,naya:1,sari:2}[npc];
    u.lang='id-ID';u.voice=voices()[i%voices().length];
    u.volume=levels.dialog/100;
    u.onstart=()=>{if(u===voice){speaking=true;balance();notify('Suara peramban');}};
    u.onend=u.onerror=()=>{if(u===voice){voice=null;speaking=false;balance();notify('');}};
    synth.speak(u);
   }catch{notify('Teks saja');}
  }
  const path=clipFor(npc,text);
  if(!path||typeof Audio!=='function'){read();return;}
  const clip=voice=new Audio(new URL('audio/id/'+path,import.meta.url));
  clip.volume=levels.dialog/100;
  clip.onplaying=()=>{if(voice===clip){speaking=true;balance();notify('Berbicara');}};
  clip.onended=()=>{if(voice===clip){voice=null;speaking=false;balance();notify('');}};
  const fail=()=>{if(voice===clip){stopVoice();read();}};
  clip.onerror=fail;
  clip.play().catch(fail);
 }
 // Impuls pendek untuk bunyi kertas, klik mekanis, dan sinyal perangkat.
 const effects={
  mission:[[170,.12],[520,.16],[740,.28]], clue:[[530,.09],[1010,.22]],
  link:[[150,.08],[860,.12]], journal:[[180,.08],[128,.1],[100,.085]],
  talk:[[360,.09],[440,.06]], rank:[[490,.18],[655,.2],[980,.36]],
  achievement:[[659,.09],[880,.09],[1109,.09],[1319,.3]],
  finish:[[330,.22],[415,.22],[660,.46]], retry:[[260,.22],[173,.42]],
  pulse:[[93,.16],[76,.19]], tap:[[400,.035]]
 };
 function cue(key){
  if(!on||!ctx||!levels.effect||document.hidden)return;
  if(foley.includes(key)&&sample(key))return;
  if(key==='journal'&&sample('map'))return;
  if(key==='terminal'&&sample('keys')){engine.play('terminal',.13);return;}
  if(key==='ask'||key==='keys'||key==='open'||key==='map'||key==='stamp'){engine.play('click');return;}
  if(['terminal','step','journal','campaign','saved','dialogue','scan','passed','failed','click','level'].includes(key)){
   engine.play(key);return;
  }
  try{
   let time=ctx.currentTime;
   for(const [hz,len] of effects[key]||effects.tap){
    const node=ctx.createOscillator(),gain=ctx.createGain();
    node.type=key==='journal'||key==='link'?'triangle':'sine';
    node.frequency.setValueAtTime(hz,time);
    node.frequency.exponentialRampToValueAtTime(hz*(key==='journal'?.3:.93),time+len);
    gain.gain.setValueAtTime(0,time);gain.gain.linearRampToValueAtTime(.0015*levels.effect,time+.006);
    gain.gain.exponentialRampToValueAtTime(.0001,time+len);
    node.connect(gain);gain.connect(ctx.destination);node.start(time);node.stop(time+len);time+=len*.7;
   }
  }catch{}
 }
 let beat;
 function compare(value){
  clearInterval(beat);tense=value;balance();
  if(value)beat=setInterval(()=>cue('pulse'),1800);
 }
 return {start,login,logout,cue,speak,stopVoice,voices,levels,compare,
  walk,style:()=>tune,
  playing:()=>on&&(classic?ctx?.state==='running':music&&!music.paused),
  choose(value){
   pause();music=null;tune=['sidik','classic','jaga'].includes(value)?value:'sidik';
   classic=tune==='classic';engine.classic=classic;
   pref(idKey('style'),tune);start();
  },
  enabled:()=>on,toggle(){
   on=!on;engine.change('enabled',on);
   on?start():pause();balance();
  },
  set(k,n){
   levels[k]=n;
   if(k==='dialog'){
    pref(idKey(k),String(n));
    if(voice instanceof HTMLAudioElement&&n)voice.volume=n/100;else stopVoice();
   }else engine.change(k==='effect'?'effects':k,n);
   balance();
  }
 };
}
