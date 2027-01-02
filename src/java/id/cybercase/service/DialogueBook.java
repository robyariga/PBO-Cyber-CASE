package id.cybercase.service;

import com.fasterxml.jackson.databind.JsonNode;
import id.cybercase.infra.Json;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

/** Naskah disimpan per kasus, petugas, dan pertanyaan. Hanya pertanyaan yang terbuka dikirim ke pemain. */
// PIC Fijar (F2). Memuat dan melayani naskah dialog per kasus, petugas, dan pertanyaan.
final class DialogueBook {
  private static final JsonNode SCRIPT = readScript();

  private DialogueBook() {}

  private static JsonNode readScript() {
    try (var resource = DialogueBook.class.getResourceAsStream("/database/dialogue.json")) {
      if (resource == null) throw new IllegalStateException("Naskah wawancara tidak ditemukan.");
      return Json.read(new String(resource.readAllBytes(), StandardCharsets.UTF_8));
    } catch (IOException e) {
      throw new IllegalStateException("Naskah wawancara gagal dimuat.", e);
    }
  }

  static JsonNode line(String caseId, String npc, String question) {
    return SCRIPT.path(caseId).path(npc).path(question);
  }
}
