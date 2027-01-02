package id.cybercase.domain;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/** PIC Achmad (F4). Bukti berkas: validasi metadata, latihan, dan analisis integritas. */
public final class FileEvidence extends Evidence {
  private static final String HEX = "[0-9a-fA-F]{64}";
  private static final Set<String> EXECUTABLE = Set.of(".exe", ".bat", ".ps1");
  private final String fileName, extension, signature, actual, baseline;
  private final Boolean hashMatches;

  /** Baca label pada salinan seed lama tanpa mengubah konten MariaDB. */
  public FileEvidence(
      String id, String title, String source, String raw, String station,
      Boolean matches, String signature) {
    super(id, title, source, raw, station);
    String name = extract(raw, "^Name:\\h*(.+)$");
    fileName = name != null ? name : extract(source, "^([^/]+\\.txt)\\h*/");
    extension = extensionOf(fileName);
    this.signature = signature == null || signature.isBlank() ? extract(raw, "^Header:\\h*(.+)$") : signature;
    actual = extract(raw, "^SHA-256 aktual:\\s*(" + HEX + ")\\h*$");
    baseline = extract(raw, "^SHA-256 baseline(?: vendor)?:\\s*(" + HEX + ")\\h*$");
    String flag = extract(raw, "^Hash match:\\h*(TRUE|FALSE)\\b");
    if (matches == null && flag != null) matches = Boolean.valueOf(flag);
    hashMatches = compare(actual, baseline, matches);
  }

  private FileEvidence(String id, String name, String signature, String actual, String baseline) {
    super(id, name, "Meja Berkas / latihan",
        "Name: " + name + "\nHeader: " + display(signature) + "\nSHA-256 aktual: "
            + display(actual) + "\nSHA-256 baseline: " + display(baseline), "files");
    fileName = name;
    extension = extensionOf(name);
    this.signature = signature;
    this.actual = actual;
    this.baseline = baseline;
    hashMatches = compare(actual, baseline, null);
  }

  // PIC Achmad (F4). Membuat bukti latihan berkas dengan validasi nama dan hash SHA-256.
  public static FileEvidence practice(String id, String name, String signature, String actual, String baseline) {
    if (name == null || name.isBlank() || name.length() > 255 || name.matches("(?s).*\\p{Cntrl}.*"))
      throw new IllegalArgumentException("Nama berkas wajib diisi dalam satu baris (maksimal 255 karakter).");
    if (signature != null && (signature.length() > 120 || signature.matches("(?s).*\\p{Cntrl}.*")))
      throw new IllegalArgumentException("Signature harus satu baris (maksimal 120 karakter).");
    return new FileEvidence(id, name.strip(), signature == null || signature.isBlank() ? null : signature.strip(),
        hash(actual, "aktual"), hash(baseline, "baseline"));
  }

  private static String hash(String value, String label) {
    if (value == null || value.isEmpty()) return null;
    if (!value.matches(HEX))
      throw new IllegalArgumentException("SHA-256 " + label + " harus tepat 64 karakter heksadesimal.");
    return value;
  }

  private static String extract(String text, String regex) {
    var match = Pattern.compile(regex, Pattern.MULTILINE).matcher(text);
    return match.find() ? match.group(1).strip() : null;
  }

  private static String extensionOf(String name) {
    if (name == null) return null;
    int dot = name.lastIndexOf('.');
    return dot < 0 || dot == name.length() - 1 ? "" : name.substring(dot).toLowerCase(Locale.ROOT);
  }

  private static Boolean compare(String actual, String baseline, Boolean legacy) {
    if (actual == null || baseline == null) return legacy;
    return actual.equalsIgnoreCase(baseline);
  }

  private static String display(String value) {
    return value == null ? "—" : value;
  }

  private String comparison() {
    return hashMatches == null ? "belum dapat dibandingkan" : hashMatches ? "cocok" : "berbeda";
  }

  // PIC Achmad (F4). Penerapan kontrak metadata pada bukti berkas.
  @Override
  public Map<String, String> getMetadata() {
    Map<String, String> fields = new LinkedHashMap<>();
    fields.put("Nama berkas", fileName);
    fields.put("Ekstensi akhir", "".equals(extension) ? "tanpa ekstensi" : extension);
    fields.put("Signature", signature);
    fields.put("SHA-256 aktual", actual);
    fields.put("SHA-256 baseline", baseline);
    fields.put("Perbandingan hash", comparison());
    return fields;
  }

  @Override
  public String getSummary() {
    return (fileName == null ? getTitle() : fileName)
        + " / signature " + display(signature) + " / hash " + comparison();
  }

  private String signatureType() {
    if (signature == null) return "";
    String header = signature.toUpperCase(Locale.ROOT);
    if (header.startsWith("PE32") || header.matches(".*\\bMZ\\b.*") || header.startsWith("4D 5A")) return ".exe";
    if (header.startsWith("PDF") || header.startsWith("%PDF")) return ".pdf";
    if (header.startsWith("PNG")) return ".png";
    return "";
  }

  // PIC Achmad (F4). Analisis integritas berkas: hash, ekstensi, dan penanda format.
  @Override
  public List<Finding> analyze() {
    if (getId().equals("permit")) return List.of(finding("Cakupan izin",Severity.LOW,
        "Kedua surat berlaku untuk kartu dan terminal berbeda. Cocokkan tiap operasi dengan batas waktunya."));
    if (getId().equals("clock")) return List.of(finding("Kalibrasi",Severity.LOW,
        "Gunakan selisih dua jam pada satu saat yang sama sebelum menyusun urutan peristiwa."));
    String type = signatureType();
    boolean executable = extension != null && EXECUTABLE.contains(extension);
    boolean mismatch = extension != null && !extension.isEmpty() && !type.isEmpty() && !type.equals(extension);
    Severity severity = Boolean.FALSE.equals(hashMatches) ? Severity.HIGH
        : executable || mismatch ? Severity.MEDIUM : Severity.LOW;
    String text = getSummary() + ". ";
    if (Boolean.FALSE.equals(hashMatches)) text += "Isi berkas berbeda dari salinan acuan. ";
    if (mismatch) text += "Penanda format menunjukkan " + type + ", tidak sesuai dengan ekstensi " + extension + ". ";
    if (executable) {
      text += "Berkas dengan ekstensi " + extension + " dapat menjalankan perintah. ";
      if (fileName.toLowerCase(Locale.ROOT).endsWith(".pdf" + extension))
        text += "Bagian .pdf pada nama berkas bisa membuatnya terlihat seperti dokumen PDF. ";
    }
    if (executable || mismatch || Boolean.FALSE.equals(hashMatches))
      text += "Pemeriksaan berkas saja belum membuktikan eksekusi. Periksa riwayat proses di Terminal Log.";
    else if (hashMatches == null)
      text += "Masukkan kedua hash SHA-256 untuk membandingkan isi berkas.";
    else
      text += "Hash cocok dengan salinan acuan. Periksa juga sumber berkas dan kaitannya dengan kasus.";
    return List.of(finding("Integritas file", severity, text));
  }
}
