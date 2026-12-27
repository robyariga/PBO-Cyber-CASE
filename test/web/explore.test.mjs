import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../../web/world.js';
import { rooms } from '../../web/rooms.js?v=v2';
import { W, H } from '../../web/navigation.js?v=v2';
import { frame } from '../../web/camera.js';
import { chapters, chapterFor, goal, dispatch, chapterResult } from '../../web/operation.js';

for (const [roomId, room] of Object.entries(rooms)) {
  for (const device of room.objects)
    test(roomId + ' • jalan ke ' + device.name + ' dan tekan E', () => {
      for (const start of [room.spawn, { x: 200, y: 754 }, { x: 942, y: 754 }]) {
        const opened = [];
        const world = Object.assign(Object.create(World.prototype), {
          roomId,
          player: { ...start },
          enabled: true,
          keys: new Set(),
          path: [],
          callbacks: {
            blocked: () => false,
            move() {},
            room() {},
            hint() {},
            interact: (o) => opened.push(o.id),
            toast: assert.fail,
          },
        });
        assert.ok(world.free(start.x, start.y));
        assert.equal(world.free(device.x, 220), false);
        if (device.kind === 'device')
          assert.equal(world.free(device.x, device.front[2] - 16), false);
        world.go(device.x, device.y, device);
        for (let tick = 0; tick < 600 && !opened.length; tick++) {
          world.tick(1 / 60);
          assert.ok(world.free(world.player.x, world.player.y));
        }
        assert.deepEqual(opened, [device.id]);
        assert.equal(world.nearest().id, device.id);
        world.interact();
        assert.deepEqual(opened, [device.id, device.id]);
      }
    });
}

test('Kamera mengikuti pemain dan berhenti di tepi, tinjauan menampilkan seluruh lantai', () => {
  for (const [w, h] of [
    [1340, 672],
    [390, 744],
    [888, 708],
  ]) {
    const mid = frame(W / 2, H / 2, w, h);
    assert.ok(Math.abs(mid.left + mid.width / 2 - w / 2) < 0.01);
    for (let x = 0; x <= W; x += 64)
      for (let y = 0; y <= H; y += 40) {
        const { left, top, width, height } = frame(x, y, w, h);
        assert.ok(left + (x / W) * width >= 0 && left + (x / W) * width <= w + 0.01);
        assert.ok(top + (y / H) * height >= 0 && top + (y / H) * height <= h + 0.01);
        const all = frame(x, y, w, h, true);
        assert.ok(all.width <= w && all.height <= h + 0.01);
      }
  }
});

test('Bab terkunci dan fakta akhir tidak muncul di pesan awal', () => {
  const cases = Object.keys(chapters).map((id, i) => ({
    id,
    order: i + 1,
    title: id,
    bestScore: 0,
    unlocked: i === 0,
  }));
  const state = { cases, history: [], campaign: { complete: false }, passScore: 70 };
  const screen = () => {
    let html;
    dispatch(
      state,
      false,
      (_title, _sub, s) => {
        html = s;
      },
      () => ''
    );
    return html;
  };
  assert.equal(chapterFor(state), cases[0]);
  assert.match(screen(), /akun Mira/);
  assert.doesNotMatch(screen(), /19.12|data-start="halte"/);
  cases[0].bestScore = 70;
  cases[1].unlocked = true;
  assert.equal(chapterFor(state), cases[1]);
  state.active = { caseId: 'case-1' };
  assert.equal(chapterFor(state), cases[0]);
  state.active = null;
  cases.forEach((c) => {
    c.bestScore = 100;
    c.unlocked = true;
  });
  state.campaign.complete = true;
  assert.equal(goal(state, false, false), 'Temukan Peti 17');
  assert.equal(goal(state, true, false), 'Buka segel merah');
  assert.equal(goal(state, true, true), 'Lihat penutup');
  const last = cases.at(-1);
  assert.match(chapterResult(null, last, false), /Cari Peti 17/);
  assert.match(chapterResult(null, last, true), /Menuju rapat/);
  assert.equal(screen().match(/<button/g).length, 1);
});
