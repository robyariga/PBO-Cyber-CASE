package id.cybercase.service;

import static org.junit.Assert.*;
import org.junit.Test;

public class IncidentServiceTest {
  private static int move(int score, String action) {
    String id = IncidentService.STEPS.get(IncidentService.index(score)).id();
    return IncidentService.resolve(score, id, action);
  }

  @Test public void noChapterCanBeSkippedOrReplayed() {
    for (int i = 0; i < IncidentService.STEPS.size(); i++) {
      int score = IncidentService.start(i);
      assertEquals(i, IncidentService.index(score));
      for (var other : IncidentService.STEPS) {
        if (other == IncidentService.STEPS.get(i)) continue;
        ApiException error = assertThrows(ApiException.class,
            () -> IncidentService.resolve(score, other.id(), other.answer()));
        assertEquals(409, error.getStatus());
      }
    }
    assertThrows(ApiException.class, () -> IncidentService.index(-1));
    assertThrows(ApiException.class, () -> IncidentService.index(43));
    assertThrows(ApiException.class, () -> move(42, "finish"));
  }

  @Test public void sixCablesInAnyOrderWithIndividualCheckpoints() {
    int score = move(18, "monitor-monitor");
    assertEquals(22, score);
    assertThrows(ApiException.class, () -> move(22, "monitor-monitor"));
    assertThrows(ApiException.class, () -> move(22, "log-archive"));
    assertThrows(ApiException.class, () -> move(22, "test-test"));
    score = move(move(score, "archive-archive"), "log-log");
    assertEquals(25, score);
    score = move(move(move(score, "compare-compare"), "result-result"), "test-test");
    assertEquals(32, score);
    assertEquals("print", IncidentService.STEPS.get(IncidentService.index(score)).id());
  }

  @Test public void fullNightRequiresNarasApprovalAndFinalVerification() {
    String[] answers = ("start backup hide 0214-thu R-17 LOKET-02 R-17 save-revoke account "
        + "lab-server-bank save-log 02.22 old call twice cam-2 A standby "
        + "archive-archive log-log monitor-monitor test-test result-result compare-compare "
        + "7C-41 scan load-A 87 B-014 014-nara-3816 only-014 all-green open finish").split(" ");
    int score = 0;
    for (String answer : answers) {
      int current = score;
      ApiException wrong = assertThrows(ApiException.class, () -> move(current, "all"));
      assertEquals(422, wrong.getStatus());
      score = move(current, answer);
      assertTrue(score > current);
    }
    assertEquals(42, score);
  }
}
