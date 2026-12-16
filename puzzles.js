// Logical canvas 960 × 480. Each puzzle owns its state and draws only on interaction.

const gold = '#ffc471',
  ivory = '#fff1c6',
  ink = '#3b1c0d',
  brass = '#ca9363';
const range = (n) => Array.from({ length: n }, (_, i) => i);
const each = (n, fn) => range(n).map(fn).join('');
const mod = (n, m) => ((n % m) + m) % m;
const pos = (x, y, body, r = 0, s = 1) =>
  `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${body}</g>`;
const disc = (x, y, r, fill = ink, stroke = 'none', w = 2) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const path = (d, stroke = gold, w = 2, fill = 'none') =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const box = (x, y, w, h, r = 8, fill = ink, stroke = gold) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
const label = (x, y, str, size = 34, fill = ivory) =>
  `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="Georgia,serif" font-size="${size}" fill="${fill}">${str}</text>`;
const star = (x, y, size = 1, c = gold) =>
  pos(x, y, path('M0 -12Q1 -2 9 0Q1 1 0 12Q-1 1-9 0Q-1-2 0-12Z', 'none', 0, c), 0, size);
const control = (id, name, body, drag = false) =>
  `<g data-id="${id}" role="button" aria-label="${name}" tabindex="0" class="${drag ? 'drag' : ''}">${body}</g>`;
const defs = `<defs>
<radialGradient id="shade"><stop stop-color="#220a00" stop-opacity=".87"/><stop offset=".55" stop-color="#391902" stop-opacity=".47"/><stop offset="1" stop-color="#351100" stop-opacity="0"/></radialGradient>
<radialGradient id="glass"><stop stop-color="#775433"/><stop offset="1" stop-color="#422312"/></radialGradient>
<linearGradient id="leather" x2="0" y2="1"><stop stop-color="#8e4226"/><stop offset="1" stop-color="#542414"/></linearGradient>
<radialGradient id="light"><stop stop-color="#ffc352" stop-opacity=".7"/><stop offset="1" stop-color="#ffb64f" stop-opacity="0"/></radialGradient>
<clipPath id="upper"><rect x="-70" y="-80" width="140" height="80.4"/></clipPath>
<clipPath id="lower"><rect x="-70" y="0" width="140" height="80"/></clipPath>
<clipPath id="left"><rect x="-65" y="-60" width="65.4" height="120"/></clipPath>
<clipPath id="right"><rect y="-60" width="65" height="120"/></clipPath>
</defs>`;
const shapes = {
  A: 'M-16 21L0 -21L16 21M-10 6H10',
  B: 'M-13 21V-21H0C18 -21 18 -2 1 -2H-13M0 -2C21 -2 20 21 0 21H-13',
  C: 'M14 -14C5 -27 -16 -22 -16 0S6 27 14 14',
  D: 'M-14 -21V21H-5C23 21 23 -21 -5 -21Z',
  E: 'M14 -21H-13V21H14M-13 -2H8',
  F: 'M14 -21H-13V21M-13 -2H9',
  G: 'M14 -13C6 -28 -16 -22 -16 0S6 25 14 16V3H3',
  H: 'M-13 -21V21M13 -21V21M-13 -3H13',
  I: 'M-12 -21H12M0 -21V21M-12 21H12',
  M: 'M-16 21V-21L0 4L16 -21V21',
  N: 'M-14 21V-21L14 21V-21',
  O: 'M0 -21C-22 -21 -22 21 0 21C22 21 22 -21 0 -21Z',
  X: 'M-15 -21L15 21M15 -21L-15 21',
};

// Atlas coordinates and horizontal centre of each wool patch, in source pixels.
// A clipped viewport avoids separate downloads and keeps the soft fringe intact.
const birds = [
  [632, 15, 600, 586, 968, 581], // scarf
  [622, 601, 621, 641, 894, 1200], // feather
  [36, 610, 580, 631, 344, 1197], // glasses
  [29, 0, 586, 600, 363, 585], // post cap
];
function puppet(id, height) {
  const [x, y, w, h, c, bottom] = birds[id];
  const scale = height / (bottom - y);
  return `<svg x="${(x - c) * scale}" y="${-height}" width="${w * scale}" height="${h * scale}" viewBox="${x} ${y} ${w} ${h}" overflow="hidden" pointer-events="none"><image width="1254" height="1254" href="assets/birds.webp"/></svg>`;
}
const shadow = (size = 1) =>
  pos(
    0,
    0,
    '<ellipse rx="118" ry="16" fill="url(#shade)"/><ellipse rx="82" ry="8" fill="url(#shade)"/>',
    0,
    size,
  );
function stitches(ch, side, y) {
  const d = shapes[ch];
  return pos(
    0,
    y,
    `<g clip-path="url(#${side})">
  <path d="${d}" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="#371609" stroke-width="9" opacity=".56" transform="translate(0 2)"/>
  ${path(d, '#e0ac6e', 7.3)}${path(d, '#ffe1a7', 5.3)}
  <path d="${d}" fill="none" stroke="#fff1c6" stroke-width="4.7" stroke-dasharray="1 3" stroke-linecap="round"/>
 </g>`,
    0,
    0.86,
  );
}
const STEP = 48;
function owlScene(a, code, compact) {
  // On narrow screens each unpaired owl has its own perch. When they meet,
  // return them to the same spacing used by the split letter strokes.
  const foot = (i) =>
    !compact
      ? 232 + STEP * i
      : a.some((x, j) => j !== i && x === a[i])
        ? 316 + STEP * i
        : [231, 254, 511, 510][i];
  const order = [3, 2, 1, 0];
  const sizes = [227, 249, 244, 267];
  const bodies = order
    .map((i) =>
      control(
        i,
        ['围巾', '羽毛', '眼镜', '邮差帽'][i] + '夜鸟，左右键移动，轻点对齐',
        pos(
          a[i],
          foot(i),
          shadow() +
            '<g class="owl-pose" style="--i:' +
            i +
            '">' +
            puppet(i, sizes[i]) +
            '</g>' +
            box(-88, -sizes[i] + 30, 176, sizes[i] - 26, 55, 'transparent', 'none'),
        ),
        true,
      ),
    )
    .join('');
  // Draw thread above the felt layers. Both halves still move with their own bird.
  const thread = order
    .map((i) => {
      const lower = i ? stitches(code[i - 1], 'lower', -31 - STEP) : '';
      const upper = i < 3 ? stitches(code[i], 'upper', -31) : '';
      return `<g id="thread${i}" pointer-events="none">${pos(a[i], foot(i), lower + upper)}</g>`;
    })
    .join('');
  return bodies + thread;
}
const owls = {
  title: '夜鸟归巢',
  code: 'ONE',
  keys: 'ADEHILNOR',
  meaning: '一封信',
  phrase: 'one letter',
  sender: '夜鸟邮差',
  story:
    '夜鸟邮差在灯塔下捡到一封信。信封上没有地址，信里只有一行歪歪扭扭的字。\n“雾太大了，谁来接我们？”',
  aside: '在灯塔附近捡到的。纸上还有盐粒呢。',
  instruction: '轻点或拖动夜鸟，让它们排成一列',
  hints: [
    '它们站得有前有后，却可以排在同一条竖线上。',
    '让四只夜鸟彼此重叠。靠近时会自动吸附，也可以逐只轻点。',
    '从上往下看接缝处的笔画。最上面是一圈闭合的毛线。',
  ],
  init: (compact) => (compact ? [367, 590, 620, 340] : [367, 811, 591, 165]),
  draw(a, compact) {
    return owlScene(a, this.code, compact);
  },
  tap(a, i) {
    a[i] = 480;
  },
  move(a, i, x, compact) {
    const edge = compact ? 330 : 137;
    a[i] = Math.max(edge, Math.min(960 - edge, x));
  },
  snap(a, i) {
    const near = a.filter((_, j) => j !== i).sort((x, y) => Math.abs(x - a[i]) - Math.abs(y - a[i]))[0];
    if (Math.abs(a[i] - near) < 47) a[i] = near;
    else if (Math.abs(a[i] - 480) < 28) a[i] = 480;
  },
};
// The nested viewports share the two texture atlases. Keep hit areas independent of the artwork.
const woolSheets = { toys: 'assets/toys.webp', mats: 'assets/mats.webp' };
const toyRects = [
  [103, 0, 230, 427],
  [506, 0, 233, 427],
  [832, 13, 408, 392],
  [7, 429, 416, 394],
  [424, 429, 404, 394],
  [831, 429, 417, 394],
  [24, 830, 373, 407],
  [403, 843, 431, 394],
  [836, 831, 405, 411],
];
const matRects = [
  [31, 0, 590, 575],
  [625, 5, 587, 567],
  [0, 576, 1254, 330],
  [0, 907, 1254, 340],
];
function textileDefs(scene) {
  return (
    '<defs>' +
    Object.entries(woolSheets)
      .filter(([id]) => scene.includes('href="#' + id + '"'))
      .map(([id, url]) => `<image id="${id}" width="1254" height="1254" href="${url}"/>`)
      .join('') +
    '</defs>'
  );
}
function weave(id, rect, x, y, w, h) {
  return `<svg x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" viewBox="${rect.join(' ')}" preserveAspectRatio="none" overflow="hidden" pointer-events="none"><use href="#${id}"/></svg>`;
}
function toy(i, x, y, size) {
  const rect = toyRects[i],
    s = size / Math.max(rect[2], rect[3]);
  return weave('toys', rect, x, y, rect[2] * s, rect[3] * s);
}
const mat = (i, x, y, w, h) => weave('mats', matRects[i], x, y, w, h);
const patchLetter = (x, y, ch, w) => toy(8, x, y, w) + label(x, y, ch, w * 0.52, ivory);
const thread = (d, c, w) =>
  path(d, c, w) + path(d, ivory, w * 0.36).replace('<path', '<path stroke-dasharray="1 5"');

// Independently switched lanterns. A matched lamp never disturbs its neighbours.
const lanternPattern = [1, 0, 1, 0, 1];
const lamps = {
  title: '星月航灯',
  code: 'RED',
  keys: 'ADEGILORT',
  meaning: '一抹红',
  phrase: 'a flash of red',
  sender: '松鼠灯匠',
  story: '三盏星灯同时亮了。最后一盏灯下，芦苇丛里闪过一抹红。\n“等等，那不是火！”',
  aside: '点一下开灯，再点一下关灯。月亮喜欢睡在黑暗里。',
  instruction: '轻点灯笼，让星灯亮、月灯暗',
  pending: '点亮星灯，熄灭月灯',
  prompt(a) {
    return this.solved(a) ? '从左到右读出三个字母' : this.instruction;
  },
  hints: [
    '每盏灯的上方都缝着一颗星或一弯月。',
    '点一下灯笼就能改变它的明暗，其他灯不会变。',
    '重置后，点左边三盏灯各一次。按从左到右的顺序读字母。',
  ],
  init: () => [0, 1, 0, 0, 1],
  solved: (a) => a.every((v, i) => v === lanternPattern[i]),
  tap(a, i) {
    a[i] ^= 1;
  },
  draw(a) {
    const rope = 'M25 24 Q480 108 935 24';
    return (
      path(rope, '#653419', 12) +
      thread(rope, '#efbc71', 7) +
      each(5, (i) => {
        const x = 106 + 187 * i,
          y = 52 - 10 * (i - 2) ** 2 + 15,
          on = a[i],
          sun = lanternPattern[i];
        const lantern = toy(on, 0, 172, 254);
        const badge = toy(sun ? 2 : 6, 0, 0, 101);
        const glow = on ? disc(0, 182, 144, 'url(#light)') : '';
        return pos(
          x,
          y,
          path('M0 0V87', ink, 8) +
            thread('M0 0V87', gold, 5) +
            glow +
            '<g class="pendant">' +
            lantern +
            badge +
            '</g>' +
            control(
              i,
              (sun ? '星灯' : '月灯') + (i + 1) + (on ? '，亮' : '，暗'),
              box(-86, -46, 172, 353, 20, 'transparent', 'none'),
            ) +
            (!this.hideCode && on && sun ? patchLetter(0, 417 - y, this.code[i / 2], 100) : ''),
        );
      })
    );
  },
};

const pawTrail = [
  [115, 270],
  [161, 302],
  [207, 323],
  [266, 332],
  [322, 302],
  [342, 250],
  [358, 194],
  [390, 148],
  [444, 118],
  [502, 110],
  [563, 118],
  [624, 133],
  [682, 152],
  [734, 184],
  [776, 229],
  [758, 277],
  [708, 311],
  [649, 329],
  [586, 339],
  [526, 345],
  [471, 370],
];
const clues = [3, 12, 19];
const foxPrint =
  disc(0, 5, 8, '#7b2d18') + each(4, (j) => disc((j - 1.5) * 7, [-3, -9, -9, -3][j], 3.4, '#7b2d18'));
function track(points, type) {
  return points
    .map(([x, y], i) => {
      const [nx, ny] = points[i + 1] || [x - 35, y + 18];
      const n = type === 0 ? clues.indexOf(i) : -1;
      if (n >= 0) return disc(x, y, 36, '#5e2c19', '#ffe6a3', 4) + label(x, y, trail.code[n], 48);
      const mark =
        type === 0
          ? foxPrint
          : type === 1
            ? path('M0 12V-11M-10 -5L0 3L10 -5', '#556653', 4)
            : path('M-6 -8Q-13 0 -5 9M6 -8Q13 0 5 9', '#465566', 6);
      return pos(
        x,
        y + (i % 2 ? 5 : -5),
        mark,
        90 + (Math.atan2(ny - y, nx - x) * 180) / Math.PI,
        1.24,
      );
    })
    .join('');
}
function explore(a, x, y) {
  a.x = Math.min(837, Math.max(119, x));
  a.y = Math.min(383, Math.max(101, y));
  clues.forEach((k, j) => {
    const [u, v] = pawTrail[k];
    if (Math.hypot(a.x - u, a.y - v) <= 97) a.found |= 1 << j;
  });
}
const trail = {
  title: '雾中足迹',
  code: 'FOX',
  keys: 'ACFILORTX',
  meaning: '一只红狐狸',
  phrase: 'a red fox',
  sender: '红狐狸',
  story: '雾散开，岸边露出一只红狐狸。它低头嗅了嗅信封。\n“我见过这种小脚印。快，去礁石后面看看！”',
  aside: '四个小趾头，一块软肉垫。别跟着水鸟跑啦。',
  instruction: '点星星或拖动放大镜，找到三枚印章',
  pending: '用镜片找到三枚爪印章',
  prompt(a) {
    return this.solved(a) ? '雾散了，读出下方三枚印章' : this.instruction;
  },
  hints: [
    '从左边红围巾出发。雾里发光的星星在帮你指路。',
    '可以拖动或轻点雾面。印章一旦进入镜片中心，就会印在地图上，顺序也会记下来。',
    '先沿爪印到左下，再往右上走，最后沿右岸折回下方中央。按底部印章的顺序读字母。',
  ],
  init: () => ({ x: 126, y: 245, found: 0 }),
  solved: (a) => a.found === 7,
  explore,
  tap(a) {
    explore(a, a.x + 44 > 837 ? 119 : a.x + 44, a.y);
  },
  draw(a) {
    const bird = range(14).map((i) => [135 + 49 * i, 128 + i * 18 + 34 * Math.sin(i * 0.65)]);

    const seam = 'M83 53 H874 Q908 53 908 85 V397Q908 430 874 430H83Q51 430 51 397V85Q51 53 83 53Z';
    const ripples = each(14, (j) =>
      pos(
        95 + ((j * 131) % 720),
        90 + ((j * 83) % 310),
        path('M0 0q11 -9 22 0t22 0t22 0', '#70908c', 3),
      ),
    );
    return (
      `<defs>
 <clipPath id="lens"><circle id="aperture" cx="${a.x}" cy="${a.y}" r="113"/></clipPath>
 <linearGradient id="mist" x2=".3" y2="1"><stop stop-color="#537477"/><stop offset="1" stop-color="#213e48"/></linearGradient>
 <radialGradient id="paper"><stop stop-color="#fff1bc"/><stop offset="1" stop-color="#e5b77a"/></radialGradient>
 </defs>` +
      mat(2, 480, 240, 927, 438) +
      ripples +
      clues
        .map((k, j) => {
          const [x, y] = pawTrail[k];
          return (a.found >> j) & 1
            ? patchLetter(x, y, this.code[j], 75)
            : pos(
                x,
                y,
                '<g class="glimmer">' + disc(0, 0, 80, 'url(#light)') + toy(2, 0, 0, 61) + '</g>',
              );
        })
        .join('') +
      `<g id="charted" ${this.solved(a) ? '' : 'clip-path="url(#lens)"'}>` +
      path(seam, gold, 4, 'url(#paper)') +
      track(bird, 1) +
      track(pawTrail, 0) +
      '</g>' +
      pos(
        80,
        257,
        path('M-14 -29Q19 -24 35 -11L25 7L5 1L0 33L-23 23L-12 0Z', '#632712', 3, '#cf492d') +
          path('M-19 16L0 22M23 -13L15 2', '#ffcc79', 5),
      ) +
      each(3, (j) =>
        pos(
          375 + 105 * j,
          425,
          disc(0, 0, 44, ink, gold, 4) +
            `<g id="stamp${j}">${(a.found >> j) & 1 ? label(0, 0, this.code[j], 52) : star(0, 0, 1.4, brass)}</g>`,
        ),
      ) +
      control(
        0,
        '追踪爪印，可用方向键移动镜片',
        box(43, 42, 875, 399, 32, 'transparent', 'none') +
          `<g id="scope" transform="translate(${a.x} ${a.y})" ${this.solved(a) ? 'visibility="hidden"' : ''}>` +
          path('M78 -78L136 -136', ink, 35) +
          path('M78 -78L136 -136', brass, 23) +
          path('M93 -98L126 -131', '#723318', 16) +
          disc(0, 0, 114, 'none', ink, 18) +
          disc(0, 0, 114, 'none', gold, 10) +
          disc(0, 0, 105, 'none', brass, 3) +
          path('M-87 -33Q-73 -78 -21 -92', '#fff6da', 8) +
          '</g>',
        true,
      )
    );
  },
};

const orbit = {
  title: '星轨',
  code: 'LED',
  keys: 'ADEGILORT',
  meaning: '带路',
  phrase: 'led the way',
  sender: '刺猬观星员',
  story:
    '刺猬把一颗星星缝在狐狸的围巾上。狐狸在前面带路，礁石后的小家伙们跟着星光走向码头。每走十步，狐狸就回头数一数。',
  aside: '这颗星，缝在围巾哪一头好呢？',
  instruction: '轻点三圈毛线，接通星星到月亮的路',
  hints: [
    '从最上方的星星开始，先点外圈。',
    '金线一接上，就会留在原位。接好外圈再点中圈和内圈。',
    '从初始位置点外圈一次、中圈两次、内圈一次。从外往里读字。',
  ],
  init: () => [7, 0, 3],
  prompt(a) {
    const next = a.findIndex((n, j) => n !== j * 2);
    return next < 0
      ? '从外往里读出三个字母'
      : next === 0
        ? this.instruction
        : next === 1
          ? '外圈接好了，试试中间那圈'
          : '只差最后一段，点最里面的圈';
  },
  draw(a) {
    return pos(
      480,
      250,
      mat(0, 0, 0, 468, 465) +
        each(3, (i) => {
          const r = 199 - i * 56,
            angle = a[i] * 45,
            fixed = a[i] === i * 2;
          const arc = each(33, (k) => {
            const t = (k * Math.PI) / 64,
              b = r - (k * 56) / 32;
            return (k ? 'L' : 'M') + b * Math.sin(t) + ' ' + -b * Math.cos(t);
          });
          const guide = pos(
            0,
            0,
            path(arc, '#fff4d898', 5).replace('<path', '<path stroke-dasharray="4 9"'),
            i * 90,
          );
          const line = pos(
            0,
            0,
            path(arc, '#4c2617', 15) +
              thread(arc, fixed ? '#ffe596' : '#ff9852', 11) +
              disc(0, -r, 8, ivory) +
              disc(r - 56, 0, 8, ivory),
            angle,
          );
          const bead = pos(
            0,
            0,
            pos(0, 28 - r, fixed ? patchLetter(0, 0, this.code[i], 62) : toy(2, 0, 0, 50), -angle - 45),
            angle + 45,
          );
          const rim = disc(0, 0, r, 'none', '#ffefae76', 2).replace(
            '<circle',
            '<circle stroke-dasharray="4 6"',
          );
          return (
            rim +
            (fixed ? '' : guide) +
            line +
            bead +
            control(
              i,
              '转动第' + (i + 1) + '圈' + (fixed ? '，已接好' : ''),
              disc(0, 0, r + 5, 'transparent'),
            )
          );
        }) +
        toy(6, 0, 0, 64) +
        toy(2, 0, -219, 60),
    );
  },
  tap(a, i) {
    if (a[i] !== i * 2) a[i] = mod(a[i] + 1, 8);
  },
};

// The melody is always visible. Listening is optional and never resets a note.
const melody = [0, 2, 1, 0];
const pitches = [0, 5, 9];
const shellNames = ['粉色', '蓝色', '金色'];
const whale = {
  title: '鲸歌回声',
  code: 'FOUR',
  keys: 'ABEFORSTU',
  meaning: '四双耳朵',
  phrase: 'four pairs of ears',
  sender: '小蓝鲸',
  story:
    '蓝鲸驮着大家渡海。狐狸数了三遍。明明有四双耳朵，怎么只剩三双了？\n“还有我！”围巾里钻出第四双。',
  aside: '跟着上面的小贝壳，从左往右慢慢敲就好。',
  instruction: '看上面的小贝壳，按顺序敲大贝壳',
  pending: '跟着小贝壳敲完四个音',
  hints: [
    '小贝壳是鲸鱼的乐谱，从左往右看。想听旋律可以点播放。',
    '敲下面相同颜色的大贝壳。圆点数也一样，按错了可以接着敲。',
    '依次敲左边、右边、中间、左边。每敲对一次就能收下一个字母。',
  ],
  init: () => ({ played: 0, mode: 'idle' }),
  solved: (a) => a.played === melody.length,
  tap(a, i) {
    if (this.solved(a)) return;
    if (i === 5) {
      a.mode = 'calling';
      return;
    }
    if (i !== melody[a.played]) {
      a.mode = 'miss';
      return;
    }
    a.played++;
    a.mode = this.solved(a) ? 'done' : 'reply';
  },
  prompt(a) {
    if (this.solved(a)) return '按顺序读出四个字母';
    if (a.mode === 'calling') return '听听鲸歌，跟着敲也可以';
    if (a.mode === 'idle' && !a.played) return this.instruction;
    return (
      (a.mode === 'miss' ? '没关系，试试' : '接着敲') +
      ['左边的粉色', '中间的蓝色', '右边的金色'][melody[a.played]] +
      '贝壳'
    );
  },
  draw(a) {
    const done = this.solved(a);
    const shell = (n, size) =>
      toy(3 + n, 0, 0, size) +
      each(n + 1, (k) =>
        disc((k - n / 2) * size * 0.14, size * 0.47, Math.max(5.4, size * 0.039), ivory, ink, 1.5),
      );
    const song = each(4, (j) =>
      pos(
        369 + 133 * j,
        88,
        j < a.played
          ? patchLetter(0, 0, this.code[j], 110)
          : (j === a.played ? disc(0, 0, 64, 'url(#light)') + disc(0, 0, 58, 'none', ivory, 4) : '') +
              shell(melody[j], 91),
      ),
    );
    const play = pos(
      215,
      88,
      toy(8, 0, 0, 127) +
        (done ? toy(7, 0, 0, 68) : path('M-12 -21L22 0L-12 21Z', ivory, 4, ivory)) +
        control(5, done ? '已完成' : '播放鲸歌', disc(0, 0, 68, 'transparent')),
    );
    return (
      mat(2, 480, 88, 728, 187) +
      song +
      play +
      each(3, (i) =>
        pos(
          238 + 242 * i,
          326,
          pos(0, 81, shadow(1.03)) +
            '<g class="shell" pointer-events="none">' +
            disc(0, 0, 130, 'url(#light)').replace('<circle', '<circle class="halo"') +
            shell(i, 202) +
            '</g>' +
            control(
              i,
              shellNames[i] + '大贝壳，' + (i + 1) + '个圆点',
              box(-114, -113, 228, 226, 30, 'transparent', 'none'),
            ),
        ),
      )
    );
  },
};

const reflectors = [
  [3, 2],
  [3, 0],
  [1, 0],
  [1, 3],
  [4, 3],
  [4, 1],
];
const beacons = [
  [2, 2, 'C'],
  [3, 1, 'U'],
  [2, 0, 'B'],
  [1, 1, 'S'],
  [0, 1, 'A'],
  [0, 3, 'I'],
  [2, 1, 'E'],
  [4, 0, 'L'],
  [0, 0, 'R'],
];
function trace(a) {
  let x = -1,
    y = 2,
    dx = 1,
    dy = 0,
    d = 'M-88 184',
    read = '',
    turns = 0;
  for (let n = 0; n < 60; n++) {
    x += dx;
    y += dy;
    d += 'L' + x * 92 + ' ' + y * 92;
    if (x < 0 || x > 4 || y < 0 || y > 3) break;
    const mirror = reflectors.findIndex(([u, v]) => u === x && v === y);
    if (mirror !== -1) {
      turns++;
      const sign = a[mirror] ? 1 : -1;
      [dx, dy] = [sign * dy, sign * dx];
    }
    const buoy = beacons.find(([u, v]) => u === x && v === y);
    if (buoy) read += buoy[2];
  }
  return { d, read, lit: x === 5 && y === 1 && turns === 6 };
}
const beam = {
  title: '灯塔来信',
  code: 'CUBS',
  keys: 'ABCEILRSU',
  meaning: '小熊们',
  phrase: 'bear cubs',
  sender: '海獭守灯人',
  story: '海獭把灯光转向岸边。小熊们一齐跳起来。\n“看！妈妈在门口，围裙都没来得及摘！”',
  aside: '这封信上有四枚小小的爪印。',

  instruction: '轻点两面金边镜子，让光照到灯塔',
  hints: [
    '有四面镜子已经摆好，只有两面金边镜子需要你帮忙。',
    '光要从中间折向上方，绕过左边，再从右下角转上来。',
    '点一下中间偏右的金边镜子，再点右下角那面。照亮灯塔后，读下方的字母。',
  ],
  init: () => [1, 1, 0, 1, 1, 0],
  prompt(a) {
    return trace(a).lit
      ? '灯塔亮了！读下方四个字母'
      : a[0] === 0 || a[4] === 0
        ? '再点一面金边镜子就好啦'
        : this.instruction;
  },

  draw(a) {
    const { d, read, lit } = trace(a);
    return pos(
      296,
      99,
      mat(1, 184, 138, 548, 441) +
        each(20, (j) => disc((j % 5) * 92, Math.floor(j / 5) * 92, 4, brass)) +
        path(d, '#fbb75350', 17) +
        path(d, ivory, 4).replace('<path', '<path class="ray" pathLength="1"') +
        disc(-92, 184, 46, 'url(#light)') +
        toy(2, -100, 184, 74) +
        pos(
          460,
          92,
          (lit ? disc(0, 0, 74, 'url(#light)') : '') +
            path('M-24 64L-13 10V-10H13V10L24 64Z', gold, 2, ink) +
            box(-14, -11, 28, 24, 2, lit ? ivory : ink) +
            path('M-22 -11L0 -28L22 -11ZM-18 31L15 20M-21 52L18 40', gold, 4),
        ) +
        beacons
          .map(([u, v, ch]) =>
            pos(
              u * 92,
              v * 92,
              read.includes(ch)
                ? disc(0, 0, 28, gold, ivory, 3) + label(0, 1, ch, 32, ink)
                : patchLetter(0, 0, ch, 65),
            ),
          )
          .join('') +
        reflectors
          .map(([u, v], i) => {
            const canTurn = this.all || ((i === 0 || i === 4) && a[i] === 1);
            const mirror = pos(
              0,
              0,
              box(-35, -7, 70, 14, 6, '#96c9da', ivory) + path('M-27 -3H27', ivory, 3),
              a[i] ? 45 : -45,
            );
            return pos(
              u * 92,
              v * 92,
              (canTurn ? disc(0, 0, 56, 'url(#light)') + disc(0, 0, 40, '#673718', '#ffcf5f', 7) : '') +
                mirror +
                (this.all || i === 0 || i === 4
                  ? control(
                      i,
                      this.all
                        ? '转动镜子 ' + (i + 1)
                        : (canTurn ? '转动' : '已接好') + (i === 0 ? '中间' : '右下') + '的镜子',
                      disc(0, 0, 45, 'transparent'),
                    )
                  : ''),
            );
          })
          .join('') +
        (lit ? each(4, (i) => patchLetter(66 + i * 78, 349, read[i], 72)) : ''),
    );
  },
  tap(a, i) {
    if (i === 0 || i === 4) a[i] = 0;
  },
};
// The fox carries the lantern back. Each matching pair only travels once.
const badges = [2, 7, 2, 7];
const bank = (a, i) => (a.home >> i) & 1;
const finale = {
  title: '一盏灯过桥',
  code: 'HOME',
  keys: 'AEHIMNOPR',
  meaning: '回家',
  phrase: 'back home',
  sender: '小熊一家',
  story:
    '红狐狸送四只小熊回家。最小的那只又跑回来，往它爪心塞了一张纸条。\n“下次来吃蜂蜜蛋糕。这回我写了地址。”',
  aside: '狐狸会把灯带回来的，你来找出戴着相同胸针的小熊吧。',
  instruction: '点两只胸针相同的小熊，再点灯过桥',
  pending: '先把两对小熊都送到妈妈身边',
  hints: [
    '看看小熊胸前的星星和爱心。花样相同的两只一起过桥。',
    '先点两只戴星星的小熊，再点桥上的灯笼。狐狸会把灯送回来。',
    '从左数点第 1、3 只，再点灯笼。接着点第 2、4 只和灯笼。爱心那对也可以先走。',
  ],
  init: () => ({ home: 0, pick: 0, notice: '' }),
  solved: (a) => a.home === 15,
  tap(a, i) {
    a.notice = '';
    if (this.solved(a)) return;
    if (i === 4) {
      if (![5, 10].includes(a.pick)) {
        a.notice = '先找两只胸针相同的小熊';
        return;
      }
      a.home |= a.pick;
      a.pick = 0;
      return;
    }
    if (bank(a, i)) {
      a.notice = '这只已经到家啦，看看桥下方';
      return;
    }
    const bit = 1 << i;
    if (a.pick && !(a.pick & bit) && !(a.pick & (i % 2 ? 10 : 5))) {
      a.notice = '找另一只戴' + (a.pick & 5 ? '星星' : '爱心') + '的小熊';
      return;
    }
    a.pick ^= bit;
  },
  prompt(a) {
    if (this.solved(a)) return '到家啦！从左到右读四个字母';
    if (a.notice) return a.notice;
    if ([5, 10].includes(a.pick)) return '配对成功！点亮桥上的灯笼吧';
    if (a.pick) return '再点一只戴' + (a.pick & 5 ? '星星' : '爱心') + '的小熊';
    return a.home ? '再帮剩下的两只小熊过桥吧' : this.instruction;
  },
  draw(a, compact) {
    const done = this.solved(a),
      h = compact ? 365 : 305,
      size = compact ? 192 : 164;
    const river = mat(3, 0, 0, 946, 184);
    const ready = [5, 10].includes(a.pick);
    const lamp =
      (ready ? disc(0, 0, 122, 'url(#light)') : '') +
      '<g class="' +
      (ready ? 'glimmer' : '') +
      '">' +
      toy(ready || done ? 1 : 0, 0, 0, 163) +
      '</g>' +
      control(4, done ? '已到家' : '点灯过桥', box(-68, -85, 136, 170, 24, 'transparent', 'none'));
    const family = each(4, (i) => {
      const selected = (a.pick >> i) & 1,
        home = bank(a, i),
        x = (i - 1.5) * (compact ? 184 : 176) + 78,
        y = home ? -110 : h - 28;
      const bear = pos(
        0,
        selected ? -18 : 0,
        shadow(0.66) +
          '<g class="family" style="--i:' +
          i +
          '">' +
          felt(cubs, bearPatches[i], size) +
          '</g>' +
          (home ? patchLetter(0, -14, this.code[i], 86) : toy(badges[i], 0, -size * 0.32, 79)),
      );
      const name =
        (badges[i] === 2 ? '星星' : '爱心') +
        '小熊 ' +
        (i + 1) +
        (home ? '，已到家' : selected ? '，已选' : '');
      return pos(
        x,
        y,
        `<g class="traveller" id="bear${i}" style="--center:${-x}px" pointer-events="none">${(selected ? disc(0, -size / 2, 126, 'url(#light)') : '') + bear}</g>` +
          control(i, name, box(-85, -size - 20, 170, size + 46, 15, 'transparent', 'none')),
      );
    });
    const hosts =
      pos(
        -362,
        -104,
        shadow(0.78) + felt(coast, poses[6][done ? 3 : a.home ? 2 : 1], compact ? 210 : 184),
      ) + pos(-362, h - 26, shadow(0.78) + felt(forest, poses[2][done ? 3 : 2], compact ? 210 : 184));
    return pos(480, h, river + hosts + lamp + family);
  },
};

// Each row contains a resting pose, a curious pose and a celebration.
const forest = 'assets/forest.webp',
  coast = 'assets/coast.webp',
  cubs = 'assets/cubs.webp';
const poses = [
  null,
  [forest, [24, 6, 342, 397], [423, 8, 397, 390], [841, 14, 386, 388]],
  [forest, [31, 413, 334, 415], [439, 411, 349, 416], [854, 414, 362, 414]],
  [forest, [31, 850, 352, 388], [435, 851, 358, 387], [843, 855, 376, 384]],
  [coast, [19, 98, 383, 273], [427, 78, 392, 295], [847, 20, 387, 352]],
  [coast, [44, 421, 327, 379], [465, 420, 317, 380], [873, 420, 362, 379]],
  [coast, [44, 815, 345, 426], [451, 828, 341, 413], [867, 814, 373, 430]],
];
const bearPatches = [
  [78, 4, 485, 581],
  [696, 3, 442, 583],
  [120, 616, 465, 599],
  [691, 591, 431, 626],
];
function felt(sheet, [x, y, w, h], size) {
  const s = size / Math.max(w, h);
  return `<svg x="${(-w * s) / 2}" y="${-h * s}" width="${w * s}" height="${h * s}" viewBox="${x} ${y} ${w} ${h}" overflow="hidden" pointer-events="none"><image href="${sheet}" width="1254" height="1254"/></svg>`;
}

function portrait(i) {
  const actor = i ? felt(poses[i][0], poses[i][3], 100) : puppet(3, 99);
  return '<svg class="portrait" aria-hidden="true" viewBox="-60 -108 120 116">' + actor + '</svg>';
}
// Stage viewBox followed by position of the visitor's feet and maximum dimension.
const wideScenes = [
  ['0 0 960 388'],
  ['-315 -12 1280 500', -147, 424, 340],
  ['-311 0 1270 480', -137, 409, 345],
  ['-110 0 845 480', 70, 424, 310],
  ['-252 -13 1145 490', -74, 410, 347],
  ['-185 0 1050 480', -7, 417, 300],
  ['-4 -30 968 668'],
];
const tallScenes = [
  ['180 0 600 530'],
  ['0 -315 960 810', 480, -15, 296],
  ['0 -265 960 800', 480, 23, 288],
  ['210 -205 540 685', 480, -5, 191],
  ['95 -218 770 685', 480, -5, 250],
  ['140 -223 680 724', 480, 12, 230],
  ['0 0 960 720'],
];
function sceneLayout(i, compact) {
  const [bounds, x, y, size] = (compact ? tallScenes : wideScenes)[i];
  return { bounds, x, y, size };
}
function helperScene(
  i,
  compact,
  actor = i,
  sender = levels[i]?.sender,
  layout = sceneLayout(i, compact),
) {
  const { x, y, size } = layout;
  if (!size) return '';
  const [sheet, ...frames] = poses[actor];
  const art = frames.map((f, n) => `<g class="frame f${n}">${felt(sheet, f, size)}</g>`).join('');
  const spark = each(
    3,
    (j) =>
      `<g class="spark s${j}">${star(size * [-0.48, 0.48, -0.26][j], -size * [0.66, 0.88, 1][j], size / 164, '#fff2ac')}</g>`,
  );
  return pos(
    x,
    y,
    `<g class="helper">${shadow(size / 190)}<g class="turn">${art}</g>${spark}<rect class="listen" x="${-size / 2}" y="${-size}" width="${size}" height="${size}" rx="24" fill="transparent" role="button" tabindex="0" aria-label="听${sender}说话"/></g>`,
  );
}

const levels = [owls, lamps, trail, orbit, whale, beam, finale];
const assembled = [
  (a) => new Set(a).size === 1,
  lamps.solved,
  trail.solved,
  (a) => a.every((n, i) => n === 2 * i),
  whale.solved,
  (a) => trace(a).lit,
  finale.solved,
];
const sentence = levels.map((l) => l.code).join(' ') + '.';
if (typeof module !== 'undefined')
  module.exports = {
    levels,
    melody,
    textileDefs,
    explore,
    pawTrail,
    clues,
    trace,
    assembled,
    sentence,
    beacons,
    shapes,
    helperScene,
    portrait,
    sceneLayout,
  };
