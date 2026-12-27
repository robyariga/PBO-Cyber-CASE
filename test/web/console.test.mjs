import test from 'node:test';
import assert from 'node:assert/strict';
import { patch, matches, shuffle, referenceTime } from '../../web/technician.js';

test('Satu port hanya dapat memegang satu kabel dan port lama bisa dipakai ulang', () => {
  const initial = [0, 2, null];
  const next = patch(initial, 2, 0);
  assert.deepEqual(initial, [0, 2, null]);
  assert.deepEqual(next, [null, 2, 0]);
  assert.deepEqual(patch(next, 1, 3), [null, 3, 0]);
});

test('Semua susunan port menerima tepat satu rangkaian VLAN yang benar', () => {
  const permutations = (a) =>
    a.length
      ? a.flatMap((v, i) => permutations(a.filter((_, j) => i !== j)).map((r) => [v, ...r]))
      : [[]];
  for (const ports of permutations(['10', '20', '30', '90'])) {
    const correct = permutations([0, 1, 2, 3]).filter((p) =>
      matches(p.slice(0, 3), ports).every(Boolean)
    );
    assert.equal(correct.length, 1);
    assert.equal(ports[correct[0][3]], '90');
    assert.deepEqual(matches([null, null, null], ports), [false, false, false]);
  }
});

test('Sumber acak tidak mengubah daftar perangkat dan jam terlambat dikoreksi', () => {
  const a = ['a', 'b', 'c'];
  assert.deepEqual(
    shuffle(a, () => 0),
    ['b', 'c', 'a']
  );
  assert.deepEqual(a, ['a', 'b', 'c']);
  assert.equal(referenceTime({ time: 835, offset: -10 }), 845);
  assert.equal(referenceTime({ time: 855, offset: 10 }), 845);
});
