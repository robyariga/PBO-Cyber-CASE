package database;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

/** Koneksi JDBC ke database CyberCase pada XAMPP. */
public final class JDBC {
    private JDBC() {
    }

    public static Connection getConnection() throws SQLException {
        String url = config("CYBERCASE_DB_URL", "jdbc:mariadb://127.0.0.1:3306/cybercase");
        String username = config("CYBERCASE_DB_USER", "cybercase_app");
        String password = config("CYBERCASE_DB_PASSWORD", "CyberCase-Local-2026");
        try {
            Class.forName("org.mariadb.jdbc.Driver");
        } catch (ClassNotFoundException e) {
            throw new SQLException("Driver JDBC MariaDB tidak ditemukan di WEB-INF/lib.", e);
        }
        return DriverManager.getConnection(url, username, password);
    }

    private static String config(String name, String defaultValue) {
        String value = System.getProperty(name);
        if (value == null) {
            value = System.getenv(name);
        }
        return value == null ? defaultValue : value;
    }
}
