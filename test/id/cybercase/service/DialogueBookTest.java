package id.cybercase.service;

import static org.junit.Assert.*;
import id.cybercase.infra.Json;
import java.util.*;
import org.junit.Test;

/** PIC Fijar (F2). Pengujian naskah dialog per kasus, petugas, dan pertanyaan. */
public class DialogueBookTest {
  @Test public void allCasesHaveDistinctAnswersForEachPersonAndPieceOfEvidence() throws Exception {
    try (var input = DialogueBookTest.class.getResourceAsStream("/database/seed.json")) {
      Set<String> seen = new HashSet<>();
      for (var c : Json.MAPPER.readTree(input)) {
        var questions = new ArrayList<>(List.of("open", "follow", "dispute"));
        for (var item : c.path("evidences")) questions.add(item.path("id").asText());
        for (var npc : List.of("raka","naya","sari")) {
          for (var question : questions) {
            var line = DialogueBook.line(c.path("id").asText(), npc, question);
            assertTrue(line.path("prompt").asText().endsWith("?"));
            String reply = line.path("reply").asText();
            assertFalse(reply.isBlank());
            assertTrue(reply, seen.add(reply));
          }
        }
      }
    }
  }
}
