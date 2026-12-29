export const chapters = [
  'Piket malam pertama',
  'Tiga malam, menit yang sama',
  'Dua gelas kopi',
  'Satu formulir, 86 rekening',
  'Layar yang padam',
  'Baris ke-87',
];
export const locations = { office: 'Kantor', studio: 'Ruang CCTV', server: 'Ruang Server' };
export const labels = {
  board: 'Papan insiden',
  sari: 'Sari',
  logs: 'Terminal Log',
  files: 'Meja Berkas',
  report: 'Meja Keputusan',
  network: 'Terminal Jaringan',
  naya: 'Naya',
  raka: 'Raka',
  radio: 'Radio ke Raka',
  camera: 'Kamera rak',
  manifest: 'Salinan A dan B',
  backup: 'Arsip A',
  rack: 'Rak pemulihan',
  history: 'Jurnal server',
  lift: 'Lift',
};

// Setiap adegan hanya menawarkan satu tujuan. Waktu adalah bagian dari cerita.
export const scenes = {
  night: ['logs', '01.58', 'Mulai piket pertamamu'],
  beep: ['logs', '02.00', 'Apa arti bunyi tadi?'],
  paper: ['logs', '02.06', 'Simpan titipan Sari'],
  timeline: ['logs', '02.14', 'Cari akses yang berhasil'],
  pin: ['logs', '02.14', 'Cari pemilik sesi yang berhasil'],
  coffee: ['sari', '02.16', 'Tunjukkan pesan kepada Sari'],
  sender: ['sari', '02.16', 'Lacak pengirim pesan'],
  revoke: ['sari', '02.17', 'Putuskan sesi asing'],
  diff: ['files', '02.19', 'Bandingkan isi Revisi_014'],
  trace: ['network', '02.20', 'Ikuti jejak kiriman'],
  malware: ['network', '02.21', 'Selamatkan jurnal perubahan'],
  outage: ['network', '02.23', 'Cari penyebab portal padam'],
  isolate: ['network', '02.24', 'Isolasi server yang rusak'],
  naya: ['naya', '02.26', 'Temui Naya di ruang CCTV'],
  radio: ['radio', '02.27', 'Minta isyarat dari Raka'],
  live: ['camera', '02.28', 'Cari tayangan langsung'],
  copy: ['manifest', '02.30', 'Cari cadangan sebelum 02.15'],
  raka: ['raka', '02.41', 'Temui Raka di ruang server'],
  inputs: ['rack', '02.42', 'Hubungkan tiga alat pembaca'],
  outputs: ['rack', '02.44', 'Hubungkan tiga alat uji'],
  print: ['backup', '02.47', 'Cocokkan sidik salinan A'],
  sandbox: ['backup', '02.49', 'Periksa keamanan salinan'],
  restore: ['backup', '02.52', 'Muat salinan di server uji'],
  delta: ['history', '02.54', 'Hitung ulang perubahan'],
  receipt: ['logs', '02.58', 'Ambil titipan di bawah keyboard'],
  match: ['report', '03.04', 'Cocokkan tanda terima'],
  decision: ['report', '03.05', 'Pilih perubahan yang sah'],
  verify: ['report', '03.08', 'Uji pemulihan portal'],
  switch: ['report', '03.10', 'Alihkan portal ke server baru'],
  dawn: ['report', '06.01', 'Baca pesan terakhir Sari'],
  end: ['report', '06.01', 'Unduh laporan insiden'],
};
export function locationOf(target) {
  if (['radio', 'camera', 'manifest', 'naya'].includes(target)) return 'studio';
  if (['rack', 'backup', 'history', 'raka'].includes(target)) return 'server';
  return 'office';
}
export function canVisit(room, index) {
  return (
    room === 'office' || (room === 'studio' && index >= 13) || (room === 'server' && index >= 17)
  );
}
// Baris hanya muncul setelah bukti ditemukan, termasuk sesudah memuat ulang.
export const clues = [
  [2, '02.00', 'Cadangan dikunci', 'Salinan A disimpan sebelum peringatan pertama.'],
  [3, '02.06', 'Titipan Sari', 'B-014 terselip di bawah keyboard Terminal Log.'],
  [
    5,
    '02.14',
    'LAB-07 berhasil masuk',
    'Dua malam ditolak. Kamis sesi R-17 masuk memakai akun Sari Utami.',
  ],
  [7, '02.16', 'Dua sesi, satu akun', 'Sari memakai L-03 di loket. Pesan dikirim R-17 dari lab.'],
  [
    8,
    '02.17',
    'Sesi asing dicabut',
    'R-17 membuka B-014 dan mengunggah Revisi_014 pukul 02.15. Kiriman ke bank ditahan.',
  ],
  [
    9,
    '02.19',
    '86 rekening berubah',
    'Nama dan nominal sama. Nara tidak ada di antara 86 perubahan.',
  ],
  [
    11,
    '02.21',
    'Jurnal tersimpan',
    'Malware dari Revisi_014 aktif di server sejak 02.15, bahkan setelah R-17 dicabut.',
  ],
  [
    13,
    '02.24',
    'Server lama terisolasi',
    'Berkas basis data rusak pukul 02.22. Angka nol berarti portal gagal membaca daftar.',
  ],
  [
    17,
    '02.30',
    'Salinan A dipisahkan',
    'Kamera langsung memastikan A terkunci pukul 02.00. B dibuat setelah insiden.',
  ],
  [
    23,
    '02.52',
    'Salinan A aman',
    'Sidik cocok. Uji keamanan lulus. Salinan dimuat di server pengganti.',
  ],
  [
    24,
    '02.54',
    'Satu perubahan lagi',
    'Jurnal mencatat 87 perubahan. Satu berasal dari loket pada 02.06.',
  ],
  [
    26,
    '03.04',
    'B-014 disetujui',
    'Persetujuan tim keuangan cocok dengan tanda terima Nara ••••3816.',
  ],
  [29, '03.10', 'Portal pulih', '1.200 penerima terverifikasi. Server lama tetap terisolasi.'],
  [
    30,
    '06.00',
    'Pengiriman berhasil',
    'Daftar beasiswa dikirim sesuai jadwal. Identitas pengguna R-17 masih diselidiki.',
  ],
];

// Gunakan nomor langkah saat bukti tersimpan, bukan nomor chapter.
// Satu bukti dapat dibaca dari beberapa perangkat yang berkaitan.
const records = {
  logs: [2, 3, 5, 8],
  sari: [7, 8, 26],
  files: [9, 26],
  network: [11, 13, 29],
  naya: [17],
  camera: [17],
  manifest: [17],
  backup: [23],
  raka: [23, 29],
  history: [24],
  report: [26, 29, 30],
};
export function latestClue(index, station) {
  return clues.findLast(
    ([found]) => found <= index && (!station || records[station]?.includes(found)),
  );
}
