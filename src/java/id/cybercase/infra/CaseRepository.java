package id.cybercase.infra;

import id.cybercase.domain.EvaluationResult;
import id.cybercase.domain.Finding;
import id.cybercase.domain.Investigator;
import id.cybercase.domain.Verdict;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/**
 * Persistence operations used by the application. The implementation owns the SQL and mapping.
 * PIC Edwardo (F6). Koordinator kontrak penyimpanan.
 */
public interface CaseRepository {
  // PIC Fijar (F2). Kontrak katalog kasus (baca daftar/satuan, simpan, dan hapus JSON kasus).
  List<String> listCaseContents();

  Optional<String> findCaseContent(String caseId);

  void saveCaseContent(String caseId, int order, String json);

  boolean deleteCaseContent(String caseId);

  // PIC Roby (F1). Kontrak akun dan sesi autentikasi.
  Optional<Credentials> findCredentials(String username);

  Investigator createInvestigator(String username, String displayName, String passwordHash);

  void deleteExpiredSessions(long now);

  void saveSession(String tokenHash, long userId, long expiresAt);

  Optional<Investigator> findSessionInvestigator(String tokenHash, long now);

  void deleteSession(String tokenHash);

  // PIC Fijar (F2). Kontrak posisi (x, y) investigator pada peta kantor.
  Position findPosition(long userId);

  void savePosition(long userId, double x, double y);

  // PIC Fijar (F2). Kontrak skor terbaik pemain per kasus kampanye.
  Map<String, Integer> findBestScores(long userId);

  // PIC Fijar (F2). Kontrak percobaan investigasi yang sedang berjalan (status ACTIVE).
  Optional<Run> findActiveRun(long userId);

  // PIC Edwardo (F6). Kontrak riwayat percobaan yang sudah selesai.
  Optional<Run> findClosedRun(long runId, long userId);

  List<RunSummary> listRecentClosedRuns(long userId);

  // Only campaign observations, never practice data or the player's free text.
  // PIC Fijar (F2). Fakta kampanye untuk ringkasan progres.
  record CampaignFact(long runId, String caseId, int score, String completedAt,
      String evidenceId, String npc, int citations, int rationalePoints, boolean correct) {}

  List<CampaignFact> campaignFacts(long userId);

  // PIC Fijar (F2). Kontrak percobaan kasus.
  void createRun(long userId, String caseId);

  // PIC Diertri (F5). Kontrak data temuan investigasi.
  List<Finding> listFindings(long runId);

  void saveFinding(long runId, Finding finding);

  // PIC Fijar (F2). Kontrak data wawancara petugas.
  boolean hasInterview(long runId, String npcId);

  void saveInterview(long runId, String npcId);

  // PIC Diertri (F5). Kontrak catatan investigator.
  void saveNotes(long runId, String notes);

  // PIC Diertri (F5). Kontrak papan investigasi.
  id.cybercase.domain.CaseDesk desk(long runId, long userId);
  // PIC Fijar (F2). Kontrak daftar penghargaan (award) yang pernah diraih investigator.
  Set<String> awards(long userId);
  // PIC Diertri (F5). Menyimpan papan investigasi.
  void saveDesk(long runId, long userId, id.cybercase.domain.CaseDesk desk);

  // PIC Edwardo (F6). Kontrak penyimpanan hasil akhir percobaan.
  void closeRun(
      long runId, Verdict verdict, String reason, EvaluationResult result, Set<String> citations);

  // PIC Fijar (F2). Kontrak penyimpanan skor terbaik (hanya naik jika skor baru lebih tinggi).
  void saveBestScore(long userId, String caseId, int score);

  // PIC Edwardo (F6). Kontrak laporan investigasi.
  Optional<String> findReport(long runId);

  void saveReport(long runId, String reportText);

  // PIC Edwardo (F6). Kontrak transaksi repository.
  <T> T transaction(Work<T> work);

  // PIC Roby (F1). Kredensial akun investigator.
  final class Credentials {
    private final Investigator investigator;
    private final String passwordHash;

    public Credentials(Investigator investigator, String passwordHash) {
      this.investigator = investigator;
      this.passwordHash = passwordHash;
    }

    public Investigator getInvestigator() {
      return investigator;
    }

    public String getPasswordHash() {
      return passwordHash;
    }
  }

  // PIC Fijar (F2). Posisi investigator di kantor.
  final class Position {
    private final double x;
    private final double y;

    public Position(double x, double y) {
      this.x = x;
      this.y = y;
    }

    public double getX() {
      return x;
    }

    public double getY() {
      return y;
    }
  }

  // PIC Fijar (F2). Data percobaan investigasi.
  final class Run {
    private final long id;
    private final String caseId;
    private final String notes;
    private final Verdict verdict;
    private final String reason;
    private final int score;
    private final String citationsJson;
    private final String completedAt;

    public Run(
        long id,
        String caseId,
        String notes,
        Verdict verdict,
        String reason,
        int score,
        String citationsJson,
        String completedAt) {
      this.id = id;
      this.caseId = caseId;
      this.notes = notes;
      this.verdict = verdict;
      this.reason = reason;
      this.score = score;
      this.citationsJson = citationsJson;
      this.completedAt = completedAt;
    }

    public long getId() {
      return id;
    }

    public String getCaseId() {
      return caseId;
    }

    public String getNotes() {
      return notes;
    }

    public Verdict getVerdict() {
      return verdict;
    }

    public String getReason() {
      return reason;
    }

    public int getScore() {
      return score;
    }

    public String getCitationsJson() {
      return citationsJson;
    }

    public String getCompletedAt() {
      return completedAt;
    }
  }

  // PIC Edwardo (F6). Ringkasan percobaan untuk riwayat.
  final class RunSummary {
    private final long id;
    private final String caseId;
    private final int score;
    private final String completedAt;

    public RunSummary(long id, String caseId, int score, String completedAt) {
      this.id = id;
      this.caseId = caseId;
      this.score = score;
      this.completedAt = completedAt;
    }

    public long getId() {
      return id;
    }

    public String getCaseId() {
      return caseId;
    }

    public int getScore() {
      return score;
    }

    public String getCompletedAt() {
      return completedAt;
    }
  }

  // PIC Edwardo (F6). Unit kerja transaksi repository.
  @FunctionalInterface
  interface Work<T> {
    T run();
  }
}
