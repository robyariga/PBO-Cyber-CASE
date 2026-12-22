package id.cybercase.domain;

import java.util.*;

/** Owns findings; removing a run removes its findings in the database as well. */
public final class Investigation {
  private final long id;
  private final CaseFile caseFile;
  private final Investigator investigator;
  private final List<Finding> findings = new ArrayList<>();
  private Verdict verdict;
  private String verdictReason = "";

  public Investigation(long id, CaseFile caseFile, Investigator investigator) {
    this.id = id;
    this.caseFile = caseFile;
    this.investigator = investigator;
  }

  public long getId() {
    return id;
  }

  public CaseFile getCaseFile() {
    return caseFile;
  }

  public Investigator getInvestigator() {
    return investigator;
  }

  public List<Finding> getFindings() {
    return List.copyOf(findings);
  }

  public void addFinding(Finding finding) {
    for (Finding existing : findings) {
      if (existing.getId().equals(finding.getId())) {
        return;
      }
    }
    findings.add(finding);
  }

  public void analyzeEvidence(Evidence evidence) {
    for (Finding finding : evidence.analyze()) {
      addFinding(finding);
    }
  }

  public void setVerdict(Verdict verdict, String reason) {
    if (verdict == null || reason.isBlank())
      throw new IllegalArgumentException("Kesimpulan wajib memiliki alasan.");
    this.verdict = verdict;
    this.verdictReason = reason;
  }

  public Verdict getVerdict() {
    return verdict;
  }

  public String getVerdictReason() {
    return verdictReason;
  }
}
