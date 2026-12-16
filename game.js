'use strict';
const $ = (sel) => document.querySelector(sel);
const stage = $('#stage'),
  modal = $('dialog'),
  panel = $('#panel');
const icons = {
  sound: 'M11 4 5 9H2v6h3l6 5z M15 8q4 4 0 8M18 5q7 7 0 14',
  mute: 'M11 4 5 9H2v6h3l6 5z M16 9l6 6m-6 0 6-6',
  reset: 'M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6',
  hint: 'M9 17c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9zM10 21h4M12 17v-5l-2-2m2 2 2-2',
  menu: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  erase: 'M9 5h13v14H9l-7-7zM12 9l6 6m0-6-6 6',
  close: 'M6 6l12 12M6 18 18 6',
};
const icon = (k) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
for (const k in icons)
  if ($('#' + k)) $('#' + k).innerHTML = icon(k) + (k === 'menu' ? '<span>故事</span>' : '');
const key = 'tidal-glyphs-seasons';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
function readSave(k) {
  try {
    return JSON.parse(localStorage.getItem(k)) || {};
  } catch {
    return {};
  }
}
const archive = readSave(key);
const older = readSave('tidal-glyphs-v1'),
  letters = readSave('tidal-glyphs-letters');
const saved = archive.chapters
  ? archive
  : {
      chapter: 0,
      sound: letters.sound ?? older.sound,
      chapters: [{ ...letters, completed: letters.completed ?? older.completed }],
    };
const records = chapters.map((c, id) => {
  const item = saved.chapters[id] || {},
    n = c.levels.length;
  const opened = new Set(
    Array.isArray(item.opened) ? item.opened.filter((j) => Number.isInteger(j) && j >= 0 && j < n) : [],
  );
  const completed = Math.min(
    n,
    Math.max(
      0,
      Number.isInteger(item.completed) ? item.completed : 0,
      ...Array.from(opened, (j) => j + 1),
    ),
  );
  const index = Number.isInteger(item.index) ? Math.min(Math.max(item.index, 0), n - 1, completed) : 0;
  return { completed, index, opened };
});
let chapter = Number.isInteger(saved.chapter) && chapters[saved.chapter] ? saved.chapter : 0;
let mode = saved.mode === 'easy' ? 'easy' : 'logic';
const medals = Array.from({ length: 28 }, (_, i) =>
  Number.isInteger(saved.medals?.[i]) ? saved.medals[i] & 7 : 0,
);
const deals = Array.from({ length: 28 }, (_, i) =>
  [1, 2].includes(saved.deals?.[i]) ? saved.deals[i] : 0,
);
let past = [],
  consulted = false;
const nightId = () => chapter * 7 + index;
const starLine = (i) => each(3, (j) => (medals[i] & (1 << j) ? '★' : '☆'));
const gilded = () => state.steps <= level.goal && !consulted;
let current,
  activeLevels,
  opened,
  completed,
  index,
  level,
  state,
  input = '',
  drag = null,
  locked = false,
  hint = 0,
  sound = saved.sound !== false,
  audio;
function save() {
  Object.assign(records[chapter], { index, completed });
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        chapter,
        mode,
        medals,
        deals,
        sound,
        chapters: records.map((r) => ({ ...r, opened: [...r.opened] })),
      }),
    );
  } catch {}
}

function tone(n = 0, delay = 0, length = 0.42) {
  if (!sound) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const t = audio.currentTime + delay;
    const oscillator = audio.createOscillator(),
      gain = audio.createGain();
    oscillator.frequency.value = 293.66 * Math.pow(2, n / 12);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.12, t + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(t);
    oscillator.stop(t + length + 0.02);
  } catch {}
}
function showSound() {
  $('#sound').innerHTML = icon(sound ? 'sound' : 'mute');
  $('#sound').title = sound ? '关闭音效' : '开启音效';
  $('#sound').setAttribute('aria-pressed', String(sound));
}
$('#sound').onclick = () => {
  sound = !sound;
  showSound();
  tone(5);
  save();
};
showSound();
$('#dust').innerHTML = each(
  22,
  (i) =>
    `<i style="left:${(i * 137.7) % 100}%;top:${(i * 23.17) % 82}%;animation-delay:-${i * 0.33}s;width:${(i % 3) + 1}px;height:${(i % 3) + 1}px"></i>`,
);
const number = (i) => String(i + 1).padStart(2, '0');
function slots() {
  $('#slots').innerHTML = each(
    level.code.length,
    (i) => `<span class="${input.length === i ? 'on' : ''}">${input[i] || ''}</span>`,
  );
  $('#erase').disabled = !input || locked;
  for (const key of document.querySelectorAll('[data-ch]'))
    key.classList.toggle(
      'guide',
      !level.logic && lastReady && key.dataset.ch === level.code[input.length],
    );
}
const narrow = matchMedia('(max-aspect-ratio: 4/5)');
// A small inset around each tile keeps the neighbouring scene outside the viewport.
function backdrop(c, i) {
  const room = $('#room');
  if (!c && !i) {
    room.replaceChildren();
    return;
  }
  const opening = !i,
    tile = opening ? c - 1 : i - 1,
    cols = opening ? 1 : 2;
  const img = document.createElement('img');
  img.alt = '';
  img.src = opening ? openers : seasonScenery[c];
  img.style.width = cols * 102 + '%';
  img.style.left = -(1 + (tile % cols) * 102) + '%';
  img.style.top = -(1 + Math.floor(tile / cols) * 102) + '%';
  const frame = document.createElement('div');
  frame.className = 'diorama';
  const points = [
    [0, 29, 26, 25, 43, 62, 48],
    [32, 27, 40, 62, 63, 47, 51],
    [32, 31, 22, 40, 40, 56, 32],
    [36, 31, 50, 38, 50, 36, 48],
  ];
  frame.style.setProperty('--focus', points[c][i] + '%');
  frame.append(img);
  room.replaceChildren(frame);
}
function stageSize() {
  if (level.logic && level.layout) return { bounds: '60 -6 840 478', size: 0 };
  return chapter || level.logic
    ? narrow.matches
      ? { bounds: '100 -254 760 746', x: 480, y: -6, size: 238 }
      : { bounds: '-236 -15 1100 500', x: -60, y: 403, size: 327 }
    : sceneLayout(index, narrow.matches);
}

function layout() {
  const size = stageSize();
  stage.setAttribute('viewBox', size.bounds);
}
narrow.addEventListener('change', () => {
  drag = null;
  stopCall();
  if (level !== owls) {
    layout();
    render();
    return;
  }
  const from = level.init(!narrow.matches),
    to = level.init(narrow.matches);
  // Reflow unused positions and keep assembled groups together on rotation.
  const next = state.map((x, i) =>
    x === from[i] && !state.some((p, j) => p === x && j !== i) ? to[i] : x,
  );
  state = next;
  state.forEach((x, i) => level.move(state, i, x, narrow.matches));
  layout();
  render();
});
let lastReady = false;
let callTimer;
function stopCall() {
  clearTimeout(callTimer);
  if (level === whale && state.mode === 'calling') {
    state.mode = 'idle';
    render();
  }
}
function callSong() {
  const song = melody;
  let next = 0;
  function play() {
    if (state.mode !== 'calling') return;
    if (next === song.length) {
      state.mode = 'reply';
      instruction();
      stage.dataset.mode = state.mode;
      return;
    }
    const note = song[next++];
    tone(pitches[note], 0, 0.55);
    stage.querySelector('[data-id="' + note + '"]').classList.add('sing');
    callTimer = setTimeout(() => {
      stage.querySelector('.sing')?.classList.remove('sing');
      callTimer = setTimeout(play, 185);
    }, 590);
  }
  callTimer = setTimeout(play, 340);
}
function toolsForNight(ready) {
  const visible = level.logic && !ready;
  document.body.dataset.play = visible ? 'logic' : 'letters';
  $('#bench').hidden = !visible;
  if (!visible) return;
  $('#undo').disabled = past.length === 0;
  $('#dealNo').textContent =
    deals[nightId()] + 1 + '/3' + ((medals[nightId()] >> deals[nightId()]) & 1 ? ' ★' : '');
  $('#detail').textContent = level.detail(state.v);
  $('#score').innerHTML =
    '<b>' +
    state.steps +
    ' 步</b><small>' +
    (consulted ? '已看解法' : (gilded() ? '★ ' : '☆ ') + '金邮戳 ≤ ' + level.goal + ' 步') +
    '</small>';
}
function instruction() {
  $('#instruction').textContent = level.prompt ? level.prompt(state) : level.instruction;
}

let remarkTimer = 0;
function hideRemark() {
  clearTimeout(remarkTimer);
  $('#remark').textContent = '';
}
function say() {
  hideRemark();
  $('#remark').textContent = level.aside;
  remarkTimer = setTimeout(hideRemark, 3300);
  react(true);
  tone(7);
}
function react(celebrate) {
  const mascot = stage.querySelector('.helper');
  if (!mascot || reduced.matches) return;
  mascot.classList.remove('nod', 'cheer');
  void mascot.getBoundingClientRect();
  mascot.classList.add(celebrate ? 'cheer' : 'nod');
}
function render(focus, action, crossing = 0) {
  instruction();
  const ready = chapter || level.logic ? level.solved(state) : assembled[index](state);
  toolsForNight(ready);
  const isNew = ready && !lastReady;
  lastReady = ready;
  const friend = helperScene(index, narrow.matches, level.actor ?? index, level.sender, stageSize());
  const board = level.draw(state, narrow.matches);
  stage.innerHTML = defs + textileDefs(board) + friend + board;
  stage.classList.toggle('ready', ready);
  if (isNew && !level.code.startsWith(input)) input = '';
  slots();
  if (level === whale) stage.dataset.mode = state.mode;
  else delete stage.dataset.mode;

  if (level === finale && action === 4 && !state.notice && crossing) {
    const moved = crossing;
    for (let i = 0; i < 4; i++)
      if ((moved >> i) & 1) {
        const el = stage.querySelector('#bear' + i);
        const offset = (moved & -moved) === 1 << i ? -45 : 45;
        el.style.setProperty('--lane', offset + 'px');
        el.style.setProperty('--from', (narrow.matches ? 365 : 305) + 82 + 'px');
        el.classList.add('crossing');
      }
  }
  if (action !== undefined) {
    const pressed = stage.querySelector('[data-id="' + action + '"]');
    pressed?.classList.add('changed');
    if (level === whale && pressed) setTimeout(() => pressed.classList.remove('changed'), 470);
    if (index === 5) stage.querySelector('.ray')?.classList.add('retrace');
    react(isNew);
    if (isNew) {
      tone(9, 0.09);
      tone(12, 0.21);
      stage.querySelectorAll('.owl-pose,.family').forEach((el) => el.classList.add('delight'));
    }
  }
  if (focus !== undefined)
    stage.querySelector('[data-id="' + focus + '"]')?.focus({ preventScroll: true });
}
function start(i, id = chapter, keepHint = false) {
  stopCall();
  if (modal.open) modal.close();
  index = i;
  chapter = id;
  current = chapters[id];
  activeLevels = current.levels;
  opened = records[id].opened;
  completed = records[id].completed;
  level = mode === 'logic' ? makeChallenge(id, i, deals[nightId()]) : activeLevels[i];
  past = [];
  if (!keepHint) consulted = false;
  backdrop(id, i);
  hideRemark();
  lastReady = false;
  state = level.init(narrow.matches);
  $('#keys').innerHTML = Array.from(
    level.keys,
    (ch) => '<button data-ch="' + ch + '">' + ch + '</button>',
  ).join('');
  input = '';
  hint = 0;
  drag = null;
  locked = false;
  $('#night').textContent = current.name + ' · ' + number(i) + '/07';
  $('h1').textContent = level.title;

  $('#feedback').textContent = '';
  document.body.dataset.night = chapter || level.logic ? 'season' : i + 1;
  document.body.dataset.journey = chapter;
  layout();
  render();
  slots();
  save();
  stage.classList.remove('appear');
  void stage.getBoundingClientRect();
  stage.classList.add('appear');
}
function show(kicker, title, content) {
  stopCall();
  panel.innerHTML = `<div class="eyebrow">${kicker}</div><h2 id="heading">${title}</h2>${content}`;
  hideRemark();
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function showMenu() {
  const count = records.reduce((sum, r) => sum + r.opened.size, 0);
  show(
    '松 果 邮 局　·　' + count + ' / 28',
    '四季故事',
    '<div class="modes"><button id="logicMode" aria-pressed="' +
      (mode === 'logic') +
      '">推理</button><button id="easyMode" aria-pressed="' +
      (mode === 'easy') +
      '">轻松</button></div>' +
      '<div class="shelf">' +
      chapters
        .map((c, i) => {
          const r = records[i],
            num = r.opened.size;
          return `<button data-journey="${i}" class="story-tile season${i}${chapter === i ? ' here' : ''}"><span class="postmark">${portrait(c.hero)}</span><span class="intro"><b>${c.name}</b><small>${c.blurb}</small><span class="pins">${each(7, (j) => '<i class="' + (r.opened.has(j) ? 'sent' : '') + '"></i>')}</span></span><span class="total">${num}/7</span></button>`;
        })
        .join('') +
      '</div><p class="shelf-note">' +
      (mode === 'logic'
        ? '★ ' + medals.filter(Boolean).length + ' / 28 关获金邮戳　·　每关可换三局'
        : '独立机关与发光木键引导') +
      '<br>切换玩法会重开当前关，信册进度共享。</p>',
  );
  function switchMode(next) {
    if (mode === next) return;
    mode = next;
    start(index);
    showMenu();
  }
  $('#logicMode').onclick = () => switchMode('logic');
  $('#easyMode').onclick = () => switchMode('easy');
  panel
    .querySelectorAll('[data-journey]')
    .forEach((b) => (b.onclick = () => showLevels(+b.dataset.journey)));
}
function showLevels(id) {
  const c = chapters[id],
    r = records[id];
  show(
    '第 ' + number(id) + ' 组　·　' + r.opened.size + ' / 7',
    c.name,
    c.levels
      .map(
        (l, i) =>
          `<button data-level="${i}" class="level ${i === r.index ? 'current' : ''}" ${i > r.completed ? 'disabled' : ''}><b>${number(i)}</b>${l.title}<em>${mode === 'logic' && medals[id * 7 + i] ? starLine(id * 7 + i) : r.opened.has(i) ? '✦' : i > r.completed ? '·' : '◯'}</em></button>`,
      )
      .join('') +
      '<button class="text-link" id="allStories">‹ 四季故事</button>' +
      (r.opened.size === 7 ? '<button class="text-link" id="seeCard">查看明信片</button>' : ''),
  );
  panel.querySelectorAll('[data-level]').forEach(
    (b) =>
      (b.onclick = () => {
        tone();
        start(+b.dataset.level, id);
      }),
  );
  $('#allStories').onclick = showMenu;
  if ($('#seeCard')) $('#seeCard').onclick = () => ending(id);
}

$('#undo').onclick = () => {
  if (!level.logic || !past.length || lastReady) return;
  state = past.pop();
  render();
  tone(-3);
};
$('#deal').onclick = () => {
  const id = nightId();
  deals[id] = (deals[id] + 1) % 3;
  start(index);
  tone(5);
};
$('#score').onclick = () => {
  show(
    '推 理　·　第 ' + (deals[nightId()] + 1) + ' 局',
    '金邮戳',
    '<p>用 ' +
      level.goal +
      ' 步以内解开机关，就能盖上金邮戳。超出步数也可以收信。</p><p>每次有效点击算一步，撤回会退还步数。前两条提示可以放心看。查看完整解法后，本次只收信。</p><p>每关有三局。换局会重新开局，保留已收集的邮戳。任一局拿到金邮戳就算收集成功。选关里的三颗星会分别记录三局的成绩。</p><button class="primary">继续解谜</button>',
  );
  $('.primary').onclick = () => modal.close();
};
function showHint() {
  if (level.logic && lastReady) {
    show(
      '机 关 已 解 开',
      level.title,
      '<p>按从左到右的顺序，在木键上拼出 ' +
        level.code +
        '。按错可以退格。</p><button class="primary">继续拼词</button>',
    );
    $('.primary').onclick = () => modal.close();
    return;
  }
  if (level.logic && hint === 2) consulted = true;
  if (level.logic) toolsForNight(lastReady);
  show(
    '线 索  ' + (hint + 1) + ' / 3',
    level.title,
    `<p>${level.hints[hint]}</p><button class="primary">${hint === 2 ? '回到谜题' : hint === 1 && level.logic ? '查看解法（本次不获金邮戳）' : '再看一条'}</button>`,
  );
  $('.primary').onclick = () => {
    if (hint === 2) modal.close();
    else {
      hint++;
      showHint();
    }
  };
}
$('#menu').onclick = showMenu;
$('#close').onclick = () => modal.close();
$('#reset').onclick = () => {
  start(index, chapter, true);
  tone(-3);
};
$('#hint').onclick = showHint;
modal.onclick = (e) => {
  if (e.target === modal) {
    const r = modal.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      modal.close();
  }
};
function stampLine(current = -1) {
  return (
    '<div class="line" aria-label="信中收集的单词">' +
    activeLevels
      .map((l, i) =>
        opened.has(i)
          ? '<strong class="' + (current === i ? 'fresh' : '') + '">' + l.code + '</strong>'
          : '<span>···</span>',
      )
      .join(' ') +
    '</div>'
  );
}
const allRead = () => opened.size === activeLevels.length;
function book() {
  show(
    current.name + '　·　' + opened.size + ' / 7',
    '七封来信',
    stampLine() +
      '<p class="book-note">' +
      (allRead()
        ? '七封信都到了。翻开明信片，读读它们合写的故事。'
        : '每解一关，收下一封信。七个单词会拼成一句话。') +
      '</p>' +
      activeLevels
        .map(
          (l, i) =>
            '<button class="level" data-page="' +
            i +
            '" ' +
            (i > completed ? 'disabled' : '') +
            '><b>' +
            number(i) +
            '</b>' +
            l.sender +
            '<em>' +
            (opened.has(i) ? l.code : i <= completed ? '去解谜' : '未寄达') +
            '</em></button>',
        )
        .join('') +
      (allRead() ? '<button class="primary" id="postcard">查看明信片</button>' : ''),
  );
  panel.querySelectorAll('[data-page]').forEach(
    (b) =>
      (b.onclick = () => {
        const n = Number(b.dataset.page);
        opened.has(n) ? readLetter(n, true) : start(n);
      }),
  );
  if (allRead()) $('#postcard').onclick = () => ending();
}
$('#book').onclick = book;
function ending(id = chapter) {
  const c = chapters[id],
    next = chapters[id + 1];
  const picture =
    id === 0
      ? '<img class="postcard" src="assets/postcard.webp" alt="红狐狸陪四只小熊回到熊妈妈身边">'
      : `<div role="img" aria-label="${c.translation}" class="postcard trio" style="background-image:url('${posters}');background-position:center ${(id - 1) * 50}%"></div>`;
  show(
    c.name + '　·　七 夜 终 章',
    c.title,
    picture +
      '<div class="final-line" lang="en">' +
      c.sentence +
      '</div><p>' +
      c.translation +
      '</p>' +
      '<button class="primary">' +
      (next ? '下一组 · ' + next.name : '四季故事') +
      '</button>' +
      (id === chapter ? '<button class="text-link" id="review">翻阅七封信</button>' : '') +
      '<button class="text-link" id="backLevels">回到选关</button>',
  );
  $('.primary').onclick = () => (next ? start(records[id + 1].index, id + 1) : showMenu());
  if ($('#review')) $('#review').onclick = book;
  $('#backLevels').onclick = () => showLevels(id);
}

function readLetter(i, review = false, newlyCompleted = false) {
  const l = activeLevels[i],
    last = i === activeLevels.length - 1;
  const finished = allRead() && (last || newlyCompleted);
  const caption = review ? '返回信册' : finished ? '展开明信片' : last ? '找回漏掉的信' : '下一夜　→';
  show(
    '第 ' + number(i) + ' 封　·　' + l.sender,
    l.title,
    '<div class="letter-head">' +
      portrait(l.actor ?? i) +
      '<div><div class="word" lang="en">' +
      l.code +
      '</div><div class="phrase" lang="en">' +
      l.phrase +
      '</div><div class="meaning">' +
      l.meaning +
      '</div></div></div>' +
      '<p class="message">' +
      l.story +
      '</p>' +
      (level.logic && !review
        ? '<div class="reward">' +
          (gilded() ? '★ 金邮戳' : '✦ 已收信') +
          '　' +
          state.steps +
          ' 步　·　第 ' +
          (deals[nightId()] + 1) +
          ' 局</div>'
        : '') +
      stampLine(i) +
      '<button class="primary">' +
      caption +
      '</button>' +
      (review
        ? '<button class="text-link">再玩这关</button>'
        : level.logic
          ? '<button class="text-link" id="again">再玩一局</button>'
          : ''),
  );
  $('.primary').onclick = () => {
    if (review) book();
    else if (finished) ending();
    else if (!last) start(i + 1);
    else start(activeLevels.findIndex((_, j) => !opened.has(j)));
  };
  if (!review && level.logic) $('#again').onclick = () => $('#deal').onclick();
  if (review) $('.text-link').onclick = () => start(i);
}
function success() {
  const firstRead = !opened.has(index);
  completed = Math.max(completed, index + 1);
  opened.add(index);
  if (level.logic && gilded()) medals[nightId()] |= 1 << deals[nightId()];
  save();
  [0, 4, 7, 12, 16].forEach((n, i) => tone(n, i * 0.11, 1.1));
  readLetter(index, false, firstRead);
}
function enter(ch) {
  if (locked || modal.open || (level.logic && !lastReady)) return;
  hideRemark();
  $('#feedback').textContent = '';
  if (ch === 'back') {
    input = input.slice(0, -1);
    tone(-7);
    slots();
    return;
  }
  if (!level.keys.includes(ch)) return;
  if (!level.logic && lastReady && level.code[input.length] !== ch) {
    $('#feedback').textContent = '试试发光的木键';
    return;
  }
  input += ch;
  slots();
  tone([0, 2, 4, 7, 9, 12, 14, 16, 19][level.keys.indexOf(ch)]);
  const b = $('[data-ch="' + ch + '"]');
  b.classList.add('press');
  setTimeout(() => b.classList.remove('press'), 135);
  if (input.length < level.code.length) return;
  if (level.pending && !lastReady) {
    input = '';
    slots();
    $('#feedback').textContent = level.pending;
    tone(-5);
    return;
  }
  if (input === level.code) {
    success();
    input = '';
    slots();
    return;
  }
  locked = true;
  slots();
  $('#slots').classList.add('shake');
  $('#feedback').textContent = '印章没对上，再试一次';
  const previousLevel = level;
  setTimeout(() => {
    $('#slots').classList.remove('shake');
    if (level === previousLevel && locked) {
      input = '';
      locked = false;
      slots();
    }
  }, 470);
}
$('#erase').onclick = () => enter('back');
$('#keys').onclick = (e) => {
  if (e.target.dataset.ch) enter(e.target.dataset.ch);
};
function tap(i, keyboard = false) {
  $('#feedback').textContent = '';
  if (level === whale) {
    if (whale.solved(state)) return;
    clearTimeout(callTimer);
  }
  const crossing = level === finale && i === 4 ? state.pick : 0;
  if (level.logic && lastReady) return;
  const before = level.logic ? { ...state, note: '' } : null;
  level.tap(state, i);
  if (before && state.steps > before.steps) past.push(before);
  hideRemark();
  render(keyboard ? i : undefined, i, crossing);

  if (before && state.steps > before.steps && !lastReady && !reduced.matches) {
    const pieces = stage.querySelectorAll('[data-piece]');
    for (const el of pieces) {
      const id = Number(el.dataset.piece);
      const previous = before.v.indexOf(id),
        next = state.v.indexOf(id);
      if (previous >= 0 && next >= 0 && previous !== next) {
        const dx = (previous - next) * Number(el.dataset.stride);
        el.animate?.(
          [
            { transform: 'translate(' + dx + 'px,0)' },
            { transform: 'translate(' + dx / 2 + 'px,' + (previous < next ? -18 : 10) + 'px)' },
            { transform: 'translate(0,0)' },
          ],
          { duration: 235, easing: 'ease-out' },
        );
      }
    }
  }
  if (level === whale) {
    if (i === 5) {
      callSong();
      return;
    }
    tone(pitches[i]);

    return;
  }
  if (level === owls && i === 3 && !lastReady) say();
  if (level === finale && state.notice) return;
  tone(level.sound ? level.sound(i) : 2 + (i % 6));
}
const localPoint = (e) =>
  new DOMPoint(e.clientX, e.clientY).matrixTransform(stage.getScreenCTM().inverse());
function scan(e) {
  const { x, y } = localPoint(e),
    old = state.found;
  explore(state, x, y);
  if (old !== state.found) {
    render(undefined, 0);
    tone(5);
    return;
  }
  $('#scope').setAttribute('transform', 'translate(' + state.x + ' ' + state.y + ')');
  $('#aperture').setAttribute('cx', state.x);
  $('#aperture').setAttribute('cy', state.y);
}

stage.onpointerdown = (e) => {
  if (e.target.closest('.helper')) {
    e.preventDefault();
    say();
    return;
  }
  hideRemark();
  const g = e.target.closest('[data-id]');
  if (!g || drag || e.button !== 0) return;
  e.preventDefault();
  stage.setPointerCapture(e.pointerId);
  const i = +g.dataset.id;
  drag = { id: e.pointerId, i, x: localPoint(e).x, old: state[i], g, moved: false };
  if (level.explore) scan(e);
  if (level.move) g.classList.add('held');
  $('#feedback').textContent = '';
};
stage.onpointermove = (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (level.explore) {
    scan(e);
    return;
  }
  if (!level.move) return;
  const dx = localPoint(e).x - drag.x;
  if (!drag.moved && Math.abs(dx) < 6) return;
  drag.moved = true;
  level.move(state, drag.i, drag.old + dx, narrow.matches);
  const offset = 'translate(' + (state[drag.i] - drag.old) + ' 0)';
  drag.g.setAttribute('transform', offset);
  $('#thread' + drag.i)?.setAttribute('transform', offset);
};
stage.onpointerup = (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const { moved, i } = drag;
  drag = null;
  if (level.explore) return;
  if (moved) {
    level.snap(state, i);
    render(undefined, i);
    tone(5);
  } else tap(i);
};
stage.onlostpointercapture = (e) => {
  if (drag && drag.id === e.pointerId) {
    drag = null;
    render();
  }
};
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || modal.open || drag) return;
  if (level.logic && !lastReady && e.key === 'Backspace') {
    e.preventDefault();
    $('#undo').onclick();
    return;
  }
  if (e.target.closest('.helper') && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    say();
    return;
  }
  const g = e.target.closest('[data-id]');
  if (g) {
    const i = +g.dataset.id;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      tap(i, true);
      return;
    }
    if (level.explore && e.key.startsWith('Arrow')) {
      e.preventDefault();
      explore(
        state,
        state.x + 42 * ((e.key === 'ArrowRight') - (e.key === 'ArrowLeft')),
        state.y + 42 * ((e.key === 'ArrowDown') - (e.key === 'ArrowUp')),
      );
      render(i, i);
      return;
    }
    if (level.move && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      level.move(state, i, state[i] + (e.key === 'ArrowLeft' ? -20 : 20), narrow.matches);
      for (let j = 0; j < state.length; j++)
        if (j !== i && Math.abs(state[j] - state[i]) < 10) state[i] = state[j];
      render(i, i);
      return;
    }
  }
  if (e.repeat) return;
  if (/^[a-z]$/i.test(e.key)) {
    e.preventDefault();
    enter(e.key.toUpperCase());
  }
  if (e.key === 'Backspace') {
    e.preventDefault();
    enter('back');
  }
  if (e.key === 'Escape') showMenu();
});
start(records[chapter].index);
