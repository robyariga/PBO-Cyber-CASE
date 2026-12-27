package id.cybercase.cli;

import java.nio.file.*;

final class ReportService {
  static String details(CaseService entry) {
    StringBuilder out = new StringBuilder();
    out.append(entry.id).append(" | ").append(entry.title).append(" | ").append(entry.status)
        .append("\n").append(entry.category).append(" • ").append(entry.created)
        .append("\n").append(entry.description).append("\n\nBUKTI\n");
    for (var sample : entry.samples) {
      var item = sample.evidence();
      out.append(sample.id()).append(" | ").append(sample.collected()).append(" | ")
          .append(sample.source()).append(" | ").append(sample.description()).append("\n")
          .append(item.getSummary()).append("\n").append(item.getRaw()).append("\n");
    }
    out.append("\nTEMUAN\n");
    for (var f : entry.findings) out.append(f.getEvidenceId()).append(" | ")
        .append(f.getCategory()).append(" | ").append(f.getSummary()).append("\n");
    out.append("\nCatatan: ").append(entry.notes);
    if (entry.hasConclusion()) out.append("\nKesimpulan: ").append(entry.verdict)
        .append("\nAlasan: ").append(entry.reason);
    return out.toString();
  }

  static Path export(CaseService entry, Path dir) throws java.io.IOException {
    if (!entry.hasConclusion()) throw new IllegalArgumentException("Isi kesimpulan dan alasan dulu.");
    String advice = switch (entry.verdict) {
      case SUSPICIOUS -> "Bandingkan indikator dengan jadwal dan izin.";
      case CONFIRMED -> "Simpan bukti dan laporkan insiden kepada penanggung jawab.";
      case INSUFFICIENT_EVIDENCE -> "Lengkapi sumber sebelum menyimpulkan.";
    };
    String text = "CYBERCASE • SIMULASI\nInvestigator: " + AuthService.DEMO.getDisplayName()
        + "\n" + details(entry) + "\nRekomendasi: " + advice + "\n";
    return Files.writeString(dir.resolve(entry.id + ".txt"), text);
  }
}
