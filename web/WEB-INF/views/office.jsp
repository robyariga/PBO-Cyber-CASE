<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" session="false" %>
<!doctype html>
<html lang="id">
<head>
 <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
 <meta name="theme-color" content="#090f1e"><title>CyberCase — Unit Forensik Digital</title>
 <link rel="icon" href="<%= request.getContextPath() %>/favicon.svg?v=gerak5">
 <link rel="stylesheet" href="<%= request.getContextPath() %>/style.css?v=gerak5">
 <link rel="stylesheet" href="<%= request.getContextPath() %>/style25.css?v=gerak5">
 <link rel="stylesheet" href="shift.css?v=gerak5">
 <link rel="stylesheet" href="console.css?v=v2">
 <link rel="stylesheet" href="recording.css?v=v2">
 <link rel="stylesheet" href="explore.css?v=v2">
 <script type="module" src="<%= request.getContextPath() %>/app.js?v=v2"></script>
</head>
<body>
<section id="authScreen" class="auth-screen">
 <div class="auth-art">

  <div class="hero-brand">
   <div class="eyebrow"><span class="pulse-dot"></span> Unit Forensik Digital · V2.0</div>
   <h1>CYBER<span>CASE</span></h1>
  </div>
  <div class="teaser">
   <div class="eyebrow"><i data-icon="pin" data-size="18"></i> Jakarta &nbsp; / &nbsp; Jejak pertama 02.14 WIB</div>
   <h2>Operasi Segel Merah</h2>
   <p>Sari dituduh menjual daftar gaji.<br>Temukan kebenarannya sebelum rapat pagi.</p>
  </div>
 </div>
 <div class="auth-form-area">
  <div class="auth-inner">
   <div class="nightStamp"><img src="favicon.svg?v=gerak5" alt=""> SEGEL MERAH <b>02 • 14</b></div>
   <h2 id="authTitle">Masuk ke kantor</h2>
   <p id="authSubtitle">Lanjutkan investigasimu dari jejak terakhir.</p>
   <form id="authForm" method="post">
    <label>Nama pengguna<span class="field"><i data-icon="user"></i><input name="username" autocomplete="username" required minlength="3" maxlength="24" placeholder="Nama pengguna"></span></label>
    <label id="displayLabel" hidden>Nama investigator<span class="field"><i data-icon="journal"></i><input name="displayName" autocomplete="nickname" maxlength="40" placeholder="Nama di laporan kasus"></span></label>
    <div><label for="pass">Kata sandi</label><span class="field"><i data-icon="lock"></i><input id="pass" name="password" type="password" autocomplete="current-password" required minlength="8" maxlength="128" placeholder="Minimal 8 karakter"><button type="button" id="revealPass" data-icon="eye" aria-label="Tampilkan kata sandi"></button></span></div>
    <div id="authError" class="form-error" role="alert"></div>
    <button class="button primary full" type="submit" id="authSubmit">Masuk <i data-icon="right"></i></button>
   </form>
   <p class="auth-switch"><span id="authSwitchText">Belum punya akun?</span> <button id="authToggle">Daftar investigator</button></p>
   <p class="privacy-note"><i data-icon="save" data-size="18"></i> Bab dan XP tersimpan di server. Peti 17 tersimpan di browser ini.</p>
  </div>
 </div>
</section>
<div id="gameShell" hidden>
<main id="office" aria-label="Kantor investigasi">
 <div class="heads">
  <button id="profileBtn" title="Lencana dan profil" aria-label="Profil dan lencana"><span class="face player"></span><span><strong id="playerName"></strong><small id="playerRank"></small></span></button>
  <div class="objective"><button id="fold" aria-expanded="true" aria-label="Lipat tujuan">−</button><button id="order" title="Pergi ke tujuan"></button></div>
 </div>
 <div class="tools">
  <button id="quickSound" type="button" aria-pressed="false" title="Suara permainan"></button>
  <button id="zoomBtn" title="Lihat seluruh ruangan" aria-label="Lihat seluruh ruangan" data-icon="search"></button>
  <button id="howTo" title="Cara bermain" aria-label="Cara bermain">?</button><time id="clock"></time>
  <button class="icon-btn" id="fullBtn" aria-label="Main layar penuh" title="Main layar penuh" data-icon="expand"></button>
  <button class="icon-btn" id="more" title="Pengaturan" aria-label="Pengaturan" aria-expanded="false" data-icon="gear"></button>
 </div>
 <div id="options" hidden>
  <button id="labelBtn" class="icon-btn"></button><button id="fontBtn" class="icon-btn"></button>
  <button id="soundBtn" class="icon-btn"></button>
  <button id="speedBtn" title="Kecepatan berjalan"><i data-icon="speed"></i><span>Jalan biasa</span></button>
  <button id="helpBtn"><i data-icon="help"></i> Panduan</button>
  <span id="saveStatus">Tersimpan</span>
 </div>
   <div class="canvas-wrap">
    <canvas id="world" width="1152" height="880" tabindex="0" aria-label="Berjalan dengan WASD atau panah. Tekan E untuk berinteraksi atau pilih objek di kantor."></canvas>
    <div class="markers" id="markers"></div><div id="playerPin" aria-hidden="true"></div>
   </div>
    <button id="interactHint" class="interact-hint" hidden><kbd>E</kbd><span></span></button>

   <div class="travel">
    <button id="mapBtn" title="Pilih ruangan (P)"><i data-icon="route"></i><span>Peta</span></button>
    <button id="sideQuest"><i data-icon="network"></i><span>Pasang kabel</span></button>
   </div>
   <div class="mobile-controls">
    <button data-move="ArrowLeft" data-icon="back" aria-label="Kiri"></button><button data-move="ArrowUp" data-icon="right" aria-label="Atas"></button>
    <button data-move="ArrowDown" data-icon="right" aria-label="Bawah"></button><button data-move="ArrowRight" data-icon="right" aria-label="Kanan"></button>
    <button id="mobileInteract">Interaksi</button>
   </div>
 <nav class="belt" aria-label="Peralatan">
  <button id="missionBtn"><i data-icon="board"></i>Bab<kbd>M</kbd></button>
  <button id="tasks"><i data-icon="target"></i>Tugas<kbd>T</kbd></button>
  <button id="journalBtn"><i data-icon="journal"></i>Jurnal<kbd>J</kbd><span id="journalCount" hidden></span></button>
  <button id="boardBtn"><i data-icon="thread"></i>Hubungan<kbd>B</kbd></button>
 </nav>
 <aside class="case-sidebar" hidden><div id="questPanel"></div>
 <div class="xp-card"><div><strong id="levelLabel"></strong><span id="xpLabel"></span></div>
 <div class="xp-track"><i id="xpFill"></i></div></div></aside>
</main></div>
<div id="modalBackdrop" class="modal-backdrop" hidden><section id="modal" class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
 <div class="modal-heading"><div><p class="eyebrow" id="modalEyebrow"></p><h2 id="modalTitle"></h2></div><button id="closeModal" class="close-btn" aria-label="Tutup dialog" data-icon="close" data-size="25"></button></div><div id="modalContent"></div>
</section></div>
<dialog id="termDialog" aria-labelledby="termTitle" aria-describedby="termMeaning">
 <p class="eyebrow">Kamus forensik</p><h2 id="termTitle"></h2><p id="termMeaning"></p><button type="button" id="closeTerm" class="button primary" autofocus>Mengerti</button>
</dialog>
<div id="toast" class="toast" role="status" hidden></div>
</body></html>
