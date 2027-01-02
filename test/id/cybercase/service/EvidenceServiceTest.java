package id.cybercase.service;

import static org.junit.Assert.*;

import id.cybercase.domain.*;
import id.cybercase.infra.Json;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import org.junit.Test;

/** PIC Achmad (F4) validasi & latihan; PIC Diertri (F5) penilaian; PIC Edwardo (F6) laporan lama. */
public class EvidenceServiceTest {
  private static final String A = "a1".repeat(32), B = "b2".repeat(32);
  private final EvidenceService lab = new EvidenceService(17);

  private Evidence network(String port, String bytes, boolean approved) {
    return lab.registerNetwork("192.0.2.10", "203.0.113.25", port, bytes, approved);
  }

  private Finding finding(Evidence evidence) {
    List<Finding> result = evidence.analyze();
    assertEquals(1, result.size());
    assertEquals(evidence.getId(), result.get(0).getEvidenceId());
    return result.get(0);
  }

  // PIC Achmad (F4). Validasi alamat IPv4 sumber dan tujuan.
  @Test
  public void rejectsInvalidAddressesAtEitherEnd() {
    for (String bad : new String[]{null, "", "256.0.0.0", "10.0.0", "1.2..3", "1.2.3.4.5",
        "1.2.3.x", "1.2.3.4:443", "1.2.3.4\n", "src=1.2.3.4"}) {
      assertThrows(IllegalArgumentException.class, () -> lab.registerNetwork(bad, "1.2.3.4", "1", "0", true));
      assertThrows(IllegalArgumentException.class, () -> lab.registerNetwork("1.2.3.4", bad, "1", "0", true));
    }
    assertTrue(lab.list().isEmpty());
    lab.registerNetwork("0.0.0.0", "255.255.255.255", "443", "0", true);
  }

  // PIC Achmad (F4). Validasi port tujuan dan jumlah byte sebelum registrasi.
  @Test
  public void validatesPortAndBytesBeforeRegistration() {
    for (String port : new String[]{null, "", "-1", "0", "65536", "4.5", "1e2", "4294967297"})
      assertThrows(IllegalArgumentException.class, () -> network(port, "1", true));
    for (String bytes : new String[]{null, "", "-1", "0.1", "1e4", "9223372036854775808"})
      assertThrows(IllegalArgumentException.class, () -> network("443", bytes, true));
    assertTrue(lab.list().isEmpty());
    assertTrue(network("1", "0", true).getSummary().contains(":1 / 0 byte"));
    String max = Long.toString(Long.MAX_VALUE);
    assertTrue(network("65535", max, true).getSummary().contains(":65535 / " + max));
  }

  // PIC Achmad (F4). Analisis risiko jaringan: volume dan port sebagai indikator terpisah.
  @Test
  public void volumeAndPortAreIndependentIndicators() {
    assertEquals(Severity.MEDIUM, finding(network("443", "100000000", false)).getSeverity());
    assertEquals(Severity.HIGH, finding(network("443", "100000001", false)).getSeverity());
    assertEquals(Severity.LOW, finding(network("443", "840000000", true)).getSeverity());
    Finding review = finding(network("4444", "0", true));
    assertEquals(Severity.MEDIUM, review.getSeverity());
    assertTrue(review.getExplanation().contains("Port 4444"));
    assertTrue(review.getExplanation().contains("belum membuktikan"));
  }

  // PIC Achmad (F4). Validasi nama berkas dan hash SHA-256.
  @Test
  public void rejectsBadNamesAndBothMalformedHashes() {
    for (String bad : List.of(" ", "", "dua\nbaris"))
      assertThrows(IllegalArgumentException.class, () -> lab.registerFile(bad, "", "", ""));
    for (String bad : List.of(A.substring(1), A + "a", A.substring(1) + "z", A + " ")) {
      assertThrows(IllegalArgumentException.class, () -> lab.registerFile("a", "", bad, ""));
      assertThrows(IllegalArgumentException.class, () -> lab.registerFile("a", "", "", bad));
    }
    assertTrue(lab.list().isEmpty());
  }

  // PIC Achmad (F4). Perbandingan hash memerlukan dua SHA-256 dan mengabaikan huruf besar/kecil.
  @Test
  public void comparisonNeedsTwoHashesAndIgnoresCase() {
    Evidence same = lab.registerFile("file.pdf", "PDF", A, A.toUpperCase());
    assertEquals("cocok", same.getMetadata().get("Perbandingan hash"));
    assertEquals(Severity.LOW, finding(same).getSeverity());
    Evidence different = lab.registerFile("file.pdf", "PDF", A, B);
    assertEquals("berbeda", different.getMetadata().get("Perbandingan hash"));
    assertEquals(Severity.HIGH, finding(different).getSeverity());
    for (Evidence missing : List.of(lab.registerFile("a", "", "", ""),
        lab.registerFile("a", "", A, ""), lab.registerFile("a", null, null, B))) {
      assertTrue(missing.getSummary().contains("belum dapat dibandingkan"));
      assertEquals(Severity.LOW, finding(missing).getSeverity());
    }
  }

  // PIC Achmad (F4). Ekstensi berbahaya dan ketidaksesuaian format berkas.
  @Test
  public void fileIndicatorsAreSeparateFromExecution() {
    for (String ext : List.of(".exe", ".bat", ".ps1")) {
      Evidence e = lab.registerFile("invoice.pdf" + ext, "", "", "");
      assertEquals(ext, e.getMetadata().get("Ekstensi akhir"));
      assertTrue(e.getSummary().contains("invoice.pdf" + ext));
      assertEquals(Severity.MEDIUM, finding(e).getSeverity());
      assertTrue(finding(e).getExplanation().contains("belum membuktikan eksekusi"));
    }
    Evidence wrong = lab.registerFile("invoice.pdf", "PE32 / MZ", A, A);
    assertTrue(finding(wrong).getExplanation().contains("tidak sesuai"));
    assertEquals(Severity.MEDIUM, finding(wrong).getSeverity());
  }

  // PIC Achmad (F4). Latihan bersifat imutabel, terisolasi per sesi, dan idempoten.
  @Test
  public void practiceIsImmutableIsolatedAndIdempotent() {
    CaseFile empty = lab.getPractice();
    Evidence first = network("4444", "40", true);
    Evidence second = lab.registerFile("invoice.pdf.exe", "PE32", A, B);
    assertSame(first, network("4444", "40", true));
    assertSame(second, lab.registerFile("invoice.pdf.exe", "PE32", A, B));
    assertNotEquals(first.getId(), second.getId());
    assertTrue(empty.getEvidences().isEmpty());
    List<Evidence> items = lab.getPractice().getEvidences();
    assertEquals(2, items.size());
    assertThrows(UnsupportedOperationException.class, () -> items.add(first));
    assertThrows(IllegalArgumentException.class, () -> lab.getPractice().withEvidence(first));
    assertThrows(IllegalArgumentException.class, () -> new EvidenceService(18).analyze(first.getId()));
    assertTrue(items.get(0).getSummary().contains("192.0.2.10 → 203.0.113.25:4444"));
    assertTrue(items.get(1).getSummary().contains("invoice.pdf.exe"));
    assertEquals("Lalu lintas jaringan", finding(items.get(0)).getCategory());
    assertEquals("Integritas file", finding(items.get(1)).getCategory());
    assertEquals(Severity.HIGH, lab.analyze(second.getId()).get(0).getSeverity());
  }

  // PIC Achmad (F4). Kompatibilitas metadata bukti jaringan dan berkas pada skenario lama.
  @Test
  public void oldScenariosKeepUnknownValuesAndStoredFlags() {
    CaseService cases = new CaseService(List.of("""
        {"id":"old","evidences":[
          {"id":"net","type":"NETWORK","source":"s","station":"network","title":"N","raw":"src=1.2.3.4"},
          {"id":"file","type":"FILE","source":"s","station":"files","title":"F","raw":"raw"},
          {"id":"flag","type":"FILE","source":"s","station":"files","title":"F","raw":"raw","hashMatches":false}
        ]}
        """));
    CaseFile old = cases.get("old");
    Evidence net = old.evidence("net");
    assertTrue(net.getSummary().contains("belum diketahui"));
    assertNull(net.getMetadata().get("Byte terkirim"));
    assertFalse(finding(net).getExplanation().contains("tidak terdaftar"));
    assertTrue(finding(old.evidence("file")).getExplanation().contains("belum dapat dibandingkan"));
    assertEquals(Severity.HIGH, finding(old.evidence("flag")).getSeverity());
  }

  // PIC Diertri (F5). Penilaian hanya menghitung ID bukti yang unik.
  @Test
  public void scoringCountsDistinctEvidenceIdsOnly() {
    CaseService cases = new CaseService(List.of("""
        {"id":"demo","answer":"CONFIRMED","evidences":[
          {"id":"net","type":"NETWORK","source":"s","station":"network","title":"N","raw":"bytes_sent=0"}
        ]}
        """));
    CaseFile c = cases.get("demo");
    Investigation inv = new Investigation(1, c, new Investigator(17, "tester", "Tester"));
    inv.analyzeEvidence(c.evidence("net"));
    inv.addFinding(new Finding("other", "net", "Tambahan", Severity.LOW, "Konteks tambahan"));
    EvaluationResult score = new CaseEvaluator(cases).evaluate(inv, Verdict.CONFIRMED, "", Set.of("net"), false);
    assertEquals(10 + 5 + 35, score.getScore());
  }

  // PIC Edwardo (F6). Format temuan lama hanya dirapikan pada bagian temuan laporan.
  @Test
  public void legacyReportFormatsOnlyGeneratedFindings() {
    String old = "Proxy hanya merekam metadata koneksi TLS; payload terenkripsi tidak tersedia."
        + "\nDitandai: Byte terkirim: 840000000; Payload: tidak tersedia";
    String expected = "Proxy hanya merekam metadata koneksi TLS. Payload terenkripsi tidak tersedia."
        + "\nDitandai:\n• Byte terkirim: 840000000\n• Payload: tidak tersedia";
    assertEquals(expected, new Finding("id", "net-flow", "Jaringan", Severity.HIGH, old).getExplanation());
    String header = "Investigator: Nama; Contoh\n\nTEMUAN\n- [net-flow] HIGH · ";
    String footer = "\n\nKeputusan: SUSPICIOUS\nAlasan: Isi belum diketahui; cek izin."
        + "\nCatatan investigator: \nDitandai: satu; dua\n";
    String formatted = ReportService.formatStoredFindings(header + old + footer);
    assertEquals(header + expected + footer, formatted);
    assertEquals(formatted, ReportService.formatStoredFindings(formatted));
  }

  // PIC Diertri (F5). Penanda indikator tampil sebagai baris terpisah di jurnal dan laporan.
  @Test
  public void markedDetailsUseSeparateLinesInJournalAndReport() {
    Investigation inv = new Investigation(1, lab.getPractice(), new Investigator(17, "tester", "Tester"));
    inv.analyzeEvidence(network("443", "4096", true), Set.of("Byte terkirim", "Status tujuan"));
    String text = inv.getFindings().get(0).getExplanation();
    assertFalse(text.contains(";"));
    assertTrue(text.contains("\nDitandai:\n• "));
    assertTrue(text.contains("\n• Byte terkirim: 4096"));
    assertTrue(text.contains("\n• Status tujuan: "));
    assertTrue(new InvestigationReport(inv).toPlainText("SUSPICIOUS", "Contoh", 80).contains(text));
  }

  // PIC Achmad (F4). Metadata seed bukti jaringan dan berkas bertahan saat inspeksi.
  @Test
  public void seedMetadataAndCitationsSurviveInspection() throws IOException {
    List<String> rows = new ArrayList<>();
    try (var stream = getClass().getResourceAsStream("/database/seed.json")) {
      for (var row : Json.read(new String(stream.readAllBytes(), StandardCharsets.UTF_8))) {
        assertFalse(row.path("id").asText(), row.toString().contains(";"));
        rows.add(row.toString());
      }
    }
    CaseService cases = new CaseService(rows);
    assertEquals(rows.size(), cases.list().size());
    assertTrue(cases.list().stream().map(CaseFile::getId).toList()
        .containsAll(List.of("case-1","case-2","case-3","arsip","halte")));
    for (CaseFile scenario : cases.list()) {
      for (Evidence item : scenario.getEvidences()) {
        assertFalse(item.getSummary().contains(";"));
        assertFalse(finding(item).getExplanation().contains(";"));
      }
    }
    CaseFile c = cases.get("case-2");
    Evidence net = c.evidence("net-flow");
    assertTrue(net.getSummary().contains("10.0.0.7 → 198.51.100.77:443 / 840000000"));
    assertEquals("tidak tersedia", net.getMetadata().get("Payload"));
    assertEquals(Severity.HIGH, finding(net).getSeverity());
    Investigation inv = new Investigation(1, c, new Investigator(17, "tester", "Tester"));
    assertThrows(IllegalArgumentException.class, () -> inv.analyzeEvidence(net, Set.of("palsu")));
    inv.analyzeEvidence(net, Set.of("Byte terkirim"));
    inv.analyzeEvidence(net);
    assertEquals(1, inv.getFindings().size());
    assertTrue(inv.getFindings().get(0).getExplanation().contains("Ditandai: Byte terkirim: 840000000"));
    Evidence invoice = cases.get("case-3").evidence("invoice-file");
    assertTrue(invoice.getSummary().contains("invoice.pdf.exe"));
    assertEquals(64, invoice.getMetadata().get("SHA-256 aktual").length());
    assertEquals(64, invoice.getMetadata().get("SHA-256 baseline").length());
    assertEquals(Severity.HIGH, finding(invoice).getSeverity());
    assertEquals("cocok", c.evidence("transfer-file").getMetadata().get("Perbandingan hash"));
  }
}
