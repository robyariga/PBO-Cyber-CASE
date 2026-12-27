# CyberCase • Giliran Malam

Buka [kantor investigasi](http://127.0.0.1:8080/cybercase/) setelah menjalankan proyek. Kalau kamu sudah punya akun, masuk dengan akun lama untuk melanjutkan kasus.

## Menyelesaikan kasus pertama

1. Klik **Pilih kasus** di kiri atas. Buka **Login di Ujung Malam** dan klik **Mulai penyelidikan**. Perhatikan jam masuk akun Mira.
2. Karaktermu berjalan menemui Raka. Saat muncul **Giliranmu**, klik pertanyaan atau tekan **1**. Dengarkan jawabannya. Tekan **E** untuk langsung menampilkan kalimat lengkap. **Lewati** menghentikan suara dan **Ulangi** memutar jawaban sekali lagi.
3. Klik tujuan berwarna kuning. Karaktermu akan berjalan ke depan meja sebelum membukanya. Jika ingin bergerak sendiri, gunakan **WASD** atau panah dan tekan **E** di depan meja.
4. Pilih bukti di terminal. Cari baris yang menjawab pertanyaan, lalu tekan **Analisis & catat temuan**. Saat membaca catatan Mira, coba cocokkan nomor sesi di dua tempat. Kamu juga bisa kembali ke saksi untuk bertanya tentang temuan baru.
5. Buka **Jurnal (J)** untuk membandingkan bukti. Di **Meja Keputusan**, pilih kesimpulan, centang bukti, tentukan tindakan, lalu tulis alasan. Laporan yang dikirim tersimpan di riwayat. Raih setidaknya **70 poin** untuk membuka kasus berikutnya.

Bingung harus ke mana? Klik tujuan di kiri atas atau buka **Tugas (T)**. Bilah progres menghitung wawancara, tiga bukti, perbandingan, dan pengiriman laporan. **100%** berarti laporan sudah dikirim. Nilai penyelidikan dihitung terpisah. **Hubungan (B)** adalah papan opsional untuk menyusun dugaan.

## Di mana PC-07?

Dalam **Paket yang Tak Pulang**, PC-07 adalah komputer kantor nomor 7 yang sedang diselidiki. Kamu bekerja dari salinan catatannya. Tanya Naya, baca catatan pengiriman di **Jaringan**, periksa catatan koneksi di **Log**, lalu cek jadwal resmi di **Berkas**. Tidak perlu mencari PC-07 di peta kantor.

## Musik dan suara

Klik ikon speaker di kanan atas untuk mengaktifkan atau mematikan suara. Chrome dapat menunggu klik pertama sebelum memutar musik. Di menu pengaturan, buka **Pengaturan audio** untuk mencoba suara Raka, Naya dan Sari. Atur musik, efek, suasana kantor, dan dialog secara terpisah. Musik merendah selama tokoh berbicara.

## Apa yang ditambahkan?

- Tiga kasus awal mempertahankan judul, bukti asli, saksi utama dan jawaban kunci dari versi tim. Perluasan meliputi dialog bercabang, bantuan istilah, tantangan membaca bukti, papan hubungan, tindakan lanjutan, dan akibat keputusan.
- Dua kasus lanjutan adalah **Kunci Setelah Jam Pulang** dan **Empat Menit di Halte**. Fitur tim untuk lencana, rekap, piala, sertifikat PDF, efek ketikan dan pilihan musik tetap tersedia.
- Versi gerak menambahkan animasi empat arah, interaksi dari depan meja, langkah kaki, bunyi map dan terminal, efek bertanya, musik **Jejak malam**, tombol pertanyaan bernomor, dan progres kasus. Efek hujan dilepas.

## Menjalankan dari NetBeans

Gunakan proyek Java Web Ant, JDK 17 atau lebih baru, Tomcat 10.1 dan MariaDB. Untuk instalasi baru, siapkan skema sesuai `database/cybercase.sql` dengan akun lokal khusus. Untuk instalasi lama, pertahankan database yang ada. Saat aplikasi berjalan, kasus baru ditambahkan tanpa mengganti baris kasus yang sudah ada.

Atur `CYBERCASE_DB_URL`, `CYBERCASE_DB_USER`, dan `CYBERCASE_DB_PASSWORD` sebagai properti JVM, variabel lingkungan atau di `conf/cybercase-db.properties` pada direktori basis Tomcat. Konfigurasi kata sandi wajib disediakan di luar repositori. Alamat bawaan adalah `jdbc:mariadb://127.0.0.1:3306/cybercase` dan nama pengguna bawaan `cybercase_app`. Sesuaikan dengan port dan akun lokal. Jalankan MariaDB, pilih **Clean and Build**, lalu **Run** di NetBeans. Gunakan alamat dan port Tomcat yang sama setiap kali bermain.

Uji proyek dengan `ant clean dist test` pada lingkungan NetBeans yang sudah dikonfigurasi dan `node --test test/web/*.mjs` pada Node.js modern. Tes integrasi `DeskMariaDBIT` memerlukan basis data uji kosong tersendiri.

## Aset

Dialog Indonesia menggunakan klip suara buatan AI dari [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) dengan gaya M3, F4 dan F3 untuk Raka, Naya dan Sari. [Lisensi model](https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE). Game memutar klip lokal tanpa menghubungi layanan suara. Aset baru mencakup ilustrasi dan sprite dari ImageGen, musik dan efek dari Sound, serta efek Web Audio. Lisensi font Atkinson Hyperlegible, IBM Plex Mono dan Silkscreen berada dalam masing-masing folder `web/fonts`.
