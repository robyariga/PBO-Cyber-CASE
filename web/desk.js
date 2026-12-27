import { escape } from './guide.js?v=gerak5';

export function attempt(a) {
  return { runId: a.id, revision: a.desk.revision };
}
export function relationship(pins, link) {
  return [pins[link.from].label, link.kind, pins[link.to].label].map(escape).join(' → ');
}
export function place(i) {
  return { x: 22 + (i % 4) * 245, y: 32 + (Math.floor(i / 4) % 3) * 178 };
}
export function wall({ a, save, cue, toast }) {
  const host = document.getElementById('wall'),
    pins = Object.entries(a.pins);
  let list = matchMedia('(max-width:760px)').matches,
    first = '',
    scale = innerHeight < 850 ? 0.8 : 1,
    busy = false;
  let { positions, links } = structuredClone(a.desk);
  const kinds = ['sesi sama', 'terjadi sebelum', 'mendukung', 'bertentangan'];
  host.innerHTML = `<div class="wallTools">
  <label>Hubungan<select id="meaning"><option value="">Pilih makna…</option>${kinds.map((k) => `<option>${k}</option>`).join('')}</select></label>
  <button id="layout" class="secondary button"></button><button id="smaller" aria-label="Perkecil" class="secondary button">−</button>
  <button id="bigger" aria-label="Perbesar" class="secondary button">+</button>
  <button id="resetPins" class="secondary button">Atur ulang posisi</button>
  <span id="boardSaved" role="status">Tersimpan</span></div>
  <p id="wallHint" role="status"></p><div class="scrollWall"><div class="cork"></div></div><div id="threads"></div>`;
  const q = (s) => host.querySelector(s),
    cork = q('.cork'),
    meaning = q('#meaning');
  const coords = (id) => positions[id] ?? place(pins.findIndex(([k]) => id === k));
  function hint() {
    q('#wallHint').textContent = first
      ? 'Dari ' + a.pins[first].label + ' • pilih tujuan, atau pilih lagi untuk batal.'
      : 'Pilih makna, lalu dua simpul. Geser atau pakai tombol panah. Centang garis untuk membawanya ke laporan.';
  }
  // Selama satu revisi disimpan, hentikan perubahan kedua. Jika server menolak,
  // pulihkan posisi dan garis dari revisi terakhir yang berhasil.
  async function commit(sound) {
    if (busy) return;
    busy = true;
    host.inert = true;
    q('#boardSaved').textContent = 'Menyimpan…';
    try {
      a = await save({ ...attempt(a), positions, links });
      q('#boardSaved').textContent = 'Tersimpan';
      if (sound) cue('link');
    } catch (e) {
      ({ positions, links } = structuredClone(a.desk));
      toast(e.message);
      q('#boardSaved').textContent = 'Belum tersimpan';
    } finally {
      busy = false;
      host.inert = false;
      paint();
    }
  }
  function lines() {
    if (list) return;
    q('svg').innerHTML = links
      .map(({ from, to, kind, cite }) => {
        let p = coords(from),
          t = coords(to);
        const x = p.x + 87,
          y = p.y + 11,
          u = t.x + 87,
          v = t.y + 11;
        const middleX = (x + u) / 2,
          middleY = (y + v) / 2;
        const top = Math.max(14, Math.min(y, v) - 20);
        const bend = 2 * (middleY - top);
        return `<path d="M ${x} ${y} Q ${middleX} ${middleY - bend} ${u} ${v}" fill="none" stroke="${cite ? '#ffd15f' : '#ff735b'}" stroke-width="4"/>
    <text x="${(x + u) / 2}" y="${Math.max(17, top - 4)}" text-anchor="middle">${escape(kind)}</text>`;
      })
      .join('');
  }
  function select(id) {
    if (busy) return;
    if (!meaning.value) {
      meaning.focus();
      toast('Pilih makna hubungan terlebih dahulu.');
      return;
    }
    if (first && first !== id) {
      if (links.some((l) => [l.from, l.to].includes(first) && [l.from, l.to].includes(id))) {
        toast('Sudah dihubungkan. Hapus garis lama untuk mengganti makna.');
        first = '';
        paint();
        return;
      }
      links.push({ from: first, to: id, kind: meaning.value, cite: false });
      first = '';
      commit(true);
    } else {
      first = first ? '' : id;
      for (const b of host.querySelectorAll('[data-pin]'))
        b.setAttribute('aria-pressed', String(first === b.dataset.pin));
      hint();
    }
  }
  function paint() {
    if (!host.isConnected) return;
    hint();
    q('#layout').textContent = list ? 'Tampilan papan' : 'Daftar';
    for (const id of ['#smaller', '#bigger', '#resetPins']) q(id).hidden = list;
    cork.classList.toggle('asList', list);
    cork.style.zoom = list ? 1 : scale;
    cork.innerHTML =
      (list ? '' : '<svg width="984" height="550" aria-hidden="true"></svg>') +
      pins
        .map(([id, pin], i) => {
          let { x, y } = coords(id);
          return `<button data-pin="${escape(id)}" aria-pressed="${first === id}" data-type="${escape(pin.type)}" style="left:${x}px;top:${y}px;--tilt:${((i % 3) - 1) * 2}deg"><small>${escape(pin.type)}</small>${escape(pin.label)}</button>`;
        })
        .join('');
    lines();
    q('#threads').innerHTML =
      links
        .map(
          (l, i) =>
            `<div class="thread"><label><input type="checkbox" data-carry="${i}" ${l.cite ? 'checked' : ''}> ${relationship(a.pins, l)}</label><button class="link-action" data-cut="${i}">Hapus garis</button></div>`
        )
        .join('') || '<small>Belum ada garis. Bukti dan saksi akan muncul setelah diperiksa.</small>';
    for (const el of cork.querySelectorAll('[data-pin]')) {
      let drag,
        skip = false;
      const id = el.dataset.pin;
      el.onclick = () => {
        if (!skip) select(id);
        skip = false;
      };
      if (list) continue;
      const move = (x, y) => {
        const point = (positions[id] = {
          x: Math.max(0, Math.min(804, Math.round(x))),
          y: Math.max(0, Math.min(456, Math.round(y))),
        });
        el.style.left = point.x + 'px';
        el.style.top = point.y + 'px';
        lines();
      };
      el.onpointerdown = (e) => {
        skip = false;
        drag = { ...coords(id), ox: e.clientX, oy: e.clientY };
        el.setPointerCapture(e.pointerId);
      };
      el.onpointermove = (e) => {
        if (!drag) return;
        const dx = (e.clientX - drag.ox) / scale,
          dy = (e.clientY - drag.oy) / scale;
        if (Math.hypot(dx, dy) > 4) {
          skip = true;
          move(drag.x + dx, drag.y + dy);
        }
      };
      el.onpointerup = el.onpointercancel = () => {
        drag = null;
        if (skip) commit(false);
      };
      el.onkeydown = (e) => {
        const dir = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[
          e.key
        ];
        if (!dir) return;
        e.preventDefault();
        const { x, y } = coords(id);
        move(x + dir[0], y + dir[1]);
        commit(false).then(() =>
          [...cork.querySelectorAll('[data-pin]')].find((b) => b.dataset.pin === id)?.focus()
        );
      };
    }
  }
  host.addEventListener('click', (e) => {
    e.stopPropagation();
    const b = e.target.closest('button');
    if (!b || busy) return;
    if (b.dataset.cut !== undefined) {
      links.splice(+b.dataset.cut, 1);
      commit(false);
    } else if (b.id === 'layout') {
      list = !list;
      paint();
    } else if (b.id === 'resetPins') {
      positions = {};
      commit(false);
    } else if (['smaller', 'bigger'].includes(b.id)) {
      scale = Math.max(0.6, Math.min(1.8, scale + (b.id === 'bigger' ? 0.2 : -0.2)));
      paint();
    }
  });
  host.onchange = (e) => {
    const i = e.target.dataset.carry;
    if (i !== undefined) {
      links[i].cite = e.target.checked;
      commit(false);
    } else if (e.target === meaning) {
      first = '';
      paint();
    }
  };
  paint();
}
