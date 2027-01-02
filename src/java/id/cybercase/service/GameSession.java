package id.cybercase.service;

import id.cybercase.domain.*;
import id.cybercase.infra.CaseRepository;
import id.cybercase.infra.CaseRepository.Run;
import java.util.*;

/**
 * Mengatur satu alur permainan. Penilaian dan penyimpanan ditangani kelas terpisah.
 * PIC Fijar (F2), Diertri (F5), dan Edwardo (F6) pada bagian masing-masing.
 */
public final class GameSession {
  private final CaseRepository db;
  private final DeskService desks;
  private final CaseService cases;
  private final OfficeFloor floor;
  private final CaseEvaluator evaluator;
  private final InvestigationLoader loader;
  private final ReportService reports;

  public GameSession(CaseRepository db, CaseService cases, OfficeFloor floor) {
    this.floor = floor;
    this.db = db;
    this.cases = cases;
    this.desks = new DeskService(db,cases);
    this.evaluator = new CaseEvaluator(cases);
    this.loader = new InvestigationLoader(db, cases);
    this.reports = new ReportService(db, loader);
  }

  /**
   * PIC Fijar (F2). Menentukan ID kasus prasyarat berdasarkan posisi kasus pada katalog.
   * Urutan katalog menentukan prasyarat kasus, termasuk kasus dengan ID nonnumerik.
   */
  private String previous(CaseFile current) {
    var catalog = cases.list();
    int index = catalog.indexOf(current);
    return index <= 0 ? null : catalog.get(index - 1).getId();
  }

  /**
   * PIC Fijar (F2). Menghitung progres pemain: total XP, level, dan peta skor terbaik.
   *
   * <p>Setiap 1 poin skor terbaik bernilai 5 XP, dan level naik setiap kelipatan 500 XP
   * (dimulai dari level 1).
   */
  public PlayerProgress progress(Investigator u) {
    Map<String, Integer> best = db.findBestScores(u.getId());
    int totalScore = 0;
    for (int score : best.values()) {
      totalScore += score;
    }
    int xp = totalScore * 5;
    return new PlayerProgress(xp, 1 + xp / 500, best);
  }

  /**
   * PIC Fijar (F2). Menyusun snapshot lengkap state permainan untuk dikirim ke antarmuka web:
   * progres XP/level, ringkasan kampanye, katalog misi (buka/kunci), posisi kantor,
   * percobaan aktif, penghargaan, dan riwayat percobaan terakhir.
   */
  public synchronized Map<String, Object> state(Investigator u) {
    PlayerProgress p = progress(u);
    CaseRepository.Position position = db.findPosition(u.getId());
    // Skema lama membuat pemain di tengah meja log. Pulihkan ke titik spawn tanpa menimpa riwayat.
    if (!floor.canStand(position.getX(), position.getY())) {
      position = new CaseRepository.Position(floor.spawn().x(), floor.spawn().y());
    }

    // Bangun daftar misi kampanye beserta status buka/kunci dan skor terbaik masing-masing.
    List<Object> missions = new ArrayList<>();
    for (CaseFile c : cases.list()) {
      missions.add(
          Map.of(
              "id", c.getId(),
              "order", c.getOrder(),
              "title", c.getTitle(),
              "subtitle", c.getSubtitle(),
              "description", c.getDescription(),
              "unlocked", p.isUnlocked(previous(c)),
              "bestScore", p.getBestScores().getOrDefault(c.getId(), 0)));
    }

    Map<String, Object> state = new LinkedHashMap<>();
    state.put("user", u);
    state.put("progress", p);
    state.put("campaign", CampaignSummary.from(cases.list(), p, db.campaignFacts(u.getId())));
    state.put("passScore", EvaluationResult.PASS);
    state.put("awards", db.awards(u.getId()));
    state.put("maxXp", cases.list().size() * 500);
    state.put("position", position);
    state.put("cases", missions);
    state.put("active", db.findActiveRun(u.getId()).map(run -> runView(run, u)).orElse(null));
    // Riwayat memakai nama kolom lama agar jurnal tetap kompatibel.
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

  /**
   * PIC Fijar (F2). Menyusun tampilan detail percobaan aktif untuk dimasukkan ke {@link #state}.
   * Mencakup daftar bukti beserta status analisisnya, temuan, catatan, papan investigasi,
   * pilihan pertanyaan dialog yang terbuka bagi ketiga NPC, serta ringkasan kesaksian utama.
   */
  private Map<String, Object> runView(Run run, Investigator u) {
    CaseFile c = cases.get(run.getCaseId());
    long id = run.getId();

    // Kumpulkan ID bukti yang sudah dianalisis pada percobaan ini.
    List<Finding> findings = loader.load(run, u).getFindings();
    Set<String> seen = new HashSet<>();
    findings.forEach(f -> seen.add(f.getEvidenceId()));

    List<Object> evidence = new ArrayList<>();
    for (Evidence e : c.getEvidences()) {
      evidence.add(
          Map.of(
              "id", e.getId(),
              "title", e.getTitle(),
              "station", e.getStation(),
              "analyzed", seen.contains(e.getId())));
    }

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

    // Muat buku kerja (desk), daftar simpul papan, serta pertanyaan dialog yang masih terbuka per NPC.
    CaseDesk desk = db.desk(id, u.getId());
    view.put("desk", desk);
    view.put("pins", desks.pins(run, desk));
    var choices = new LinkedHashMap<String, Object>();
    for (String npc : List.of("sari", "raka", "naya")) {
      choices.put(npc, desks.options(run, desk, npc));
    }
    view.put("questions", choices);
    view.put("actions", cases.answerKey(c.getId()).path("actions"));

    // Gabungkan jawaban NPC utama dari riwayat dialog; pakai npcDialog bawaan jika berasal dari /interview lama.
    String testimony = desk.turns.stream()
        .filter(t -> t.npc().equals(c.getNpc()))
        .map(t -> t.reply())
        .collect(java.util.stream.Collectors.joining("\n"));
    if (testimony.isEmpty() && db.hasInterview(id, c.getNpc())) testimony = c.getNpcDialog();
    view.put("testimony", testimony);
    return view;
  }

  /** PIC Fijar (F2). Mengambil percobaan aktif milik investigator, atau menolak (409) jika belum memilih kasus. */
  private Run active(Investigator u) {
    return db.findActiveRun(u.getId())
        .orElseThrow(() -> new ApiException(409, "Terima kasus dari papan misi terlebih dahulu."));
  }

  /**
   * PIC Fijar (F2). Pengelolaan percobaan aktif; menolak tab lama yang sudah tidak berlaku.
   * Tab lama boleh tetap terbuka setelah pemain mengakhiri atau mengulang kasus—jangan
   * menerapkan catatan maupun hasil analisisnya pada percobaan yang baru.
   */
  private Run active(Investigator u, Long expectedRunId) {
    Run run = active(u);
    if (expectedRunId != null && run.getId() != expectedRunId)
      throw new ApiException(409, "Kasus aktif berubah. Muat ulang sebelum melanjutkan.");
    return run;
  }

  /**
   * PIC Fijar (F2). Memulai kasus baru setelah memeriksa prasyarat katalog.
   *
   * <p>Jika kasus yang sama sudah aktif, langsung kembalikan state (idempoten).
   * Jika ada kasus lain yang masih aktif, tolak dengan status 409.
   */
  public synchronized Map<String, Object> start(Investigator u, String caseId) {
    CaseFile c = cases.get(caseId);
    if (!progress(u).isUnlocked(previous(c)))
      throw new ApiException(403, "Selesaikan kasus sebelumnya dengan skor minimal " + EvaluationResult.PASS + ".");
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

  // PIC Diertri (F5). Inspeksi metadata bukti pada percobaan aktif.
  public synchronized Map<String, Object> inspect(Investigator u, String evidenceId) {
    Run run = active(u);
    return EvidenceService.inspect(cases.get(run.getCaseId()).evidence(evidenceId));
  }

  // PIC Diertri (F5). Analisis bukti dan pencatatan temuan.
  public Map<String, Object> analyze(Investigator u, String evidenceId) {
    return analyze(u, evidenceId, Set.of());
  }

  public Map<String, Object> analyze(Investigator u, String evidenceId, Set<String> indicators) {
    return analyze(u, evidenceId, indicators, null);
  }

  // PIC Diertri (F5). Analisis bukti dengan indikator; temuan disimpan secara transaksional.
  public synchronized Map<String, Object> analyze(
      Investigator u, String evidenceId, Set<String> indicators, Long expectedRunId) {
    // Satu bukti bisa menghasilkan beberapa temuan. Simpan semuanya atau batalkan
    // seluruh analisis agar jurnal tidak terisi separuh jika koneksi terputus.
    return db.transaction(() -> {
      Run run = active(u, expectedRunId);
      Investigation inv = loader.load(run, u);
      Evidence evidence = inv.getCaseFile().evidence(evidenceId);
      inv.analyzeEvidence(evidence, indicators);
      for (Finding finding : inv.getFindings()) {
        if (finding.getEvidenceId().equals(evidenceId)) db.saveFinding(inv.getId(), finding);
      }
      return state(u);
    });
  }

  /**
   * PIC Fijar (F2). Wawancara langsung petugas pada kasus aktif (alur klasik /interview).
   *
   * <p>Jika pemain mendatangi petugas yang bukan narasumber utama kasus, kembalikan petunjuk
   * lokasi petugas yang benar tanpa menyimpan wawancara.
   */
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

  public synchronized Map<String,Object> edit(Investigator u, long runId, int revision,
      String npc, String question, Map<String,CaseDesk.Point> points, List<CaseDesk.Link> links) {
    return db.transaction(() -> {
      Run run=active(u);
      if(run.getId()!=runId) throw new ApiException(403,"Percobaan ini tidak aktif untuk akunmu.");
      CaseDesk desk=db.desk(runId,u.getId());
      if(desk.revision!=revision) throw new ApiException(409,"Ada perubahan di tab lain. Muat ulang untuk melanjutkan.");
      // PIC Fijar (F2). Alur dialog (/talk): memvalidasi pertanyaan, mencatat jawaban NPC, dan menyimpan wawancara.
      if (npc != null) desks.ask(run, desk, npc, question);
      // PIC Diertri (F5). Pengelolaan papan: posisi simpul dan hubungan antar-bukti.
      else desks.arrange(run,desk,points,links);
      desks.save(u,run,desk,false);
      return state(u);
    });
  }

  // PIC Diertri (F5). Catatan investigator pada percobaan aktif.
  public Map<String, Object> notes(Investigator u, String notes) {
    return notes(u, notes, null);
  }

  // PIC Diertri (F5). Validasi dan penyimpanan catatan investigator.
  public synchronized Map<String, Object> notes(Investigator u, String notes, Long expectedRunId) {
    if (notes.length() > 4000) throw new ApiException(400, "Catatan maksimal 4000 karakter.");
    Run run = active(u, expectedRunId);
    db.saveNotes(run.getId(), notes);
    return state(u);
  }

  /**
   * PIC Fijar (F2). Memvalidasi posisi berdiri investigator terhadap peta kantor
   * ({@link OfficeFloor#canStand}) sebelum menyimpannya ke database.
   */
  public synchronized void position(Investigator u, double x, double y) {
    if (!floor.canStand(x, y))
      throw new ApiException(400, "Posisi harus berada di lantai kosong.");
    db.savePosition(u.getId(), x, y);
  }

  // PIC Diertri (F5). Validasi pengiriman dan penilaian investigasi.
  // PIC Fijar (F2). Perhitungan XP dari kenaikan skor terbaik.
  // PIC Edwardo (F6). Penyimpanan hasil akhir dan lampiran laporan TXT.
  public synchronized Map<String, Object> submit(
      Investigator u, Verdict verdict, String reason, Set<String> citations, String action, long runId, int revision) {
    if (reason.trim().length() < 30 || reason.length() > 2000)
      throw new ApiException(400, "Alasan harus 30–2000 karakter dan merujuk bukti.");
    return db.transaction(
        () -> {
          Run run = active(u);
          if (runId!=run.getId()) throw new ApiException(409,"Periksa kembali percobaan aktif.");
          CaseDesk desk=db.desk(runId,u.getId());
          if(desk.revision!=revision) throw new ApiException(409,"Papan berubah. Muat ulang sebelum mengirim.");
          Investigation inv = loader.load(run, u);
          Set<String> collected = new HashSet<>();
          inv.getFindings().forEach(f -> collected.add(f.getEvidenceId()));
          if (collected.size() < 2)
            throw new ApiException(400, "Analisis minimal dua bukti sebelum mengirim keputusan.");
          if (citations.isEmpty() || !collected.containsAll(citations))
            throw new ApiException(400, "Pilih setidaknya satu bukti yang sudah dianalisis.");
          boolean interviewed = db.hasInterview(inv.getId(), inv.getCaseFile().getNpc());
          inv.setVerdict(verdict, reason);
          // PIC Diertri (F5). Penilaian investigasi berdasarkan validasi dan jawaban.
          EvaluationResult result = evaluator.evaluate(inv, verdict, reason, citations, interviewed);
          // PIC Fijar (F2). Hitung tambahan XP hanya dari selisih kenaikan skor terbaik (x5)
          // agar mengulang kasus yang sudah pernah diselesaikan tidak bisa dipakai farming XP.
          PlayerProgress before = progress(u);
          String caseId = inv.getCaseFile().getId();
          int best = before.getBestScores().getOrDefault(caseId, 0);
          int earned = Math.max(0, result.getScore() - best) * 5;
          result = result.withXpEarned(earned);
          // PIC Diertri (F5). Tindak lanjut dan transkrip hasil investigasi.
          String appendix=desks.finish(run,desk,result,action,citations,interviewed);
          desks.save(u,run,desk,citations.size()==inv.getCaseFile().getEvidences().size());
          // PIC Edwardo (F6). Menyimpan hasil akhir, skor terbaik, dan laporan beserta lampiran TXT.
          db.closeRun(inv.getId(), verdict, reason, result, citations);
          db.saveBestScore(u.getId(), caseId, result.getScore());
          reports.saveSnapshot(u, inv.getId(), result, appendix);
          var updated = state(u);
          var campaign = (CampaignSummary) updated.get("campaign");
          boolean firstFinish = campaign.complete() && best < EvaluationResult.PASS && result.isPassed();
          return Map.of("ending", desk.ending, "result", result, "runId", inv.getId(),
              "state", updated, "firstFinish", firstFinish);
        });
  }

  // PIC Edwardo (F6). Pembuatan laporan investigasi yang sudah selesai.
  public synchronized String report(Investigator u, long id) {
    return reports.generate(u, id);
  }
  /**
   * PIC Fijar (F2). Memeriksa kelayakan sertifikat kampanye.
   * Sertifikat hanya diberikan bila seluruh kasus kampanye telah lulus dan kode sertifikat terbentuk.
   */
  public synchronized CampaignSummary certificate(Investigator u) {
    var summary = CampaignSummary.from(cases.list(), progress(u), db.campaignFacts(u.getId()));
    if (!summary.complete() || summary.certificate() == null)
      throw new ApiException(403, "Lulus semua kasus untuk membuka sertifikat.");
    return summary;
  }
}
