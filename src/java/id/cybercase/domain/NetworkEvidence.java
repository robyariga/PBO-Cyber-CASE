package id.cybercase.domain;

import java.util.List;

public final class NetworkEvidence extends Evidence {
  private final long bytesSent;
  private final boolean approvedDestination;

  public NetworkEvidence(
      String id,
      String title,
      String source,
      String raw,
      String station,
      long bytes,
      boolean approved) {
    super(id, title, source, raw, station);
    bytesSent = bytes;
    approvedDestination = approved;
  }

  @Override
  public String getSummary() {
    return getTitle() + " / " + bytesSent + " byte";
  }

  @Override
  public List<Finding> analyze() {
    if (!approvedDestination && bytesSent > 100_000_000)
      return List.of(
          finding(
              "Lalu lintas jaringan",
              Severity.HIGH,
              "Transfer besar ke tujuan yang tidak terdaftar. Ukuran saja belum membuktikan"
                  + " kebocoran; periksa izin dan isi transfer."));
    if (!approvedDestination)
      return List.of(
          finding(
              "Lalu lintas jaringan",
              Severity.MEDIUM,
              "Tujuan belum terdaftar. Periksa izin dan isi transfer sebelum menarik kesimpulan."));
    return List.of(
        finding(
            "Lalu lintas jaringan",
            Severity.LOW,
            "Tujuan jaringan terdaftar; korelasikan volume dengan konteks pekerjaan."));
  }
}
