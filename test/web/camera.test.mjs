import test from 'node:test';
import assert from 'node:assert/strict';
import { frame } from '../../web/camera.js';
import { W, H, spawn } from '../../web/navigation.js';

const views = [[1366, 768], [844, 390], [390, 570], [768, 1024]];

test('Kamera mengikuti langkah pemain pada kedua sumbu di tengah kantor', () => {
  const start = frame(spawn.x, spawn.y, 1366, 768);
  const next = frame(spawn.x + 32, spawn.y - 32, 1366, 768);
  assert.ok(Math.abs(start.left - next.left - 32 * start.width / W) < 0.001);
  assert.ok(Math.abs(next.top - start.top - 32 * start.height / H) < 0.001);
});

test('Pemain tetap terlihat di tepi kantor dan kamera berhenti di batas peta', () => {
  for (const [width, height] of views) {
    for (const x of [90, spawn.x, 973]) {
      for (const y of [277, spawn.y, 825]) {
        const f = frame(x, y, width, height);
        const screenX = f.left + f.width * x / W;
        const feet = f.top + f.height * y / H;
        assert.ok(screenX > 0 && screenX < width);
        assert.ok(feet > f.height * 101 / H && feet < height);
        assert.ok(f.left <= 0 && f.left + f.width >= width - 0.001);
        if (f.height >= height) assert.ok(f.top <= 0 && f.top + f.height >= height - 0.001);
        else assert.equal(f.top, (height - f.height) / 2);
      }
    }
  }
});

test('Tampilan seluruh kantor tetap diam dan muat saat layar diputar', () => {
  for (const [width, height] of views) {
    const full = frame(90, 280, width, height, true);
    assert.deepEqual(full, frame(973, 825, width, height, true));
    assert.ok(full.left >= 0 && full.top >= 0);
    assert.ok(full.width <= width && full.height <= height);
    assert.equal(full.left, (width - full.width) / 2);
    assert.equal(full.top, (height - full.height) / 2);
  }
});
