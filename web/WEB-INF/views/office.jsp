<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" session="false" %>

<!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CyberCase — Unit Forensik Digital</title><link rel="icon" href="<%= request.getContextPath() %>/favicon.svg"><link rel="stylesheet" href="<%= request.getContextPath() %>/style.css"><script type="module" src="<%= request.getContextPath() %>/app.js"></script></head>
<body>
<header class="topbar"><a class="brand" href="<%= request.getContextPath() %>/"><span class="brand-mark">C·</span><span>CYBER<span class="mint">CASE</span><small>UNIT FORENSIK DIGITAL</small></span></a><nav aria-label="Menu utama"><button class="nav active" id="officeBtn">Kantor</button><button class="nav" id="journalBtn">Jurnal kasus <span id="journalCount">0</span></button><button class="nav" id="helpBtn">Panduan</button></nav>
  <div class="top-status sound-tools">
    <span class="local-status"><i></i> SISTEM LOKAL</span>
    <button id="soundBtn" class="icon-btn" aria-label="Aktifkan suara" aria-pressed="false" disabled>♫ OFF</button>
    <button id="volumeBtn" class="icon-btn" aria-label="Pengaturan suara" title="Pengaturan suara" aria-haspopup="dialog" aria-controls="soundDialog" disabled>
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
        <path d="M2 5h3m4 0h9M2 15h9m4 0h3"/><circle cx="7" cy="5" r="2"/><circle cx="13" cy="15" r="2"/>
      </svg>
    </button>
  </div>
</header>
<main class="workspace"><div class="page-heading"><div><p class="eyebrow">MARKAS BESAR / LANTAI 02</p><h1>Kantor investigasi<span class="live-pill">● SIMULASI</span></h1></div><button id="profileBtn" class="profile-chip"><span class="avatar-small">◆</span><span><strong id="playerName">Investigator</strong><small id="playerRank">LV. 01 · Kadet</small></span><span>↗</span></button></div>
<div class="game-layout"><section class="scene-card" aria-label="Kantor investigasi">
  <div class="scene-top"><span><i class="status-dot"></i> UNIT SIBER</span><span id="roomName">AREA INVESTIGASI</span></div>
  <div class="canvas-wrap">
    <canvas id="world" width="1152" height="704" tabindex="0" aria-label="Gunakan WASD atau tombol panah untuk berjalan. Tekan E untuk berinteraksi atau klik langsung objek di kantor."></canvas>
    <div class="scene-tag">JAKARTA · WIB <span></span></div>
    <div id="interactHint" class="interact-hint" hidden><kbd>E</kbd><span></span></div>
    <div class="scene-vignette"></div><div id="dialogue" class="dialogue" hidden></div>
  </div>
  <div class="scene-bottom"><span><i class="mint-dot"></i> <span id="saveStatus">Progres tersimpan otomatis</span></span><span>POSISI / <span id="coords">180 : 370</span></span></div>
  <div id="mobileStep" role="status"></div>
</section>
<aside class="case-sidebar"><div class="sidebar-label"><span>CATATAN KASUS</span><span>◈</span></div><div id="questPanel"></div><div class="xp-card"><div><span>PROGRES INVESTIGATOR</span><strong id="levelLabel">LV. 01</strong></div><div class="xp-track"><i id="xpFill"></i></div><small id="xpLabel">0 / 500 XP</small></div><button class="button secondary full" id="missionBtn">▤ &nbsp; Papan misi <span>↗</span></button></aside></div>
<footer class="controlbar"><div><kbd>W</kbd><span class="keys-inline"><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span><span>Bergerak</span><b></b><kbd>E</kbd><span>Interaksi</span><b></b><kbd>J</kbd><span>Jurnal</span><b></b><kbd>Esc</kbd><span>Tutup</span></div><span class="control-tip">Klik lantai untuk berjalan · Klik objek untuk memeriksa</span></footer>
<div class="mobile-controls"><button data-move="ArrowLeft" aria-label="Kiri">◀</button><button data-move="ArrowUp" aria-label="Atas">▲</button><button data-move="ArrowDown" aria-label="Bawah">▼</button><button data-move="ArrowRight" aria-label="Kanan">▶</button><button id="mobileInteract">E</button></div>
</main>
<section id="authScreen" class="auth-screen">
  <div class="auth-art">
    <div class="eyebrow">SIMULASI FORENSIK DIGITAL</div>
    <h2>Setiap jejak<br> punya <em>cerita.</em></h2>
    <p>Wawancarai saksi, periksa bukti, lalu jelaskan apa yang terjadi dan bagaimana kamu mengetahuinya.</p>
    <div class="auth-case">◈ &nbsp; 3 KASUS &nbsp; / &nbsp; LOG, JARINGAN, DAN BERKAS</div>
    <div class="auth-preview"><span class="terminal-light"></span><pre>CYBERCASE // UNIT FORENSIK
&gt; Arsip kasus siap.
&gt; Menunggu investigator<span class="blink">_</span></pre></div>
    <small>TUGAS BESAR PBO · JAVA + MARIADB</small>
  </div>
  <div class="auth-form-area">
    <div class="eyebrow">AKUN INVESTIGATOR</div>
    <h2 id="authTitle">Selamat datang kembali</h2>
    <p id="authSubtitle">Masuk untuk melanjutkan investigasimu.</p>
    <form id="authForm">
      <label>Nama pengguna<input name="username" autocomplete="username" required minlength="3" maxlength="24" placeholder="Contoh: alya_01"></label>
      <label id="displayLabel" hidden>Nama investigator<input name="displayName" autocomplete="nickname" maxlength="40" placeholder="Nama yang muncul di laporan"></label>
      <label>Kata sandi<input name="password" type="password" autocomplete="current-password" required minlength="8" maxlength="128" placeholder="Minimal 8 karakter"></label>
      <div id="authError" class="form-error" role="alert"></div>
      <button class="button primary full" type="submit" id="authSubmit">Masuk ke kantor <span>→</span></button>
    </form>
    <p class="auth-switch"><span id="authSwitchText">Belum punya akun?</span> <button id="authToggle">Daftar investigator</button></p>
    <div class="privacy-note">◉ &nbsp; Akun dan progres tersimpan di server CyberCase.</div>
  </div>
</section>
<div id="modalBackdrop" class="modal-backdrop" hidden><section id="modal" class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle"><div class="modal-heading"><div><p class="eyebrow" id="modalEyebrow"></p><h2 id="modalTitle"></h2></div><button id="closeModal" class="close-btn" aria-label="Tutup dialog">×</button></div><div id="modalContent"></div></section></div>
<dialog id="termDialog" aria-labelledby="termTitle" aria-describedby="termMeaning">
  <p class="eyebrow">KAMUS FORENSIK</p>
  <h2 id="termTitle"></h2>
  <p id="termMeaning"></p>
  <button type="button" id="closeTerm" class="button primary" autofocus>Mengerti</button>
</dialog>
<dialog id="soundDialog" aria-labelledby="soundTitle">
  <p class="eyebrow">KANTOR INVESTIGASI</p>
  <h2 id="soundTitle">Pengaturan suara</h2>
  <button id="soundSwitch" type="button" class="button secondary full" aria-pressed="false">Aktifkan suara</button>
  <label for="effectsVolume">Efek suara <output for="effectsVolume" id="effectsValue"></output></label>
  <input id="effectsVolume" type="range" min="0" max="100" data-volume="effects">
  <label for="musicVolume">Musik investigasi <output for="musicVolume" id="musicValue"></output></label>
  <input id="musicVolume" type="range" min="0" max="100" data-volume="music">
  <label for="ambienceVolume">Suasana kantor <output for="ambienceVolume" id="ambienceValue"></output></label>
  <input id="ambienceVolume" type="range" min="0" max="100" data-volume="ambience">
  <p id="soundStatus" role="status"></p>
  <div class="modal-actions">
    <button class="button secondary" id="previewSound">Coba efek</button>
    <button class="button primary" id="closeSound" autofocus>Selesai</button>
  </div>
</dialog>
<div id="toast" class="toast" role="status" hidden></div>
</body></html>
