import { icon } from './icons.js?v=gerak5';

// Perangkat dan VLAN hanya data simulasi. Setiap baris berisi nama, peran, VLAN, dan warna kabel.
const devices = [
  ['PC-07', 'Analis', '10', '#68ddff'],
  ['NAS-02', 'Arsip', '20', '#ffbf67'],
  ['CAM-04', 'Kamera', '30', '#c2a1ff'],
];
export function shuffle(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function patch(links, source, port) {
  // Satu kabel per perangkat, satu konektor per port.
  return links.map((old, i) => (i === source ? port : old === port ? null : old));
}
export function matches(links, ports) {
  return links.map((port, i) => port !== null && ports[port] === devices[i][2]);
}

export function cables(host, done, cue) {
  let ports, links, selected, drag, attempts, won;
  const rack = () => host.querySelector('.rack');
  const sockets = (side) => [...host.querySelectorAll('[data-side="' + side + '"]')];
  const status = (message) => (host.querySelector('.feedback').textContent = message);
  function start() {
    host.querySelector('.techResult')?.remove();
    ports = shuffle(['10', '20', '30', '90']);
    if (ports.join('') === '10203090') ports.reverse();
    links = [null, null, null];
    selected = null;
    drag = null;
    attempts = 0;
    won = false;
    host.innerHTML = `<div class="jobHead"><div><small>SW-01 &nbsp; / &nbsp; PATCH PANEL</small>
    <h3>Pulihkan tiga jalur</h3></div><b class="linkCount"></b></div>
    <div class="rack">
     <div class="ports">${devices
       .map(
         ([label, role, vlan, color], i) => `
      <button data-side="left" data-i="${i}" style="--wire:${color}">
       <span>${label}<small>${role} · VLAN ${vlan}</small></span><i></i></button>`
       )
       .join('')}</div>
     <svg aria-hidden="true" class="wires"></svg>
     <div class="ports">${ports
       .map(
         (vlan, i) => `
      <button data-side="right" data-i="${i}">
       <i></i><span>Port 0${i + 1}<small>VLAN ${vlan}</small></span></button>`
       )
       .join('')}</div>
    </div>
    <div class="jobFoot"><div class="feedback" role="status"></div>
    <button class="button secondary" data-reset>Acak ulang</button>
    <button class="button primary" data-test>Uji jalur</button></div>`;
    host.querySelector('[data-reset]').onclick = start;
    host.querySelector('[data-test]').onclick = test;
    const el = rack();
    el.onpointerdown = (e) => {
      const b = e.target.closest('[data-side="left"]');
      if (!b || won || e.button !== 0 || !e.isPrimary) return;
      b.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, i: +b.dataset.i, x: e.clientX, y: e.clientY };
    };
    el.onpointermove = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) drag.moved = true;
      if (!drag.moved) return;
      selected = drag.i;
      drag.end = { x: e.clientX, y: e.clientY };
      draw();
    };
    el.onpointerup = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const moved = drag.moved;
      drag = null;
      if (!moved) return;
      // Abaikan klik sintetis setelah jari melepas kabel.
      el.addEventListener('click', suppress, { capture: true });
      setTimeout(() => el.removeEventListener('click', suppress, true), 0);
      const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-side="right"]');
      if (b) connect(+b.dataset.i);
      else render('Pilih port di kanan untuk memasang kabel.');
    };
    el.onpointercancel = () => {
      drag = null;
      selected = null;
      render('Tarikan dibatalkan. Pilih perangkat untuk mencoba lagi.');
    };
    el.onclick = (e) => {
      const b = e.target.closest('[data-side]');
      if (!b || won) return;
      const i = +b.dataset.i;
      if (b.dataset.side === 'left') {
        selected = selected === i ? null : i;
        cue('click');
        render(
          selected === null
            ? 'Pilih perangkat di kiri.'
            : devices[i][0] + ' siap. Pilih port tujuan di kanan.'
        );
      } else if (selected !== null) connect(i);
      else if (links.includes(i)) {
        links[links.indexOf(i)] = null;
        cue('click');
        render('Kabel dilepas. Pilih perangkat untuk memasang kembali.');
      } else status('Pilih perangkat di kiri terlebih dahulu.');
    };
    render('Cocokkan nomor VLAN. Klik kiri lalu kanan, atau seret kabel.');
  }
  function suppress(e) {
    e.stopPropagation();
  }
  function connect(port) {
    links = patch(links, selected, port);
    selected = null;
    cue('terminal');
    render(
      links.includes(null)
        ? 'Kabel terpasang. Klik port yang terisi untuk mencabutnya.'
        : 'Semua kabel terpasang. Tekan Uji jalur untuk memeriksa koneksi.'
    );
  }
  function render(message, results = []) {
    const count = links.filter((p) => p !== null).length;
    host.querySelector('.linkCount').textContent = count + '/3 ' + (won ? 'ONLINE' : 'KABEL');
    host.querySelector('[data-test]').disabled = count < 3 || won;
    sockets('left').forEach((b, i) => {
      b.setAttribute('aria-pressed', String(i === selected));
      b.dataset.link =
        results[i] === false ? 'bad' : results[i] ? 'good' : links[i] !== null ? 'on' : '';
      b.setAttribute(
        'aria-label',
        devices[i].slice(0, 2).join(' ') +
          ', VLAN ' +
          devices[i][2] +
          (links[i] !== null ? ', port ' + (links[i] + 1) : ', bebas')
      );
    });
    sockets('right').forEach((b, i) => {
      const source = links.indexOf(i);
      b.style.setProperty('--wire', devices[source]?.[3] || '#b0bcc5');
      b.dataset.link = source === -1 ? '' : sockets('left')[source].dataset.link;
      b.setAttribute(
        'aria-label',
        'Port ' + (i + 1) + ', VLAN ' + ports[i] + ', ' + (devices[source]?.[0] || 'bebas')
      );
    });
    status(message);
    draw();
  }
  function draw() {
    if (!rack()) return;
    const frame = host.querySelector('.wires').getBoundingClientRect();
    const center = (b) => {
      const r = b.querySelector('i').getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    host.querySelector('.wires').innerHTML = links
      .map((port, i) => {
        const end =
          drag?.i === i && drag.end
            ? drag.end
            : port !== null
              ? center(sockets('right')[port])
              : null;
        if (!end) return '';
        const a = center(sockets('left')[i]),
          x = a.x - frame.x,
          y = a.y - frame.y,
          u = end.x - frame.x,
          v = end.y - frame.y;
        const dx = Math.max(26, (u - x) * 0.46),
          sag = Math.min(44, dx * 0.4);
        const d =
          'M' +
          x +
          ' ' +
          y +
          ' C' +
          (x + dx) +
          ' ' +
          (y + sag) +
          ' ' +
          (u - dx) +
          ' ' +
          (v + sag) +
          ' ' +
          u +
          ' ' +
          v;
        return `<g fill="none" stroke-linecap="round"><path d="${d}" stroke="#030c18" stroke-width="12"/>
    <path d="${d}" stroke="${devices[i][3]}" stroke-width="7"/>
    <path d="${d}" stroke="#fff9" stroke-width="2" ${won ? 'class="signal"' : 'transform="translate(0 -1.5)"'}/></g>`;
      })
      .join('');
  }
  function test() {
    if (links.includes(null) || won) return;
    host.querySelector('.techResult')?.remove();
    attempts++;
    const results = matches(links, ports);
    won = results.every(Boolean);
    if (won) {
      render(
        '3/3 jalur aktif dalam ' +
          attempts +
          ' uji. VLAN memisahkan lalu lintas tiap kelompok pada switch yang sama.',
        results
      );
      done();
    } else {
      cue('failed');
      render(
        'VLAN tidak cocok pada ' +
          devices
            .filter((_, i) => !results[i])
            .map((d) => d[0])
            .join(', ') +
          '. Pindahkan kabelnya.',
        results
      );
    }
  }
  start();
  const observer = new ResizeObserver(draw);
  observer.observe(host);
  return () => observer.disconnect();
}

// Waktu perangkat = waktu acuan + selisih jam perangkat.
export const referenceTime = (event) => event.time - event.offset;
function clock(t) {
  return (
    '02:' + String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0')
  );
}
export function timeline(host, done, cue) {
  const offset = 5 + Math.floor(Math.random() * 12),
    base = 840 + Math.floor(Math.random() * 20);
  const events = shuffle(['PC-07', 'NAS-02', 'CAM-04', 'SW-01']).map((device, i) => {
    const drift = [offset, 0, -offset, 0][i];
    return { device, time: base + i * 4 + drift, offset: drift };
  });
  const rows = shuffle(events);
  if (rows.every((row, i) => row === events[i])) rows.reverse();
  let selected = [];
  host.innerHTML = `<div class="jobHead"><div><small>LOG · 01 &nbsp; / &nbsp; SYNC</small><h3>Rekonstruksi waktu</h3></div>${icon('logs', 42)}</div>
  <p>Pilih catatan dari yang paling awal. Kurangi waktu layar dengan selisih jamnya. Jika jam terlambat (−), tambahkan selisih itu.</p>
  <div class="timeRows">${rows.map((r, i) => `<button data-row="${i}"><b>–</b><strong>${r.device}</strong><span>${clock(r.time)}</span><em>${r.offset > 0 ? '+' : ''}${r.offset} dtk</em></button>`).join('')}</div>
  <div class="jobFoot"><div class="feedback" role="status">Klik catatan yang sudah dipilih untuk membatalkan urutannya.</div>
   <button class="button secondary" data-reset>Acak ulang</button><button class="button primary" data-test disabled>Cek urutan</button></div>`;
  const check = host.querySelector('[data-test]'),
    msg = host.querySelector('.feedback');
  const buttons = [...host.querySelectorAll('[data-row]')];
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        selected = selected.includes(i) ? selected.filter((n) => n !== i) : [...selected, i];
        buttons.forEach((el, j) => {
          el.querySelector('b').textContent = selected.indexOf(j) + 1 || '–';
          el.setAttribute('aria-pressed', selected.includes(j));
        });
        check.disabled = selected.length !== rows.length;
        msg.textContent = selected.length + ' dari 4 catatan dipilih.';
        cue('click');
      })
  );
  host.querySelector('[data-reset]').onclick = () => timeline(host, done, cue);
  check.onclick = () => {
    const ordered = selected.map((i) => rows[i]);
    const swap = ordered.findIndex(
      (r, i) => i > 0 && referenceTime(r) < referenceTime(ordered[i - 1])
    );
    if (swap !== -1) {
      msg.textContent =
        ordered[swap].device +
        ' seharusnya lebih awal dari ' +
        ordered[swap - 1].device +
        '. Periksa kembali selisih jam.';
      cue('failed');
      return;
    }
    buttons.forEach((b) => (b.disabled = true));
    check.disabled = true;
    msg.textContent =
      'Sinkron! Waktu acuan ' + ordered.map((r) => clock(referenceTime(r))).join(' → ');
    done();
  };
}

export function copies(host, done, cue) {
  const raw = Array.from({ length: 12 }, () => Math.floor(Math.random() * 200) + 28);
  // Satu salinan utuh, dua salinan lain hanya berbeda satu byte acak.
  const [first, second] = shuffle(raw.map((_, i) => i));
  const cards = shuffle(
    [-1, first, second].map((change) => raw.map((v, i) => (i === change ? v ^ 16 : v)))
  );
  const show = (data) =>
    data
      .map(
        (v) =>
          `<span style="--level:${v / 2.55}%">${v.toString(16).padStart(2, '0').toUpperCase()}</span>`
      )
      .join('');
  host.innerHTML = `<div class="jobHead"><div><small>LAB · 03 &nbsp; / &nbsp; HEX</small><h3>Cari salinan identik</h3></div>${icon('files', 42)}</div>
  <p>Bandingkan 12 byte contoh di bawah. Pilih salinan dengan semua nilai yang sama persis.</p>
  <div class="hex"><div><b>Asli</b>${show(raw)}</div>${cards.map((r, i) => `<button data-copy="${i}"><b>${'ABC'[i]}</b>${show(r)}</button>`).join('')}</div>
  <div class="jobFoot"><div class="feedback" role="status">Tinggi batang mewakili nilai setiap byte.</div><button class="button secondary" data-reset>Acak ulang</button></div>`;
  host.querySelector('[data-reset]').onclick = () => copies(host, done, cue);
  const buttons = host.querySelectorAll('[data-copy]');
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        const bad = cards[i].findIndex((v, j) => v !== raw[j]),
          msg = host.querySelector('.feedback');
        if (bad !== -1) {
          b.querySelectorAll('span')[bad].classList.add('diff');
          b.disabled = true;
          msg.textContent = 'Byte ke-' + (bad + 1) + ' berbeda. Coba salinan lain.';
          cue('failed');
          return;
        }
        buttons.forEach((el) => (el.disabled = true));
        b.setAttribute('aria-pressed', 'true');
        msg.textContent =
          '12 byte cocok. Untuk membandingkan berkas utuh, periksa juga hash seluruh berkas.';
        done();
      })
  );
}
