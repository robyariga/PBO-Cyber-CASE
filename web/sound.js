// Audio lokal. Satu konteks untuk satu pemain, dengan tiga jalur volume terpisah.
const defaults={enabled:false,music:32,effects:70,ambience:36};
const channels=['music','effects','ambience'];
const clamp=value=>Math.max(0,Math.min(100,Math.round(value)));

export function preferences(data){
  const settings={...defaults,enabled:data?.enabled===true};
  for(const name of channels){
    if(Number.isFinite(data?.[name]))settings[name]=clamp(data[name]);
  }
  return settings;
}

// Nada relatif terhadap A4. Tiap bar berisi akor lembut dan petikan pendek
// [ketukan, nada, panjang]. Sisakan jeda untuk dialog dan suara tindakan.
const hz=note=>440*2**((note-69)/12);
const bars=[
  [[38,53,57,64],[[0,69,1.5],[1.5,64,1],[3,72,.8]]],
  [[38,53,60,64],[[.5,67,1.2],[2.5,65,1.5]]],
  [[34,53,57,62],[[0,64,2],[2,60,1],[3.5,62,.7]]],
  [[34,53,55,62],[[1,57,2.4]]],
  [[41,52,57,60],[[0,67,1.2],[1,69,2],[3,64,1]]],
  [[40,52,55,62],[[.5,60,2],[2.5,67,1.5]]],
  [[33,52,55,60],[[0,65,1.5],[2,64,1],[3,59,.8]]],
  [[33,52,57,62],[[1.5,62,2.4]]]
];

// [Jeda dalam detik, nada, durasi] untuk setiap efek.
const cues={
  campaign:[[0,50,.95],[0,62,.38],[.18,69,.31],[.36,76,.45],
    [.68,54,.86],[.68,74,.36],[.87,78,.42],[1.06,81,.57],
    [1.44,55,.91],[1.44,83,.36],[1.65,81,.36],[1.86,78,.47],
    [2.21,50,1.65],[2.21,69,1.4],[2.25,74,1.52],[2.32,86,1.3]],
  click:[[0,72,.065]],
  terminal:[[0,50,.16],[.055,69,.105],[.13,76,.21]],
  saved:[[0,74,.13],[.105,81,.28]],
  passed:[[0,57,.48],[0,62,.28],[.15,66,.3],[.3,69,.3],[.52,74,.66],[.52,66,.56]],
  failed:[[0,57,.3],[.2,53,.35],[.44,50,.66]],
  level:[[0,74,.2],[.105,78,.2],[.21,81,.25],[.315,88,.35],[.52,86,.72],[.52,78,.65]]
};

function envelope(ctx,source,bus,start,length,peak,attack,output=source){
  const gain=ctx.createGain();
  gain.gain.setValueAtTime(0,start);
  gain.gain.linearRampToValueAtTime(peak,start+attack);
  gain.gain.exponentialRampToValueAtTime(.0001,start+length);
  output.connect(gain);
  gain.connect(bus);
  source.start(start);
  source.stop(start+length+.01);
}

class Mixer {
  constructor(ctx,settings,classic=true){
    this.ctx=ctx;
    this.buses={};
    for(const channel of channels){
      const bus=ctx.createGain();
      bus.gain.value=settings[channel]/100;
      bus.connect(ctx.destination);
      this.buses[channel]=bus;
    }
    this.noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
    const samples=this.noise.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    this.office();
    if(!classic)return;
    this.bar=0;
    this.next=ctx.currentTime+.05;
    this.schedule();
    this.timer=setInterval(()=>this.schedule(),500);
  }

  close(){
    clearInterval(this.timer);
    this.ctx.close().catch(()=>{});
  }

  volume(channel,value){
    this.buses[channel].gain.setTargetAtTime(value/100,this.ctx.currentTime,.018);
  }

  tone(bus,start,freq,length,peak,shape='sine',attack=.012,endFreq=freq){
    const osc=this.ctx.createOscillator();
    osc.type=shape;
    osc.frequency.setValueAtTime(freq,start);
    if(endFreq!==freq)osc.frequency.exponentialRampToValueAtTime(endFreq,start+length);
    envelope(this.ctx,osc,bus,start,length,peak,attack);
  }

  filteredNoise(freq,filterType='bandpass'){
    const source=this.ctx.createBufferSource();
    source.buffer=this.noise;
    const filter=this.ctx.createBiquadFilter();
    filter.type=filterType;
    filter.frequency.value=freq;
    source.connect(filter);
    return {source,filter};
  }

  office(){
    const ctx=this.ctx,bus=this.buses.ambience;
    const fan=ctx.createGain();
    fan.gain.setValueAtTime(0,ctx.currentTime);
    fan.gain.linearRampToValueAtTime(.095,ctx.currentTime+1.8);
    fan.connect(bus);
    const {source,filter}=this.filteredNoise(710,'lowpass');
    source.loop=true;
    filter.connect(fan);
    source.start();
    // Dua kipas server dengan putaran sedikit berbeda.
    for(const freq of [99.6,100.2,199.2]){
      const hum=ctx.createOscillator(),gain=ctx.createGain();
      hum.frequency.value=freq;
      gain.gain.value=freq>150 ? .036 : .07;
      hum.connect(gain);
      gain.connect(fan);
      hum.start();
    }
  }

  schedule(){
    const now=this.ctx.currentTime,beat=60/72,bus=this.buses.music;
    if(this.next>now+1)return;
    const start=Math.max(now,this.next);
    const [chord,notes]=bars[this.bar%bars.length];
    const variation=Math.floor(this.bar/bars.length)%2;
    chord.forEach((note,i)=>{
      this.tone(bus,start,hz(note),beat*5,i===0 ? .056 : .026,'sine',beat*1.3);
    });
    for(const [offset,note,length] of notes){
      const at=start+offset*beat;
      const pitch=hz(note+(variation&&offset===0?-12:0));
      this.tone(bus,at,pitch,length*beat,.044,'triangle',.03);
      this.tone(bus,at+beat*.75,pitch*1.002,length*beat,.012,'sine',.05);
    }
    this.next=start+4*beat;
    this.bar++;
  }

  rustle(at,freq,endFreq,duration,volume){
    const {source,filter}=this.filteredNoise(freq);
    source.playbackRate.value=.94+Math.random()*.12;
    filter.frequency.setValueAtTime(freq,at);
    filter.frequency.exponentialRampToValueAtTime(endFreq,at+duration);
    envelope(this.ctx,source,this.buses.effects,at,duration,volume,duration*.2,filter);
  }

  play(name,delay){
    const at=this.ctx.currentTime+delay,bus=this.buses.effects;
    if(name==='dialogue'){
      // Ketukan tombol pendek dengan sedikit variasi bunyi mekanis.
      const pitch=380+Math.random()*105,level=this.softKeys?.24:1;
      this.rustle(at,3200,1250,.023,.078*level);
      this.tone(bus,at+.002,pitch,.038,.039*level,'triangle',.002,pitch*.54);
      this.rustle(at+.035,1760,870,.018,.032*level);
    }else if(name==='step'){
      this.tone(bus,at,158+Math.random()*22,.12,.095,'sine',.005,65);
      this.rustle(at+.018,1050,350,.13,.075);
    }else if(name==='journal'){
      this.rustle(at,950,4400,.24,.095);
      this.rustle(at+.12,3250,650,.23,.08);
    }else if(name==='scan'){
      this.tone(bus,at,330,.36,.052,'sine',.09,1175);
      this.rustle(at,620,2600,.33,.042);
    }else{
      for(const [offset,note,duration] of cues[name]){
        const shape=name==='terminal'?'triangle':'sine';
        this.tone(bus,at+offset,hz(note),duration,.075,shape);
      }
    }
  }
}

export class GameSound {
  constructor(onError){
    this.onError=onError;
    this.settings=preferences();
    this.key=null;
    this.mixer=null;
    this.hidden=false;
    this.stride=0;
  }

  login(userId){
    this.logout();
    this.key=`cybercase:sound:${userId}`;
    try{this.settings=preferences(JSON.parse(localStorage.getItem(this.key)));}catch{}
    this.wake();
  }

  logout(){
    this.stop();
    this.settings=preferences();
    this.key=null;
  }

  stop(){
    this.mixer?.close();
    this.mixer=null;
  }

  setHidden(hidden){
    this.hidden=hidden;
    if(hidden)this.stop();
    else this.wake();
  }

  change(name,value){
    if(!this.key)return;
    this.settings=preferences({...this.settings,[name]:value});
    if(!this.settings.enabled)this.stop();
    else{
      this.wake();
      if(channels.includes(name))this.mixer?.volume(name,this.settings[name]);
    }
    try{localStorage.setItem(this.key,JSON.stringify(this.settings));return true;}
    catch{return false;}
  }

  unavailable(){
    this.stop();
    this.settings.enabled=false;
    this.onError();
  }

  wake(){
    if(!this.settings.enabled||this.hidden)return;
    try{
      if(!this.mixer){
        const ctx=new AudioContext();
        try{this.mixer=new Mixer(ctx,this.settings,this.classic??true);}
        catch(error){ctx.close();throw error;}
      }
      const ctx=this.mixer.ctx;
      if(ctx.state==='suspended'||ctx.state==='interrupted'){
        ctx.resume().catch(()=>{if(this.mixer?.ctx===ctx)this.unavailable();});
      }
    }catch{this.unavailable();}
  }

  play(name,delay=0){
    if(!this.mixer||!this.settings.effects||this.mixer.ctx.state!=='running')return;
    try{this.mixer.play(name,delay);}catch{this.unavailable();}
  }

  walk(phase){
    // Langkah mengikuti ayunan kaki di kanvas, termasuk saat berjalan otomatis.
    const stride=Math.floor(phase/Math.PI);
    if(this.stride!==stride)this.play('step');
    this.stride=stride;
  }
}
