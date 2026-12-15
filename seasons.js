// Each journey has its own stamps, level progress and postcard.
// Seasonal motifs use the same coordinate system as the original wool toys.
const leaf = 9,
  flower = 10,
  sprout = 11,
  drop = 12,
  bug = 13,
  pad = 14,
  flake = 15,
  bell = 16,
  mitten = 17;
const symbolNames = [
  '暗灯',
  '灯笼',
  '星星',
  '粉贝壳',
  '蓝贝壳',
  '黄贝壳',
  '月亮',
  '爱心',
  '纽扣',
  '树叶',
  '小花',
  '幼苗',
  '雨滴',
  '萤火虫',
  '睡莲',
  '雪花',
  '铃铛',
  '手套',
];
const pieces = [
  '',
  '松鼠灯匠',
  '红狐狸',
  '刺猬观星员',
  '小蓝鲸',
  '海獭守灯人',
  '熊妈妈',
  '兔子园丁',
  '小黄鸭',
  '小企鹅',
];
const pals = 'assets/pals.webp';
const seasonScenery = [
  'assets/shore.webp',
  'assets/garden.webp',
  'assets/summer.webp',
  'assets/snow.webp',
];
const openers = 'assets/opening.webp',
  posters = 'assets/endings.webp';
woolSheets.charms = 'assets/charms.webp';

const charmRects = [
  [76, 10, 300, 397],
  [432, 17, 388, 375],
  [880, 23, 302, 381],
  [75, 423, 296, 378],
  [414, 416, 420, 380],
  [837, 439, 381, 352],
  [42, 808, 374, 413],
  [439, 803, 371, 420],
  [860, 807, 355, 416],
];
poses.push(
  [pals, [74, 0, 296, 417], [487, 0, 277, 417], [871, 0, 334, 417]],
  [pals, [75, 419, 291, 410], [455, 426, 320, 403], [889, 419, 312, 410]],
  [pals, [61, 831, 293, 423], [460, 838, 296, 416], [856, 831, 376, 423]],
);

function figure(id, x, y, size) {
  if (id < 9) return toy(id, x, y, size);
  const rect = charmRects[id - 9],
    scale = size / Math.max(rect[2], rect[3]);
  return weave('charms', rect, x, y, rect[2] * scale, rect[3] * scale);
}
const lightPool = (x, y, r) => disc(x, y, r, 'url(#light)');
function hit(i, name, x, y, w, h = w) {
  return control(i, name, box(x - w / 2, y - h / 2, w, h, 16, 'transparent', 'none'));
}
function piece(i, id, x, y, size, name, lit = false, area = size + 12) {
  return (
    (lit ? lightPool(x, y, size * 0.8) : '') +
    '<g class="fleece">' +
    figure(id, x, y, size) +
    '</g>' +
    hit(i, name, x, y, area)
  );
}
const paper = (width = 710, height = 332) => mat(2, 480, 177, width, height);
const boardX = (i, n, span = 620) => 480 + ((i - (n - 1) / 2) * span) / n;
function ribbon(l, ready) {
  const n = l.code.length,
    step = Math.min(108, 633 / n);
  return each(n, (i) => {
    const x = 480 + (i - (n - 1) / 2) * step;
    return ready
      ? patchLetter(x, 417, l.code[i], step * 0.95)
      : toy(8, x, 417, step * 0.76) + star(x, 417, 1.16, ivory);
  });
}
function activity(instruction, hints, rules) {
  return {
    instruction,
    hints,
    init: () => ({ done: false, progress: 0, selected: [], note: '' }),
    solved: (a) => a.done,
    tap(a, i) {
      if (a.done) return;
      a.note = '';
      rules.play(a, i);
    },
    prompt(a) {
      return a.done ? '从左到右，点亮下方的字母' : a.note || rules.cue?.(a) || instruction;
    },
    draw(a) {
      return rules.paint(a) + ribbon(this, a.done);
    },
    sound: rules.sound,
  };
}
// Locate a set of motifs. A wrong guess leaves previous finds in place.
function gather(symbol, items, request, reply) {
  const total = items.filter((v) => v === symbol).length,
    n = items.length / 2;
  const positions = items.flatMap((v, i) => (v === symbol ? [i + 1] : []));
  return activity(
    request,
    [
      '上面一排从左往右看完，再看下面一排。',
      reply,
      '从左向右数完第一排再数第二排，点第 ' + positions.join('、') + ' 个。',
    ],
    {
      cue: (a) =>
        a.selected.length
          ? '还差 ' + (total - a.selected.length) + ' 个，继续找' + symbolNames[symbol]
          : request,
      play(a, i) {
        if (items[i] !== symbol) {
          a.note = reply;
          return;
        }
        if (!a.selected.includes(i)) a.selected.push(i);
        a.done = a.selected.length === total;
      },
      paint: (a) =>
        paper() +
        each(items.length, (i) => {
          const x = boardX(i % n, n),
            y = i < n ? 103 : 249,
            ok = a.selected.includes(i);
          return (
            piece(
              i,
              items[i],
              x,
              y,
              ok ? 98 : 119,
              '第' + (i + 1) + '个，' + symbolNames[items[i]],
              ok,
              135,
            ) + (ok ? star(x + 48, y - 44, 1.3) : '')
          );
        }),
    },
  );
}
// Sequence by scale. The next piece gently lifts out of the row.
function sizes(id, order, up) {
  const name = symbolNames[id],
    direction = up ? '从小到大' : '从大到小';
  const answer = range(order.length).sort((a, b) => (order[a] - order[b]) * (up ? 1 : -1));
  return activity(
    direction + '点' + name,
    [
      '看看谁占的地方' + (up ? '最小' : '最大') + '。',
      '已经挂上星星的不用再点。',
      '从左往右数，依次点第 ' + answer.map((i) => i + 1).join('、') + ' 个。',
    ],
    {
      play(a, i) {
        if (i !== answer[a.progress]) {
          a.note = '试试第 ' + (answer[a.progress] + 1) + ' 个' + name;
          return;
        }
        a.done = ++a.progress === order.length;
      },
      cue: (a) => (a.progress ? '接着点剩下' + (up ? '最小' : '最大') + '的' + name : ''),
      sound: (i) => order[i] * 3,
      paint: (a) =>
        each(order.length, (i) => {
          const x = boardX(i, order.length, 710),
            size = 62 + order[i] * 33,
            ok = answer.indexOf(i) < a.progress;
          return (
            pos(x, 279, shadow(0.66)) +
            piece(
              i,
              id,
              x,
              270 - size / 2 - (ok ? 10 : 0),
              size,
              '第' + (i + 1) + '个' + name,
              ok,
              164,
            ) +
            (ok ? toy(2, x, 314, 55) : '')
          );
        }),
    },
  );
}
// Grow each seedling separately, with visible water drops still needed.
function water() {
  const needs = [1, 3, 2];
  return activity(
    '轻点花盆，浇到三盆花都开了',
    [
      '每盆花上方的小雨滴告诉你还要浇几次。',
      '花开了就可以去照顾下一盆。',
      '从左到右，三盆花分别需要浇 1、3、2 次。',
    ],
    {
      play(a, i) {
        a.selected[i] = Math.min((a.selected[i] || 0) + 1, needs[i]);
        a.done = needs.every((n, j) => n === a.selected[j]);
      },
      paint: (a) =>
        each(3, (i) => {
          const x = 260 + 220 * i,
            count = a.selected[i] || 0,
            rest = needs[i] - count;
          return (
            pos(x, 310, shadow(0.86)) +
            (rest
              ? each(rest, (j) => figure(drop, x + 55 * (j - (rest - 1) / 2), 62, 51))
              : lightPool(x, 127, 117)) +
            figure(sprout, x, 235 - count * 7, 188 + count * 14) +
            (rest ? '' : figure(flower, x, 119, 119)) +
            hit(i, '给第' + (i + 1) + '盆浇水', x, 180, 205, 313)
          );
        }),
    },
  );
}
function matching(ids) {
  const names = ids.map((v) => symbolNames[v]);
  return activity(
    '找出三对相同的图案',
    [
      '点一个图案，再点它的同伴。',
      '两排中各有一份相同的图案，配对成功会亮起星星。',
      '上排从左到右，分别配下排第 ' +
        ids
          .slice(0, 3)
          .map((v) => ids.lastIndexOf(v) - 2)
          .join('、') +
        ' 个。',
    ],
    {
      play(a, i) {
        if (a.selected.includes(i)) return;
        if (a.first === undefined) {
          a.first = i;
          return;
        }
        if (i === a.first) {
          delete a.first;
          return;
        }
        if (ids[i] !== ids[a.first]) {
          a.note = '再找一个' + names[a.first];
          return;
        }
        a.selected.push(a.first, i);
        delete a.first;
        a.done = a.selected.length === 6;
      },
      paint: (a) =>
        paper() +
        each(6, (i) => {
          const x = boardX(i % 3, 3),
            y = i < 3 ? 103 : 251,
            ok = a.selected.includes(i);
          return (
            piece(
              i,
              ids[i],
              x,
              y,
              ok ? 96 : 125,
              (i < 3 ? '上排' : '下排') + names[i],
              ok || i === a.first,
              142,
            ) + (ok ? toy(2, x + 50, y - 39, 41) : '')
          );
        }),
    },
  );
}
// Align three felt appliqués using the example on the left.
function turn(id, angles) {
  const name = symbolNames[id],
    moves = angles.map((a) => (4 - a) % 4);
  return activity(
    '照着左边的样子，转正三个' + name,
    [
      '最左边是样品。轻点右边的图案，每次转四分之一圈。',
      '转正后会亮起小星星，再点也不会转过头。',
      '右边三枚从左到右分别点 ' + moves.join('、') + ' 次。',
    ],
    {
      play(a, i) {
        const v = a.selected[i] ?? angles[i];
        a.selected[i] = v ? (v + 1) % 4 : 0;
        a.done = angles.every((_, j) => a.selected[j] === 0);
      },
      paint: (a) =>
        mat(0, 213, 183, 170, 170) +
        figure(id, 213, 183, 117) +
        thread('M317 76V291', gold, 4) +
        each(3, (i) => {
          const x = 408 + 165 * i,
            v = a.selected[i] ?? angles[i];
          return (
            pos(x, 183, figure(id, 0, 0, 143), 90 * v) +
            hit(i, '转动第' + (i + 1) + '枚' + name, x, 183, 162, 180) +
            (v ? label(x, 307, '↻', 49) : toy(2, x, 307, 53))
          );
        }),
    },
  );
}
// Follow a numbered thread in the order it is stitched.
function lace(id, coords) {
  const name = symbolNames[id];
  return activity(
    '从 1 开始，按数字连起' + name,
    [
      '先找标着 1 的图案。',
      '顺着 1、2、3 的顺序一个个点，毛线会跟着你。',
      '从 1 点到 ' + coords.length + '，下一站有金色的光晕。',
    ],
    {
      cue: (a) => (a.progress ? '下一站，点数字 ' + (a.progress + 1) : ''),
      play(a, i) {
        if (i !== a.progress) {
          a.note = '找找数字 ' + (a.progress + 1);
          return;
        }
        a.done = ++a.progress === coords.length;
      },
      paint: (a) =>
        paper() +
        each(Math.max(0, a.progress - 1), (i) =>
          thread('M' + coords[i].join(' ') + 'L' + coords[i + 1].join(' '), gold, 9),
        ) +
        coords
          .map(
            ([x, y], i) =>
              (i === a.progress ? lightPool(x, y, 85) : '') +
              figure(id, x, y, 109) +
              disc(x, y + 6, 25, i < a.progress ? '#3e6847' : ink, ivory, 2) +
              label(x, y + 5, i + 1, 34) +
              hit(i, name + ' ' + (i + 1), x, y, 123),
          )
          .join(''),
    },
  );
}
function bouquet() {
  const options = [drop, flower, leaf];
  return activity(
    '照着花环上的缺口，选一朵小花',
    ['看看花环最上方的空位。', '花和叶子交替排列，空位左右都是叶子。', '点右边中间的粉色小花。'],
    {
      play(a, i) {
        a.done = i === 1;
        if (!a.done) a.note = '找找两片叶子中间缺的花';
      },
      paint: (a) =>
        disc(375, 181, 131, 'none', '#76532d', 13) +
        each(8, (i) => {
          const t = (Math.PI * i) / 4,
            x = 375 + Math.sin(t) * 131,
            y = 181 - Math.cos(t) * 131;
          return i === 0 && !a.done
            ? disc(x, y, 49, ink, gold, 3) + label(x, y, '?', 53)
            : figure(i % 2 ? leaf : flower, x, y, 101);
        }) +
        each(3, (i) =>
          piece(i, options[i], 694, 53 + 129 * i, 106, symbolNames[options[i]], a.done && i === 1, 123),
        ),
    },
  );
}
// Fireflies are under the pads giving off little sparks.
function glade() {
  const hiding = [1, 3, 4];
  return activity(
    '找出躲在睡莲下的三只萤火虫',
    ['有几片叶子旁边在闪光。', '有小星星的地方藏着萤火虫。', '上排中间，下排左边和中间。'],
    {
      play(a, i) {
        if (!hiding.includes(i)) {
          a.note = '找旁边有小星星的睡莲';
          return;
        }
        if (!a.selected.includes(i)) a.selected.push(i);
        a.done = a.selected.length === 3;
      },
      paint: (a) =>
        paper() +
        each(6, (i) => {
          const x = boardX(i % 3, 3),
            y = i < 3 ? 99 : 249,
            yes = a.selected.includes(i);
          return (
            piece(i, yes ? bug : pad, x, y, yes ? 125 : 145, '睡莲 ' + (i + 1), yes, 149) +
            (hiding.includes(i) && !yes
              ? '<g class="firefly-spark">' +
                star(x + 72, y - 28, 1.45) +
                star(x - 58, y - 47, 0.8) +
                '</g>'
              : '')
          );
        }),
    },
  );
}
function countLights() {
  return activity(
    '数一数萤火虫，点对应的数字',
    ['只数黄色亮光的小虫，树叶不算。', '从左往右，第二个是树叶。', '一共四只，点 4。'],
    {
      play(a, i) {
        a.done = i === 1;
        if (!a.done) a.note = '再数一数，只算肚子发光的小虫';
      },
      paint: (a) =>
        paper() +
        [bug, leaf, bug, bug, bug]
          .map((v, i) => figure(v, boardX(i, 5), 105 + (i % 2) * 13, 110))
          .join('') +
        each(
          3,
          (i) =>
            patchLetter(286 + i * 194, 250, i + 3, 123) +
            hit(i, '数字 ' + (i + 3), 286 + i * 194, 250, 130),
        ),
    },
  );
}
// Switch each reflection independently. Once a match is made it stays.
function pond() {
  const kinds = [6, bug, pad],
    start = [2, 2, 0];
  return activity(
    '轻点下排，把倒影变成上排的图案',
    [
      '从上往下看，每一列都应该是一对。',
      '只点下排，图案相同就会亮起。',
      '下排从左到右依次点 1、2、2 次。',
    ],
    {
      play(a, i) {
        const v = a.selected[i] ?? start[i];
        if (v !== i) a.selected[i] = (v + 1) % 3;
        a.done = kinds.every((_, j) => a.selected[j] === j);
      },
      paint: (a) =>
        paper() +
        thread('M171 177Q227 160 280 177T390 177T500 177T610 177T720 177T790 177', ivory, 4) +
        each(3, (i) => {
          const v = a.selected[i] ?? start[i],
            x = boardX(i, 3);
          return (
            figure(kinds[i], x, 96, 120) +
            piece(i, kinds[v], x, 261, 119, '倒影 ' + (i + 1), i === v, 142)
          );
        }),
    },
  );
}
function crossingPads() {
  const pathIds = [0, 4, 2, 6, 7],
    kinds = [pad, flower, pad, leaf, pad, flower, pad, pad];
  const coords = (i) => [boardX(i % 4, 4), i < 4 ? 103 : 250];
  return activity(
    '从左上角出发，沿睡莲走到爱心',
    [
      '只走带粉色花朵的绿色睡莲，别踩到单独的花。',
      '先走左边的两片，再往右上方走。',
      '上排左一、下排左一、上排左三、下排左三、下排最右。',
    ],
    {
      play(a, i) {
        if (i === pathIds[a.progress]) a.done = ++a.progress === pathIds.length;
        else a.note = '试试正发光的那片睡莲';
      },
      paint: (a) =>
        paper() +
        each(Math.max(a.progress - 1, 0), (i) =>
          thread('M' + coords(pathIds[i]).join(' ') + 'L' + coords(pathIds[i + 1]).join(' '), gold, 9),
        ) +
        each(8, (i) => {
          const [x, y] = coords(i),
            done = pathIds.slice(0, a.progress).includes(i);
          return (
            piece(i, kinds[i], x, y, 127, '池塘 ' + (i + 1), i === pathIds[a.progress], 140) +
            (done ? toy(2, x, y, 61) : i === 7 ? toy(7, x + 44, y - 30, 48) : '')
          );
        }),
    },
  );
}
function nest() {
  const marks = [2, 7, 6];
  return activity(
    '看看信封上的印记，选出小鸭的家',
    ['先看左边信封上的红色标记。', '把信送到挂着相同标记的房子里。', '中间的小屋挂着爱心。'],
    {
      play(a, i) {
        a.done = i === 1;
        if (!a.done) a.note = '信封上是一颗爱心';
      },
      paint: (a) =>
        pos(
          210,
          179,
          box(-78, -57, 156, 114, 12, '#ffe4b8', '#955731') +
            path('M-76 -52L0 8L76 -52', '#ba7345', 5) +
            toy(7, 0, 6, 63),
          -11,
        ) +
        each(3, (i) => {
          const x = 409 + 155 * i;
          return pos(
            x,
            188,
            (a.done && i === 1 ? lightPool(0, 0, 126) : '') +
              box(-62, -31, 124, 108, 12, 'url(#leather)', brass) +
              path('M-74 -30L0 -107L74 -30Z', '#cf8557', 6, '#853d20') +
              toy(marks[i], 0, 12, 84) +
              hit(i, symbolNames[marks[i]] + '小屋', 0, 0, 149, 203),
          );
        }),
    },
  );
}
// Tune has a permanent visual score so it can be played with the sound off.
function chime() {
  const notes = [1, 0, 2, 1],
    marks = [flake, 7, 2];
  return activity(
    '从左往右，照着图案敲铃铛',
    ['每只铃铛都有自己的小徽章。', '上排是乐谱，发光的是下一个音。', '中间、左边、右边、中间。'],
    {
      play(a, i) {
        if (notes[a.progress] === i) a.done = ++a.progress === 4;
        else a.note = '下一枚是' + symbolNames[marks[notes[a.progress]]] + '铃铛';
      },
      sound: (i) => [0, 5, 9][i],
      paint: (a) =>
        mat(2, 480, 68, 652, 141) +
        notes
          .map((n, j) => {
            const x = boardX(j, 4, 527);
            return (
              (j === a.progress ? lightPool(x, 68, 69) + disc(x, 68, 51, 'none', ivory, 3) : '') +
              figure(marks[n], x, 68, j < a.progress ? 60 : 86)
            );
          })
          .join('') +
        each(3, (i) => {
          const x = boardX(i, 3);
          return (
            piece(i, bell, x, 246, 189, symbolNames[marks[i]] + '铃铛', a.done, 195) +
            figure(marks[i], x, 261, 61)
          );
        }),
    },
  );
}
// A short pile and a running stitch for the large handmade appliqués.
const fleeceDefs = `<defs>
<filter id="nap" color-interpolation-filters="sRGB">
 <feTurbulence type="fractalNoise" baseFrequency=".39 .26" numOctaves="3" seed="11" result="grain"/>
 <feColorMatrix in="grain" values=".6 .6 .6 0 -.42 .6 .6 .6 0 -.42 .6 .6 .6 0 -.42 0 0 0 0 .44" result="thread"/>
 <feComposite in="thread" in2="SourceGraphic" operator="in" result="fiber"/>
 <feBlend in="fiber" in2="SourceGraphic" mode="soft-light"/>
</filter>
<radialGradient id="pine" cx=".39" cy=".38" r=".74"><stop stop-color="#68975b"/><stop offset=".68" stop-color="#386a49"/><stop offset=".92" stop-color="#26543c"/><stop offset="1" stop-color="#163e30"/></radialGradient>
<radialGradient id="snowball" cx=".38" cy=".31" r=".7"><stop stop-color="white"/><stop offset=".7" stop-color="#fff3d9"/><stop offset=".95" stop-color="#c1ccc6"/><stop offset="1" stop-color="#9ea9a9"/></radialGradient>
</defs>`;
const plush = (art) => '<g filter="url(#nap)">' + art + '</g>';
const seam = (art) => art.replace('/>', ' stroke-dasharray="6 7"/>');
const snowball = (y, r) =>
  plush(disc(0, y, r, 'url(#snowball)', '#ccbea0', 3)) + seam(disc(0, y, r - 8, 'none', '#af916d', 2));
function fir() {
  const branch = 'M-12 -50Q0 -64 12 -50L104 37Q117 53 97 57Q0 74 -97 57Q-117 53 -104 37Z';
  return (
    fleeceDefs +
    pos(416, 342, shadow(1.1) + box(-21, -68, 42, 66, 9, '#895330', '#62371e', 4)) +
    each(3, (j) =>
      pos(
        416,
        235 - 75 * j,
        plush(path(branch, '#254c31', 4, 'url(#pine)')) +
          pos(0, 4, seam(path(branch, '#ecd7a1', 2.1)), 0, 0.88),
        0,
        1.49 - 0.29 * j,
      ),
    )
  );
}
function snowman() {
  const ids = [mitten, flake, 2];
  return activity(
    '帮雪人戴上发光图案对应的装饰',
    [
      '雪人身边的金色光圈里藏着一个图案。',
      '照着光圈里的提示，从右边拿一样的装饰。',
      '先点手套，再点雪花，最后点星星。',
    ],
    {
      play(a, i) {
        if (i === a.progress) a.done = ++a.progress === 3;
        else a.note = '先选' + symbolNames[ids[a.progress]];
      },
      paint: (a) =>
        fleeceDefs +
        pos(
          337,
          208,
          shadow(1.1) +
            snowball(32, 102) +
            snowball(-103, 77) +
            disc(-23, -114, 7) +
            disc(22, -114, 7) +
            path('M-4 -91L36 -85L-4 -78Z', '#cd631e', 3, '#f68b33') +
            path('M-57 -45Q0 -25 57 -45', '#b43428', 20) +
            (a.progress >= 1 ? figure(mitten, -94, -6, 72) + figure(mitten, 94, -6, 72) : '') +
            (a.progress >= 2 ? figure(flake, 0, 40, 90) : '') +
            (a.done ? toy(2, 50, -160, 75) : ''),
        ) +
        (!a.done ? lightPool(532, 179, 84) + figure(ids[a.progress], 532, 179, 78) : '') +
        each(3, (i) =>
          piece(
            i,
            ids[i],
            699,
            59 + i * 123,
            i < a.progress ? 66 : 103,
            symbolNames[ids[i]],
            false,
            119,
          ),
        ),
    },
  );
}
function workshop() {
  const types = [flake, 7, 2],
    slots = [
      [416, 105],
      [342, 247],
      [490, 247],
    ],
    order = [1, 2, 0];
  return activity(
    '把右边的装饰挂在树上对应的位置',
    [
      '树上有三处刺绣圆环。先点右边的装饰，再点树上相同的图案。',
      '装饰挂对后会变大，挂错可以直接再试。',
      '爱心挂左下，星星挂右下，雪花挂最上面。',
    ],
    {
      play(a, i) {
        if (i < 3) {
          if (!a.selected.includes(order[i])) a.first = order[i];
          return;
        }
        if (a.first === undefined) {
          a.note = '先点右边的一件装饰';
          return;
        }
        if (a.first !== i - 3) {
          a.note = '再找找树上的' + symbolNames[types[a.first]];
          return;
        }
        a.selected.push(a.first);
        delete a.first;
        a.done = a.selected.length === 3;
      },
      cue: (a) => (a.first === undefined ? '' : '点树上的' + symbolNames[types[a.first]]),
      paint: (a) =>
        fir() +
        each(3, (i) => {
          const [x, y] = slots[i],
            ok = a.selected.includes(i);
          return (
            (ok
              ? lightPool(x, y, 73)
              : disc(x, y, 52, '#264b42', ivory, 3).replace(
                  '<circle',
                  '<circle stroke-dasharray="5 6"',
                )) +
            figure(types[i], x, y, ok ? 114 : 63) +
            hit(i + 3, '树上' + symbolNames[types[i]], x, y, 113)
          );
        }) +
        each(3, (i) =>
          a.selected.includes(order[i])
            ? star(710, 60 + i * 121, 1.5)
            : piece(
                i,
                types[order[i]],
                710,
                60 + i * 121,
                103,
                '拿起' + symbolNames[types[order[i]]],
                a.first === order[i],
                120,
              ),
        ),
    },
  );
}
function letter(title, actor, code, phrase, meaning, story, aside, game) {
  const keys = Array.from(new Set(code + 'AERSTIOLNDH'))
    .slice(0, 9)
    .sort()
    .join('');
  return {
    title,
    actor,
    code,
    keys,
    phrase,
    meaning,
    story,
    aside,
    sender: pieces[actor],
    pending: game.instruction,
    ...game,
  };
}
const spring = [
  letter(
    '第一点绿',
    7,
    'ONE',
    'one sprout',
    '一株幼苗',
    '花房的信箱里躺着一只小花盆。兔子拨开落叶，发现一株幼苗。叶尖别着一张纸条。\n“能替我找个大一点的家吗？”',
    '两片叶子底下有一只棕色花盆。',
    gather(
      sprout,
      [leaf, flower, leaf, flower, leaf, sprout, leaf, flower],
      '从花叶里找出唯一的一盆幼苗',
      '找一找有花盆的那一株。',
    ),
  ),
  letter(
    '春雨叮咚',
    1,
    'SMALL',
    'a small drop',
    '小雨滴',
    '窗外下雨了。松鼠用核桃壳接住一颗小雨滴，递给幼苗。\n“慢慢喝，剩下的我替你存着。”',
    '最小的一颗，刚好装满半个核桃壳。',
    sizes(drop, [2, 0, 3, 1], true),
  ),
  letter(
    '种子来信',
    3,
    'SEED',
    'a seed',
    '一粒种子',
    '刺猬翻出寄件簿。原来上个月，风送来了一粒种子。它在信箱里等了整整三十天，才等到这场雨。',
    '我在土里埋了三张小纸条，记着要浇几次水。',
    water(),
  ),
  letter(
    '叶子邮票',
    2,
    'MADE',
    'made a map',
    '画了一张地图',
    '狐狸把两片相同的叶子夹在一起，画了一张地图。沿着叶脉走，就能到达林间最大的空地。',
    '把相同的图案放在一起，叶脉就连起来啦。',
    matching([flower, leaf, drop, drop, flower, leaf]),
  ),
  letter(
    '迎着晨光',
    6,
    'THE',
    'the sun',
    '那轮太阳',
    '熊妈妈拉开窗帘，指着那轮太阳。小苗转了个身，叶片全朝着暖洋洋的方向。',
    '叶尖和左边的样品一样朝上，就能接住阳光。',
    turn(leaf, [3, 2, 3]),
  ),
  letter(
    '林间小径',
    5,
    'FOREST',
    'the forest',
    '森林',
    '海獭撑着小木筏，把花盆送到森林边。叶子地图上标着五个路口，每走一段，泥土就香一点。',
    '叶片上的数字是路标。',
    lace(leaf, [
      [226, 235],
      [338, 104],
      [474, 223],
      [610, 103],
      [730, 232],
    ]),
  ),
  letter(
    '花开的信',
    7,
    'BLOOM',
    'in bloom',
    '开花了',
    '第二天清早，整片林子都开花了。兔子发现每一朵花心里都有一封小小的信。\n“谢谢你，这个家正合适。”',
    '花环还缺一朵粉色小花。',
    bouquet(),
  ),
];
const summer = [
  letter(
    '草间微光',
    8,
    'TINY',
    'a tiny light',
    '一点微光',
    '小黄鸭追着一点微光钻进芦苇丛。等它回过头，水面上只剩自己的影子。\n“妈妈？你在哪儿？”',
    '仔细看，睡莲旁边有小星星。',
    glade(),
  ),
  letter(
    '萤火点点',
    3,
    'LIGHTS',
    'four lights',
    '四盏小灯',
    '刺猬把空玻璃罐放在岸边，四盏小灯从草丛里飞了出来。\n“别关上盖子，我们要给它带路！”',
    '它们背上的光跟星星一样暖。',
    countLights(),
  ),
  letter(
    '光的小路',
    1,
    'LED',
    'led the way',
    '带路',
    '松鼠把灯笼挂到树上，给萤火虫当路标。萤火虫在前面带路，鸭子跟着光游进小河。',
    '把五个亮点串起来，就能找到小河。',
    lace(bug, [
      [227, 100],
      [349, 240],
      [481, 104],
      [616, 241],
      [731, 102],
    ]),
  ),
  letter(
    '水中月',
    4,
    'THE',
    'the moon',
    '那弯月亮',
    '小蓝鲸打了一个喷嚏，把那弯月亮吹成满河碎银。水面重新平静时，岸边多了一串脚印。',
    '上面是什么，水里就该映出什么。',
    pond(),
  ),
  letter(
    '迷路的脚印',
    2,
    'LOST',
    'got lost',
    '迷路了',
    '狐狸蹲下闻了闻。\n“这串脚印绕了三圈，看来还有谁也迷路了。”\n小黄鸭认出那是妈妈找它时留下的。',
    '跟着粉色睡莲，别踩到单独的叶子。',
    crossingPads(),
  ),
  letter(
    '羽毛便笺',
    5,
    'DUCK',
    'a duck',
    '一只鸭子',
    '海獭捡到一片黄羽毛，上面写着小黄鸭的名字。\n“刚才有一只鸭子在找你，把这封信送去挂爱心的那家。”',
    '找信封和小屋上一样的印记。',
    nest(),
  ),
  letter(
    '窗前灯火',
    8,
    'HOME',
    'at home',
    '在家里',
    '妈妈就在家里等着。小黄鸭扑进她的翅膀下。四只萤火虫悄悄落在窗框上，整晚都没舍得关灯。',
    '把窗边的星星和萤火虫都各自配成对吧。',
    matching([bug, 6, 2, 6, 2, bug]),
  ),
];
const winter = [
  letter(
    '初雪铃声',
    9,
    'FIVE',
    'five bells',
    '五只铃铛',
    '初雪这天，小企鹅在邮局门口捡到了五只铃铛。摇一摇，竟然一声都没有。铃绳上还挂着一片雪花。',
    '亮闪闪的金色小铃铛，一共有五只。',
    gather(
      bell,
      [bell, flake, bell, mitten, bell, bell, flake, bell],
      '找出雪地里的五只铃铛',
      '找金色的铃铛。',
    ),
  ),
  letter(
    '大钟小钟',
    1,
    'BELLS',
    'silent bells',
    '安静的铃铛',
    '松鼠把安静的铃铛排成一列。最大的那只吐出一张纸条。\n“只有雪人记得我们的歌。”',
    '从个头最大的开始。',
    sizes(bell, [1, 3, 0, 2], false),
  ),
  letter(
    '雪人邮差',
    6,
    'MADE',
    'made a snowman',
    '堆了个雪人',
    '熊妈妈和小企鹅堆了个雪人，替他戴上手套。雪人睁开眼，指着远处的松林。\n“我的乐谱飞走了。”',
    '照着光圈里的图案，给雪人打扮一下。',
    snowman(),
  ),
  letter(
    '风的方向',
    2,
    'THE',
    'the wind',
    '那阵风',
    '狐狸记得那阵风，把纸页吹得满天都是。它翻过晾衣绳上冻硬的小手套，找到一行模糊的音符。',
    '让三只手套的拇指都朝右。',
    turn(mitten, [2, 3, 2]),
  ),
  letter(
    '雪花乐谱',
    3,
    'SNOW',
    'in the snow',
    '在雪地里',
    '刺猬在雪地里找到了另外半张乐谱。两张纸拼在一起，雪花、铃铛和手套排成了整齐的一行。',
    '找找上下两排里相同的图案。',
    matching([flake, bell, mitten, mitten, bell, flake]),
  ),
  letter(
    '小小合唱',
    7,
    'SING',
    'sing together',
    '一起唱歌',
    '兔子清了清嗓子，邀大家一起唱歌。第一声还有点走调，第二声刚落，铃铛竟轻轻地应了一声。',
    '上面的小图案就是乐谱。看着敲，慢慢来。',
    chime(),
  ),
  letter(
    '又一场雪',
    9,
    'AGAIN',
    'once again',
    '再一次',
    '五只铃铛挂回树梢。小企鹅把手套送给雪人，雪花再一次飘了下来。\n这回，每一片雪落地都有声音。',
    '先拿起右边的装饰，再放到树上。',
    workshop(),
  ),
];
const chapters = [
  {
    name: '海岸来信',
    title: '回家的路',
    hero: 2,
    blurb: '一封没有地址的求助信',
    translation: '一只红狐狸带着四只小熊回了家。',
    levels,
  },
  {
    name: '春芽花房',
    title: '一座森林的花',
    hero: 7,
    blurb: '给一粒种子找个新家',
    translation: '一粒小小的种子让整座森林开了花。',
    levels: spring,
  },
  {
    name: '夏夜流萤',
    title: '一盏不灭的灯',
    hero: 8,
    blurb: '萤火虫照亮小鸭的归途',
    translation: '点点微光把迷路的小鸭带回了家。',
    levels: summer,
  },
  {
    name: '雪铃小镇',
    title: '雪又唱歌了',
    hero: 9,
    blurb: '找回雪人遗失的乐谱',
    translation: '五只铃铛让雪花再一次唱起了歌。',
    levels: winter,
  },
].map((c) => ({ ...c, sentence: c.levels.map((l) => l.code).join(' ') + '.' }));
