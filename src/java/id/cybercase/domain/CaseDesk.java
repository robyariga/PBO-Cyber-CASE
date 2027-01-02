package id.cybercase.domain;

import java.util.*;

/**
 * Buku kerja satu percobaan. Rujukan di papan adalah pendapat investigator.
 * PIC Diertri (F5). Model papan investigasi.
 */
public final class CaseDesk {
  public record Point(int x, int y) {}
  public record Link(String from, String to, String kind, boolean cite) {}
  /** PIC Fijar (F2). Satu giliran dialog: NPC tujuan, ID pertanyaan, teks pertanyaan, dan jawaban. */
  public record Turn(String npc, String question, String prompt, String reply) {}
  public record Pin(String type, String label) {}

  public Map<String, Point> positions = new LinkedHashMap<>();
  public List<Link> links = new ArrayList<>();
  public List<Turn> turns = new ArrayList<>();
  // PIC Fijar (F2). Penghargaan (award) yang diraih pada percobaan ini: "link", "crew", atau "report".
  public Set<String> awards = new LinkedHashSet<>();
  public String ending = "";
  public int revision;

  /** PIC Fijar (F2). Mengecek apakah pertanyaan tertentu sudah pernah diajukan ke petugas tersebut. */
  public boolean asked(String npc, String question) {
    return turns.stream().anyMatch(t -> t.npc().equals(npc) && t.question().equals(question));
  }

  // PIC Diertri (F5). Validasi dan penyimpanan posisi serta hubungan di papan.
  public void arrange(Map<String, Pin> pins, Map<String, Point> points, List<Link> edges) {
    if (!pins.keySet().containsAll(points.keySet()) || edges.size() > 36)
      throw new IllegalArgumentException("Papan tidak sesuai dengan temuan.");
    for (Point p : points.values())
      if (p == null || p.x < 0 || p.x > 804 || p.y < 0 || p.y > 456)
        throw new IllegalArgumentException("Posisi di luar papan.");
    Set<Set<String>> pairs = new HashSet<>();
    for (Link e : edges) {
      if (e == null || e.from == null || e.to == null || e.kind == null ||
          !pins.containsKey(e.from) || !pins.containsKey(e.to) || e.from.equals(e.to) ||
          !Set.of("sesi sama","terjadi sebelum","mendukung","bertentangan").contains(e.kind))
        throw new IllegalArgumentException("Hubungan tidak valid.");
      if (!pairs.add(Set.of(e.from, e.to)))
        throw new IllegalArgumentException("Kedua simpul sudah terhubung.");
      if (e.kind.equals("sesi sama") && !(pins.get(e.from).type.equals("Bukti")
          && pins.get(e.to).type.equals("Bukti")))
        throw new IllegalArgumentException("Sesi perlu dua sumber bukti.");
    }
    positions = new LinkedHashMap<>(points);
    links = new ArrayList<>(edges);
  }
}