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
  instruction: '左右拖动夜鸟，找出三个字母',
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
// A pull changes the lantern itself and its immediate neighbours.
const lanternPattern = [1, 0, 1, 0, 1];
const lamps = {
  title: '星月航灯',
  code: 'RED',
  keys: 'ADEGILORT',
  meaning: '一抹红',
  phrase: 'a flash of red',
  sender: '松鼠灯匠',
  story: '三盏星灯同时亮了。最后一盏灯下，芦苇丛里闪过一抹红。\n“等等，那不是火！”',
  aside: '月亮喜欢睡在黑暗里。灯绳还偷偷打了结！',
  instruction: '拉灯绳，让星灯亮、月灯暗',
  pending: '先让星灯全亮，月灯全暗',
  prompt(a) {
    return this.solved(a) ? '从左到右读三盏星灯投下的字' : this.instruction;
  },
  hints: [
    '灯帽上有星星或月牙。拉一根绳，留意左右两边。',
    '每次都会改变这盏灯和相邻的灯。边上的灯只有一个邻居。',
    '重置后，从左数依次拉第 1、3、4 根绳。读出三盏星灯投下的字。',
  ],
  init: () => [0, 0, 1, 0, 0],
  solved: (a) => a.every((v, i) => v === lanternPattern[i]),
  tap(a, i) {
    for (let j = 0; j < 5; j++) if (Math.abs(i - j) <= 1) a[j] ^= 1;
  },
  draw(a) {
    const ready = this.solved(a);
    const rope = 'M34 22 Q480 95 926 22';
    return (
      `<defs>
 <linearGradient id="lantern" x2="0" y2="1"><stop stop-color="#ffe39a"/><stop offset=".49" stop-color="#fff9cc"/><stop offset="1" stop-color="#ef872f"/></linearGradient>
 <linearGradient id="pool" x2="0" y2="1"><stop stop-color="#ffd977" stop-opacity=".68"/><stop offset="1" stop-color="#ffef95" stop-opacity=".08"/></linearGradient>
 </defs>` +
      path(rope, ink, 11) +
      path(rope, brass, 3) +
      each(5, (i) => {
        const x = 106 + 187 * i,
          y = 168 - 8 * (i - 2) ** 2,
          on = a[i],
          sun = lanternPattern[i];
        const symbol = sun
          ? star(0, 0, 1.95, ivory)
          : disc(0, 0, 17, ivory) + disc(8, -6, 15, '#413226');
        const glass = path(
          'M-44 -30Q-70 20 -43 72H43Q70 20 44 -30Z',
          '#803610',
          5,
          on ? 'url(#lantern)' : '#363b42',
        );
        const flame = on
          ? path('M-2 -11C-3 2 -34 31 -8 45Q17 54 18 27Q16 15 -2 -11Z', '#faa23f', 3, '#fffce7')
          : path('M-26 48Q0 28 26 48M0 38V23', brass, 5);
        const cap =
          path('M-70 -31L-43 -56H43L70 -31Z', '#512510', 5, 'url(#leather)') +
          box(-72, -36, 144, 13, 5, '#b36c32', '#532b14') +
          box(-58, 69, 116, 22, 9, 'url(#leather)', '#532b14');
        const cord =
          path('M0 91V141', ink, 7) +
          path('M0 91V141', gold, 3) +
          disc(0, 149, 15, '#9f4120', gold, 4) +
          path('M-7 164L-14 188H14L7 164Z', '#76321b', 3, '#d7622d');
        return pos(
          x,
          y,
          path('M0 -108V-55', ink, 7) +
            (on
              ? disc(0, 15, 128, 'url(#light)') +
                path('M-31 87L-81 ' + (427 - y) + 'H81L31 87Z', 'none', 0, 'url(#pool)')
              : '') +
            control(
              i,
              (sun ? '星灯' : '月灯') + (i + 1) + (on ? '，亮' : '，暗'),
              `<g class="pendant">${glass + flame + cap + disc(0, -68, 30, '#413226', gold, 4) + pos(0, -68, symbol) + cord}</g>` +
                box(-88, -92, 176, 298, 15, 'transparent', 'none'),
            ) +
            (on
              ? pos(
                  0,
                  420 - y,
                  disc(0, 0, 58, 'url(#light)') +
                    (ready
                      ? disc(0, 0, 41, ink, gold, 3) + label(0, 1, this.code[i / 2], 55)
                      : path('M-45 -6Q-25 -11 -8 -6T30 -6M-22 6H44', ivory, 4)),
                )
              : ''),
        );
      })
    );
  },
};

// A brass lens reveals one continuous trail among bird prints and hooves.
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
    if (Math.hypot(a.x - u, a.y - v) <= 62) a.found |= 1 << j;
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
  instruction: '拖动放大镜，沿小爪印找三枚印章',
  pending: '用镜片找到三枚爪印章',
  prompt(a) {
    return this.solved(a) ? '雾散了，读出下方三枚印章' : this.instruction;
  },
  hints: [
    '从左侧红围巾出发。找四个脚趾的爪印，鸟脚印和蹄印会带错路。',
    '可以拖动或轻点雾面。印章一旦进入镜片中心，就会印在地图上，顺序也会记下来。',
    '先沿爪印到左下，再往右上走，最后沿右岸折回下方中央。按底部印章的顺序读字母。',
  ],
  init: () => ({ x: 142, y: 280, found: 0 }),
  solved: (a) => a.found === 7,
  explore,
  tap(a) {
    explore(a, a.x + 44 > 837 ? 119 : a.x + 44, a.y);
  },
  draw(a) {
    const bird = range(14).map((i) => [135 + 49 * i, 128 + i * 18 + 34 * Math.sin(i * 0.65)]);
    const deer = range(13).map((i) => [160 + 51 * i, 370 - i * 22 + 17 * Math.cos(i * 0.7)]);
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
      path(seam, ink, 19, 'url(#mist)') +
      path(seam, gold, 4) +
      ripples +
      each(7, (j) => pos(137 + j * 110, 140 + ((j * 53) % 212), star(0, 0, 0.8, '#f4db98'))) +
      `<g id="charted" ${this.solved(a) ? '' : 'clip-path="url(#lens)"'}>` +
      path(seam, gold, 4, 'url(#paper)') +
      track(bird, 1) +
      track(deer, 2) +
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
          path('M78 78L128 128', ink, 35) +
          path('M78 78L136 136', brass, 23) +
          path('M93 98L126 131', '#723318', 16) +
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
  instruction: '轻点三圈星盘，接通从星星到月亮的路',
  hints: [
    '从十二点方向的金星出发，先转最外圈。',
    '金色线段的一端要碰到上一圈的终点，另一端通往内圈。',
    '沿连好的金线由外向内读字母。第一颗在右上方。',
  ],
  init: () => [5, 7, 2],
  draw(a) {
    return pos(
      480,
      249,
      disc(0, 0, 214, ink, gold, 3) +
        star(0, -232, 1.3) +
        path('M0 -222V-201', gold, 5) +
        each(3, (i) => {
          const r = 201 - 56 * i,
            angle = 45 * a[i],
            picked = 2 * i + 1;
          // A quarter-turn spiral stays inside its ring. Leave both junctions unobstructed.
          const arc = each(33, (k) => {
            const radius = r - (56 * k) / 32,
              theta = (k * Math.PI) / 64;
            return (k ? 'L' : 'M') + radius * Math.sin(theta) + ' ' + -radius * Math.cos(theta);
          });
          return control(
            i,
            '转动第' + (i + 1) + '圈',
            disc(0, 0, r, i % 2 ? '#724326' : '#4d2615', brass) +
              pos(0, 0, path(arc, gold, 5) + disc(0, -r, 5, ivory) + disc(r - 56, 0, 5, ivory), angle) +
              each(8, (j) =>
                [0, 2].includes(mod(j - a[i], 8))
                  ? ''
                  : pos(
                      0,
                      0,
                      pos(
                        0,
                        28 - r,
                        disc(
                          0,
                          0,
                          20,
                          mod(a[i] + 1, 8) === j ? gold : ink,
                          mod(a[i] + 1, 8) === j ? ivory : '#c58449',
                        ) +
                          label(
                            0,
                            1,
                            this.keys[mod(this.keys.indexOf(this.code[i]) + j - picked, 9)],
                            29,
                            mod(a[i] + 1, 8) === j ? ink : ivory,
                          ),
                        -45 * j,
                      ),
                      45 * j,
                    ),
              ),
          );
        }) +
        disc(0, 0, 29, ink) +
        disc(0, 0, 19, gold) +
        disc(7, -6, 16, ink),
    );
  },
  tap(a, i) {
    a[i] = mod(a[i] + 1, 8);
  },
};
// The whale calls, the shells answer in reverse. Timers only present the call.
const songs = [
  [1, 4, 2],
  [3, 0, 2, 4],
];
const pitches = [0, 3, 5, 7, 10];
const shellColors = ['#c4633c', '#447c7a', '#a4484d', '#53608b', '#99703d'];
function shell(i) {
  const outline =
    'M-14 46 Q-58 18 -62 -13 Q-65 -33 -47 -34 Q-42 -53 -23 -47 Q-5 -68 13 -51 Q33 -56 41 -37 Q64 -37 62 -14 Q62 10 14 46Z';
  const ribs = each(5, (j) =>
    path(
      'M' +
        (j - 2) * 4 +
        ' 37Q' +
        (j - 2) * 15 +
        ' 2 ' +
        (j - 2) * 23 +
        ' ' +
        (-43 + Math.abs(j - 2) * 7),
      '#ffe4a8',
      3.5,
    ),
  );
  return (
    disc(0, 0, 82, 'url(#light)').replace('<circle', '<circle class="halo"') +
    path(outline, ink, 10, shellColors[i]) +
    path(outline, ivory, 3) +
    ribs +
    box(-19, 38, 38, 11, 4, '#b27645', ivory) +
    each(i + 1, (j) => disc((j - i / 2) * 16, 76, 5.2, ivory))
  );
}
const whale = {
  title: '鲸歌回声',
  code: 'FOUR',
  keys: 'ABEFORSTU',
  meaning: '四双耳朵',
  phrase: 'four pairs of ears',
  sender: '小蓝鲸',
  story:
    '蓝鲸驮着大家渡海。狐狸数了三遍。明明有四双耳朵，怎么只剩三双了？\n“还有我！”围巾里钻出第四双。',
  aside: '我唱最后一个音，你就从那个音开始。',
  instruction: '点播放听鲸歌，倒着敲响贝壳',
  pending: '先完成两段回声',
  hints: [
    '点上方的播放键，记住贝壳亮起的顺序。关掉声音也能玩，圆点表示从左数第几枚。',
    '从最后亮的贝壳往前敲。第一段是三声，第二段是四声。点播放可以重听当前段。',
    '从左往右数，第一段依次敲 3、5、2，第二段敲 5、3、1、4。两段各送你两个字母。',
  ],
  init: () => ({ round: 0, played: 0, mode: 'idle' }),
  solved: (a) => a.round === songs.length,
  tap(a, i) {
    if (this.solved(a)) return;
    if (i === 5) {
      a.played = 0;
      a.mode = 'calling';
      return;
    }
    if (a.mode !== 'reply') return;
    const song = songs[a.round];
    if (i !== song[song.length - 1 - a.played]) {
      a.played = 0;
      a.mode = 'miss';
      return;
    }
    if (++a.played === song.length) {
      a.round++;
      a.played = 0;
      a.mode = this.solved(a) ? 'done' : 'next';
    }
  },
  prompt(a) {
    return {
      idle: this.instruction,
      calling: '记住亮起的贝壳，等鲸歌停下',
      reply: '从最后一枚开始，倒着敲回来',
      miss: '回声走丢了，点播放再听这一段',
      next: '第一段收到！点播放听第二段',
      done: '把四颗珍珠上的字母寄出去',
    }[a.mode];
  },
  draw(a) {
    const done = this.solved(a);
    const ferry = path(
      'M145 179 Q464 201 815 179 L816 337Q808 392 729 398H230Q156 391 144 340Z',
      ink,
      11,
      'url(#lagoon)',
    );
    const pearls = each(4, (j) =>
      pos(
        480 + (j - 1.5) * 106,
        419,
        disc(0, 0, 43, ink, brass, 5) +
          (j < a.round * 2
            ? disc(0, 0, 36, ivory) + label(0, 1, this.code[j], 49, ink)
            : star(0, 0, 1.5, brass)),
      ),
    );
    const play = control(
      5,
      done ? '鲸歌已完成' : '播放第' + Math.min(a.round + 1, 2) + '段鲸歌',
      disc(0, 0, 67, 'url(#leather)', ink, 8) +
        disc(0, 0, 59, 'none', gold, 3) +
        (done ? star(0, 0, 3) : path('M-14 -24L25 0L-14 24Z', ivory, 4, ivory)),
    );
    return (
      `<defs><linearGradient id="lagoon" x2="0" y2="1"><stop stop-color="#426c72"/><stop offset="1" stop-color="#142f39"/></linearGradient></defs>` +
      ferry +
      path('M145 179 Q464 201 815 179', gold, 4) +
      each(7, (j) => pos(149 + j * 94, 198, path('M0 0q23.5 17 47 0t47 0', '#8eb6ab', 3))) +
      pos(
        480,
        91,
        play +
          each(2, (k) =>
            pos(
              0,
              0,
              each(3, (j) =>
                path(
                  'M' +
                    (85 + j * 21) +
                    ' -' +
                    (17 + j * 7) +
                    ' q' +
                    (10 + 5 * j) +
                    ' ' +
                    (17 + j * 7) +
                    ' 0 ' +
                    (34 + j * 14),
                  ivory,
                  6,
                ),
              ),
              180 * k,
            ),
          ),
      ) +
      (!done
        ? each(songs[a.round].length, (j) =>
            disc(
              480 + (j - (songs[a.round].length - 1) / 2) * 37,
              171,
              10,
              j < a.played ? ivory : ink,
              gold,
              3,
            ),
          )
        : '') +
      each(5, (i) =>
        pos(
          200 + 140 * i,
          287,
          control(
            i,
            '第' + (i + 1) + '枚贝壳',
            `<g class="shell">${shell(i)}</g>` + box(-69, -76, 138, 166, 9, 'transparent', 'none'),
          ),
        ),
      ) +
      pearls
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
  instruction: '转动六面镜子，把光送到右边的灯塔',
  hints: [
    '从左侧的光源出发，轻点银色镜子改变光的方向。',
    '让光先向上，再往左折。六面镜子都要用到。',
    '灯塔亮起后，沿着光线经过的顺序，读出四枚金色浮标。',
  ],
  init: () => [1, 0, 0, 1, 1, 1],
  draw(a) {
    const { d, read, lit } = trace(a);
    return pos(
      296,
      99,
      box(-52, -52, 472, 380, 22, 'url(#glass)', gold) +
        each(20, (j) => disc((j % 5) * 92, Math.floor(j / 5) * 92, 4, brass)) +
        path(d, '#fbb75350', 17) +
        path(d, ivory, 4).replace('<path', '<path class="ray" pathLength="1"') +
        disc(-92, 184, 46, 'url(#light)') +
        disc(-92, 184, 30, ink, gold) +
        star(-92, 184, 1.8) +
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
              disc(0, 0, 28, read.includes(ch) ? gold : ink, brass) +
                label(0, 1, ch, 32, read.includes(ch) ? ink : ivory),
            ),
          )
          .join('') +
        reflectors
          .map(([u, v], i) =>
            control(
              i,
              '转动反光镜 ' + (i + 1),
              pos(
                u * 92,
                v * 92,
                disc(0, 0, 39, 'transparent') +
                  box(-36, -7, 72, 14, 6, '#aecfda', ivory) +
                  path('M-29 -3H29', ivory, 3),
                a[i] ? 45 : -45,
              ),
            ),
          )
          .join(''),
    );
  },
  tap(a, i) {
    a[i] = 1 - a[i];
  },
};
// The lantern must travel with the cubs. A pair walks at the slower cub's pace.
const steps = [1, 2, 5, 10],
  budget = 17;
const bitCount = (n) => n.toString(2).replaceAll('0', '').length;
const price = (group) => Math.max(0, ...steps.filter((_, i) => (group >> i) & 1));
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
  aside: '桥一次只能走一两只，得有人把灯送回来。',
  instruction: '选一两只熊，点灯过桥，共 17 步',
  pending: '先让四只小熊都过桥',
  hints: [
    '每只熊脚边写着过桥要走的步数。两只同行按较慢的算。灯在哪边，就只能从那边出发。',
    '让最慢的两只一起过桥，省下的步数就够送灯回来。先把最快的两只送过去，留一只在对岸。',
    '重置后按脚边的数字选。1 和 2 去，1 回，5 和 10 去，2 回，最后 1 和 2 去。每次都点灯。',
  ],
  init: () => ({ home: 0, side: 0, left: budget, pick: 0, history: [], notice: '' }),
  solved: (a) => a.home === 15,
  tap(a, i) {
    a.notice = '';
    if (i === 5) {
      if (a.history.length) Object.assign(a, a.history.pop());
      a.pick = 0;
      return;
    }
    if (this.solved(a)) return;
    if (i < 4) {
      if (bank(a, i) !== a.side) {
        a.notice = '从亮着灯的那一岸选小熊';
        return;
      }
      const next = a.pick ^ (1 << i);
      if (bitCount(next) > 2) {
        a.notice = '桥上最多站两只，轻点已选的小熊可取消';
        return;
      }
      a.pick = next;
      return;
    }
    if (!a.pick) {
      a.notice = '先在有灯的一岸选一两只小熊';
      return;
    }
    const cost = price(a.pick);
    if (cost > a.left) {
      a.notice = '灯油不够了，点右边的箭头撤回';
      return;
    }
    a.history.push({ home: a.home, side: a.side, left: a.left });
    a.left -= cost;
    a.side ^= 1;
    a.home ^= a.pick;
    a.pick = 0;
  },
  prompt(a) {
    if (a.notice) return a.notice;
    if (this.solved(a)) return '到家啦！从左到右读小熊的名牌';
    if (a.pick)
      return (
        (a.side ? '点灯送回' : '点灯过桥') +
        '，这次花 ' +
        price(a.pick) +
        ' 步' +
        (bitCount(a.pick) === 2 ? '，按慢的算' : '')
      );
    if (a.history.length && !steps.some((cost, i) => bank(a, i) === a.side && cost <= a.left))
      return '灯油不够了，点右边的箭头撤回';
    if (a.history.length) return a.side ? '选一两只熊把灯带回下岸' : '从下岸选一两只熊，点灯过桥';
    return this.instruction;
  },
  draw(a, compact) {
    const done = this.solved(a),
      h = compact ? 365 : 283,
      size = compact ? 184 : 149;
    const river =
      box(-432, -53, 864, 106, 48, 'url(#brook)', '#673117') +
      each(16, (j) =>
        pos(
          -384 + (j % 8) * 99,
          -28 + Math.floor(j / 8) * 51 + (j % 3) * 8,
          path('M-21 0q10 -8 21 0t21 0', '#8bb89f', 3),
        ),
      ) +
      each(2, (j) => path('M-416 ' + (j ? 54 : -54) + 'H416', '#e5af68', 5)) +
      each(7, (j) => box(-95, -70 + j * 20, 190, 19, 5, j % 2 ? '#c68748' : '#a26837', '#603010')) +
      each(4, (j) =>
        pos(
          j % 2 ? 99 : -99,
          j < 2 ? -61 : 61,
          disc(0, 0, 12, '#83502e', ink, 3) + disc(0, -3, 7, brass),
        ),
      );
    const fuel = pos(
      -282,
      0,
      box(-103, -43, 206, 86, 38, ink, gold) + label(0, 0, '余 ' + a.left + ' 步', 43),
    );
    const undo = pos(
      284,
      0,
      control(
        5,
        '撤回上一次过桥',
        disc(0, 0, 54, ink, brass, 4) +
          path(
            'M-21 -13H4C36 -13 33 24 7 24H-6M-6 -28L-24 -13L-6 2',
            a.history.length ? ivory : brass,
            8,
          ),
      ),
    );
    const lamp = pos(
      0,
      a.side ? -13 : 13,
      control(
        4,
        done ? '已到家' : a.side ? '提灯返回' : '提灯过桥',
        disc(0, 0, 69, 'url(#light)') +
          disc(0, 0, 54, 'url(#leather)', gold, 4) +
          box(-24, -24, 48, 48, 10, '#ffe896', '#653114') +
          path('M-31 -23H31M-30 24H30M-12 -26Q-12 -56 0 -47Q15 -50 12 -26', gold, 7) +
          (done
            ? star(0, 0, 1.6, '#8e360c')
            : pos(0, 0, path('M0 13V-12M-11 0L0 -12L11 0', '#8e360c', 7), a.side ? 180 : 0)),
      ),
    );
    const animalSide = compact ? -367 : -392;
    const family = each(4, (i) => {
      const selected = (a.pick >> i) & 1,
        home = bank(a, i);
      const y = home ? -116 : h - 44;
      const bear = pos(
        0,
        selected ? -15 : 0,
        shadow(0.66) + `<g class="family" style="--i:${i}">${felt(cubs, bearPatches[i], size)}</g>`,
      );
      const tag =
        box(-58, -11, 116, 56, 19, selected || done ? ivory : ink, gold) +
        label(0, 17, done ? this.code[i] : steps[i], 44, selected || done ? ink : ivory);

      const x = (i - 1.5) * (compact ? 182 : 170) + 58;
      const accessible =
        '小熊 ' + steps[i] + ' 步，' + (home ? '上岸' : '下岸') + (selected ? '，已选' : '');
      return pos(
        x,
        y,
        `<g class="traveller" id="bear${i}" style="--center:${-x}px" pointer-events="none">${(selected ? disc(0, -size / 2, 126, 'url(#light)') : '') + bear + tag}</g>` +
          control(i, accessible, box(-80, -size - 18, 160, size + 66, 12, 'transparent', 'none')),
      );
    });
    const hosts =
      pos(
        animalSide,
        -109,
        shadow(0.64) + felt(coast, poses[6][done ? 3 : a.side ? 2 : 1], compact ? 145 : 135),
      ) +
      pos(animalSide, h - 25, shadow(0.62) + felt(forest, poses[2][done ? 3 : 2], compact ? 150 : 135));
    return (
      '<defs><linearGradient id="brook" x2="0" y2="1"><stop stop-color="#18414d"/><stop offset="1" stop-color="#417983"/></linearGradient></defs>' +
      pos(480, h, river + hosts + fuel + undo + lamp + family)
    );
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
  ['-270 0 1190 480', -100, 412, 300],
  ['-266 0 1160 480', -95, 401, 305],
  ['-110 0 845 480', 70, 424, 310],
  ['-220 0 1090 480', -45, 395, 306],
  ['-185 0 1050 480', -7, 417, 300],
  ['-4 -25 968 600'],
];
const tallScenes = [
  ['180 0 600 530'],
  ['35 -285 890 765', 480, -8, 255],
  ['5 -235 950 758', 480, 24, 250],
  ['210 -205 540 685', 480, -5, 191],
  ['110 -210 740 690', 480, -2, 207],
  ['145 -210 670 690', 480, 12, 214],
  ['10 14 940 780'],
];
function sceneLayout(i, compact) {
  const [bounds, x, y, size] = (compact ? tallScenes : wideScenes)[i];
  return { bounds, x, y, size };
}
function helperScene(i, compact) {
  const { x, y, size } = sceneLayout(i, compact);
  if (!size) return '';
  const [sheet, ...frames] = poses[i];
  const art = frames.map((f, n) => `<g class="frame f${n}">${felt(sheet, f, size)}</g>`).join('');
  const spark = each(
    3,
    (j) =>
      `<g class="spark s${j}">${star(size * [-0.48, 0.48, -0.26][j], -size * [0.66, 0.88, 1][j], size / 164, '#fff2ac')}</g>`,
  );
  return pos(
    x,
    y,
    `<g class="helper">${shadow(size / 190)}<g class="turn">${art}</g>${spark}<rect class="listen" x="${-size / 2}" y="${-size}" width="${size}" height="${size}" rx="24" fill="transparent" role="button" tabindex="0" aria-label="听${levels[i].sender}说话"/></g>`,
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
    songs,
    price,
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
