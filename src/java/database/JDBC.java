package database;

import java.nio.file.Files;
import java.nio.file.Path;
import java.io.IOException;
import java.util.Properties;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

/** PIC Edwardo (F6). Koneksi JDBC ke database CyberCase pada XAMPP. */
public final class JDBC {
    private JDBC() {
    }

    public static Connection getConnection() throws SQLException {
        String url = config("CYBERCASE_DB_URL", "jdbc:mariadb://127.0.0.1:3306/cybercase");
        String username = config("CYBERCASE_DB_USER", "cybercase_app");
        String password = config("CYBERCASE_DB_PASSWORD", null);
        if (password == null) {
            throw new SQLException("Konfigurasi privat database belum tersedia.");
        }
        try {
            Class.forName("org.mariadb.jdbc.Driver");
        } catch (ClassNotFoundException e) {
            throw new SQLException("Driver JDBC MariaDB tidak ditemukan di WEB-INF/lib.", e);
        }
        return DriverManager.getConnection(url, username, password);
    }

    private static String config(String name, String defaultValue) throws SQLException {
        String value = System.getProperty(name);
        if (value == null) {
            value = System.getenv(name);
        }
        if (value != null) return value;
        String base = System.getProperty("catalina.base");
        if (base == null) return defaultValue;
        Path file = Path.of(base, "conf", "cybercase-db.properties");
        if (!Files.isRegularFile(file)) return defaultValue;
        Properties local = new Properties();
        try (var reader = Files.newBufferedReader(file)) {
            local.load(reader);
        } catch (IOException e) {
            throw new SQLException("Konfigurasi lokal tidak terbaca.", e);
        }
        return local.getProperty(name, defaultValue);
    }
}
