import test from 'node:test';
import assert from 'node:assert/strict';
import { canStand, findRoute, spawn, W, H } from '../../web/navigation.js';

test('Semua tepi lantai yang dapat diinjak punya jalan masuk ke grid', () => {
  // Periksa titik di tepi benda dan dinding, termasuk celah kurang dari satu sel.
  // Berhenti di simpul pertama agar pengujian tidak mengulang BFS seluruh kantor.
  let checked = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!canStand(x, y)) continue;
      if (canStand(x + 1, y) && canStand(x - 1, y) && canStand(x, y + 1) && canStand(x, y - 1)) continue;
      const path = findRoute({ x, y }, spawn, () => true);
      assert.ok(path.length, 'Tidak dapat memulai perjalanan dari ' + x + ', ' + y);
      checked++;
    }
  }
  assert.ok(checked > 0);
});

test('Semua simpul grid terhubung dengan titik awal pemain', () => {
  const reached = new Set();
  // Tujuan yang selalu salah meminta pencarian mengunjungi seluruh komponen.
  findRoute(spawn, spawn, (cell) => {
    reached.add(cell);
    return false;
  });
  let count = 0;
  for (let y = 0; y < H; y += 4) {
    for (let x = 0; x < W; x += 4) {
      if (canStand(x, y)) count++;
    }
  }
  assert.equal(reached.size, count);
});
