const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = (name) => fs.readFileSync(path.join(__dirname, '..', name + '.js'), 'utf8');
const script = source('puzzles') + '\n' + source('seasons') + '\n' + source('logic');
new Function(script + '\n' + source('game'));
const { chapters, portrait, helperScene, textileDefs, seasonScenery } = new Function(
  script + '\nreturn {chapters,portrait,helperScene,textileDefs,seasonScenery}',
)();
const routes = [
  [[5], [1, 3, 0, 2], [0, 1, 1, 1, 2, 2], [0, 4, 1, 5, 2, 3], [0, 1, 1, 2], [0, 1, 2, 3, 4], [1]],
  [[1, 3, 4], [1], [0, 1, 2, 3, 4], [0, 1, 1, 2, 2], [0, 4, 2, 6, 7], [1], [0, 5, 1, 3, 2, 4]],
  [
    [0, 2, 4, 5, 7],
    [1, 3, 0, 2],
    [0, 1, 2],
    [0, 0, 1, 2, 2],
    [0, 5, 1, 4, 2, 3],
    [1, 0, 2, 1],
    [0, 4, 1, 5, 2, 3],
  ],
];
const endings = [
  'ONE SMALL SEED MADE THE FOREST BLOOM.',
  'TINY LIGHTS LED THE LOST DUCK HOME.',
  'FIVE BELLS MADE THE SNOW SING AGAIN.',
];
assert.equal(chapters.length, 4);
assert.equal(new Set(seasonScenery).size, 4);
assert.equal(new Set(chapters.flatMap((c) => c.levels.map((l) => l.title))).size, 28);
for (const url of new Set(script.match(/assets\/[a-z]+\.webp/g)))
  assert.ok(fs.existsSync(path.join(__dirname, '..', url)), url);
chapters.slice(1).forEach((c, k) => {
  assert.equal(c.levels.length, 7);
  assert.equal(c.sentence, endings[k]);
  c.levels.forEach((l, j) => {
    assert.ok(l.phrase.toUpperCase().split(' ').includes(l.code), l.title);
    assert.equal(l.hints.length, 3);
    assert.ok(l.aside && l.sender && l.pending && l.story && l.meaning);
    assert.equal(new Set(l.keys).size, 9);
    for (const ch of l.code) assert.ok(l.keys.includes(ch));
    for (const compact of [false, true]) {
      const a = l.init(compact);
      const helper = helperScene(j, compact, l.actor, l.sender, { x: 480, y: 50, size: 180 });
      assert.doesNotMatch(helper + portrait(l.actor), /undefined|NaN/);
      assert.ok(helper.includes(l.sender));
      const route = routes[k][j];
      for (const id of route) {
        assert.equal(l.solved(a), false, l.title);
        assert.ok(l.prompt(a));
        const scene = l.draw(a, compact);
        assert.ok(scene.includes('data-id="' + id + '"'), l.title + ' ' + id);
        assert.doesNotMatch(scene + textileDefs(scene), /undefined|NaN/);
        l.tap(a, id);
      }
      assert.equal(l.solved(a), true, l.title);
      const done = l.draw(a, compact);
      assert.equal(Array.from(done.matchAll(/>([A-Z])<\/text>/g), (m) => m[1]).join(''), l.code);
      l.tap(a, route.at(-1));
      assert.equal(l.draw(a, compact), done);
      assert.equal(l.solved(l.init(compact)), false);
    }
  });
  console.log(c.name, '七关通过');
});
// Exercise the actual save/load functions with an in-memory replacement for browser storage.
const game = source('game');
const runSave = new Function(
  'document',
  'localStorage',
  'matchMedia',
  script + '\n' + game + '\nreturn JSON.parse(localStorage.getItem(key));',
);
const stub = () => ({
  dataset: {},
  style: { setProperty() {} },
  classList: { add() {}, remove() {}, toggle() {} },
  setAttribute() {},
  append() {},
  replaceChildren() {},
  getBoundingClientRect() {},
});
const dom = {
  body: stub(),
  querySelector: stub,
  querySelectorAll: () => [],
  createElement: stub,
  addEventListener() {},
};
const data = new Map([
  [
    'tidal-glyphs-letters',
    JSON.stringify({ index: 3, completed: 4, opened: [0, 1, 2, 3], sound: false }),
  ],
]);
const loadSave = () =>
  runSave(dom, { getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) }, () => ({
    matches: false,
    addEventListener() {},
  }));
const old = loadSave();
assert.equal(old.sound, false);
assert.deepEqual(old.chapters[0], { index: 3, completed: 4, opened: [0, 1, 2, 3] });
assert.equal(old.mode, 'logic');
assert.equal(old.chapters[2].completed, 0);
old.chapter = 2;
old.chapters[2] = { index: 2, completed: 2, opened: [0, 1] };
data.set('tidal-glyphs-seasons', JSON.stringify(old));
assert.deepEqual(loadSave(), old);
console.log('旧版信册迁移与跨组存档通过');
