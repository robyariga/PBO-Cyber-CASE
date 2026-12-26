package id.cybercase.domain;

import java.util.List;
import java.util.Map;

/** An evidence object belongs to exactly one CaseFile. Subclasses implement analysis. */
public abstract class Evidence {
  private final String id, title, source, raw, station;

  protected Evidence(String id, String title, String source, String raw, String station) {
    if (id == null || id.isBlank() || title == null || title.isBlank()
        || source == null || source.isBlank() || raw == null || raw.isBlank()
        || station == null || station.isBlank()) {
      throw new IllegalArgumentException("ID, judul, sumber, isi, dan lokasi bukti wajib diisi.");
    }
    this.id = id.strip();
    this.title = title;
    this.source = source;
    this.raw = raw;
    this.station = station;
  }

  public String getId() {
    return id;
  }

  public String getTitle() {
    return title;
  }

  public String getSource() {
    return source;
  }

  public String getRaw() {
    return raw;
  }

  public String getStation() {
    return station;
  }

  public abstract String getSummary();

  /** Kolom inspeksi yang dapat ditandai oleh investigator. */
  public Map<String, String> getMetadata() {
    return Map.of();
  }

  public abstract List<Finding> analyze();

  protected Finding finding(String category, Severity severity, String text) {
    return new Finding(id + "-finding", id, category, severity, text);
  }
}
