import layout from './office.json?v=office5' with { type: 'json' };

// Semua ukuran menggunakan koordinat kanvas logis, terlepas dari resolusi layar.
export const W = 1152,
  H = 880;
// Grid kecil agar rute otomatis bisa dimulai tepat di tepi perabot.
const CELL = 4;
export const { spawn, obstacles } = layout;

// Setiap ruangan memiliki penghalang dan grid sendiri. Titik kamera
// tidak ikut dihitung supaya posisi kaki konsisten di semua layar.
export function createFloor({ bounds, obstacles, spawn }) {
  const [left, top, right, bottom] = bounds;
  const { halfWidth, front, back } = layout.foot;
  const blocks = Object.values(obstacles);

  // Sejajarkan aturan sentuh tepi ini dengan OfficeFloor.canStand di Java.
  // Hanya telapak kaki yang bertabrakan. Kepala boleh terlihat di depan meja.
  function canStand(x, y) {
    const l = x - halfWidth,
      r = x + halfWidth,
      t = y - back,
      b = y + front;
    return (
      l >= left &&
      r <= right &&
      t >= top &&
      b <= bottom &&
      !blocks.some(([x1, y1, x2, y2]) => r > x1 && l < x2 && b > y1 && t < y2)
    );
  }

  // Grid statis cukup dibangun sekali. Satu sel lebih kecil dari penghalang
  // tersempit sehingga dua tetangga mendatar/tegak tidak melompati benda.
  const cells = new Map();
  const key = (x, y) => y * W + x;
  for (let y = 0; y < H; y += CELL) {
    for (let x = 0; x < W; x += CELL) {
      if (canStand(x, y)) cells.set(key(x, y), { x, y });
    }
  }

  function restorePosition(x, y) {
    // Akun lama dibuat tepat di tengah meja log.
    if (
      (obstacles.terminalLog && x === 180 && y === 370) ||
      !Number.isFinite(x) ||
      !Number.isFinite(y)
    )
      return spawn;
    if (canStand(x, y)) return { x, y };
    let best = Infinity,
      nearest = spawn;
    for (const cell of cells.values()) {
      const d = (cell.x - x) ** 2 + (cell.y - y) ** 2;
      if (d < best) {
        best = d;
        nearest = cell;
      }
    }
    return nearest;
  }

  // Titik hasil WASD bisa berada di antara sel. Pastikan segmen pendek
  // menuju grid juga bebas, terutama ketika kaki tepat di sudut kursi.
  function visibleCell(p) {
    let best = Infinity,
      nearest = null;
    const x = Math.round(p.x / CELL) * CELL,
      y = Math.round(p.y / CELL) * CELL;
    for (let dx = -2; dx <= 2; dx++)
      for (let dy = -2; dy <= 2; dy++) {
        const cell = cells.get(key(x + dx * CELL, y + dy * CELL));
        if (!cell) continue;
        const vx = cell.x - p.x,
          vy = cell.y - p.y;
        const d = Math.hypot(vx, vy);
        if (d >= best) continue;
        const steps = Math.ceil(d);
        let clear = true;
        for (let i = 1; i < steps; i++) {
          if (!canStand(p.x + (vx * i) / steps, p.y + (vy * i) / steps)) {
            clear = false;
            break;
          }
        }
        if (clear) {
          best = d;
          nearest = cell;
        }
      }
    return nearest;
  }

  // BFS memilih jalur terpendek ke salah satu titik interaksi yang sah.
  // Tujuan NPC adalah posisi di sampingnya, bukan sel yang ditempati NPC.
  function findRoute(player, destination, arrived) {
    const start = visibleCell(player);
    const goal = arrived ? null : visibleCell(destination);
    if (!start || (!arrived && !goal)) return [];
    const queue = [start],
      parents = new Map([[start, null]]);
    for (let index = 0; index < queue.length; index++) {
      const point = queue[index];
      if (arrived ? arrived(point) : point === goal) {
        const route = [];
        for (let cell = point; cell; cell = parents.get(cell)) route.push(cell);
        // Pertahankan sudut dan titik akhir, hilangkan titik segaris.
        return route.reverse().filter((pt, i, all) => {
          const prev = all[i - 1],
            next = all[i + 1];
          return !prev || !next || (prev.x !== next.x && prev.y !== next.y);
        });
      }
      const k = key(point.x, point.y);
      for (const step of [CELL, -CELL, CELL * W, -CELL * W]) {
        const next = cells.get(k + step);
        if (next && !parents.has(next)) {
          parents.set(next, point);
          queue.push(next);
        }
      }
    }
    return [];
  }

  // Pecah perpindahan panjang agar frame lambat dan kecepatan 2× tetap aman.
  // Uji per sumbu supaya tombol diagonal bisa menggeser pemain sepanjang meja.
  function slide(player, vx, vy) {
    const count = Math.ceil(Math.hypot(vx, vy) / 2);
    for (let i = 1; i <= count; i++) {
      const dx = vx / count,
        dy = vy / count;
      if (canStand(player.x + dx, player.y)) player.x += dx;
      if (canStand(player.x, player.y + dy)) player.y += dy;
    }
  }

  return { canStand, restorePosition, findRoute, slide };
}
export const mainFloor = createFloor(layout);
export const { canStand, restorePosition, findRoute, slide } = mainFloor;
