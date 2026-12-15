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
for (const k in icons) if ($('#' + k)) $('#' + k).innerHTML = icon(k);
const key = 'tidal-glyphs-letters';
const oldKey = 'tidal-glyphs-v1';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let saved = {};
try {
  const previous = JSON.parse(localStorage.getItem(oldKey)) || {};
  saved = JSON.parse(localStorage.getItem(key)) || {
    completed: previous.completed,
    sound: previous.sound,
    index: 0,
  };
} catch {}
const bound = (n) => (Number.isInteger(n) ? Math.min(Math.max(n, 0), levels.length) : 0);
const opened = new Set(
  Array.isArray(saved.opened)
    ? saved.opened.filter((i) => Number.isInteger(i) && i >= 0 && i < levels.length)
    : [],
);
let completed = Math.max(bound(saved.completed), ...Array.from(opened, (i) => i + 1)),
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
  try {
    localStorage.setItem(key, JSON.stringify({ completed, index, sound, opened: [...opened] }));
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
}
const narrow = matchMedia('(max-aspect-ratio: 4/5)');
function layout() {
  const size = sceneLayout(index, narrow.matches);
  stage.setAttribute('viewBox', size.bounds);
}
narrow.addEventListener('change', () => {
  drag = null;
  stopCall();
  if (index !== 0) {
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
  const song = songs[state.round];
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
function render(focus, action) {
  instruction();
  const ready = assembled[index](state);
  const isNew = ready && !lastReady;
  lastReady = ready;
  const friend = helperScene(index, narrow.matches);
  stage.innerHTML = defs + friend + level.draw(state, narrow.matches);
  stage.classList.toggle('ready', ready);
  if (level === whale) stage.dataset.mode = state.mode;
  else delete stage.dataset.mode;

  if (level === finale && action === 4 && !state.notice && state.history.length) {
    const moved = state.home ^ state.history[state.history.length - 1].home;
    for (let i = 0; i < 4; i++)
      if ((moved >> i) & 1) {
        const el = stage.querySelector('#bear' + i);
        const offset = bitCount(moved) === 1 ? 0 : (moved & -moved) === 1 << i ? -45 : 45;
        el.style.setProperty('--lane', offset + 'px');
        el.style.setProperty(
          '--from',
          ((narrow.matches ? 365 : 283) + 72) * (state.side ? 1 : -1) + 'px',
        );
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
function start(i) {
  stopCall();
  if (modal.open) modal.close();
  index = i;
  level = levels[i];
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
  $('#night').textContent = '第 ' + number(i) + ' 夜  /  07';
  $('h1').textContent = level.title;

  $('#feedback').textContent = '';
  document.body.dataset.night = i + 1;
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
  show(
    '松 果 邮 局',
    '选择关卡',
    levels
      .map(
        (l, i) =>
          `<button data-level="${i}" class="level ${i === index ? 'current' : ''}" ${i > completed ? 'disabled' : ''}><b>${number(i)}</b>${l.title}${l.pending ? '<span class="new">新机关</span>' : ''}<em>${opened.has(i) ? '✦' : i > completed ? '·' : '◯'}</em></button>`,
      )
      .join(''),
  );
  panel.querySelectorAll('[data-level]').forEach(
    (b) =>
      (b.onclick = () => {
        tone();
        start(+b.dataset.level);
      }),
  );
}
function showHint() {
  show(
    '线 索  ' + (hint + 1) + ' / 3',
    level.title,
    `<p>${level.hints[hint]}</p><button class="primary">${hint === 2 ? '回到谜题' : '再看一条'}</button>`,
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
  start(index);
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
    levels
      .map((l, i) =>
        opened.has(i)
          ? '<strong class="' + (current === i ? 'fresh' : '') + '">' + l.code + '</strong>'
          : '<span>···</span>',
      )
      .join(' ') +
    '</div>'
  );
}
const allRead = () => opened.size === levels.length;
function book() {
  show(
    '松 果 邮 局　·　' + opened.size + ' / 7',
    '七封来信',
    stampLine() +
      '<p class="book-note">' +
      (allRead()
        ? '七封信都到了。翻开明信片，读读它们合写的故事。'
        : '每解一关，收下一封信。七个单词会拼成一句话。') +
      '</p>' +
      levels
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
  if (allRead()) $('#postcard').onclick = ending;
}
$('#book').onclick = book;
function ending() {
  show(
    '松 果 邮 局　·　七 夜 终 章',
    '回家的路',
    '<img class="postcard" src="assets/postcard.webp" alt="红狐狸陪四只小熊回到熊妈妈身边">' +
      '<div class="final-line" lang="en">' +
      sentence +
      '</div><p>一只红狐狸带着四只小熊回了家。</p>' +
      '<button class="primary">翻阅七封信</button><button class="text-link">回到选关</button>',
  );
  $('.primary').onclick = book;
  $('.text-link').onclick = showMenu;
}
function readLetter(i, review = false, newlyCompleted = false) {
  const l = levels[i],
    last = i === levels.length - 1;
  const finished = allRead() && (last || newlyCompleted);
  const caption = review ? '返回信册' : finished ? '展开明信片' : last ? '找回漏掉的信' : '下一夜　→';
  show(
    '第 ' + number(i) + ' 封　·　' + l.sender,
    l.title,
    '<div class="letter-head">' +
      portrait(i) +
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
      stampLine(i) +
      '<button class="primary">' +
      caption +
      '</button>' +
      (review ? '<button class="text-link">再玩这关</button>' : ''),
  );
  $('.primary').onclick = () => {
    if (review) book();
    else if (finished) ending();
    else if (!last) start(i + 1);
    else start(levels.findIndex((_, j) => !opened.has(j)));
  };
  if (review) $('.text-link').onclick = () => start(i);
}
function success() {
  const firstRead = !opened.has(index);
  completed = Math.max(completed, index + 1);
  opened.add(index);
  save();
  [0, 4, 7, 12, 16].forEach((n, i) => tone(n, i * 0.11, 1.1));
  readLetter(index, false, firstRead);
}
function enter(ch) {
  if (locked || modal.open) return;
  hideRemark();
  $('#feedback').textContent = '';
  if (ch === 'back') {
    input = input.slice(0, -1);
    tone(-7);
    slots();
    return;
  }
  if (!level.keys.includes(ch)) return;
  input += ch;
  slots();
  tone([0, 2, 4, 7, 9, 12, 14, 16, 19][level.keys.indexOf(ch)]);
  const b = $('[data-ch="' + ch + '"]');
  b.classList.add('press');
  setTimeout(() => b.classList.remove('press'), 135);
  if (input.length < level.code.length) return;
  if (level.pending && !assembled[index](state)) {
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
  const previousIndex = index;
  setTimeout(() => {
    $('#slots').classList.remove('shake');
    if (index === previousIndex && locked) {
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
    if (i !== 5 && state.mode !== 'reply') {
      if (state.mode !== 'calling') {
        tone(pitches[i]);
        const el = stage.querySelector('[data-id="' + i + '"]');
        el.classList.add('sing');
        setTimeout(() => el.classList.remove('sing'), 440);
      }
      return;
    }
    if (i === 5) clearTimeout(callTimer);
  }
  level.tap(state, i);
  hideRemark();
  render(keyboard ? i : undefined, i);

  if (level === whale) {
    if (i === 5) {
      callSong();
      return;
    }
    tone(pitches[i]);
    if (state.mode === 'miss') tone(-6, 0.18);
    if (state.mode === 'next') tone(12, 0.18);
    return;
  }
  if (index === 0 && i === 3 && !lastReady) say();
  if (level === finale && state.notice) {
    tone(-6);
    return;
  }
  tone(2 + (i % 6));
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
start(Math.min(bound(saved.index), completed, levels.length - 1));
