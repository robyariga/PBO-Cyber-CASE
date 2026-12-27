import {World} from './world.js';
import {GameSound} from './sound.js';
import {victory,achievements,countScore} from './campaign.js';
import {nextStep,stations,escape,explain,dialogueWords,wordDelay,glossary,tutorialPage,conclusionGuide,evaluationHtml} from './guide.js';
const appUrl = new URL('./', import.meta.url);
const visualTheme=document.createElement('link');
visualTheme.rel='stylesheet';visualTheme.href=new URL('style25.css', appUrl).href;document.head.appendChild(visualTheme);
const shiftLabel=document.querySelector('.scene-tag span');
if(shiftLabel)shiftLabel.textContent=new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',day:'2-digit',month:'short'}).format(new Date()).toUpperCase();
document.querySelector('.scene-card').append(document.querySelector('.mobile-controls'));
const $=id=>document.getElementById(id);
let state=null,register=false,modalOpen=false,dialogueOpen=false,toastTimer,saveTimer,lastSaved=0,lastFocus=null;
const names={raka:'Raka · Administrator sistem',sari:'Sari · Staf arsip',naya:'Naya · Analis jaringan'};
const termDialog=$('termDialog');
$('closeTerm').onclick=()=>termDialog.close();
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-term]');
 if(!button)return;
 event.preventDefault();
 event.stopPropagation();
 revealDialogue();
 world.stop();
 sound.play('click');
 const term=button.dataset.term;
 $('termTitle').textContent=term;
 $('termMeaning').textContent=glossary[term];
 termDialog.showModal();
},true);
let reviewedRun=null;
function guidance(){
 if(!state.active&&state.campaign.complete){
   return {target:'history',text:'Seluruh investigasi selesai. Buka profil untuk melihat penghargaan atau jurnal untuk membaca laporan.'};
 }
 return nextStep(state.active,reviewedRun===state.active?.id);
}
const grades=['Kadet','Analis junior','Analis forensik','Investigator utama'];
const mapCard=document.createElement('div');mapCard.className='map-card';
const mapHeading=document.createElement('div');mapHeading.className='map-heading';
const mapTitle=document.createElement('span');mapTitle.textContent='PETA KANTOR';
const mapNorth=document.createElement('span');mapNorth.textContent='UTARA ↑';
mapHeading.append(mapTitle,mapNorth);
const miniMap=document.createElement('canvas');miniMap.width=220;miniMap.height=76;miniMap.className='mini-map';miniMap.setAttribute('aria-hidden','true');
mapCard.append(mapHeading,miniMap);document.querySelector('.case-sidebar').prepend(mapCard);
function drawMinimap(player){
 const c=miniMap.getContext('2d'),sx=190/1152,sy=60/704;
 c.fillStyle='#20314d';c.fillRect(0,0,220,76);
 c.fillStyle='#647c9b';c.fillRect(12,8,196,60);
 c.fillStyle='#263c5b';c.fillRect(16,12,188,52);
 c.fillStyle='#435a78';for(const [x,y,w,h] of [[70,295,310,140],[85,475,320,160],[590,292,250,165],[455,170,230,145],[810,480,220,160]])c.fillRect(16+x*sx,8+y*sy,w*sx,h*sy);
 for(const [x,y] of [[830,280],[408,390],[430,570],[860,390],[570,335]]){c.fillStyle='#eacb87';c.fillRect(16+x*sx-1,8+y*sy-1,3,3)}
 if(player){c.fillStyle='#7bfcf3';c.beginPath();c.arc(16+player.x*sx,8+player.y*sy,3,0,Math.PI*2);c.fill()}
}
const soundDialog=$('soundDialog');
const sound=new GameSound(()=>{
  const message='Suara tidak tersedia di browser ini. Kamu tetap bisa melanjutkan investigasi.';
  renderSound(message);
  if(!soundDialog.open)toast(message);
});
function renderSound(message){
  const settings=sound.settings;
  const label=settings.enabled?'Matikan suara':'Aktifkan suara';
  $('soundBtn').disabled=$('volumeBtn').disabled=!state;
  $('soundBtn').textContent=settings.enabled?'♫ ON':'♫ OFF';
  $('soundBtn').setAttribute('aria-label',label);
  $('soundSwitch').textContent=label;
  for(const id of ['soundBtn','soundSwitch'])$(id).setAttribute('aria-pressed',String(settings.enabled));
  for(const input of soundDialog.querySelectorAll('[data-volume]')){
    const channel=input.dataset.volume;
    input.value=settings[channel];
    input.setAttribute('aria-valuetext',input.value+'%');
    $(channel+'Value').textContent=input.value+'%';
  }
  $('previewSound').disabled=!settings.enabled||!settings.effects;
  $('soundStatus').textContent=message||'Pengaturan otomatis tersimpan untuk akunmu di browser ini.';
}
function changeSound(name,value){
  const saved=sound.change(name,value);
  if(name==='enabled'&&value&&!sound.settings.enabled)return;
  renderSound(saved?null:'Penyimpanan browser tidak tersedia. Pengaturan hanya berlaku selama sesi ini.');
}
function leaveOffice(){
  soundDialog.close();
  termDialog.close();
  state=null;
  sound.logout();
  renderSound();
  world.enabled=false;
  closeModal();
  closeDialogue();
  $('authScreen').hidden=false;
  $('authForm').elements.username.focus();
}
function toast(text){$('toast').textContent=text;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4400);}
async function api(path,data){
 let response;
 try{
  response=await fetch(new URL('api/'+path,appUrl),{
   method:data===undefined?'GET':'POST',headers:data===undefined?{}:{'Content-Type':'application/json'},
   body:data===undefined?undefined:JSON.stringify(data)
  });
 }catch{throw Error('Tidak dapat terhubung ke CyberCase. Periksa koneksi dan pastikan server aktif.');}
 let value;
 try{value=await response.json();}catch{throw Error('Respons server tidak dapat dibaca. Muat ulang halaman.');}
 if(!response.ok){
  if(response.status===401&&state)leaveOffice();
  if(response.status>=500)$('saveStatus').textContent='Server bermasalah. Coba lagi.';
  const error=new Error(value.error||'Permintaan gagal. Coba lagi.');
  error.status=response.status;
  throw error;
 }
 return value;
}
async function action(button,fn){if(button?.disabled)return;if(button)button.disabled=true;try{await fn();}catch(e){toast(e.message);}finally{if(button?.isConnected)button.disabled=false;}}
const world=new World($('world'),{
 interact:o=>action(null,()=>interact(o)),
 blocked:()=>soundDialog.open||termDialog.open||modalOpen||dialogueOpen||!$('authScreen').hidden,
 hint:o=>{const h=$('interactHint');h.hidden=!o||modalOpen||dialogueOpen;if(o)h.querySelector('span').textContent=o.name;},
 move:p=>{
   if(p.moving)sound.walk(p.step);
   drawMinimap(p);
   const x=Math.round(p.x),y=Math.round(p.y);
   $('coords').textContent=x+' : '+y;
   lastSaved=Date.now();
   $('saveStatus').textContent='Menyimpan posisi…';
   clearTimeout(saveTimer);
   saveTimer=setTimeout(savePosition,900);
 },
 room:name=>$('roomName').textContent=name,toast
});
drawMinimap(world.player);
async function savePosition(){if(!state)return;try{await api('position',{x:world.player.x,y:world.player.y});$('saveStatus').textContent='Progres tersimpan otomatis';lastSaved=0;}catch(e){$('saveStatus').textContent='Posisi belum tersimpan · koneksi terputus';}}
setInterval(()=>{if(state&&lastSaved&&Date.now()-lastSaved>5000)savePosition();},5000);
function setState(s,initial=false){
 if(initial||s.active?.id!==state?.active?.id)reviewedRun=null;
 state=s;
 if(initial){
   sound.login(s.user.id);
   renderSound();
 }
 if(s.active&&reviewedRun===null){
  try{if(sessionStorage.getItem(reviewKey())==='yes')reviewedRun=s.active.id;}catch{}
 }
 world.enabled=true;$('authScreen').hidden=true;$('playerName').textContent=s.user.displayName;const lv=s.progress.level;$('playerRank').textContent='LV. '+String(lv).padStart(2,'0')+' · '+(grades[Math.min(lv-1,3)]);$('levelLabel').textContent='LV. '+String(lv).padStart(2,'0');$('xpLabel').textContent=s.progress.xp%500+' / 500 XP · '+s.progress.xp+' total';$('xpFill').style.width=(s.progress.xp%500)/5+'%';$('journalCount').textContent=s.active?.analyzedCount??s.history.length;if(initial){world.setPosition(s.position.x,s.position.y);drawMinimap(world.player);$('coords').textContent=Math.round(world.player.x)+' : '+Math.round(world.player.y);}renderQuest();}
function reviewKey(){return `reviewed-${state.user.id}-${state.active.id}`;}
function renderQuest(){
 $('toast').hidden=true;
 const a=state.active,panel=$('questPanel');
 const step=guidance();
 world.quest=step.target;
 world.completed=state.campaign.complete;
 $('mobileStep').innerHTML=explain(step.text);
 $('journalBtn').classList.toggle('next-action',['journal','history'].includes(step.target));
 if(!a){
  const next=state.cases.find(c=>c.unlocked&&c.bestScore<70);
  panel.innerHTML=next?`
   <p class="case-code">KASUS ${next.order} · TERSEDIA</p><h2>${escape(next.title)}</h2>
   <p class="case-description">${explain(next.description)}</p>
   <div class="quest-line">${step.text}</div>`:`
    <p class="case-code">${state.campaign.passed}/${state.cases.length} KASUS SELESAI</p><h2>Seluruh investigasi tuntas</h2>
    <p class="case-description">Kamu bisa mengulang kasus di Papan misi atau berlatih di terminal. Skor terbaikmu tetap tersimpan.</p>
    <button class="button primary full" id="showAwards">Lihat penghargaan</button>
    `;
   if($('showAwards'))$('showAwards').onclick=()=>finale('recap');
  return;
 }
 const c=state.cases.find(c=>c.id===a.caseId);
 panel.innerHTML=`<p class="case-code">${escape(c.subtitle)}</p><h2>${escape(a.title)}</h2>
   <p class="case-description">${explain(c.description)}</p>
   <div class="quest-line" role="status"><strong>LANGKAH SEKARANG</strong>${explain(step.text)}</div>
   <div class="objective-label">BUKTI DIANALISIS: ${a.analyzedCount} / ${a.evidences.length}</div>
   ${objective(a.interviewed,'Wawancara dengan '+names[a.npc].split(' · ')[0])}
   ${a.evidences.map(e=>objective(e.analyzed,e.title)).join('')}`;
}
function objective(done,text){return '<div class="objective '+(done?'done':'')+'"><i>'+(done?'✓':'')+'</i><span>'+escape(text)+'</span></div>';}
function modal(title,eyebrow,html,wide=false){
 closeDialogue();
 $('toast').hidden=true;
 if(!modalOpen)lastFocus=document.activeElement;
 modalOpen=true;
 $('interactHint').hidden=true;
 $('modalTitle').innerHTML=explain(title);
 $('modalEyebrow').textContent=eyebrow;
 $('modalContent').innerHTML=html;
 $('modal').classList.toggle('wide',wide);
 $('modalBackdrop').hidden=false;
 $('modal').scrollTop=0;
 $('closeModal').focus();
}
function closeModal(){
 modalOpen=false;
 $('modalBackdrop').hidden=true;
 $('toast').hidden=true;
 if(lastFocus?.isConnected)lastFocus.focus();else $('world').focus();
}
let typingTimer=null;
function closeDialogue(){
 clearTimeout(typingTimer);
 typingTimer=null;
 dialogueOpen=false;
 $('dialogue').hidden=true;
 world.stop();
}
function revealDialogue(){
 if(!dialogueOpen)return;
 clearTimeout(typingTimer);
 typingTimer=null;
 const bubble=$('dialogue');
 bubble.querySelectorAll('.waiting').forEach(word=>word.classList.remove('waiting'));
 const button=$('dialogueSkip');
 if(button){
   button.id='dialogueClose';
   button.textContent='Mengerti · lanjutkan →';
 }
}
function advanceDialogue(){
 if(typingTimer!==null)return revealDialogue();
 closeDialogue();
 $('world').focus();
}
// Tangani E sebelum kontrol dunia agar satu tekanan tidak membuka dan menutup dialog sekaligus.
window.addEventListener('keydown',event=>{
 if(!dialogueOpen||termDialog.open||soundDialog.open||event.key.toLowerCase()!=='e')return;
 event.preventDefault();
 event.stopPropagation();
 if(!event.repeat)advanceDialogue();
},true);
$('closeModal').onclick=closeModal;
$('modalBackdrop').addEventListener('click',e=>{if(e.target===$('modalBackdrop'))closeModal();});
window.addEventListener('keydown',e=>{if(termDialog.open||soundDialog.open)return;if(e.key==='Escape'){if(dialogueOpen)closeDialogue();else if(modalOpen)closeModal();}if(e.key.toLowerCase()==='j'&&state&&!modalOpen&&!dialogueOpen&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)){e.preventDefault();journal();}if(modalOpen&&e.key==='Tab'){const items=[...$('modal').querySelectorAll('button:not(:disabled),input,textarea,select,a[href]')].filter(e=>e.offsetParent!==null),first=items[0],last=items[items.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
$('officeBtn').onclick=()=>{closeModal();closeDialogue();$('world').focus();};
$('missionBtn').onclick=()=>state&&missions();
$('journalBtn').onclick=()=>state&&journal();
$('helpBtn').onclick=()=>state&&help();
$('profileBtn').onclick=()=>state&&profile();
$('mobileInteract').onclick=()=>dialogueOpen?advanceDialogue():world.interact();
$('soundBtn').onclick=$('soundSwitch').onclick=()=>{
  changeSound('enabled',!sound.settings.enabled);
  sound.play('saved');
};
$('volumeBtn').onclick=()=>{
  revealDialogue();
  world.stop();
  $('interactHint').hidden=true;
  soundDialog.showModal();
};
$('closeSound').onclick=()=>soundDialog.close();
$('previewSound').onclick=()=>sound.play('terminal');
soundDialog.oninput=({target})=>{
  if(target.dataset.volume)changeSound(target.dataset.volume,target.valueAsNumber);
};
// Browser bisa menunggu interaksi pertama setelah sesi pemain dipulihkan.
for(const event of ['pointerdown','click','keydown']){
  document.addEventListener(event,()=>sound.wake(),true);
}
document.addEventListener('visibilitychange',()=>sound.setHidden(document.hidden));
window.addEventListener('pagehide',()=>sound.setHidden(true));
window.addEventListener('pageshow',()=>sound.setHidden(document.hidden));
function authMode(create){
 register=create;
 $('displayLabel').hidden=!register;
 $('authForm').elements.displayName.required=register;
 $('authTitle').textContent=register?'Buat akun investigator':'Selamat datang kembali';
 $('authSubtitle').textContent=register?'Nama pengguna terdiri dari 3–24 karakter. Gunakan huruf, angka, atau garis bawah (_).':'Masuk untuk melanjutkan investigasimu.';
 $('authSubmit').textContent=register?'Daftar dan masuk →':'Masuk ke kantor →';
 $('authSwitchText').textContent=register?'Sudah punya akun?':'Belum punya akun?';
 $('authToggle').textContent=register?'Masuk':'Daftar investigator';
 $('authForm').elements.password.autocomplete=register?'new-password':'current-password';
 $('authError').textContent='';
}
$('authToggle').onclick=()=>authMode(!register);
$('authForm').onsubmit=async e=>{
 e.preventDefault();
 const f=e.target,b=$('authSubmit'),isNew=register;
 b.disabled=true;
 $('authToggle').disabled=true;
 $('authError').textContent='';
 try{
  const user=await api(isNew?'register':'login',{
   username:f.elements.username.value,displayName:f.elements.displayName.value,password:f.elements.password.value
  });
  setState(user,true);
  f.elements.password.value='';
  $('world').focus();
  // Registrasi langsung membuka sesi pertama akun, termasuk saat penyimpanan browser diblokir.
  if(isNew){
   authMode(false);
   tutorial();
  }else toast('Selamat datang kembali, '+state.user.displayName+'.');
 }catch(e){$('authError').textContent=e.message;}
 finally{b.disabled=false;$('authToggle').disabled=false;}
};
function missions(){
 if(!state)return;
 sound.play('click');
 const cards=state.cases.map(c=>{
  const current=state.active?.caseId===c.id;
  const disabled=!c.unlocked||state.active&&!current;
  const status=!c.unlocked?'SYARAT: LULUS KASUS '+(c.order-1)
    :current?'SEDANG DISELIDIKI':c.bestScore?'SKOR TERBAIK: '+c.bestScore+'/100':'TERSEDIA';
  const label=!c.unlocked?'Terkunci':current?'Lanjutkan kasus':c.bestScore?'Ulangi kasus':'Terima kasus';
  return `<article class="mission-card ${c.unlocked?'':'locked'}">
    <div class="mission-number">${String(c.order).padStart(2,'0')}${c.bestScore>=70?'<span class="cleared">✓ Lulus</span>':''}</div>
    <small>${escape(c.subtitle.split(' / ')[1])}</small><h3>${escape(c.title)}</h3>
    <p>${explain(c.description)}</p><small>${status}</small>
    <button class="button ${disabled?'secondary':'primary'} full" data-start="${escape(c.id)}" ${disabled?'disabled':''}>${label}${disabled?'':' →'}</button>
  </article>`;
 }).join('');
 const guide=state.active?`Selesaikan “${escape(state.active.title)}” sebelum memilih kasus lain. Progresmu tetap tersimpan jika kamu menutup halaman.`
   :state.campaign.complete?'Kamu bisa mengulang kasus kapan saja. Skor terbaikmu tetap tersimpan.'
   :'Raih minimal 70 dari 100 poin untuk membuka kasus berikutnya. Kamu bisa mengulang kasus untuk memperbaiki skor.';
 modal('Papan misi',`${state.campaign.passed}/${state.cases.length} KASUS SELESAI`,`<div class="info-strip">${guide}</div><div class="mission-grid">${cards}</div>
   ${state.campaign.complete?'<div class="modal-actions"><button class="button primary" data-finale="recap">Lihat penghargaan</button></div>':''}`,true);
}
async function interact(o){
 if(!state)return;
 if(o.id==='board')return missions();
 if(o.kind==='npc'){
  if(!state.active&&state.campaign.complete)return toast(guidance().text);
  if(o.id!==state.active?.npc)return showDialogue(o.id,guidance().text);
  const result=await api('interview',{npc:o.id});
  setState(result.state);
  return showDialogue(o.id,result.dialog);
 }
 if(o.kind==='station')return station(o.id);
 if(!state.active&&state.campaign.complete&&o.kind==='report')return finale('recap');
 if(!state.active)return toast(guidance().text);
 if(o.kind==='report')verdict();
}
function showDialogue(id,text){
 clearTimeout(typingTimer);
 world.stop();
 dialogueOpen=true;
 $('interactHint').hidden=true;
 const bubble=$('dialogue');
 bubble.dataset.speaker=id;
 bubble.innerHTML=`
   <div class="dialogue-face" aria-hidden="true"></div>
   <div class="dialogue-name">${escape(names[id])}</div>
   <p>${dialogueWords(text)}</p>
   <span id="dialogueDescription" hidden>${escape(names[id])}. ${escape(text)}</span>
   <button class="button primary" id="dialogueSkip" aria-describedby="dialogueDescription">Tampilkan semua</button>`;
 const button=$('dialogueSkip');
 button.onclick=advanceDialogue;
 bubble.querySelector('p').onclick=revealDialogue;
 bubble.hidden=false;
 bubble.scrollTop=0;
 const words=bubble.querySelectorAll('.waiting');
 let next=0;
 function typeWord(){
   const word=words[next++];
   word.classList.remove('waiting');
   sound.play('dialogue');
   if(next===words.length)return revealDialogue();
   typingTimer=setTimeout(typeWord,wordDelay(word.textContent));
 }
 if(!words.length||matchMedia('(prefers-reduced-motion: reduce)').matches)revealDialogue();
 else typeWord();
 button.focus({preventScroll:true});
}
function loginLab(){
  modal('Simulasi login','TERMINAL LOG / LATIHAN',`
    <form id="loginLab" class="login-lab">
      <p class="info-strip">Coba 4 kali gagal masuk, lalu ulangi dengan 5 kali. Bandingkan tingkat risikonya. Latihan ini tidak mengubah jurnal atau skor kasus.</p>
      <div class="lab-fields">
        <label>IP sumber<input name="ip" value="192.0.2.10" required maxlength="15" autocomplete="off"></label>
        <label>Jumlah percobaan yang gagal<input name="failures" type="number" value="4" min="0" step="1" required></label>
        <label>Apakah pengguna kemudian berhasil masuk?<select name="success">
          <option value="no">Tidak</option>
          <option value="yes">Ya</option>
        </select></label>
      </div>
      <div class="modal-actions">
        <button class="button secondary" type="button" data-station="logs">Kembali ke terminal</button>
        <button type="submit" class="button primary">Jalankan simulasi</button>
      </div>
      <div role="status" aria-live="polite" class="lab-result" hidden></div>
    </form>`);
  const form=$('loginLab'), output=form.querySelector('[role=status]');
  const button=form.querySelector('[type=submit]');
  form.oninput=()=>{output.hidden=true;};
  form.onsubmit=async event=>{
    event.preventDefault();
    if(button.disabled)return;
    const fields=new FormData(form);
    const data={ip:fields.get('ip').trim(),failures:Number(fields.get('failures')),success:fields.get('success')==='yes'};
    const controls=form.querySelectorAll('input,select,button[type=submit]');
    controls.forEach(control=>control.disabled=true);
    output.hidden=false;
    output.textContent='Menganalisis log...';
    sound.play('scan');
    try{
      const result=await api('simulate-login',data);
      output.dataset.level=result.severity;
      output.innerHTML='<strong>'+escape(riskLabel(result.severity))+'</strong> '+escape(result.summary)
        +'<p>'+escape(result.explanation)+'</p><code>'+escape(result.raw)+'</code>';
    }catch(error){
      output.dataset.level='ERROR';
      output.textContent=error.message;
    }finally{
      controls.forEach(control=>control.disabled=false);
    }
  };
}
function evidenceList(items,practice=false){
  return `<div class="evidence-list">${items.map(e=>`
    <button class="evidence-item" ${practice?'data-practice-inspect':'data-inspect'}="${escape(e.id)}">
      <span class="evidence-icon">▧</span>
      <span><strong>${escape(e.title)}</strong>${practice?'':`<small>${escape(e.id)}</small>`}</span>
      <span>${e.analyzed?'✓ Dianalisis':'Periksa →'}</span>
    </button>`).join('')}</div>`;
}

async function station(id){
  sound.play(id==='files'?'journal':'terminal');
  const campaign=state.active?.evidences.filter(e=>e.station===id)||[];
  const guide={
    logs:'Telusuri urutan kejadian berdasarkan waktu di log.',
    network:'Cocokkan aktivitas jaringan dengan izin akses yang tersedia.',
    files:'Bandingkan isi berkas dengan salinan acuan atau hash yang tersedia.'
  };
  modal(stations[id],state.active?'KASUS / '+state.active.title:'LATIHAN MANDIRI',`
    ${campaign.length?`<div class="info-strip">${explain(guide[id])}</div><h3>Bukti kasus</h3>${evidenceList(campaign)}`
      :'<div class="info-strip">Untuk melihat bukti kasus, terima kasus di Papan misi. Kamu bisa langsung berlatih di sini.</div>'}
    <section class="practice-list">
      <h3>${id==='logs'?'Latihan membaca log':'Latihan sesi ini'}</h3>
      <p>${id==='logs'?'Coba beberapa pola login.':'Gunakan data contoh atau masukkan data fiktif.'} Hasil latihan tidak masuk ke jurnal atau skor kasus.</p>
      ${id==='logs'?'<div class="modal-actions"><button class="button secondary" data-login-lab="open">Simulasi login</button></div>':`
        <div id="samples" role="status">Memuat bukti…</div>
        <div class="modal-actions"><button class="button secondary" data-practice="${id}">Tambah bukti latihan</button></div>`}
    </section>`);
  const samples=$('samples');
  if(samples){
    try{
      const list=await api('practice');
      samples.innerHTML=evidenceList(list.filter(e=>e.station===id),true);
    }catch(error){samples.textContent=error.message;}
  }
}

function practiceForm(id){
  const network=id==='network';
  modal('Tambah bukti latihan',stations[id]+' / LATIHAN',`
    <form class="login-lab" id="practiceForm" autocomplete="off">
      <div class="info-strip">${network?'Isi kedua alamat IPv4 dan pilih status tujuan. Gunakan port 1–65535. Jumlah byte harus berupa bilangan bulat mulai dari 0.'
        :explain('Hanya nama berkas yang wajib diisi. Untuk membandingkan isi berkas, masukkan kedua hash SHA-256. Setiap hash harus terdiri dari 64 karakter heksadesimal (0–9 dan a–f).')}</div>
      <div class="lab-fields">${network?`
        <label>IPv4 sumber<input name="sourceIp" required placeholder="10.0.0.12"></label>
        <label>IPv4 tujuan<input name="destinationIp" required placeholder="203.0.113.25"></label>
        <label>Port tujuan<input name="destinationPort" required inputmode="numeric" placeholder="4444"></label>
        <label>Jumlah data terkirim (byte)<input name="bytes" required inputmode="numeric" placeholder="4096"></label>
        <label>Status tujuan<select name="approved" required>
          <option value="">Pilih status…</option><option value="yes">Terdaftar</option><option value="no">Tidak terdaftar</option>
        </select></label>`:`
        <label>Nama berkas<input name="fileName" maxlength="255" required placeholder="invoice.pdf.exe"></label>
        <div class="lab-input"><span id="signatureLabel">Penanda format (${explain('signature')})</span><input aria-labelledby="signatureLabel" name="signature" maxlength="120" placeholder="PE32 / MZ"></div>
        <label class="hash-input">SHA-256 aktual (berkas yang diperiksa)<input name="actual" spellcheck="false"></label>
        <div class="lab-input hash-input"><span id="baselineLabel">SHA-256 acuan (${explain('baseline')})</span><input aria-labelledby="baselineLabel" name="baseline" spellcheck="false"></div>`}
      </div>
      <div class="form-error" role="alert"></div>
      <div class="modal-actions">
        <button type="button" class="button secondary" data-station="${id}">← ${stations[id]}</button>
        <button type="button" class="button secondary" id="sampleData">Isi contoh</button>
        <button type="submit" class="button primary">Daftarkan bukti</button>
      </div>
    </form>`);
  const form=$('practiceForm'), error=form.querySelector('[role=alert]');
  form.oninput=({target})=>{
    error.textContent='';
    if(['actual','baseline'].includes(target.name)&&target.value&&!/^[0-9a-f]{64}$/i.test(target.value)){
      error.textContent=`SHA-256 ${target.name==='actual'?'aktual':'baseline'}: ${target.value.length}/64 karakter. Gunakan 0–9 dan a–f.`;
    }
    if(target.inputMode==='numeric'&&target.value&&!/^[0-9]+$/.test(target.value)){
      error.textContent='Masukkan bilangan bulat dengan angka 0–9 saja.';
    }
  };
  $('sampleData').onclick=()=>{
    const example=network?{sourceIp:'10.0.0.12',destinationIp:'203.0.113.25',destinationPort:'4444',bytes:'4096',approved:'yes'}
      :{fileName:'invoice.pdf.exe',signature:'PE32 / MZ',actual:'a1'.repeat(32),baseline:'b2'.repeat(32)};
    for(const [key,value] of Object.entries(example))form.elements[key].value=value;
    error.textContent='';
  };
  form.onsubmit=async event=>{
    event.preventDefault();
    const submit=form.querySelector('[type=submit]');
    if(submit.disabled)return;
    const data=Object.fromEntries(new FormData(form));
    if(network)data.approved=data.approved==='yes';
    const controls=form.querySelectorAll('input,select,button');
    controls.forEach(control=>control.disabled=true);
    try{
      const item=await api('practice',{station:id,...data});
      sound.play('saved');
      if(form.isConnected&&modalOpen)showEvidence(item,true);
    }catch(e){error.textContent=e.message;}
    finally{controls.forEach(control=>control.disabled=false);}
  };
}

function metadataPanel(item,mark){
  const fields=Object.entries(item.metadata);
  if(!fields.length)return '';
  return `${mark?'<p>Centang detail penting sebelum menganalisis bukti. Detail yang kamu pilih akan muncul di jurnal.</p>':''}
    <div class="metadata ${item.station==='files'?'file-fields':''}">${fields.map(([key,value],i)=>{
      const selectable=mark&&value!=null;
      const volume=key==='Byte terkirim'&&value&&/^[1-9]\d*000000$/.test(value)
        ?` (${value.slice(0,-6)} MB)`:'';
      return `<div>${selectable?`<input type="checkbox" id="indicator-${i}" name="indicator" value="${escape(key)}">`:''}
        <span>${explain(key)}<strong>${escape(value??'Belum diketahui')}${escape(volume)}</strong></span>
        ${selectable?`<label for="indicator-${i}" aria-label="${escape(key)}"></label>`:''}</div>`;
    }).join('')}</div>`;
}

async function inspect(id,practice=false){
  showEvidence(await api(practice?'practice/inspect':'inspect',{evidenceId:id}),practice);
  sound.play('click');
}

function showEvidence(e,practice){
  const findings=practice?[]:state.active.findings.filter(f=>f.evidenceId===e.id);
  const hints={
    'net-flow':'Apakah alamat tujuan transfer terdaftar?',
    'invoice-file':'Apakah ekstensi terakhir sesuai dengan format berkas acuan?'
  };
  const hint=!practice&&hints[e.id];
  const mark=hint&&!findings.length;
  const raw=`<pre class="raw-evidence">${escape(e.raw)}</pre>`;
  modal(e.title,practice?'LATIHAN / '+stations[e.station]:'BUKTI KASUS / '+e.id,`
    <div class="source-label">SUMBER: ${explain(e.source)}</div>
    <div class="info-strip">${explain(e.summary)}</div>
    ${metadataPanel(e,mark)}
    ${hint?`<p>${explain(hint)}</p>`:''}
    ${e.id==='process-net'||e.id==='process-log'?`<p>${explain('Proses induk (parent process) membantu menelusuri asal proses ini.')}</p>`:''}
    ${practice||hint?`<details><summary>Lihat teks mentah</summary>${raw}</details>`:raw}
    <div id="analysis" role="status">${findings.map(findingCard).join('')}</div>
    <div class="modal-actions">
      <button class="button secondary" data-station="${escape(e.station)}">← ${escape(stations[e.station])}</button>
      ${practice?`<button class="button primary" data-practice-analyze="${escape(e.id)}">Analisis latihan</button>`:
        `<button class="button primary" data-analyze="${escape(e.id)}">${findings.length?'Lihat temuan di jurnal':'Analisis & catat temuan'} →</button>`}
    </div>`);
}
function riskLabel(level){
  const label={LOW:'Rendah',MEDIUM:'Sedang',HIGH:'Tinggi'}[level];
  return label?`Risiko: ${label} (${level})`:level;
}
function findingCard(f){
  const evidence=state.active?.evidences.find(e=>e.id===f.evidenceId);
  return `<div class="find-card">
    <strong>${escape(f.category)} · ${escape(riskLabel(f.severity))}</strong>
    <p>${explain(f.explanation)}</p>
    <small class="muted">${evidence?`Sumber: ${escape(f.evidenceId)} · ${escape(evidence.title)}`:'Latihan mandiri · Tidak memengaruhi skor kasus'}</small>
  </div>`;
}
function journal(tab,delay=0){
 if(!state)return;
 sound.play('journal',delay);
 const a=state.active;
 if(!tab)tab=guidance().target==='history'?'history':'findings';
 const tabs='<div class="notebook-tabs"><button data-tab="findings" class="'+(tab==='findings'?'selected':'')+'">Temuan aktif</button><button data-tab="notes" class="'+(tab==='notes'?'selected':'')+'">Catatan</button><button data-tab="history" class="'+(tab==='history'?'selected':'')+'">Riwayat & laporan</button></div>';
 let content='';
if(tab==='history'){content=state.history.length?state.history.map(r=>'<div class="history-row"><span class="mint">#'+r.id+'</span><div><strong>'+escape(state.cases.find(c=>c.id===r.case_id)?.title)+'</strong><small>'+escape(r.completed_at)+' UTC · Skor '+r.score+'/100</small></div><a class="button secondary" href="api/report?id='+r.id+'" download>Laporan TXT ↓</a></div>').join(''):'<div class="empty-state">Selesaikan satu kasus untuk melihat dan mengunduh laporannya di sini.</div>';}
else if(!a)content='<div class="empty-state"><div class="large-icon">▤</div><p>Belum ada kasus aktif. Buka Papan misi untuk memilih kasus.</p></div>';
else if(tab==='notes'){content='<p>Catat hal penting dan pertanyaan yang masih perlu dijawab. Klik Simpan catatan sebelum menutup jurnal.</p><label>Catatan investigasi<textarea id="notesInput" maxlength="4000" rows="7">'+escape(a.notes)+'</textarea></label><div class="modal-actions"><button class="button primary" data-save-notes>Simpan catatan</button></div>';}
else {
 const step=guidance();
 content=`<div class="info-strip">${explain(a.briefing)}</div>
   <p class="source-label">${a.analyzedCount} / ${a.evidences.length} BUKTI DIANALISIS · WAWANCARA ${a.interviewed?'SELESAI':'BELUM'}</p>
   ${a.findings.map(findingCard).join('')}
   ${step.target==='journal'?`<p>Bandingkan temuan di atas. Bukti mana yang mendukung kesimpulanmu?</p>
     <div class="modal-actions"><button class="button primary" data-reviewed>Selesai meninjau →</button></div>`
     :`<p class="quest-line">${explain(step.text)}</p>`}`;
}
modal('Jurnal kasus',a&&tab!=='history'?a.title:'ARSIP INVESTIGASI',tabs+content);}
const draftKey=()=>state?'verdict-'+state.user.id+'-'+state.active?.id:'';
function verdict(){const a=state.active;if(a.analyzedCount<2){toast(guidance().text);return;}let draft={};try{draft=JSON.parse(sessionStorage.getItem(draftKey())||'{}');}catch{}
sound.play('click');
modal('Susun kesimpulan','MEJA KEPUTUSAN / '+a.title,`
  <form id="verdictForm">
    <label>Keputusan<select id="verdictSelect" required>
      <option value="">Pilih kesimpulan…</option>
      <option value="CONFIRMED">Terkonfirmasi — insiden terbukti</option>
      <option value="SUSPICIOUS">Mencurigakan — perlu pemeriksaan lanjutan</option>
      <option value="INSUFFICIENT_EVIDENCE">Bukti tidak cukup — indikasi belum jelas</option>
    </select></label>
    <div class="objective-label">BUKTI PENDUKUNG · PILIH MINIMAL SATU</div>
    ${a.evidences.filter(e=>e.analyzed).map((e,i)=>`<div class="citation">
      <input type="checkbox" name="citation" id="citation-${i}" value="${escape(e.id)}" ${draft.citations?.includes(e.id)?'checked':''}>
      <span><label for="citation-${i}">${escape(e.id)} · ${escape(e.title)}</label>
        <small>${explain(a.findings.find(f=>f.evidenceId===e.id)?.explanation)}</small></span></div>`).join('')}
    ${conclusionGuide}
    <label>Alasan dan tindakan lanjutan (30–2.000 karakter)
      <textarea id="reasonInput" aria-describedby="conclusionSteps" minlength="30" maxlength="2000" required rows="5" placeholder="Saya menemukan … Bukti … menunjukkan … Karena itu, saya memilih … Saya menyarankan …">${escape(draft.reason)}</textarea>
    </label>
    <details><summary>Cara menghitung skor</summary>
      <p>Setiap bukti yang dianalisis bernilai 10 poin dan setiap bukti yang dicentang bernilai 5 poin. Wawancara bernilai 5 poin dan keputusan yang tepat bernilai 35 poin.</p>
      <p>Kelengkapan alasan bernilai 15 poin. Sistem mencari tiga konsep berdasarkan kata kunci. Setiap konsep yang dikenali bernilai 5 poin.</p>
    </details>
    <p class="muted">Setelah dikirim, keputusan ini tidak bisa diubah. Kamu bisa mengulang kasus dari Papan misi.</p>
    <div id="verdictError" class="form-error" role="alert"></div>
    <div class="modal-actions"><button class="button secondary" type="button" data-tab="findings">Tinjau jurnal</button>
      <button class="button primary" type="submit">Kirim keputusan →</button></div>
  </form>`);
$('verdictSelect').value=draft.verdict||'';
const saveDraft=()=>{try{sessionStorage.setItem(draftKey(),JSON.stringify({verdict:$('verdictSelect').value,reason:$('reasonInput').value,citations:[...document.querySelectorAll('[name=citation]:checked')].map(e=>e.value)}));}catch{}};
$('verdictForm').oninput=saveDraft;$('verdictForm').onchange=saveDraft;
$('verdictForm').onsubmit=async e=>{
  e.preventDefault();
  const btn=e.target.querySelector('[type=submit]'),error=$('verdictError');
  const key=draftKey(),reason=$('reasonInput').value;
  btn.disabled=true;
  try{
    const r=await api('submit',{verdict:$('verdictSelect').value,reason,
      citations:[...e.target.querySelectorAll('[name=citation]:checked')].map(box=>box.value)});
    try{sessionStorage.removeItem(key);}catch{}
    const levelUp=r.state.progress.level>state.progress.level;
    setState(r.state);
    result(r,reason,levelUp);
  }catch(e){error.textContent=e.message;}
  finally{if(btn.isConnected)btn.disabled=false;}
};
}
function result({result:v,runId,firstFinish},reason,levelUp){
  const evaluation=`
    ${levelUp?`<div class="info-strip">Naik ke level ${state.progress.level} · ${grades[Math.min(state.progress.level-1,3)]}</div>`:''}
    ${evaluationHtml(v,reason)}
    <p class="muted">Laporan dan evaluasi tersimpan di jurnal. XP hanya bertambah jika skor terbaikmu meningkat.</p>
    <div class="modal-actions">
      <a class="button secondary" href="api/report?id=${runId}" download>Unduh laporan TXT ↓</a>
      <button class="button primary" data-missions>Papan misi →</button>
    </div>`;
  if(firstFinish){
    sound.play('campaign');
    return showVictory(`<section class="final-evaluation"><h3>Evaluasi kasus terakhir · #${runId}</h3>${evaluation}</section>`);
  }
  sound.play(v.passed?'passed':'failed');
  if(levelUp)sound.play('level',1.2);
  modal('Hasil investigasi','EVALUASI KASUS / #'+runId,evaluation);
}
function profile(){
 const {user,progress:p,campaign:c}=state;
 modal('Identitas investigator','PROFIL PERSONEL',`
   <div class="info-strip"><strong>${escape(user.displayName)}</strong><br>@${escape(user.username)} · ${grades[Math.min(p.level-1,3)]}</div>
   <div class="profile-stats"><div><strong>${p.level}</strong><small>LEVEL</small></div>
     <div><strong>${p.xp}</strong><small>TOTAL XP</small></div>
     <div><strong>${c.passed}/${state.cases.length}</strong><small>KASUS LULUS</small></div></div>
   <p>Nama investigator ini tercantum di setiap laporan. Progres, posisi, catatan yang kamu simpan, dan riwayat kasus tersimpan di server CyberCase.</p>
   <div class="modal-actions">
     <button class="button secondary" data-finale="badges">Pencapaian & pembelajaran</button>
     ${c.complete?'<button class="button primary" data-finale="recap">Penghargaan & sertifikat</button>':''}
   </div>
   <div class="modal-actions"><a class="button secondary" href="riwayat">Lihat riwayat laporan</a><button class="button danger" data-logout>Keluar akun</button></div>`);
}
function finale(page){
 if(page==='office')return closeModal();
 if(page==='badges')return modal('Pencapaian','PROFIL PERSONEL',achievements(state));
 if(page==='recap'&&state.campaign.complete)showVictory();
}
function showVictory(evaluation=''){
 modal('Misi telah selesai','CYBERCASE / UNIT FORENSIK DIGITAL',victory(state)+evaluation);
 countScore($('campaignScore'),state.campaign.total);
}
function tutorial(step=1){
 const page=tutorialPage(step,!!state.active);
 modal(page.title,`TUTORIAL · ${step} / 3`,page.html);
}
function help(){
  sound.play('click');
 modal('Cara bermain','PANDUAN INVESTIGATOR',`
  <button class="button secondary" data-tour="1">Ulangi tutorial singkat</button>
  <div class="info-strip">Ikuti tanda seru kuning untuk menemukan tujuan berikutnya. Klik atau ketuk objek agar karaktermu mendekat. Jika berjalan sendiri, tekan E saat nama objek muncul.</div>
  <ol class="guide-steps">
    <li><strong>Pilih kasus.</strong> Buka Papan misi di kanan atas kantor atau gunakan tombol di bawah catatan kasus.</li>
    <li><strong>Temui petugas.</strong> Raka berada di kiri dekat rak server, Sari di tengah, dan Naya di kanan. Lihat nama yang perlu kamu temui di catatan kasus.</li>
    <li><strong>Periksa bukti.</strong> Terminal Log ada di kiri, Meja Berkas di kiri bawah, dan Terminal Jaringan di kanan. Buka bukti lalu pilih Analisis &amp; catat temuan.</li>
    <li><strong>Buka jurnal.</strong> Tekan J untuk membandingkan temuan. Kamu juga bisa menulis catatan dan mengunduh laporan kasus yang sudah selesai.</li>
    <li><strong>Kirim keputusan.</strong> Setelah menganalisis minimal dua bukti, buka Meja Keputusan di tengah atas. Pilih kesimpulan, centang bukti pendukung, lalu tulis alasanmu.</li>
  </ol>
  ${conclusionGuide}
  <p><kbd>WASD</kbd> atau tombol panah untuk berjalan. Tekan <kbd>Esc</kbd> untuk menutup panel.</p>
  <p>Skor minimal 70 membuka kasus berikutnya. Setiap kenaikan satu poin pada skor terbaik memberi 5 XP. Kamu naik satu level setiap 500 XP.</p>
  <h3>Penghargaan akhir</h3>
  <p>Lulus ketiga kasus untuk membuka sertifikat di profil. Predikat mengikuti jumlah skor terbaik: Baik (210–239), Sangat Baik (240–269), Istimewa (270–299), dan Sempurna (300). Buka Pencapaian untuk melihat lencana dan rekap pembelajaran.</p>
  <h3>Kamus forensik</h3>
  <div class="glossary">${Object.keys(glossary).map(explain).join(' ')}</div>
  <p class="muted">Semua kejadian kasus menggunakan waktu Jakarta (WIB). Latihan tidak mengubah skor kasus.</p>`);
}
$('modalContent').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.matches('[type=submit],#sampleData,[data-term]'))return;action(b,async()=>{if(b.dataset.start){setState(await api('start',{caseId:b.dataset.start}));sound.play('saved');closeModal();toast(guidance().text);}
else if(b.dataset.finale)finale(b.dataset.finale);
else if(b.dataset.tour){
  const step=b.dataset.tour;
  if(step==='exit')closeModal();
  else if(step==='missions')missions();
  else if(step==='retry')$('tourFeedback').textContent='FAILED berarti percobaan masuk gagal. Coba pilih baris lainnya.';
  else tutorial(Number(step));
}
else if(b.hasAttribute('data-reviewed')){
  reviewedRun=state.active.id;
  try{sessionStorage.setItem(reviewKey(),'yes');}catch{}
  renderQuest();
  closeModal();
  toast(guidance().text);
}
else if(b.dataset.loginLab)loginLab();
else if(b.dataset.practice)practiceForm(b.dataset.practice);
else if(b.dataset.practiceInspect)await inspect(b.dataset.practiceInspect,true);
else if(b.dataset.practiceAnalyze){
  const output=$('analysis');
  sound.play('scan');
  const findings=await api('practice/analyze',{evidenceId:b.dataset.practiceAnalyze});
  output.innerHTML=findings.map(findingCard).join('');
  output.scrollIntoView({block:'nearest'});
}
else if(b.dataset.inspect)await inspect(b.dataset.inspect);
else if(b.dataset.analyze){
  const found=state.active.evidences.find(e=>e.id===b.dataset.analyze);
  if(!found.analyzed){
    sound.play('scan');
    const indicators=[...$('modalContent').querySelectorAll('[name=indicator]:checked')].map(el=>el.value);
    setState(await api('analyze',{evidenceId:found.id,indicators}));
    sound.play('saved',.32);
    $('toast').hidden=true;
  }
  journal(undefined,found.analyzed?0:.55);
}
else if(b.dataset.station)await station(b.dataset.station);
else if(b.dataset.tab)journal(b.dataset.tab);
else if(b.hasAttribute('data-save-notes')){setState(await api('notes',{notes:$('notesInput').value}));sound.play('saved');toast('Catatan investigasi tersimpan.');}
else if(b.hasAttribute('data-missions'))missions();
else if(b.hasAttribute('data-logout')){await savePosition();await api('logout',{});leaveOffice();}});});
api('state').then(s=>setState(s,true)).catch(e=>{if(e.status!==401)$('authError').textContent=e.message;});

