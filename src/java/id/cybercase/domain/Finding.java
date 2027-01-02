package id.cybercase.domain;

/** PIC Diertri (F5). Model temuan investigasi: kategori, tingkat keparahan, dan penjelasan. */
public final class Finding {
  private final String id;
  private final String evidenceId;
  private final String category;
  private final Severity severity;
  private final String explanation;

  @com.fasterxml.jackson.annotation.JsonCreator
  public Finding(
      @com.fasterxml.jackson.annotation.JsonProperty("id") String id,
      @com.fasterxml.jackson.annotation.JsonProperty("evidenceId") String evidenceId,
      @com.fasterxml.jackson.annotation.JsonProperty("category") String category,
      @com.fasterxml.jackson.annotation.JsonProperty("severity") Severity severity,
      @com.fasterxml.jackson.annotation.JsonProperty("explanation") String explanation) {
    this.id = id;
    this.evidenceId = evidenceId;
    this.category = category;
    this.severity = severity;
    this.explanation = formatLegacyText(explanation);
  }

  /**
   * Format temuan lama saat dibaca tanpa menulis ulang arsip investigasi.
   * PIC Edwardo (F6). Menormalkan format temuan lama pada laporan tersimpan.
   */
  public static String formatLegacyText(String text) {
    if (text == null || !text.contains(";")) return text;
    String updated = text
        .replace("izin akses; tidak adanya", "izin akses. Tidak adanya")
        .replace("metadata koneksi TLS; payload", "metadata koneksi TLS. Payload")
        .replace("aturan latihan; verifikasi", "aturan latihan. Verifikasi");
    String[] lines = updated.split("\n", -1);
    for (int i = 0; i < lines.length; i++) {
      if (lines[i].startsWith("Ditandai: ") && lines[i].contains("; ")) {
        lines[i] = "Ditandai:\n• " + lines[i].substring("Ditandai: ".length()).replace("; ", "\n• ");
      }
    }
    return String.join("\n", lines);
  }

  public String getId() {
    return id;
  }

  public String getEvidenceId() {
    return evidenceId;
  }

  public String getCategory() {
    return category;
  }

  public Severity getSeverity() {
    return severity;
  }

  public String getExplanation() {
    return explanation;
  }

  @com.fasterxml.jackson.annotation.JsonIgnore
  public String getSummary() {
    return severity + " · " + explanation;
  }
}
