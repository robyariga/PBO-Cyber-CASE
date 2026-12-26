package id.cybercase.domain;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

public final class NetworkEvidence extends Evidence {
  private static final String OCTET = "(?:0|[1-9][0-9]?|1[0-9]{2}|2[0-4][0-9]|25[0-5])";
  private static final Pattern IPV4 = Pattern.compile(OCTET + "(?:\\." + OCTET + "){3}");
  private final String sourceIp, destinationIp;
  private final Integer destinationPort;
  private final Long bytesSent;
  private final Boolean approvedDestination, payloadAvailable;

  /** Salinan skenario lama tetap dapat dibuka walau metadata tidak lengkap. */
  public NetworkEvidence(
      String id, String title, String source, String raw, String station, Long bytes, Boolean approved) {
    super(id, title, source, raw, station);
    sourceIp = extract(raw, "(?<!\\S)src=(" + IPV4 + ")(?!\\S)");
    destinationIp = extract(raw, "(?<!\\S)dst=(" + IPV4 + ")(?=[:\\s]|$)");
    Long port = decimal(extract(raw, "(?<!\\S)dst=\\S+:([0-9]{1,5})(?!\\S)"));
    destinationPort = port != null && validPort(port) ? port.intValue() : null;
    bytesSent = bytes != null ? bytes : decimal(extract(raw, "(?<!\\S)bytes_sent=([0-9]+)(?!\\S)"));
    approvedDestination = approved != null ? approved
        : status(raw, "Destination registry", "APPROVED", "UNREGISTERED");
    payloadAvailable = status(raw, "Payload capture", "AVAILABLE", "NONE");
  }

  public NetworkEvidence(String id, String title, String source, String raw, String station,
      long bytes, boolean approved) {
    this(id, title, source, raw, station, Long.valueOf(bytes), Boolean.valueOf(approved));
  }

  private NetworkEvidence(String id, String src, String dst, int port, long bytes, boolean approved) {
    super(id, "Koneksi ke " + dst + ":" + port, "Terminal Jaringan / latihan",
        "src=" + src + " dst=" + dst + ":" + port + "\nbytes_sent=" + bytes
            + " approved=" + approved + "\nPayload capture: NONE", "network");
    sourceIp = src;
    destinationIp = dst;
    destinationPort = port;
    bytesSent = bytes;
    approvedDestination = approved;
    payloadAvailable = false;
  }

  public static NetworkEvidence practice(String id, String src, String dst, String port,
      String bytes, boolean approved) {
    if (src == null || !IPV4.matcher(src).matches())
      throw new IllegalArgumentException("IPv4 sumber harus terdiri dari empat oktet desimal 0–255.");
    if (dst == null || !IPV4.matcher(dst).matches())
      throw new IllegalArgumentException("IPv4 tujuan harus terdiri dari empat oktet desimal 0–255.");
    Long number = decimal(port);
    if (number == null || !validPort(number))
      throw new IllegalArgumentException("Port tujuan harus bilangan bulat 1–65535.");
    Long volume = decimal(bytes);
    if (volume == null)
      throw new IllegalArgumentException("Byte terkirim harus bilangan bulat 0–9223372036854775807.");
    return new NetworkEvidence(id, src, dst, number.intValue(), volume, approved);
  }

  private static boolean validPort(long port) {
    return port >= 1 && port <= 65535;
  }

  private static Long decimal(String value) {
    if (value == null || !value.matches("[0-9]+")) return null;
    try {
      return Long.valueOf(value);
    } catch (NumberFormatException overflow) {
      return null;
    }
  }

  private static String extract(String raw, String regex) {
    var match = Pattern.compile(regex).matcher(raw);
    return match.find() ? match.group(1) : null;
  }

  private static Boolean status(String raw, String label, String yes, String no) {
    String value = extract(raw, "(?m)^" + label + ":\\h*(\\w+)\\h*$");
    if (yes.equals(value)) return true;
    if (no.equals(value)) return false;
    return null;
  }

  private String destinationStatus() {
    return approvedDestination == null ? "belum diketahui"
        : approvedDestination ? "terdaftar" : "tidak terdaftar";
  }

  @Override
  public Map<String, String> getMetadata() {
    Map<String, String> fields = new LinkedHashMap<>();
    fields.put("IP sumber", sourceIp);
    fields.put("IP tujuan", destinationIp);
    fields.put("Port tujuan", destinationPort == null ? null : destinationPort.toString());
    fields.put("Byte terkirim", bytesSent == null ? null : bytesSent.toString());
    fields.put("Status tujuan", destinationStatus());
    fields.put("Payload", payloadAvailable == null ? "belum diketahui"
        : payloadAvailable ? "tersedia" : "tidak tersedia");
    return fields;
  }

  @Override
  public String getSummary() {
    String direction = sourceIp == null && destinationIp == null ? getTitle()
        : (sourceIp == null ? "?" : sourceIp) + " → " + (destinationIp == null ? "?" : destinationIp);
    return direction + (destinationPort == null ? "" : ":" + destinationPort)
        + (bytesSent == null ? "" : " / " + bytesSent + " byte") + " / tujuan " + destinationStatus();
  }

  @Override
  public List<Finding> analyze() {
    boolean unregistered = Boolean.FALSE.equals(approvedDestination);
    boolean large = bytesSent != null && bytesSent > 100_000_000;
    boolean reviewPort = Integer.valueOf(4444).equals(destinationPort);
    Severity severity = unregistered && large ? Severity.HIGH
        : unregistered || reviewPort ? Severity.MEDIUM : Severity.LOW;
    String text = getSummary() + ". ";
    if (large) text += "Volume melampaui 100.000.000 byte. ";
    if (unregistered) text += "Tujuan perlu diverifikasi terhadap daftar izin. ";
    if (reviewPort) text += "Port 4444 ditandai oleh aturan latihan; verifikasi layanan yang diizinkan. ";
    if (Boolean.FALSE.equals(payloadAvailable)) text += "Payload tidak tersedia. ";
    text += "Metadata saja belum membuktikan isi transfer atau kebocoran. Periksa izin dan log proxy.";
    return List.of(finding("Lalu lintas jaringan", severity, text));
  }
}
