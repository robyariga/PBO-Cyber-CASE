package id.cybercase.domain;

import java.util.List;

public final class FileEvidence extends Evidence {
  private final boolean hashMatches;
  private final String signature;

  public FileEvidence(
      String id,
      String title,
      String source,
      String raw,
      String station,
      boolean matches,
      String signature) {
    super(id, title, source, raw, station);
    hashMatches = matches;
    this.signature = signature;
  }

  @Override
  public String getSummary() {
    return getTitle() + " / signature " + signature;
  }

  @Override
  public List<Finding> analyze() {
    return List.of(
        finding(
            "Integritas file",
            !hashMatches ? Severity.HIGH : Severity.LOW,
            !hashMatches
                ? "Hash file berbeda dari baseline. Signature "
                    + signature
                    + " perlu ditinjau bersama metadata dan log eksekusi."
                : "Hash cocok dengan baseline terverifikasi. Signature: " + signature + "."));
  }
}
