package id.cybercase.infra;

import com.fasterxml.jackson.databind.JsonNode;
import database.JDBC;
import com.fasterxml.jackson.core.JsonProcessingException;
import id.cybercase.domain.EvaluationResult;
import id.cybercase.domain.Finding;
import id.cybercase.domain.CaseDesk;
import id.cybercase.domain.Investigator;
import id.cybercase.domain.Verdict;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

public final class MariaDBCaseRepository implements CaseRepository {
  private final ThreadLocal<Connection> currentTransaction = new ThreadLocal<>();

  // Konten bawaan sebelum panduan evaluasi. Jangan timpa skenario yang sudah disunting.
  private static final Set<String> ORIGINAL_CASES = Set.of(
      "7f12dfdc61172ef8761a11f82452d859404f7ede89e37406573e71601f61a2fb",
      "74915dcc99642a013788d6af20eed985d080f82936942fcb7ad248d6fd69807c",
      "7b402eec048c333ad1c3f0c366f201df6eece37bdf4c983a21fafd6e2e5743d7",
      "b11cf2e2fd8c9ab9343fe88c07d431e1259fec6ac869c748731ec284c9c2d600",
      "7f40759e4f7304b1f1e2d5da04e16eedf39c237c23e14f3ea53b3b938f2aec39",
      "60b48d1504d46db3d8b45ef564e0b74ed0052a6477b18bbb2fae560f7a4f4a45",
      "fa8065c5b02081770a0d6e5f4e24c70d726213a5c2e5fcdfd77cc296a2a8d991",
      "f70f3a146b0c6b41277bc04190cecafafebdc73420487e89b8590cf5efeace40",
      "3f498da14fe4a5a2c2f99e3887f9f024c8fd57e62097e20f9c877e1a199ee4ab");

  public void seedCases() {
    transaction(() -> {
      // Urutan nol khusus cerita bersambung. Kasus lepas selalu berurutan positif.
      update(resource("/database/insert-case.sql"), STORY, 0,
          Json.write(Map.of("id", STORY, "title", "Akses 02.14", "order", 0)));
      for (JsonNode content : Json.read(resource("/database/seed.json"))) {
        update(
            resource("/database/insert-case.sql"),
            content.path("id").asText(),
            content.path("order").asInt(),
            content.toString());
      }
      return null;
    });
  }

  @Override
  public List<String> listCaseContents() {
    // Gunakan naskah baru saat memuat kasus bawaan lama tanpa mengubah data di MariaDB.
    Map<String, String> defaults = new LinkedHashMap<>();
    for (JsonNode content : Json.read(resource("/database/seed.json"))) {
      defaults.put(content.path("id").asText(), content.toString());
    }
    return query("SELECT id,content_json,SHA2(content_json,256) FROM cases WHERE sort_order>0 ORDER BY sort_order",
        row -> ORIGINAL_CASES.contains(row.getString(3))
            ? defaults.getOrDefault(row.getString(1), row.getString(2))
            : row.getString(2));
  }

  @Override
  public Optional<String> findCaseContent(String caseId) {
    return query("SELECT content_json FROM cases WHERE id=? AND sort_order>0", row -> row.getString(1), caseId)
        .stream()
        .findFirst();
  }

  @Override
  public void saveCaseContent(String caseId, int order, String json) {
    JsonNode content = Json.read(json);
    if (caseId == null
        || STORY.equals(caseId)
        || caseId.isBlank()
        || order < 1
        || content == null
        || !content.isObject()
        || !caseId.equals(content.path("id").asText())
        || order != content.path("order").asInt()) {
      throw new IllegalArgumentException("Data kasus tidak valid.");
    }
    transaction(() -> {
      if (findCaseContent(caseId).isPresent()) {
        update("UPDATE cases SET sort_order=?,content_json=? WHERE id=?", order, json, caseId);
      } else {
        update("INSERT INTO cases(id,sort_order,content_json) VALUES(?,?,?)", caseId, order, json);
      }
      return null;
    });
  }

  @Override
  public boolean deleteCaseContent(String caseId) {
    return update("DELETE FROM cases WHERE id=? AND sort_order>0", caseId) > 0;
  }

  @Override
  public Optional<Credentials> findCredentials(String username) {
    return query(
            "SELECT id,username,display_name,password_hash FROM users WHERE username=?",
            row -> new Credentials(readInvestigator(row), row.getString("password_hash")),
            username)
        .stream()
        .findFirst();
  }

  @Override
  public Investigator createInvestigator(
      String username, String displayName, String passwordHash) {
    return withConnection(connection -> {
      String sql = "INSERT INTO users(username,display_name,password_hash) VALUES(?,?,?)";
      try (PreparedStatement statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
        statement.setString(1, username);
        statement.setString(2, displayName);
        statement.setString(3, passwordHash);
        statement.executeUpdate();
        try (ResultSet keys = statement.getGeneratedKeys()) {
          if (!keys.next()) throw new SQLException("ID investigator tidak tersedia.");
          return new Investigator(keys.getLong(1), username, displayName);
        }
      }
    });
  }

  @Override
  public void deleteExpiredSessions(long now) {
    update("DELETE FROM sessions WHERE expires_at<?", now);
  }

  @Override
  public void saveSession(String tokenHash, long userId, long expiresAt) {
    update(
        "INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)",
        tokenHash,
        userId,
        expiresAt);
  }

  @Override
  public Optional<Investigator> findSessionInvestigator(String tokenHash, long now) {
    return query(
            "SELECT u.id,u.username,u.display_name FROM users u JOIN sessions s ON s.user_id=u.id"
                + " WHERE s.token_hash=? AND s.expires_at>?",
            this::readInvestigator,
            tokenHash,
            now)
        .stream()
        .findFirst();
  }

  @Override
  public void deleteSession(String tokenHash) {
    update("DELETE FROM sessions WHERE token_hash=?", tokenHash);
  }

  @Override
  public Position findPosition(long userId) {
    return query(
            "SELECT x,y FROM users WHERE id=?",
            row -> new Position(row.getDouble(1), row.getDouble(2)),
            userId)
        .stream()
        .findFirst()
        .orElseThrow(() -> new IllegalStateException("Posisi investigator tidak ditemukan."));
  }

  @Override
  public void savePosition(long userId, double x, double y) {
    update("UPDATE users SET x=?,y=? WHERE id=?", x, y, userId);
  }

  private static final String STORY = "sesi-kedua-03";

  // Skor kasus ini adalah titik simpan yang selalu bertambah (termasuk tiap kabel).
  // UPDATE bersyarat melindungi progres jika dua tab menjawab bersamaan.
  public int storyScore(long userId) {
    return query("SELECT best_score FROM progress WHERE user_id=? AND case_id=?",
        row -> row.getInt(1), userId, STORY).stream().findFirst().orElse(0);
  }

  public boolean advanceStory(long userId, int expected, int next) {
    return transaction(() -> {
      update("INSERT INTO progress(user_id,case_id,best_score) VALUES(?,?,0)"
          + " ON DUPLICATE KEY UPDATE user_id=user_id", userId, STORY);
      return update("UPDATE progress SET best_score=? WHERE user_id=? AND case_id=? AND best_score=?",
          next, userId, STORY, expected) == 1;
    });
  }

  @Override
  public Map<String, Integer> findBestScores(long userId) {
    Map<String, Integer> scores = new LinkedHashMap<>();
    for (Map.Entry<String, Integer> entry :
        query(
            "SELECT case_id,best_score FROM progress WHERE user_id=? AND case_id<>?",
            row -> Map.entry(row.getString("case_id"), row.getInt("best_score")),
            userId, STORY)) {
      scores.put(entry.getKey(), entry.getValue());
    }
    return scores;
  }

  @Override
  public Optional<Run> findActiveRun(long userId) {
    return query(
            "SELECT id,case_id,notes,verdict,reason,score,citations_json,completed_at"
                + " FROM investigations WHERE user_id=? AND status='ACTIVE'",
            this::readRun,
            userId)
        .stream()
        .findFirst();
  }

  @Override
  public Optional<Run> findClosedRun(long runId, long userId) {
    return query(
            "SELECT id,case_id,notes,verdict,reason,score,citations_json,completed_at"
                + " FROM investigations WHERE id=? AND user_id=? AND status='CLOSED'",
            this::readRun,
            runId,
            userId)
        .stream()
        .findFirst();
  }

  @Override
  public List<RunSummary> listRecentClosedRuns(long userId) {
    return query(
        "SELECT id,case_id,score,completed_at FROM investigations WHERE user_id=? AND"
            + " status='CLOSED' ORDER BY id DESC LIMIT 30",
        row ->
            new RunSummary(
                row.getLong("id"),
                row.getString("case_id"),
                row.getInt("score"),
                row.getString("completed_at")),
        userId);
  }

  @Override
  public List<CampaignFact> campaignFacts(long userId) {
    return query(
        """
        SELECT i.id, i.case_id, i.score, i.completed_at, f.evidence_id, n.npc_id,
               JSON_LENGTH(i.citations_json) AS cited,
               JSON_VALUE(i.feedback_json, '$.breakdown[4].points') AS rationale,
               JSON_VALUE(i.feedback_json, '$.correctVerdict') AS correct
        FROM investigations i
        LEFT JOIN findings f ON f.run_id=i.id
        LEFT JOIN interviews n ON n.run_id=i.id
        WHERE i.user_id=?
        ORDER BY i.id
        """,
        row -> new CampaignFact(row.getLong("id"), row.getString("case_id"),
            row.getInt("score"), row.getString("completed_at"), row.getString("evidence_id"),
            row.getString("npc_id"), row.getInt("cited"), row.getInt("rationale"),
            "1".equals(row.getString("correct")) || "true".equals(row.getString("correct"))),
        userId);
  }

  @Override
  public void createRun(long userId, String caseId) {
    update("INSERT INTO investigations(user_id,case_id) VALUES(?,?)", userId, caseId);
  }

  @Override
  public List<Finding> listFindings(long runId) {
    return query(
        "SELECT finding_json FROM findings WHERE run_id=?",
        row -> {
          try {
            return Json.MAPPER.readValue(row.getString("finding_json"), Finding.class);
          } catch (JsonProcessingException e) {
            throw new IllegalStateException("Data temuan tersimpan tidak valid.", e);
          }
        },
        runId);
  }

  @Override
  public void saveFinding(long runId, Finding finding) {
    update(
        "INSERT INTO findings(run_id,evidence_id,finding_json) VALUES(?,?,?)"
            + " ON DUPLICATE KEY UPDATE run_id=run_id",
        runId,
        finding.getEvidenceId(),
        Json.write(finding));
  }

  @Override
  public boolean hasInterview(long runId, String npcId) {
    return !query(
            "SELECT 1 FROM interviews WHERE run_id=? AND npc_id=?",
            row -> row.getInt(1),
            runId,
            npcId)
        .isEmpty();
  }

  @Override
  public void saveInterview(long runId, String npcId) {
    update("INSERT INTO interviews(run_id,npc_id) VALUES(?,?) ON DUPLICATE KEY UPDATE run_id=run_id", runId, npcId);
  }

  @Override
  public void saveNotes(long runId, String notes) {
    update("UPDATE investigations SET notes=? WHERE id=?", notes, runId);
  }

  @Override
  public CaseDesk desk(long runId, long userId) {
    return query("SELECT JSON_EXTRACT(feedback_json,'$.desk') FROM investigations WHERE id=? AND user_id=?",
        row -> row.getString(1)==null ? new CaseDesk() :
            Json.MAPPER.convertValue(Json.read(row.getString(1)), CaseDesk.class),runId,userId)
        .stream().findFirst().orElseThrow(() -> new IllegalArgumentException("Percobaan tidak tersedia."));
  }

  @Override
  public Set<String> awards(long userId) {
    var all=new java.util.LinkedHashSet<String>();
    for(String value:query("SELECT JSON_EXTRACT(feedback_json,'$.desk.awards') FROM investigations"
        +" WHERE user_id=? AND feedback_json IS NOT NULL", row -> row.getString(1), userId))
      if(value!=null) for(JsonNode item:Json.read(value)) all.add(item.asText());
    return all;
  }

  @Override
  public void saveDesk(long runId, long userId, CaseDesk desk) {
    int changed=update("UPDATE investigations SET feedback_json=JSON_SET(COALESCE(feedback_json,'{}'),"
        +"'$.desk',JSON_EXTRACT(?,'$')) WHERE id=? AND user_id=? AND status='ACTIVE'",
        Json.write(desk),runId,userId);
    if(changed!=1) throw new IllegalStateException("Percobaan sudah ditutup.");
  }

  @Override
  public void closeRun(
      long runId, Verdict verdict, String reason, EvaluationResult result, Set<String> citations) {
    update(
        "UPDATE investigations SET status='CLOSED',verdict=?,reason=?,score=?,feedback_json=JSON_MERGE_PATCH(COALESCE(feedback_json,'{}'),?),"
            + "citations_json=?,completed_at=UTC_TIMESTAMP() WHERE id=?",
        verdict.name(),
        reason,
        result.getScore(),
        Json.write(result),
        Json.write(citations),
        runId);
  }

  @Override
  public void saveBestScore(long userId, String caseId, int score) {
    update(
        "INSERT INTO progress(user_id,case_id,best_score) VALUES(?,?,?)"
            + " ON DUPLICATE KEY UPDATE best_score=GREATEST(best_score,VALUES(best_score))",
        userId,
        caseId,
        score);
  }

  @Override
  public Optional<String> findReport(long runId) {
    return query("SELECT report_text FROM reports WHERE run_id=?", row -> row.getString(1), runId)
        .stream()
        .findFirst();
  }

  @Override
  public void saveReport(long runId, String reportText) {
    update("INSERT INTO reports(run_id,report_text) VALUES(?,?) ON DUPLICATE KEY UPDATE run_id=run_id", runId, reportText);
  }

  private Investigator readInvestigator(ResultSet row) throws SQLException {
    return new Investigator(
        row.getLong("id"), row.getString("username"), row.getString("display_name"));
  }

  private Run readRun(ResultSet row) throws SQLException {
    String verdict = row.getString("verdict");
    return new Run(
        row.getLong("id"),
        row.getString("case_id"),
        row.getString("notes"),
        verdict == null ? null : Verdict.valueOf(verdict),
        row.getString("reason"),
        row.getInt("score"),
        row.getString("citations_json"),
        row.getString("completed_at"));
  }

  private static String resource(String path) {
    try (InputStream input = MariaDBCaseRepository.class.getResourceAsStream(path)) {
      if (input == null) throw new IllegalStateException("Resource tidak ditemukan: " + path);
      return new String(input.readAllBytes(), StandardCharsets.UTF_8);
    } catch (IOException e) {
      throw new IllegalStateException("Gagal membaca resource: " + path, e);
    }
  }

  private <T> List<T> query(String sql, RowMapper<T> mapper, Object... args) {
    return withConnection(connection -> {
      try (PreparedStatement statement = connection.prepareStatement(sql)) {
        bind(statement, args);
        try (ResultSet rows = statement.executeQuery()) {
          List<T> result = new ArrayList<>();
          while (rows.next()) result.add(mapper.read(rows));
          return result;
        }
      }
    });
  }

  private int update(String sql, Object... args) {
    return withConnection(connection -> {
      try (PreparedStatement statement = connection.prepareStatement(sql)) {
        bind(statement, args);
        return statement.executeUpdate();
      }
    });
  }

  private void bind(PreparedStatement statement, Object[] args) throws SQLException {
    for (int i = 0; i < args.length; i++) statement.setObject(i + 1, args[i]);
  }

  private <T> T withConnection(SqlWork<T> work) {
    Connection active = currentTransaction.get();
    try {
      if (active != null) return work.run(active);
      try (Connection connection = JDBC.getConnection()) {
        return work.run(connection);
      }
    } catch (SQLException e) {
      throw new IllegalStateException("Operasi database CyberCase gagal.", e);
    }
  }

  @Override
  public synchronized <T> T transaction(Work<T> work) {
    if (currentTransaction.get() != null) {
      throw new IllegalStateException("Transaksi bersarang tidak didukung.");
    }
    try (Connection connection = JDBC.getConnection()) {
      connection.setAutoCommit(false);
      currentTransaction.set(connection);
      try {
        T result = work.run();
        connection.commit();
        return result;
      } catch (SQLException | RuntimeException | Error e) {
        try {
          connection.rollback();
        } catch (SQLException rollbackError) {
          e.addSuppressed(rollbackError);
        }
        throw e;
      } finally {
        currentTransaction.remove();
      }
    } catch (SQLException e) {
      throw new IllegalStateException("Transaksi database CyberCase gagal.", e);
    }
  }

  @FunctionalInterface
  private interface SqlWork<T> {
    T run(Connection connection) throws SQLException;
  }

  @FunctionalInterface
  private interface RowMapper<T> {
    T read(ResultSet row) throws SQLException;
  }
}
