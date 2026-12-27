import { escape } from './guide.js?v=gerak5';

// Jembatan cerita tidak mengubah isi bukti atau nilai lima kasus di server.
// Fakta di samping judul baru dibuka setelah babnya lulus.
export const chapters = {
  'case-1': {
    lead: 'Surat itu menyebut Sari orang pertama yang membuka arsip gaji. Raka menemukan jejak lain pada akun Mira, pukul 02.14.',
    fact: 'Arsip dibuka lewat akun Mira. Siapa yang memakai akun itu masih belum jelas.',
    next: 'Naya menelepon. “Ada kiriman 840 MB dari PC-07. Besar sekali. Apa isinya?”',
  },
  'case-2': {
    lead: 'Penulis surat mengaku tahu isi kiriman PC-07. Naya menyimpan catatan jaringan. Bisakah kita memeriksa klaim itu?',
    fact: 'PC-07 mengirim 840 MB ke tujuan asing. Catatan jaringan tidak memperlihatkan isinya.',
    next: 'Sari mengirim pesan. “Pagi itu aku cuma membuka tagihan. Layarnya langsung kosong.”',
  },
  'case-3': {
    lead: 'Sari dituduh sengaja menjalankan program di kantornya. Dia menyerahkan tagihan yang ia terima dan salinan asli dari vendor.',
    fact: 'Tagihan menyamar sebagai dokumen. Saat dibuka, sebuah program berjalan.',
    next: 'Raka menemukan catatan printer. Daftar gaji dicetak malam itu dengan kartu milik Sari.',
  },
  arsip: {
    lead: 'Inilah cetakan yang disebut dalam surat. Periksa siapa yang punya izin, lalu catat jam cetaknya. Angka itu akan kita butuhkan.',
    fact: 'Daftar gaji dicetak pukul 19.12 dengan kartu K-8. Menurut Sari, kartu itu sudah ia titipkan di loket.',
    next: 'Kurir mengantar Peti 17 berisi surat asli ke gudang. Di halte, pemindainya hilang.',
  },
  halte: {
    lead: 'Ada yang menuduh kurir mengganti isi Peti 17 setelah bus berangkat. Naya menemukan satu pesan yang terlambat tiba.',
    fact: 'Waktu pindai dan waktu terima berbeda. Pesan itu belum membuktikan kurir memakai alat setelah bus pergi.',
    next: 'Rapat akan dimulai. Kita perlu mencocokkan surat asli dari Peti 17 dengan catatan printer.',
  },
};

export function chapterFor(state) {
  return (
    state.cases.find((c) => c.id === state.active?.caseId) ??
    state.cases.find((c) => c.unlocked && c.bestScore < state.passScore)
  );
}
export function goal(state, hasBox, finished) {
  const chapter = chapterFor(state);
  if (chapter) return 'Bab ' + chapter.order + ' · ' + chapter.title;
  if (!state.campaign.complete) return 'Buka papan misi';
  return finished ? 'Lihat penutup' : hasBox ? 'Buka segel merah' : 'Temukan Peti 17';
}

export function dispatch(state, hasBox, modal, caseArt, connected = false) {
  const current = chapterFor(state);
  const first = current?.order === 1 && !state.active && !state.history.length;
  const progress = state.cases
    .map(
      (c) =>
        '<i class="' +
        (c.bestScore >= state.passScore ? 'solved' : c === current ? 'now' : '') +
        '"></i>'
    )
    .join('');
  const headline = first ? 'Satu jam sebelum rapat' : (current?.title ?? 'Surat yang tertinggal');
  const copy = first
    ? '“Mereka mau memecatku pagi ini. Katanya aku menjual daftar gaji. Tolong periksa surat itu sebelum mereka tanda tangan.”'
    : current
      ? chapters[current.id].lead
      : 'Lima laporan sudah masuk. Cari surat tuduhan asli di dalam Peti 17 sebelum rapat dimulai.';
  const task = first
    ? 'Surat asli ada di Peti 17. Raka punya petunjuk pertama dari akun Mira.'
    : current
      ? 'Sari dituduh menjual daftar gaji. Uji tuduhan itu sebelum rapat.'
      : connected
        ? 'Buka CCTV gudang dan tahan truk yang membawa Peti 17.'
        : 'Sambungkan kabel di Ruang Server untuk menghidupkan CCTV gudang.';
  modal(
    'Segel Merah',
    'CyberCase 2.0  /  Operasi 01',
    `
  <section class="dispatch">
   <div class="sceneArt">${first || !current ? '<div class="letter"><div>RAHASIA</div><span>UNIT ARSIP</span><i>17</i></div>' : caseArt(current, 'Bab ' + current.order)}</div>
   <div class="briefing">
    <div class="steps">${progress}</div>
    <small>${first ? 'SARI  /  PESAN MASUK' : current ? 'BAB 0' + current.order + '  /  05' : 'EPILOG  /  GUDANG 03'}</small>
    <h3>${escape(headline)}</h3>
    <div class="speaker">${first ? '<div class="face sari"></div>' : ''}<p>${escape(copy)}</p></div>
    <p class="nextMove">${escape(task)}</p>
    <div class="actions">
     ${current ? '<button class="button primary" data-start="' + escape(current.id) + '">' + (state.active ? 'Lanjutkan' : 'Mulai bab ' + current.order) + ' →</button>' : '<button class="button primary" data-operation="finish">Temukan Peti 17 →</button>'}
     ${current && !hasBox ? '<button class="button secondary" data-operation="rescue">Cari Peti 17</button>' : ''}
    </div>
    <small class="controlsNote">Klik tujuan untuk berjalan · E untuk interaksi</small>
   </div>
  </section>`,
    true
  );
}

export function chapterResult(next, current, hasBox) {
  const part = chapters[current?.id];
  if (!part) return '';
  return `<section class="cliff"><small>FAKTA BARU</small><h3>${escape(part.fact)}</h3>
 <p>${escape(part.next)}</p><button class="button primary" ${next ? 'data-start="' + escape(next.id) + '"' : 'data-operation="finish"'}>${next ? 'Bab ' + next.order + ' · ' + escape(next.title) : hasBox ? 'Menuju rapat' : 'Cari Peti 17'} →</button></section>`;
}

export function hearing(modal, promote) {
  modal(
    'Apa yang janggal?',
    'Segel Merah  /  Rapat pagi',
    `
 <div class="hearing">
 <article><small>PETI 17 · SURAT ASLI</small><h3>Pengaduan masuk · 18.50</h3>
 <p>“Saya melihat Sari mencetak daftar gaji hari ini pukul 19.12.”</p><details><summary>Lima temuan tim</summary><ol>${Object.values(
   chapters
 )
   .map((c) => '<li>' + escape(c.fact) + '</li>')
   .join('')}</ol></details></article>
 <div><p>Jam loket dan printer sudah disamakan. Pilih dua waktu yang membuat kesaksian itu janggal.</p>
 <div class="stamps">${['02.14 · Login', '18.50 · Surat masuk', '10.44 · Kiriman', '19.12 · Cetak'].map((s, i) => '<button data-stamp="' + i + '" aria-pressed="false">' + s + '</button>').join('')}</div>
 <div id="answer" role="status"></div></div>
 </div>`,
    true
  );
  const panel = document.querySelector('.hearing'),
    answer = panel.querySelector('#answer');
  panel.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.stamp) {
      const pressed = b.getAttribute('aria-pressed') === 'true';
      b.setAttribute('aria-pressed', !pressed);
      const picks = [...panel.querySelectorAll('[aria-pressed=true]')];
      answer.textContent = '';
      if (picks.length !== 2) return;
      if (picks.map((p) => p.dataset.stamp).join() !== '1,3') {
        answer.textContent =
          'Bandingkan saat surat diterima dengan kegiatan yang diklaim sudah terjadi.';
        picks.forEach((p) => p.setAttribute('aria-pressed', false));
        return;
      }
      panel.querySelectorAll('[data-stamp]').forEach((p) => (p.disabled = true));
      answer.innerHTML =
        '<p>Surat tiba 22 menit sebelum pencetakan. Apa yang kamu sampaikan?</p><button data-say="accuse">Sari pasti pelakunya karena kartunya dipakai.</button><button data-say="review">Tunda pemecatan. Periksa asal surat dan pengguna kartu.</button><p id="reply"></p>';
      answer.scrollIntoView({ block: 'nearest' });
    } else if (b.dataset.say === 'accuse') {
      panel.querySelector('#reply').textContent =
        'Raka menggeleng. “Di log cuma ada nomor kartu. Siapa yang memegangnya?”';
      panel.querySelector('#reply').scrollIntoView({ block: 'nearest' });
    } else if (b.dataset.say === 'review') promote();
  };
}
export function ending(modal, state) {
  modal(
    'Segel Merah',
    'Operasi selesai  /  Jakarta, 08.12 WIB',
    `
 <section class="ending"><div class="face sari"></div><small>PESAN DARI SARI</small>
 <h3>“Kartu aksesku sudah kembali. Hari ini aku masuk kerja.”</h3>
 <p>Rapat membatalkan pemecatan. Tim mengamankan arsip dan membuka penyelidikan asal surat. Identitas pelaku masih belum diketahui.</p>
 <div class="promotion"><small>PENUGASAN BARU</small><strong>${escape(state.user.displayName)} · Ketua Operasi</strong></div>
 <div class="actions"><button class="button primary" data-finale="recap">Lihat sertifikat</button><button class="button secondary" data-missions>Lihat bab</button></div></section>`
  );
}
