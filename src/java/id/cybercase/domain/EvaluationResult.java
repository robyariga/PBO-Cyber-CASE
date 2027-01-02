package id.cybercase.domain;

import java.util.List;

/** PIC Diertri (F5). Hasil evaluasi investigasi beserta rincian kriteria penilaian. */
public final class EvaluationResult {
  public static final int PASS = 70;
  public record Criterion(String label, int points, int maximum, String advice) {}

  private final boolean correctVerdict;
  private final int xpEarned;
  private final String feedback;
  private final List<Criterion> breakdown;

  public EvaluationResult(
      boolean correctVerdict,
      int xpEarned,
      String feedback,
      List<Criterion> breakdown) {
    this.correctVerdict = correctVerdict;
    this.xpEarned = xpEarned;
    this.feedback = feedback;
    this.breakdown = List.copyOf(breakdown);
  }

  /**
   * PIC Fijar (F2). Mengganti XP hasil evaluasi dengan XP yang benar-benar diperoleh.
   *
   * <p>Digunakan saat pemain mengulang kasus agar hanya selisih kenaikan skor terbaik
   * yang dikonversi menjadi tambahan XP tanpa mengubah objek hasil evaluasi asli.
   */
  public EvaluationResult withXpEarned(int earned) {
    return new EvaluationResult(correctVerdict, earned, feedback, breakdown);
  }

  public int getScore() {
    return breakdown.stream().mapToInt(Criterion::points).sum();
  }

  public boolean isPassed() {
    return getScore() >= PASS;
  }

  public boolean isCorrectVerdict() {
    return correctVerdict;
  }

  public int getXpEarned() {
    return xpEarned;
  }

  public String getFeedback() {
    return feedback;
  }

  public List<Criterion> getBreakdown() {
    return breakdown;
  }

  // Pertahankan daftar teks untuk klien lama dan laporan TXT.
  public List<String> getRubric() {
    return breakdown.stream()
        .map(c -> c.label() + ": " + c.points() + "/" + c.maximum())
        .toList();
  }
}
