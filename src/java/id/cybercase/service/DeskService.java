package id.cybercase.service;

import com.fasterxml.jackson.databind.JsonNode;
import id.cybercase.domain.*;
import id.cybercase.domain.CaseDesk.*;
import id.cybercase.infra.*;
import id.cybercase.infra.CaseRepository.Run;
import java.util.*;

/**
 * Menyusun pertanyaan dari jejak yang telah dibuka. Kunci kasus tetap di server.
 * PIC Diertri (F5). Papan investigasi dan evaluasi tindak lanjut.
 */
final class DeskService {
  private final CaseRepository db;
  private final CaseService cases;
  DeskService(CaseRepository db, CaseService cases) { this.db=db; this.cases=cases; }

  private static final Map<String,String> CREW = Map.of("sari","Sari","naya","Naya","raka","Raka");
  // PIC Diertri (F5). Papan: daftar simpul yang tersedia berdasarkan temuan dan wawancara.
  Map<String,Pin> pins(Run run,CaseDesk desk) {
    Map<String,Pin> out=new LinkedHashMap<>();
    CaseFile c=cases.get(run.getCaseId());
    JsonNode key=cases.answerKey(c.getId());
    var found=db.listFindings(run.getId()).stream().map(Finding::getEvidenceId).toList();
    for(Evidence e:c.getEvidences()) if(found.contains(e.getId()))
      out.put(e.getId(),new Pin("Bukti",e.getTitle()));
    for(String npc:List.of("raka","sari","naya"))
      if(desk.asked(npc,"open") || db.hasInterview(run.getId(),npc))
        out.put("npc-"+npc,new Pin("Saksi",CREW.get(npc)));
    out.put("device",new Pin("Perangkat",key.path("device").asText("Perangkat terkait")));
    out.put("time",new Pin("Waktu",key.path("time").asText("Waktu kejadian")));
    int n=0;
    for(JsonNode h:key.path("hypotheses")) out.put("idea"+(++n),new Pin("Dugaan",h.asText()));
    return out;
  }

  // PIC Diertri (F5). Papan: validasi posisi dan hubungan antar-bukti.
  void arrange(Run run,CaseDesk desk,Map<String,Point> positions,List<Link> links) {
    desk.arrange(pins(run,desk),positions,links);
    CaseFile file=cases.get(run.getCaseId());
    for(Link edge:links) {
      if(!edge.kind().equals("sesi sama")) continue;
      String a=file.evidence(edge.from()).getRaw(),b=file.evidence(edge.to()).getRaw();
      if(!sessionInBoth(a,b)&&!sessionInBoth(b,a))
        throw new IllegalArgumentException("Kedua bukti tidak mencantumkan ID sesi yang sama. Bandingkan lagi sumbernya.");
    }
  }

  // PIC Diertri (F5). Papan: pencocokan ID sesi yang sama pada dua bukti.
  static boolean sessionInBoth(String a,String b) {
    var m=java.util.regex.Pattern.compile("(?i)\\b(?:sesi|session)[ =:]+([a-z0-9-]*[0-9][a-z0-9-]*)\\b").matcher(a);
    while(m.find())
      if(java.util.regex.Pattern.compile("(?i)(?<![a-z0-9-])"+java.util.regex.Pattern.quote(m.group(1))+"(?![a-z0-9-])").matcher(b).find())
        return true;
    return false;
  }

  /**
   * PIC Fijar (F2). Dialog: menyusun daftar pertanyaan yang saat ini terbuka untuk seorang petugas.
   *
   * <p>Alur pembukaan pertanyaan bersifat bertahap:
   * <ol>
   *   <li>Pertanyaan pembuka ({@code open}) wajib ditanyakan lebih dulu.</li>
   *   <li>Setelah itu terbuka pertanyaan lanjutan ({@code follow}), pertanyaan khusus untuk
   *       setiap bukti yang sudah dianalisis, dan pertanyaan pembanding ({@code dispute}) jika
   *       minimal 2 bukti sudah dianalisis atau sudah ada hubungan {@code bertentangan} di papan.</li>
   * </ol>
   * Teks pertanyaan kemudian diganti dengan naskah spesifik dari {@link DialogueBook} bila tersedia.
   */
  Map<String, String> options(Run run, CaseDesk desk, String npc) {
    if (!CREW.containsKey(npc)) throw new IllegalArgumentException("Petugas tidak dikenal.");
    Map<String, String> choices = new LinkedHashMap<>();
    String caseId = run.getCaseId();

    if (!desk.asked(npc, "open")) {
      choices.put("open", "Apa yang Anda ketahui tentang kasus ini?");
    } else {
      if (!desk.asked(npc, "follow")) {
        choices.put("follow", "Apa yang sebaiknya saya cek?");
      }
      // Buka pertanyaan per bukti hanya untuk bukti yang sudah dianalisis & belum ditanyakan.
      var found = db.listFindings(run.getId()).stream().map(Finding::getEvidenceId).toList();
      for (Evidence e : cases.get(caseId).getEvidences()) {
        if (found.contains(e.getId()) && !desk.asked(npc, e.getId())) {
          choices.put(e.getId(), "Bagaimana dengan " + e.getTitle() + "?");
        }
      }
      // Pertanyaan pembanding (dispute) terbuka setelah ada >= 2 temuan atau hubungan bertentangan.
      if ((found.size() >= 2 || desk.links.stream().anyMatch(l -> l.kind().equals("bertentangan")))
          && !desk.asked(npc, "dispute")) {
        choices.put("dispute", "Apakah ada kemungkinan lain?");
      }
    }

    // Ambil teks pertanyaan dari naskah DialogueBook; gunakan teks default jika tidak ditemukan.
    choices.replaceAll((id, fallback) ->
        DialogueBook.line(caseId, npc, id).path("prompt").asText(fallback));
    return choices;
  }

  /**
   * PIC Fijar (F2). Dialog: memvalidasi pertanyaan, mengambil jawaban petugas dari {@link DialogueBook},
   * lalu mencatat giliran dialog pada buku kerja dan tabel wawancara.
   */
  Turn ask(Run run, CaseDesk desk, String npc, String question) {
    var prompt = options(run, desk, npc).get(question);
    if (prompt == null) {
      throw new ApiException(409, "Pertanyaan sudah tercatat atau bukti belum tersedia.");
    }
    CaseFile c = cases.get(run.getCaseId());
    String fallback = question.equals("open") && npc.equals(c.getNpc())
        ? c.getNpcDialog()
        : "Saya belum bisa memastikannya. Coba periksa sumber asli di jurnal.";
    String reply = DialogueBook.line(c.getId(), npc, question).path("reply").asText(fallback);
    Turn turn = new Turn(npc, question, prompt, reply);
    desk.turns.add(turn);
    db.saveInterview(run.getId(), npc);
    return turn;
  }

  /**
   * PIC Fijar (F2). Dialog dan penghargaan: mengecek syarat 3 penghargaan ("link", "crew", "report")
   * yang belum pernah dimiliki pemain, menaikkan nomor revisi papan (optimistic locking),
   * lalu menyimpan buku kerja ke database.
   */
  void save(Investigator u, Run run, CaseDesk desk, boolean full) {
    Set<String> owned = db.awards(u.getId());
    // "link": pertama kali menghubungkan bukti di papan investigasi.
    if (!desk.links.isEmpty() && !owned.contains("link")) desk.awards.add("link");
    // "crew": berhasil mewawancarai ketiga petugas (Sari, Naya, Raka) dalam satu kasus.
    if (CREW.keySet().stream().allMatch(n -> desk.asked(n, "open")) && !owned.contains("crew")) {
      desk.awards.add("crew");
    }
    // "report": merujuk seluruh bukti kasus saat mengirim keputusan akhir.
    if (full && !owned.contains("report")) desk.awards.add("report");
    desk.revision++;
    db.saveDesk(run.getId(), u.getId(), desk);
  }

  // PIC Diertri (F5). Evaluasi tindak lanjut, simpulan akhir, dan transkrip untuk lampiran laporan.
  String finish(Run run,CaseDesk desk,EvaluationResult result,String action,Set<String> citations,boolean interviewed) {
    JsonNode key=cases.answerKey(run.getCaseId());
    var choices=key.path("actions");
    if(choices.isArray() && !choices.isEmpty() &&
       !Json.MAPPER.convertValue(choices,List.class).contains(action))
      throw new IllegalArgumentException("Pilih tindak lanjut yang tersedia.");
    boolean safe=action.equals(key.path("safeAction").asText());
    boolean solid=result.isCorrectVerdict() && result.isPassed() && interviewed &&
        citations.size()==cases.get(run.getCaseId()).getEvidences().size();
    desk.ending=!safe?key.path("consequence").asText("Tindakan perlu ditinjau."):
        solid?key.path("resolution").asText("Berkas diterima."):
        "Tindakan awal dijalankan. Pengawas menahan keputusan karena simpulan, wawancara atau rujukan perlu ditinjau.";
    StringBuilder txt=new StringBuilder("\nTINDAK LANJUT\n").append(action).append("\n").append(desk.ending);
    var pins=pins(run,desk);
    txt.append("\n\nHUBUNGAN PILIHAN INVESTIGATOR (HIPOTESIS)\n");
    for(Link edge:desk.links) if(edge.cite()) {
      for(String id:List.of(edge.from(),edge.to()))
        if(!pins.containsKey(id)||pins.get(id).type().equals("Bukti")&&!citations.contains(id))
          throw new IllegalArgumentException("Centang juga bukti yang dipakai pada hubungan pilihan.");
      txt.append(pins.get(edge.from()).label()).append(" → ").append(edge.kind()).append(" → ")
         .append(pins.get(edge.to()).label()).append("\n");
    }
    txt.append("\nTRANSKRIP\n");
    for(Turn t:desk.turns) txt.append(t.prompt()).append("\n").append(CREW.get(t.npc())).append(" • ")
        .append(t.reply()).append("\n");
    return txt.toString();
  }
}