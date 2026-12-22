package id.cybercase.service;

import com.fasterxml.jackson.databind.JsonNode;
import id.cybercase.domain.*;
import java.util.*;

public final class CaseEvaluator {
  private final CaseService cases;

  public CaseEvaluator(CaseService cases) {
    this.cases = cases;
  }

  public EvaluationResult evaluate(
      Investigation inv,
      Verdict verdict,
      String reason,
      Set<String> citations,
      boolean interviewed) {
    JsonNode key = cases.answerKey(inv.getCaseFile().getId());
    boolean correct = verdict.name().equals(key.path("answer").asText());
    int analysis = inv.getFindings().size() * 10;
    Set<String> collected = new HashSet<>();
    inv.getFindings().forEach(f -> collected.add(f.getEvidenceId()));
    int cited = (int) citations.stream().filter(collected::contains).count() * 5;
    int concepts = 0;
    String normalized = reason.toLowerCase(Locale.ROOT);
    for (JsonNode group : key.path("concepts")) {
      for (JsonNode word : group) {
        if (normalized.contains(word.asText())) {
          concepts++;
          break;
        }
      }
    }
    int rationale = concepts * 5;
    int score = analysis + cited + (interviewed ? 5 : 0) + (correct ? 35 : 0) + rationale;
    return new EvaluationResult(
        score,
        score >= 70,
        correct,
        0,
        key.path("explanation").asText(),
        List.of(
            "Analisis bukti: " + analysis + "/30",
            "Rujukan bukti: " + cited + "/15",
            "Wawancara: " + (interviewed ? 5 : 0) + "/5",
            "Keputusan: " + (correct ? 35 : 0) + "/35",
            "Konsep dalam alasan: " + rationale + "/15"));
  }
}
