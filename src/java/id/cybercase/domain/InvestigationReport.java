package id.cybercase.domain;

import java.time.Instant;

/** PIC Edwardo (F6). Aggregates an existing Investigation; exporting does not alter its lifetime. */
public final class InvestigationReport {
  private final Investigation investigation;

  public InvestigationReport(Investigation investigation) {
    this.investigation = investigation;
  }

  public String toPlainText(String verdict, String reason, int score) {
    StringBuilder b = new StringBuilder("CYBERCASE — LAPORAN INVESTIGASI\n");
    b.append("Run: ")
        .append(investigation.getId())
        .append("\nKasus: ")
        .append(investigation.getCaseFile().getTitle())
        .append("\nInvestigator: ")
        .append(investigation.getInvestigator().getDisplayName())
        .append("\nEkspor (UTC): ")
        .append(Instant.now())
        .append("\n\nTEMUAN\n");
    investigation
        .getFindings()
        .forEach(
            f ->
                b.append("- [")
                    .append(f.getEvidenceId())
                    .append("] ")
                    .append(f.getSummary())
                    .append('\n'));
    return b.append("\nKeputusan: ")
        .append(verdict)
        .append("\nAlasan: ")
        .append(reason)
        .append("\nSkor: ")
        .append(score)
        .append("/100\n\nData latihan fiktif untuk pembelajaran forensik digital.\n")
        .toString();
  }
}
