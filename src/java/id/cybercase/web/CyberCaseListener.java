package id.cybercase.web;

import id.cybercase.domain.OfficeFloor;
import id.cybercase.infra.Json;
import id.cybercase.infra.MariaDBCaseRepository;
import java.io.IOException;
import id.cybercase.service.AuthService;
import id.cybercase.service.CaseService;
import id.cybercase.service.GameSession;
import jakarta.servlet.ServletContext;
import jakarta.servlet.ServletContextEvent;
import jakarta.servlet.ServletContextListener;
import jakarta.servlet.annotation.WebListener;

@WebListener
public final class CyberCaseListener implements ServletContextListener {
    @Override
    public void contextInitialized(ServletContextEvent event) {
        ServletContext context = event.getServletContext();
        // Muat berkas yang juga digunakan browser agar batas lantai selalu sama.
        OfficeFloor floor;
        try (var data = context.getResourceAsStream("/office.json")) {
            if (data == null) throw new IOException("office.json tidak ditemukan");
            floor = Json.MAPPER.readValue(data, OfficeFloor.class);
            if (!floor.canStand(floor.spawn().x(), floor.spawn().y()))
                throw new IOException("Titik awal berada di luar lantai");
        } catch (IOException e) {
            throw new IllegalStateException("Peta kantor CyberCase tidak dapat dimuat.", e);
        }

        MariaDBCaseRepository repository = new MariaDBCaseRepository();
        try {
            repository.seedCases();
            CaseService cases = new CaseService(repository);
            context.setAttribute("authService", new AuthService(repository));
            context.setAttribute("gameSession", new GameSession(repository, cases, floor));
            context.setAttribute("caseRepository", repository);
            context.setAttribute("caseService", cases);
        } catch (RuntimeException e) {
            throw new IllegalStateException(
                    "CyberCase gagal membuka database. Nyalakan MySQL XAMPP dan impor database/cybercase.sql.", e);
        }
    }

    @Override
    public void contextDestroyed(ServletContextEvent event) {
        // JDBC drivers loaded by this web application must be deregistered on redeploy.
        ClassLoader appLoader = getClass().getClassLoader();
        java.sql.DriverManager.drivers()
                .filter(driver -> driver.getClass().getClassLoader() == appLoader)
                .forEach(driver -> {
                    try {
                        java.sql.DriverManager.deregisterDriver(driver);
                    } catch (java.sql.SQLException e) {
                        event.getServletContext().log("Driver JDBC gagal dilepas.", e);
                    }
                });
    }
}
