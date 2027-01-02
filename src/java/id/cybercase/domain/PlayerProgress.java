package id.cybercase.domain;

import java.util.Map;

/**
 * PIC Fijar (F2). Progres pemain: XP, level, dan skor terbaik untuk membuka kasus.
 *
 * <p>Nilai XP dan level dihitung dari total skor terbaik seluruh kasus kampanye oleh
 * {@code GameSession.progress()}, sedangkan kelas ini menyimpan hasilnya beserta aturan
 * pembukaan kasus berurutan.
 */
public final class PlayerProgress {
  private final int xp;
  private final int level;
  private final Map<String, Integer> bestScores;

  public PlayerProgress(int xp, int level, Map<String, Integer> bestScores) {
    this.xp = xp;
    this.level = level;
    this.bestScores = bestScores;
  }

  public int getXp() {
    return xp;
  }

  public int getLevel() {
    return level;
  }

  public Map<String, Integer> getBestScores() {
    return bestScores;
  }

  /**
   * Mengecek apakah suatu kasus sudah terbuka untuk dimainkan.
   *
   * <p>Kasus pertama ({@code previousId == null}) selalu terbuka. Kasus berikutnya baru terbuka
   * apabila skor terbaik kasus sebelumnya minimal mencapai batas lulus ({@value EvaluationResult#PASS}).
   */
  public boolean isUnlocked(String previousId) {
    return previousId == null || bestScores.getOrDefault(previousId, 0) >= EvaluationResult.PASS;
  }
}
