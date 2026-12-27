// Petunjuk pembacaan mengikuti bukti yang tersedia, tanpa mengubah penilaian server.
const stories={
 'case-1':[
  'Akun Mira aktif pukul 02.14 WIB. Ada yang berhasil masuk, atau cuma mencoba?',
  'Cocokkan nomor sesi di catatan masuk dengan nomor di jejak sesi.',
  'Kalau nomor sesinya sama, apa yang bisa kamu pastikan?',
  ['Siapa yang duduk di depan komputer','Dua catatan itu menceritakan satu kunjungan'],
  1,'Nomor sesi menandai satu kali akses. Identitas orangnya masih perlu bukti lain.',
  'Berapa kali percobaan gagal? Apa yang terjadi setelah itu? Dari alamat mana?'],
 'case-2':[
  'PC-07, komputer kantor nomor 7, mengirim 840 MB pukul 10.44 WIB. Apa yang sebenarnya terkirim?',
  'Bandingkan alamat tujuan dan ukuran kiriman dengan isi yang berhasil direkam.',
  'Mana yang benar-benar tercatat?',
  ['Ukuran dan tujuan kiriman','Isi setiap berkas yang dikirim'],
  0,'Bayangkan paket tertutup. Kita bisa membaca alamat dan beratnya meski belum tahu isinya.',
  'Berapa banyak data yang keluar? Ke mana? Apa yang belum bisa kamu lihat?'],
 'case-3':[
  'Sari membuka tagihan, tapi layarnya malah kosong. Apa yang sebenarnya terbuka?',
  'Cek jenis berkas lalu lihat program yang muncul sesudahnya.',
  'Kalau nama dan isi berkas berbeda, mana yang lebih bisa dipercaya?',
  ['Gambar di samping nama berkas','Penanda jenis berkas di dalamnya'],
  1,'Nama dan ikon mudah diganti. Penanda di dalam berkas membantu kita mengenali isinya.',
  'Apa jenis berkasnya? Apakah isinya cocok dengan salinan asli? Apa yang berjalan setelah diklik?'],
 arsip:[
  'Kartu Sari dipakai setelah jam kerja. Apa yang dicetak, dan siapa yang punya izin?',
  'Cocokkan nomor sesi di catatan kartu dan daftar cetak. Lalu cek izin lemburnya.',
  'Apa yang bisa dibuktikan dari catatan kartu?',
  ['Kartu mana yang dipakai','Siapa yang memegang kartu saat itu'],
  0,'Catatan pintu merekam kartu. Orang yang mengambilnya dari loket belum tentu pemiliknya.',
  'Kartu mana yang dipakai? Apa yang disalin? Kapan izinnya berakhir?'],
 halte:[
  'Pemindai hilang. Pesan terakhir tiba sesudah bus pergi. Kapan alat itu sebenarnya dipakai?',
  'Cari nomor pesan yang sama di alat dan di catatan penerimaan. Perhatikan jam masing-masing.',
  'Jam berapa yang menunjukkan saat label dibaca?',
  ['Jam pesan tiba di server','Jam pemindaian setelah disesuaikan dengan jam halte'],
  1,'Pesan bisa menunggu sinyal. Samakan jam alat dengan jam halte sebelum menyusun urutan kejadian.',
  'Berapa selisih jamnya? Mengapa pesan tertunda? Kapan label dipindai dibandingkan dengan bus berangkat?']
};
const trail={
 'auth-log':['Catatan masuk Mira','FAILED berarti gagal. ACCEPTED berarti berhasil masuk.'],
 'session-log':['Kegiatan setelah masuk','READ berarti membuka untuk membaca. Cocokkan nomor sesi dengan catatan masuk.'],
 'shift-file':['Jadwal kerja Mira','Bandingkan jam kerja dan alamat komputer dengan catatan masuk.'],
 'net-flow':['Kiriman PC-07','Sent berarti dikirim. Payload berarti isi kiriman. NONE berarti tidak direkam.'],
 'proxy-log':['Koneksi PC-07','Encrypted berarti isinya tersandi. Unavailable berarti isinya tidak bisa dilihat di sini.'],
 'transfer-file':['Jadwal kiriman resmi','Backup berarti membuat salinan cadangan. Tiket adalah catatan izin.'],
 'invoice-file':['Tagihan dan salinan asli','Hash itu sidik jari berkas. FALSE berarti keduanya tidak cocok.'],
 'process-log':['Program yang terbuka','Ikuti panah dari program pertama ke program berikutnya. PID adalah nomor program yang sedang berjalan.'],
 'process-net':['Kiriman setelah klik','Parent process menunjukkan program yang memulai program lain.'],
 gate:['Kartu di loket','Cari nomor sesi yang muncul saat kartu membuka komputer.'],
 spool:['Daftar cetak','PREVIEW berarti melihat dulu. EXPORT membuat salinan. PRINT mencetak di kertas.'],
 permit:['Surat izin lembur','Baca tiap izin terpisah. Cocokkan kartu, mesin, waktu dan tugasnya.'],
 scan:['Catatan di pemindai','QUEUED berarti pesan menunggu untuk dikirim.'],
 queue:['Pesan yang terlambat','RETRY berarti alat mencoba mengirim pesan lama lagi.'],
 clock:['Jam halte dan pemindai','Kedua jam menunjukkan saat yang sama dengan angka berbeda. Hitung selisihnya.']
};
export const titleOf=e=>trail[e.id]?.[0]||e.title;
export const translateLine=e=>trail[e.id]?.[1]||'Baca dari baris pertama dan perhatikan urutan kejadian.';
export function story(a){
 const [hook,compare,quiz,choices,correct,why,reason]=stories[a.caseId||a.id]||[a.briefing||a.description,a.briefing];
 return {hook,compare,quiz,choices,correct,why,reason};
}
export function route(a,step){
 const names={raka:'Raka',naya:'Naya',sari:'Sari'};
 const desks={logs:'Terminal Log',files:'Meja Berkas',network:'Terminal Jaringan'};
 const e=a?.evidences.find(x=>!x.analyzed);
 if(!a)return step.target==='history'?'Lihat laporan':'Pilih kasus';
 if(names[step.target])return 'Temui '+names[step.target];
 if(e&&desks[step.target])return 'Ke '+desks[step.target]+' • '+titleOf(e);
 return step.target==='journal'?'Bandingkan bukti':'Buat laporan';
}
export function phase(a,step){
 if(!a)return 'Klik untuk mulai';
 if(!a.interviewed)return 'Tahap 1/4 · Tanya saksi';
 if(a.evidences.some(e=>!e.analyzed))return 'Tahap 2/4 · Bukti '+(a.analyzedCount+1)+' dari '+a.evidences.length;
 return step.target==='journal'?'Tahap 3/4 · Uji dugaan':'Tahap 4/4 · Putuskan';
}

export function caseMeter(a,reviewed,closed=false){
 const total=a.evidences.length+3;
 const done=closed?total:Number(a.interviewed)+a.analyzedCount+Number(reviewed);
 return {done,total,percent:Math.round(100*done/total)};
}
export function contextNote(id){
 return ({
  'case-1':'Mira pemilik akun. Nomor sesi menghubungkan satu percobaan masuk dengan aktivitas berikutnya.',
  'case-2':'PC-07 adalah komputer yang diselidiki. Kamu tidak perlu mencarinya di ruangan ini. Baca salinan catatannya di Terminal Jaringan dan Terminal Log, lalu cek izin di Meja Berkas.',
  'case-3':'PC-12 adalah komputer yang dipakai Sari. Periksa salinan tagihan dan catatan programnya dari kantor ini.',
  'arsip':'K-8 adalah nomor kartu. AR-2 adalah nama komputer di ruang cetak.',
  'halte':'P-6 adalah pemindai yang hilang. Cocokkan jam di alat dengan waktu di halte.'
 })[id]||'';
}
