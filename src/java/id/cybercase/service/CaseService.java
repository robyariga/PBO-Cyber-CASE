package id.cybercase.service;

import com.fasterxml.jackson.databind.JsonNode;
import id.cybercase.domain.*;
import id.cybercase.infra.*;
import java.util.*;

/** PIC Fijar (F2). Katalog kasus, pemuatan berkas kasus, dan kunci jawaban. */
public final class CaseService {
  private final Map<String, CaseFile> cases = new LinkedHashMap<>();
  private final Map<String, JsonNode> keys = new HashMap<>();

  public CaseService(CaseRepository db) {
    this(db.listCaseContents());
  }

  CaseService(List<String> contents) {
    for (String content : contents) {
      JsonNode c = Json.read(content);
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

  private static Boolean flag(JsonNode node, String key) {
    return node.path(key).isBoolean() ? node.path(key).booleanValue() : null;
  }

  private static String t(JsonNode n, String key) {
    return n.path(key).asText();
  }

  public List<CaseFile> list() {
    return List.copyOf(cases.values());
  }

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
