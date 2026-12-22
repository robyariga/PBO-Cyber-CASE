package id.cybercase;

import static org.junit.Assert.*;

import id.cybercase.domain.*;
import org.junit.Test;

public class EvidenceTest {
  @Test
  public void polymorphicAnalysisClassifiesRealIndicators() {
    Evidence log = new LogEvidence("a", "A", "auth", "raw", "logs", 12, true);
    Evidence net = new NetworkEvidence("b", "B", "flow", "raw", "network", 840000000, false);
    Evidence file = new FileEvidence("c", "C", "disk", "raw", "files", false, "PE32");
    for (Evidence e : new Evidence[] {log, net, file})
      assertEquals(Severity.HIGH, e.analyze().get(0).getSeverity());
  }

  @Test
  public void benignSignalsAndFailedOnlyLogRetainContext() {
    assertEquals(
        Severity.LOW,
        new NetworkEvidence("a", "", "", "", "network", 840000000, true)
            .analyze()
            .get(0)
            .getSeverity());
    assertEquals(
        Severity.MEDIUM,
        new LogEvidence("b", "", "", "", "logs", 12, false).analyze().get(0).getSeverity());
    assertEquals(
        Severity.MEDIUM,
        new NetworkEvidence("n", "", "", "", "network", 42, false).analyze().get(0).getSeverity());
    assertEquals(
        Severity.LOW,
        new FileEvidence("c", "", "", "", "files", true, "PDF").analyze().get(0).getSeverity());
  }

  @Test
  public void processAndEncryptedProxyAnalysisDoNotInventBenignContext() {
    var process =
        new LogEvidence("p", "", "", "powershell.exe -EncodedCommand payload", "logs", 0, false)
            .analyze()
            .get(0);
    assertEquals(Severity.HIGH, process.getSeverity());
    assertTrue(process.getExplanation().contains("parent process"));
    var proxy =
        new LogEvidence("n", "", "", "HTTP body: encrypted, unavailable", "logs", 0, true)
            .analyze()
            .get(0);
    assertEquals(Severity.MEDIUM, proxy.getSeverity());
    assertTrue(proxy.getExplanation().contains("belum membuktikan"));
  }
}
