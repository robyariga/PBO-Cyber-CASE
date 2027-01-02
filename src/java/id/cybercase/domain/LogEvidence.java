package id.cybercase.domain;

import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;

/** PIC Abdul (F3). Bukti log autentikasi, simulasi login, dan aturan risiko log. */
public final class LogEvidence extends Evidence {
  public static final int LOGIN_THRESHOLD = 5;
  private static final DateTimeFormatter LOG_TIME =
      DateTimeFormatter.ofPattern("uuuu-MM-dd HH:mm:ss 'WIB'").withZone(ZoneId.of("Asia/Jakarta"));
  private final int failedAttempts;
  private final boolean successfulLogin;
  private final String simulationIp;

  public LogEvidence(
      String id,
      String title,
      String source,
      String raw,
      String station,
      int failures,
      boolean success) {
    this(id, title, source, raw, station, failures, success, null);
  }

  private LogEvidence(String id, String title, String source, String raw, String station,
      int failures, boolean success, String simulationIp) {
    super(id, title, source, raw, station);
    this.simulationIp = simulationIp;
    if (failures < 0) {
      throw new IllegalArgumentException("Jumlah login gagal tidak boleh negatif.");
    }
    failedAttempts = failures;
    successfulLogin = success;
  }

  /**
   * Data latihan dibuat terpisah dari daftar bukti kasus.
   * PIC Abdul (F3). Membuat bukti log simulasi dan memvalidasi input IPv4 serta jumlah login gagal.
   */
  public static LogEvidence simulateLogin(String ip, int failures, boolean success) {
    String[] parts = ip == null ? new String[0] : ip.strip().split("\\.", -1);
    if (parts.length != 4) throw new IllegalArgumentException("Masukkan alamat IPv4 yang valid.");
    for (String part : parts) {
      if (!part.matches("0|[1-9][0-9]{0,2}") || Integer.parseInt(part) > 255) {
        throw new IllegalArgumentException("Masukkan alamat IPv4 yang valid.");
      }
    }
    String address = ip.strip();
    String raw = LOG_TIME.format(Instant.now())
        + " src=" + address + " failed=" + failures + " success=" + success;
    return new LogEvidence("sim-login", "Simulasi login", "Terminal Log", raw, "logs", failures, success, address);
  }

  @Override
  public String getSummary() {
    if (failedAttempts == 0 && simulationIp == null) {
      return getTitle() + " / " + getSource();
    }
    String prefix = simulationIp == null ? "" : "IP " + simulationIp + " / ";
    return prefix + failedAttempts + " login gagal. "
        + (successfulLogin ? "Pengguna kemudian berhasil masuk." : "Tidak ada login yang berhasil setelah itu.");
  }

  // PIC Abdul (F3). Aturan risiko log: ambang login gagal, login berhasil, dan pola log.
  @Override
  public List<Finding> analyze() {
    if (failedAttempts >= LOGIN_THRESHOLD && successfulLogin)
      return List.of(
          finding(
              "Autentikasi",
              Severity.HIGH,
              "Setelah beberapa kali gagal, seseorang berhasil masuk dari alamat IP yang sama."
                  + " Periksa apakah pemilik akun mengenali aktivitas ini."));
    if (failedAttempts >= LOGIN_THRESHOLD)
      return List.of(
          finding(
              "Autentikasi",
              Severity.MEDIUM,
              "Ada beberapa percobaan masuk yang gagal. Log ini belum menunjukkan bahwa seseorang berhasil masuk."));
    if (simulationIp != null) {
      return List.of(finding("Autentikasi", Severity.LOW,
          "Jumlah percobaan yang gagal masih di bawah batas peringatan (" + LOGIN_THRESHOLD
              + " kali). Periksa juga waktu dan asal koneksi."));
    }
    String raw = getRaw().toLowerCase(java.util.Locale.ROOT);
    String observation = switch (getId()) {
      case "gate" -> "Kartu masuk dan sesi terminal dicatat terpisah. Cocokkan nomor sesi pada antrean cetak.";
      case "spool" -> "Pratinjau, ekspor, dan cetak adalah tiga tindakan berbeda. Periksa izin untuk masing-masing.";
      case "scan" -> "Dua peristiwa memakai nomor Q22. Jam berasal dari pemindai, periksa kalibrasinya.";
      case "queue" -> "Pesan Q22 diterima setelah jaringan pulih. Cari waktu pembuatan di perangkat asal.";
      default -> null;
    };
    if (observation != null) return List.of(finding("Kronologi", Severity.MEDIUM, observation));
    if (raw.contains("powershell") && raw.contains("encodedcommand"))
      return List.of(
          finding(
              "Eksekusi proses",
              Severity.HIGH,
              "Berkas invoice.pdf.exe menjalankan PowerShell. PowerShell lalu menulis berkas sementara."
                  + " Bandingkan ID proses induk (parent process) pada log ini dengan ID yang tercatat"
                  + " di Terminal Jaringan."));
    if (raw.contains("read /arsip"))
      return List.of(
          finding(
              "Akses arsip",
              Severity.MEDIUM,
              "Sesi S-402 dari 203.0.113.45 digunakan untuk membaca arsip keuangan."
                  + " Cocokkan ID sesi dengan log autentikasi, lalu periksa jadwal dan izin akses pemilik akun."));
    if (raw.contains("encrypted") && raw.contains("unavailable"))
      return List.of(
          finding(
              "Batas visibilitas",
              Severity.MEDIUM,
              "Log proxy mencatat koneksi TLS. Isi transfer terenkripsi sehingga tidak terlihat."
                  + " Jenis sertifikat dan ukuran transfer belum membuktikan data apa yang dikirim."));
    return List.of(
        finding(
            "Konteks log",
            Severity.LOW,
            "Tidak ada pola login gagal berulang pada log ini. Periksa isi peristiwa, identitas,"
                + " dan waktu bersama bukti lain sebelum menilai aktivitasnya."));
  }
}
