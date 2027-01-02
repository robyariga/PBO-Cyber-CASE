# Akses 02.14 · Revisi 03

## Peta kode

- **web/story/main.js** mengatur akun, perpindahan ruang, tujuan dan dialog.
- **opening.js** dan **opening.css** menampilkan piket pertama, panduan bunyi dan peringatan lab. Pendaftaran dan proses masuk kembali ke awal cerita menggunakan pembukaan yang sama.
- **story.js** berisi jam adegan, nama perangkat dan bukti jurnal. **scenes.js** merender isi perangkat dan percakapan. **puzzles.js** menghubungkan masukan pemain ke tindakan.
- **web/world.js** menggambar dan menggerakkan karakter. **web/rooms.js** mendefinisikan area interaksi dan penghalang di CCTV serta server. Koordinat dihitung dari kaki karakter.
- **IncidentService.java** memeriksa tindakan secara berurutan. **GameServlet.java** memperoleh identitas dari sesi yang sudah masuk. Klien tidak mengirim ID pengguna.
- **MariaDBCaseRepository.java** menyimpan progres dalam satu transaksi. Versi cerita ini menggunakan kunci sesi-kedua-03 dengan urutan 0. Lima kasus lama mempunyai urutan positif dan progres masing-masing tetap terpisah.

## Penyimpanan

GET /api/incident mengembalikan tujuan aktif. POST /api/incident menerima score, step dan action. Nilai score menandai titik simpan, bukan nilai ujian. Pada dua panel kabel, tiga bit menunjukkan ujung mana yang sudah dipasang. Nilai 7 otomatis berpindah ke panel selanjutnya. Jangan mengubah urutan langkah yang sudah dirilis tanpa migrasi atau kunci versi baru.

Tindakan salah menghasilkan HTTP 422. Dua tab yang mencoba maju dari titik simpan sama hanya dapat menyimpan satu perubahan. Tab yang tertinggal menerima HTTP 409 lalu membaca ulang progres. GET /api/incident-report hanya menghasilkan laporan setelah epilog. Laporan dibentuk dari rangkaian temuan wajib dan identitas analis.

## Audio

Google AI Studio menghasilkan 25 klip Bahasa Indonesia menggunakan Gemini 3.8 Flash TTS. Sari memakai Fola, Raka memakai Knox, Naya memakai Kira dan analis memakai Elio. Berkas WAV dipotong per dialog, disamakan tingkat suaranya lalu dikodekan ke Ogg Vorbis mono 24 kHz. Game memutar berkas dari web/audio/scene tanpa menghubungi Studio. Efek notifikasi dan keberhasilan dibuat oleh Web Audio di audio.js.

## Uji cepat

Jalankan Test Project di NetBeans, node --test test/web/*.test.mjs dan ant -f cli/build.xml test. Untuk uji manual pakai akun baru. Coba lift sejak awal, periksa E pada dua meja, pasang kabel keliru lalu muat ulang setelah satu kabel benar. Coba batalkan semua perubahan sebelum mengambil keputusan yang sah. Pastikan laporan hanya muncul setelah epilog.
