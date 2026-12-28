import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { scenes, canVisit, clues, locationOf, labels } from '../../web/story/story.js';
import { view, transition } from '../../web/story/scenes.js';
import { rooms } from '../../web/rooms.js';
import { OBJECTS } from '../../web/office.js';

const script = new URL('../../src/java/id/cybercase/service/IncidentService.java', import.meta.url);
const steps = [...readFileSync(script, 'utf8').matchAll(/new Step\((\d), "(\w+)"/g)];
test('Urutan cerita klien dan Java sama. Semua tujuan dapat dikunjungi saat diperlukan', () => {
  assert.deepEqual(
    steps.map((s) => s[2]),
    Object.keys(scenes),
  );
  for (const [index, [step, [target]]] of Object.entries(scenes).entries()) {
    const room = locationOf(target);
    assert.ok(canVisit(room, index), step);
    assert.ok(
      (rooms[room]?.objects ?? OBJECTS).some((o) => o.id === target),
      target,
    );
    assert.ok(labels[target]);
    assert.doesNotMatch(view({ step, mask: 0 }), /undefined|Latihan|Peti 17|Daftar muat/);
  }
  assert.equal(canVisit('studio', 12), false);
  assert.equal(canVisit('server', 16), false);
  assert.equal(canVisit('unknown', 100), false);
  assert.deepEqual(
    clues.filter(([i]) => i <= 0),
    [],
  );
});
test('Semua adegan bersuara memiliki berkas Ogg yang dapat dimuat secara lokal', () => {
  const folder = new URL('../../web/audio/scene/', import.meta.url);
  const used = [];
  for (const step of Object.keys(scenes)) {
    const text = view({ step, mask: 0 }) + (transition(step)?.join('') ?? '');
    for (const [, clip] of text.matchAll(/data-voice="(\w+)"/g)) {
      used.push(clip + '.ogg');
      assert.equal(
        readFileSync(new URL(clip + '.ogg', folder))
          .subarray(0, 4)
          .toString(),
        'OggS',
      );
    }
  }
  assert.equal(used.length, 25);
  assert.deepEqual(used.sort(), readdirSync(folder).sort());
});
test('Tampilan kabel yang disambungkan mengikuti titik simpan server', () => {
  for (const step of ['inputs', 'outputs']) {
    for (let mask = 0; mask < 7; mask++) {
      const html = view({ step, mask });
      const count = [1, 2, 4].filter((bit) => (mask & bit) !== 0).length;
      assert.equal(html.match(/disabled/g)?.length ?? 0, count * 2);
      assert.equal(html.match(/wired/g)?.length ?? 0, count);
    }
  }
});
