export const stations={logs:'Terminal Log',network:'Terminal Jaringan',files:'Meja Berkas'};
const contacts={
  raka:'Raka di dekat rak server sebelah kiri',
  naya:'Naya di sebelah kanan Terminal Jaringan',
  sari:'Sari di tengah kantor, dekat Meja Berkas'
};

// Satu rekomendasi untuk panel, penanda kantor, dan jurnal. Urutan bermain tetap bebas.
export function nextStep(active,reviewed=false){
  if(!active)return {target:'board',text:'Buka Papan misi di kanan atas kantor.'};
  if(!active.interviewed)return {target:active.npc,text:`Temui ${contacts[active.npc]}.`};
  const item=active.evidences.find(e=>!e.analyzed);
  if(item)return {target:item.station,text:`Periksa “${item.title}” di ${stations[item.station]}.`};
  if(!reviewed)return {target:'journal',text:'Buka Jurnal kasus untuk membandingkan temuan.'};
  return {target:'report',text:'Sampaikan kesimpulanmu di Meja Keputusan di tengah atas kantor.'};
}

export const glossary={
  'hash':'Sidik jari digital dari isi berkas. Jika dua hash SHA-256 berbeda, isi kedua berkas juga berbeda.',
  'baseline':'Salinan atau nilai acuan yang sudah diverifikasi. Bandingkan dengan bukti yang sedang kamu periksa.',
  'signature':'Penanda format di dalam berkas. Penanda ini membantu mengenali jenis berkas meski namanya diubah.',
  'payload':'Isi data yang dikirim melalui jaringan. Catatan ukuran dan tujuan transfer saja tidak menunjukkan isinya.',
  'parent process':'Proses induk, yaitu program yang memulai proses lain. ID proses membantu menghubungkan keduanya.',
  'eksfiltrasi':'Pemindahan data ke luar sistem tanpa izin. Transfer berukuran besar saja belum cukup untuk membuktikannya.',
  'metadata':'Informasi tentang data atau aktivitas, misalnya alamat tujuan, waktu, dan ukuran transfer.',
  'TLS':'Protokol yang melindungi data saat dikirim. Sebuah log bisa merekam koneksinya tanpa menampilkan isi pesan.',
  'VPN':'Koneksi terlindungi untuk mengakses jaringan lain, misalnya jaringan kantor dari rumah.',
  'MFA':'Verifikasi identitas dengan lebih dari satu faktor, misalnya kata sandi dan konfirmasi di ponsel.',
  'ekstensi':'Akhiran nama berkas setelah titik terakhir. Pada contoh catatan.txt, ekstensinya adalah .txt.'
};

const lookup=new Map(Object.keys(glossary).map(key=>[key.toLowerCase(),key]));
const pattern=new RegExp(`\\b(${[...lookup.keys()].join('|')})\\b`,'gi');
export const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Hanya masukkan tombol ke teks biasa yang sudah di-escape, bukan HTML atau isi log mentah.
export function explain(text){
  const seen=new Set();
  return escape(text).replace(pattern,word=>{
    const term=lookup.get(word.toLowerCase());
    if(seen.has(term))return word;
    seen.add(term);
    return `<span class="term">${word}<button type="button" data-term="${term}" aria-label="Arti ${term}" aria-haspopup="dialog"></button></span>`;
  });
}

export function tutorialPage(step,resume){
  const pages=[
    ['Temukan Papan misi',`
      <p>Selamat datang di Unit Forensik Digital. Untuk memilih kasus, klik atau ketuk papan yang ditandai pada gambar kantor.</p>
      <div class="tour-office">
        <button class="tour-board" data-tour="2" aria-label="Papan misi"><span>Papan misi</span></button>
      </div>
      <p>Di kantor, ketuk tanda seru kuning untuk menuju lokasi berikutnya. Kamu juga bisa berjalan dengan tombol panah dan menekan <kbd>E</kbd> saat sudah dekat.</p>`],
    ['Baca satu bukti',`
      <p>Setelah mewawancarai petugas, periksa bukti di tempat yang ditandai. Coba pilih baris yang menunjukkan pengguna <strong>berhasil masuk</strong>.</p>
      <div class="tour-log">
        <button data-tour="retry">08:10:03 WIB &nbsp; FAILED</button>
        <button data-tour="3">08:11:12 WIB &nbsp; ACCEPTED</button>
      </div>
      <p role="status" id="tourFeedback">Ini contoh log latihan. Jawabanmu tidak memengaruhi skor.</p>`],
    ['Dari temuan ke keputusan',`
      <div class="info-strip"><strong>Tepat!</strong> ACCEPTED berarti pengguna berhasil masuk pada pukul 08.11 WIB.</div>
      <p>Saat memeriksa bukti kasus, pilih <strong>Analisis &amp; catat temuan</strong> untuk menyimpan hasilnya di jurnal.</p>
      <p>Buka jurnal dengan <kbd>J</kbd> untuk membandingkan bukti. Di Meja Keputusan, pilih kesimpulan dan jelaskan alasanmu.</p>
      <p>Ketuk ikon di samping istilah seperti ${explain('hash')} untuk membaca artinya kapan saja.</p>`]
  ];
  const [title,body]=pages[step-1];
  return {title,html:`<div class="tour">${body}
    <div class="modal-actions">
      ${step<3?'<button class="button secondary" data-tour="exit">Lewati tutorial</button>':''}
      ${step>1?`<button class="button secondary" data-tour="${step-1}">Kembali</button>`:''}
      ${step===3?`<button class="button primary" data-tour="${resume?'exit':'missions'}">${resume?'Kembali ke kasus':'Buka Papan misi'} →</button>`:''}
    </div></div>`};
}
