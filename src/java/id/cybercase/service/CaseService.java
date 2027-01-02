package id.cybercase.service;

import com.fasterxml.jackson.databind.JsonNode;
import id.cybercase.domain.*;
import id.cybercase.infra.*;
import java.util.*;

/**
 * PIC Fijar (F2). Katalog kasus, pemuatan berkas kasus, dan kunci jawaban.
 *
 * <p>Katalog disimpan di memori menggunakan {@link LinkedHashMap} agar urutan kasus
 * selalu mengikuti {@code sort_order} dari database. Kunci jawaban mentah disimpan terpisah
 * di sisi server agar tidak pernah bocor ke browser.
 */
public final class CaseService {
  private final Map<String, CaseFile> cases = new LinkedHashMap<>();
  private final Map<String, JsonNode> keys = new HashMap<>();

  /** Memuat seluruh katalog kasus kampanye dari repository database. */
  public CaseService(CaseRepository db) {
    this(db.listCaseContents());
  }

  /**
   * Mem-parsing daftar JSON kasus menjadi objek domain {@link CaseFile} beserta bukti-buktinya.
   * Package-private agar dapat dipanggil langsung oleh unit test tanpa koneksi database.
   */
  CaseService(List<String> contents) {
    for (String content : contents) {
      JsonNode c = Json.read(content);

      // 1. Konversi setiap entri JSON bukti menjadi subclass Evidence yang sesuai.
      List<Evidence> evidence = new ArrayList<>();
      for (JsonNode e : c.path("evidences")) {
        String id = t(e, "id"),
            title = t(e, "title"),
            source = t(e, "source"),
            raw = t(e, "raw"),
            station = t(e, "station");
        evidence.add(
            switch (t(e, "type")) {
              // PIC Abdul (F3). Pemetaan bukti bertipe LOG.
              case "LOG" ->
                  new LogEvidence(
                      id,
                      title,
                      source,
                      raw,
                      station,
                      e.path("failures").asInt(),
                      e.path("success").asBoolean());
              // PIC Achmad (F4). Pemetaan bukti bertipe NETWORK.
              case "NETWORK" ->
                  new NetworkEvidence(
                      id,
                      title,
                      source,
                      raw,
                      station,
                      e.path("bytes").isIntegralNumber() && e.path("bytes").canConvertToLong()
                          ? e.path("bytes").longValue() : null,
                      flag(e, "approved"));
              // PIC Achmad (F4). Pemetaan bukti bertipe FILE.
              case "FILE" ->
                  new FileEvidence(
                      id,
                      title,
                      source,
                      raw,
                      station,
                      flag(e, "hashMatches"),
                      e.path("signature").asText(null));
              default -> throw new IllegalStateException("Jenis bukti tidak dikenali.");
            });
      }

      // 2. Bangun CaseFile dan simpan ke katalog terurut sekaligus indeks kunci jawaban.
      CaseFile f =
          new CaseFile(
              t(c, "id"),
              c.path("order").asInt(),
              t(c, "title"),
              t(c, "subtitle"),
              t(c, "description"),
              t(c, "briefing"),
              t(c, "npc"),
              t(c, "npcDialog"),
              evidence);
      cases.put(f.getId(), f);
      keys.put(f.getId(), c);
    }
  }

  /** Membaca nilai boolean opsional dari JSON; mengembalikan null jika field tidak berupa boolean. */
  private static Boolean flag(JsonNode node, String key) {
    return node.path(key).isBoolean() ? node.path(key).booleanValue() : null;
  }

  /** Membaca field teks dari JSON dengan nilai default string kosong jika tidak ada. */
  private static String t(JsonNode n, String key) {
    return n.path(key).asText();
  }

  /** Mengembalikan seluruh daftar kasus kampanye sesuai urutan katalog (immutable). */
  public List<CaseFile> list() {
    return List.copyOf(cases.values());
  }

  /** Mengambil satu kasus berdasarkan ID, atau melempar pengecualian jika tidak terdaftar. */
  public CaseFile get(String id) {
    CaseFile c = cases.get(id);
    if (c == null) throw new IllegalArgumentException("Kasus tidak ditemukan.");
    return c;
  }

  // PIC Diertri (F5). Kunci jawaban kasus untuk evaluasi dan papan.
  JsonNode answerKey(String id) {
    return keys.get(id);
  }
}
