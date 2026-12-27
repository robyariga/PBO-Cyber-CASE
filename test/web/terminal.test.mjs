import test from 'node:test';
import assert from 'node:assert/strict';
import { World, OBJECTS } from '../../web/world.js';

// Exercise the real movement and interaction code without a canvas or a database.
function office(x, y) {
  const opened = [],
    hints = [],
    errors = [];
  const world = Object.assign(Object.create(World.prototype), {
    player: { x, y },
    enabled: true,
    keys: new Set(),
    path: [],
    target: null,
    callbacks: {
      blocked: () => false,
      move: () => {},
      room: () => {},
      hint: (o) => hints.push(o?.id),
      interact: (o) => opened.push(o.id),
      toast: (m) => errors.push(m),
    },
  });
  assert.ok(world.free(x, y), `Blocked test position: ${x},${y}`);
  return { world, opened, hints, errors };
}

for (const [id, positions, chairs] of [
  [
    'logs',
    [
      [182, 480],
      [285, 480],
      [240, 464],
    ],
    [
      [182, 452],
      [285, 451],
    ],
  ],
  [
    'network',
    [
      [703, 504],
      [710, 496],
    ],
    [[704, 477]],
  ],
]) {
  const desk = OBJECTS.find((o) => o.id === id);
  test(`${id}: keyboard and click match the hint around the desk`, () => {
    for (const [x, y] of positions) {
      const { world, opened, hints, errors } = office(x, y);
      world.tick(1 / 60);
      assert.equal(hints.at(-1), id, `Hint at ${x},${y}`);
      world.interact();
      world.go(desk.x, desk.y, desk);
      assert.deepEqual(opened, [id, id]);
      assert.equal(world.path.length, 0);
      assert.deepEqual(errors, []);
    }
    for (const [x, y] of chairs)
      assert.equal(
        OBJECTS.find((o) => World.prototype.hit(o, { x, y })),
        desk
      );
  });
  test(`${id}: a distant click walks to a reachable edge and opens once`, () => {
    const { world, opened, errors } = office(500, 550);
    world.go(desk.x, desk.y, desk);
    assert.ok(world.path.length);
    assert.equal(opened.length, 0);
    for (let i = 0; i < 600; i++) world.tick(1 / 60);
    assert.deepEqual(opened, [id]);
    assert.equal(world.nearest(), desk);
    assert.deepEqual(errors, []);
  });
}

test('Clicking the current marker selects its destination, including the NPC above the desk', () => {
  const { world } = office(500, 550);
  for (const [id, x, y] of [
    ['board', 816, 128],
    ['raka', 368, 193],
    ['sari', 535, 368],
    ['naya', 944, 283],
    ['logs', 225, 286],
    ['network', 715, 283],
    ['files', 245, 559],
    ['report', 570, 161],
  ]) {
    world.quest = id;
    assert.equal(OBJECTS.find((o) => world.hit(o, { x, y }))?.id, id);
  }
  world.quest = 'journal';
  assert.equal(
    OBJECTS.find((o) => world.hit(o, { x: 340, y: 168 })),
    undefined
  );
});

test('Nearby colleagues, other desks and empty floor keep their own interactions', () => {
  for (const [x, y, id] of [
    [368, 316, 'raka'],
    [896, 390, 'naya'],
    [535, 500, 'sari'],
    [344, 788, 'files'],
    [570, 335, 'report'],
    [816, 304, 'board'],
  ]) {
    assert.equal(office(x, y).world.nearest()?.id, id);
  }
  const { world, opened, errors } = office(620, 580);
  world.interact();
  assert.equal(opened.length, 0);
  assert.equal(errors.length, 1);
  assert.equal(
    OBJECTS.find((o) => world.hit(o, { x: 230, y: 464 })),
    undefined
  );
});

test('The aisle between the decision desk and network terminal is walkable both ways', () => {
  for (const y of [324, 335, 336]) {
    for (const [x, key, direction] of [
      [560, 'd', 1],
      [864, 'arrowleft', -1],
    ]) {
      const { world, opened, errors } = office(x, y);
      world.keys.add(key);
      for (let i = 0; i < 120; i++) world.tick(1 / 60);
      assert.ok((world.player.x - x) * direction > 300, `Blocked moving ${key} at y=${y}`);
      assert.equal(world.player.y, y);
      assert.deepEqual(opened, []);
      assert.deepEqual(errors, []);
    }
  }
});

test('Aisle clicks walk directly through the gap without opening either desk', () => {
  const { world, opened, errors } = office(560, 336);
  for (const [x, y] of [
    [640, 328],
    [864, 328],
    [560, 336],
  ]) {
    assert.equal(
      OBJECTS.find((o) => world.hit(o, { x, y })),
      undefined
    );
    world.go(x, y);
    assert.ok(world.path.length);
    assert.ok(
      world.path.every((p) => p.y >= 328 && p.y <= 336),
      'Unexpected detour around terminal'
    );
    for (let i = 0; i < 240 && world.path.length; i++) world.tick(1 / 60);
    assert.deepEqual([world.player.x, world.player.y], [x, y]);
  }
  assert.deepEqual(opened, []);
  assert.deepEqual(errors, []);
  world.setPosition(640, 335);
  assert.deepEqual([world.player.x, world.player.y], [640, 335]);
  for (const [y, id] of [
    [250, 'report'],
    [390, 'network'],
  ]) {
    assert.equal(world.free(640, y), false);
    assert.equal(OBJECTS.find((o) => world.hit(o, { x: 640, y }))?.id, id);
  }
});

test('Automatic walking between the mission board and decision desk uses the aisle', () => {
  for (const [from, to] of [
    ['board', 'report'],
    ['report', 'board'],
  ]) {
    const start = OBJECTS.find((o) => o.id === from),
      dest = OBJECTS.find((o) => o.id === to);
    const { world, opened, errors } = office(start.x, start.y);
    world.go(dest.x, dest.y, dest);
    const route = [world.player, ...world.path];
    assert.ok(
      route
        .slice(1)
        .some(
          (p, i) =>
            Math.min(route[i].x, p.x) <= 640 &&
            Math.max(route[i].x, p.x) >= 640 &&
            p.y >= 310 &&
            p.y <= 347
        )
    );
    for (let i = 0; i < 360; i++) world.tick(1 / 60);
    assert.deepEqual(opened, [to]);
    assert.deepEqual(errors, []);
  }
});

test('The lower aisle stays open but the lounge chairs and table stop downward movement', () => {
  for (const x of [860, 920, 960]) {
    const { world } = office(x, 524);
    world.keys.add('s');
    for (let i = 0; i < 60; i++) world.tick(1 / 60);
    assert.ok(
      Math.abs(world.player.y - (x === 920 ? 614 : 588)) < 3,
      `Walked into furniture at ${x}`
    );
    assert.equal(world.free(x, 628), false);
    assert.equal(world.free(x, 688), false);
    world.setPosition(x, 633);
    assert.ok(world.free(world.player.x, world.player.y));
    assert.ok(world.player.y <= 614);
  }
});

test('Cross the lower aisle on foot and by clicking, up to the lounge', () => {
  for (const [from, to, key] of [
    [544, 784, 'ArrowRight'],
    [784, 544, 'ArrowLeft'],
  ]) {
    for (const y of [496, 504]) {
      const { world, errors, opened } = office(from, y);
      world.keys.add(key.toLowerCase());
      for (let i = 0; i < 92; i++) world.tick(1 / 60);
      assert.ok(Math.abs(world.player.x - to) < 5);
      assert.equal(world.player.y, y);
      world.stop();
      world.go(from, y);
      assert.ok(world.path.length && world.path.every((p) => p.y === y));
      for (let i = 0; i < 240 && world.path.length; i++) world.tick(1 / 60);
      assert.deepEqual([world.player.x, world.player.y], [from, y]);
      assert.deepEqual([...errors, ...opened], []);
    }
  }
});

for (const [id, pts] of Object.entries({
  files: [
    [448, 512],
    [420, 488],
    [245, 466],
    [110, 494],
    [544, 565],
  ],
  network: [
    [860, 390],
    [776, 288],
    [710, 540],
    [576, 390],
  ],
  logs: [
    [440, 390],
    [180, 282],
    [227, 520],
  ],
  report: [
    [704, 287],
    [438, 292],
  ],
})) {
  test(id + ' hanya bisa dibuka dari depan, klik mengantar dan menghadap meja', () => {
    const desk = OBJECTS.find((o) => o.id === id);
    for (const [x, y] of pts) {
      const { world, opened } = office(x, y);
      assert.notEqual(world.nearest()?.id, id);
      world.interact(desk);
      assert.deepEqual(opened, []);
      world.go(desk.x, desk.y, desk);
      assert.deepEqual(opened, []);
      assert.ok(world.path.length);
      for (let i = 0; i < 1200 && world.path.length; i++) world.tick(1 / 60);
      assert.deepEqual(opened, [id]);
      assert.equal(world.player.dir, desk.face ?? 3);
      const [l, r, t, b] = desk.front,
        p = world.player;
      assert.ok(p.x >= l && p.x <= r && p.y >= t && p.y <= b);
    }
  });
}
test('Lorong antara terminal log dan berkas terbuka ke kiri termasuk area lampu', () => {
  for (const y of [476, 488, 496, 504, 512]) {
    const { world } = office(438, y);
    world.keys.add('arrowleft');
    for (let i = 0; i < 120; i++) world.tick(1 / 60);
    assert.ok(world.player.x < 140);
    assert.equal(world.player.y, y);
  }
});

test('Jalan berkelanjutan di grid, tombol arah membatalkan tujuan sebelumnya', () => {
  const { world, opened } = office(540, 550);
  const dest = OBJECTS.find((o) => o.id === 'files');
  world.go(dest.x, dest.y, dest);
  for (let i = 0; i < 12; i++) {
    const { x, y } = world.player;
    world.tick(1 / 60);
    assert.ok(Math.hypot(world.player.x - x, world.player.y - y) > 1);
  }
  world.stop();
  world.keys.add('arrowright');
  for (let i = 0; i < 50; i++) world.tick(1 / 60);
  assert.deepEqual(opened, []);
});

test('Dinding, kursi, partisi, lemari, pot, dan karton tidak bisa diinjak atau dituju', () => {
  const { world, errors } = office(540, 550);
  for (const [x, y] of [
    [50, 420],
    [1100, 450],
    [990, 355],
    [700, 220],
    [280, 655],
    [160, 448],
    [285, 463],
    [710, 480],
    [243, 630],
    [419, 408],
    [441, 666],
    [515, 706],
    [925, 308],
    [973, 598],
    [370, 300],
    [534, 470],
    [944, 390],
    [805, 422],
    [330, 387],
    [800, 834],
  ]) {
    assert.equal(world.free(x, y), false, 'terbuka ' + x + ',' + y);
    world.go(x, y);
    assert.deepEqual(world.path, []);
    assert.match(errors.pop(), /lantai/);
    world.setPosition(x, y);
    assert.ok(world.free(world.player.x, world.player.y));
  }
  world.setPosition(180, 370);
  assert.deepEqual([world.player.x, world.player.y], [540, 550]);
});

test('Langkah diagonal cepat dan waktu frame panjang tetap berhenti di penghalang', () => {
  for (const keys of [
    ['w', 'd'],
    ['a', 's'],
    ['d', 's'],
    ['a', 'w'],
  ]) {
    const { world } = office(540, 550);
    world.speed = 2;
    world.keys = new Set(keys);
    for (let i = 0; i < 180; i++) {
      const { x, y } = world.player;
      world.tick(0.5);
      assert.ok(world.free(world.player.x, world.player.y));
      assert.ok(Math.hypot(world.player.x - x, world.player.y - y) <= 16);
    }
  }
});

test('E tetap tersedia saat kaki berhenti tepat di batas meja', () => {
  for (const [id, x, y, key] of [
    ['logs', 240, 484, 'w'],
    ['network', 762, 512, 'w'],
    ['files', 344, 812, 'w'],
    ['report', 544, 352, 'w'],
  ]) {
    for (const speed of [1, 2]) {
      const { world, opened } = office(x, y);
      world.speed = speed;
      world.keys.add(key);
      for (let i = 0; i < 100; i++) world.tick(1 / 60);
      world.interact();
      assert.deepEqual(opened, [id], id + ' pada kecepatan ' + speed);
    }
  }
});

test('Jalur otomatis dapat keluar dari sudut sempit setelah WASD', () => {
  for (const [x, y] of [
    [90, 458],
    [93.2, 459.5],
    [826, 486],
    [812, 483],
    [819.9, 484.3],
  ]) {
    const { world, opened, errors } = office(x, y);
    const target = OBJECTS.find((o) => o.id === 'report');
    world.go(target.x, target.y, target);
    for (let i = 0; i < 600 && world.path.length; i++) {
      world.tick(0.035);
      assert.ok(world.free(world.player.x, world.player.y));
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(opened, ['report']);
  }
});

test('Klik lantai di samping layar tidak membuka terminal', () => {
  const { world } = office(540, 550);
  for (const [x, y] of [
    [816, 304],
    [325, 294],
    [90, 312],
    [630, 337],
    [335, 586],
  ]) {
    assert.ok(world.free(x, y));
    assert.equal(
      OBJECTS.find((o) => world.hit(o, { x, y })),
      undefined
    );
  }
  for (const [x, y, id] of [
    [192, 326, 'logs'],
    [266, 332, 'logs'],
    [722, 321, 'network'],
    [780, 347, 'network'],
    [185, 606, 'files'],
    [269, 620, 'files'],
  ]) {
    assert.equal(OBJECTS.find((o) => world.hit(o, { x, y }))?.id, id);
  }
});

test('Lorong dari laci jaringan sampai dinding kanan terbuka dua arah', () => {
  for (const y of [496, 512, 540, 568]) {
    const { world, opened, errors } = office(780, y);
    world.keys.add('d');
    for (let i = 0; i < 90; i++) world.tick(1 / 60);
    assert.ok(world.player.x > 970);
    world.stop();
    world.go(780, y);
    assert.ok(world.path.length && world.path.every((p) => p.y === y));
    for (let i = 0; i < 100; i++) world.tick(1 / 60);
    assert.deepEqual([world.player.x, world.player.y], [780, y]);
    assert.deepEqual([...errors, ...opened], []);
  }
});

test('Melewati kardus lalu belok kiri sampai depan kursi berkas', () => {
  const { world, opened, hints, errors } = office(552, 550);
  world.keys.add('s');
  for (let i = 0; i < 90; i++) world.tick(1 / 60);
  world.stop();
  world.keys.add('a');
  for (let i = 0; i < 120; i++) world.tick(1 / 60);
  assert.ok(Math.abs(world.player.x - 238) < 2);
  assert.equal(hints.at(-1), 'files');
  world.interact();
  assert.equal(world.player.dir, 3);
  assert.deepEqual(opened, ['files']);
  assert.deepEqual(errors, []);
});

test('Petunjuk E mengikuti meja di depan kaki, termasuk saat kursor ada di meja lain', () => {
  for (const [x, y, id] of [
    [284, 478, 'logs'],
    [284, 528, undefined],
    [284, 772, 'files'],
    [238, 775, 'files'],
    [790, 496, 'network'],
  ]) {
    const { world, opened, hints } = office(x, y);
    world.hover = OBJECTS.find((o) => o.id === (id === 'files' ? 'logs' : 'files'));
    world.tick(1 / 60);
    assert.equal(hints.at(-1), id);
    world.interact();
    assert.deepEqual(opened, id ? [id] : []);
  }
});
