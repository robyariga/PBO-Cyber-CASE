package id.cybercase.cli;

import id.cybercase.domain.*;
import java.nio.file.*;
import java.util.List;

public final class DemoTest {
  private static void check(boolean ok) {
    if (!ok) throw new AssertionError("Skenario CLI gagal.");
  }

  private static void rejected(Runnable edit) {
    try { edit.run(); throw new AssertionError("Input tidak valid diterima."); }
    catch (IllegalArgumentException expected) { /* sesuai aturan kasus */ }
  }

  public static void main(String[] args) throws Exception {
    Path dir = Files.createTempDirectory("cybercase-test");
    Path file = dir.resolve("test.db");
    String secret = java.util.UUID.randomUUID().toString();
    try (var db = new SQLiteCaseRepository(file)) {
      check(AuthService.login(db,"demo",secret));
      check(!AuthService.login(db,"demo","salah"));
      var alert = CaseService.demo(true);
      rejected(alert::close);
      rejected(() -> alert.add("L1", "A", "B", "1", List.of("192.0.2.10","4")));
      alert.analyze();
      alert.analyze();
      check(alert.findings.size()==3 && alert.findings.stream().noneMatch(f->f.getSeverity()==Severity.LOW));
      rejected(()->alert.conclude(Verdict.SUSPICIOUS," "));
      alert.note("Catatan terpisah");
      alert.conclude(Verdict.SUSPICIOUS,"Periksa akses");
      alert.close();
      rejected(()->alert.add("F2","A","B","3",List.of("tes.txt","")));
      db.save(alert);
      var normal = CaseService.demo(false);
      normal.analyze();
      check(normal.findings.size()==3 && normal.findings.stream().allMatch(f->f.getSeverity()==Severity.LOW));
      db.save(normal);
    }
    try (var db = new SQLiteCaseRepository(file)) {
      check(db.list().size()==2);
      var stored = db.list().get(0);
      check(stored.hasConclusion() && stored.status==CaseStatus.CLOSED && stored.findings.size()==3);
      check(stored.samples.get(1).evidence() instanceof NetworkEvidence);
      String report = Files.readString(ReportService.export(stored,dir));
      check(report.contains("Rekomendasi") && report.contains("Catatan terpisah") && !report.contains(secret));
    }
    Files.delete(dir.resolve("CASE-001.txt"));
    Files.delete(file);
    Files.delete(dir);
    System.out.println("OK • login, kasus pembanding, validasi, SQLite, TXT");
  }
}
