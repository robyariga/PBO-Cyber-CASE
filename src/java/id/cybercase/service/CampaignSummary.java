package id.cybercase.service;

import id.cybercase.domain.*;
import id.cybercase.infra.CaseRepository.CampaignFact;
import java.util.*;

/**
 * PIC Fijar (F2). Reconstruct milestones from the account's campaign, including pre-existing runs.
 *
 * <p>Merangkum pencapaian kampanye pemain secara menyeluruh: kelulusan semua kasus, predikat nilai,
 * kode & tanggal sertifikat pertama, jumlah wawancara, jumlah bukti teranalisis, serta rincian
 * 6 keterampilan (3 stasiun bukti + 3 kriteria evaluasi).
 */
public record CampaignSummary(
    boolean complete, int passed, int total, String grade, String completedAt,
    String certificate, int interviews, int analyzed, int evidenceCount, List<Skill> skills) {

  /** Ringkasan capaian satu keterampilan beserta saran perbaikan jika belum penuh. */
  public record Skill(String name, int done, int required, String tip) {}

  /** Menyusun kalimat saran dengan menyebutkan nomor urut kasus yang masih kurang. */
  private static String advice(List<CaseFile> cases, Set<String> missing, String tip) {
    if (missing.isEmpty()) return "";
    String numbers = String.join(", ", cases.stream()
        .filter(c -> missing.contains(c.getId()))
        .map(c -> Integer.toString(c.getOrder()))
        .toList());
    return "Kasus " + numbers + ": " + tip;
  }

  /** Membentuk objek Skill berbasis jumlah kasus yang telah memenuhi suatu kriteria evaluasi. */
  private static Skill evaluation(String name, List<CaseFile> cases, Set<String> done, String tip) {
    Set<String> missing = new HashSet<>();
    for (var c : cases) if (!done.contains(c.getId())) missing.add(c.getId());
    return new Skill(name, done.size(), cases.size(), advice(cases, missing, tip));
  }

  // PIC Diertri (F5). Kategori nilai akhir kampanye.
  static String grade(int total, int count) {
    if (total == count * 100) return "Sempurna";
    if (total >= count * 90) return "Istimewa";
    if (total >= count * 80) return "Sangat Baik";
    return "Baik";
  }

  /**
   * Menyusun {@link CampaignSummary} dari katalog kasus, progres skor terbaik, dan fakta
   * seluruh percobaan kampanye milik pemain.
   */
  static CampaignSummary from(List<CaseFile> cases, PlayerProgress progress, List<CampaignFact> facts) {
    // Tahap 1: Hitung jumlah kasus yang lulus (skor terbaik >= PASS) dan total skor kampanye.
    Map<String, CaseFile> byId = new HashMap<>();
    int passed = 0, total = 0;
    for (var mission : cases) {
      byId.put(mission.getId(), mission);
      int score = progress.getBestScores().getOrDefault(mission.getId(), 0);
      if (score >= EvaluationResult.PASS) passed++;
      total += score;
    }
    int count = cases.size();
    boolean complete = count > 0 && passed == count;

    // Tahap 2: Rekonstruksi fakta historis dari seluruh percobaan (wawancara, bukti, dan evaluasi).
    // PIC Diertri (F5). Rincian penilaian: kelengkapan bukti, wawancara, rujukan, dan keputusan.
    Set<String> interviews = new HashSet<>(), cited = new HashSet<>(), decisions = new HashSet<>(),
        reasons = new HashSet<>(), passedCases = new HashSet<>();
    Map<String, Set<String>> seen = new HashMap<>();
    CampaignFact finish = null;
    for (var fact : facts) {
      String id = fact.caseId();
      CaseFile mission = byId.get(id);
      // Abaikan data yang bukan bagian dari katalog kampanye (mis. bukti latihan).
      if (mission == null) continue;
      if (mission.getNpc().equals(fact.npc())) interviews.add(id);
      seen.computeIfAbsent(id, key -> new HashSet<>()).add(fact.evidenceId());
      // Percobaan yang masih aktif (belum selesai) tidak dihitung ke kredit evaluasi/sertifikat.
      if (fact.completedAt() == null) continue;
      // Old reports did not always store the five-part breakdown.
      if (fact.score() == 100 || fact.rationalePoints() == 15) reasons.add(id);
      if (fact.citations() == mission.getEvidences().size()) cited.add(id);
      if (fact.correct() || fact.score() >= EvaluationResult.PASS) decisions.add(id);
      // Simpan percobaan pertama yang membuat seluruh kasus lulus agar kode sertifikat tidak berubah saat replay.
      if (fact.score() >= EvaluationResult.PASS && passedCases.add(id) && passedCases.size() == count) {
        finish = fact;
      }
    }

    // Tahap 3: Hitung jumlah bukti yang sudah dianalisis per stasiun dan catat kasus yang masih kurang.
    Map<String, Integer> required = new HashMap<>(), analyzed = new HashMap<>();
    Map<String, Set<String>> missing = new HashMap<>();
    int items = 0, done = 0;
    for (var mission : cases) {
      for (var e : mission.getEvidences()) {
        items++;
        required.merge(e.getStation(), 1, Integer::sum);
        if (seen.getOrDefault(mission.getId(), Set.of()).contains(e.getId())) {
          analyzed.merge(e.getStation(), 1, Integer::sum);
          done++;
        } else {
          missing.computeIfAbsent(e.getStation(), key -> new HashSet<>()).add(mission.getId());
        }
      }
    }

    // Tahap 4: Susun 6 keterampilan (3 stasiun bukti + 3 kriteria evaluasi) dan kode sertifikat.
    List<Skill> skills = new ArrayList<>();
    String[][] stations = {
        {"logs", "Analisis log", "periksa semua bukti di Terminal Log dan urutkan kejadiannya."},
        {"network", "Analisis jaringan", "periksa bukti di Terminal Jaringan dan cocokkan tujuan transfer dengan izin yang berlaku."},
        {"files", "Pemeriksaan berkas", "buka Meja Berkas dan bandingkan setiap berkas dengan acuannya."}
    };
    for (var station : stations) {
      if (required.containsKey(station[0])) {
        skills.add(new Skill(
            station[1],
            analyzed.getOrDefault(station[0], 0),
            required.get(station[0]),
            advice(cases, missing.getOrDefault(station[0], Set.of()), station[2])));
      }
    }
    skills.add(evaluation("Penjelasan indikator", cases, reasons,
        "jelaskan semua konsep yang dinilai di bagian alasan."));
    skills.add(evaluation("Pengaitan bukti", cases, cited,
        "rujuk semua bukti dalam satu laporan dan jelaskan kaitannya."));
    skills.add(evaluation("Keputusan investigasi", cases, decisions,
        "pilih keputusan yang sesuai dengan kekuatan bukti."));

    return new CampaignSummary(
        complete,
        passed,
        total,
        complete ? grade(total, count) : "",
        complete && finish != null ? finish.completedAt() : null,
        complete && finish != null ? "CC-" + String.format(Locale.ROOT, "%06d", finish.runId()) : null,
        interviews.size(),
        done,
        items,
        List.copyOf(skills));
  }
}
