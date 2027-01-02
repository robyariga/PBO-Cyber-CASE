package id.cybercase.service;

import static org.junit.Assert.*;

import id.cybercase.domain.*;
import id.cybercase.infra.Json;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import org.junit.Before;
import org.junit.Test;

/** PIC Diertri (F5). Pengujian penilaian investigasi dan umpan balik. */
public class CaseEvaluatorTest {
  private CaseService cases;

  @Before
  public void loadCases() throws IOException {
    List<String> rows = new ArrayList<>();
    try (var stream = getClass().getResourceAsStream("/database/seed.json")) {
      for (var row : Json.read(new String(stream.readAllBytes(), StandardCharsets.UTF_8))) {
        assertEquals(row.path("concepts").size(), row.path("conceptHints").size());
        rows.add(row.toString());
      }
    }
    cases = new CaseService(rows);
  }

  private EvaluationResult evaluate(String id, Verdict verdict, String reason, boolean complete) {
    var file = cases.get(id);
    var inv = new Investigation(1, file, new Investigator(1, "tester", "Tester"));
    for (var item : file.getEvidences().subList(0, complete ? 3 : 2)) inv.analyzeEvidence(item);
    var citations = new HashSet<String>();
    for (var item : file.getEvidences().subList(0, complete ? 3 : 1)) citations.add(item.getId());
    return new CaseEvaluator(cases).evaluate(inv, verdict, reason, citations, complete);
  }

  @Test
  public void correctVerdictWithoutConceptsLosesOnlyFifteenPoints() {
    var result = evaluate("case-1", Verdict.CONFIRMED,
        "Menurut saya, akun Mira perlu diamankan sekarang.", true).withXpEarned(425);
    assertEquals(85, result.getScore());
    assertTrue(result.isPassed());
    assertEquals(List.of(30, 15, 5, 35, 0),
        result.getBreakdown().stream().map(EvaluationResult.Criterion::points).toList());
    assertEquals(1, result.getBreakdown().stream().filter(c -> !c.advice().isBlank()).count());
    var json = Json.read(Json.write(result));
    assertEquals(425, json.path("xpEarned").asInt());
    assertTrue(json.path("breakdown").path(4).path("advice").asText().contains("Keputusanmu sudah tepat"));
    String report = ReportService.evaluationText(result);
    assertTrue(report.contains("Kelengkapan alasan: 0/15"));
    assertTrue(report.contains("kurang 15 poin"));
    assertTrue(report.contains("S-402"));
  }

  @Test
  public void distinguishUnanalyzedFromUncitedAndIdentifyWrongDecision() {
    var result = evaluate("case-1", Verdict.SUSPICIOUS,
        "Ada upaya masuk yang gagal dari IP asing.", false);
    assertEquals(35, result.getScore());
    assertFalse(result.isPassed());
    var rows = result.getBreakdown();
    assertTrue(rows.get(0).advice().contains("Jadwal & izin akses"));
    assertTrue(rows.get(1).advice().contains("Jejak sesi S-402"));
    assertTrue(rows.get(2).advice().contains("Raka"));
    assertTrue(rows.get(3).advice().contains("Terkonfirmasi"));
    assertTrue(rows.get(3).advice().contains("Mencurigakan"));
    assertTrue(rows.get(4).advice().contains("ACCEPTED"));
    assertFalse(rows.get(4).advice().contains("Keputusanmu sudah tepat"));
    assertFalse(rows.get(4).advice().contains("IP sumber"));
  }

  @Test
  public void hintsOnlyCoverMissingConceptsForTheCurrentCase() {
    var network = evaluate("case-2", Verdict.SUSPICIOUS,
        "Ada transfer 840 MB ke tujuan tanpa izin.", true);
    assertEquals(95, network.getScore());
    assertTrue(network.getBreakdown().get(4).advice().contains("metadata TLS"));
    var file = evaluate("case-3", Verdict.CONFIRMED,
        "Hash berbeda dan ekstensi tidak sesuai.", true);
    assertEquals(95, file.getScore());
    assertTrue(file.getBreakdown().get(4).advice().contains("PowerShell"));
    assertFalse(file.getBreakdown().get(4).advice().contains("hash"));
  }

  @Test
  public void perfectScoreHasNoCorrections() {
    var result = evaluate("case-3", Verdict.CONFIRMED,
        "Hash berbeda, berkas EXE menjalankan PowerShell.", true);
    assertEquals(100, result.getScore());
    assertTrue(result.getBreakdown().stream().allMatch(c -> c.advice().isBlank()));
    assertFalse(ReportService.evaluationText(result).contains("HAL YANG PERLU DIPERBAIKI"));
  }
}
