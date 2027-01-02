package id.cybercase.domain;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;

/** PIC Fijar (F2). Berkas kasus beserta daftar bukti dan urutan katalog. */
public final class CaseFile {
  private final String id;
  private final int order;
  private final String title;
  private final String subtitle;
  private final String description;
  private final String briefing;
  private final String npc;
  private final String npcDialog;
  private final List<Evidence> evidences;

  public CaseFile(
      String id,
      int order,
      String title,
      String subtitle,
      String description,
      String briefing,
      String npc,
      String npcDialog,
      List<Evidence> evidences) {
    this.id = id;
    this.order = order;
    this.title = title;
    this.subtitle = subtitle;
    this.description = description;
    this.briefing = briefing;
    this.npc = npc;
    this.npcDialog = npcDialog;
    this.evidences = List.copyOf(evidences);
    var ids = new HashSet<String>();
    for (Evidence item : this.evidences) {
      if (!ids.add(item.getId())) {
        throw new IllegalArgumentException("ID bukti dalam satu kasus harus unik.");
      }
    }
  }

  public String getId() {
    return id;
  }

  public int getOrder() {
    return order;
  }

  public String getTitle() {
    return title;
  }

  public String getSubtitle() {
    return subtitle;
  }

  public String getDescription() {
    return description;
  }

  public String getBriefing() {
    return briefing;
  }

  public String getNpc() {
    return npc;
  }

  public String getNpcDialog() {
    return npcDialog;
  }

  public List<Evidence> getEvidences() {
    return evidences;
  }

  // PIC Achmad (F4). Menambahkan bukti latihan ke salinan CaseFile tanpa mengubah berkas asli.
  public CaseFile withEvidence(Evidence evidence) {
    var updated = new ArrayList<>(evidences);
    updated.add(evidence);
    return new CaseFile(id, order, title, subtitle, description, briefing, npc, npcDialog, updated);
  }

  public Evidence evidence(String id) {
    for (Evidence evidence : evidences) {
      if (evidence.getId().equals(id)) {
        return evidence;
      }
    }
    throw new IllegalArgumentException("Bukti tidak ditemukan.");
  }
}
