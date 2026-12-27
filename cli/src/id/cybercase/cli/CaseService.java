package id.cybercase.cli;

import id.cybercase.domain.*;
import java.time.Instant;
import java.util.*;

enum CaseStatus { OPEN, IN_PROGRESS, CLOSED }

/** Data satu kasus dalam SQLite. Simpan masukan asli, lalu pulihkan subtype saat dibaca. */
final class CaseService {
  public String id, title, category, description, created;
  public String notes = "", reason = "";
  public Verdict verdict;
  public CaseStatus status = CaseStatus.OPEN;
  public List<Sample> samples = new ArrayList<>();
  public List<Finding> findings = new ArrayList<>();

  record Sample(String id, String source, String collected, String description,
                String type, List<String> values) {
    Evidence evidence() {
      return switch (type) {
        case "1" -> {
          String ip = values.get(0);
          int failures = Integer.parseInt(values.get(1));
          LogEvidence.simulateLogin(ip, failures, false); // validasi IPv4 dan jumlah gagal
          yield new LogEvidence(id, description, source, ip + " failed=" + failures, "logs", failures, false);
        }
        case "2" -> NetworkEvidence.practice(id, values.get(0), values.get(1), values.get(2), values.get(3), true);
        case "3" -> FileEvidence.practice(id, values.get(0), "", values.get(1), "");
        default -> throw new IllegalArgumentException("Pilih 1, 2 atau 3.");
      };
    }
  }

  static CaseService create(String id, String title, String category, String description) {
    require(id, title, category);
    var entry = new CaseService();
    entry.id = id;
    entry.title = title;
    entry.category = category;
    entry.description = description;
    entry.created = Instant.now().toString();
    return entry;
  }

  static CaseService demo(boolean alert) {
    var entry = create(alert ? "CASE-001" : "CASE-002", alert ? "Login berulang" : "Aktivitas biasa",
        "Latihan", "Data sintetis untuk meninjau indikator.");
    entry.add("L1", "Terminal", "Login", "1", List.of("192.0.2.10", alert ? "6" : "2"));
    entry.add("N1", "Router", "Koneksi", "2",
        List.of("10.0.0.12", "203.0.113.25", alert ? "4444" : "443", "1024"));
    entry.add("F1", "Arsip", "Lampiran", "3", List.of(alert ? "salinan.exe" : "salinan.txt", ""));
    entry.status = CaseStatus.OPEN;
    return entry;
  }

  private static void require(String... fields) {
    for (String value : fields) if (value == null || value.isBlank())
      throw new IllegalArgumentException("Lengkapi kolom wajib.");
  }

  private void editable() {
    if (status == CaseStatus.CLOSED) throw new IllegalArgumentException("Kasus sudah ditutup.");
  }

  void add(String key, String source, String label, String type, List<String> values) {
    editable();
    require(key, source, label);
    if (samples.stream().anyMatch(s -> s.id().equals(key)))
      throw new IllegalArgumentException("ID bukti sudah dipakai.");
    Sample sample = new Sample(key, source, Instant.now().toString(), label, type, List.copyOf(values));
    sample.evidence();
    samples.add(sample);
    findings.clear();
    verdict = null;
    reason = "";
    status = CaseStatus.IN_PROGRESS;
  }

  void analyze() {
    editable();
    if (samples.isEmpty()) throw new IllegalArgumentException("Tambah bukti dulu.");
    List<Evidence> evidence = samples.stream().map(Sample::evidence).toList();
    var file = new CaseFile(id, 0, title, category, description, "", "", "", evidence);
    var investigation = new Investigation(1, file, AuthService.DEMO);
    for (Evidence item : file.getEvidences()) investigation.analyzeEvidence(item);
    findings = new ArrayList<>(investigation.getFindings());
    status = CaseStatus.IN_PROGRESS;
  }

  void note(String text) {
    editable();
    notes = text;
    status = CaseStatus.IN_PROGRESS;
  }

  void conclude(Verdict choice, String text) {
    editable();
    if (findings.isEmpty()) throw new IllegalArgumentException("Jalankan analisis dulu.");
    require(text);
    verdict = Objects.requireNonNull(choice);
    reason = text;
  }

  boolean hasConclusion() { return verdict != null && !reason.isBlank(); }

  void close() {
    editable();
    if (!hasConclusion()) throw new IllegalArgumentException("Isi kesimpulan dan alasan dulu.");
    status = CaseStatus.CLOSED;
  }
}
