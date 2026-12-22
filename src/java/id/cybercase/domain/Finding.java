package id.cybercase.domain;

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
    this.explanation = explanation;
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
