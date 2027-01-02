package id.cybercase.service;

import id.cybercase.domain.Investigation;
import id.cybercase.domain.Investigator;
import id.cybercase.infra.CaseRepository;
import id.cybercase.infra.CaseRepository.Run;

/** PIC Edwardo (F6). Rebuilds an investigation and its owned findings from a persisted run. */
final class InvestigationLoader {
  private final CaseRepository repository;
  private final CaseService cases;

  InvestigationLoader(CaseRepository repository, CaseService cases) {
    this.repository = repository;
    this.cases = cases;
  }

  Investigation load(Run run, Investigator investigator) {
    Investigation investigation =
        new Investigation(run.getId(), cases.get(run.getCaseId()), investigator);
    repository.listFindings(run.getId()).forEach(investigation::addFinding);
    if (run.getVerdict() != null) {
      investigation.setVerdict(run.getVerdict(), run.getReason());
    }
    return investigation;
  }
}
