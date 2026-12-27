package id.cybercase.cli;

import id.cybercase.infra.Json;
import java.nio.file.Path;
import java.sql.*;
import java.util.*;

final class SQLiteCaseRepository implements CaseRepository, AutoCloseable {
  private final Connection db;

  SQLiteCaseRepository(Path path) throws SQLException {
    db = DriverManager.getConnection("jdbc:sqlite:" + path.toAbsolutePath());
    try (var s = db.createStatement()) {
      s.execute("CREATE TABLE IF NOT EXISTS investigator (username TEXT PRIMARY KEY, verifier TEXT NOT NULL)");
      s.execute("CREATE TABLE IF NOT EXISTS cases (id TEXT PRIMARY KEY, snapshot TEXT NOT NULL)");
    }
  }

  String verifier() throws SQLException {
    try (var s = db.createStatement();
        var rows = s.executeQuery("SELECT verifier FROM investigator WHERE username='demo'")) {
      return rows.next() ? rows.getString(1) : null;
    }
  }

  void register(String verifier) throws SQLException {
    try (var s = db.prepareStatement("INSERT INTO investigator VALUES ('demo', ?)")) {
      s.setString(1, verifier);
      s.executeUpdate();
    }
  }

  @Override public List<CaseService> list() throws Exception {
    List<CaseService> rows = new ArrayList<>();
    try (var s = db.createStatement();
        var result = s.executeQuery("SELECT snapshot FROM cases ORDER BY rowid")) {
      while (result.next()) {
        rows.add(Json.MAPPER.readValue(result.getString(1), CaseService.class));
      }
    }
    return rows;
  }

  // Satu perubahan menyimpan seluruh snapshot secara atomik, termasuk tipe bukti.
  @Override public void save(CaseService entry) throws SQLException {
    try (var s = db.prepareStatement("INSERT INTO cases VALUES (?, ?) " +
        "ON CONFLICT(id) DO UPDATE SET snapshot=excluded.snapshot")) {
      s.setString(1, entry.id);
      s.setString(2, Json.write(entry));
      s.executeUpdate();
    }
  }

  @Override public void close() throws SQLException { db.close(); }
}
