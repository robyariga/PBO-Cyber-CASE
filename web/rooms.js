import { createFloor } from './navigation.js?v=v2';
import { elevator } from './office.js?v=v2';

// Peralatan besar menempel ke dinding belakang. Sisi yang bisa dipakai
// diturunkan dari lebar peralatan agar label, klik dan E selalu sejalan.
function device(id, name, x, width, top, bottom, icon) {
  return {
    id,
    name,
    x,
    y: bottom + 32,
    icon,
    kind: 'device',
    box: [x - width / 2, top, width, bottom - top],
    front: [x - width / 2 - 4, x + width / 2 + 4, bottom + 7, bottom + 72],
  };
}
function room(name, objects) {
  const spawn = { x: 568, y: 529 };
  const obstacles = { left: [30, 590, 164, 840], right: [980, 590, 1140, 840] };
  // Sisakan lorong lebar di antara petugas, lift, dan muka semua rak.
  const server = name === 'Ruang Server';
  const guard = {
    id: server ? 'raka' : 'naya',
    name: server ? 'Raka · Petugas server' : 'Naya · Operator CCTV',
    kind: 'npc',
    x: 770,
    y: 628,
    box: [752, 540, 36, 88],
  };
  obstacles.guard = [750, 600, 790, 634];
  for (const o of objects) {
    const [x, , w] = o.box;
    obstacles[o.id] = [x, 268, x + w, o.front[2] - 7];
  }
  const floor = createFloor({ spawn, obstacles, bounds: [72, 322, 1080, 831] });
  return { name, spawn, floor, objects: [...objects, guard, elevator] };
}
export const rooms = {
  server: room('Ruang Server', [
    device('backup', 'Arsip A', 236, 224, 172, 428, 'files'),
    device('rack', 'Pasang kabel', 576, 300, 195, 460, 'network'),
    device('history', 'Jurnal server', 906, 216, 172, 428, 'logs'),
  ]),
  studio: room('Ruang CCTV', [
    device('radio', 'Radio ke Raka', 208, 184, 256, 426, 'sound'),
    device('camera', 'Kamera rak', 576, 464, 155, 454, 'eye'),
    device('manifest', 'Salinan A dan B', 937, 180, 222, 426, 'journal'),
  ]),
};
const cyan = '#7ef6db',
  gold = '#ffcb78',
  ink = '#080e20';
// Gambar tembok, ubin, furnitur dan lampu statis hanya ketika berganti ruang.
export function paintRoom(c, art, id) {
  c.save();
  const server = id === 'server',
    accent = server ? cyan : gold;
  const r = (x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  };
  const label = (x, y, s, size = 14, col = accent) => {
    c.fillStyle = col;
    c.textAlign = 'center';
    c.font = size + 'px Plex,monospace';
    c.fillText(s, x, y);
  };
  function light(x, y, radius, col) {
    const glow = c.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, col);
    glow.addColorStop(1, 'transparent');
    r(x - radius, y - radius, radius * 2, radius * 2, glow);
  }
  function frame(x, y, w, h, col) {
    r(x - 3, y - 3, w + 6, h + 8, ink);
    r(x, y, w, h, col);
    r(x, y, w, 3, '#ffffff48');
    r(x + 3, y + h - 5, w - 6, 5, '#0006');
  }
  r(0, 0, 1152, 880, '#0b1223');
  for (let x = 60; x < 1080; x += 68) {
    frame(x, 50, 66, 292, server ? '#1c3146' : '#3c3048');
    r(x + 8, 80, 49, 208, '#10182a44');
  }
  for (let y = 318; y < 880; y += 40)
    for (let x = 60; x < 1080; x += 60) {
      r(x, y, 59, 39, (x / 60 + y) % 3 === 0 ? '#2c3951' : '#29344b');
      r(x, y, 59, 1, '#ffffff19');
      r(x, y, 1, 39, '#ffffff12');
      r(x + 4, y + 4, 2, 2, '#131e31');
    }
  const shade = c.createLinearGradient(0, 312, 0, 880);
  shade.addColorStop(0, '#030617f0');
  shade.addColorStop(0.55, server ? '#15596a44' : '#834c442b');
  shade.addColorStop(1, '#080a1cd1');
  r(58, 312, 1034, 568, shade);
  for (let x of [95, 1052]) frame(x, 68, 13, 246, '#354057');
  for (let y of [61, 78, 302]) frame(54, y, 1044, 9, '#344359');
  for (const x of [244, 576, 908]) {
    frame(x - 74, 73, 148, 14, '#566078');
    r(x - 65, 84, 130, 7, accent);
    light(x, 97, 210, server ? '#59def445' : '#ffab5e52');
    light(x, 516, 145, server ? '#53c8ff23' : '#ef9b5f30');
  }
  for (const x of [318, 830]) {
    r(x, 478, 4, 349, accent + '60');
    for (let y = 477; y < 819; y += 44) r(x + 6, y, 5, 20, accent + '50');
  }
  for (const o of rooms[id].objects) {
    if (o === elevator || o.kind === 'npc') continue;
    const [x, y, w, h] = o.box,
      mid = o.x;
    r(x - 10, y + h - 14, w + 22, 32, '#04091999');
    if (server && o.id !== 'rack') {
      // Dua kabinet utuh. Gunakan ukuran kotak objek, tanpa memotong atlas kantor.
      const archive = o.id === 'backup';
      const hue = archive ? cyan : '#9bbcff';
      frame(x, y, w, h, '#41546b');
      frame(x + 9, y + 8, w - 18, h - 17, '#0b1528');
      label(mid, y + 36, archive ? 'NAS  /  A' : 'LOG  /  01', 18, hue);
      for (let i = 0; i < 5; i++) {
        const line = y + 49 + i * 37;
        frame(x + 18, line, w - 36, 32, '#33455c');
        for (let j = 0; j < 3; j++) {
          const slot = x + 26 + j * 46;
          r(slot, line + 6, 42, 19, '#0c1627');
          r(slot + 4, line + 9, 33, 4, '#60748d');
          for (let k = 0; k < 5; k++) r(slot + 5 + 6 * k, line + 16, 3, 5, '#29455f');
        }
        r(x + w - 40, line + 10, 11, 5, i === 2 ? gold : hue);
        r(x + w - 40, line + 19, 11, 3, hue);
      }
      light(mid, y + h - 6, 90, archive ? '#4deada35' : '#68adff38');
    } else if (server) {
      frame(x, y, w, h, '#4d6279');
      frame(x + 12, y + 14, w - 24, h - 32, '#151f35');
      label(mid, y + 45, 'SWITCH    /    01', 18);
      for (let i = 0; i < 3; i++) {
        const yy = y + 62 + i * 54,
          color = ['#69d5fc', gold, '#c499ff'][i];
        frame(x + 24, yy, w - 48, 44, '#304359');
        label(x + 61, yy + 28, 'VLAN ' + (i + 1) + '0', 12, color);
        for (let j = 0; j < 6; j++) {
          const xx = x + 103 + j * 27;
          r(xx, yy + 12, 21, 19, ink);
          r(xx + 4, yy + 24, 13, 4, '#b18d57');
          r(xx, yy + 6, 6, 3, color);
        }
      }
    } else if (o.id === 'camera') {
      frame(x, y, w, h - 68, '#44435d');
      for (let i = 0; i < 6; i++) {
        const xx = x + 8 + (i % 3) * 151,
          yy = y + 8 + Math.floor(i / 3) * 107;
        frame(xx, yy, 144, 100, ink);
        const [sx, sy] = [
          [116, 90],
          [700, 200],
          [935, 363],
          [320, 610],
          [1030, 105],
          [1212, 535],
        ][i];
        c.drawImage(art, sx, sy, 320, 222, xx + 2, yy + 3, 140, 94);
        r(xx + 2, yy + 3, 140, 94, '#08939236');
        for (let k = 0; k < 94; k += 4) r(xx + 2, yy + 3 + k, 140, 1, '#04122555');
        r(xx + 6, yy + 73, 49, 19, ink);
        label(xx + 30, yy + 87, 'CH 0' + (i + 1), 12, cyan);
      }
      frame(x, y + h - 76, w, 76, '#3e3348');
      frame(x - 4, y + h - 81, w + 8, 46, '#965f48');
      for (const dx of [-115, 30])
        c.drawImage(art, 300, 495, 87, 20, mid + dx, y + h - 69, 100, 22);
    } else {
      frame(x, y, w, h, '#434159');
      if (o.id === 'manifest') {
        for (let i = 0; i < 2; i++) {
          frame(x + 10, y + 10 + 92 * i, w - 20, 84, ink);
          label(mid, y + 45 + 92 * i, i ? 'B   02.20' : 'A   02.00', 17, i ? gold : cyan);
          for (let j = 0; j < 11; j++)
            r(x + 24 + 12 * j, y + 62 + 92 * i, 7, 12, i ? '#d89c58' : '#3bbba7');
        }
      } else {
        frame(x + 12, y + 14, w - 24, h - 30, ink);
        label(mid, y + 45, 'NAYA   /   03', 16);
        for (let j = 0; j < 29; j++) {
          const k = Math.abs(Math.sin(j * 2) * Math.cos(j / 3)) * 28 + 2;
          r(x + 20 + j * 5, y + 84 - k, 3, k * 2, cyan);
        }
        r(x + 21, y + 121, w - 42, 6, '#384a5c');
        r(x + 73, y + 117, 5, 14, gold);
      }
    }
  }
  for (let x of [54, 980]) {
    frame(x, 586, 118, 253, '#252d48');
    for (let y of [602, 685, 768]) {
      frame(x + 9, y, 100, 59, '#414e63');
      r(x + 37, y + 17, 40, 6, ink);
      r(x + 40, y + 35, 33, 10, '#c2b4a2');
    }
  }
  const title = server ? '02    /    SERVER' : '03    /    CCTV';
  label(576, 668, title, 24, '#c6e0f589');
  label(576, 694, 'UNIT FORENSIK DIGITAL', 12, '#d4e9f27a');
  frame(450, 820, 238, 58, '#3c485d');
  for (let x = 461; x < 680; x += 20) r(x, 829, 11, 8, accent);
  c.restore();
}
export function roomLights(c, id, time, modules) {
  const online = modules?.has('rack') || id === 'studio';
  c.save();
  if (id === 'server') {
    for (let row = 0; row < 3; row++) {
      const y = 285 + 54 * row;
      c.fillStyle = online ? cyan : gold;
      c.globalAlpha = 0.82 + Math.sin(time * 4 + row) * 0.18;
      c.fillRect(536, y - 12, 13, 6);
      if (online) {
        c.beginPath();
        c.moveTo(540, y - 8);
        c.bezierCurveTo(540, y + 28, 683, y + 23, 675, y - 8);
        c.strokeStyle = [cyan, gold, '#d099ff'][row];
        c.lineWidth = 5;
        c.stroke();
      }
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const x = 353 + (i % 3) * 151,
        y = 164 + Math.floor(i / 3) * 107;
      if (!online) {
        c.fillStyle = '#0b1125eb';
        c.fillRect(x, y, 143, 98);
      }
      c.fillStyle = online ? cyan : gold;
      c.fillRect(x + 115, y + 10, 10, 5);
      c.fillStyle = '#affffa30';
      c.fillRect(x, y + Math.floor((time * 27 + i * 11) % 95), 140, 2);
    }
  }
  c.restore();
}
