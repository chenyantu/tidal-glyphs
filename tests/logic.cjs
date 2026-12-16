const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const script = ['puzzles', 'seasons', 'logic', 'game']
  .map((f) => fs.readFileSync(path.join(__dirname, '..', f + '.js'), 'utf8'))
  .join('\n');
const storage = new Map([
  [
    'tidal-glyphs-seasons',
    JSON.stringify({
      sound: false,
      chapter: 0,
      chapters: [{ index: 0, opened: [0, 1], completed: 2 }],
    }),
  ],
]);
const localStorage = { getItem: (k) => storage.get(k), setItem: (k, v) => storage.set(k, v) };
const stub = () => ({
  style: { setProperty() {} },
  dataset: {},
  classList: { toggle() {}, add() {}, remove() {} },
  querySelector() {
    return null;
  },
  querySelectorAll() {
    return [];
  },
  append() {},
  replaceChildren() {},
  setAttribute() {},
  getBoundingClientRect() {},
  setPointerCapture() {},
  getScreenCTM: () => ({ inverse: () => null }),
  close() {
    this.open = false;
  },
  showModal() {
    this.open = true;
  },
});
const nodes = new Map();
const $ = (s) => {
  if (!nodes.has(s)) nodes.set(s, stub());
  return nodes.get(s);
};
const document = {
  querySelector: $,
  querySelectorAll: () => [],
  addEventListener() {},
  body: stub(),
  createElement: stub,
};
const run = new Function(
  'document',
  'localStorage',
  'matchMedia',
  'DOMPoint',
  'setTimeout',
  script +
    `
return { start,enter,save,showMenu,stats:()=>({level,state,mode,chapter,index,input,consulted,medals,deals,lastReady}),load:(i,j,k)=>{deals[i*7+j]=k;start(j,i)} }
`,
);
const launch = (compact = false) =>
  run(
    document,
    localStorage,
    (q) => ({ matches: compact && q.includes('aspect-ratio'), addEventListener() {} }),
    class Point {
      matrixTransform() {
        return { x: 0, y: 0 };
      }
    },
    () => 0,
  );
function tap(i) {
  const stage = $('#stage');
  assert.match(stage.innerHTML, new RegExp('data-id="' + i + '"'));
  const e = {
    button: 0,
    pointerId: 5,
    target: { closest: (s) => (s === '[data-id]' ? { dataset: { id: i } } : null) },
    preventDefault() {},
  };
  stage.onpointerdown(e);
  stage.onpointerup(e);
}
const play = launch();
assert.equal(play.stats().mode, 'logic');
for (let n = 0; n < 28; n++) {
  const variants = new Set();
  for (let k = 0; k < 3; k++) {
    const game = launch(Boolean(n % 2));
    game.load(Math.floor(n / 7), n % 7, k);
    const { level: l } = game.stats();
    const name = l.title + ' ' + k;
    const record = () => JSON.stringify(game.stats().state);
    assert.equal(l.hints.length, 3);
    assert(!l.explore && !l.move);
    assert(!game.stats().lastReady, name);
    for (const ch of l.code) game.enter(ch);
    assert.equal(game.stats().input, '');
    const initial = record();
    variants.add($('#stage').innerHTML + $('#detail').textContent + l.plan.join(','));
    assert(l.plan.length >= 3);
    tap(l.plan[0]);
    assert.equal(game.stats().state.steps, 1);
    $('#undo').onclick();
    assert.equal(record(), initial, name);
    for (const i of l.plan) {
      assert.equal(game.stats().lastReady, false, name);
      const art = $('#stage').innerHTML;
      assert.doesNotMatch(art, /undefined|NaN|Infinity/);
      assert.doesNotMatch($('#detail').textContent, /undefined|NaN/);
      tap(i);
    }
    assert.equal(game.stats().lastReady, true, name);
    assert.equal(game.stats().state.steps, l.plan.length);
    assert(l.goal >= l.plan.length);
    assert.match($('#stage').innerHTML, />[A-Z]<\/text>/);
    assert.equal($('#bench').hidden, true);
    for (const ch of l.code) game.enter(ch);
    assert.match($('#panel').innerHTML, /★ 金邮戳/);
    assert.equal(game.stats().medals[n] & (1 << k), 1 << k);
    assert.equal($('dialog').open, true);
  }
  assert.equal(variants.size, 3, 'distinct deals ' + n);
}
console.log('28 关 × 3 局均可操作、撤回、解谜、拼词和获取金邮戳');
const again = launch();
$('#deal').onclick();
assert.equal(again.stats().deals[27], 0);
$('#hint').onclick();
$('.primary').onclick();
assert(!again.stats().consulted);
$('.primary').onclick();
assert(again.stats().consulted);
$('#reset').onclick();
assert(again.stats().consulted);
for (const i of again.stats().level.plan) tap(i);
for (const ch of again.stats().level.code) again.enter(ch);
assert.match($('#panel').innerHTML, /✦ 已收信/);
again.showMenu();
$('#easyMode').onclick();
assert.equal(launch().stats().mode, 'easy');
console.log('换局循环、提示、普通通关与轻松模式存档通过');
