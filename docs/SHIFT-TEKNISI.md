# Shift teknisi

Klik monitor atau label **Terminal Jaringan**, **Terminal Log** atau **Meja Berkas**. Investigator berjalan ke sisi meja yang bisa dijangkau. Untuk bermain dengan keyboard, berdiri di lantai di depan kursi lalu tekan **E**. Terminal Log ada di kiri atas dengan layar sidik jari. Meja Berkas berada di kiri bawah dengan ikon folder. Dari tengah kantor, lewati sisi kanan kardus lalu belok kiri di bawah meja. Desktop muncul lebih dulu. Pilih **Bukti kasus** untuk menyelidiki, atau klik aplikasi perangkat. Tombol **Pasang kabel** di peta langsung membuka panel sambungan di Ruang Server.

- **Pasang kabel** di Terminal Jaringan. Cocokkan VLAN pada perangkat dan port switch. Seret dari kiri ke kanan atau pilih kedua ujung secara berurutan dengan klik, ketuk, atau Tab dan Enter. Satu port sengaja dibiarkan kosong. Klik port yang terisi untuk mencabut kabel, lalu gunakan **Uji jalur**.
- **Urutkan log** di Terminal Log. Sesuaikan jam tiap perangkat sebelum menentukan urutan. Misalnya, jika layar menunjukkan 02.14.09 dengan selisih +9 detik, waktu acuannya 02.14.00.
- **Cek salinan** di Meja Berkas. Cari baris yang semua byte-nya cocok dengan contoh asli. Setiap batang mewakili satu nilai heksadesimal.
- **Konsol** menerima perintah permainan. Ketik `bantuan`, `status`, `modul` atau `latihan`. Gunakan `daftar` lalu `buka 1` untuk memeriksa bukti pertama yang tersedia di terminal itu. Panah atas memanggil perintah terakhir.

Sambungan kabel membuka rekaman CCTV untuk menyelesaikan Operasi Segel Merah. Cek salinan dan urutan log bersifat opsional. Status selesai disimpan per akun di penyimpanan lokal peramban pada alamat yang digunakan. Penghapusan data situs akan mereset indikator ini. Mengganti tab di komputer mempertahankan susunan sementara, sedangkan keluar dari komputer memulai soal baru saat dibuka lagi. Progres kampanye dan XP tetap ditangani server. Aktivitas jaringan dan konsol memakai simulasi di game.

Pergerakan memakai posisi kaki pada lantai kantor. Meja, kursi, pot, kardus, NPC dan dinding menghalangi jalan. Posisi lama di luar lantai disesuaikan saat masuk. Mulai dari titik tengah jika akun memakai koordinat awal versi sebelumnya.

## Menelusuri kode

| Saat pemain melakukan sesuatu | Alur di kode |
| --- | --- |
| Menekan tombol arah | `world.js` membaca arah. `navigation.js` memindahkan kaki sedikit demi sedikit dan memeriksa setiap sumbu. |
| Mengeklik layar | `office.js` mencari objek yang diklik. `findRoute` mencari jalan ke sisi interaksi. `World.interact` memeriksa jarak sekali lagi sebelum membuka layar. |
| Berpindah tab | `stations.js` memuat bukti kasus atau latihan. `console.js` mempertahankan isi tab selama komputer masih terbuka. |
| Memasang kabel | `technician.js` menyimpan nomor port per perangkat. Memakai port yang sudah terisi melepaskan sambungan lama. |
| Menyimpan posisi | `GameServlet` menerima koordinat. `GameSession` meminta `OfficeFloor` memeriksa telapak kaki sebelum menyimpan ke MariaDB. Saat berada di ruang lain, posisi terakhir di kantor tetap disimpan. |

### Jika gambar kantor berubah

1. Sesuaikan `web/office.json` pada kanvas logis 1152 × 880. Empat angka pada setiap penghalang berarti tepi kiri, atas, kanan, lalu bawah.
2. Sesuaikan area klik dan sisi interaksi di `web/office.js`. Pemain harus bisa menekan E saat berdiri tepat di tepi penghalang. Periksa juga potongan gambar di `World.drawForeground` ketika karakter lewat di belakang monitor.
3. Jalankan `node --test test/web/*.test.mjs` dan **Test Project** di NetBeans. Jalankan ulang proyek agar server membaca peta terbaru, lalu muat ulang halaman di Chrome.
