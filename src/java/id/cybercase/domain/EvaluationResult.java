package id.cybercase.domain;

import java.util.List;

public final class EvaluationResult {
  private final int score;
  private final boolean passed;
  private final boolean correctVerdict;
  private final int xpEarned;
  private final String feedback;
  private final List<String> rubric;

  public EvaluationResult(
      int score,
      boolean passed,
      boolean correctVerdict,
      int xpEarned,
      String feedback,
      List<String> rubric) {
    this.score = score;
    this.passed = passed;
    this.correctVerdict = correctVerdict;
    this.xpEarned = xpEarned;
    this.feedback = feedback;
    this.rubric = rubric;
  }

  public int getScore() {
    return score;
  }

  public boolean isPassed() {
    return passed;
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

  public List<String> getRubric() {
    return rubric;
  }
}
