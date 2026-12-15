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
function half(ch, side, x, y, s = 1) {
  return pos(x, y, `<g clip-path="url(#${side})">${path(shapes[ch], ivory, 5.5)}</g>`, 0, s);
}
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
function grid(x, y, step, letters, light = -1) {
  return pos(
    x,
    y,
    each(9, (i) => {
      const u = ((i % 3) - 1) * step,
        v = (Math.floor(i / 3) - 1) * step;
      return light < 0
        ? label(u, v, letters[i], step * 0.8)
        : box(
            u - step * 0.42,
            v - step * 0.42,
            step * 0.84,
            step * 0.84,
            4,
            light === i ? gold : '#744025',
            '#ac7552',
          ) + (light === i ? disc(u, v, 32, 'url(#light)') + disc(u, v, 6, '#fffbea') : '');
    }),
  );
}
const lamps = {
  title: '三盏航灯',
  code: 'RED',
  keys: 'ADEGILORT',
  meaning: '一抹红',
  phrase: 'a flash of red',
  sender: '松鼠灯匠',
  story: '松鼠挨个点亮航灯。第三盏灯下，芦苇丛里闪过一抹红。\n“等等，那不是火！”',
  aside: '嘘，芦苇丛里有什么在动。',
  instruction: '转动灯盘，让边缘的星星朝上',
  hints: [
    '轻点灯盘，转动的是整块玻璃。',
    '把每盏灯边缘的金星转到正上方的三角下。',
    '对照下方字母表，依次读出左、中、右三盏灯亮起的格子。',
  ],
  init: () => [1, 3, 2],
  draw(a) {
    return (
      path('M70 4Q480 86 890 4', ink, 5) +
      each(3, (i) => {
        const x = 480 + (i - 1) * 286,
          y = 171;
        return pos(
          x,
          y,
          path('M0 -147V-115M-22 -115H22', ink, 7) +
            disc(0, 0, 116, ink, gold, 3) +
            disc(0, 0, 104, 'url(#glass)', brass) +
            path('M-10 -112H10L0 -100Z', gold, 1, gold) +
            control(
              i,
              '转动第' + (i + 1) + '盏灯',
              pos(
                0,
                0,
                disc(0, 0, 101, 'transparent') +
                  grid(0, 0, 40, this.keys, this.keys.indexOf(this.code[i])) +
                  star(0, -82, 1.22) +
                  each(3, (j) => pos(0, 0, disc(0, -83, 4, brass), 90 * (j + 1))),
                90 * a[i],
              ),
            ) +
            path('M0 118V137M-4 141L0 130L4 141L0 156Z', gold, 2, ink),
        );
      }) +
      pos(480, 400, box(-65, -64, 130, 128, 12) + grid(0, 0, 38, this.keys))
    );
  },
  tap(a, i) {
    a[i] = mod(a[i] + 1, 4);
  },
};
const mirrors = {
  title: '错位的海',
  code: 'FOX',
  keys: 'ACFILORTX',
  meaning: '一只红狐狸',
  phrase: 'a red fox',
  sender: '红狐狸',
  story: '水面静下来，映出一只红狐狸。它低头嗅了嗅信封。\n“我见过这种小脚印。快，去礁石后面看看！”',
  aside: '水里的我，怎么少了半截尾巴？',
  instruction: '轻点两块倒影，交换它们的位置',
  hints: [
    '上半片天空不动，下面三片海水可以互换。',
    '沿着分界线，先接好两侧的星座线。',
    '从左到右读三个完整的字母。中间一块的两道弧线能围成一个圈。',
  ],
  init: () => [1, 2, 0, -1],
  draw(a) {
    return each(3, (i) => {
      const pane = (n, lower) => {
        const k = lower ? 1 : -1,
          d = [55, 84, 69][n];
        return (
          box(
            -120,
            lower ? 0 : -166,
            240,
            166,
            12,
            'url(#glass)',
            lower && a[3] === i ? ivory : brass,
          ) +
          each(2, (j) => {
            const s = j ? 1 : -1;
            return (
              path(`M${s * d} 0L${s * (d - 16)} ${k * 61}L${s * 90} ${k * 89}`, gold, 2) +
              star(s * 90, k * 89) +
              disc(s * (d - 16), k * 61, 4, gold)
            );
          }) +
          half(this.code[n], lower ? 'lower' : 'upper', 0, 0, 2.5) +
          (lower ? path('M-48 120Q-25 114 -5 120T38 120M-22 132H22', brass, 3) : star(0, -119, 1.5))
        );
      };
      return pos(
        480 + (i - 1) * 272,
        240,
        pane(i, false) +
          control(i, '倒影 ' + (i + 1), pos(0, a[3] === i ? 19 : 2, pane(a[i], true))) +
          path('M-126 0H126', '#fee4ad99', 2),
      );
    });
  },
  tap(a, i) {
    if (a[3] === -1) a[3] = i;
    else {
      const j = a[3];
      [a[i], a[j]] = [a[j], a[i]];
      a[3] = -1;
    }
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
function whaleArt() {
  return (
    path(
      'M-209 -14C-199 -82 -108 -107 -46 -82S68 -7 133 -33Q147 -76 191 -80L179 -41Q201 -43 226 -30Q198 5 156 -5C92 90 -124 117 -195 37Q-213 16 -209 -14Z',
      gold,
      3,
      '#387284',
    ) +
    path('M-207 4Q-60 57 107 2Q-40 96 -178 45Q-193 40 -207 4', '#f0d7a9', 2, '#e2cfa2') +
    each(12, (j) => pos(-182 + 17 * j, 17 + 1.9 * j, path('M0 0L18 31', '#9d977b', 2))) +
    path('M-56 5Q-49 54 42 83Q5 45 2 8', gold, 3, '#28536b') +
    disc(-141, -20, 9, ink, gold) +
    disc(-144, -23, 3, ivory) +
    each(11, (j) => star(-120 + j * 22, -52 + Math.sin(j * 0.4) * 18, 0.32 + (j % 3) * 0.15)) +
    path('M-71 -96Q-80 -120 -106 -112M-67 -95Q-67 -126 -37 -122', brass, 4) +
    star(-33, -122, 0.8)
  );
}
const whale = {
  title: '鲸落星河',
  code: 'FOUR',
  keys: 'ABEFORSTU',
  meaning: '四双耳朵',
  phrase: 'four pairs of ears',
  sender: '小蓝鲸',
  story:
    '蓝鲸驮着大家渡海。狐狸数了三遍。明明有四双耳朵，怎么只剩三双了？\n“还有我！”围巾里钻出第四双。',
  aside: '背上有个小家伙，一直在给我挠痒。',
  instruction: '轻点画片上下两端，拼回完整的鲸',
  hints: [
    '每条画片都可以独立上移或下移。',
    '接上鲸背和腹部的轮廓，再看两侧金色箭头指向哪里。',
    '读出箭头之间四个圆环里的字母，从左到右排列。',
  ],
  init: () => [2, -1, 1, -2],
  draw(a) {
    return pos(
      480,
      223,
      box(-253, -204, 506, 428, 18, '#4f2a15', gold) +
        each(4, (i) => {
          const x = -240 + i * 120;
          return (
            `<clipPath id="col${i}"><rect x="${x + 2}" y="-136" width="116" height="250" rx="6"/></clipPath><g clip-path="url(#col${i})">` +
            box(x, -180, 120, 394, 0, 'url(#glass)', '#bc7e4b') +
            pos(0, a[i] * 57, whaleArt()) +
            '</g>' +
            pos(
              x + 60,
              152,
              disc(0, 0, 24, ink, brass) +
                label(0, 1, this.keys[mod(this.keys.indexOf(this.code[i]) - a[i] * 2, 9)], 32),
            ) +
            each(2, (k) =>
              control(
                i * 2 + k,
                '画片' + (i + 1) + (k ? '向下' : '向上'),
                pos(
                  x + 60,
                  k ? 199 : -168,
                  box(-58, -35, 116, 70, 0, 'transparent', 'none') + path('M-17 6L0 -6L17 6', gold, 4),
                  180 * k,
                ),
              ),
            )
          );
        }) +
        each(2, (k) => pos(k ? 276 : -276, 152, path('M10 0L-14 -13V13Z', gold, 2, gold), 180 * k)) +
        each(4, (i) => disc(-180 + 120 * i, 152, 27, 'none', gold, 2.5)).replaceAll(
          '<circle',
          '<circle pointer-events="none"',
        ),
    );
  },
  tap(a, i) {
    let j = Math.floor(i / 2);
    a[j] = mod(a[j] + (i % 2 ? 1 : -1) + 2, 5) - 2;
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
const finale = {
  title: '天亮之前',
  code: 'HOME',
  keys: 'AEHIMNOPR',
  meaning: '回家',
  phrase: 'back home',
  sender: '小熊一家',
  story:
    '红狐狸送四只小熊回家。最小的那只又跑回来，往它爪心塞了一张纸条。\n“下次来吃蜂蜜蛋糕。这回我写了地址。”',
  aside: '我们想把回家的路画下来，寄给你。',
  instruction: '交换狐狸和小熊的位置，让月亮从缺到圆',
  hints: [
    '狐狸和小熊带着五种月相，从最暗的一枚开始。',
    '左侧应当是新月，右侧是满月。观察相邻皮牌交接的地方。',
    '读每一条竖缝上的完整字母。每个字母都分在两块相邻的皮牌上。',
  ],
  init: () => [4, 1, 3, 0, 2, -1],
  draw(a) {
    return each(5, (j) => {
      const i = a[j],
        x = 144 + j * 168;
      const lunar =
        disc(0, 0, 29, ink, gold, 2) +
        (i === 0
          ? ''
          : i === 4
            ? disc(0, 0, 26, gold)
            : path(`M0 -26A26 26 0 0 1 0 26Q${(2 - i) * 39} 0 0 -26Z`, 'none', 0, gold));
      const chest =
        box(-84, -32, 168, 74, 5, 'url(#leather)', '#c2864e') +
        '<path d="M-76 -25H76M-76 35H76" stroke="#ecc18b" stroke-width="2" stroke-dasharray="6 5"/>' +
        (i ? half(this.code[i - 1], 'right', -84, 4, 1.15) : star(-60, 3)) +
        (i < 4 ? half(this.code[i], 'left', 84, 4, 1.15) : star(60, 3));
      return control(
        j,
        (i === 0 ? '红狐狸' : '小熊 ' + i) + '，位置 ' + (j + 1),
        pos(
          x,
          j === a[5] ? 313 : 346,
          pos(0, -32, shadow(0.74) + familyMember(i, j === a[5]) + pos(0, -25, lunar, 0, 0.83)) +
            chest +
            (j === a[5] ? star(0, -278, 1.6) : '') +
            box(-82, -206, 164, 246, 5, 'transparent', 'none'),
        ),
      );
    });
  },
  tap(a, i) {
    if (a[5] === -1) a[5] = i;
    else {
      const j = a[5];
      [a[j], a[i]] = [a[i], a[j]];
      a[5] = -1;
    }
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
function familyMember(i, selected) {
  const art =
    i === 0 ? felt(forest, poses[2][selected ? 3 : 1], 178) : felt(cubs, bearPatches[i - 1], 177);
  return `<g class="family" style="--i:${i}">${art}</g>`;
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
  ['-200 0 1010 480', -7, 395, 320],
  ['-185 0 1050 480', -7, 417, 300],
  ['0 24 960 410'],
];
const tallScenes = [
  ['180 0 600 530'],
  ['35 -285 890 765', 480, -8, 255],
  ['40 -235 880 688', 480, 35, 260],
  ['210 -205 540 685', 480, -5, 191],
  ['150 -210 660 688', 480, -2, 207],
  ['145 -210 670 690', 480, 12, 214],
  ['36 -331 888 755', 480, -14, 296],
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

const levels = [owls, lamps, mirrors, orbit, whale, beam, finale];
const assembled = [
  (a) => new Set(a).size === 1,
  (a) => a.every((n) => n === 0),
  (a) => a.slice(0, 3).every((v, i) => v === i),
  (a) => a.every((n, i) => n === 2 * i),
  (a) => a.every((n) => n === 0),
  (a) => trace(a).lit,
  (a) => a.slice(0, 5).every((n, i) => n === i),
];
const sentence = levels.map((l) => l.code).join(' ') + '.';
if (typeof module !== 'undefined')
  module.exports = {
    levels,
    trace,
    assembled,
    sentence,
    beacons,
    shapes,
    helperScene,
    portrait,
    sceneLayout,
  };
