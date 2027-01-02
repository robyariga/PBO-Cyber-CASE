package id.cybercase.service;

import com.fasterxml.jackson.databind.JsonNode;
import id.cybercase.domain.*;
import id.cybercase.domain.EvaluationResult.Criterion;
import java.util.*;

/** PIC Diertri (F5). Penilaian investigasi berdasarkan temuan, rujukan, wawancara, dan alasan. */
public final class CaseEvaluator {
  private final CaseService cases;

  public CaseEvaluator(CaseService cases) {
    this.cases = cases;
  }

  public EvaluationResult evaluate(
      Investigation inv,
      Verdict verdict,
      String reason,
      Set<String> citations,
      boolean interviewed) {
    JsonNode key = cases.answerKey(inv.getCaseFile().getId());
    boolean correct = verdict.name().equals(key.path("answer").asText());
    Set<String> collected = new HashSet<>();
    inv.getFindings().forEach(f -> collected.add(f.getEvidenceId()));
    int count = Math.max(1, inv.getCaseFile().getEvidences().size());
    // Latihan lama tanpa konsep tetap memakai bobot per temuan.
    int analysis = key.has("concepts") ? 30 * collected.size() / count : Math.min(30,10*collected.size());
    int references = (int) citations.stream().filter(collected::contains).count();
    int cited = key.has("concepts") ? references * 15 / count : Math.min(15,5*references);
    List<String> missing = new ArrayList<>(), unquoted = new ArrayList<>();
    for (Evidence item : inv.getCaseFile().getEvidences()) {
      if (!collected.contains(item.getId())) missing.add("“" + item.getTitle() + "”");
      else if (!citations.contains(item.getId())) unquoted.add("“" + item.getTitle() + "”");
    }
    int concepts = 0;
    List<String> hints = new ArrayList<>();
    String normalized = reason.toLowerCase(Locale.ROOT);
    JsonNode groups = key.path("concepts");
    for (int i = 0; i < groups.size(); i++) {
      JsonNode group = groups.path(i);
      boolean found = false;
      for (JsonNode word : group) {
        if (affirmed(normalized, word.asText())) {
          found = true;
          break;
        }
      }
      if (found) concepts++;
      else hints.add(key.path("conceptHints").path(i).asText(
          "Jelaskan kaitan “" + group.path(0).asText() + "” dengan bukti yang kamu pilih."));
    }
    String npc = inv.getCaseFile().getNpc();
    String name = npc.isBlank() ? "petugas terkait" : Character.toUpperCase(npc.charAt(0)) + npc.substring(1);
    String citationsTip = unquoted.isEmpty() ? "" :
        "Bukti yang sudah dianalisis tetapi belum dicentang: " + String.join(", ", unquoted) + ". ";
    if (!missing.isEmpty()) citationsTip += "Bukti yang belum dianalisis juga belum bisa dirujuk. ";
    String detected = concepts == 0 ? "Sistem belum menemukan kata kunci untuk konsep yang dinilai."
        : "Sistem mengenali " + concepts + " dari " + groups.size() + " konsep lewat kata kunci.";
    String rationaleTip = (correct ? "Keputusanmu sudah tepat. " : "") + detected
        + " Coba jelaskan bagaimana setiap bukti mendukung kesimpulanmu.\n" + String.join("\n", hints);
    return new EvaluationResult(correct, 0, key.path("explanation").asText(), List.of(
        new Criterion("Analisis bukti", analysis, 30, missing.isEmpty() ? "" :
            "Kamu belum menganalisis " + String.join(", ", missing)
                + ". Buka bukti itu dan pilih “Analisis & catat temuan”."),
        new Criterion("Rujukan bukti", cited, 15, cited == 15 ? "" :
            citationsTip + "Di Meja Keputusan, centang setiap bukti yang mendukung alasanmu."),
        new Criterion("Wawancara", interviewed ? 5 : 0, 5, interviewed ? "" :
            "Kamu belum mewawancarai " + name + ". Cocokkan keterangannya dengan temuan di jurnal."),
        new Criterion("Keputusan", correct ? 35 : 0, 35, correct ? "" :
            "Kamu memilih “" + verdictLabel(verdict.name()) + "”. Bukti mendukung keputusan “"
                + verdictLabel(key.path("answer").asText()) + "”. "
                + "Bandingkan apa yang sudah terbukti dengan apa yang masih berupa dugaan."),
        new Criterion("Kelengkapan alasan", concepts * 15 / Math.max(1,groups.size()), 15, hints.isEmpty() ? "" : rationaleTip)));
  }

  // Batas kata mencegah "ip" di dalam "arsip". Negasi berlaku di klausa terdekat.
  static boolean affirmed(String text, String term) {
    var match = java.util.regex.Pattern.compile("(?U)(?<!\\w)"+java.util.regex.Pattern.quote(term)+"(?!\\w)").matcher(text);
    while (match.find()) {
      String before = text.substring(0,match.start()).stripTrailing();
      if (before.matches("(?s).*\\b(tidak|tak|bukan|belum|tanpa|nihil)(?:\\s+(?:ada|pernah|terjadi|bukti|terbukti|yang|login|masuk|sama|sekali|tercatat)){0,4}$"))
        continue;
      String after = text.substring(match.end()).stripLeading();
      if (after.matches("(?s)^(tidak terjadi|tidak ada|tidak ditemukan|hanya dugaan|tidak terbukti)\\b.*")) continue;
      return true;
    }
    return false;
  }

  private static String verdictLabel(String verdict) {
    return switch (verdict) {
      case "CONFIRMED" -> "Terkonfirmasi";
      case "SUSPICIOUS" -> "Mencurigakan";
      case "INSUFFICIENT_EVIDENCE" -> "Bukti tidak cukup";
      default -> verdict;
    };
  }
}
