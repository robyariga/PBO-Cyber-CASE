package id.cybercase.service;

import id.cybercase.domain.EvaluationResult;
import id.cybercase.domain.Finding;
import id.cybercase.domain.InvestigationReport;
import id.cybercase.domain.Investigator;
import id.cybercase.infra.CaseRepository;

/** PIC Edwardo (F6). Generates a report from a completed run owned by the investigator. */
public final class ReportService {
  private final CaseRepository repository;
  private final InvestigationLoader loader;

  ReportService(CaseRepository repository, InvestigationLoader loader) {
    this.repository = repository;
    this.loader = loader;
  }

  public String generate(Investigator investigator, long id) {
    CaseRepository.Run run =
        repository
            .findClosedRun(id, investigator.getId())
            .orElseThrow(() -> new ApiException(404, "Laporan tidak ditemukan."));
    return repository
        .findReport(id)
        .map(ReportService::formatStoredFindings)
        .orElseGet(
            () ->
                new InvestigationReport(loader.load(run, investigator))
                        .toPlainText(run.getVerdict().name(), run.getReason(), run.getScore())
                    + "\nRujukan pilihan: "
                    + run.getCitationsJson()
                    + "\nCatatan investigator: "
                    + run.getNotes()
                    + "\nSelesai (UTC): "
                    + run.getCompletedAt()
                    + "\n");
  }

  static String formatStoredFindings(String report) {
    int start = report.indexOf("\n\nTEMUAN\n");
    int end = report.indexOf("\nKeputusan: ", start);
    if (start < 0 || end < 0) return report;
    return report.substring(0, start)
        + Finding.formatLegacyText(report.substring(start, end))
        + report.substring(end);
  }

  void saveSnapshot(Investigator investigator, long runId, EvaluationResult result, String appendix) {
    repository.saveReport(runId, generate(investigator, runId) + evaluationText(result) + appendix);
  }

  // PIC Diertri (F5). Rincian penilaian dan saran perbaikan untuk laporan.
  static String evaluationText(EvaluationResult result) {
    StringBuilder text = new StringBuilder("\nRINCIAN SKOR\n")
        .append(String.join("\n", result.getRubric())).append('\n');
    boolean heading = false;
    for (var item : result.getBreakdown()) {
      if (item.advice().isBlank()) continue;
      if (!heading) text.append("\nHAL YANG PERLU DIPERBAIKI\n");
      heading = true;
      text.append(item.label()).append(" (kurang ").append(item.maximum() - item.points())
          .append(" poin)\n").append(item.advice()).append("\n\n");
    }
    return text.append("\nPEMBAHASAN KASUS\n").append(result.getFeedback()).append('\n').toString();
  }
}
