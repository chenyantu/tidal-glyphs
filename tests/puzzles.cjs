const assert = require('node:assert/strict');
const { levels, trace } = require('../puzzles.js');
const expected = [
  [
    [0, 1, 2, 3],
    [480, 480, 480, 480],
  ],
  [
    [0, 0, 0, 1, 2, 2],
    [0, 0, 0],
  ],
  [
    [0, 2, 1, 2],
    [0, 1, 2, -1],
  ],
  [
    [0, 0, 0, 1, 1, 1, 2, 2],
    [0, 2, 4],
  ],
  [
    [0, 0, 3, 4, 7, 7],
    [0, 0, 0, 0],
  ],
  [
    [0, 1, 4, 5],
    [0, 1, 0, 1, 0, 0],
  ],
  [
    [0, 3, 2, 4, 3, 4],
    [0, 1, 2, 3, 4, -1],
  ],
];
assert.equal(levels.length, expected.length);
for (const [i, l] of levels.entries()) {
  const state = l.init();
  assert.match(l.code, /^[A-I]{3,4}$/);
  assert.equal(l.hints.length, 3);
  for (const id of expected[i][0]) {
    assert(l.draw(state).includes('data-id="' + id + '"'));
    l.tap(state, id);
    assert(!/NaN|undefined/.test(l.draw(state)));
  }
  assert.deepEqual(state, expected[i][1]);
  console.log(l.title, 'OK');
}
const a = levels[0].init();
for (const i of [0, 1, 2]) {
  levels[0].move(a, i, a[3] + 25);
  levels[0].snap(a, i);
  assert.equal(a[i], a[3]);
}
const rays = Array.from({ length: 64 }, (_, i) =>
  trace(Array.from({ length: 6 }, (_, j) => (i >> j) & 1)),
);
assert.deepEqual(
  rays.filter((r) => r.lit).map((r) => r.read),
  [levels[5].code],
);
console.log('吸附和全部 64 种镜面组合 OK');
const mobile = levels[0].init(true);
assert.equal(new Set(mobile).size, 4);
for (const id of [0, 1, 2]) {
  levels[0].move(mobile, id, mobile[3] + 25, true);
  levels[0].snap(mobile, id);
}
assert.equal(new Set(mobile).size, 1);
const pile = levels[0].draw(mobile, true);
assert.equal((pile.match(/assets\/birds.webp/g) || []).length, 4);
assert.equal((pile.match(/id="thread/g) || []).length, 4);
assert(!/NaN|undefined/.test(pile));
console.log('竖屏毛毡夜鸟与拼字线迹 OK');
