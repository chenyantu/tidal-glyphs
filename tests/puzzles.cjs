const assert = require('node:assert/strict');
const {
  levels,
  melody,
  textileDefs,
  explore,
  clues,
  pawTrail,
  trace,
  assembled,
  sentence,
  beacons,
  shapes,
  portrait,
  helperScene,
  sceneLayout,
} = require('../puzzles.js');
const expected = [
  [
    [0, 1, 2, 3],
    [480, 480, 480, 480],
  ],
  [
    [0, 1, 2],
    [1, 0, 1, 0, 1],
  ],
  [[], { found: 7, x: 526, y: 345 }],
  [
    [0, 1, 1, 2],
    [0, 2, 4],
  ],
  [[0, 2, 1, 0], { played: 4, mode: 'done' }],
  [
    [0, 4],
    [0, 1, 0, 1, 0, 0],
  ],
  [[0, 2, 4, 1, 3, 4], { home: 15, pick: 0, notice: '' }],
];
assert.equal(levels.length, expected.length);
assert.equal(sentence, 'ONE RED FOX LED FOUR CUBS HOME.');
assert.equal(new Set(levels.map((l) => l.sender)).size, 7);
assert.equal(
  beacons
    .map((b) => b[2])
    .sort()
    .join(''),
  levels[5].keys,
);

for (const [i, l] of levels.entries()) {
  const state = l.init();
  assert.match(l.code, /^[A-Z]{3,4}$/);
  assert.equal(l.hints.length, 3);
  assert(!assembled[i](state));
  assert(l.meaning && l.story.includes(l.meaning) && l.aside);
  assert(l.phrase.toUpperCase().split(' ').includes(l.code));
  assert.match(l.keys, /^[A-Z]{9}$/);
  assert.equal(new Set(l.keys).size, 9);
  for (const ch of l.code) {
    assert(l.keys.includes(ch));
    if (i === 0) assert(shapes[ch]);
  }
  for (const compact of [true, false]) {
    const { bounds, size } = sceneLayout(i, compact);
    assert.equal(bounds.split(' ').map(Number).filter(Number.isFinite).length, 4);
    const visitor = helperScene(i, compact);
    assert.equal((visitor.match(/class="frame/g) || []).length, size ? 3 : 0);
    assert(!/NaN|undefined/.test(visitor + portrait(i) + l.draw(l.init(compact), compact)));
  }
  if (i === 2) for (const k of clues) explore(state, ...pawTrail[k]);
  for (const id of expected[i][0]) {
    assert(l.draw(state).includes('data-id="' + id + '"'));
    l.tap(state, id);

    assert(!/NaN|undefined/.test(l.draw(state)));
  }
  assert.deepEqual(state, expected[i][1]);
  assert(assembled[i](state));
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
for (const [i, l] of levels.entries()) {
  const scene = l.draw(l.init());
  if (i > 0) assert(textileDefs(scene).includes('assets/toys.webp'));
  if (i > 1) assert(textileDefs(scene).includes('assets/mats.webp'));
}
const lamps = levels[1];
for (let mask = 0; mask < 32; mask++) {
  const s = lamps.init().map((_, i) => (mask >> i) & 1);
  for (let i = 0; i < 5; i++) if (s[i] !== expected[1][1][i]) lamps.tap(s, i);
  assert(lamps.solved(s));
}
const fog = levels[2].init();
for (const k of [...clues].reverse()) {
  const [x, y] = pawTrail[k];
  explore(fog, x + 82, y);
}
assert(assembled[2](fog));
for (const i of [3, 5]) {
  const a = levels[i].init();
  for (const j of expected[i][0]) levels[i].tap(a, j);
  for (const j of expected[i][0]) levels[i].tap(a, j);
  assert(assembled[i](a));
}
const whale = levels[4],
  echo = whale.init();
for (const [k, j] of melody.entries()) {
  whale.tap(echo, (j + 1) % 3);
  assert.equal(echo.played, k);
  whale.tap(echo, 5);
  assert.equal(echo.played, k);
  whale.tap(echo, j);
}
assert(whale.solved(echo));
const bridge = levels[6];
for (const seq of [
  [0, 1, 4, 2, 4, 1, 3, 4],
  [3, 1, 4, 3, 4, 2, 0, 4],
  [1, 1, 3, 1, 4, 0, 2, 4],
]) {
  const a = bridge.init();
  for (const j of seq) bridge.tap(a, j);
  assert(bridge.solved(a));
}
console.log('独立航灯、放宽寻迹、星盘与镜子锁定、鲸歌容错、胸针配对 OK');
