<div align="center">
  <img src="web/favicon.svg" width="72" alt="Logo CyberCase" />

  <h1>CYBERCASE 2.0</h1>

  <p><strong>Digital Forensics Investigation RPG</strong></p>
  <p><em>Setiap jejak punya cerita. Setiap kesimpulan membutuhkan bukti.</em></p>

  <p>
    <img src="https://img.shields.io/badge/Java-17-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white" alt="Java 17" />
    <img src="https://img.shields.io/badge/Jakarta-Servlet-1976D2?style=for-the-badge" alt="Jakarta Servlet" />
    <img src="https://img.shields.io/badge/MariaDB-JDBC-003545?style=for-the-badge&logo=mariadb&logoColor=white" alt="MariaDB JDBC" />
    <img src="https://img.shields.io/badge/License-MIT-22C997?style=for-the-badge" alt="MIT License" />
  </p>

  <p><strong>Tugas Besar Pemrograman Berorientasi Objek · Telkom University</strong></p>

  <p>
    <a href="#tentang-cybercase">Tentang</a> ·
    <a href="#berkas-kasus">Kasus</a> ·
    <a href="#cara-bermain">Gameplay</a> ·
    <a href="#implementasi-pbo">PBO</a> ·
    <a href="#mulai-cepat">Instalasi</a> ·
    <a href="#pengujian">Pengujian</a>
  </p>

  <img src="docs/v2/intro.png" width="100%" alt="Sari menghubungi investigator satu jam sebelum rapat" />
  <p><sub><strong>OPERASI SEGEL MERAH</strong> · Lima bab, tiga ruangan dan satu keputusan di rapat pagi.</sub></p>
</div>

## Tentang CyberCase

**CyberCase** adalah game edukasi berbasis web yang menggabungkan role-playing game (RPG), simulasi investigasi insiden siber, dan penerapan prinsip Pemrograman Berorientasi Objek (PBO).

Sari dituduh menjual daftar gaji. Bisakah kamu menguji tuduhan itu sebelum rapat pemecatan? Ikuti petunjuk Raka, periksa komputer, hidupkan CCTV dan cari Peti 17. Di rapat, gunakan temuan tim untuk menilai sebuah kesaksian.

[Panduan CyberCase 2.0 dan mode terminal sesuai proposal](docs/V2.md)

| 5 kasus investigasi | 3 jenis bukti | 100 poin per kasus | 70 poin untuk lulus |
| :---: | :---: | :---: | :---: |
| Kampanye dengan progres bertahap | Log, jaringan, dan berkas | Rubrik evaluasi terperinci | Membuka misi berikutnya |

> **Tujuan pembelajaran:** memahami cara membedakan indikator mencurigakan dari bukti yang cukup untuk mengonfirmasi insiden, sekaligus mempelajari penerapan objek, abstraksi, pewarisan, dan polimorfisme dalam aplikasi nyata.

## Fitur utama

| Fitur | Pengalaman yang ditawarkan |
| :--- | :--- |
| 🏢 **Kantor 2.5D interaktif** | Bergerak di lingkungan virtual, berinteraksi dengan objek, dan mengunjungi workstation menggunakan keyboard atau klik. |
| 📁 **Campaign investigasi** | Lima kasus fiktif bertahap dengan briefing, NPC, dan bukti yang saling berkaitan. |
| 🔍 **Analisis bukti digital** | Membaca log, meninjau metadata jaringan, memeriksa signature serta hash berkas, dan mencatat temuan. |
| 🧪 **Laboratorium mandiri** | Simulasi autentikasi serta latihan metadata jaringan dan file yang terpisah dari skor kampanye. |
| 📓 **Jurnal investigasi** | Mengumpulkan temuan, mencatat observasi, dan memilih bukti yang mendukung kesimpulan. |
| 🎯 **Evaluasi berbasis rubrik** | Mendapat skor, rincian penilaian, pembahasan, dan saran perbaikan setelah menyelesaikan kasus. |
| 📈 **XP dan progres** | Menaikkan level dengan meningkatkan skor terbaik dan membuka kasus berikutnya. |
| 📄 **Laporan investigasi** | Meninjau riwayat keputusan dan mengunduh laporan berformat TXT. |
| 🧭 **Panduan interaktif** | Tutorial, rekomendasi langkah selanjutnya, dan kamus istilah forensik di dalam permainan. |
| 👤 **Akun investigator** | Registrasi, autentikasi, dan penyimpanan progres, posisi, serta riwayat di database. |

## Berkas kasus

Setiap misi mengajak investigator menguji hipotesis berdasarkan bukti, bukan menebak jawaban.

| Misi | Fokus investigasi | Pertanyaan utama |
| :--- | :--- | :--- |
| **01 — Login di Ujung Malam** | 🔐 Forensik log autentikasi | Apa yang sebenarnya terjadi pada akun pegawai di luar jam kerja? |
| **02 — Paket yang Tak Pulang** | 🌐 Forensik jaringan | Apakah transfer data yang tidak biasa memiliki bukti cukup untuk dikategorikan sebagai eksfiltrasi? |
| **03 — Berkas Bermuka Dua** | 📄 Forensik file | Apakah berkas yang dibuka pengguna benar-benar dokumen yang seharusnya, dan apa yang terjadi setelahnya? |
| **04 — Kunci Setelah Jam Pulang** | Akses dan izin arsip | Apakah hak cetak mencakup ekspor berkas? |
| **05 — Empat Menit di Halte** | Rekonstruksi kronologi | Kapan pemindai membaca label dan kapan pesan tiba? |

### Kenali tim investigasi

<div align="center">
  <img src="web/characters-25d.png" width="82%" alt="Empat karakter asli CyberCase: investigator, Raka, Sari, dan Naya" />
</div>

| Investigator | Raka | Sari | Naya |
| :---: | :---: | :---: | :---: |
| Kamu sebagai pemain | Administrator sistem | Staf arsip | Analis jaringan |

Informasi dari NPC melengkapi bukti teknis. Cocokkan keterangan mereka dengan temuan di terminal dan berkas sebelum mengajukan keputusan.

## Cara bermain

### Alur investigasi

```mermaid
flowchart TD
    A["Masuk sebagai investigator"] --> B["Mulai bab dari pesan Sari atau papan misi"]
    B --> C["Wawancarai NPC terkait"]
    C --> D["Periksa dan analisis bukti"]
    D --> E["Hubungkan temuan di Jurnal"]
    E --> F["Pilih keputusan, tulis alasan, dan rujuk bukti"]
    F --> G["Evaluasi, umpan balik, dan laporan"]
    G --> H{"Skor minimal 70?"}
    H -->|Ya| I["Kasus berikutnya terbuka jika tersedia"]
    H -->|Tidak| J["Ulangi kasus dan perbaiki analisis"]
    J --> B
    I -->|Masih ada bab| B
    I -->|Lima bab lulus| K["Amankan surat dari Peti 17 jika belum"]
    K --> L["Uji kesaksian saat rapat"]
```

Urutan wawancara dan pemeriksaan bukti dapat dipilih secara bebas; panduan permainan menyarankan langkah yang belum diselesaikan.

### Kontrol investigator

| Kontrol | Aksi | Kontrol | Aksi |
| :---: | :--- | :---: | :--- |
| `W` `A` `S` `D` / tombol panah | Bergerak | `E` | Berinteraksi |
| Klik lantai | Berjalan ke lokasi | `J` | Buka jurnal |
| Klik NPC atau workstation | Menuju objek dan berinteraksi | `Esc` | Tutup dialog |

Tombol arah dan interaksi pada layar juga tersedia untuk perangkat sentuh.

### Workstation

Buka [panduan Shift Teknisi](docs/SHIFT-TEKNISI.md) untuk mencoba sambungan kabel VLAN, urutan log, perbandingan salinan, dan konsol interaktif. Hubungkan kabel agar bisa menuntaskan cerita Peti 17. Urutan log dan cek salinan merupakan latihan tambahan. XP berasal dari nilai kasus.

| Lokasi | Aktivitas |
| :--- | :--- |
| **Peta atau lift** | Berpindah antara kantor, Ruang Server dan Ruang CCTV. |
| **Papan Misi** | Menerima kasus dan memantau kelulusan. |
| **Terminal Log** | Menelusuri kejadian autentikasi dan menjalankan simulasi login. |
| **Terminal Jaringan** | Memeriksa tujuan, protokol, ukuran transfer, dan konteks aktivitas jaringan. |
| **Meja Berkas** | Membandingkan nama file, signature, metadata, dan hash terhadap acuan. |
| **Meja Keputusan** | Menentukan verdict, menjelaskan alasan, serta mengutip bukti yang telah dianalisis. |

### Sistem keputusan dan penilaian

Investigator dapat memilih **Terkonfirmasi**, **Mencurigakan**, atau **Bukti tidak cukup**. Permainan menilai bukan hanya keputusan yang dipilih, tetapi juga kualitas proses menuju keputusan tersebut.

| Komponen evaluasi | Bobot maksimum |
| :--- | ---: |
| Keputusan | **35** |
| Analisis bukti | **30** |
| Rujukan bukti | **15** |
| Kelengkapan alasan | **15** |
| Wawancara NPC | **5** |
| **Total** | **100** |

- Minimal dua bukti harus dianalisis dan setidaknya satu bukti harus dirujuk sebelum mengirim kesimpulan.
- Skor minimal **70/100** diperlukan untuk membuka kasus selanjutnya.
- XP total dihitung dari jumlah skor terbaik setiap kasus × 5; naik level setiap 500 XP.
- Kelengkapan alasan diperiksa dengan kata kunci konsep yang ditentukan untuk masing-masing kasus, bukan oleh model AI.
- Laporan hasil investigasi dapat diunduh melalui **Profil → Lihat riwayat laporan**.

## Implementasi PBO

CyberCase menggunakan konsep PBO sebagai fondasi logika permainan. Setiap bukti memiliki karakteristik berbeda, tetapi dapat ditangani menggunakan kontrak objek yang sama.

### Model bukti dan polimorfisme

```mermaid
classDiagram
    direction TB
    class Evidence {
        <<abstract>>
        -String id
        -String title
        -String source
        +getSummary() String
        +getMetadata() Map
        +analyze() List
    }
    class LogEvidence {
        +getSummary() String
        +analyze() List
    }
    class NetworkEvidence {
        +getMetadata() Map
        +analyze() List
    }
    class FileEvidence {
        +getMetadata() Map
        +analyze() List
    }
    Evidence <|-- LogEvidence
    Evidence <|-- NetworkEvidence
    Evidence <|-- FileEvidence
    CaseFile "1" --> "0..*" Evidence : memuat
    Investigation --> CaseFile : menyelidiki
    Investigation "1" --> "0..*" Finding : mencatat
```

| Prinsip PBO | Implementasi pada CyberCase |
| :--- | :--- |
| **Encapsulation** | Atribut objek dibuat `private`; getter, validasi konstruktor, dan koleksi yang tidak dapat dimodifikasi menjaga integritas data. Contoh: [Evidence.java](src/java/id/cybercase/domain/Evidence.java) dan [CaseFile.java](src/java/id/cybercase/domain/CaseFile.java). |
| **Abstraction** | Abstract class [Evidence](src/java/id/cybercase/domain/Evidence.java) mendefinisikan kontrak `getSummary()` dan `analyze()` untuk berbagai jenis bukti. |
| **Inheritance** | `LogEvidence`, `NetworkEvidence`, dan `FileEvidence` mewarisi atribut serta perilaku umum dari `Evidence`. |
| **Polymorphism** | [Investigation](src/java/id/cybercase/domain/Investigation.java) memanggil `evidence.analyze()` tanpa harus mengetahui subtype konkret. Implementasi setiap subtype menghasilkan temuan sesuai karakteristiknya. |
| **Interface & dependency separation** | [CaseRepository](src/java/id/cybercase/infra/CaseRepository.java) menjadi kontrak penyimpanan; [MariaDBCaseRepository](src/java/id/cybercase/infra/MariaDBCaseRepository.java) menangani implementasi JDBC dan SQL. |
| **Object relationships** | `CaseFile` memuat bukti, `Investigation` menghubungkan kasus dengan investigator dan temuan, lalu `InvestigationReport` menyusun hasil investigasi. |

Contoh pemanggilan analisis menggunakan tipe abstrak (disederhanakan dari `Investigation.analyzeEvidence()`):

```java
Evidence evidence = caseFile.evidence(evidenceId);
List<Finding> findings = evidence.analyze();
```

Walaupun variabel bertipe `Evidence`, Java akan menjalankan metode `analyze()` milik kelas konkret yang sesuai: log, jaringan, atau file.

## Arsitektur sistem

CyberCase menggunakan arsitektur berlapis untuk memisahkan antarmuka, aturan bisnis, model domain, dan penyimpanan data.

```mermaid
flowchart TD
    UI["Browser · JSP, CSS, JavaScript, Canvas 2D"]
    WEB["Web layer · Jakarta Servlet / JSON API"]
    SERVICE["Service layer · Auth, GameSession, Evaluator, Report"]
    DOMAIN["Domain layer · Evidence, CaseFile, Investigation"]
    REPO["CaseRepository · interface"]
    JDBC["MariaDBCaseRepository · JDBC"]
    DB[("MariaDB · akun, kasus, progres, laporan")]

    UI <--> WEB
    WEB --> SERVICE
    SERVICE --> DOMAIN
    SERVICE --> REPO
    REPO -. diimplementasikan oleh .-> JDBC
    JDBC <--> DB
```

### Teknologi yang digunakan

| Lapisan | Teknologi | Peran |
| :--- | :--- | :--- |
| Game & antarmuka | HTML, CSS, JavaScript, Canvas 2D, JSP | Dunia 2.5D, kontrol, dialog, jurnal, dan visualisasi hasil |
| Backend | Java 17, Jakarta Servlet | API permainan, autentikasi, dan koordinasi investigasi |
| Persistence | MariaDB, JDBC Driver 3.5.10 | Akun, sesi, temuan, progres, dan laporan |
| Serialisasi | Jackson 2.18.6 | Pertukaran data JSON |
| Server | Apache Tomcat 10.1 | Menjalankan servlet dan JSP |
| IDE & build | Apache NetBeans, Apache Ant | Pengembangan Java Web dan pembuatan WAR |
| Pengujian | JUnit 4.13.2, Node.js test runner | Pengujian domain, evaluasi, dan interaksi game |

### Database dan autentikasi

- Skema database tersedia di [database/cybercase.sql](database/cybercase.sql), dengan tabel akun, sesi, kasus, investigasi, temuan, wawancara, progres, dan laporan.
- Data lima kasus awal tersedia di `src/java/database/seed.json` dan dimuat ketika aplikasi dijalankan.
- Kata sandi akun investigator diproses menggunakan PBKDF2-HMAC-SHA256 dengan salt, sedangkan token sesi disimpan dalam bentuk hash SHA-256.
- Riwayat laporan hanya diambil untuk investigator pemilik investigasi tersebut.

> **Catatan:** CyberCase dirancang untuk pembelajaran dan demonstrasi lokal, bukan sebagai sistem forensik atau layanan autentikasi produksi.

## Mulai cepat

### 1. Prasyarat

- **JDK 17** atau lebih baru.
- **Apache NetBeans** dengan dukungan proyek Java Web Ant.
- **Apache Tomcat 10.1**. Gunakan versi ini karena proyek memakai `jakarta.servlet` (bukan `javax.servlet` pada Tomcat lama).
- **XAMPP / MariaDB** untuk database. Nyalakan Apache XAMPP hanya bila menggunakan phpMyAdmin.

Dependensi Java telah disertakan di folder [lib/](lib/).

### 2. Clone repository

```bash
git clone https://github.com/robyariga/PBO-Cyber-CASE.git
cd PBO-Cyber-CASE
```

### 3. Siapkan database

1. Buka **XAMPP Control Panel** dan jalankan **MySQL** (MariaDB).
2. Jalankan Apache XAMPP untuk membuka [phpMyAdmin](http://localhost/phpmyadmin/).
3. Masuk dengan akun database yang memiliki izin membuat database dan pengguna, lalu pilih **Import**.
4. Impor [database/cybercase.sql](database/cybercase.sql).

Skrip membuat database `cybercase`, tabel-tabelnya, dan akun JDBC lokal `cybercase_app`.

Koneksi bawaan:

```text
jdbc:mariadb://127.0.0.1:3306/cybercase
```

Jika konfigurasi lokal berbeda, atur variabel berikut sebelum menjalankan NetBeans atau Tomcat:

| Variabel | Keterangan |
| :--- | :--- |
| `CYBERCASE_DB_URL` | URL JDBC MariaDB |
| `CYBERCASE_DB_USER` | Username database |
| `CYBERCASE_DB_PASSWORD` | Password database |

Lihat [JDBC.java](src/java/database/JDBC.java) untuk konfigurasi koneksi. Gunakan kredensial khusus pengembangan lokal dan jangan memasukkan kredensial produksi ke repository.

### 4. Jalankan aplikasi

1. Buka NetBeans → **File → Open Project**.
2. Pilih folder proyek yang berisi `build.xml` dan `nbproject/`.
3. Daftarkan Tomcat 10.1 melalui **Services → Servers → Add Server**, jika belum tersedia.
4. Pilih Tomcat pada **Project Properties → Run**.
5. Klik kanan proyek → **Run**.

<div align="center">
  <a href="http://localhost:8080/cybercase/">
    <img src="https://img.shields.io/badge/BUKA%20CYBERCASE-LOCALHOST%3A8080-22C997?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Buka CyberCase di localhost:8080" />
  </a>
  <p><sub>Setelah Tomcat berjalan, buka URL sesuai port server lokal.</sub></p>
</div>

Pilih **Daftar investigator** untuk membuat akun permainan. Data kasus akan dimuat saat aplikasi pertama kali berjalan. Akun investigator berbeda dari akun JDBC.

<details>
<summary><strong>Alternatif: build dan deploy WAR secara manual</strong></summary>

1. Pastikan database sudah disiapkan.
2. Jalankan **Clean and Build** dari NetBeans.
3. Hasil build tersedia di `dist/cybercase.war`.
4. Salin WAR ke direktori `webapps/` milik Tomcat 10.1.
5. Jalankan Tomcat, lalu akses `http://localhost:8080/cybercase/`.

</details>

## Struktur repository

```text
PBO-Cyber-CASE/
├── database/
│   └── cybercase.sql            # Skema database
├── lib/                         # Dependensi runtime
├── nbproject/                   # Konfigurasi NetBeans & Ant
├── src/java/
│   ├── database/                # JDBC dan seed kasus
│   └── id/cybercase/
│       ├── domain/              # Model dan kelas bukti
│       ├── service/             # Aturan bisnis permainan
│       ├── infra/               # Repository dan persistence
│       └── web/                 # Servlet dan JSON API
├── web/
│   ├── WEB-INF/views/           # Halaman JSP
│   ├── app.js                   # Integrasi UI dan API
│   ├── world.js                 # Input, animasi dan interaksi di kanvas
│   ├── office.json              # Batas lantai bersama Java dan browser
│   ├── office.js                # Objek, area klik dan jangkauan interaksi
│   ├── navigation.js            # Tabrakan kaki dan pencarian jalur
│   ├── stations.js              # Pemeriksaan bukti dan latihan
│   ├── console.js               # Tab komputer dan perintah simulasi
│   ├── technician.js            # Tiga tantangan Shift Teknisi
│   ├── guide.js                 # Panduan, tutorial, evaluasi
│   ├── visuals25.js             # Rendering kantor dan karakter
│   └── office-25d.png           # Aset visual kantor
├── test/                        # Unit test Java dan JavaScript
├── build.xml                    # Konfigurasi Ant
├── LICENSE
└── README.md
```

## Pengujian

Repository menyediakan pengujian untuk logika analisis bukti, penilaian kasus, latihan independen, panduan, tampilan evaluasi, serta pergerakan dan interaksi di kantor.

| Area pengujian | File atau lokasi |
| :--- | :--- |
| Kamera, ruang tambahan dan cerita | [explore.test.mjs](test/web/explore.test.mjs) |
| Batas lantai dan navigasi | [OfficeFloorTest.java](test/id/cybercase/OfficeFloorTest.java) dan [terminal.test.mjs](test/web/terminal.test.mjs) |
| Analisis polimorfik dan validasi bukti | [EvidenceTest.java](test/id/cybercase/EvidenceTest.java) |
| Evaluasi kasus | [CaseEvaluatorTest.java](test/id/cybercase/service/CaseEvaluatorTest.java) |
| Laboratorium bukti | [EvidenceServiceTest.java](test/id/cybercase/service/EvidenceServiceTest.java) |
| Logika panduan, evaluasi UI, dan terminal | [test/web/](test/web/) |

Untuk menjalankan unit test Java, gunakan **Test Project** pada NetBeans. Untuk pengujian JavaScript, jalankan perintah berikut dari root repository dengan Node.js 22 atau lebih baru:

```bash
node --test test/web/*.test.mjs
```

<details>
<summary><strong>Troubleshooting instalasi</strong></summary>

| Masalah | Solusi |
| :--- | :--- |
| Proyek tidak dikenali NetBeans | Pastikan folder yang dibuka berisi `build.xml` dan `nbproject/`; dukungan Java Web harus aktif. |
| Tomcat tidak dapat memuat servlet | Periksa JDK, Tomcat 10.1, dan konfigurasi server di NetBeans. |
| HTTP 404 pada `/cybercase/` | Periksa status deployment, context path, dan port server. Lihat log startup apabila database belum siap. |
| Koneksi database ditolak | Pastikan MariaDB berjalan, skema sudah diimpor, dan URL serta kredensial JDBC cocok. |
| Port 3306 sedang digunakan | Gunakan port MariaDB yang sesuai dan perbarui `CYBERCASE_DB_URL`. Restart NetBeans/Tomcat setelah mengubah konfigurasi. |
| Progres dari versi SQLite tidak terlihat | Versi saat ini menggunakan MariaDB; data dari versi lama perlu dimigrasikan secara terpisah. |

</details>

## Kontributor dan lisensi

Dikembangkan sebagai Tugas Besar mata kuliah **Pemrograman Berorientasi Objek (PBO)**. Lihat daftar [kontributor repository](https://github.com/robyariga/PBO-Cyber-CASE/graphs/contributors) untuk riwayat kontribusi.

Proyek ini menggunakan [MIT License](LICENSE).

---

<div align="center">
  <img src="web/favicon.svg" width="36" alt="CyberCase" />
  <p><strong>CYBERCASE // UNIT FORENSIK DIGITAL</strong></p>
  <p><em>Amati jejaknya. Hubungkan buktinya. Pertanggungjawabkan kesimpulannya.</em></p>
  <sub>Seluruh kasus dan data bukti dalam permainan merupakan simulasi edukatif.</sub>
</div>
