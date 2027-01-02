package id.cybercase.service;

import com.fasterxml.jackson.databind.JsonNode;
import id.cybercase.infra.Json;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

/**
 * Naskah disimpan per kasus, petugas, dan pertanyaan. Hanya pertanyaan yang terbuka dikirim ke pemain.
 * PIC Fijar (F2). Memuat dan melayani naskah dialog per kasus, petugas, dan pertanyaan.
 */
final class DialogueBook {
  // Naskah dimuat sekali saat kelas ini diakses pertama kali agar pembacaan dialog cepat.
  private static final JsonNode SCRIPT = readScript();

  private DialogueBook() {}

  /** Membaca seluruh berkas naskah wawancara (/database/dialogue.json) dari classpath. */
  private static JsonNode readScript() {
    try (var resource = DialogueBook.class.getResourceAsStream("/database/dialogue.json")) {
      if (resource == null) throw new IllegalStateException("Naskah wawancara tidak ditemukan.");
      return Json.read(new String(resource.readAllBytes(), StandardCharsets.UTF_8));
    } catch (IOException e) {
      throw new IllegalStateException("Naskah wawancara gagal dimuat.", e);
    }
  }

  /**
   * Mengambil node dialog ({@code prompt} & {@code reply}) untuk kombinasi kasus, NPC, dan pertanyaan.
   * Menggunakan {@code path()} sehingga aman dan tidak melempar NullPointerException jika kunci tidak ada.
   */
  static JsonNode line(String caseId, String npc, String question) {
    return SCRIPT.path(caseId).path(npc).path(question);
  }
}
