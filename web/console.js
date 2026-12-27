import { icon } from './icons.js?v=gerak5';
import { escape, stations } from './guide.js?v=gerak5';

import { cables, timeline, copies } from './technician.js?v=v2';
const apps = {
  network: ['NET · 02', 'Pasang kabel', 'Jalur pulih'],
  logs: ['LOG · 01', 'Urutkan log', 'Waktu sinkron'],
  files: ['LAB · 03', 'Cek salinan', 'Salinan cocok'],
};
// Konsol permainan hanya mengenali perintah lokal di bawah ini.
function shell(host, id, open, cleared, cue, casePane) {
  host.innerHTML = `<div class="promptBox">
  <small>CYBERCASE OS &nbsp; / &nbsp; ${apps[id][0]} &nbsp; • &nbsp; SIMULASI</small>
  <div class="transcript" role="log" aria-live="polite"></div>
  <form><label>CC&gt; <input aria-label="Perintah konsol" placeholder="Ketik bantuan" maxlength="64" autocomplete="off" spellcheck="false"></label>
  <button class="button secondary" type="submit">Enter ↵</button></form>
  <div class="quickCmd">${['bantuan', 'status', 'daftar', 'buka 1', 'modul', 'latihan', 'bersih'].map((c) => `<button>${c}</button>`).join('')}</div>
 </div>`;
  const log = host.querySelector('.transcript'),
    input = host.querySelector('input');
  const files = [...casePane.querySelectorAll('[data-inspect]')];
  const write = (message, question = false) => {
    const line = document.createElement('div');
    line.textContent = message;
    if (question) line.className = 'typed';
    log.append(line);
    if (log.childElementCount > 60) log.firstElementChild.remove();
    log.scrollTop = log.scrollHeight;
  };
  const help =
    'status    cek kemajuan tiga terminal\ndaftar    lihat bukti kasus di komputer ini\nbuka 1    periksa bukti nomor 1\nmodul     jalankan tugas teknisi\nlatihan   buka simulasi mandiri\nbersih    hapus teks konsol';
  let previous = '';
  function run(value) {
    const cmd = value.trim().toLowerCase();
    if (!cmd) return;
    write('CC> ' + cmd, true);
    cue('terminal');
    previous = cmd;
    input.value = '';
    if (cmd === 'bersih') log.replaceChildren();
    else if (cmd === 'bantuan') write(help);
    else if (cmd === 'status')
      write(
        Object.keys(apps)
          .map((key) => (cleared(key) ? '[OK] ' : '[  ] ') + stations[key] + '  /  ' + apps[key][1])
          .join('\n')
      );
    else if (cmd === 'daftar')
      write(
        files.map((b, i) => i + 1 + '. ' + b.querySelector('strong').textContent).join('\n') ||
          'Tidak ada bukti kasus di terminal ini.'
      );
    else if (/^buka [1-9]$/.test(cmd)) {
      const file = files[Number(cmd.at(-1)) - 1];
      if (file) {
        file.click();
        return;
      }
      write('Bukti tidak tersedia. Ketik daftar untuk melihat nomor bukti.');
    } else if (cmd === 'modul' || cmd === 'latihan') {
      open(cmd === 'modul' ? 'task' : 'practice');
      return;
    } else write('Perintah tidak dikenal. Ketik bantuan.');
    input.focus({ preventScroll: true });
  }
  host.querySelector('form').onsubmit = (e) => {
    e.preventDefault();
    run(input.value);
  };
  host.querySelectorAll('.quickCmd button').forEach((b) => (b.onclick = () => run(b.textContent)));
  input.onkeydown = (e) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      input.value = previous;
    }
  };
  write('Selamat datang di ' + stations[id] + '. Gunakan ↑ untuk mengulang perintah.');
  write(help);
}

export function workstation({
  id,
  modal,
  caseHTML,
  practiceHTML,
  loadSamples,
  cue,
  initialTab,
  count,
  cleared,
  award,
}) {
  const [serial, name] = apps[id];
  modal(
    stations[id],
    'CYBERCASE   /   ' + serial,
    `<div class="computer">
   <div class="osTabs"><button data-os="home">${icon('office', 20)} Desktop</button><button data-os="task">${icon(id, 21)}${name}</button>
   <button data-os="case">${icon('journal', 21)}Bukti kasus</button>
   <button data-os="practice">${icon('gear', 21)}Latihan</button>
   <button data-os="shell">${icon('logs', 21)}Konsol</button></div>
   <div class="screen" data-pane="task" hidden></div>
   <div class="screen" data-pane="case" hidden>${caseHTML}</div>
   <div class="screen" data-pane="practice" hidden></div>
   <div class="screen" data-pane="shell" hidden></div>
   <div class="desktop" data-pane="home" hidden>
    <div class="osTitle"><span>CYBERCASE OS</span><strong>${stations[id]}</strong></div>
    <div class="launchers">
     <button data-os="case">${icon('files', 36)}<strong>Bukti kasus</strong><small>${count ? count + ' bukti' : 'Pilih kasus'}</small></button>
     <button data-os="task">${icon(id, 36)}<strong>${name}</strong><small>${id === 'network' ? 'Aktifkan CCTV' : 'Shift teknisi'}</small></button>
     <button data-os="shell">${icon('logs', 36)}<strong>Konsol</strong><small>Ketik perintah</small></button>
     <button data-os="practice">${icon('gear', 36)}<strong>Latihan</strong><small>Data sendiri</small></button>
    </div>
    <button class="osLink" data-travel="${cleared('network') ? 'camera' : 'rack'}">${icon('eye', 20)} Peti 17 · ${cleared('network') ? 'Lihat CCTV' : 'Pasang kabel'} →</button>
   </div>
   <div class="osBar"><span></span><small>Simulasi lokal</small></div></div>`,
    true
  );
  const root = document.querySelector('.computer'),
    host = root.querySelector('.screen');
  const pane = (tab) => root.querySelector('[data-pane="' + tab + '"]');
  const footer = () =>
    (root.querySelector('.osBar span').innerHTML =
      'Shift teknisi ' +
      Object.keys(apps).filter(cleared).length +
      '/3 ' +
      Object.keys(apps)
        .map((k) => `<i title="${apps[k][2]}" class="${cleared(k) ? 'lit' : ''}"></i>`)
        .join(''));
  let release;
  function done() {
    award(id);
    footer();
    cue('passed');
    const next = Object.keys(apps).find((k) => !cleared(k));
    if (id === 'network') {
      root.querySelector('.osLink').dataset.travel = 'camera';
      root.querySelector('.osLink').textContent = 'Peti 17 · Lihat CCTV →';
      root.querySelector('.techResult')?.remove();
      host.insertAdjacentHTML(
        'beforeend',
        '<div class="techResult"><strong>Kamera aktif</strong><button class="button primary" data-travel="camera">Lihat CCTV →</button></div>'
      );
      host.querySelector('.techResult').scrollIntoView({ block: 'nearest' });
      return;
    }
    if (host.querySelector('.techResult')) return;
    host.insertAdjacentHTML(
      'beforeend',
      `<div class="techResult"><strong>${next ? 'Modul selesai' : 'Shift teknisi tuntas · 3/3'}</strong>
   ${next ? `<button class="button secondary" data-travel="${next}" data-tech>Ke ${escape(stations[next])} →</button>` : '<button class="button primary" data-os="case">Buka bukti kasus →</button>'}</div>`
    );
  }
  // Menyembunyikan tab mempertahankan kabel dan urutan log selama komputer terbuka.
  function open(tab) {
    if (root.dataset.view === tab) return;
    root.dataset.view = tab;
    for (const panel of root.querySelectorAll('[data-pane]'))
      panel.hidden = panel.dataset.pane !== tab;
    root
      .querySelectorAll('.osTabs button')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset.os === tab));
    if (tab === 'practice' && !pane(tab).childElementCount) {
      pane(tab).innerHTML = practiceHTML;
      loadSamples();
    }
    if (tab === 'shell') {
      if (!pane(tab).childElementCount) shell(pane(tab), id, open, cleared, cue, pane('case'));
      pane(tab).querySelector('input').focus({ preventScroll: true });
    }
    if (tab === 'task' && !host.childElementCount)
      release = { network: cables, logs: timeline, files: copies }[id](host, done, cue);
    document.getElementById('modalContent').scrollTop = 0;
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b?.dataset.os) {
      open(b.dataset.os);
      cue('click');
    }
    if (
      b &&
      !b.matches(
        '[data-travel],[data-inspect],[data-missions],[data-practice],[data-login-lab],[data-practice-inspect]'
      )
    )
      e.stopPropagation();
  });
  footer();
  open(initialTab);
  return () => release?.();
}
