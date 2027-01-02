package id.cybercase.service;

import id.cybercase.domain.*;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Satu kasus latihan per sesi HTTP. Tidak pernah masuk daftar misi atau repository.
 * PIC Achmad (F4). Latihan bukti jaringan dan berkas.
 */
public final class EvidenceService {
  private CaseFile practice;

  public EvidenceService(long investigatorId) {
    practice = new CaseFile("practice-" + investigatorId, 0, "Latihan metadata", "F4",
        "Simulasi jaringan dan berkas", "Periksa indikator dari metadata sintetis.", "", "", List.of());
  }

  public synchronized CaseFile getPractice() {
    return practice;
  }

  // PIC Achmad (F4). Registrasi bukti latihan jaringan.
  public Evidence registerNetwork(String src, String dst, String port, String bytes, boolean approved) {
    return register(NetworkEvidence.practice("lab-" + UUID.randomUUID(), src, dst, port, bytes, approved));
  }

  // PIC Achmad (F4). Registrasi bukti latihan berkas.
  public Evidence registerFile(String name, String signature, String actual, String baseline) {
    return register(FileEvidence.practice("lab-" + UUID.randomUUID(), name, signature, actual, baseline));
  }

  private synchronized Evidence register(Evidence item) {
    // Submit ulang dengan metadata identik membuka bukti yang sama, termasuk dari tab lain.
    for (Evidence existing : practice.getEvidences()) {
      if (existing.getStation().equals(item.getStation())
          && existing.getMetadata().equals(item.getMetadata())) return existing;
    }
    if (practice.getEvidences().size() >= 100)
      throw new IllegalArgumentException("Batas latihan 100 bukti per sesi tercapai.");
    practice = practice.withEvidence(item);
    return item;
  }

  public List<Map<String, String>> list() {
    return getPractice().getEvidences().stream()
        .map(e -> Map.of("id", e.getId(), "title", e.getTitle(), "station", e.getStation()))
        .toList();
  }

  public List<Finding> analyze(String id) {
    return getPractice().evidence(id).analyze();
  }

  public static Map<String, Object> inspect(Evidence e) {
    return Map.of("id", e.getId(), "title", e.getTitle(), "source", e.getSource(),
        "summary", e.getSummary(), "raw", e.getRaw(), "station", e.getStation(),
        "metadata", e.getMetadata());
  }
}
