package id.cybercase.domain;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** PIC Achmad (F4). Bukti berkas: validasi metadata, latihan, dan analisis integritas. */
public final class FileEvidence extends Evidence {
  private final String fileName, extension, signature, actual, baseline;
  private final Boolean hashMatches;

  // Skenario lama kadang hanya menyimpan nama di sumber dan status perbandingan.
  public FileEvidence(String id, String title, String source, String raw, String station,
      Boolean matches, String signature) {
    super(id, title, source, raw, station);
    String name = readLine(raw, "Name:");
    int slash = source.indexOf('/');
    if (name == null && slash > 0) {
      String candidate = source.substring(0, slash).trim();
      if (candidate.endsWith(".txt")) name = candidate;
    }
    fileName = name;
    extension = extensionOf(fileName);
    if (signature == null || signature.isBlank()) {
      signature = readLine(raw, "Header:");
    }
    this.signature = signature;
    actual = readHash(raw, "SHA-256 aktual:");
    String reference = readHash(raw, "SHA-256 baseline:");
    if (reference == null) {
      reference = readHash(raw, "SHA-256 baseline vendor:");
    }
    baseline = reference;
    if (matches == null) {
      String flag = readLine(raw, "Hash match:");
      if ("TRUE".equals(flag)) matches = true;
      if ("FALSE".equals(flag)) matches = false;
    }
    hashMatches = compare(actual, baseline, matches);
  }

  private static String readLine(String raw, String label) {
    String data = "\n" + raw + "\n";
    int start = data.indexOf("\n" + label);
    if (start < 0) return null;
    start = start + label.length() + 1;
    // Kasus 3 menyimpan hash di baris berikutnya.
    if (label.startsWith("SHA-256")) {
      while (start < data.length() && data.charAt(start) <= ' ') {
        start++;
      }
    }
    if (start == data.length()) return null;
    String value = data.substring(start, data.indexOf('\n', start)).trim();
    if (value.length() == 0) return null;
    return value;
  }

  private static String readHash(String raw, String label) {
    String value = readLine(raw, label);
    if (value == null || !validHash(value)) return null;
    return value;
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
    if (name == null || name.isBlank() || name.length() > 255 || hasControl(name)) {
      throw new IllegalArgumentException("Nama berkas wajib diisi dalam satu baris (maksimal 255 karakter).");
    }
    if (signature != null && (signature.length() > 120 || hasControl(signature))) {
      throw new IllegalArgumentException("Signature harus satu baris (maksimal 120 karakter).");
    }
    if (signature != null) {
      signature = signature.strip();
      if (signature.length() == 0) signature = null;
    }
    return new FileEvidence(id, name.strip(), signature, hash(actual, "aktual"), hash(baseline, "baseline"));
  }

  private static boolean hasControl(String text) {
    for (int i = 0; i < text.length(); i++) {
      char c = text.charAt(i);
      if (c < 32 || c == 127) return true;
    }
    return false;
  }

  private static boolean validHash(String value) {
    if (value.length() != 64) return false;
    for (int i = 0; i < value.length(); i++) {
      char c = value.charAt(i);
      boolean digit = c >= '0' && c <= '9';
      boolean lower = c >= 'a' && c <= 'f';
      boolean upper = c >= 'A' && c <= 'F';
      if (!digit && !lower && !upper) return false;
    }
    return true;
  }

  private static String hash(String value, String label) {
    if (value == null || value.length() == 0) return null;
    if (!validHash(value)) {
      throw new IllegalArgumentException("SHA-256 " + label + " harus tepat 64 karakter heksadesimal.");
    }
    return value;
  }

  private static String extensionOf(String name) {
    if (name == null) return null;
    int dot = name.lastIndexOf('.');
    if (dot < 0 || dot == name.length() - 1) return "";
    return name.substring(dot).toLowerCase();
  }

  private static Boolean compare(String actual, String baseline, Boolean legacy) {
    if (actual == null || baseline == null) return legacy;
    return actual.equalsIgnoreCase(baseline);
  }

  private static String display(String value) {
    return value == null ? "—" : value;
  }

  private String comparison() {
    if (hashMatches == null) return "belum dapat dibandingkan";
    if (hashMatches) return "cocok";
    return "berbeda";
  }

  // PIC Achmad (F4). Penerapan kontrak metadata pada bukti berkas.
  @Override
  public Map<String, String> getMetadata() {
    Map<String, String> fields = new LinkedHashMap<String, String>();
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

  private static boolean wordChar(char c) {
    return Character.isLetterOrDigit(c) || c == '_';
  }

  private String signatureType() {
    if (signature == null) return "";
    String header = signature.toUpperCase();
    if (header.startsWith("PE32") || header.startsWith("4D 5A")) return ".exe";
    // MZ harus berdiri sendiri, misalnya pada "(MZ)".
    for (int i = 0; i < header.length() - 1; i++) {
      if (header.charAt(i) == 'M' && header.charAt(i + 1) == 'Z') {
        boolean left = i == 0 || !wordChar(header.charAt(i - 1));
        boolean right = i + 2 == header.length() || !wordChar(header.charAt(i + 2));
        if (left && right) return ".exe";
      }
    }
    if (header.startsWith("PDF") || header.startsWith("%PDF")) return ".pdf";
    if (header.startsWith("PNG")) return ".png";
    return "";
  }

  // PIC Achmad (F4). Analisis integritas berkas: hash, ekstensi, dan penanda format.
  @Override
  public List<Finding> analyze() {
    List<Finding> results = new ArrayList<Finding>();
    if (getId().equals("permit")) {
      results.add(finding("Cakupan izin", Severity.LOW,
          "Kedua surat berlaku untuk kartu dan terminal berbeda. Cocokkan tiap operasi dengan batas waktunya."));
      return results;
    }
    if (getId().equals("clock")) {
      results.add(finding("Kalibrasi", Severity.LOW,
          "Gunakan selisih dua jam pada satu saat yang sama sebelum menyusun urutan peristiwa."));
      return results;
    }
    String type = signatureType();
    boolean executable = ".exe".equals(extension) || ".bat".equals(extension) || ".ps1".equals(extension);
    boolean mismatch = extension != null && !extension.isEmpty() && !type.isEmpty() && !type.equals(extension);
    boolean different = hashMatches != null && !hashMatches;
    Severity severity = Severity.LOW;
    if (different) {
      severity = Severity.HIGH;
    } else if (executable || mismatch) {
      severity = Severity.MEDIUM;
    }

    String text = getSummary() + ". ";
    if (different) text += "Isi berkas berbeda dari salinan acuan. ";
    if (mismatch) text += "Penanda format menunjukkan " + type + ", tidak sesuai dengan ekstensi " + extension + ". ";
    if (executable) {
      text += "Berkas dengan ekstensi " + extension + " dapat menjalankan perintah. ";
      if (fileName.toLowerCase().endsWith(".pdf" + extension))
        text += "Bagian .pdf pada nama berkas bisa membuatnya terlihat seperti dokumen PDF. ";
    }
    if (executable || mismatch || different)
      text += "Pemeriksaan berkas saja belum membuktikan eksekusi. Periksa riwayat proses di Terminal Log.";
    else if (hashMatches == null)
      text += "Masukkan kedua hash SHA-256 untuk membandingkan isi berkas.";
    else
      text += "Hash cocok dengan salinan acuan. Periksa juga sumber berkas dan kaitannya dengan kasus.";
    results.add(finding("Integritas file", severity, text));
    return results;
  }
}
