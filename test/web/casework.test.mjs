import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  challenge,
  compareSources,
  localData,
  caseDraft,
  fileMetadata,
  rubricRow,
} from '../../web/casework.js';
import { World, OBJECTS } from '../../web/world.js';

const cases = JSON.parse(
  readFileSync(new URL('../../src/java/database/seed.json', import.meta.url), 'utf8')
);
for (const c of cases) {
  test(c.id + ' menyediakan pertanyaan yang sesuai dengan setiap bukti asli', () => {
    for (const item of c.evidences) {
      const q = challenge(item.id, item.raw);
      assert.ok(q?.lines[q.index]?.length > 0, item.id);
      assert.ok(q.hint && q.why && q.question);
      assert.equal(challenge(item.id, 'unrelated'), null);
    }
  });
}
test('Jejak yang sama dapat dibandingkan tanpa kata umum', () => {
  const [a, b] = cases[0].evidences;
  assert.ok(compareSources(a.raw, b.raw).includes('s-402'));
  assert.ok(compareSources(a.raw, cases[0].npcDialog).includes('203.0.113.45'));
  assert.deepEqual(compareSources('dan dari WIB', 'WIB dan dari'), []);
  assert.equal(challenge('latihan', 'sampel'), null);
});
test('Penyimpanan diblokir atau data rusak tidak menghentikan permainan', () => {
  assert.equal(localData('unavailable', 'key'), null);
  assert.equal(localData('unavailable', 'key', 'draf'), false);
  for (const draft of ['[1]', '{', 'null', '"string"', null]) assert.deepEqual(caseDraft(draft, {}), {});
  assert.deepEqual(caseDraft('{"reason":"ok"}', {}), { reason: 'ok' });
});
test('Interaksi dari depan meja berkas dan papan misi', () => {
  assert.equal(World.prototype.nearest({ x: 344, y: 788 }).id, 'files');
  assert.equal(World.prototype.nearest({ x: 753, y: 293 }).id, 'board');
});
for (const speed of [1, 2])
  test('Semua objek dapat dicapai tanpa menutupi saksi, kecepatan ' + speed + 'x', () => {
    for (const [x, y] of [
      [500, 550],
      [660, 540],
      [320, 288],
      [960, 432],
    ]) {
      for (const o of OBJECTS) {
        let opened = [];
        const world = Object.assign(Object.create(World.prototype), {
          enabled: true,
          speed,
          player: { x, y, step: 0 },
          keys: new Set(),
          path: [],
          callbacks: {
            blocked: () => false,
            interact: (p) => opened.push(p.id),
            room() {},
            hint() {},
            move() {},
            toast: assert.fail,
          },
        });
        assert.ok(world.free(x, y));
        world.go(o.x, o.y, o);
        for (let i = 0; i < 1200 && world.path.length; i++) world.tick(1 / 60);
        assert.deepEqual(opened, [o.id], o.id + ' from ' + x + ',' + y);
        if (o.kind === 'npc') assert.ok(Math.abs(o.x - world.player.x) >= 54);
      }
    }
  });

test('Ringkasan hash membedakan hasil perbandingan dan nilai asli', () => {
  const item = {
    station: 'files',
    metadata: { 'SHA-256 aktual': null, 'SHA-256 baseline': null, 'Perbandingan hash': 'cocok' },
  };
  assert.deepEqual(fileMetadata(item), { summarized: true, fields: [['Perbandingan hash', 'cocok']] });
  item.metadata['Perbandingan hash'] = 'Belum diketahui';
  assert.equal(fileMetadata(item).fields.length, 3);
});
test('Skor evaluasi menggunakan proporsi per komponen, format lain tetap terbaca', () => {
  assert.deepEqual(rubricRow('Analisis bukti: 20/30'), {
    label: 'Analisis bukti',
    points: '20/30',
    percent: 67,
  });
  assert.equal(rubricRow('Nilai: 1/0'), null);
  assert.equal(rubricRow('Belum dinilai'), null);
});

import { caseMeter, contextNote } from '../../web/path.js';
import { gait } from '../../web/visuals25.js';

test('Progres mengikuti wawancara, tiga bukti, perbandingan dan pengiriman laporan', () => {
  const a = { evidences: cases[1].evidences, interviewed: false, analyzedCount: 0 };
  assert.deepEqual(caseMeter(a, false), { done: 0, total: 6, percent: 0 });
  a.interviewed = true;
  for (const [n, percent] of [17, 33, 50, 67].entries()) {
    a.analyzedCount = n;
    assert.equal(caseMeter(a, false).percent, percent);
  }
  assert.equal(caseMeter(a, true).percent, 83);
  assert.equal(caseMeter(a, true, true).percent, 100);
  assert.match(contextNote('case-2'), /PC-07.*Terminal Jaringan.*Terminal Log.*Meja Berkas/);
});

test('Pose mengikuti arah dan gerakan kaki, mode minim gerak mempertahankan pose', () => {
  for (const [dir, row] of [0, 1, 1, 2].entries()) {
    const frames = Array.from({ length: 6 }, (_, n) =>
      gait({ moving: true, dir, step: ((n + 0.1) * Math.PI) / 3 })
    );
    assert.ok(frames.every((frame) => frame.row === row));
    assert.equal(new Set(frames.map((frame) => frame.rect)).size, 4);
    assert.deepEqual(
      gait({ moving: true, dir, step: 3, reduced: true }),
      gait({ moving: false, dir, step: 0 })
    );
  }
});
