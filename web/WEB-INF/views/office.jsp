<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" session="false" %>
<!doctype html>
<html lang="id">
<head>
 <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
 <meta name="theme-color" content="#090f1e"><title>CyberCase — Akses 02.14</title>
 <link rel="icon" href="<%= request.getContextPath() %>/favicon.svg?v=gerak5">
 <link rel="stylesheet" href="<%= request.getContextPath() %>/style.css?v=gerak5">
 <link rel="stylesheet" href="<%= request.getContextPath() %>/style25.css?v=gerak5">
 <link rel="stylesheet" href="shift.css?v=gerak5">
 <link rel="stylesheet" href="explore.css?v=v2">
 <link rel="stylesheet" href="story/night.css?v=04">
 <link rel="stylesheet" href="story/opening.css?v=04">
 <script type="module" src="<%= request.getContextPath() %>/story/start.js?v=06"></script>
</head>
<body>
<section id="authScreen" class="auth-screen">
 <div class="auth-art">

  <div class="hero-brand">
   <div class="eyebrow"><span class="pulse-dot"></span> Unit Forensik Digital · V2.0</div>
   <h1>CYBER<span>CASE</span></h1>
  </div>
  <div class="teaser">
   <div class="eyebrow"><i data-icon="pin" data-size="18"></i> Universitas Arunika &nbsp; / &nbsp; 01.58 WIB</div>
   <h2>Akses 02.14</h2>
   <p>Lab komputer sudah tutup.<br>Siapa yang masuk pukul 02.14?</p>
  </div>
 </div>
 <div class="auth-form-area">
  <div class="auth-inner">
   <div class="nightStamp"><img src="favicon.svg?v=gerak5" alt=""> AKSES 02.14 <b>02 • 14</b></div>
   <h2 id="authTitle">Masuk ke kantor</h2>
   <p id="authSubtitle">Lanjutkan investigasimu dari jejak terakhir.</p>
   <form id="authForm" method="post">
    <label>Nama pengguna<span class="field"><i data-icon="user"></i><input name="username" autocomplete="username" required minlength="3" maxlength="24" placeholder="Nama pengguna"></span></label>
    <label id="displayLabel" hidden>Nama investigator<span class="field"><i data-icon="journal"></i><input name="displayName" autocomplete="nickname" maxlength="40" placeholder="Nama di laporan kasus"></span></label>
    <div><label for="pass">Kata sandi</label><span class="field"><i data-icon="lock"></i><input id="pass" name="password" type="password" autocomplete="current-password" required minlength="8" maxlength="128" placeholder="Minimal 8 karakter"><button type="button" id="revealPass" data-icon="eye" aria-label="Tampilkan kata sandi"></button></span></div>
    <noscript>Aktifkan JavaScript untuk memainkan CyberCase.</noscript>
    <div id="authError" class="form-error" role="alert"></div>
    <button class="button primary full" type="submit" id="authSubmit" disabled>Memuat…</button>
   </form>
   <p class="auth-switch"><span id="authSwitchText">Belum punya akun?</span> <button id="authToggle" disabled>Daftar investigator</button></p>
   <p class="privacy-note"><i data-icon="save" data-size="18"></i> Progres otomatis tersimpan. Main santai, tanpa batas waktu.</p>
  </div>
 </div>
</section>
<div id="gameShell" hidden>
<main id="office" aria-label="Kantor investigasi">
 <div class="heads">
  <button id="profileBtn" title="Pengaturan profil" aria-label="Pengaturan profil"><span class="face player"></span><span><strong id="playerName"></strong><small id="playerRank"></small></span></button>
  <div class="objective" aria-live="polite"><button id="fold" aria-expanded="true" aria-label="Lipat tujuan">−</button><button id="order" title="Pergi ke tujuan"></button></div>
 </div>
 <div class="tools">
  <button id="quickSound" type="button" aria-pressed="false" title="Suara permainan"></button>
  <button id="zoomBtn" title="Lihat seluruh ruangan" aria-label="Lihat seluruh ruangan" data-icon="search"></button>
  <button id="howTo" title="Cara bermain" aria-label="Cara bermain">?</button><time id="clock"></time>
  <button class="icon-btn" id="fullBtn" aria-label="Main layar penuh" title="Main layar penuh" data-icon="expand"></button>
  <button class="icon-btn" id="more" title="Pengaturan" aria-label="Pengaturan" data-icon="gear"></button>
 </div>
 <div class="canvas-wrap">
    <canvas id="world" width="1152" height="880" tabindex="0" aria-label="Berjalan dengan WASD atau panah. Tekan E untuk berinteraksi atau pilih objek di kantor."></canvas>
    <div class="markers" id="markers"></div><div id="playerPin" aria-hidden="true"></div>
   </div>
    <button id="interactHint" class="interact-hint" hidden><kbd>E</kbd><span></span></button>

   <div class="travel">
    <button id="mapBtn" title="Pilih ruangan (P)"><i data-icon="route"></i><span>Lift</span></button>
   </div>
   <div class="mobile-controls">
    <button data-move="ArrowLeft" data-icon="back" aria-label="Kiri"></button><button data-move="ArrowUp" data-icon="right" aria-label="Atas"></button>
    <button data-move="ArrowDown" data-icon="right" aria-label="Bawah"></button><button data-move="ArrowRight" data-icon="right" aria-label="Kanan"></button>
    <button id="mobileInteract">Interaksi</button>
   </div>
 <nav class="belt" aria-label="Peralatan">
  <button id="missionBtn"><i data-icon="board"></i>Chapter<kbd>M</kbd></button>
  <button id="journalBtn"><i data-icon="journal"></i>Jurnal<kbd>J</kbd></button>
 </nav>
 </main></div>
<dialog id="panel" aria-labelledby="sceneTitle"></dialog>
<div id="transit" hidden></div>
<div id="toast" class="toast" role="status" hidden></div>
</body></html>
