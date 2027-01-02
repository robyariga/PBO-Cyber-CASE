package id.cybercase.service;

import static org.junit.Assert.*;

import id.cybercase.domain.*;
import id.cybercase.infra.CaseRepository.CampaignFact;
import id.cybercase.infra.Json;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.junit.Before;
import org.junit.Test;

/** PIC Fijar (F2). Ringkasan kampanye; bagian penilaian oleh PIC Diertri (F5). */
public class CampaignSummaryTest {
  private List<CaseFile> cases;

  @Before
  public void load() throws IOException {
    List<String> rows = new ArrayList<>();
    try (var stream = getClass().getResourceAsStream("/database/seed.json")) {
      for (var row : Json.read(new String(stream.readAllBytes(), StandardCharsets.UTF_8)))
        rows.add(row.toString());
    }
    cases = new CaseService(rows).list().subList(0, 3);
  }

  private CampaignSummary summary(int last, List<CampaignFact> facts) {
    return CampaignSummary.from(cases, new PlayerProgress(0, 1,
        Map.of("case-1", 100, "case-2", 100, "case-3", last)), facts);
  }

  // PIC Diertri (F5). Setiap kasus harus lulus meskipun total skor tinggi.
  @Test
  public void eachCaseMustPassEvenWithHighTotal() {
    var incomplete = summary(65, List.of());
    assertEquals(265, incomplete.total());
    assertFalse(incomplete.complete());
    assertEquals("", incomplete.grade());
    assertNull(incomplete.certificate());
    assertTrue(summary(70, List.of()).complete());
  }

  // PIC Diertri (F5). Batas kategori nilai untuk tiga kasus.
  @Test
  public void allGradeBoundaries() {
    assertEquals(List.of("Baik","Baik","Sangat Baik","Sangat Baik","Istimewa","Istimewa","Sempurna"),
        List.of(210,239,240,269,270,299,300).stream().map(n -> CampaignSummary.grade(n, 3)).toList());
  }

  // PIC Fijar (F2). Memastikan jumlah wawancara/bukti unik dihitung sekali dan nomor/tanggal
  // sertifikat pertama (CC-000003) tetap bertahan meski kasus diulang berkali-kali; render PDF oleh PIC Edwardo (F6).
  @Test
  public void completedRunsCountOnceAndFirstCertificateSurvivesRetries() throws IOException {
    List<CampaignFact> facts = new ArrayList<>();
    for (var c : cases) {
      for (var e : c.getEvidences()) {
        facts.add(new CampaignFact(c.getOrder(),c.getId(),100,"2026-12-27 09:00:00",
            e.getId(),c.getNpc(),3,15,true));
      }
    }
    for (int i=4; i<40; i++)
      facts.add(new CampaignFact(i,"case-3",75,"2026-12-28 09:00:00","invoice-file","sari",1,0,true));
    var s = summary(100,facts);
    assertEquals(3,s.interviews());
    assertEquals(9,s.analyzed());
    assertEquals(6,s.skills().size());
    assertTrue(s.skills().stream().allMatch(skill -> skill.done()==skill.required()));
    assertEquals("CC-000003",s.certificate());
    assertEquals("2026-12-27 09:00:00",s.completedAt());
    byte[] pdf = CertificatePdf.render("Pemain uji",s);
    assertEquals("%PDF-",new String(pdf,0,5,StandardCharsets.US_ASCII));
  }

  // PIC Fijar (F2). Memastikan bukti pada percobaan aktif tetap dihitung ke progres analisis,
  // namun percobaan yang belum selesai maupun data latihan (practice-1) tidak memberi kredit evaluasi.
  @Test
  public void activeEvidenceCountsWithoutAwardingEvaluationOrPracticeCredit() {
    var fact = new CampaignFact(12,"case-1",0,null,"auth-log","raka",0,0,false);
    var practice = new CampaignFact(13,"practice-1",100,"2026-12-27","net-flow","naya",3,15,true);
    var s = CampaignSummary.from(cases,new PlayerProgress(0,1,Map.of()),List.of(fact,fact,practice));
    assertEquals(1,s.interviews());
    assertEquals(1,s.analyzed());
    assertEquals(1,s.skills().stream().mapToInt(CampaignSummary.Skill::done).sum());
    assertTrue(s.skills().get(5).tip().startsWith("Kasus 1, 2, 3:"));
    assertFalse(s.complete());
  }

  // PIC Diertri (F5). Saran hanya menyebut kasus dengan kriteria yang belum terpenuhi.
  @Test
  public void adviceOnlyNamesCasesWhereTheCriterionIsMissing() {
    var first = new CampaignFact(1,"case-1",100,"2026-12-27","auth-log","raka",3,15,true);
    var second = new CampaignFact(2,"case-2",85,"2026-12-27","net-flow","naya",3,0,true);
    var third = new CampaignFact(3,"case-3",95,"2026-12-27","invoice-file","sari",2,15,true);
    var skills = CampaignSummary.from(cases,new PlayerProgress(1400,3,
        Map.of("case-1",100,"case-2",85,"case-3",95)), List.of(first,second,third)).skills();
    assertTrue(skills.get(3).tip().startsWith("Kasus 2:"));
    assertTrue(skills.get(4).tip().startsWith("Kasus 3:"));
    assertEquals("",skills.get(5).tip());
  }

  // PIC Diertri (F5). Batas kategori nilai untuk lima kasus.
  @Test public void fiveCaseGradeBoundaries() {
    assertEquals(List.of("Baik","Sangat Baik","Istimewa","Istimewa","Sempurna"),
        List.of(399,400,450,499,500).stream().map(n -> CampaignSummary.grade(n, 5)).toList());
  }
}
