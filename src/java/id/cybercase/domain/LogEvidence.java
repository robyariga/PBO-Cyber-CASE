package id.cybercase.domain;

import java.util.List;

public final class LogEvidence extends Evidence {
  public static final int LOGIN_THRESHOLD = 5;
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

  /** Data latihan dibuat terpisah dari daftar bukti kasus. */
  public static LogEvidence simulateLogin(String ip, int failures, boolean success) {
    String[] parts = ip == null ? new String[0] : ip.strip().split("\\.", -1);
    if (parts.length != 4) throw new IllegalArgumentException("Masukkan alamat IPv4 yang valid.");
    for (String part : parts) {
      if (!part.matches("0|[1-9][0-9]{0,2}") || Integer.parseInt(part) > 255) {
        throw new IllegalArgumentException("Masukkan alamat IPv4 yang valid.");
      }
    }
    String address = ip.strip();
    String raw = java.time.Instant.now().truncatedTo(java.time.temporal.ChronoUnit.SECONDS)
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
        + (successfulLogin ? "Ada login berhasil sesudahnya." : "Tidak ada login berhasil sesudahnya.");
  }

  @Override
  public List<Finding> analyze() {
    if (failedAttempts >= LOGIN_THRESHOLD && successfulLogin)
      return List.of(
          finding(
              "Autentikasi",
              Severity.HIGH,
              "Banyak login gagal disusul login berhasil dari sumber yang sama: indikasi kompromi"
                  + " akun."));
    if (failedAttempts >= LOGIN_THRESHOLD)
      return List.of(
          finding(
              "Autentikasi",
              Severity.MEDIUM,
              "Percobaan berulang terdeteksi, tetapi belum ada bukti login berhasil."));
    if (simulationIp != null) {
      return List.of(finding("Autentikasi", Severity.LOW,
          "Jumlah kegagalan di bawah ambang " + LOGIN_THRESHOLD
              + ". Periksa konteks lain sebelum menyimpulkan aktivitas ini aman."));
    }
    String raw = getRaw().toLowerCase(java.util.Locale.ROOT);
    if (raw.contains("powershell") && raw.contains("encodedcommand"))
      return List.of(
          finding(
              "Eksekusi proses",
              Severity.HIGH,
              "File invoice.pdf.exe menjalankan PowerShell dengan perintah encoded dan menulis file"
                  + " sementara. Korelasikan parent process dengan signature file dan koneksi"
                  + " jaringan."));
    if (raw.contains("read /arsip"))
      return List.of(
          finding(
              "Akses arsip",
              Severity.MEDIUM,
              "Sesi S-402 membaca arsip keuangan dari 203.0.113.45. Cocokkan identitas sesi dengan"
                  + " login dan izin akses; tidak adanya login gagal pada audit ini tidak berarti"
                  + " akses sah."));
    if (raw.contains("encrypted") && raw.contains("unavailable"))
      return List.of(
          finding(
              "Batas visibilitas",
              Severity.MEDIUM,
              "Proxy hanya merekam metadata koneksi TLS; payload terenkripsi tidak tersedia."
                  + " Sertifikat self-signed dan volume transfer belum membuktikan isi data."));
    return List.of(
        finding(
            "Konteks log",
            Severity.LOW,
            "Tidak ada pola login gagal berulang pada log ini. Periksa isi peristiwa, identitas,"
                + " dan waktu bersama bukti lain sebelum menilai aktivitasnya."));
  }
}
