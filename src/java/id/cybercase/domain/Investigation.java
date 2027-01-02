package id.cybercase.domain;

import java.util.*;

/** PIC Diertri (F5). Owns findings; removing a run removes its findings in the database as well. */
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

  // PIC Diertri (F5). Menambahkan temuan unik ke investigasi.
  public void addFinding(Finding finding) {
    for (Finding existing : findings) {
      if (existing.getId().equals(finding.getId())) {
        return;
      }
    }
    findings.add(finding);
  }

  // PIC Diertri (F5). Menyatukan temuan hasil analisis ke investigasi.
  // PIC Abdul (F3). Pemanggilan analyze() untuk bukti log.
  // PIC Achmad (F4). Pemanggilan analyze() untuk bukti jaringan dan berkas.
  public void analyzeEvidence(Evidence evidence) {
    analyzeEvidence(evidence, Set.of());
  }

  // PIC Diertri (F5). Penanda indikator pada temuan hasil analisis.
  public void analyzeEvidence(Evidence evidence, Set<String> indicators) {
    Map<String, String> fields = evidence.getMetadata();
    List<String> marked = new ArrayList<>();
    for (String key : indicators) {
      String value = fields.get(key);
      if (value == null) throw new IllegalArgumentException("Indikator tidak tersedia pada bukti ini.");
      marked.add(key + ": " + value);
    }
    String details = switch (marked.size()) {
      case 0 -> "";
      case 1 -> "\nDitandai: " + marked.get(0);
      default -> "\nDitandai:\n• " + String.join("\n• ", marked);
    };
    for (Finding finding : evidence.analyze()) {
      if (marked.isEmpty()) addFinding(finding);
      else addFinding(new Finding(finding.getId(), finding.getEvidenceId(), finding.getCategory(),
          finding.getSeverity(), finding.getExplanation() + details));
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
