package id.cybercase.service;

import id.cybercase.domain.*;
import id.cybercase.infra.CaseRepository;
import id.cybercase.infra.CaseRepository.Run;
import java.util.*;

/** Coordinates gameplay; HTTP and persistence do not decide the rubric. */
public final class GameSession {
  private final CaseRepository db;
  private final CaseService cases;
  private final CaseEvaluator evaluator;
  private final InvestigationLoader loader;
  private final ReportService reports;

  public GameSession(CaseRepository db, CaseService cases) {
    this.db = db;
    this.cases = cases;
    this.evaluator = new CaseEvaluator(cases);
    this.loader = new InvestigationLoader(db, cases);
    this.reports = new ReportService(db, loader);
  }

  public PlayerProgress progress(Investigator u) {
    Map<String, Integer> best = db.findBestScores(u.getId());
    int totalScore = 0;
    for (int score : best.values()) {
      totalScore += score;
    }
    int xp = totalScore * 5;
    return new PlayerProgress(xp, 1 + xp / 500, best);
  }

  public synchronized Map<String, Object> state(Investigator u) {
    PlayerProgress p = progress(u);
    CaseRepository.Position position = db.findPosition(u.getId());
    List<Object> missions = new ArrayList<>();
    for (CaseFile c : cases.list())
      missions.add(
          Map.of(
              "id",
              c.getId(),
              "order",
              c.getOrder(),
              "title",
              c.getTitle(),
              "subtitle",
              c.getSubtitle(),
              "description",
              c.getDescription(),
              "unlocked",
              p.isUnlocked(c.getOrder()),
              "bestScore",
              p.getBestScores().getOrDefault(c.getId(), 0)));
    Map<String, Object> state = new LinkedHashMap<>();
    state.put("user", u);
    state.put("progress", p);
    state.put("campaign", CampaignSummary.from(cases.list(), p, db.campaignFacts(u.getId())));
    state.put("position", position);
    state.put("cases", missions);
    state.put("active", db.findActiveRun(u.getId()).map(run -> runView(run, u)).orElse(null));
    // Keep the HTTP field names used by the browser.
    List<Map<String, Object>> history = new ArrayList<>();
    for (CaseRepository.RunSummary run : db.listRecentClosedRuns(u.getId())) {
      Map<String, Object> summary = new LinkedHashMap<>();
      summary.put("id", run.getId());
      summary.put("case_id", run.getCaseId());
      summary.put("score", run.getScore());
      summary.put("completed_at", run.getCompletedAt());
      history.add(summary);
    }
    state.put("history", history);
    return state;
  }

  private Map<String, Object> runView(Run run, Investigator u) {
    CaseFile c = cases.get(run.getCaseId());
    long id = run.getId();
    List<Finding> findings = loader.load(run, u).getFindings();
    Set<String> seen = new HashSet<>();
    findings.forEach(f -> seen.add(f.getEvidenceId()));
    List<Object> evidence = new ArrayList<>();
    for (Evidence e : c.getEvidences())
      evidence.add(
          Map.of(
              "id",
              e.getId(),
              "title",
              e.getTitle(),
              "station",
              e.getStation(),
              "analyzed",
              seen.contains(e.getId())));
    Map<String, Object> view = new LinkedHashMap<>();
    view.put("id", id);
    view.put("caseId", c.getId());
    view.put("title", c.getTitle());
    view.put("briefing", c.getBriefing());
    view.put("npc", c.getNpc());
    view.put("evidences", evidence);
    view.put("analyzedCount", seen.size());
    view.put("findings", findings);
    view.put("notes", run.getNotes());
    view.put("interviewed", db.hasInterview(id, c.getNpc()));
    return view;
  }

  private Run active(Investigator u) {
    return db.findActiveRun(u.getId())
        .orElseThrow(() -> new ApiException(409, "Terima kasus dari papan misi terlebih dahulu."));
  }

  public synchronized Map<String, Object> start(Investigator u, String caseId) {
    CaseFile c = cases.get(caseId);
    if (!progress(u).isUnlocked(c.getOrder()))
      throw new ApiException(403, "Selesaikan kasus sebelumnya dengan skor minimal 70.");
    return db.transaction(
        () -> {
          Optional<Run> previous = db.findActiveRun(u.getId());
          if (previous.isPresent()) {
            if (previous.get().getCaseId().equals(caseId)) return state(u);
            throw new ApiException(
                409, "Selesaikan investigasi aktif sebelum menerima kasus lain.");
          }
          db.createRun(u.getId(), caseId);
          return state(u);
        });
  }

  public synchronized Map<String, Object> inspect(Investigator u, String evidenceId) {
    Run run = active(u);
    return EvidenceService.inspect(cases.get(run.getCaseId()).evidence(evidenceId));
  }

  public Map<String, Object> analyze(Investigator u, String evidenceId) {
    return analyze(u, evidenceId, Set.of());
  }

  public synchronized Map<String, Object> analyze(Investigator u, String evidenceId, Set<String> indicators) {
    Run run = active(u);
    Investigation inv = loader.load(run, u);
    Evidence e = inv.getCaseFile().evidence(evidenceId);
    inv.analyzeEvidence(e, indicators);
    for (Finding finding : inv.getFindings()) {
      if (finding.getEvidenceId().equals(evidenceId)) db.saveFinding(inv.getId(), finding);
    }
    return state(u);
  }

  public synchronized Map<String, Object> interview(Investigator u, String npc) {
    Run run = active(u);
    CaseFile c = cases.get(run.getCaseId());
    if (!c.getNpc().equals(npc))
      return Map.of(
          "dialog",
          "Untuk kasus ini, temui "
              + switch (c.getNpc()) {
                  case "raka" -> "Raka di dekat rak server di sebelah kiri kantor.";
                  case "naya" -> "Naya di sebelah kanan Terminal Jaringan.";
                  default -> "Sari di tengah kantor, dekat Meja Berkas.";
              },
          "state",
          state(u));
    db.saveInterview(run.getId(), npc);
    return Map.of("dialog", c.getNpcDialog(), "state", state(u));
  }

  public synchronized Map<String, Object> notes(Investigator u, String notes) {
    if (notes.length() > 4000) throw new ApiException(400, "Catatan maksimal 4000 karakter.");
    Run run = active(u);
    db.saveNotes(run.getId(), notes);
    return state(u);
  }

  public synchronized void position(Investigator u, double x, double y) {
    if (!Double.isFinite(x) || !Double.isFinite(y) || x < 40 || x > 1120 || y < 130 || y > 650)
      throw new ApiException(400, "Posisi di luar kantor.");
    db.savePosition(u.getId(), x, y);
  }

  public synchronized Map<String, Object> submit(
      Investigator u, Verdict verdict, String reason, Set<String> citations) {
    if (reason.trim().length() < 30 || reason.length() > 2000)
      throw new ApiException(400, "Alasan harus 30–2000 karakter dan merujuk bukti.");
    return db.transaction(
        () -> {
          Run run = active(u);
          Investigation inv = loader.load(run, u);
          Set<String> collected = new HashSet<>();
          inv.getFindings().forEach(f -> collected.add(f.getEvidenceId()));
          if (collected.size() < 2)
            throw new ApiException(400, "Analisis minimal dua bukti sebelum mengirim keputusan.");
          if (citations.isEmpty() || !collected.containsAll(citations))
            throw new ApiException(400, "Pilih setidaknya satu bukti yang sudah dianalisis.");
          boolean interviewed = db.hasInterview(inv.getId(), inv.getCaseFile().getNpc());
          inv.setVerdict(verdict, reason);
          EvaluationResult result = evaluator.evaluate(inv, verdict, reason, citations, interviewed);
          PlayerProgress before = progress(u);
          String caseId = inv.getCaseFile().getId();
          int best = before.getBestScores().getOrDefault(caseId, 0);
          int earned = Math.max(0, result.getScore() - best) * 5;
          result = result.withXpEarned(earned);
          db.closeRun(inv.getId(), verdict, reason, result, citations);
          db.saveBestScore(u.getId(), caseId, result.getScore());
          reports.saveSnapshot(u, inv.getId(), result);
          var updated = state(u);
          var campaign = (CampaignSummary) updated.get("campaign");
          boolean firstFinish = campaign.complete() && best < 70 && result.isPassed();
          return Map.of("result", result, "runId", inv.getId(), "state", updated,
              "firstFinish", firstFinish);
        });
  }

  public synchronized String report(Investigator u, long id) {
    return reports.generate(u, id);
  }

  public synchronized CampaignSummary certificate(Investigator u) {
    var summary = CampaignSummary.from(cases.list(), progress(u), db.campaignFacts(u.getId()));
    if (!summary.complete() || summary.certificate() == null)
      throw new ApiException(403, "Lulus semua kasus untuk membuka sertifikat.");
    return summary;
  }
}
