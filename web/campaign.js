import {escape} from './guide.js';

export const farewell={
  raka:'Masih ingat jejak login di tengah malam? Kamu menelusuri apa yang terjadi setelah akun itu berhasil masuk. Di situlah petunjuk pentingnya.',
  naya:'Transfer besar sempat membuat kita curiga. Kamu tahu kapan bukti cukup untuk mengambil keputusan dan kapan kita masih perlu bertanya.',
  sari:'Dari nama berkas saja, siapa yang menyangka isinya berbeda? Ketiga laporanmu sudah masuk arsip. Selamat, Investigator!'
};

// Pixel emblems use the same palette as the trophy on the decision desk.
const symbols={
  search:'M4 2h7v2H4zM2 4h2v7H2zm9 0h2v7h-2zM4 11h7v2H4zm7 0h3v3h-3zm3 3h3v3h-3z',
  star:'M8 1h3v4h2v1h5v2h-2v2h-3v2h2v4h-3v-2H7v2H4v-4h2v-2H3v-2H1V8h5V6h2z',
  talk:'M1 3h17v11H9v2H6v2H4v-4H1zm3 4v3h2V7zm4 0v3h2V7zm4 0v3h2V7z',
  file:'M3 1h9v4h4v13H3zm3 6v2h7V7zm0 4v2h7v-2z',
  cup:'M4 1h11v2h4v6h-2v2h-4v2h-2v2h4v3H4v-3h4v-2H6v-2H2V9H0V3h4zm0 4H2v3h2zm11 0v3h2V5z',
  crown:'M1 4h2v2h2v2h2V5h1V2h3v3h1v3h2V6h2V4h2v10H1zm1 12h15v2H2z'
};
function emblem(id){
  return `<svg class="emblem" aria-hidden="true" viewBox="0 0 19 19" fill="currentColor" fill-rule="evenodd"><path d="${symbols[id]}"/></svg>`;
}

export function badges({campaign:c,cases}){
  return [
    ['search','Langkah Pertama','Lulus kasus pertama.',cases.some(m=>m.order===1&&m.bestScore>=70)],
    ['star','Analisis Sempurna','Raih 100 poin dalam satu kasus.',cases.some(m=>m.bestScore===100)],
    ['talk','Pewawancara Andal',`Wawancarai semua narasumber. ${c.interviews}/${cases.length}`,c.interviews===cases.length],
    ['file','Investigator Teliti',`Analisis semua bukti kasus. ${c.analyzed}/${c.evidenceCount}`,c.evidenceCount>0&&c.analyzed===c.evidenceCount],
    ['cup','Penuntas Misi','Lulus seluruh kasus.',c.complete],
    ['crown','Master Forensik',`Raih ${cases.length*100} poin dari seluruh kasus.`,c.complete&&c.total===cases.length*100]
  ];
}

export function achievements(state){
  const list=badges(state);
  const skills=state.campaign.skills;
  return `<p class="case-code">LENCANA DIPEROLEH · ${list.filter(b=>b[3]).length}/${list.length}</p>
    <ul class="badges">${list.map(([id,title,tip,earned])=>`
      <li class="${earned?'earned':'pending'}">${emblem(id)}
        <div><strong>${title}</strong><small>${earned?'Diperoleh':'Terkunci'} · ${tip}</small></div>
      </li>`).join('')}</ul>
    <h3>Rekap pembelajaran</h3>
    <p>Rekap ini mencakup seluruh percobaanmu. Tiga baris pertama menghitung bukti yang sudah dianalisis. Sisanya menghitung kasus yang memenuhi setiap kriteria.</p>
    <ul class="skills">${skills.map(s=>`<li>
      <strong>${escape(s.name)}</strong>
      <span class="${s.done===s.required?'mint':'incomplete'}">${s.done}/${s.required} · ${s.done===s.required?'Tuntas':'Perlu latihan'}</span>
      ${s.done<s.required?`<small>${escape(s.tip)}</small>`:''}</li>`).join('')}</ul>
    <div class="modal-actions">
      <button class="button secondary" data-missions>Papan misi</button>
      ${state.campaign.complete?'<button class="button primary" data-finale="recap">Rekap akhir</button>':'<button class="button primary" data-finale="office">Kembali ke kantor</button>'}
    </div>`;
}

export function closingScene(index,names){
  const cast=Object.keys(farewell),id=cast[index];
  return `<section class="closing">
    <div class="portrait ${id}" aria-hidden="true"></div>
    <div><small>PESAN TIM · ${index+1}/${cast.length}</small>
      <h3>${escape(names[id])}</h3><p>${escape(farewell[id])}</p></div>
    </section>
    <div class="modal-actions finale-actions">
      ${index<cast.length-1?`<button class="button secondary" data-finale="win">Lewati dialog</button>
        <button class="button primary" data-finale="${index+1}">Lanjut →</button>`:
        '<button class="button primary" data-finale="win">Lihat penghargaan →</button>'}
    </div>`;
}

export function victory({user,campaign:c,cases,progress}){
  return `<section class="victory">
    <div class="award" aria-hidden="true">
      <div class="sparks">${'<i></i>'.repeat(12)}</div>
      <div class="medal">${emblem('cup')}</div>
    </div>
    <strong class="recipient">Selamat, ${escape(user.displayName)}!</strong>
    <p>Kamu menuntaskan ${c.passed} dari ${cases.length} kasus di Unit Forensik Digital.</p>
    <div class="tally"><div><small>SKOR TERBAIK</small><b><span id="campaignScore">${c.total}</span> / ${cases.length*100}</b></div>
      <div><small>PREDIKAT</small><b>${escape(c.grade)}</b></div>
      <div><small>TOTAL XP</small><b>${progress.xp.toLocaleString('id-ID')}</b></div></div>
    <ol class="case-results">${cases.map(m=>`<li><span>0${m.order}</span> ${escape(m.title)} <strong>${m.bestScore}/100</strong></li>`).join('')}</ol>
    ${c.certificate?`<small>${escape(c.certificate)} · Tuntas pada ${escape(c.completedAt)} UTC</small>`:''}
    <div class="modal-actions">
      <button class="button primary" data-finale="badges">Lihat pencapaian</button>
      ${c.certificate?'<a class="button secondary" href="api/certificate" download>Unduh sertifikat PDF ↓</a>':''}
      <button class="button secondary" data-finale="office">Kembali ke kantor</button>
    </div>
    <button class="replay" data-finale="0">Putar ulang pesan tim</button>
  </section>`;
}

export function countScore(element,total){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const start=performance.now();
  const frame=now=>{
    if(!element.isConnected)return;
    const t=Math.min(1,Math.max(0,(now-start)/1100));
    element.textContent=Math.round(total*(1-(1-t)**3));
    if(t<1)requestAnimationFrame(frame);
  };
  frame(start);
}
