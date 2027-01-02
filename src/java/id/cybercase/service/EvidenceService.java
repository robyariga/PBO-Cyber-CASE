package id.cybercase.service;

import id.cybercase.domain.*;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Satu kasus latihan per sesi HTTP. Tidak pernah masuk daftar misi atau repository.
 * PIC Achmad (F4). Latihan bukti jaringan dan berkas.
 */
public final class EvidenceService {
  private CaseFile practice;

  // Satu kasus latihan untuk setiap sesi. Data latihan tidak disimpan ke database.
  public EvidenceService(long investigatorId) {
    List<Evidence> items = new ArrayList<Evidence>();
    practice = new CaseFile("practice-" + investigatorId, 0, "Latihan metadata", "F4",
        "Simulasi jaringan dan berkas", "Periksa indikator dari metadata sintetis.", "", "", items);
  }

  public synchronized CaseFile getPractice() {
    return practice;
  }

  // Bukti latihan hanya ditambahkan. Nomor berikutnya mengikuti jumlah bukti yang tersimpan.
  private String nextId() {
    int number = practice.getEvidences().size() + 1;
    return "lab-" + number;
  }

  // PIC Achmad (F4). Registrasi bukti latihan jaringan.
  public synchronized Evidence registerNetwork(String src, String dst, String port,
      String bytes, boolean approved) {
    NetworkEvidence item = NetworkEvidence.practice(nextId(), src, dst, port, bytes, approved);
    return register(item);
  }

  // PIC Achmad (F4). Registrasi bukti latihan berkas.
  public synchronized Evidence registerFile(String name, String signature, String actual, String baseline) {
    FileEvidence item = FileEvidence.practice(nextId(), name, signature, actual, baseline);
    return register(item);
  }

  private Evidence register(Evidence item) {
    List<Evidence> items = practice.getEvidences();
    Map<String, String> metadata = item.getMetadata();
    for (Evidence existing : items) {
      if (existing.getStation().equals(item.getStation()) && existing.getMetadata().equals(metadata)) {
        return existing;
      }
    }
    if (items.size() >= 100) {
      throw new IllegalArgumentException("Batas latihan 100 bukti per sesi tercapai.");
    }
    practice = practice.withEvidence(item);
    return item;
  }

  public List<Map<String, String>> list() {
    List<Map<String, String>> rows = new ArrayList<Map<String, String>>();
    for (Evidence item : getPractice().getEvidences()) {
      Map<String, String> row = new LinkedHashMap<String, String>();
      row.put("id", item.getId());
      row.put("title", item.getTitle());
      row.put("station", item.getStation());
      rows.add(row);
    }
    return rows;
  }

  public List<Finding> analyze(String id) {
    Evidence item = getPractice().evidence(id);
    return item.analyze();
  }

  // Nama kolom mengikuti data yang dibaca halaman inspeksi.
  public static Map<String, Object> inspect(Evidence item) {
    Map<String, Object> data = new LinkedHashMap<String, Object>();
    data.put("id", item.getId());
    data.put("title", item.getTitle());
    data.put("source", item.getSource());
    data.put("summary", item.getSummary());
    data.put("raw", item.getRaw());
    data.put("station", item.getStation());
    data.put("metadata", item.getMetadata());
    return data;
  }
}
