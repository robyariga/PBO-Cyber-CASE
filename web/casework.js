const puzzles = {
 'gate':['Di baris mana kartu dipakai untuk membuka komputer?',/sesi A17/,'A17 bisa dilacak di antrean cetak.','Cari terminal dan nomor sesi.'],
 'spool':['Kapan salinan daftar gaji dibuat di komputer?',/EXPORT/,'Ekspor mendahului pencetakan satu menit.','Cetakan kertas berbeda dari ekspor.'],
 'permit':['Di mana batas kegiatan untuk izin 271?',/hanya pindai/,'Kartu berbeda punya cakupan berbeda.','Baca baris tepat di bawah nomor izin.'],
 'scan':['Temukan saat label terakhir dipindai.',/pindai label/,'Ini jam perangkat. Cari acuan waktu lain.','Bedakan pemindaian dan pengiriman.'],
 'queue':['Mana pengiriman yang diulang?',/RETRY/,'Cocokkan nomor pesan pada pemindai.','Cari penanda pengiriman ulang.'],
 'clock':['Baris mana yang bisa dipakai untuk mengoreksi jam?',/selisih tetap/,'Bandingkan dua jam untuk saat yang sama.','Cari dua waktu dalam satu baris.'],
 'auth-log':['Di baris mana seseorang berhasil masuk?',/ACCEPTED/i,'ACCEPTED menunjukkan sesi baru. Cocokkan ID sesi dengan jejak akses berikutnya.','Cari hasil autentikasi setelah rangkaian kegagalan.'],
 'session-log':['Tandai aktivitas membaca data di luar jam kerja.',/\bREAD\b/,'Akses ke arsip tercatat sesudah sesi dibuka. Periksa juga siapa yang berhak mengaksesnya.','Cari aksi terhadap berkas, bukan awal atau akhir sesi.'],
 'shift-file':['Mana aturan yang membatasi akses dari luar kantor?',/Akses jarak jauh/i,'Akses jarak jauh dinonaktifkan. Bandingkan alamat perangkat dengan IP pada log.','Periksa kebijakan koneksi jarak jauh.'],
 'net-flow':['Baris mana yang memberi tahu apakah isi kiriman ikut direkam?',/Payload capture: NONE/i,'Sensor tidak merekam isi transfer. Volume dan tujuan saja tidak menjelaskan apa yang dikirim.','Periksa bagian yang menerangkan apakah isi paket disimpan.'],
 'proxy-log':['Baris mana yang menjelaskan apakah isi kiriman bisa dibaca?',/HTTP body/i,'Isi permintaan terenkripsi. Catatan koneksi hanya memberi sebagian informasi.','Cari baris yang membahas isi HTTP.'],
 'transfer-file':['Apakah ada bukti persetujuan untuk transfer PC-07? Tandai baris terkait.',/Tiket transfer/i,'Tidak ada tiket pada jam tersebut. Cocokkan juga alamat tujuan resminya.','Lihat tiket dengan waktu yang sama.'],
 'invoice-file':['Baris mana yang mengungkap format asli berkas, terlepas dari namanya?',/Header:/i,'Format PE32 menunjukkan program Windows. Nama berkas tidak menjamin formatnya.','Periksa penanda format di kepala berkas.'],
 'process-log':['Baris mana yang menunjukkan tagihan membuka program lain?',/pid=4210 -> powershell/i,'Proses baru tercatat satu detik setelah berkas dibuka. Periksa aktivitas jaringannya.','Cari relasi antara PID 4210 dan proses anak.'],
 'process-net':['Baris mana yang menghubungkan koneksi ini dengan berkas tagihan?',/Parent process/i,'Nama dan ID proses induk dapat dicocokkan dengan pohon proses.','Cari identitas proses induk.']
};
function challenge(id,raw) {
 const spec=puzzles[id];
 if(!spec)return null;
 const [question,pattern,why,hint]=spec;
 const lines=raw.replace(/\r/g,'').trim().split('\n');
 const index=lines.findIndex(line=>pattern.test(line));
 return index<0?null:{lines,index,question,why,hint};
}
function compareSources(a,b) {
 const tokens=s=>new Set(s.match(/\b(?:\d{1,3}(?:\.\d{1,3}){3}|(?:PC|S|K|P|AR)-\d+|[QA]\d+|\w+\.\w+(?:\.exe)?|[0-9]{4,}|[a-z]{3,})\b/gi)?.map(t=>t.toLowerCase())||[]);
 const other=tokens(b);
 const ignore=new Set(['wib','dari','yang','ada','dan','tidak','atau','adalah','untuk','pukul','jam','pada','ini','dengan','saya','user','the','src']);
 return Array.from(tokens(a)).filter(t=>other.has(t)&&!ignore.has(t));
}
function localData(storage,key,value) {
 try {
  const store=globalThis[storage];
  if(value===undefined)return store.getItem(key);
  if(value===null)store.removeItem(key);else store.setItem(key,value);
  return true;
 }catch{return value===undefined?null:false;}
}
function caseDraft(raw, fallback) {
 try{const value=JSON.parse(raw);return value&&typeof value==='object'&&!Array.isArray(value)?value:fallback;}catch{return fallback;}
}

export {challenge,compareSources,localData,caseDraft};

function fileMetadata(item){
 const rows=Object.entries(item.metadata||{});
 const summarized=item.station==='files'&&['cocok','berbeda','tidak cocok'].includes(item.metadata?.['Perbandingan hash']?.toLowerCase())&&rows.some(([k,v])=>k.startsWith('SHA-256')&&v==null);
 return {fields:summarized?rows.filter(([k,v])=>!k.startsWith('SHA-256')||v!=null):rows,summarized};
}
function rubricRow(raw){
 const match=/^(.+?):\s*(\d+)\s*\/\s*(\d+)$/.exec(raw.trim());
 if(!match||Number(match[3])===0)return null;
 return {label:match[1],points:`${match[2]}/${match[3]}`,percent:Math.min(100,Math.round(100*Number(match[2])/Number(match[3])))};
}
export {fileMetadata,rubricRow};
