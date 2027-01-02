package id.cybercase;

import static org.junit.Assert.*;

import id.cybercase.domain.*;
import org.junit.Test;

/** PIC Abdul (F3) dan Achmad (F4) sesuai bagian pengujian. */
public class EvidenceTest {
  // PIC Abdul (F3). Pengujian polimorfisme kontrak analisis bukti.
  @Test
  public void polymorphicAnalysisClassifiesRealIndicators() {
    Evidence log = new LogEvidence("a", "A", "auth", "raw", "logs", 12, true);
    Evidence net = new NetworkEvidence("b", "B", "flow", "raw", "network", 840000000, false);
    Evidence file = new FileEvidence("c", "C", "disk", "raw", "files", false, "PE32");
    for (Evidence e : new Evidence[] {log, net, file})
      assertEquals(Severity.HIGH, e.analyze().get(0).getSeverity());
  }

  // PIC Abdul (F3). Sinyal log aman; PIC Achmad (F4). Severity bukti jaringan dan berkas.
  @Test
  public void benignSignalsAndFailedOnlyLogRetainContext() {
    assertEquals(
        Severity.LOW,
        new NetworkEvidence("a", "Judul", "Sumber", "Catatan", "network", 840000000, true)
            .analyze()
            .get(0)
            .getSeverity());
    assertEquals(
        Severity.MEDIUM,
        new LogEvidence("b", "Judul", "Sumber", "Catatan", "logs", 12, false).analyze().get(0).getSeverity());
    assertEquals(
        Severity.MEDIUM,
        new NetworkEvidence("n", "Judul", "Sumber", "Catatan", "network", 42, false).analyze().get(0).getSeverity());
    assertEquals(
        Severity.LOW,
        new FileEvidence("c", "Judul", "Sumber", "Catatan", "files", true, "PDF").analyze().get(0).getSeverity());
  }

  // PIC Abdul (F3). Aturan risiko log proses dan proxy terenkripsi.
  @Test
  public void processAndEncryptedProxyAnalysisDoNotInventBenignContext() {
    var process =
        new LogEvidence("p", "Log", "Endpoint", "powershell.exe -EncodedCommand payload", "logs", 0, false)
            .analyze()
            .get(0);
    assertEquals(Severity.HIGH, process.getSeverity());
    assertTrue(process.getExplanation().contains("parent process"));
    var proxy =
        new LogEvidence("n", "Log", "Endpoint", "HTTP body: encrypted, unavailable", "logs", 0, true)
            .analyze()
            .get(0);
    assertEquals(Severity.MEDIUM, proxy.getSeverity());
    assertTrue(proxy.getExplanation().contains("belum membuktikan"));
  }
  // PIC Abdul (F3). Batas jumlah login gagal dan ringkasan simulasi login.
  @Test
  public void authenticationBoundaryAndSummary() {
    Evidence four = LogEvidence.simulateLogin("192.0.2.10", 4, false);
    assertEquals(Severity.LOW, four.analyze().get(0).getSeverity());
    assertTrue(four.getSummary().contains("4 login gagal"));
    assertTrue(four.getRaw().matches("\\d{4}-\\d\\d-\\d\\d \\d\\d:\\d\\d:\\d\\d WIB src=.*"));
    assertEquals(Severity.MEDIUM,
        LogEvidence.simulateLogin("192.0.2.10", 5, false).analyze().get(0).getSeverity());
    assertEquals(Severity.HIGH,
        LogEvidence.simulateLogin("192.0.2.10", 5, true).analyze().get(0).getSeverity());
  }

  // PIC Abdul (F3). Validasi input log dan alamat IPv4.
  @Test
  public void invalidLogIsRejected() {
    assertThrows(IllegalArgumentException.class, () ->
        new LogEvidence("a", "Log", "gateway", "raw", "logs", -1, false));
    assertThrows(IllegalArgumentException.class, () ->
        new LogEvidence("a", "Log", " ", "raw", "logs", 4, false));
    for (String ip : new String[]{"", "1.2.3", "256.0.0.1", "10.0.0.1.", "x.y.z.w"}) {
      assertThrows(IllegalArgumentException.class, () -> LogEvidence.simulateLogin(ip, 4, false));
    }
  }

  // PIC Fijar (F2). Validasi ID bukti unik dalam satu CaseFile.
  @Test
  public void evidenceIdsAreUniqueWithinOneCase() {
    Evidence first = new LogEvidence("a", "Log", "gateway", "raw", "logs", 4, false);
    Evidence second = new FileEvidence("a", "File", "disk", "raw", "files", true, "PDF");
    assertThrows(IllegalArgumentException.class, () ->
        new CaseFile("case", 1, "title", "subtitle", "desc", "brief", "npc", "dialog",
            java.util.List.of(first, second)));
  }
}
