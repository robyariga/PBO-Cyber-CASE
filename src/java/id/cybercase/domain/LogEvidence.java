package id.cybercase.domain;

import java.util.List;

public final class LogEvidence extends Evidence {
  private final int failedAttempts;
  private final boolean successfulLogin;

  public LogEvidence(
      String id,
      String title,
      String source,
      String raw,
      String station,
      int failures,
      boolean success) {
    super(id, title, source, raw, station);
    failedAttempts = failures;
    successfulLogin = success;
  }

  @Override
  public List<Finding> analyze() {
    if (failedAttempts >= 5 && successfulLogin)
      return List.of(
          finding(
              "Autentikasi",
              Severity.HIGH,
              "Banyak login gagal disusul login berhasil dari sumber yang sama: indikasi kompromi"
                  + " akun."));
    if (failedAttempts >= 5)
      return List.of(
          finding(
              "Autentikasi",
              Severity.MEDIUM,
              "Percobaan berulang terdeteksi, tetapi belum ada bukti login berhasil."));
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
