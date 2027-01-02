package id.cybercase.domain;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** PIC Achmad (F4). Bukti lalu lintas jaringan: validasi metadata, latihan, dan analisis risiko. */
public final class NetworkEvidence extends Evidence {
  private final String sourceIp, destinationIp;
  private final Integer destinationPort;
  private final Long bytesSent;
  private final Boolean approvedDestination, payloadAvailable;

  // Data kasus lama boleh tidak lengkap. Nilai yang tidak tercatat tetap null.
  public NetworkEvidence(String id, String title, String source, String raw, String station,
      Long bytes, Boolean approved) {
    super(id, title, source, raw, station);
    String data = " " + raw.replace('\n', ' ').replace('\r', ' ').replace('\t', ' ') + " ";
    String src = readValue(data, "src=");
    String dst = readValue(data, "dst=");
    Integer port = null;
    if (dst != null && dst.contains(":")) {
      int colon = dst.indexOf(':');
      String number = dst.substring(colon + 1);
      if (number.length() <= 5) {
        port = readPort(number);
      }
      dst = dst.substring(0, colon);
    }
    sourceIp = validIp(src) ? src : null;
    destinationIp = validIp(dst) ? dst : null;
    destinationPort = port;
    if (bytes == null) {
      bytes = decimal(readValue(data, "bytes_sent="));
    }
    bytesSent = bytes;
    if (approved == null) {
      approved = status(raw, "Destination registry:", "APPROVED", "UNREGISTERED");
    }
    approvedDestination = approved;
    payloadAvailable = status(raw, "Payload capture:", "AVAILABLE", "NONE");
  }

  public NetworkEvidence(String id, String title, String source, String raw, String station,
      long bytes, boolean approved) {
    this(id, title, source, raw, station, Long.valueOf(bytes), Boolean.valueOf(approved));
  }

  private static String readValue(String data, String label) {
    int start = data.indexOf(" " + label);
    if (start < 0) return null;
    start = start + label.length() + 1;
    return data.substring(start, data.indexOf(' ', start));
  }

  private static Boolean status(String raw, String label, String yes, String no) {
    String data = "\n" + raw + "\n";
    int start = data.indexOf("\n" + label);
    if (start < 0) return null;
    start = start + label.length() + 1;
    String value = data.substring(start, data.indexOf('\n', start)).trim();
    if (value.equals(yes)) return true;
    if (value.equals(no)) return false;
    return null;
  }

  // IPv4 terdiri dari empat angka 0 sampai 255 tanpa nol tambahan di depan.
  private static boolean validIp(String ip) {
    if (ip == null || ip.length() < 7 || ip.length() > 15) return false;
    int parts = 0;
    int start = 0;
    for (int i = 0; i <= ip.length(); i++) {
      if (i == ip.length() || ip.charAt(i) == '.') {
        String part = ip.substring(start, i);
        if (part.length() > 1 && part.charAt(0) == '0') return false;
        Long value = decimal(part);
        if (value == null || value > 255) return false;
        parts++;
        start = i + 1;
      }
    }
    return parts == 4;
  }

  private static Long decimal(String value) {
    if (value == null || value.length() == 0) return null;
    for (int i = 0; i < value.length(); i++) {
      char digit = value.charAt(i);
      if (digit < '0' || digit > '9') return null;
    }
    try {
      return Long.parseLong(value);
    } catch (NumberFormatException e) {
      return null;
    }
  }

  private static Integer readPort(String value) {
    Long port = decimal(value);
    if (port == null || port < 1 || port > 65535) return null;
    return port.intValue();
  }

  // PIC Achmad (F4). Membuat bukti latihan jaringan dengan validasi metadata.
  public static NetworkEvidence practice(String id, String src, String dst, String port,
      String bytes, boolean approved) {
    if (!validIp(src)) {
      throw new IllegalArgumentException("IPv4 sumber harus terdiri dari empat oktet desimal 0–255.");
    }
    if (!validIp(dst)) {
      throw new IllegalArgumentException("IPv4 tujuan harus terdiri dari empat oktet desimal 0–255.");
    }
    Integer number = readPort(port);
    if (number == null) {
      throw new IllegalArgumentException("Port tujuan harus bilangan bulat 1–65535.");
    }
    Long volume = decimal(bytes);
    if (volume == null) {
      throw new IllegalArgumentException("Byte terkirim harus bilangan bulat 0–9223372036854775807.");
    }
    String title = "Koneksi ke " + dst + ":" + number;
    String raw = "src=" + src + " dst=" + dst + ":" + number + "\nbytes_sent=" + volume
        + " approved=" + approved + "\nPayload capture: NONE";
    return new NetworkEvidence(id, title, "Terminal Jaringan / latihan", raw, "network",
        volume.longValue(), approved);
  }

  private String destinationStatus() {
    if (approvedDestination == null) return "belum diketahui";
    if (approvedDestination) return "terdaftar";
    return "tidak terdaftar";
  }

  // PIC Achmad (F4). Penerapan kontrak metadata pada bukti jaringan.
  @Override
  public Map<String, String> getMetadata() {
    Map<String, String> fields = new LinkedHashMap<String, String>();
    fields.put("IP sumber", sourceIp);
    fields.put("IP tujuan", destinationIp);
    fields.put("Port tujuan", destinationPort == null ? null : destinationPort.toString());
    fields.put("Byte terkirim", bytesSent == null ? null : bytesSent.toString());
    fields.put("Status tujuan", destinationStatus());
    String payload = "belum diketahui";
    if (payloadAvailable != null) {
      payload = payloadAvailable ? "tersedia" : "tidak tersedia";
    }
    fields.put("Payload", payload);
    return fields;
  }

  @Override
  public String getSummary() {
    String summary = getTitle();
    if (sourceIp != null || destinationIp != null) {
      String from = sourceIp == null ? "?" : sourceIp;
      String to = destinationIp == null ? "?" : destinationIp;
      summary = from + " → " + to;
    }
    if (destinationPort != null) summary += ":" + destinationPort;
    if (bytesSent != null) summary += " / " + bytesSent + " byte";
    return summary + " / tujuan " + destinationStatus();
  }

  // PIC Achmad (F4). Analisis risiko lalu lintas jaringan berdasarkan tujuan, volume, dan port.
  @Override
  public List<Finding> analyze() {
    boolean unregistered = approvedDestination != null && !approvedDestination;
    boolean large = bytesSent != null && bytesSent > 100000000;
    boolean reviewPort = destinationPort != null && destinationPort == 4444;
    Severity severity = Severity.LOW;
    if (unregistered && large) {
      severity = Severity.HIGH;
    } else if (unregistered || reviewPort) {
      severity = Severity.MEDIUM;
    }

    String text = getSummary() + ". ";
    if (large) text += "Jumlah data yang dikirim melebihi 100 MB. ";
    if (unregistered) text += "Periksa apakah ada izin khusus untuk tujuan ini. ";
    if (reviewPort) text += "Port 4444 perlu diperiksa. Pastikan layanan yang memakai port ini diizinkan. ";
    if (payloadAvailable != null && !payloadAvailable) text += "Isi transfer (payload) tidak terekam. ";
    text += "Informasi koneksi saja belum membuktikan adanya kebocoran data.";
    List<Finding> results = new ArrayList<Finding>();
    results.add(finding("Lalu lintas jaringan", severity, text));
    return results;
  }
}
