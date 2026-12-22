package id.cybercase.web;

import id.cybercase.domain.Investigator;
import id.cybercase.infra.CaseRepository;
import id.cybercase.service.ApiException;
import id.cybercase.service.AuthService;
import id.cybercase.service.CaseService;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;

@WebServlet("/riwayat")
public final class RiwayatServlet extends HttpServlet {
    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        AuthService auth = (AuthService) getServletContext().getAttribute("authService");
        CaseRepository repository = (CaseRepository) getServletContext().getAttribute("caseRepository");
        CaseService cases = (CaseService) getServletContext().getAttribute("caseService");
        response.setHeader("Cache-Control", "no-store");

        Investigator investigator;
        try {
            investigator = auth.require(GameServlet.cookie(request));
        } catch (ApiException e) {
            if (e.getStatus() != 401) {
                throw e;
            }
            response.sendRedirect(request.getContextPath() + "/");
            return;
        }

        request.setAttribute("riwayat", repository.listRecentClosedRuns(investigator.getId()));
        request.setAttribute("kasus", cases);
        request.getRequestDispatcher("/WEB-INF/views/riwayat.jsp").forward(request, response);
    }
}
