# F4 — Bukti Jaringan dan Berkas

**Achmad Rafi Dwiyandar · Kelompok 7** · Durasi 3–5 menit.

## Persiapan

Jalankan MariaDB dan buka proyek Ant ini di NetBeans dengan JDK 17+ dan **Tomcat 10.1**.
Ikuti bagian persiapan database di README untuk instalasi baru. Pilih **Test**, lalu
**Clean and Build** dan **Run**. Gunakan URL dari Output NetBeans (biasanya
`http://localhost:8080/cybercase/`). WAR ada di `dist/cybercase.war`.
Siapkan akun dengan kasus 2 terbuka (skor kasus 1 ≥70) dan tanpa kasus lain yang aktif.
Untuk memperlihatkan kasus 3 langsung, siapkan akun yang sudah membukanya.

## Demo

1. **Terminal Jaringan** → **Tambah bukti latihan** → **Isi contoh**. Ubah port ke
   `65536`. Klik **Daftarkan bukti**: pesan menampilkan rentang port, isian tetap ada.
   Kembalikan ke `4444`, daftarkan, lalu **Analisis latihan**. Tunjukkan arah koneksi,
   volume, ID, kategori, dan alasan port perlu ditinjau meski tujuan terdaftar.
2. **Meja Berkas** → **Tambah bukti latihan** → **Isi contoh** → **Daftarkan bukti**.
   Bandingkan `invoice.pdf.exe`, `.exe`, `PE32 / MZ`, dan kedua SHA-256. Klik
   **Analisis latihan**. Hash berbeda menunjukkan perbedaan isi; eksekusi memerlukan
   jejak proses. Kembali ke workstation untuk membuka ulang bukti.
3. Ambil **Paket yang Tak Pulang** di papan misi. Di Terminal Jaringan buka `net-flow`
   (port **443**). Tandai byte terkirim, status tujuan, dan payload. Klik **Analisis &
   catat temuan**. Cocokkan dengan `proxy-log` di Terminal Log dan `transfer-file`
   di Meja Berkas. Analisis keduanya. Wawancarai Naya untuk konteks tambahan.
4. Tekan **J**. Cocokkan ID temuan dengan pilihan di meja keputusan. Pilih rujukan
   yang relevan, lalu tulis alasan sendiri: berapa volume yang teramati, ke mana
   transfer dikirim, dan apa yang masih belum diketahui dari log TLS? Kirim keputusan
   untuk menutup investigasi dan membuka laporan TXT.
5. **Alternatif kasus 3:** tandai ekstensi, signature, dan perbandingan hash pada
   `invoice-file`. Buka `process-log` di Terminal Log dan `process-net` di Terminal
   Jaringan. Jelaskan bukti mana yang menunjukkan integritas dan mana yang menunjukkan
   eksekusi sebelum merujuk ID di meja keputusan.

## Batas simulasi

- Hanya teks sintetis. Tidak ada unggahan, pembacaan berkas lokal, atau penghitungan hash.
- Latihan tersedia sebelum mengambil misi. `EvidenceService` menyimpan satu `CaseFile`
  per sesi HTTP investigator, maksimal 100 bukti. Input identik membuka ID yang sama.
  Muat ulang halaman tetap mempertahankan latihan selama sesi aktif. Logout, sesi
  berakhir, atau redeploy dapat menghapus latihan. Latihan tidak masuk skor, jurnal,
  rujukan, atau laporan kampanye.
- Skenario dibaca dari `cases.content_json`. Metadata dengan label lama dibaca saat
  pemuatan; kolom yang tidak tersedia tetap ditandai. Tidak perlu impor ulang, reset,
  atau perubahan skema. Temuan yang sudah tersimpan tetap memakai penjelasan awal.
