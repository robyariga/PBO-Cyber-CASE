import { briefing } from './opening.js?v=06';
import { icon } from '../icons.js';

const button = (action, label, css = 'go') =>
  `<button class="${css}" data-act="${action}">${label}</button>`;
const line = (who, text, clip = '') =>
  `<div class="say" ${clip ? `data-voice="${clip}"` : ''}><div class="face ${who}"></div><div><small>${{ player: 'Kamu', sari: 'Sari', raka: 'Raka', naya: 'Naya' }[who]}</small>${text}</div></div>`;
const device = (title, content) =>
  `<div class="screen"><div class="window">${icon('logs', 16)} ${title}<b>● ● ●</b></div>${content}</div>`;
const note = (t) => `<p class="note">${t}</p>`;
const matchCard = (id, t) =>
  `<button class="drag" draggable="true" data-item="${id}">${t}</button>`;
const slot = (id, t) => `<button class="slot" data-slot="${id}">${t}</button>`;
const receipt = '<span class="slip">LOKET-02　 •　 02.06<br><b>B-014　 Nara　 ••••3816</b></span>';
const typing = '<span class="typing">Sari sedang mengetik <i></i><i></i><i></i></span>';
const report =
  '<a class="go" href="api/incident-report" download>' +
  icon('download') +
  ' Unduh laporan TXT</a>';
const keys =
  '<span class="keyboard">' + Array.from({ length: 48 }, () => '<i></i>').join('') + '</span>';
const success =
  '<div class="checklist"><span>1.200 penerima cocok</span><span>Server lama terisolasi · uji keamanan lulus</span><span>Portal uji berhasil membuka data Nara</span></div>';

// Objek interaktif mengikuti bentuk perangkatnya. Nama aksi diperiksa lagi oleh Java.
export function view(state) {
  switch (state.step) {
    case 'night':
      return briefing();
    case 'beep':
      return (
        device(
          'PUSAT NOTIFIKASI',
          `<div class="signal">${icon('sound', 32)} 1 bunyi pendek</div>
 <p>02.00　 Pencadangan otomatis selesai. Salinan A disimpan dan dikunci.</p>`,
        ) +
        line('player', 'Pencadangan otomatis?', 'player1') +
        note('Satu bunyi. Apa artinya?') +
        '<div class="pair">' +
        button('backup', 'Kegiatan rutin', 'key') +
        button('investigate', 'Ada masalah', 'key') +
        '</div>'
      );
    case 'paper':
      return (
        line('raka', 'Sip. Aku di ruang sebelah kalau kamu butuh apa-apa.', 'raka2') +
        note(
          'Pukul 02.06, Sari dari bagian beasiswa mencetak tanda terima di mejamu. Printer loket kehabisan kertas.',
        ) +
        line('sari', 'Titip sebentar, ya. Aku ambil kopi dulu. Kamu mau?', 'sari1') +
        `<div class="deskTop">${matchCard('hide', '<span class="slip">TANDA TERIMA　02.06<br><b>B-014　/　LOKET-02</b></span>')}${slot('hide', keys + 'Selipkan di bawah keyboard')}</div>` +
        note('Seret kertas ke keyboard, atau klik keduanya.')
      );
    case 'timeline':
      return (
        line('raka', 'Coba lihat dua malam sebelumnya. Mesin yang sama pernah muncul?', 'raka3') +
        device(
          'LAB-07　/　Riwayat masuk setelah lab tutup',
          `<div class="timeline"><div class="scale">02.10 <output id="minute">02.10</output> 02.18</div><input aria-label="Waktu log" type="range" min="10" max="18" value="10" id="timebar">
 ${['Selasa', 'Rabu', 'Kamis'].map((day, i) => `<button class="track" data-act="${i === 2 ? '0214-thu' : 'denied'}"><b>${day}</b><span></span><em>${i === 2 ? 'Berhasil →' : 'Ditolak'}</em></button>`).join('')}</div>`,
        ) +
        note('Geser jam ke 02.14. Pilih malam saat komputer lab berhasil masuk.')
      );
    case 'pin':
      return (
        device(
          'LAB-07　/　KAMIS',
          `<div class="heroStat">R-17</div><p>02.14　 Akses berhasil · Identitas belum dibuka</p>`,
        ) +
        line('player', 'Dua malam berturut-turut ditolak. Malam ini berhasil.', 'player2') +
        line(
          'raka',
          'Jangan tebak dulu siapa orangnya. Coba buka identitas sesi yang berhasil.',
          'raka4',
        ) +
        button('R-17', 'Simpan R-17 dan lihat nama pemilik akun')
      );
    case 'coffee':
      return (
        `<div class="chat"><small>Sari Utami　 02.16</small>Kalau muncul peringatan login, abaikan aja, ya. Itu aku.${typing}</div><div class="coffee"><i></i><i></i></div>` +
        note('Sari berdiri di sebelahmu. Kedua tangannya memegang kopi.') +
        line('player', 'Mbak, kenapa ngechat? Kan bisa langsung ngomong.', 'player3') +
        line('sari', 'Aku nggak ngirim apa-apa.', 'sari2') +
        button('LOKET-02', 'Periksa nomor komputer Sari')
      );
    case 'sender':
      return (
        line(
          'sari',
          'Aku cuma pakai komputer loket malam ini. Yang dari lab itu bukan aku.',
          'sari3',
        ) +
        device(
          'STIKER MONITOR　 /　 LOKET-02',
          matchCard('sender', 'Pesan 02.16 • Dikirim dari LAB-07' + typing) +
            `<div class="pair">${slot('L-03', 'LOKET-02<br>L-03')}${slot('R-17', 'LAB-07<br>R-17')}</div>`,
        ) +
        note('Sesi adalah koneksi akun di satu perangkat. Cocokkan asal pesan dengan perangkatnya.')
      );
    case 'revoke':
      return (
        device(
          'AKUN SARI UTAMI',
          `<div class="record">L-03 <b>Loket · terkonfirmasi</b></div><div class="record danger">R-17 <b>Lab · pesan 02.16</b></div>${typing}`,
        ) +
        note('Simpan aktivitas sesi asing agar tim bisa menelusurinya.') +
        button('save-revoke', 'Simpan jejak dan putuskan R-17')
      );
    case 'diff':
      return (
        line(
          'sari',
          'Nomor itu punya Nara. Dia minta ganti satu rekening. Aku sudah urus langsung lewat loket.',
          'sari5',
        ) +
        device(
          'Revisi_014　 /　 Contoh 3 baris',
          `<div id="compare">${['Sebelum', 'Sesudah']
            .map(
              (t, i) =>
                `<div class="ledger"><small>${t} unggahan</small>${['Alya', 'Dio', 'Kevin']
                  .map(
                    (name, j) =>
                      `<div><span>${name}</span><span>Rp1.500.000</span><span>••••${
                        [
                          ['1432', '5627', '2981'],
                          ['6804', '4190', '7352'],
                        ][i][j]
                      }</span></div>`,
                  )
                  .join('')}</div>`,
            )
            .join(
              '',
            )}</div><input type="range" id="divider" min="0" max="100" value="0" aria-label="Sebelum dan sesudah"><div class="pair">${button('name', 'Nama', 'key')}${button('amount', 'Nominal', 'key')}${button('account', 'Rekening', 'key')}</div>`,
        ) +
        note('Geser sampai ujung kanan, lalu pilih kolom yang berubah.')
      );
    case 'trace':
      return (
        line(
          'player',
          'Jumlah uangnya tetap. Yang diganti justru ke mana uang itu dikirim.',
          'player4',
        ) +
        device(
          'JEJAK KIRIMAN　 /　 02.15',
          `<div class="route">${[
            ['lab', 'LAB-07', 'logs'],
            ['server', 'Server', 'network'],
            ['bank', 'Gerbang bank', 'lock'],
          ]
            .map(([id, t, ic]) => button(id, icon(ic, 33) + t, 'node'))
            .join('<b>›</b>')}</div>`,
        ) +
        note('Ikuti jalur Revisi_014. Klik tiap titik mulai dari LAB-07.')
      );
    case 'malware':
      return (
        device(
          'PEREKAM KEAMANAN',
          `<div class="record">Gerbang bank <b>DITAHAN</b></div><div class="record danger">Server kampus <b>● Malware aktif</b></div><p>Revisi_014 berjalan sejak 02.15.</p>`,
        ) +
        line('player', 'Kok masih jalan? Sesi R-17 sudah kita tutup.', 'player5') +
        line(
          'raka',
          'Yang kita tutup tadi aksesnya. Lihat apa yang sudah berjalan di server sebelum itu.',
          'raka5',
        ) +
        button('save-log', 'Simpan jurnal perubahan')
      );
    case 'outage':
      return (
        device(
          'PORTAL BEASISWA　/　 GAGAL MEMBACA',
          `<div class="heroStat danger">0 <small>penerima</small></div>` +
            [
              ['02.15', 'Program asing berjalan'],
              ['02.22', 'Berkas utama basis data rusak'],
              ['02.23', 'Portal gagal membaca data'],
            ]
              .map(([t, d]) => button(t, `<code>${t}</code> ${d}`, 'row'))
              .join(''),
        ) + note('Pilih catatan saat kerusakan terjadi.')
      );
    case 'isolate':
      return (
        device(
          'PETA JARINGAN',
          `<div class="pair">${button('old', icon('alert', 28) + 'Utama · Rusak', 'node danger')}${button('spare', icon('network', 28) + 'Pengganti · Siaga', 'node')}</div>`,
        ) +
        note('Pilih server merah yang rusak. Pengiriman ke bank tetap ditahan.') +
        button('isolate', 'Isolasi server terpilih')
      );
    case 'naya':
      return (
        line(
          'naya',
          'Angka nol itu muncul pas portal gagal baca data. Bisa jadi datanya masih ada.',
          'naya1',
        ) +
        note(
          'Dua layar menunjukkan rak cadangan. Salah satunya tertunda. Cari gambar langsung sebelum memilih salinan.',
        ) +
        line('naya', 'Aku pegang kameranya. Kamu panggil Raka. Minta dia kasih tanda.', 'naya2') +
        button('call', 'Hubungi Raka lewat radio')
      );
    case 'radio':
      return (
        device(
          'INTERKOM　 /　 RAKA',
          `<div class="wave">${Array.from({ length: 42 }, (_, i) => `<i style="height:${10 + Math.abs(Math.sin(i * 4) * Math.cos(i / 5)) * 55}px"></i>`).join('')}</div>`,
        ) +
        line('player', 'Rak, kedipkan sentermu dua kali, sekarang.', 'player6') +
        button('twice', 'Minta Raka menyalakan senter')
      );
    case 'live':
      return (
        `<div class="pair feeds">${[1, 2].map((i) => button('cam-' + i, `<span>CAM 0${i}</span><i></i><b>${i === 1 ? 'Tidak ada isyarat' : 'Dua kedipan'}</b>`, 'feed')).join('')}</div>` +
        note('Pilih kamera yang menangkap dua kedipan senter Raka.')
      );
    case 'copy':
      return (
        device(
          'CAM 02　 /　 RAK ARSIP · DIPERBESAR',
          `<div class="pair">${button('A', icon('lock', 32) + 'A　02.00<small>Terkunci</small>', 'node')}${button('B', icon('files', 32) + 'B　02.20<small>Otomatis</small>', 'node')}</div>`,
        ) + note('Program asing mulai aktif pukul 02.15. Pilih salinan yang lebih awal.')
      );
    case 'raka':
      return (
        line(
          'raka',
          'Server lama biar tetap terpisah untuk diperiksa. Kita kerja di rak sebelah. Aku pegang senternya.',
          'raka7',
        ) + button('standby', 'Siapkan server pengganti')
      );
    case 'inputs':
    case 'outputs':
      return cablePanel(state);
    case 'print':
      return (
        device(
          'PEMBACA ARSIP　 /　 SALINAN A',
          `<div class="heroStat">7C-41</div><small>Catatan terpisah pukul 02.00</small><div class="pair">${['7C-14', '7C-41', '7D-41'].map((x) => button(x, x, 'key')).join('')}</div>`,
        ) + note('Pilih sidik digital yang sama persis dengan salinan A.')
      );
    case 'sandbox':
      return (
        device(
          'RUANG UJI TERPISAH',
          '<div class="record">Sidik digital <b>COCOK</b></div><div class="record">Koneksi publik <b>TERPUTUS</b></div>',
        ) + button('scan', 'Jalankan pemeriksaan keamanan')
      );
    case 'restore':
      return (
        device('HASIL PEMERIKSAAN', '<div class="signal">✓　Tidak ada program asing</div>') +
        button('load-A', 'Muat salinan A di server uji')
      );
    case 'delta':
      return (
        device(
          'JURNAL　 /　 SEJAK 02.00',
          '<div class="record">02.15　 Revisi_014 <b>86</b></div><div class="record">02.06　 LOKET-02 <b>1</b></div>',
        ) +
        note('Berapa perubahan yang tercatat sejak pencadangan?') +
        `<div class="pair">${button('86', '86', 'key')}${button('87', '87', 'key')}</div>`
      );
    case 'receipt':
      return (
        line('sari', 'Kertas yang aku titip… masih ada di bawah keyboard, kan?', 'sari7') +
        `<div class="deskTop">${button('B-014', keys + 'Angkat ujung keyboard', 'liftKey')}</div>`
      );
    case 'match':
      return (
        device(
          'TIM KEUANGAN　 /　 PERSETUJUAN 02.05',
          matchCard('ticket', receipt) +
            [
              ['013-nara-3816', '013　Nara　3816'],
              ['014-nara-3816', '014　Nara　3816'],
              ['014-dina-8316', '014　Dina　8316'],
            ]
              .map(([id, t]) => slot(id, 'B-' + t))
              .join(''),
        ) + note('Cocokkan kertas dengan persetujuan. Seret atau klik keduanya.')
      );
    case 'decision':
      return (
        device(
          'DAFTAR HASIL PEMULIHAN',
          `<div class="record">Nara · rekening lama <b class="danger">DITUTUP</b></div><div class="record">B-014 · ••••3816 <b>DISETUJUI</b></div>`,
        ) +
        note('86 perubahan dari paket palsu tidak memiliki persetujuan.') +
        button('all', 'Batalkan semua perubahan', 'key') +
        button('only-014', 'Terapkan B-014 · Ada persetujuan resmi')
      );
    case 'verify':
      return (
        device('SERVER UJI　 /　 1.200 PENERIMA', success) + button('all-green', 'Uji pemulihan')
      );
    case 'switch':
      return (
        device('HASIL UJI　 /　 LULUS', success.replace('checklist', 'checklist lit')) +
        button('open', 'Alihkan portal ke server baru')
      );
    case 'dawn':
      return (
        `<div class="sky dawn"><b>06:01</b><small>Daftar terkirim　 /　 1.200 penerima</small></div><div class="chat"><span class="typing">Sari　06.01 <i></i><i></i><i></i></span></div>` +
        note(
          'Kamu menoleh. Sari tersenyum dan mengangkat kedua tangannya. Kali ini, titik-titik itu ikut berhenti.',
        ) +
        line('sari', 'Kopinya sudah dingin, ya? Mau kubikinin lagi?', 'sari8') +
        button('finish', 'Balas Sari')
      );
    case 'end':
      return (
        line('player', 'Bentar. Aku cek dulu ini Sari yang mana.', 'player8') +
        `<div class="award">${icon('star', 48)}<h3>Analis Respons Insiden</h3>1.200 penerima terverifikasi</div>` +
        note(
          'Kamu dan Raka memulihkan portal. Tim keuangan mengirim daftar tepat waktu. Siapa di balik R-17? Tim keamanan melanjutkan penyelidikan.',
        ) +
        report
      );
  }
}
const cables = [
  [
    ['archive', 'Pembaca arsip', 'files'],
    ['log', 'Verifikasi', 'logs'],
    ['monitor', 'Monitor', 'eye'],
  ],
  [
    ['test', 'Server uji', 'network'],
    ['compare', 'Pembanding', 'compare'],
    ['result', 'Layar hasil', 'check'],
  ],
];
function cablePanel({ step, mask }) {
  const phase = Number(step === 'outputs'),
    connectors = cables[phase],
    order = phase ? [2, 0, 1] : [1, 2, 0];
  const ends = (ids, source) =>
    ids
      .map((i) => {
        const [key, text, symbol] = connectors[i],
          plugged = Boolean(mask & (1 << i));
        return `<button class="port p${i}" ${plugged ? 'disabled' : source ? `data-item="${key}" draggable="true"` : `data-slot="${key}"`}>${icon(symbol, 22)}${text}<i></i></button>`;
      })
      .join('');
  return (
    device(
      'RAK PEMULIHAN　 /　 TAHAP ' + (phase + 1) + ' DARI 2',
      `<div class="patch"><div>${ends([0, 1, 2], true)}</div><svg viewBox="0 0 100 300" preserveAspectRatio="none">${[0, 1, 2].map((i) => `<path class="p${i} ${mask & (1 << i) ? 'wired' : ''}" d="M0 ${50 + 100 * i} C45 ${50 + 100 * i} 55 ${50 + 100 * order.indexOf(i)} 100 ${50 + 100 * order.indexOf(i)}"/>`).join('')}</svg><div>${ends(order, false)}</div></div>`,
    ) + note('Hubungkan ikon yang sama. Seret kabel, atau klik ujung kiri lalu kanan.')
  );
}

export function transition(step) {
  const data = {
    pin: [
      'Sari Utami • Operator Beasiswa',
      'Akun Sari dibuka dari lab. Tiba-tiba muncul pesan dari Sari, padahal dia baru kembali membawa dua gelas kopi.',
    ],
    revoke: [
      'Sesi asing ditutup',
      'Kiriman ke bank ditahan. Sebelum kamu memutus aksesnya, R-17 sempat membuka B-014 lalu mengunggah Revisi_014 pukul 02.15.',
      line('sari', 'Nomor empat belas? Itu nomor di kertas yang aku titip tadi.', 'sari4'),
    ],
    diff: [
      '86 rekening berubah',
      'Pemeriksaan seluruh daftar menemukan 86 nomor rekening berubah. Nama dan nominalnya tetap. Nara justru tidak termasuk.',
    ],
    malware: [
      'Layar Sari mendadak kosong',
      'Jurnal sudah aman. Program dari Revisi_014 masih aktif. Sekarang portal menampilkan nol penerima.',
      line('sari', 'Kamu masih bisa lihat nama mereka? Di sini semuanya hilang.', 'sari6'),
    ],
    isolate: [
      'Server lama terisolasi',
      'Raka memastikan sambungan terputus. Naya memanggilmu lewat interkom. Ia menemukan dua tayangan ruang rak.',
    ],
    copy: [
      'Salinan A diamankan',
      'Salinan B dibuat setelah perubahan rekening.',
      line(
        'raka',
        'Salinan A sudah kupisahkan. Bawa jurnalnya. Kita periksa dulu isinya.',
        'raka6',
      ),
    ],
    restore: [
      '1.200 nama kembali',
      'Satu bunyi pendek. Data pukul 02.00 sudah dimuat di server uji. Bandingkan dengan jurnal agar perubahan resmi tidak hilang.',
    ],
    delta: [
      'Satu perubahan dari loket',
      '86 perubahan dari lab + 1 dari loket. Cocokkan perubahan Nara pukul 02.06 dengan tanda terima titipan Sari.',
      line('player', 'Delapan puluh tujuh? Di file tadi cuma ada delapan puluh enam.', 'player7'),
    ],
    receipt: ['Tanda terima ditemukan', receipt],
    switch: [
      'Portal kembali online',
      'Ujimu berhasil. Portal kini memakai server pengganti. Tim keuangan akan mengirim daftar pada pukul 06.00.',
    ],
  };
  return data[step];
}
