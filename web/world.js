import { paintExpandedOffice } from './floor.js?v=v2';
import { paintOffice25D, drawCharacter25D } from './visuals25.js?v=gerak5';

import { W, H, spawn, mainFloor } from './navigation.js?v=v2';
import {
  OBJECTS,
  INTERACTION_RADIUS,
  NETWORK_TOP,
  LOUNGE_TOP,
  interactionDistance,
  hit,
} from './office.js?v=v2';
import { rooms, paintRoom, roomLights } from './rooms.js?v=03';
export { OBJECTS };

const staff = OBJECTS.filter((o) => o.kind === 'npc').map((o) => ({
  ...o,
  ...{
    raka: { sprite: 1, coat: '#dfd7cd', hair: '#443b41' },
    sari: { sprite: 2, coat: '#d6d0cd', hair: '#72504b', skin: '#ddb997' },
    naya: { sprite: 3, coat: '#8294bb', hair: '#263646', skin: '#b88e74' },
  }[o.id],
}));

// World menghubungkan input, simulasi dan gambar. Aturan peta tetap bisa diuji tanpa DOM.
export class World {
  constructor(canvas, { interact, hint, move, room, toast, blocked }) {
    this.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.callbacks = { interact, hint, move, room, toast, blocked };
    this.player = { ...spawn, dir: 0, step: 0, moving: false };
    this.keys = new Set();
    this.path = [];
    this.enabled = false;
    this.target = null;
    this.hover = null;
    this.quest = null;
    this.time = 0;
    this.background = document.createElement('canvas');
    this.canvas.width = this.background.width = 1672;
    this.canvas.height = this.background.height = 1176;
    for (const ctx of [this.ctx, this.background.getContext('2d')])
      ctx.setTransform(1672 / W, 0, 0, 1176 / H, 0, 0);
    paintOffice25D(this.background.getContext('2d'));
    this.roomId = 'office';
    this.officeArt = new Image();
    this.officeArt.onload = () => {
      this.paintRoom();
    };
    this.officeArt.onerror = () =>
      this.callbacks.toast(
        'Gambar kantor tidak dapat dimuat. Periksa file game lalu jalankan ulang.',
      );
    this.officeArt.src = new URL('office-25d.png', import.meta.url).href;
    this.walkSheet = new Image();
    this.walkSheet.src = new URL('langkah.png', import.meta.url).href;
    this.sprites = new Image();
    this.sprites.src = new URL('characters-25d.png', import.meta.url).href;
    // Input manual membatalkan tujuan otomatis agar dialog tidak terbuka
    // setelah pemain berubah pikiran.
    window.addEventListener('keydown', (e) => {
      if (
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        !this.enabled ||
        blocked() ||
        /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)
      )
        return;
      if (
        [
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
          'w',
          'a',
          's',
          'd',
          'W',
          'A',
          'S',
          'D',
          'e',
          'E',
        ].includes(e.key)
      ) {
        e.preventDefault();
        if (e.key.toLowerCase() === 'e') {
          if (!e.repeat) this.interact();
        } else {
          this.keys.add(e.key.toLowerCase());
          this.path = [];
          this.target = null;
        }
      }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.stop());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.stop();
    });
    canvas.addEventListener('pointermove', (e) => {
      const p = this.point(e);
      this.hover = this.objects.find((o) => this.hit(o, p)) || null;
      canvas.style.cursor = this.hover ? 'pointer' : 'crosshair';
    });
    canvas.addEventListener('pointerleave', () => (this.hover = null));
    canvas.addEventListener('click', (e) => {
      if (!this.enabled || blocked()) return;
      canvas.focus();
      const p = this.point(e),
        obj = this.objects.find((o) => this.hit(o, p));
      if (obj) this.go(obj.x, obj.y, obj);
      else this.go(p.x, p.y);
    });
    document.querySelectorAll('[data-move]').forEach((b) => {
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        if (this.enabled && !blocked()) {
          this.path = [];
          this.target = null;
          this.keys.add(b.dataset.move.toLowerCase());
        }
      });
      for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
        b.addEventListener(event, () => this.keys.delete(b.dataset.move.toLowerCase()));
    });
    // Saat diam, gambar ulang lebih jarang untuk mengurangi beban kanvas.
    let prev = performance.now();
    const frame = (t) => {
      const dt = (t - prev) / 1000;
      prev = t;
      this.time = t / 1000;
      if (this.enabled && !document.hidden && !blocked()) {
        this.tick(dt);
        if (
          this.wasMoving ||
          this.player.moving ||
          this.path.length ||
          this.hover !== this.previousHover ||
          !this.lastFrame ||
          t - this.lastFrame > 75
        ) {
          this.draw();
          this.wasMoving = this.player.moving;
          this.lastFrame = t;
          this.previousHover = this.hover;
        }
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  get objects() {
    return rooms[this.roomId]?.objects ?? this.officeObjects ?? OBJECTS;
  }
  get floor() {
    return rooms[this.roomId]?.floor ?? this.officeFloor ?? mainFloor;
  }
  paintRoom() {
    if (!this.officeArt.naturalWidth) return;
    const ctx = this.background.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    if (this.roomId === 'office') paintExpandedOffice(ctx, this.officeArt);
    else paintRoom(ctx, this.officeArt, this.roomId);
  }
  enter(id, position) {
    this.roomId = id;
    this.hover = null;
    this.stop();
    const dest = position ?? rooms[id]?.spawn ?? spawn;
    this.setPosition(dest.x, dest.y);
    this.player.dir = 3;
    this.paintRoom();
    this.lastFrame = 0;
  }
  point(e) {
    const b = this.canvas.getBoundingClientRect();
    return { x: ((e.clientX - b.left) * W) / b.width, y: ((e.clientY - b.top) * H) / b.height };
  }
  hit(o, p) {
    return hit(o, p, this.enabled ? this.quest : null);
  }
  stop() {
    this.keys.clear();
    this.path = [];
    this.target = null;
    this.player.moving = false;
    this.lastFrame = 0;
  }
  setPosition(x, y) {
    this.stop();
    Object.assign(this.player, this.floor.restorePosition(x, y));
  }
  free(x, y) {
    return this.floor.canStand(x, y);
  }
  nearest(p = this.player) {
    let best = null,
      d = INTERACTION_RADIUS;
    for (const o of this.objects) {
      const dist = interactionDistance(o, p);
      if (dist < d) {
        d = dist;
        best = o;
      }
    }
    return best;
  }
  interact(o = this.nearest()) {
    if (this.callbacks.blocked() || !this.enabled) return;
    if (
      !o ||
      !this.free(this.player.x, this.player.y) ||
      interactionDistance(o, this.player) >= INTERACTION_RADIUS
    ) {
      this.callbacks.toast(
        'Dekati meja atau petugas, lalu tekan E. Kamu juga bisa langsung mengekliknya.',
      );
      return;
    }
    this.stop();
    if (o.front || o.id === 'board') this.player.dir = o.face ?? 3;
    else this.player.dir = this.player.x > o.x ? 1 : 2;
    if (this.ctx) this.draw();
    this.callbacks.interact(o);
  }
  go(x, y, target = null) {
    if (!this.enabled || this.callbacks.blocked()) return;
    if (!target && !this.free(x, y)) {
      this.stop();
      this.callbacks.toast('Pilih lantai kosong untuk berjalan.');
      return;
    }
    // Sisakan ruang agar wajah saksi tetap terlihat ketika pemain tiba.
    const besideWitness = (p) => target?.kind !== 'npc' || Math.abs(p.x - target.x) >= 54;
    if (
      target &&
      besideWitness(this.player) &&
      this.nearest()?.id === target.id
    ) {
      this.interact(target);
      return;
    }
    // Meja tujuan menerima pemain dari sisi yang dapat dipakai. Papan misi
    // tetap memiliki titik tujuan spesifik agar pemain berhenti di depannya.
    const arrived = target
      ? (point) => {
          if (target.kind === 'npc')
            return (
              // Di tepi meja, pastikan E tetap menyapa orang yang dituju.
              besideWitness(point) &&
              Math.abs(point.y - target.y) <= 23 &&
              interactionDistance(target, point) < INTERACTION_RADIUS &&
              this.nearest(point)?.id === target.id
            );
          if (target.front)
            return (
              Math.abs(point.x - target.x) <= 16 &&
              Math.abs(point.y - target.y) <= 8 &&
              this.nearest(point)?.id === target.id
            );
          return point.x === target.x && point.y === target.y;
        }
      : null;
    this.path = this.floor.findRoute(this.player, { x, y }, arrived);
    if (!this.path.length) {
      this.stop();
      this.callbacks.toast('Jalur terhalang. Coba titik lantai di dekatnya.');
      return;
    }
    this.target = target;
    this.keys.clear();
  }
  tick(dt) {
    const p = this.player;
    p.moving = false;
    if (!this.enabled || this.callbacks.blocked()) {
      this.keys.clear();
      return;
    }
    let dx = 0,
      dy = 0;
    const k = this.keys;
    if (k.has('w') || k.has('arrowup')) dy--;
    if (k.has('s') || k.has('arrowdown')) dy++;
    if (k.has('a') || k.has('arrowleft')) dx--;
    if (k.has('d') || k.has('arrowright')) dx++;
    // Normalisasi arah supaya langkah diagonal tidak lebih cepat. Batasi lompatan setelah tab tersendat.
    const budget = 157 * (this.speed || 1) * Math.min(dt, 0.05);
    const move = (vx, vy) => {
      const x = p.x,
        y = p.y;
      this.floor.slide(p, vx, vy);
      const ax = p.x - x,
        ay = p.y - y,
        d = Math.hypot(ax, ay);
      if (d < 0.001) return false;
      p.dir = Math.abs(ax) > Math.abs(ay) ? (ax > 0 ? 2 : 1) : ay > 0 ? 0 : 3;
      p.moving = true;
      p.step = (p.step || 0) + (d * Math.PI) / 39;
      this.callbacks.move(p);
      return true;
    };
    if (dx || dy || this.path.length) this.hover = null;
    if (dx || dy) {
      const distance = Math.hypot(dx, dy);
      move((dx * budget) / distance, (dy * budget) / distance);
    } else {
      let left = budget;
      while (this.path.length && left > 0.0001) {
        const dest = this.path[0],
          vx = dest.x - p.x,
          vy = dest.y - p.y,
          d = Math.hypot(vx, vy);
        const stride = Math.min(d, left);
        if (d > 0.001 && !move((vx * stride) / d, (vy * stride) / d)) {
          this.stop();
          break;
        }
        if (Math.hypot(dest.x - p.x, dest.y - p.y) > 0.001) break;
        p.x = dest.x;
        p.y = dest.y;
        left -= stride;
        this.path.shift();
        if (!this.path.length && this.target) {
          this.interact(this.target);
          return;
        }
      }
    }
    const near = this.nearest();
    this.callbacks.hint(near);
    this.callbacks.room(
      p.x < 420 ? '01 — FORENSIK' : p.x < 820 ? '02 — ANALISIS' : '03 — JARINGAN DAN MISI',
    );
  }
  rect(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  }
  text(c, s, x, y, color = '#9bafbc', size = 9) {
    c.font = size + 'px Consolas,monospace';
    c.fillStyle = color;
    c.fillText(s, x, y);
  }
  drawForeground(c) {
    if (!this.officeArt.naturalWidth) return;
    const { x, y } = this.player;
    let mask;
    if (y < 340 && x <= 445) {
      mask = this.logsMask ??= new Path2D(
        'M71 349 L78 342 H92 L94 316 L117 293 L140 304 L143 322 H148 V300 L229 292 L315 299 V345 H323 V312 L382 306 V347 L403 335 L429 349 V366 H71 Z',
      );
    } else if (y >= 536 && y < 634 && x >= 55 && x < 499) {
      mask = this.filesMask ??= new Path2D(
        'M85 548 V518 H138 V480 L228 469 L325 476 V520 L355 510 L340 490 L344 474 L367 463 L400 486 V543 H414 V497 H470 V548 Z',
      );
    } else if (y >= 280 && y < NETWORK_TOP && x >= 570 && x <= 860) {
      mask = this.networkMask ??= new Path2D(
        'M594 365 V337 H607 V310 H648 V337 H656 V291 L741 299 L743 299 L820 315 V338 H830 L837 365 Z',
      );
    } else if (y >= 560 && y < LOUNGE_TOP && x >= 790 && x <= 1030) {
      // Siluet sandaran kiri, tanaman di atas meja, dan sandaran kanan pada gambar kantor.
      mask = this.loungeMask ??= new Path2D(`
    M844 510 L840 457 Q852 446 879 443 Q891 443 892 452 L894 481
    L899 477 L908 475 L902 467 L916 469 L914 460 L922 464 L925 471
    L932 465 L940 466 L935 472 Q943 472 947 481
    L949 452 Q951 443 960 445 Q980 448 995 461 L1004 464 L1002 510 Z`);
    } else return;
    c.save();
    // Geser siluet bersama perabot saat menggambar pemain di belakangnya.
    const offset = mask === this.filesMask ? 96 : mask === this.loungeMask ? 128 : 0;
    c.translate(0, offset);
    c.clip(mask);
    c.translate(0, -offset);
    c.drawImage(this.background, 0, 0, W, H);
    c.restore();
  }
  drawTrophy(c) {
    const x = this.officeArt.naturalWidth ? 608 : 482,
      y = this.officeArt.naturalWidth ? 213 : 532;
    if (this.trophy) {
      c.drawImage(this.trophy, x - 2, y);
      return;
    }
    const sprite = document.createElement('canvas');
    sprite.width = 32;
    sprite.height = 30;
    this.trophy = sprite;
    const brush = sprite.getContext('2d');
    const art = [
      '..ggggggggg..',
      '..ywwyyyyyb..',
      'gggyyyyyyyggg',
      'y.yyyyyyyyb.y',
      'y.ywyyyyybb.y',
      '.ggywwyybbgg.',
      '...gyyybbg...',
      '....ggbbg....',
      '.....gyb.....',
      '.....gyb.....',
      '....gyybg....',
      '...ddddddd...',
      '..ddgyyygdd..',
      '..ddddddddd..',
    ];
    const colors = { g: '#bd7028', y: '#ffce55', w: '#fff6bb', b: '#df8825', d: '#41283b' };
    this.rect(brush, 0, 26, 32, 4, '#110e2377');
    art.forEach((row, j) =>
      [...row].forEach((pixel, i) => {
        if (colors[pixel]) this.rect(brush, 2 + i * 2, j * 2, 2, 2, colors[pixel]);
      }),
    );
    c.drawImage(sprite, x - 2, y);
  }
  draw() {
    const c = this.ctx;
    c.clearRect(0, 0, W, H);
    c.drawImage(this.background, 0, 0, W, H);
    const annex = this.roomId !== 'office';
    if (annex) roomLights(c, this.roomId, this.reduceMotion ? 0 : this.time, this.modules);
    if (!annex && this.enabled && this.completed) this.drawTrophy(c);
    // Lampu di bingkai monitor menyala saat modul teknisi selesai.
    if (!annex)
      for (const [id, x, y] of [
        ['logs', 301, 350],
        ['network', 809, 367],
        ['files', 311, 636],
      ]) {
        if (!this.modules?.has(id)) continue;
        c.save();
        c.shadowColor = '#62ffc1';
        c.shadowBlur = 10;
        for (let i = 0; i < 3; i++) this.rect(c, x - 6 * i, y, 4, 3, '#76ffbc');
        c.restore();
      }
    // Gambar dari belakang ke depan menurut posisi kaki, lalu tutup bagian di balik monitor.
    const chars = [
      ...this.objects
        .filter((o) => o.kind === 'npc')
        .map((o) => ({ ...staff.find((n) => n.id === o.id), ...o })),
      { ...this.player, sprite: 0, player: true, coat: '#568f9e' },
    ];
    chars
      .sort((a, b) => a.y - b.y)
      .forEach((p) =>
        drawCharacter25D(c, p.x, p.y, {
          ...p,
          idle: this.reduceMotion ? 0 : Math.sin(this.time * 2 + p.sprite) * 1.2,
          dir: p.player ? p.dir : Number(this.player.x < p.x),
          sprites: this.sprites,
          walkSheet: this.walkSheet,
          reduced: this.reduceMotion,
        }),
      );
    if (!annex) this.drawForeground(c);
    const near = this.enabled && !this.callbacks.blocked() ? this.nearest() : null;
    for (const o of this.objects) {
      if (near?.id === o.id || (!near && this.hover?.id === o.id)) {
        const [x, y, w, h] = o.kind === 'npc' ? [o.x - 26, o.y - 96, 52, 100] : o.box;
        const size = Math.min(w * 0.25, 16);
        c.save();
        c.strokeStyle = o.id === this.quest ? '#ffcc76' : '#8bffec';
        c.lineWidth = 3;
        c.shadowColor = c.strokeStyle;
        c.shadowBlur = 9;
        for (const i of [0, 1])
          for (const j of [0, 1]) {
            const a = x + i * w,
              b = y + j * h;
            c.beginPath();
            c.moveTo(a + (1 - i * 2) * size, b);
            c.lineTo(a, b);
            c.lineTo(a, b + (1 - j * 2) * size);
            c.stroke();
          }
        c.restore();
      }
    }
    if (!this.path.length && !this.callbacks.blocked()) {
      const dock = this.hover?.front
        ? this.hover
        : this.objects.find((o) => o.id === this.quest && o.front);
      if (
        dock &&
        dock !== near &&
        (Math.abs(dock.x - this.player.x) > 32 ||
          this.player.y < dock.y ||
          this.player.y > dock.y + 100)
      ) {
        c.save();
        c.translate(dock.x, dock.y);
        c.globalAlpha = this.reduceMotion ? 0.74 : 0.72 + Math.sin(this.time * 3) * 0.16;
        c.fillStyle = '#24192aba';
        c.strokeStyle = dock.id === this.quest ? '#ffce76' : '#80fbe1';
        c.lineWidth = 1.8;
        c.beginPath();
        c.ellipse(0, 0, 18, 6, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.beginPath();
        c.moveTo(-5, 1);
        c.lineTo(0, -2);
        c.lineTo(5, 1);
        c.stroke();
        c.restore();
      }
    }
    if (this.path.length) {
      c.save();
      const p = this.path.at(-1);
      c.fillStyle = '#73ffe0';
      c.strokeStyle = '#a0fdea';
      c.lineWidth = 2;
      let from = this.player;
      c.setLineDash([2, 11]);
      c.lineCap = 'round';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(from.x, from.y);
      for (const q of this.path) c.lineTo(q.x, q.y);
      c.stroke();
      c.setLineDash([]);
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(p.x, p.y, 13, 6, 0, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
    if (annex) return;
    // Matikan denyut cahaya saat pemain memilih pengurangan gerak.
    if (this.officeArt.naturalWidth && !this.reduceMotion) {
      c.save();
      c.globalCompositeOperation = 'screen';
      for (const [x, y, r, color] of [
        [195, 333, 85, '#16ccff19'],
        [711, 334, 92, '#41dfff15'],
        [278, 596, 86, '#33ddff16'],
        [488, 204, 55, '#ff9a3420'],
      ]) {
        c.globalAlpha = 0.75 + 0.23 * Math.sin(this.time * 2 + x);
        const g = c.createRadialGradient(x, y, 1, x, y, r);
        g.addColorStop(0, color);
        g.addColorStop(1, 'transparent');
        c.fillStyle = g;
        c.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
      c.restore();
    }
    if (!annex && !this.reduceMotion && this.officeArt.naturalWidth) {
      c.save();
      c.globalCompositeOperation = 'screen';
      // Lampu aktivitas server dan garis pemindai pada layar log.
      const scan = (1 + Math.sin(this.time * 1.5)) * 0.5;
      c.fillStyle = '#61eeff60';
      c.fillRect(165, 308 + 44 * scan, 48, 1.5);
      c.fillStyle = '#58ffe2aa';
      c.fillRect(742, 323 + 16 * scan, 4, 2);
      for (let i = 0; i < 6; i++) {
        c.fillStyle = Math.sin(this.time * 4 + i * 9) > 0.2 ? '#79f8d582' : '#19344333';
        c.fillRect(111 + (i % 2) * 40, 115 + Math.floor(i / 2) * 29, 4, 2);
      }
      c.restore();
    }
  }
}
