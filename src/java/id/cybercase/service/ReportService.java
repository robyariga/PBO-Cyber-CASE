package id.cybercase.service;

import id.cybercase.domain.InvestigationReport;
import id.cybercase.domain.Investigator;
import id.cybercase.infra.CaseRepository;

/** Generates a report from a completed run owned by the investigator. */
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

  void saveSnapshot(Investigator investigator, long runId) {
    repository.saveReport(runId, generate(investigator, runId));
  }
}
