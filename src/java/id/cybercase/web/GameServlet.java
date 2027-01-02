package id.cybercase.web;

import com.fasterxml.jackson.databind.JsonNode;
import id.cybercase.domain.*;
import id.cybercase.infra.Json;
import id.cybercase.service.*;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.logging.Level;
import java.util.logging.Logger;

/**
 * HTTP adapter. Domain rules remain in GameSession and CaseEvaluator.
 * PIC Roby (F1), Fijar (F2), Abdul (F3), Achmad (F4), Diertri (F5), dan Edwardo (F6) sesuai bagian masing-masing.
 */
@WebServlet(urlPatterns = "/api/*", loadOnStartup = 1)
public final class GameServlet extends HttpServlet {
  private static final Logger LOG = Logger.getLogger(GameServlet.class.getName());
  private AuthService auth;
  private GameSession game;
  private final Map<String, ArrayDeque<Long>> attempts = new HashMap<>();

  // PIC Roby (F1). Inisialisasi layanan autentikasi dan sesi permainan.
  @Override
  public void init() throws ServletException {
    auth = (AuthService) getServletContext().getAttribute("authService");
    game = (GameSession) getServletContext().getAttribute("gameSession");
    if (auth == null || game == null) {
      throw new ServletException("Service CyberCase belum tersedia.");
    }
  }

  // PIC Roby (F1). Header keamanan HTTP dan pemetaan error API.
  @Override
  protected void service(HttpServletRequest request, HttpServletResponse response)
      throws ServletException, IOException {
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("X-Frame-Options", "DENY");
    response.setHeader("Referrer-Policy", "same-origin");
    response.setHeader(
        "Content-Security-Policy",
        "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src"
            + " 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    response.setHeader("Cache-Control", "no-store");
    try {
      String method = request.getMethod();
      if (!"GET".equals(method) && !"POST".equals(method)) {
        throw new ApiException(405, "Metode tidak didukung.");
      }
      super.service(request, response);
    } catch (ApiException e) {
      json(response, e.getStatus(), Map.of("error", e.getMessage()));
    } catch (IllegalArgumentException e) {
      String message = e.getMessage() == null ? "Input tidak valid." : e.getMessage();
      json(response, 400, Map.of("error", message));
    } catch (RuntimeException e) {
      LOG.log(Level.SEVERE, "Kesalahan saat memproses permintaan", e);
      json(response, 500, Map.of("error", "Terjadi kesalahan server. Periksa terminal lalu coba lagi."));
    }
  }

  @Override
  protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
    String path = path(request);
    // PIC Roby (F1). Health check dan penolakan GET untuk endpoint akun.
    if ("/health".equals(path)) {
      json(response, 200, Map.of("status", "ok"));
      return;
    }
    if ("/login".equals(path) || "/register".equals(path)) {
      throw new ApiException(405, "Gunakan POST.");
    }

    // PIC Roby (F1). Wajib investigator terautentikasi untuk seluruh endpoint berikut.
    Investigator investigator = requireInvestigator(request);
    switch (path) {
      // PIC Fijar (F2). GET /api/state — mengembalikan snapshot progres, misi, posisi, dan kasus aktif.
      case "/state":
        json(response, 200, game.state(investigator));
        break;
      // PIC Achmad (F4). Daftar bukti latihan.
      case "/practice":
        json(response, 200, practice(request, investigator).list());
        break;
      // PIC Edwardo (F6). Unduhan laporan investigasi.
      case "/report":
        downloadReport(request, response, investigator);
        break;
      // PIC Edwardo (F6). Unduhan sertifikat PDF; kelayakan disiapkan PIC Fijar (F2).
      case "/certificate":
        CampaignSummary summary = game.certificate(investigator);
        byte[] pdf = CertificatePdf.render(investigator.getDisplayName(), summary);
        response.setContentType("application/pdf");
        response.setHeader("Content-Disposition",
            "attachment; filename=\"CyberCase-" + summary.certificate() + ".pdf\"");
        response.setContentLength(pdf.length);
        response.getOutputStream().write(pdf);
        break;
      // PIC Roby (F1). Logout hanya menerima POST.
      case "/logout":
      // PIC Fijar (F2). Memulai kasus hanya menerima POST.
      case "/start":
      // PIC Abdul (F3). Simulasi login hanya menerima POST.
      case "/simulate-login":
      // PIC Achmad (F4). Latihan bukti hanya menerima POST.
      case "/practice/inspect":
      case "/practice/analyze":
      // PIC Diertri (F5). Inspeksi dan analisis bukti hanya menerima POST.
      case "/inspect":
      case "/analyze":
      // PIC Fijar (F2). Wawancara hanya menerima POST.
      case "/interview":
      // PIC Diertri (F5). Catatan hanya menerima POST.
      case "/notes":
      // PIC Fijar (F2). Posisi hanya menerima POST.
      case "/position":
      // PIC Diertri (F5). Pengiriman keputusan hanya menerima POST.
      case "/submit":
        throw new ApiException(405, "Gunakan POST.");
      default:
        throw new ApiException(404, "Endpoint tidak ditemukan.");
    }
  }

  @Override
  protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
    // PIC Roby (F1). Validasi origin dan pembacaan JSON permintaan.
    checkOrigin(request);
    JsonNode data = body(request);
    String path = path(request);
    // PIC Roby (F1). Login dan registrasi akun.
    if ("/login".equals(path) || "/register".equals(path)) {
      signIn(request, response, data, "/register".equals(path));
      return;
    }

    // PIC Roby (F1). Wajib investigator terautentikasi untuk endpoint berikut.
    Investigator investigator = requireInvestigator(request);
    Object result;
    switch (path) {
      // PIC Roby (F1). Logout: hapus sesi server dan cookie.
      case "/logout":
        auth.logout(cookie(request));
        HttpSession session = request.getSession(false);
        if (session != null) {
          session.invalidate();
        }
        setCookie(request, response, "", 0);
        result = Map.of("ok", true);
        break;
      // PIC Fijar (F2). POST /api/start — memulai percobaan kasus baru sesuai prasyarat katalog.
      case "/start":
        result = game.start(investigator, field(data, "caseId", 40));
        break;
      // PIC Achmad (F4). Registrasi bukti latihan jaringan dan berkas.
      case "/practice":
        result = EvidenceService.inspect(registerPractice(practice(request, investigator), data));
        break;
      // PIC Achmad (F4). Inspeksi bukti latihan.
      case "/practice/inspect":
        result = EvidenceService.inspect(practice(request, investigator).getPractice()
            .evidence(field(data, "evidenceId", 40)));
        break;
      // PIC Achmad (F4). Analisis bukti latihan.
      case "/practice/analyze":
        result = practice(request, investigator).analyze(field(data, "evidenceId", 40));
        break;
      // PIC Abdul (F3). Simulasi login dan analisis risiko log.
      case "/simulate-login":
        JsonNode failures = data.path("failures");
        if (!failures.isIntegralNumber() || !failures.canConvertToInt()
            || !data.path("success").isBoolean()) {
          throw new ApiException(400, "Masukkan jumlah login gagal dalam bilangan bulat.");
        }
        LogEvidence sample = LogEvidence.simulateLogin(
            field(data, "ip", 15), failures.intValue(), data.get("success").booleanValue());
        Finding resultLog = sample.analyze().get(0);
        result = Map.of("summary", sample.getSummary(), "raw", sample.getRaw(),
            "severity", resultLog.getSeverity(), "explanation", resultLog.getExplanation());
        break;
      // PIC Diertri (F5). Inspeksi bukti pada kasus aktif.
      case "/inspect":
        result = game.inspect(investigator, field(data, "evidenceId", 40));
        break;
      // PIC Diertri (F5). Analisis bukti dan indikator.
      case "/analyze":
        result = game.analyze(investigator, field(data, "evidenceId", 40), indicators(data), requestedRun(data));
        break;
      // PIC Fijar (F2). POST /api/talk — mengajukan pertanyaan dialog ke NPC dengan pengecekan revisi papan.
      case "/talk":
        result = game.edit(
            investigator,
            data.path("runId").asLong(-1),
            data.path("revision").asInt(-1),
            field(data, "npc", 30),
            field(data, "question", 40),
            null,
            null);
        break;
      // PIC Diertri (F5). Pengelolaan papan investigasi.
      case "/board":
        JsonNode points=data.path("positions"), edges=data.path("links");
        if(!points.isObject() || !edges.isArray()) throw new ApiException(400,"Papan tidak valid.");
        Map<String,CaseDesk.Point> positions=new LinkedHashMap<>();
        for(var it=points.fields();it.hasNext();) {
          var entry=it.next();
          var x=entry.getValue().path("x"); var y=entry.getValue().path("y");
          if(!x.isInt()||!y.isInt()) throw new ApiException(400,"Koordinat tidak valid.");
          positions.put(entry.getKey(),new CaseDesk.Point(x.intValue(),y.intValue()));
        }
        List<CaseDesk.Link> links=new ArrayList<>();
        for(JsonNode edge:edges) {
          if(!edge.path("cite").isBoolean()) throw new ApiException(400,"Rujukan tidak valid.");
          links.add(new CaseDesk.Link(field(edge,"from",50),field(edge,"to",50),
              field(edge,"kind",30),edge.get("cite").booleanValue()));
        }
        result=game.edit(investigator,data.path("runId").asLong(-1),data.path("revision").asInt(-1),
            null,null,positions,links);
        break;
      // PIC Fijar (F2). POST /api/interview — wawancara langsung dengan NPC utama kasus aktif.
      case "/interview":
        result = game.interview(investigator, field(data, "npc", 30));
        break;
      // PIC Diertri (F5). Catatan investigator.
      case "/notes":
        result = game.notes(investigator, field(data, "notes", 4000), requestedRun(data));
        break;
      // PIC Fijar (F2). POST /api/position — validasi dan simpan koordinat (x, y) investigator di peta kantor.
      case "/position":
        if (!data.path("x").isNumber() || !data.path("y").isNumber()) {
          throw new ApiException(400, "Posisi tidak valid.");
        }
        game.position(investigator, data.path("x").asDouble(), data.path("y").asDouble());
        result = Map.of("ok", true);
        break;
      // PIC Diertri (F5). Validasi dan pengiriman keputusan investigasi.
      case "/submit":
        result = submit(investigator, data);
        break;
      // PIC Fijar (F2). State hanya menerima GET.
      case "/state":
      // PIC Edwardo (F6). Laporan hanya menerima GET.
      case "/report":
        throw new ApiException(405, "Gunakan GET.");
      default:
        throw new ApiException(404, "Endpoint tidak ditemukan.");
    }
    json(response, 200, result);
  }

  // PIC Roby (F1). Pembacaan path endpoint API.
  private String path(HttpServletRequest request) {
    return request.getPathInfo() == null ? "" : request.getPathInfo();
  }

  // PIC Achmad (F4). Penyimpanan layanan latihan per sesi HTTP.
  private EvidenceService practice(HttpServletRequest request, Investigator investigator) {
    HttpSession session = request.getSession(false);
    if (session == null || !Long.valueOf(investigator.getId()).equals(session.getAttribute("investigatorId")))
      throw new ApiException(401, "Sesi latihan berakhir.");
    synchronized (session) {
      EvidenceService service = (EvidenceService) session.getAttribute("practice");
      if (service == null) {
        service = new EvidenceService(investigator.getId());
        session.setAttribute("practice", service);
      }
      return service;
    }
  }

  // PIC Achmad (F4). Registrasi bukti latihan jaringan atau berkas.
  private Evidence registerPractice(EvidenceService service, JsonNode data) {
    switch (field(data, "station", 20)) {
      case "network":
        if (!data.path("approved").isBoolean())
          throw new ApiException(400, "Pilih status tujuan.");
        return service.registerNetwork(input(data, "sourceIp"), input(data, "destinationIp"),
            input(data, "destinationPort"), input(data, "bytes"), data.get("approved").booleanValue());
      case "files":
        return service.registerFile(input(data, "fileName"), input(data, "signature"),
            input(data, "actual"), input(data, "baseline"));
      default:
        throw new ApiException(400, "Pilih Terminal Jaringan atau Meja Berkas.");
    }
  }

  // Form mengirim angka sebagai teks agar nilai long tidak dibulatkan oleh JavaScript.
  // PIC Roby (F1). Pembacaan input JSON.
  private String input(JsonNode data, String key) {
    JsonNode value = data.get(key);
    if (value == null || value.isNull()) return "";
    if (!value.isTextual() && !(value.isIntegralNumber() && (key.equals("destinationPort") || key.equals("bytes"))))
      throw new ApiException(400, "Format " + key + " tidak valid.");
    return value.asText();
  }

  // PIC Roby (F1). Pembacaan daftar indikator JSON.
  private Set<String> indicators(JsonNode data) {
    JsonNode values = data.get("indicators");
    if (values == null) return Set.of();
    if (!values.isArray() || values.size() > 6)
      throw new ApiException(400, "Daftar indikator tidak valid.");
    Set<String> selected = new LinkedHashSet<>();
    for (JsonNode value : values) selected.add(value.asText());
    return selected;
  }

  // PIC Roby (F1). Login/registrasi, pembatasan percobaan, pembuatan sesi, dan cookie.
  private void signIn(
      HttpServletRequest request, HttpServletResponse response, JsonNode data, boolean register)
      throws IOException {
    throttle(request);
    String username = field(data, "username", 24).trim();
    String password = field(data, "password", 128);
    Investigator investigator;
    if (register) {
      String displayName = field(data, "displayName", 40).trim();
      investigator = auth.register(username, displayName, password);
    } else {
      investigator = auth.authenticate(username, password);
    }
    String token = auth.createSession(investigator);
    HttpSession previous = request.getSession(false);
    if (previous != null) {
      previous.invalidate();
    }
    HttpSession session = request.getSession(true);
    bindSession(session, investigator);
    setCookie(request, response, token, 604800);
    json(response, 200, game.state(investigator));
  }

  // PIC Roby (F1). Validasi token sesi dan pengikatan sesi HTTP ke investigator.
  private Investigator requireInvestigator(HttpServletRequest request) {
    Investigator investigator = auth.require(cookie(request));
    HttpSession session = request.getSession(true);
    Object boundId = session.getAttribute("investigatorId");
    if (boundId != null && !boundId.equals(investigator.getId())) {
      session.invalidate();
      session = request.getSession(true);
    }
    bindSession(session, investigator);
    return investigator;
  }

  // PIC Roby (F1). Mengikat ID investigator ke HttpSession.
  private void bindSession(HttpSession session, Investigator investigator) {
    session.setAttribute("investigatorId", investigator.getId());
    session.setMaxInactiveInterval(7 * 24 * 60 * 60);
  }

  // Klien sebelum versi ini belum mengirim runId saat menyimpan catatan.
  // PIC Roby (F1). Pembacaan dan validasi runId JSON.
  private static Long requestedRun(JsonNode data) {
    if (!data.has("runId")) return null;
    JsonNode id = data.get("runId");
    if (!id.isIntegralNumber() || !id.canConvertToLong() || id.longValue() <= 0)
      throw new ApiException(400, "Nomor percobaan tidak valid.");
    return id.longValue();
  }

  // PIC Diertri (F5). Validasi keputusan, alasan, dan rujukan bukti untuk /submit.
  private Map<String, Object> submit(Investigator investigator, JsonNode data) {
    Verdict verdict;
    try {
      verdict = Verdict.valueOf(field(data, "verdict", 40));
    } catch (IllegalArgumentException e) {
      throw new ApiException(400, "Keputusan tidak valid.");
    }
    JsonNode references = data.path("citations");
    if (!references.isArray()) {
      throw new ApiException(400, "Rujukan bukti tidak valid.");
    }
    Set<String> citations = new HashSet<>();
    for (JsonNode reference : references) {
      if(!reference.isTextual()||!citations.add(reference.asText())) throw new ApiException(400,"Rujukan tidak valid.");
    }
    return game.submit(investigator, verdict, field(data, "reason", 2000), citations, data.path("action").asText(""),
        data.path("runId").asLong(-1),data.path("revision").asInt(-1));
  }

  // PIC Edwardo (F6). Pengiriman laporan TXT untuk diunduh.
  private void downloadReport(
      HttpServletRequest request, HttpServletResponse response, Investigator investigator)
      throws IOException {
    long id;
    try {
      id = Long.parseLong(request.getParameter("id"));
    } catch (NumberFormatException e) {
      throw new ApiException(400, "ID laporan tidak valid.");
    }
    String report = game.report(investigator, id);
    response.setHeader("Content-Disposition", "attachment; filename=cybercase-run-" + id + ".txt");
    send(response, 200, "text/plain; charset=utf-8", report.getBytes(StandardCharsets.UTF_8));
  }

  // PIC Roby (F1). Validasi origin dan tipe konten JSON.
  private void checkOrigin(HttpServletRequest req) {
    String contentType = req.getContentType();
    if (contentType == null || !contentType.toLowerCase(Locale.ROOT).startsWith("application/json"))
      throw new ApiException(415, "Gunakan application/json.");
    String origin = req.getHeader("Origin"), host = req.getHeader("Host");
    if (origin != null && !origin.equals("http://" + host) && !origin.equals("https://" + host))
      throw new ApiException(403, "Origin tidak diizinkan.");
    if ("cross-site".equals(req.getHeader("Sec-Fetch-Site")))
      throw new ApiException(403, "Permintaan lintas situs ditolak.");
  }

  // PIC Roby (F1). Pembatasan laju percobaan login per alamat IP.
  private synchronized void throttle(HttpServletRequest req) {
    long now = System.currentTimeMillis();
    String ip = req.getRemoteAddr();
    attempts
        .entrySet()
        .removeIf(e -> e.getValue().isEmpty() || e.getValue().getLast() < now - 60000);
    ArrayDeque<Long> q = attempts.computeIfAbsent(ip, k -> new ArrayDeque<>());
    while (!q.isEmpty() && q.peek() < now - 60000) q.remove();
    if (q.size() >= 20) throw new ApiException(429, "Terlalu banyak percobaan. Tunggu satu menit.");
    q.add(now);
  }

  // PIC Roby (F1). Pembacaan dan validasi body JSON.
  private JsonNode body(HttpServletRequest req) throws IOException {
    byte[] bytes = req.getInputStream().readNBytes(20001);
    if (bytes.length > 20000) throw new ApiException(413, "Data terlalu besar.");
    JsonNode node = Json.read(new String(bytes, StandardCharsets.UTF_8));
    if (node == null || !node.isObject()) throw new ApiException(400, "JSON harus berupa objek.");
    return node;
  }

  // PIC Roby (F1). Pembacaan field teks JSON dengan batas panjang.
  private String field(JsonNode b, String key, int max) {
    JsonNode n = b.get(key);
    if (n == null || !n.isTextual() || n.asText().length() > max)
      throw new ApiException(400, "Isian " + key + " tidak valid.");
    return n.asText();
  }

  // PIC Roby (F1). Pembacaan cookie sesi cybercase_session.
  static String cookie(HttpServletRequest req) {
    Cookie[] cookies = req.getCookies();
    if (cookies == null) return null;
    for (Cookie c : cookies) if ("cybercase_session".equals(c.getName())) return c.getValue();
    return null;
  }

  // PIC Roby (F1). Penulisan cookie sesi HttpOnly dan SameSite=Strict.
  private void setCookie(HttpServletRequest request, HttpServletResponse response, String value, int age) {
    String path = request.getContextPath() + "/";
    String secure = request.isSecure() ? "; Secure" : "";
    response.addHeader(
        "Set-Cookie", "cybercase_session=" + value + "; Path=" + path
            + "; HttpOnly; SameSite=Strict; Max-Age=" + age + secure);
  }

  // PIC Roby (F1). Penulisan respons JSON.
  private void json(HttpServletResponse res, int status, Object data) throws IOException {
    send(
        res,
        status,
        "application/json; charset=utf-8",
        Json.write(data).getBytes(StandardCharsets.UTF_8));
  }

  // PIC Roby (F1). Pengiriman respons HTTP.
  private void send(HttpServletResponse res, int status, String type, byte[] data)
      throws IOException {
    res.setStatus(status);
    res.setContentType(type);
    res.setContentLength(data.length);
    res.getOutputStream().write(data);
  }
}
