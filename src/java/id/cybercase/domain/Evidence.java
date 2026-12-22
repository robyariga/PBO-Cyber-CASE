package id.cybercase.domain;

import java.util.List;

/** An evidence object belongs to exactly one CaseFile. Subclasses implement analysis. */
public abstract class Evidence {
  private final String id, title, source, raw, station;

  protected Evidence(String id, String title, String source, String raw, String station) {
    this.id = id;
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

  public abstract List<Finding> analyze();

  protected Finding finding(String category, Severity severity, String text) {
    return new Finding(id + "-finding", id, category, severity, text);
  }
}
