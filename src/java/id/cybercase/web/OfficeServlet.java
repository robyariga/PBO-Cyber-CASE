package id.cybercase.web;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;

/** PIC Roby (F1). Selects the JSP view for the office and login screen. */
@WebServlet(urlPatterns = {"", "/index.jsp"})
public final class OfficeServlet extends HttpServlet {
  @Override
  protected void doGet(HttpServletRequest request, HttpServletResponse response)
      throws ServletException, IOException {
    request.getRequestDispatcher("/WEB-INF/views/office.jsp").forward(request, response);
  }
}
