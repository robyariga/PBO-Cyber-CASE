import { World } from '../../web/world.js';
import { createFloor } from '../../web/navigation.js';
import layout from '../../web/office.json' with { type: 'json' };
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { opening, alarm } from '../../web/story/opening.js';
import { scenes, latestClue, canVisit, clues, locationOf, labels } from '../../web/story/story.js';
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

test('Piket pertama menjelaskan tugas, jadwal dan bunyi walau suara mati', () => {
  const start = opening(false);
  for (const text of ['analis keamanan', '06.00', '1.200', 'Temui Raka', 'Suara mati'])
    assert.ok(start.includes(text));
  assert.match(view({ step: 'night' }), /Satu bunyi.*Rutin.*Dua bunyi.*Periksa/s);
  assert.match(alarm(), /LAB-07.*tiga malam/s);
});
test('Ringkasan hanya memuat bukti yang ditemukan di perangkat terkait', () => {
  assert.equal(latestClue(0), undefined);
  assert.equal(latestClue(8, 'files'), undefined);
  assert.equal(latestClue(9, 'files')[0], 9);
  assert.equal(latestClue(9, 'network'), undefined);
  assert.equal(latestClue(13, 'network')[0], 13);
  assert.equal(latestClue(13, 'logs')[0], 8);
  assert.equal(latestClue(25, 'report'), undefined);
  assert.equal(latestClue(30, 'report')[0], 30);
  for (const [i] of clues) assert.equal(latestClue(i)[0], i);
});

test('Semua rute antarmeja mengarahkan tombol E ke perangkat yang dipilih, sebelum dan sesudah Sari kembali', () => {
  for (const away of [true, false]) {
    const absent = away ? ['naya', 'raka', 'sari'] : ['naya', 'raka'];
    const officeObjects = OBJECTS.filter((o) => !absent.includes(o.id));
    const obstacles = Object.fromEntries(
      Object.entries(layout.obstacles).filter(([id]) => !absent.includes(id)),
    );
    const officeFloor = createFloor({ ...layout, obstacles });
    for (const from of officeObjects.filter((o) => o.front))
      for (const dest of officeObjects) {
        let opened;
        const route = from.id + ' -> ' + dest.id;
        const w = Object.assign(Object.create(World.prototype), {
          roomId: 'office',
          officeObjects,
          officeFloor,
          player: { x: from.x, y: from.y },
          enabled: true,
          speed: 1.6,
          keys: new Set(),
          path: [],
          callbacks: {
            blocked: () => false,
            move() {},
            room() {},
            hint() {},
            toast: assert.fail,
            interact(o) {
              opened = o.id;
            },
          },
        });
        w.go(dest.x, dest.y, dest);
        for (let tick = 0; tick < 400 && !opened; tick++) {
          w.tick(1 / 30);
          assert.ok(w.free(w.player.x, w.player.y), route);
        }
        assert.equal(opened, dest.id, route);
        opened = null;
        w.interact();
        assert.equal(opened, dest.id, route);
      }
  }
});

test('Formulir menunggu game dan semua modul cerita memakai versi yang sama', () => {
  const load = (name) => readFileSync(new URL('../../web/' + name, import.meta.url), 'utf8');
  const page = load('WEB-INF/views/office.jsp');
  assert.match(page, /id="authSubmit" disabled/);
  assert.match(page, /id="authToggle" disabled/);
  const [, version] = page.match(/story\/start\.js\?v=(\w+)/);
  for (const file of readdirSync(new URL('../../web/story/', import.meta.url)).filter((name) =>
    name.endsWith('.js'),
  )) {
    const source = load('story/' + file);
    for (const [, path, v] of source.matchAll(
      /(?:from\s+|import\()['"](\.\/[^'"]+?\.js)(?:\?v=(\w+))?['"]/g,
    )) {
      assert.equal(v, version, file + ' -> ' + path);
    }
  }
});
