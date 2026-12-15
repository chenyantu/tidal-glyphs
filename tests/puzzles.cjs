const assert = require('node:assert/strict');
const {
  levels,
  songs,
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
    [0, 2, 3],
    [1, 0, 1, 0, 1],
  ],
  [[], { found: 7, x: 526, y: 345 }],
  [
    [0, 0, 0, 1, 1, 1, 2, 2],
    [0, 2, 4],
  ],
  [[5, 2, 4, 1, 5, 4, 2, 0, 3], { round: 2, played: 0, mode: 'done' }],
  [
    [0, 1, 4, 5],
    [0, 1, 0, 1, 0, 0],
  ],
  [
    [0, 1, 4, 0, 4, 2, 3, 4, 1, 4, 0, 1, 4],
    {
      home: 15,
      side: 1,
      left: 0,
      pick: 0,
      notice: '',
      history: [
        { home: 0, side: 0, left: 17 },
        { home: 3, side: 1, left: 15 },
        { home: 2, side: 0, left: 14 },
        { home: 14, side: 1, left: 4 },
        { home: 12, side: 0, left: 2 },
      ],
    },
  ],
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
    if (i === 4 && id === 5) state.mode = 'reply';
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
// Explore all possible lantern pulls. Pulling twice must always undo a move.
const lamps = levels[1];
let min = Infinity;
for (let mask = 0; mask < 32; mask++) {
  const s = lamps.init(),
    moves = [];
  for (let j = 0; j < 5; j++)
    if ((mask >> j) & 1) {
      lamps.tap(s, j);
      moves.push(j);
    }
  if (lamps.solved(s)) min = Math.min(min, moves.length);
  for (const j of moves) lamps.tap(s, j);
  assert.deepEqual(s, lamps.init());
}
assert.equal(min, 3);
const fog = levels[2].init();
explore(fog, -100, 1000);
assert.equal(fog.found, 0);
for (const k of [...clues].reverse()) {
  explore(fog, ...pawTrail[k]);
  explore(fog, ...pawTrail[k]);
}
assert(assembled[2](fog));
const whale = levels[4],
  echo = whale.init();
for (const [r, song] of songs.entries()) {
  whale.tap(echo, 5);
  whale.tap(echo, song.at(-1));
  assert.equal(echo.played, 0);
  echo.mode = 'reply';
  whale.tap(echo, song[0]);
  assert.equal(echo.mode, 'miss');
  assert.equal(echo.round, r);
  whale.tap(echo, 5);
  echo.mode = 'reply';
  for (const j of [...song].reverse()) whale.tap(echo, j);
}
assert(whale.solved(echo));
// Search all reachable bridge states without assuming an optimal crossing order.
const bridge = levels[6],
  q = [bridge.init()],
  best = new Map();
let count = 0;
while (q.length) {
  const s = q.shift(),
    key = s.home * 2 + s.side;
  if ((best.get(key) ?? -1) >= s.left) continue;
  assert(bridge.draw(s, true).includes('M-31 -23H31'), '每次过桥都必须显示提灯');
  assert(bridge.draw(s).includes(bridge.solved(s) ? '已到家' : s.side ? '提灯返回' : '提灯过桥'));
  best.set(key, s.left);
  count++;
  if (bridge.solved(s)) continue;
  for (let mask = 1; mask < 16; mask++) {
    const b = structuredClone(s);
    for (let j = 0; j < 4; j++) if ((mask >> j) & 1) bridge.tap(b, j);
    if (b.pick !== mask) continue;
    bridge.tap(b, 4);
    if (b.notice) {
      assert.equal(b.left, s.left);
      continue;
    }
    assert(b.left >= 0 && b.left < s.left);
    q.push(structuredClone(b));
    bridge.tap(b, 5);
    assert.deepEqual(b, s);
  }
}
assert.equal(best.get(31), 0);
console.log('航灯 32 种组合、逆序追踪、鲸歌重听、过桥最优路线和撤回 OK', count);
