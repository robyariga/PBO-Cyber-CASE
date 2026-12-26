import {World} from './world.js';
const appUrl = new URL('./', import.meta.url);
const visualTheme=document.createElement('link');
visualTheme.rel='stylesheet';visualTheme.href=new URL('style25.css', appUrl).href;document.head.appendChild(visualTheme);
const shiftLabel=document.querySelector('.scene-tag span');
if(shiftLabel)shiftLabel.textContent=new Intl.DateTimeFormat('id-ID',{day:'2-digit',month:'short'}).format(new Date()).toUpperCase()+' · SHIFT AKTIF';
document.querySelector('.scene-card').append(document.querySelector('.mobile-controls'));
const $=id=>document.getElementById(id);
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state=null,register=false,modalOpen=false,dialogueOpen=false,sound=false,audio=null,toastTimer,saveTimer,lastSaved=0,lastFocus=null;
const names={raka:'Raka · Administrator sistem',sari:'Sari · Staf arsip',naya:'Naya · Analis jaringan'};
const stations={logs:'Terminal Log',network:'Terminal Jaringan',files:'Meja Berkas'};
const grades=['Kadet','Analis junior','Analis forensik','Investigator utama'];
const mapCard=document.createElement('div');mapCard.className='map-card';
const mapHeading=document.createElement('div');mapHeading.className='map-heading';
const mapTitle=document.createElement('span');mapTitle.textContent='PETA KANTOR';
const mapNorth=document.createElement('span');mapNorth.textContent='N ↑';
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
function beep(freq=440){if(!sound)return;try{audio??=new AudioContext();audio.resume();const osc=audio.createOscillator(),gain=audio.createGain();osc.type='sine';osc.frequency.value=freq;gain.gain.setValueAtTime(.025,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.1);osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(audio.currentTime+.11);}catch{}}
function toast(text){$('toast').textContent=text;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4400);}
async function api(path,data){let response;try{response=await fetch(new URL('api/'+path, appUrl),{method:data===undefined?'GET':'POST',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});}catch{throw Error('Server tidak terhubung. Pastikan terminal CyberCase masih berjalan.');}let value;try{value=await response.json();}catch{throw Error('Respons server tidak dapat dibaca.');}if(!response.ok){if(response.status===401&&state){state=null;world.enabled=false;closeModal();closeDialogue();$('authScreen').hidden=false;}$('saveStatus').textContent=response.status>=500?'Gagal menyimpan · coba lagi':'Progres tersimpan otomatis';throw Error(value.error||'Permintaan gagal.');}return value;}
async function action(button,fn){if(button?.disabled)return;if(button)button.disabled=true;try{await fn();beep();}catch(e){toast(e.message);}finally{if(button?.isConnected)button.disabled=false;}}
const world=new World($('world'),{interact:o=>action(null,()=>interact(o)),blocked:()=>modalOpen||dialogueOpen||!$('authScreen').hidden,hint:o=>{const h=$('interactHint');h.hidden=!o||modalOpen||dialogueOpen;if(o)h.querySelector('span').textContent=o.name;},move:p=>{drawMinimap(p);const x=Math.round(p.x),y=Math.round(p.y);$('coords').textContent=x+' : '+y;lastSaved=Date.now();$('saveStatus').textContent='Menyimpan posisi…';clearTimeout(saveTimer);saveTimer=setTimeout(savePosition,900);},room:name=>$('roomName').textContent=name,toast});
drawMinimap(world.player);
async function savePosition(){if(!state)return;try{await api('position',{x:world.player.x,y:world.player.y});$('saveStatus').textContent='Progres tersimpan otomatis';lastSaved=0;}catch(e){$('saveStatus').textContent='Posisi belum tersimpan · koneksi terputus';}}
setInterval(()=>{if(state&&lastSaved&&Date.now()-lastSaved>5000)savePosition();},5000);
function setState(s,initial=false){state=s;world.enabled=true;world.quest=s.active;$('authScreen').hidden=true;$('playerName').textContent=s.user.displayName;const lv=s.progress.level;$('playerRank').textContent='LV. '+String(lv).padStart(2,'0')+' · '+(grades[Math.min(lv-1,3)]);$('levelLabel').textContent='LV. '+String(lv).padStart(2,'0');$('xpLabel').textContent=s.progress.xp%500+' / 500 XP · '+s.progress.xp+' total';$('xpFill').style.width=(s.progress.xp%500)/5+'%';$('journalCount').textContent=s.active?.analyzedCount??s.history.length;if(initial){world.setPosition(s.position.x,s.position.y);drawMinimap(world.player);$('coords').textContent=Math.round(world.player.x)+' : '+Math.round(world.player.y);}renderQuest();}
function renderQuest(){const a=state.active;let html;
if(!a){const next=state.cases.find(c=>c.unlocked&&c.bestScore<70);html='<p class="case-code">'+(next?'MENUNGGU PENUGASAN':'SEMUA KASUS TUNTAS')+'</p><h2>'+(next?'Jejak berikutnya<br>menantimu.':'Kebenaran<br>terungkap.')+'</h2><p class="case-description">'+(next?'Temui papan misi di dinding belakang untuk menerima kasus. Setiap bukti membawa potongan cerita baru.':'Tiga kasus sudah kamu selesaikan. Kunjungi jurnal untuk mengunduh laporan atau ulangi kasus demi memperbaiki skor.')+'</p><div class="objective-label">LANGKAH SELANJUTNYA</div><div class="objective"><i>1</i><span>Buka papan misi</span></div><div class="objective"><i>2</i><span>Terima berkas investigasi</span></div><div class="quest-line">◆ Petunjuk: klik papan bukti di dinding kanan atas.</div>';}
else{const c=state.cases.find(c=>c.id===a.caseId),count=a.analyzedCount;html='<p class="case-code">'+escape(c.subtitle)+'</p><h2>'+escape(a.title)+'</h2><p class="case-description">'+escape(c.description)+'</p><div class="objective-label">OBJEKTIF AKTIF</div>'+objective(true,'Terima briefing kasus')+objective(a.interviewed,'Wawancarai '+a.npc[0].toUpperCase()+a.npc.slice(1))+a.evidences.map(e=>objective(e.analyzed,'Analisis '+e.title)).join('')+objective(false,'Kirim keputusan & alasan')+'<div class="quest-line">◆ '+(count<a.evidences.length?'Bukti tersebar di tiga workstation.':'Semua bukti dianalisis. Bawa kesimpulan ke meja keputusan.')+'</div>';}
$('questPanel').innerHTML=html;}
function objective(done,text){return '<div class="objective '+(done?'done':'')+'"><i>'+(done?'✓':'')+'</i><span>'+escape(text)+'</span></div>';}
function modal(title,eyebrow,html,wide=false){closeDialogue();world.stop();lastFocus=document.activeElement;modalOpen=true;$('interactHint').hidden=true;$('modalTitle').textContent=title;$('modalEyebrow').textContent=eyebrow;$('modalContent').innerHTML=html;$('modal').classList.toggle('wide',wide);$('modalBackdrop').hidden=false;$('closeModal').focus();}
function closeModal(){modalOpen=false;$('modalBackdrop').hidden=true;if(lastFocus?.isConnected)lastFocus.focus();else $('world').focus();}
function closeDialogue(){dialogueOpen=false;$('dialogue').hidden=true;world.stop();}
$('closeModal').onclick=closeModal;
$('modalBackdrop').addEventListener('click',e=>{if(e.target===$('modalBackdrop'))closeModal();});
window.addEventListener('keydown',e=>{if(e.key==='Escape'){if(dialogueOpen)closeDialogue();else if(modalOpen)closeModal();}if(e.key.toLowerCase()==='j'&&state&&!modalOpen&&!dialogueOpen&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)){e.preventDefault();journal();}if(modalOpen&&e.key==='Tab'){const items=[...$('modal').querySelectorAll('button:not(:disabled),input,textarea,select,a[href]')].filter(e=>e.offsetParent!==null),first=items[0],last=items[items.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
$('officeBtn').onclick=()=>{closeModal();closeDialogue();$('world').focus();};
$('missionBtn').onclick=()=>state&&missions();
$('journalBtn').onclick=()=>state&&journal();
$('helpBtn').onclick=()=>help();
$('profileBtn').onclick=()=>state&&profile();
$('mobileInteract').onclick=()=>dialogueOpen?closeDialogue():world.interact();
$('soundBtn').onclick=()=>{sound=!sound;$('soundBtn').textContent='♫ '+(sound?'ON':'OFF');$('soundBtn').setAttribute('aria-label',sound?'Matikan suara':'Aktifkan suara');beep();};
$('authToggle').onclick=()=>{register=!register;$('displayLabel').hidden=!register;$('authForm').elements.displayName.required=register;$('authTitle').textContent=register?'Identitas baru. Cerita baru.':'Selamat datang kembali.';$('authSubtitle').textContent=register?'Buat akun lokal dan mulai kasus pertamamu.':'Login untuk melanjutkan investigasimu.';$('authSubmit').textContent=register?'Daftar & mulai investigasi →':'Masuk ke kantor →';$('authSwitchText').textContent=register?'Sudah punya identitas?':'Belum punya identitas?';$('authToggle').textContent=register?'Login di sini':'Daftar investigator';$('authForm').elements.password.autocomplete=register?'new-password':'current-password';$('authError').textContent='';};
$('authForm').onsubmit=async e=>{e.preventDefault();const f=e.target,b=$('authSubmit');b.disabled=true;$('authError').textContent='';try{setState(await api(register?'register':'login',{username:f.elements.username.value,displayName:f.elements.displayName.value,password:f.elements.password.value}),true);f.elements.password.value='';toast(register?'Selamat bergabung. Buka papan misi untuk penugasan pertamamu.':'Selamat kembali di unit, '+state.user.displayName+'.');$('world').focus();}catch(e){$('authError').textContent=e.message;}finally{b.disabled=false;}};
function missions(){if(!state)return;modal('Arsip penugasan','PAPAN MISI / 3 KASUS', '<div class="info-strip">Lulus dengan skor minimal 70 untuk membuka kasus berikutnya. Ulangi kasus untuk memperbaiki skor; XP dihitung dari peningkatan skor terbaik.</div><div class="mission-grid">'+state.cases.map(c=>'<article class="mission-card '+(!c.unlocked?'locked':'')+'"><div class="mission-number">'+String(c.order).padStart(2,'0')+'</div><small>'+escape(c.subtitle.split(' / ')[1])+'</small><h3>'+escape(c.title)+'</h3><p>'+escape(c.description)+'</p><small>'+(c.bestScore?'TERBAIK '+c.bestScore+'/100':c.unlocked?'TERSEDIA':'TERKUNCI · LULUS KASUS '+(c.order-1))+'</small><button class="button '+(c.unlocked?'primary':'secondary')+' full" data-start="'+c.id+'" '+(!c.unlocked||state.active&&state.active.caseId!==c.id?'disabled':'')+'>'+(state.active?.caseId===c.id?'Lanjutkan kasus':c.bestScore?'Ulangi kasus':'Terima kasus')+' →</button></article>').join('')+'</div>'+(state.active?'<p class="muted">Selesaikan kasus aktif sebelum menerima penugasan lain. Progres aktif tetap tersimpan saat halaman ditutup.</p>':''),true);}
async function interact(o){if(!state)return;if(o.id==='board'){missions();return;}if(o.kind==='npc'){let dialog;if(state.active){const result=await api('interview',{npc:o.id});setState(result.state);dialog=result.dialog;}else dialog=o.id==='raka'?'Selamat datang di unit. Terima penugasan melalui papan misi di dinding kanan. Gunakan tiga workstation untuk meninjau bukti, lalu serahkan keputusan di meja tengah.':'Belum ada berkas aktif. Ambil kasus dari papan misi di dinding kanan; saya akan membantu jika terkait bidang saya.';showDialogue(names[o.id],dialog);return;}if(o.kind==='station')return station(o.id);if(!state.active){toast('Terima kasus dari papan misi terlebih dahulu.');return;}if(o.kind==='report')verdict();}
function showDialogue(name,text){world.stop();dialogueOpen=true;$('interactHint').hidden=true;$('dialogue').innerHTML='<div class="dialogue-name">'+escape(name)+'</div><p>'+escape(text)+'</p><button class="button primary" id="dialogueClose">Mengerti · lanjutkan →</button>';$('dialogue').hidden=false;$('dialogueClose').onclick=()=>{closeDialogue();$('world').focus();};$('dialogueClose').focus();}
function loginLab(){
  modal('Simulasi login','TERMINAL LOG / LATIHAN',`
    <form id="loginLab" class="login-lab">
      <p class="info-strip">Bandingkan hasil untuk 4 dan 5 kegagalan dari IP yang sama. Latihan ini tidak mengubah jurnal atau skor.</p>
      <div class="lab-fields">
        <label>IP sumber<input name="ip" value="192.0.2.10" required maxlength="15" autocomplete="off"></label>
        <label>Jumlah login gagal<input name="failures" type="number" value="4" step="1" required></label>
        <label>Setelah itu<select name="success">
          <option value="no">Tidak ada login berhasil</option>
          <option value="yes">Ada login berhasil</option>
        </select></label>
      </div>
      <div class="modal-actions">
        <button class="button secondary" type="button" data-station="logs">Kembali ke terminal</button>
        <button type="submit" class="button primary">Uji log</button>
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
    try{
      const result=await api('simulate-login',data);
      output.dataset.level=result.severity;
      output.innerHTML='<strong>'+escape(result.severity)+'</strong> '+escape(result.summary)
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
      <span><strong>${escape(e.title)}</strong><small>${escape(e.id)}</small></span>
      <span>${e.analyzed?'✓ Dianalisis':'Periksa →'}</span>
    </button>`).join('')}</div>`;
}

async function station(id){
  const campaign=state.active?.evidences.filter(e=>e.station===id)||[];
  modal(stations[id],'WORKSTATION / AKSES BUKTI',
    (campaign.length?`<div class="info-strip">${escape(state.active.briefing)}</div>${evidenceList(campaign)}`:'')+
    (id==='logs'?'<div class="modal-actions"><button class="button secondary" data-login-lab="open">Simulasi login</button></div>':`
      <section class="practice-list">
        <h3>Latihan sesi ini</h3>
        <p>Gunakan metadata sintetis. Latihan terpisah dari jurnal dan skor kampanye.</p>
        <div id="samples" role="status">Memuat bukti…</div>
        <div class="modal-actions"><button class="button secondary" data-practice="${id}">Tambah bukti latihan</button></div>
      </section>`));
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
      <div class="info-strip">${network?'Gunakan IPv4 desimal, port 1–65535 dan byte bulat mulai dari 0.'
        :'Hanya nama berkas yang wajib. Ekstensi diambil dari bagian terakhir nama. Masukkan 64 karakter heksadesimal per hash atau kosongkan.'}</div>
      <div class="lab-fields">${network?`
        <label>IPv4 sumber<input name="sourceIp" required placeholder="10.0.0.12"></label>
        <label>IPv4 tujuan<input name="destinationIp" required placeholder="203.0.113.25"></label>
        <label>Port tujuan<input name="destinationPort" required inputmode="numeric" placeholder="4444"></label>
        <label>Byte terkirim<input name="bytes" required inputmode="numeric" placeholder="4096"></label>
        <label>Status tujuan<select name="approved" required>
          <option value="">Pilih status…</option><option value="yes">Terdaftar</option><option value="no">Tidak terdaftar</option>
        </select></label>`:`
        <label>Nama berkas<input name="fileName" maxlength="255" required placeholder="invoice.pdf.exe"></label>
        <label>Signature deklaratif<input name="signature" maxlength="120" placeholder="PE32 / MZ"></label>
        <label class="hash-input">SHA-256 aktual<input name="actual" spellcheck="false"></label>
        <label class="hash-input">SHA-256 baseline<input name="baseline" spellcheck="false"></label>`}
      </div>
      <div class="form-error" role="alert"></div>
      <div class="modal-actions">
        <button type="button" class="button secondary" data-station="${id}">← Workstation</button>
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
      if(form.isConnected&&modalOpen)showEvidence(item,true);
    }catch(e){error.textContent=e.message;}
    finally{controls.forEach(control=>control.disabled=false);}
  };
}

function metadataPanel(item,mark){
  const fields=Object.entries(item.metadata);
  if(!fields.length)return '';
  return `${mark?'<p>Tandai kolom yang mendukung pengamatanmu. Pilihanmu ikut tercatat di jurnal.</p>':''}
    <div class="metadata ${item.station==='files'?'file-fields':''}">${fields.map(([key,value])=>{
      const selectable=mark&&value!=null;
      const tag=selectable?'label':'div';
      return `<${tag}>${selectable?`<input type="checkbox" name="indicator" value="${escape(key)}">`:''}
        <span>${escape(key)}<strong>${escape(value??'Belum diketahui')}</strong></span></${tag}>`;
    }).join('')}</div>`;
}

async function inspect(id,practice=false){
  showEvidence(await api(practice?'practice/inspect':'inspect',{evidenceId:id}),practice);
}

function showEvidence(e,practice){
  const findings=practice?[]:state.active.findings.filter(f=>f.evidenceId===e.id);
  const hints={
    'net-flow':'Bandingkan volume dan status tujuan dengan izin transfer. Buka Log proxy TLS di Terminal Log: apa yang bisa diketahui tentang isi transfer?',
    'invoice-file':'Bandingkan nama lengkap, signature dan kedua hash. Untuk memeriksa eksekusi, buka Pohon proses 09.31 di Terminal Log.'
  };
  const hint=!practice&&hints[e.id];
  const mark=hint&&!findings.length;
  const raw=`<pre class="raw-evidence">${escape(e.raw)}</pre>`;
  modal(e.title,(practice?'LATIHAN':'BUKTI DIGITAL')+' / '+e.id,`
    <div class="source-label">SUMBER: ${escape(e.source)}</div>
    <div class="info-strip">${escape(e.summary)}</div>
    ${metadataPanel(e,mark)}
    ${hint?`<p>${hint}</p>`:''}
    ${practice||hint?`<details><summary>Lihat teks mentah</summary>${raw}</details>`:raw}
    <div id="analysis" role="status">${findings.map(findingCard).join('')}</div>
    <div class="modal-actions">
      <button class="button secondary" data-station="${escape(e.station)}">← Workstation</button>
      ${practice?`<button class="button primary" data-practice-analyze="${escape(e.id)}">Analisis latihan</button>`:
        `<button class="button primary" data-analyze="${escape(e.id)}">${findings.length?'Lihat temuan di jurnal':'Analisis & catat temuan'} →</button>`}
    </div>`);
}
function findingCard(f){return '<div class="find-card"><strong>'+escape(f.severity)+' / '+escape(f.category)+'</strong><p>'+escape(f.explanation)+'</p><small class="muted">Sumber: '+escape(f.evidenceId)+'</small></div>';}
function journal(tab='findings'){if(!state)return;const a=state.active;const tabs='<div class="notebook-tabs"><button data-tab="findings" class="'+(tab==='findings'?'selected':'')+'">Temuan aktif</button><button data-tab="notes" class="'+(tab==='notes'?'selected':'')+'">Catatan</button><button data-tab="history" class="'+(tab==='history'?'selected':'')+'">Riwayat & laporan</button></div>';let content='';
if(tab==='history'){content=state.history.length?state.history.map(r=>'<div class="history-row"><span class="mint">#'+r.id+'</span><div><strong>'+escape(state.cases.find(c=>c.id===r.case_id)?.title)+'</strong><small>'+escape(r.completed_at)+' UTC · Skor '+r.score+'/100</small></div><a class="button secondary" href="api/report?id='+r.id+'" download>Laporan TXT ↓</a></div>').join(''):'<div class="empty-state">Belum ada investigasi selesai.</div>';}
else if(!a)content='<div class="empty-state"><div class="large-icon">▤</div><p>Belum ada kasus aktif. Terima penugasan di papan misi.</p></div>';
else if(tab==='notes'){content='<p>Catatan pribadi untuk membantu menyusun kesimpulan. Klik simpan sebelum menutup.</p><label>Catatan investigasi<textarea id="notesInput" maxlength="4000" rows="7">'+escape(a.notes)+'</textarea></label><div class="modal-actions"><button class="button primary" data-save-notes>Simpan catatan</button></div>';}
else content='<div class="info-strip">'+escape(a.briefing)+'</div><p class="source-label">'+a.analyzedCount+' / '+a.evidences.length+' BUKTI DIANALISIS · WAWANCARA '+(a.interviewed?'SELESAI':'BELUM')+'</p>'+(a.analyzedCount?a.findings.map(findingCard).join(''):'<div class="empty-state">Kunjungi workstation untuk memeriksa dan menganalisis bukti.</div>')+(a.analyzedCount>=2?'<p>Di meja keputusan, pilih ID bukti yang mendukung alasanmu.</p>':'');
modal('Jurnal investigator','INVESTIGATION NOTEBOOK',tabs+content);}
const draftKey=()=>state?'verdict-'+state.user.id+'-'+state.active?.id:'';
function verdict(){const a=state.active;if(a.analyzedCount<2){toast('Analisis minimal dua bukti sebelum membuat keputusan.');return;}let draft={};try{draft=JSON.parse(sessionStorage.getItem(draftKey())||'{}');}catch{}
modal('Susun kesimpulan','MEJA KEPUTUSAN / '+a.caseId,'<div class="info-strip">Nilai semua konteks. Skor: analisis 30 · rujukan 15 · wawancara 5 · keputusan 35 · konsep alasan 15. Skor 70 membuka kasus berikutnya.</div><form id="verdictForm"><label>Keputusan<select id="verdictSelect" required><option value="">Pilih kesimpulan…</option><option value="CONFIRMED">Terkonfirmasi — bukti cukup memastikan insiden</option><option value="SUSPICIOUS">Mencurigakan — indikasi ada, perlu verifikasi lanjutan</option><option value="INSUFFICIENT_EVIDENCE">Bukti tidak cukup — belum ada dasar indikasi yang memadai</option></select></label><div class="objective-label">RUJUK BUKTI YANG MENDUKUNG</div>'+a.evidences.filter(e=>e.analyzed).map(e=>'<label class="citation"><input type="checkbox" name="citation" value="'+e.id+'" '+(draft.citations?.includes(e.id)?'checked':'')+'><span>'+escape(e.title)+'</span></label>').join('')+'<label>Alasan & tindakan lanjutan<textarea id="reasonInput" minlength="30" maxlength="2000" required rows="5" placeholder="Hubungkan temuan spesifik, jelaskan apa yang sudah terbukti dan apa yang belum, lalu usulkan tindakan.">'+escape(draft.reason||'')+'</textarea></label><p class="muted">Penilaian alasan memakai konsep kata kunci, bukan penilaian AI. Keputusan final menutup run ini; kamu dapat mengulang kasus setelahnya.</p><div id="verdictError" class="form-error" role="alert"></div><div class="modal-actions"><button class="button secondary" type="button" data-tab="findings">Tinjau jurnal</button><button class="button primary" type="submit">Kirim keputusan →</button></div></form>');
$('verdictSelect').value=draft.verdict||'';
for(const box of $('verdictForm').querySelectorAll('[name=citation]')){
  const finding=a.findings.find(f=>f.evidenceId===box.value);
  const label=box.nextElementSibling;
  label.prepend(`${box.value} · `);
  const detail=document.createElement('small');
  detail.textContent=finding.explanation;
  label.append(detail);
}
const saveDraft=()=>{try{sessionStorage.setItem(draftKey(),JSON.stringify({verdict:$('verdictSelect').value,reason:$('reasonInput').value,citations:[...document.querySelectorAll('[name=citation]:checked')].map(e=>e.value)}));}catch{}};
$('verdictForm').oninput=saveDraft;$('verdictForm').onchange=saveDraft;
$('verdictForm').onsubmit=async e=>{e.preventDefault();const btn=e.target.querySelector('[type=submit]');btn.disabled=true;const key=draftKey();try{const r=await api('submit',{verdict:$('verdictSelect').value,reason:$('reasonInput').value,citations:[...document.querySelectorAll('[name=citation]:checked')].map(e=>e.value)});sessionStorage.removeItem(key);setState(r.state);result(r);}catch(e){$('verdictError').textContent=e.message;}finally{if(btn.isConnected)btn.disabled=false;}};
}
function result(r){const v=r.result;beep(v.passed?660:220);modal(v.passed?'Berkas terselesaikan.':'Tinjau kembali jejaknya.','EVALUASI INVESTIGASI / RUN #'+r.runId,'<div class="score-display"><div class="score-circle">'+v.score+'<small>DARI 100</small></div><div><h3>'+(v.passed?'Investigasi lulus':'Perlu investigasi ulang')+'</h3><p class="mint">+'+v.xpEarned+' XP · '+(v.correctVerdict?'Keputusan tepat':'Keputusan belum tepat')+'</p></div></div><div class="rubric">'+v.rubric.map(t=>'<div>'+escape(t)+'</div>').join('')+'</div><div class="find-card"><strong>CATATAN EVALUATOR</strong><p>'+escape(v.feedback)+'</p></div><p class="muted">'+(v.passed?'Kasus berikutnya terbuka bila masih tersedia.':'Ulangi kasus dari papan misi. Target kelulusan 70/100.')+' XP hanya bertambah ketika skor terbaik meningkat.</p><div class="modal-actions"><a class="button secondary" href="api/report?id='+r.runId+'" download>Unduh laporan TXT ↓</a><button class="button primary" data-missions>Papan misi →</button></div>');}
function profile(){const p=state.progress;modal('Identitas investigator','PROFIL PERSONEL','<div class="info-strip"><strong>'+escape(state.user.displayName)+'</strong><br>@'+escape(state.user.username)+' · '+grades[Math.min(p.level-1,3)]+'</div><div class="profile-stats"><div><strong>'+p.level+'</strong><small>LEVEL</small></div><div><strong>'+p.xp+'</strong><small>TOTAL XP</small></div><div><strong>'+Object.values(p.bestScores).filter(s=>s>=70).length+'/3</strong><small>KASUS LULUS</small></div></div><p>Progres, catatan tersimpan, riwayat run, dan posisi disimpan di SQLite. Identitas ini digunakan untuk semua laporan investigasi.</p><div class="modal-actions"><a class="button secondary" href="riwayat">Lihat riwayat laporan</a><button class="button danger" data-logout>Keluar akun</button></div>');}
function help(){modal('Panduan lapangan','MANUAL PERSONEL / CYBERCASE','<div class="info-strip">Misi: telusuri bukti digital dan berikan keputusan yang dapat dipertanggungjawabkan.</div><ol><li><strong>Terima kasus.</strong> Klik papan bukti di dinding kanan atas, atau dekati dan tekan E.</li><li><strong>Wawancarai NPC.</strong> Raka ada di dekat rak server kiri, Sari di tengah kantor, Naya di sebelah kanan.</li><li><strong>Periksa workstation.</strong> Terminal Log di kiri tengah, Meja Berkas di kiri bawah, dan Terminal Jaringan di tengah kanan. Klik objeknya, lalu Analisis.</li><li><strong>Tinjau jurnal.</strong> Tekan J untuk temuan, catatan pribadi, dan riwayat laporan.</li><li><strong>Kirim kesimpulan.</strong> Klik meja pimpinan di belakang tengah. Pilih verdict, rujuk bukti, dan jelaskan alasan serta tindakan.</li></ol><p><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> atau panah: bergerak · <kbd>E</kbd>: interaksi · <kbd>J</kbd>: jurnal · <kbd>Esc</kbd>: tutup.</p><p>Skor ≥70 membuka kasus berikutnya. XP = 5 × jumlah skor terbaik; naik level setiap 500 XP. Mengulang tanpa memperbaiki skor tidak menambah XP.</p><p class="muted">Game latihan edukasi. Semua data, tokoh, dan insiden fiktif; IP eksternal menggunakan rentang dokumentasi.</p>');}
$('modalContent').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.matches('[type=submit],#sampleData'))return;action(b,async()=>{if(b.dataset.start){setState(await api('start',{caseId:b.dataset.start}));closeModal();toast('Briefing diterima. Temui '+names[state.active.npc].split(' · ')[0]+' dan periksa tiga workstation.');}
else if(b.dataset.loginLab)loginLab();
else if(b.dataset.practice)practiceForm(b.dataset.practice);
else if(b.dataset.practiceInspect)await inspect(b.dataset.practiceInspect,true);
else if(b.dataset.practiceAnalyze){
  const output=$('analysis');
  const findings=await api('practice/analyze',{evidenceId:b.dataset.practiceAnalyze});
  output.innerHTML=findings.map(findingCard).join('');
  output.scrollIntoView({block:'nearest'});
}
else if(b.dataset.inspect)await inspect(b.dataset.inspect);
else if(b.dataset.analyze){
  const found=state.active.evidences.find(e=>e.id===b.dataset.analyze);
  if(!found.analyzed){
    const indicators=[...$('modalContent').querySelectorAll('[name=indicator]:checked')].map(el=>el.value);
    setState(await api('analyze',{evidenceId:found.id,indicators}));
    toast('Temuan baru dicatat ke jurnal.');
  }
  journal();
}
else if(b.dataset.station)await station(b.dataset.station);
else if(b.dataset.tab)journal(b.dataset.tab);
else if(b.hasAttribute('data-save-notes')){setState(await api('notes',{notes:$('notesInput').value}));toast('Catatan investigasi tersimpan.');}
else if(b.hasAttribute('data-missions'))missions();
else if(b.hasAttribute('data-logout')){await savePosition();await api('logout',{});state=null;world.enabled=false;world.stop();closeModal();$('authScreen').hidden=false;$('authForm').elements.username.focus();}});});
api('state').then(s=>setState(s,true)).catch(e=>{if(!e.message.includes('login')&&!e.message.includes('Sesi'))$('authError').textContent=e.message;});

