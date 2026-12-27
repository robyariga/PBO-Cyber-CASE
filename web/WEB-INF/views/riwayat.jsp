<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" session="false" %>
<%@ page import="java.util.List,id.cybercase.infra.CaseRepository.RunSummary,id.cybercase.service.CaseService" %>
<%!
    private String escapeHtml(String value) {
        return value == null ? "" : value.replace("&", "&amp;")
                .replace("<", "&lt;").replace(">", "&gt;")
                .replace("\"", "&quot;").replace("'", "&#39;");
    }
%>
<%
    List<RunSummary> riwayat = (List<RunSummary>) request.getAttribute("riwayat");
    CaseService kasus = (CaseService) request.getAttribute("kasus");
    String context = request.getContextPath();
%>
<!doctype html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="icon" href="<%= context %>/favicon.svg?v=gerak5">
    <title>Riwayat Investigasi | CyberCase</title>
    <link rel="stylesheet" href="<%= context %>/style.css?v=gerak5">
    <link rel="stylesheet" href="<%= context %>/style25.css?v=gerak5">
<link rel="stylesheet" href="shift.css?v=gerak5"></head>
<body class="history-page">
    <header class="topbar">
        <a class="brand" href="<%= context %>/"><img src="favicon.svg?v=gerak5" alt=""><span>CYBER<span class="mint">CASE</span></span></a>
        <a class="button secondary" href="<%= context %>/">Kembali ke kantor</a>
    </header>
    <main class="workspace">
        <div class="page-heading"><h1>Riwayat Investigasi</h1></div>
        <% if (riwayat.isEmpty()) { %>
            <p class="empty-state">Selesaikan satu kasus untuk melihat dan mengunduh laporannya di sini.</p>
        <% } else { %>
            <% for (RunSummary run : riwayat) { %>
            <div class="history-row">
                <span class="mint">#<%= run.getId() %></span>
                <div>
                    <strong><%= escapeHtml(kasus.get(run.getCaseId()).getTitle()) %></strong>
                    <small><%= escapeHtml(run.getCompletedAt()) %> UTC · Skor <%= run.getScore() %>/100</small>
                </div>
                <a class="button secondary" href="<%= context %>/api/report?id=<%= run.getId() %>" download>Unduh laporan TXT ↓</a>
            </div>
            <% } %>
        <% } %>
    </main>
</body>
</html>
