package id.cybercase.domain;

import java.util.Map;

/** PIC Fijar (F2). Progres pemain: XP, level, dan skor terbaik untuk membuka kasus. */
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

  public boolean isUnlocked(String previousId) {
    return previousId == null || bestScores.getOrDefault(previousId, 0) >= EvaluationResult.PASS;
  }
}
