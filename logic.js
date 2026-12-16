// Each challenge is a small state graph. A move returns a new position or an explanation.
// Plan lengths count taps, including selections. Gold is optional and never gates a letter.
const makeChallenge = (() => {
  const same = (a, b) => a.join() == b.join(),
    set = (a, i, v) => a.map((n, j) => (i === j ? v : n));
  const swap = (a, i, j) => set(set(a, i, a[j]), j, a[i]);
  const names = (a) => a.map((x) => symbolNames[x]);
  const digits = (seq) => seq.map((x) => x + 1).join(' → ');
  const steps = (seq, labels) => seq.map((x) => labels[x]).join(' → ');
  const pointName = (i) => '第' + (Math.floor(i / 4) + 1) + '排第' + ((i % 4) + 1) + '个';
  const flip = (v, n = 4) => v.map((i) => Math.floor(i / n) * n + n - 1 - (i % n));
  const slot = (x, y, r = 44, on = false) =>
    disc(x, y, r, on ? '#b96829' : '#3d2317', on ? '#fff0ae' : '#a87951', 4) +
    seam(disc(x, y, r - 8, 'none', on ? '#fff2d6' : '#cb9560', 2));
  const numberTag = (x, y, n, on = false, r = 33) => slot(x, y, r, on) + label(x, y, n, r * 1.14);
  const posX = (i, n) => boardX(i, n, 674);
  const grid = (i, w = 4, gap = 153, dy = 138) => [
    480 + ((i % w) - (w - 1) / 2) * gap,
    94 + Math.floor(i / w) * dy,
  ];
  const bed = () => mat(2, 480, 230, 737, 456);
  const icon = (id, x, y, r) => figure(id, x, y, r);
  const shine = (x, y, r) => lightPool(x, y, r) + disc(x, y, r * 0.65, 'none', '#ffda70', 5);
  function shortest(p) {
    const q = [[p.initial, []]],
      seen = new Set([p.initial.join()]);
    for (let n = 0; n < q.length; n++) {
      const [v, route] = q[n];
      for (let i = 0; i < p.count; i++) {
        const w = p.move(v, i);
        if (!Array.isArray(w) || seen.has(w.join())) continue;
        const path = route.concat(i);
        if (p.won(w)) return path;
        seen.add(w.join());
        q.push([w, path]);
      }
    }
    throw Error(p.rule);
  }
  function challenge(c, n, variant = 0) {
    const base = chapters[c].levels[n],
      p = paths[c][n](variant, base),
      plan = p.plan || shortest(p);
    const hints = [
      p.hint,
      p.second ||
        '试着先走这几步。' + (p.describe || digits)(plan.slice(0, Math.ceil(plan.length / 3))),
      '重置后按这条路线试试。' + (p.describe || digits)(plan) + '。',
    ];
    return {
      title: base.title,
      code: base.code,
      sender: base.sender,
      actor: base.actor ?? n,
      logic: true,
      layout: p.layout,
      aside: p.aside || p.hint,
      plan,
      hints,
      goal: p.par || plan.length,
      detail: p.detail,
      keys: base.keys,
      init: () => ({ v: p.initial, note: '', steps: 0 }),
      solved: (a) => p.won(a.v),
      tap(a, i) {
        if (p.won(a.v)) return;
        const w = p.move(a.v, i);
        a.note = typeof w === 'string' ? w : '';
        if (!Array.isArray(w) || same(a.v, w)) return;
        a.v = w;
        a.steps++;
      },
      prompt: (a) => (p.won(a.v) ? '读出纽扣上的单词，用下方木键拼出来' : a.note || p.rule),
      draw(a) {
        const won = p.won(a.v),
          art = p.paint(a.v, won);
        return won ? pos(480, 0, pos(-480, 0, art), 0, 0.75) + ribbon(base, true) : art;
      },
      sound: p.sound,
    };
  }
  // First night. Each perch carries two half patches. Neighbouring birds trade perches.
  function postBirds(k) {
    const initial = [
      [2, 0, 3, 1],
      [1, 3, 2, 0],
      [3, 1, 0, 2],
    ][k];
    const badges = [
        [2, 7, 6],
        [7, 6, 2],
        [6, 2, 7],
      ][k],
      bird = [0, 1, 2, 3].map((i) => (i + k) % 4);
    const half = (id, x, side) =>
      id === undefined
        ? ''
        : pos(x, 0, '<g clip-path="url(#' + side + ')">' + icon(id, 0, 0, 95) + '</g>');
    return {
      initial,
      layout: 'flock',
      count: 3,
      rule: '交换相邻夜鸟，把三枚分开的图案拼完整',
      detail: () => '点夜鸟下方的双箭头，让它们交换位置',
      hint: '两端各有一只夜鸟只带着半枚图案。空白的那一侧应该朝外。',
      describe: (r) => '从左数，依次点第 ' + digits(r) + ' 个双箭头',
      won: (v) => same(v, [0, 1, 2, 3]),
      move: (v, i) => swap(v, i, i + 1),
      paint: (v) =>
        mat(2, 480, 249, 736, 182) +
        each(4, (i) => {
          const x = 213 + 178 * i,
            id = v[i];
          return (
            '<g data-piece="' +
            id +
            '" data-stride="178">' +
            pos(
              x,
              218,
              shadow(0.63) +
                '<g class="owl-pose" style="--i:' +
                i +
                '">' +
                puppet(bird[id], 164) +
                '</g>',
            ) +
            pos(
              x,
              276,
              box(-88, -47, 176, 94, 8, '#562e1c', '#ce9858') +
                half(badges[id - 1], -89, 'right') +
                half(badges[id], 89, 'left'),
            ) +
            '</g>'
          );
        }) +
        each(3, (i) => {
          const x = 302 + 178 * i;
          return (
            slot(x, 393, 48) +
            path('M-24 -9H22L10 -21M24 9H-22L-10 21', ivory, 6).replace(
              '<path',
              '<path transform="translate(' + x + ' 393)"',
            ) +
            hit(i, '交换第' + (i + 1) + '和第' + (i + 2) + '只夜鸟', x, 393, 146, 118)
          );
        }),
    };
  }
  // Linear and branching chains use the same reversible light rule.
  function toggle(target, groups, choices, k) {
    const move = (v, i) => v.map((x, j) => (groups[i].includes(j) ? 1 - x : x));
    return {
      initial: choices[k].reduce(move, target),
      move,
      won: (v) => same(v, target),
      count: groups.length,
    };
  }
  function lights(k) {
    const p = toggle(
      lanternPattern,
      range(5).map((i) => [i - 1, i, i + 1]),
      [
        [0, 2, 3],
        [0, 1, 2],
        [0, 2, 4],
      ],
      k,
    );
    return {
      ...p,
      rule: '让星灯亮，月灯暗',
      detail: () => '每盏灯都会连着左右相邻的灯一起翻转',
      hint: '最左边的灯只受前两盏控制。同一盏点两次会抵消。',
      second: '先决定要不要点第一盏。接着从左往右，只用右邻去修正上一盏。',
      describe: (r) => '从左往右数，依次点 ' + digits(r) + ' 号灯',
      paint: (v) =>
        pos(480, 56, pos(-480, 0, lamps.draw.call({ code: 'RED', hideCode: true }, v)), 0, 0.75),
    };
  }
  function trailMap(k, kind) {
    // Paths are also the level data. Reflection preserves solvability.
    const base = [
      [0, 4, 8, 9, 5, 1, 2, 3, 7, 6, 10, 11],
      [4, 0, 1, 5, 9, 10, 6, 2, 3, 7, 11],
      [0, 1, 2, 3, 7, 11, 10, 6, 5, 9, 8, 4],
    ][kind];
    const path = k === 1 ? flip(base) : k === 2 ? base.map((i) => 11 - i) : base;
    const end = path.at(-1),
      checks = kind ? [path[3], path[7]] : [],
      id = [2, leaf, pad][kind];
    const won = (v) => v.length === path.length && v.at(-1) === end;
    return {
      initial: [path[0]],
      plan: path.slice(1),
      won,
      rule: [
        '一笔走遍所有脚印，最后抵达爱心',
        '走遍每片叶子，按 1、2 的顺序经过路标',
        '从小鸭出发，走遍睡莲，再抵达爱心',
      ][kind],
      detail: (v) =>
        '只能上下左右走，每格一次' +
        (kind ? '，先过 1 再过 2' : '') +
        '　' +
        v.length +
        ' / ' +
        path.length,
      hint: '先看终点附近，给最后一步留一条路。走进死角可以撤回。',
      second: '第一步走到' + pointName(path[1]) + '。边角只有两条路，尽量别把它们分隔开。',
      describe: (r) =>
        '从起点依次走 ' +
        r
          .map((j, i) => ({ 1: '右', '-1': '左', 4: '下', '-4': '上' })[j - (i ? r[i - 1] : path[0])])
          .join('、'),
      move(v, i) {
        const at = v.at(-1);
        if (v.includes(i)) return '这格走过了，可以撤回上一步';
        if (Math.abs((i % 4) - (at % 4)) + Math.abs(Math.floor(i / 4) - Math.floor(at / 4)) !== 1)
          return '只能走到相邻的一格，不能斜走';
        if (i === end && v.length !== path.length - 1) return '爱心要留到最后一步';
        if (checks.length && i === checks[1] && !v.includes(checks[0])) return '要先经过路标 1';
        return v.concat(i);
      },
      paint: (v) =>
        bed() +
        thread(v.map((i, j) => (j ? 'L' : 'M') + grid(i).join(' ')).join(' '), '#ffcb5e', 15) +
        each(12, (i) => {
          if (!path.includes(i)) return '';
          const [x, y] = grid(i),
            at = i === v.at(-1);
          const token =
            i === end
              ? icon(7, x, y, 97)
              : kind
                ? icon(id, x, y, 102)
                : pos(
                    x,
                    y,
                    disc(0, 11, 20, ivory) +
                      each(3, (j) => disc(23 * (j - 1), -15 - (j % 2) * 10, 10, ivory)),
                  );
          return (
            (at ? shine(x, y, 89) : '') +
            (at && kind === 2
              ? pos(x, y + 47, felt(pals, poses[8][1], 102))
              : v.includes(i) && !at
                ? icon(8, x, y, 53)
                : token) +
            (checks.includes(i) && !v.includes(i) ? numberTag(x, y, checks.indexOf(i) + 1) : '') +
            hit(i, pointName(i) + (at ? '，当前位置' : i === end ? '，终点' : ''), x, y, 132, 132)
          );
        }),
    };
  }
  function starWheel(k) {
    const move = (v, i) => v.map((x, j) => mod(x + (i === j ? 1 : i + 1 === j ? -1 : 0), 8));
    const target = [0, 2, 4],
      r = [
        [2, 1, 3],
        [1, 3, 2],
        [3, 2, 2],
      ][k];
    return {
      initial: r.map((x, i) => mod(target[i] - x + (r[i - 1] || 0), 8)),
      count: 3,
      move,
      won: (v) => same(v, target),
      rule: '接通星星到月亮的三段金线',
      detail: () => '每圈顺时针转一格，紧邻的内圈会倒转一格',
      hint: '先把外圈的线头对准顶部的星星。内圈不会影响外圈。',
      second: '由外到内，依次把线贴到浅色虚线上。接好的圈仍然可以转动。',
      describe: (r) => steps(r, ['外', '中', '内']),
      paint: (v) => pos(480, 0, pos(-480, 0, orbit.draw.call({ code: 'LED' }, v)), 0, 0.94),
    };
  }
  function echoes(k, winter) {
    const ids = winter ? [flake, 7, 2] : [3, 4, 5],
      seqs = winter
        ? [
            [0, 2, 1, 1, 0],
            [1, 2, 0, 1, 2],
            [2, 0, 1, 0, 2],
          ]
        : [
            [2, 1, 2, 0, 1],
            [1, 0, 0, 2, 1],
            [2, 0, 1, 1, 2],
          ];
    const seq = seqs[k],
      plan = seq
        .slice()
        .reverse()
        .map((i) => (winter ? 2 - i : i));
    const name = names(ids);
    return {
      initial: [],
      plan,
      won: (v) => same(v, plan),
      sound: (i) => [0, 5, 9][i],
      rule: winter ? '倒着演奏，还要对调雪花和星星' : '从右往左，敲出鲸歌的回声',
      detail: (v) =>
        v.length === 5
          ? '音符没有对上，再点一次开始新一轮'
          : winter
            ? '爱心不变，星星和雪花互换。奏完五音再核对'
            : '下排记录你的演奏。奏完五音再核对',
      hint: '先看乐谱最右端，想象自己是从另一头游回来的。',
      second: '前两声是' + steps(plan.slice(0, 2), name) + '。按错可撤回。',
      describe: (r) => steps(r, name),
      move: (v, i) => (v.length === 5 ? [] : v).concat(i),
      paint: (v) =>
        mat(2, 480, 127, 728, 250) +
        each(5, (i) => {
          const x = posX(i, 5);
          return (
            icon(ids[seq[i]], x, 78, 92) +
            (i < v.length ? icon(ids[v[i]], x, 183, 77) : slot(x, 183, 31))
          );
        }) +
        each(3, (i) => {
          const x = posX(i, 3);
          return (
            piece(i, winter ? bell : ids[i], x, 355, 186, name[i], false, 202) +
            (winter ? icon(ids[i], x, 374, 70) : '')
          );
        }),
    };
  }
  function mirrors(k) {
    const target = [0, 1, 0, 1, 0, 0],
      plan = [
        [0, 1, 3, 5],
        [0, 2, 4, 5],
        [1, 2, 3, 4, 5],
      ][k];
    return {
      initial: target.map((x, i) => (plan.includes(i) ? 1 - x : x)),
      plan,
      move: (v, i) => set(v, i, 1 - v[i]),
      won: (v) => trace(v).lit,
      rule: '让星光依次经过六面镜子，照亮灯塔',
      detail: () => '轻点镜子改方向。光线从左边的星星出发',
      hint: '从第一个折角追着光走。光路应该先往上，再折向左边。',
      second: '绕到左下角，再从右下方折向上。也可以从灯塔倒推。',
      describe: (r) =>
        '翻转这些镜子。' + steps(r, ['中右', '上排靠右', '上排靠左', '左下', '右下', '灯塔旁']),
      paint: (v) => pos(480, 0, pos(-480, 0, beam.draw.call({ all: true }, v)), 0, 0.94),
    };
  }
  function bridge(k) {
    const cost = [
        [1, 2, 5, 8],
        [1, 3, 6, 10],
        [2, 3, 8, 11],
      ][k],
      limit = cost[0] + 3 * cost[1] + cost[3];
    const plan = [0, 1, 4, 0, 4, 2, 3, 4, 1, 4, 0, 1, 4];
    return {
      initial: [0, 0, 0, 0],
      plan,
      layout: 'bridge',
      won: ([bank]) => bank === 15,
      rule: '带灯过桥，最多两只同行，耗油按较大数算',
      detail: ([, side, pick, total]) =>
        '灯油 ' +
        (limit - total) +
        ' / ' +
        limit +
        '　' +
        (side ? '从上面送灯回来' : '从下面出发') +
        '，选熊后点灯' +
        (pick ? '（已选 ' + cost.filter((_, i) => (pick >> i) & 1).join('、') + '）' : ''),
      hint: '灯必须由小熊带回来。想办法让最费油的两只只走一次，而且一起走。',
      second: '先送最省油的两只过桥，让最小的带灯回来。现在对岸还有一只可以送灯。',
      describe: () =>
        '按胸前数字选，选好每组点灯。' +
        [[0, 1], [0], [2, 3], [1], [0, 1]].map((r) => r.map((i) => cost[i]).join(' 和 ')).join(' → '),
      move([bank, side, pick, total], i) {
        if (i < 4) {
          if (((bank >> i) & 1) !== side) return '只能选和灯在同一岸的小熊';
          const b = pick ^ (1 << i);
          if (range(4).filter((j) => (b >> j) & 1).length > 2) return '桥上一次最多两只';
          return [bank, side, b, total];
        }
        if (!pick) return '先选一只或两只小熊带灯';
        const used = Math.max(...cost.filter((_, j) => (pick >> j) & 1));
        if (used + total > limit) return '灯油不够，试试撤回或重新规划';
        return [bank ^ pick, 1 - side, 0, total + used];
      },
      paint: ([bank, side, pick, total], won) =>
        pos(
          480,
          220,
          mat(3, 0, 0, 740, 113) +
            each(4, (i) => {
              const x = (i - 1.5) * 165,
                top = (bank >> i) & 1,
                y = top ? -64 : 206,
                selected = (pick >> i) & 1;
              return pos(
                x,
                y,
                (selected ? shine(0, -57, 99) : '') +
                  shadow(0.53) +
                  pos(0, selected ? -10 : 0, felt(cubs, bearPatches[i], 140)) +
                  numberTag(0, -17, cost[i], selected, 32) +
                  hit(
                    i,
                    cost[i] + '号小熊，' + (top ? '上岸' : '下岸') + (selected ? '已选' : ''),
                    0,
                    -68,
                    158,
                    158,
                  ),
              );
            }) +
            icon(1, 0, 0, 113) +
            label(-106, 0, side ? '↓' : '↑', 54) +
            numberTag(108, 0, limit - total, true, 41) +
            hit(4, '提灯过桥', 0, 0, 165, 110),
        ),
    };
  }
  // Place tokens so the counts on both edges agree. Some cells are already occupied.
  function allotment(k, winter) {
    const goal = winter ? [0, 2, 5, 7, 10] : [1, 3, 4, 10],
      blocked = winter ? [3, 4, 8, 11] : [0, 2, 7, 9, 11];
    const transform = (xs) => (k === 0 ? xs : k === 1 ? flip(xs) : xs.map((i) => 11 - i));
    const plan = transform(goal),
      wall = transform(blocked),
      id = winter ? bell : sprout;
    const line = (i, j) => (j < 4 ? i % 4 === j : Math.floor(i / 4) === j - 4);
    const need = range(7).map((j) => plan.filter((i) => line(i, j)).length);
    const sum = (v, j) => v.filter((x, i) => x && line(i, j)).length;
    const xy = (i) => [298 + 132 * (i % 4), 152 + 118 * Math.floor(i / 4)];
    return {
      initial: Array(12).fill(0),
      plan,
      won: (v) => need.every((x, j) => sum(v, j) === x),
      rule: winter ? '放好五只铃铛，满足每行每列的数字' : '种下四株幼苗，满足每行每列的数字',
      detail: (v) =>
        (winter ? '雪花' : '小花') +
        '占了位置。点空格放入，再点取回　' +
        v.filter(Boolean).length +
        ' / ' +
        plan.length,
      hint: '先看剩余空位恰好等于数字的那一排。数字指的是整行或整列的总数。',
      second: '满足的数字会变成金色。同一枚' + symbolNames[id] + '同时算进所在的行和列。',
      describe: (r) => '填入' + r.map(pointName).join('、'),
      move: (v, i) => (wall.includes(i) ? '这里已经被占住了' : set(v, i, 1 - v[i])),
      paint: (v) =>
        bed() +
        each(7, (j) =>
          numberTag(
            j < 4 ? xy(j)[0] : 168,
            j < 4 ? 51 : xy((j - 4) * 4)[1],
            need[j],
            need[j] === sum(v, j),
            35,
          ),
        ) +
        each(12, (i) => {
          const [x, y] = xy(i);
          return wall.includes(i)
            ? icon(winter ? flake : flower, x, y, 79)
            : (v[i] ? icon(id, x, y, 102) : slot(x, y, 48)) +
                hit(i, pointName(i) + (v[i] ? '已放入' : '空位'), x, y, 122, 114);
        }),
    };
  }
  // Pair actions on the same controls. Keep the selection visible between taps.
  function pairs(p) {
    const { initial, apply, won } = p;
    return {
      ...p,
      initial: initial.concat(-1),
      won: (v) => won(v.slice(0, -1)),
      move(v, j) {
        const i = v.at(-1),
          pieces = v.slice(0, -1);
        if (i < 0) return p.empty?.(pieces, j) || pieces.concat(j);
        if (j === i) return pieces.concat(-1);
        const next = apply(pieces, i, j);
        return typeof next === 'string' ? next : next.concat(-1);
      },
    };
  }
  function pitchers(k) {
    const cap = [
        [8, 5, 3],
        [10, 7, 3],
        [8, 3, 5],
      ][k],
      half = cap[0] / 2;
    return pairs({
      initial: [cap[0], 0, 0],
      count: 3,
      won: (v) => v.filter((x) => x === half).length === 2,
      empty: (v, j) => (v[j] === 0 ? '先选有水的罐子' : ''),
      rule: '平分雨水，让两个罐子各有 ' + half + ' 滴',
      detail: (v) =>
        (v[3] < 0 ? '先点水源，再点接水的罐子' : '选好了水源，再点接水的罐子') + '。倒满或倒空才停',
      hint: '水位数字是现有水量和容量。把最小的罐子当成量杯。',
      second: '第一步，从大罐倒满容量为 ' + Math.max(...cap.slice(1)) + ' 的罐子，然后用它倒满小罐。',
      describe: (r) =>
        '按容量选罐，依次倒水。' +
        r.flatMap((x, i) => (i % 2 ? [] : [cap[x] + '→' + cap[r[i + 1]]])).join('，'),
      apply(v, i, j) {
        const delta = Math.min(v[i], cap[j] - v[j]);
        return delta ? set(set(v, i, v[i] - delta), j, v[j] + delta) : '这个罐子已经满了';
      },
      paint: (v) =>
        fleeceDefs +
        each(3, (i) => {
          const x = posX(i, 3),
            h = cap[i] * 26 + 40,
            water = v[i] * 26;
          return pos(
            x,
            357,
            (v[3] === i ? shine(0, -h / 2, 155) : '') +
              shadow(0.87) +
              plush(
                box(-83, -h, 166, h, 22, '#562e19', '#f7c688', 5) +
                  box(-71, -water - 12, 142, water, 13, '#5cadbc', 'none'),
              ) +
              seam(box(-76, -h + 7, 152, h - 14, 17, 'none', '#edbf8e', 2)) +
              each(cap[i], (j) => path('M-69 ' + (-12 - 26 * j) + 'h19', ivory, 3)) +
              thread('M-81 ' + (-h + 8) + 'h162', '#dfa16b', 19) +
              icon(drop, 7, -h / 2, 79) +
              box(-77, 12, 154, 62, 25, v[3] === i ? '#aa571c' : '#4c2715', gold) +
              label(0, 42, v[i] + ' / ' + cap[i], 40) +
              hit(i, '水罐 ' + (i + 1) + '，' + v[i] + ' 滴，容量 ' + cap[i], 0, -142, 204, 438),
          );
        }),
    });
  }
  function watering(k) {
    const plan = [
      [0, 0, 1, 2, 3],
      [0, 1, 2, 2, 3, 3],
      [0, 1, 1, 1, 2, 3, 3],
    ][k];
    const target = range(4).map((i) => plan.filter((j) => i === j || (j + 1) % 4 === i).length);
    return {
      initial: [0, 0, 0, 0],
      plan,
      won: (v) => same(v, target),
      rule: '把四盆花浇到指定滴数，不能多浇',
      detail: () => '一滴水同时浇这一盆和右邻。最右边会浇到第一盆',
      hint: '看每盆上方还差几滴。相邻两盆都缺水时，才可以继续浇。',
      second: '先想最少的一盆要把水分给谁，再处理剩下的。数字归零就开花。',
      describe: (r) => '从左往右数，依次点 ' + digits(r) + ' 号花盆',
      move(v, i) {
        const w = v.map((x, j) => x + Number(j === i || j === (i + 1) % 4));
        return w.some((x, j) => x > target[j]) ? '有一盆会溢出来。可以撤回，换一边浇' : w;
      },
      paint: (v) =>
        each(4, (i) => {
          const x = posX(i, 4),
            n = target[i] - v[i];
          return pos(
            x,
            0,
            shadowAt(339) +
              icon(sprout, 0, 265, 161) +
              (n ? icon(drop, 0, 135, 79) : icon(flower, 0, 167, 123)) +
              numberTag(0, 53, n, !n) +
              label(0, 399, i === 3 ? '↪ 1' : '→', 47) +
              hit(i, '花盆 ' + (i + 1) + '，还差 ' + n + ' 滴', 0, 231, 165, 434),
          );
        }),
    };
  }
  const shadowAt = (y) => pos(0, y, shadow(0.65));
  function memory(k) {
    const ids = [leaf, flower, drop, sprout],
      layout = [
        [2, 1, 3, 3, 0, 2, 0, 1],
        [3, 1, 2, 0, 2, 3, 1, 0],
        [0, 3, 2, 1, 3, 1, 0, 2],
      ][k],
      plan = range(4).flatMap((j) => [layout.indexOf(j), layout.lastIndexOf(j)]);
    return {
      initial: [0, -1, -1],
      plan,
      par: 14,
      won: (v) => v[0] === 255,
      rule: '翻开缝章，凭记忆找出四对相同的邮票',
      detail: ([, a, b]) =>
        b >= 0
          ? '记住这一对，点下一张时会盖回去'
          : a >= 0
            ? '再翻开一张试试'
            : '每次最多翻两张，配对成功会保留',
      hint: '从一个角落开始。每次先翻没看过的，再找记得位置的同伴。',
      second:
        '把上排当作 1 到 4，下排当作 5 到 8。先试第 ' +
        (plan[0] + 1) +
        ' 和第 ' +
        (plan[1] + 1) +
        ' 张。',
      describe: (r) => '先数上排再数下排，依次翻开 ' + digits(r),
      move([mask, a, b], i) {
        if ((mask >> i) & 1) return '这对已经找到了';
        if (b >= 0 || a < 0) return [mask, i, -1];
        if (a === i) return '再翻一张不同的';
        return layout[a] === layout[i] ? [mask | (1 << a) | (1 << i), -1, -1] : [mask, a, i];
      },
      paint: ([mask, a, b]) =>
        bed() +
        each(8, (i) => {
          const x = posX(i % 4, 4),
            y = i < 4 ? 128 : 327,
            done = (mask >> i) & 1,
            up = done || i === a || i === b;
          return (
            (done ? lightPool(x, y, 100) : '') +
            (up ? icon(ids[layout[i]], x, y, 139) : patchLetter(x, y, '?', 141)) +
            hit(i, '第' + (i + 1) + '张' + (up ? symbolNames[ids[layout[i]]] : '背面'), x, y, 162, 181)
          );
        }),
    };
  }
  function weathervanes(k, winter) {
    const groups = winter
      ? [
          [0, 2],
          [0, 1, 3],
          [1, 2],
          [2, 3],
        ]
      : [[0, 1], [1, 2], [2, 3], [3]];
    const turns = (i, j) => Number(groups[i].includes(j)),
      move = (v, i) => v.map((a, j) => (a + turns(i, j)) % 4);
    const plan = [
        [0, 0, 1, 2, 3],
        [0, 1, 1, 2, 2, 3],
        [0, 1, 2, 2, 3, 3, 3],
      ][k],
      id = winter ? mitten : leaf;
    return {
      initial: range(4).map((j) => mod(-plan.reduce((t, i) => t + turns(i, j), 0), 4)),
      count: 4,
      move,
      won: (v) => v.every((x) => !x),
      rule: winter ? '让四只手套的指尖全部朝上' : '把四片叶子的叶尖都转向上方',
      detail: () => '下方数字表示一起转动的编号，每次顺时针转 90°',
      hint: winter ? '先试试哪两只手套会一起转。一圈是四步。' : '从左往右调整。最右边只会转动自己。',
      second: '小号数字是编号，下方的数字串写着点它会转动哪几件。第一步不妨试试 1 号。',
      describe: (r) => '依次转动 ' + digits(r) + ' 号',
      paint: (v) =>
        bed() +
        each(4, (i) => {
          const x = posX(i, 4);
          return (
            numberTag(x, 79, i + 1, !v[i]) +
            pos(x, 223, icon(id, 0, 0, 144), v[i] * 90) +
            box(x - 72, 333, 144, 62, 23, '#592d1a', brass) +
            label(x, 366, groups[i].map((j) => j + 1).join('·'), 36) +
            hit(i, '转动' + groups[i].map((j) => j + 1).join('和') + '号', x, 220, 165, 406)
          );
        }),
    };
  }
  function wreath(k) {
    const move = (v, i) => swap(v, i, (i + 1) % 8);
    const loc = (i, r) => [
      480 + r * Math.sin((i * Math.PI) / 4),
      230 - Math.min(r, 202) * Math.cos((i * Math.PI) / 4),
    ];
    return {
      initial: [
        [0, 0, 0, 0, 1, 1, 1, 1],
        [1, 0, 0, 0, 0, 1, 1, 1],
        [1, 1, 1, 0, 0, 0, 0, 1],
      ][k].map((x) => (x ? flower : leaf)),
      count: 8,
      move,
      won: (v) => v.every((x, i) => x !== v[(i + 1) % 8]),
      rule: '让花和叶沿着花环交替排列',
      detail: () => '点编号纽扣，交换两侧的花和叶',
      hint: '从一簇同色中间想办法送出一枚。最上面可以放花，也可以放叶。',
      second: '先点花与叶交界的纽扣。环的左右两边都可以交换。',
      describe: (r) => '依次点纽扣 ' + digits(r),
      paint: (v) =>
        disc(480, 228, 164, 'none', '#754420', 23) +
        seam(disc(480, 228, 164, 'none', gold, 6)) +
        each(8, (i) => {
          const [x, y] = loc(i, 163),
            [bx, by] = loc(i + 0.5, 252);
          return (
            icon(v[i], x, y, 112) +
            numberTag(bx, by, i + 1, false, 37) +
            hit(i, '纽扣 ' + (i + 1), bx, by, 106)
          );
        }),
    };
  }
  // The tree's threads define its neighbours. The pond uses a rectangular grid.
  function glow(k, tree) {
    const branch = [
      [1, 2],
      [0, 3, 4],
      [0, 5, 6],
      [1, 7],
      [1, 7, 8],
      [2, 8, 9],
      [2, 9],
      [3, 4],
      [4, 5],
      [5, 6],
    ];
    const groups = range(tree ? 10 : 9).map((i) =>
      tree
        ? [i, ...branch[i]]
        : range(9).filter(
            (j) => Math.abs((i % 3) - (j % 3)) + Math.abs(Math.floor(i / 3) - Math.floor(j / 3)) <= 1,
          ),
    );
    const p = toggle(
      groups.map(() => 1),
      groups,
      tree
        ? [
            [0, 2, 3, 4, 7, 9],
            [1, 2, 4, 6, 7, 8, 9],
            [0, 1, 2, 5, 8, 9],
          ]
        : [
            [1, 3, 5],
            [0, 4, 5, 7],
            [0, 1, 4, 8],
          ],
      k,
    );
    const xy = (i) =>
      tree
        ? [
            [480, 49],
            [363, 166],
            [597, 166],
            [226, 282],
            [401, 282],
            [559, 282],
            [734, 282],
            [307, 400],
            [480, 400],
            [653, 400],
          ][i]
        : grid(i, 3, 186, 137);
    return {
      ...p,
      rule: tree ? '顺着树上的线，让十只铃铛同时亮起' : '让池塘里的九只萤火虫同时发光',
      detail: () =>
        tree ? '点一只铃铛，它和直接连线的铃铛会一起切换' : '轻点一只，它和上下左右的邻居都会切换明暗',
      hint: '同一个位置点两次会抵消，先想好哪些位置只需要点一次。',
      second: tree
        ? '先看顶端。它只受自己和第二排两个铃铛影响。'
        : '先处理最顶排，再用下一排把上一排没亮的点亮。',
      describe: (r) => '从上到下，每排从左到右编号。点 ' + digits(r) + ' 号',
      paint: (v) =>
        (tree
          ? pos(480, 0, pos(-416, 0, fir()), 0, 1.29) +
            branch
              .map((ns, i) =>
                ns
                  .filter((j) => i < j)
                  .map((j) => thread('M' + xy(i).join(' ') + 'L' + xy(j).join(' '), ivory, 8))
                  .join(''),
              )
              .join('')
          : bed()) +
        each(v.length, (i) => {
          const [x, y] = xy(i),
            size = tree ? 90 : 115;
          return (
            (v[i]
              ? lightPool(x, y, size * 0.9) + disc(x, y, size * 0.54, '#ffcf4555', '#ffe78e', 4)
              : disc(x, y, size * 0.49, '#332627', '#895d43', 3)) +
            '<g class="fleece" ' +
            (v[i] ? '' : 'style="filter:grayscale(1);opacity:.60"') +
            '>' +
            icon(tree ? bell : bug, x, y, size * 0.93) +
            '</g>' +
            hit(i, (tree ? '铃铛' : '萤火虫') + (i + 1) + (v[i] ? '亮' : '暗'), x, y, tree ? 112 : 133)
          );
        }),
    };
  }
  function countBugs(k) {
    const values = [
      [2, 6, 4, 9, 5, 8, 3, 7],
      [3, 7, 2, 5, 8, 6, 4, 9],
      [8, 2, 5, 7, 4, 6, 9, 3],
    ][k];
    const plan = [
        [0, 5, 3],
        [1, 2, 7],
        [4, 1, 7],
      ][k],
      goal = plan.reduce((s, j) => s + values[j], 0);
    const sum = (v) => v.reduce((s, i) => s + values[i], 0);
    return {
      initial: [],
      plan,
      won: (v) => v.length === 3 && sum(v) === goal,
      rule: '选三只不同列的萤火虫，总和为 ' + goal,
      detail: (v) =>
        '同一列只能选一只，再点取消　' + (v.map((i) => values[i]).join(' + ') || '0') + ' = ' + sum(v),
      hint: '不一定只有一种选法。先选较大的数，看看差多少。',
      second: '试着先选数字 ' + values[plan[0]] + '，再把剩余的数拆成两份。',
      describe: (r) => '选择数字 ' + r.map((i) => values[i]).join('、'),
      move: (v, i) =>
        v.includes(i)
          ? v.filter((x) => x !== i)
          : v.some((j) => j % 4 === i % 4)
            ? '同一列只能有一只，先取消另一只'
            : v.length === 3
              ? '已经选满三只，再点一次可以取消'
              : v.concat(i),
      paint: (v) =>
        bed() +
        each(8, (i) => {
          const x = posX(i % 4, 4),
            y = i < 4 ? 124 : 329,
            selected = v.includes(i);
          return (
            (selected ? shine(x, y, 112) : '') +
            icon(bug, x, y - 10, 144) +
            numberTag(x, y + 46, values[i], selected, 33) +
            hit(i, '萤火虫 ' + values[i] + (selected ? ' 已选' : ''), x, y, 164, 197)
          );
        }),
    };
  }
  function lanternRoad(k) {
    const route = [
      [0, 4, 8, 9, 5, 1, 2, 3, 7, 6, 10, 11],
      [0, 1, 5, 4, 8, 9, 10, 6, 2, 3, 7, 11],
      [0, 4, 8, 9, 10, 6, 5, 1, 2, 3, 7, 11],
    ][k];
    const dirs = [-4, 1, 4, -1],
      base = range(12).map((i) => {
        const n = route.indexOf(i);
        return [n ? dirs.indexOf(route[n - 1] - i) : 3, n < 11 ? dirs.indexOf(route[n + 1] - i) : 1];
      });
    const period = base.map(([a, b]) => (Math.abs(a - b) === 2 ? 2 : 4));
    const initial = range(12).map((i) =>
      mod(-((i * 7 + k * 3) % 5 === 0 ? 2 : (i + 2 * k) % 3 === 1 ? 0 : 1), period[i]),
    );
    const plan = initial.flatMap((x, i) => Array(mod(-x, period[i])).fill(i));
    const connections = (v, i) => base[i].map((d) => (d + v[i]) % 4);
    function lit(v) {
      let at = 0,
        from = 3,
        seen = [];
      while (at >= 0 && at < 12 && !seen.includes(at)) {
        const turn = connections(v, at);
        if (!turn.includes(from)) break;
        seen.push(at);
        const out = turn.find((d) => d !== from);
        if ((at % 4 === 0 && out === 3) || (at % 4 === 3 && out === 1))
          return [seen, at === 11 && out === 1 && seen.length === 12];
        at += dirs[out];
        from = (out + 2) % 4;
      }
      return [seen, false];
    }
    const xy = (i) => grid(i, 4, 138, 138);
    return {
      initial,
      plan,
      won: (v) => lit(v)[1],
      move: (v, i) => set(v, i, (v[i] + 1) % period[i]),
      rule: '让星光穿过全部线团，抵达右下角的月亮',
      detail: () => '点线团旋转，亮起的毛线代表星光已走过的路',
      hint: '先看四角，除了星星和月亮，线头都不能指向外侧。',
      second: '有些线看似能接通，却会跳过一格。试着从两端往中间接。',
      describe: (r) => '从上到下，每排从左到右编号，依次点 ' + digits(r),
      paint: (v) => {
        const [on] = lit(v);
        return (
          bed() +
          icon(2, 162, 94, 81) +
          icon(6, 798, 370, 83) +
          each(12, (i) => {
            const [x, y] = xy(i),
              [a, b] = connections(v, i).map(
                (d) =>
                  [
                    [0, -69],
                    [69, 0],
                    [0, 69],
                    [-69, 0],
                  ][d],
              );
            const d = 'M' + a.join(' ') + 'Q0 0 ' + b.join(' ');
            return pos(
              x,
              y,
              slot(0, 0, 64) +
                path(d, '#291702', 28) +
                thread(d, on.includes(i) ? '#ffc743' : '#988073', 19) +
                hit(i, '线团 ' + (i + 1), 0, 0, 135),
            );
          })
        );
      },
    };
  }
  function reflection(k) {
    const target = [bug, 6, leaf, 2, pad].map((_, i, a) => a[(i + k) % 5]),
      initial = [
        [1, 3, 0, 4, 2],
        [2, 0, 4, 1, 3],
        [3, 1, 4, 2, 0],
      ][k].map((i) => target[i]);
    return {
      initial,
      count: 4,
      won: (v) => same(v, target),
      move: (v, i) => swap(v, i, i + 1),
      rule: '交换下排图案，让它们成为上排的倒影',
      detail: () => '点箭头交换两侧图案。倒影上下颠倒，左右不变',
      hint: '观察最左边的图案，在下排找到同伴，一次往左挪一格。',
      second: '把一边先排好，接下来的交换尽量别碰已经排好的一侧。',
      describe: (r) => '箭头从左往右编号，依次点 ' + digits(r),
      paint: (v) =>
        bed() +
        thread('M156 168Q210 150 264 168T372 168T480 168T588 168T696 168T804 168', '#70c8d9', 10) +
        each(5, (i) => {
          const x = posX(i, 5);
          return (
            icon(target[i], x, 90, 112) +
            '<g data-piece="' +
            v[i] +
            '" data-stride="134.8"><g transform="translate(' +
            x +
            ' 255) scale(1 -1)">' +
            icon(v[i], 0, 0, 112) +
            '</g></g>'
          );
        }) +
        each(4, (i) => {
          const x = posX(i, 4);
          return (
            slot(x, 384, 45) + label(x, 382, '↔', 55) + hit(i, '交换倒影 ' + (i + 1), x, 384, 137, 118)
          );
        }),
    };
  }
  function address(k) {
    const ids = [6, 2, 7, leaf],
      perm = (x) => (x + k) % 4,
      plan = [2, 3, 1].map(perm),
      clues = [
        [3, 1, 0],
        [2, 1, 0],
        [2, 3, 0],
      ].map((r) => r.map(perm));
    return {
      initial: [],
      plan,
      won: (v) => same(v, plan),
      rule: '看三封退信，推断正确的三个印记',
      detail: (v) =>
        v.length === 3 ? '地址有误。再选一个开始下一轮' : '数字表示图案和位置都对的个数。印记不能重复',
      hint: '第一封右边是 0，所以三个位置上的图案都错了。逐列比较前两封。',
      second: '第一和第二封只差第一枚，命中数多了 1。第二和第三封也只差一枚。',
      describe: (r) => '按顺序选 ' + steps(r, names(ids)),
      move: (v, i) => (v.length === 3 ? [i] : v.includes(i) ? '地址里没有重复的印记' : v.concat(i)),
      paint: (v) =>
        bed() +
        clues
          .map(
            (r, i) =>
              each(3, (j) => icon(ids[r[j]], 231 + j * 104, 76 + 90 * i, 77)) +
              numberTag(550, 76 + 90 * i, i, !!i, 35) +
              (v[i] === undefined ? slot(704, 76 + 90 * i, 38) : icon(ids[v[i]], 704, 76 + 90 * i, 79)),
          )
          .join('') +
        thread('M621 29V282', gold, 4) +
        path('M770 49V266L754 248M770 266L786 248', gold, 5) +
        each(4, (i) => piece(i, ids[i], posX(i, 4), 370, 119, symbolNames[ids[i]], false, 135)),
    };
  }
  function ferry(k) {
    const ids = [leaf, bug, flower],
      middle = k === 0 ? 1 : k === 1 ? 2 : 0,
      others = range(3).filter((i) => i !== middle);
    const plan = [middle, 3, others[0], middle, others[1], 3, middle];
    const text = names(ids),
      center = text[middle],
      edges = others.map((i) => text[i]).join('、');
    return {
      initial: [0, 0],
      plan,
      won: ([bank]) => bank === 7,
      rule: '帮小鸭把三件宝贝送到对岸，每趟最多带一件',
      detail: ([, side]) =>
        center +
        '不能跟' +
        edges +
        '任一个单独留在岸上。点物品携带，点鸭子空船' +
        (side ? '返回' : '出发'),
      hint: '小鸭在的岸上很安全。它离开时，' + center + '只能独处，另外两件可以放在一起。',
      second: '先带' + center + '过去，空船回来。再带一件过去时，记得把' + center + '带回来。',
      describe: (r) => steps(r, text.concat('空船')),
      move([bank, side], i) {
        if (i < 3 && ((bank >> i) & 1) !== side) return '只能带走小鸭身边的宝贝';
        const next = bank ^ (i < 3 ? 1 << i : 0);
        if (((next >> middle) & 1) === side && others.some((j) => ((next >> j) & 1) === side))
          return '这样会把不能单独相处的两件留在一起';
        return [next, 1 - side];
      },
      paint: ([bank, side]) =>
        mat(3, 480, 227, 732, 141) +
        each(3, (i) =>
          piece(i, ids[i], posX(i, 3), (bank >> i) & 1 ? 77 : 377, 137, text[i], false, 152),
        ) +
        pos(
          480,
          225,
          box(-147, -45, 294, 90, 44, '#663a21', gold, 4) +
            label(-95, 0, side ? '↓' : '↑', 53) +
            pos(14, 54, felt(pals, poses[8][2], 119)) +
            hit(3, '小鸭空船', 0, 0, 289, 106),
        ),
    };
  }
  function tower(k) {
    const from = k,
      to = (from + 2) % 3,
      labels = ['左', '中', '右'];
    return pairs({
      initial: [from, from, from],
      count: 3,
      won: (v) => v.every((x) => x === to),
      empty: (v, i) => (!v.includes(i) ? '这根柱上没有铃铛' : ''),
      rule: '把三只铃铛都移到星星所在的柱子',
      detail: (v) =>
        (v[3] === -1
          ? '先选起点，再选落点'
          : '已选' + labels[v[3]] + '柱最上面的铃铛，再点另一根柱子') + '。大铃不能压小铃',
      hint: '每趟只能拿最上面一只。先借用第三根柱子，给大铃让路。',
      second: '先把小铃移到星星柱，再把中铃移到空柱。接着把小铃叠到中铃上。',
      describe: (r) =>
        '每两个字代表一次搬运。' +
        r.flatMap((x, i) => (i % 2 ? [] : [labels[x] + labels[r[i + 1]]])).join('、'),
      apply(v, i, j) {
        const a = v.indexOf(i),
          b = v.indexOf(j);
        return b >= 0 && b < a ? '大铃不能压在小铃上' : set(v, a, j);
      },
      paint: (v) =>
        each(3, (i) => {
          const x = posX(i, 3),
            stack = [2, 1, 0].filter((j) => v[j] === i);
          return pos(
            x,
            0,
            box(-10, 82, 20, 317, 10, '#965533', gold) +
              box(-98, 399, 196, 27, 12, '#77371a', gold) +
              (i === to ? icon(2, 0, 50, 80) : disc(0, 85, 17, gold)) +
              stack
                .map((j, z) => {
                  const y = 323 - z * 108,
                    chosen = v[3] === i && z === stack.length - 1;
                  return (
                    (chosen ? shine(0, y, 107) : '') + icon(bell, 0, y - (chosen ? 18 : 0), 78 + 41 * j)
                  );
                })
                .join('') +
              hit(i, labels[i] + '柱' + (v[3] === i ? '已选' : ''), 0, 225, 212, 440),
          );
        }),
    });
  }
  function ice(k) {
    const [walls, start, finish] = [
        [[2, 6, 13, 16], 10, 8],
        [[3, 6, 9, 17], 5, 7],
        [[1, 7, 13, 16], 5, 2],
      ][k],
      dirs = [-5, 1, 5, -1];
    const xy = (i) => [195 + (i % 5) * 109, 67 + Math.floor(i / 5) * 106];
    return {
      initial: [start],
      count: 4,
      won: ([i]) => i === finish,
      rule: '让雪球正好停在红心上',
      detail: () => '点右边的箭头，滑到边缘或雪花墙前才停',
      hint: '滑过红心不算到达。先看它旁边哪一格能帮雪球刹住。',
      second: '从终点反推最后一次滑动。途中必须借助雪花墙改变方向。',
      describe: (r) => steps(r, ['上', '右', '下', '左']),
      move([i], j) {
        const d = dirs[j],
          old = i;
        while (
          i + d >= 0 &&
          i + d < 20 &&
          !(Math.abs(d) === 1 && Math.floor((i + d) / 5) !== Math.floor(i / 5)) &&
          !walls.includes(i + d)
        )
          i += d;
        return i === old ? '这边被挡住了' : [i];
      },
      paint: ([at]) =>
        bed() +
        fleeceDefs +
        each(20, (i) => {
          const [x, y] = xy(i);
          return (
            box(x - 50, y - 49, 100, 98, 16, walls.includes(i) ? '#365270' : '#b8e3eb99', '#cfeaf7') +
            (walls.includes(i)
              ? icon(flake, x, y, 88)
              : i === at
                ? pos(x, y, snowball(0, 43))
                : i === finish
                  ? icon(7, x, y, 82)
                  : '')
          );
        }) +
        each(4, (i) => {
          const y = 65 + i * 107;
          return (
            slot(764, y, 45) +
            label(764, y, '↑→↓←'[i], 49) +
            hit(i, '向' + '上右下左'[i] + '滑', 764, y, 122, 106)
          );
        }),
    };
  }
  function notes(k) {
    const value = [
        [2, 5, 3],
        [4, 2, 5],
        [3, 1, 4],
      ][k],
      ids = [flake, bell, mitten],
      eq = [
        [0, 0],
        [0, 1],
        [1, 2],
      ],
      order = [2, 0, 1],
      plan = order.map((i) => value[i] - 1);
    return {
      initial: [],
      plan,
      won: (v) => same(v, plan),
      rule: '算出三枚音符的数字，按右侧顺序演奏',
      detail: (v) =>
        v.length === 3 ? '音符还没对上，再选一个数字重新演奏' : '同一图案代表同一个数。右侧从上往下读',
      hint: '先看第一行，一对相同的雪花平分最后那个数。',
      second: '每片雪花是 ' + value[0] + '。在第二行减去雪花就是铃铛，再看第三行。',
      describe: (r) => '依次演奏 ' + digits(r),
      move: (v, i) => (v.length === 3 ? [] : v).concat(i),
      sound: (i) => i * 3,
      paint: (v) =>
        bed() +
        eq
          .map(([a, b], i) => {
            const y = 72 + 99 * i;
            return (
              icon(ids[a], 206, y, 84) +
              label(283, y, '+', 40) +
              icon(ids[b], 360, y, 82) +
              label(438, y, '=', 39) +
              label(509, y, value[a] + value[b], 48) +
              icon(ids[order[i]], 651, y, 81) +
              numberTag(753, y, v[i] === undefined ? '?' : v[i] + 1, v[i] !== undefined, 36)
            );
          })
          .join('') +
        thread('M577 29V314', gold, 4) +
        each(5, (i) => {
          const x = posX(i, 5);
          return patchLetter(x, 386, i + 1, 107) + hit(i, '音符 ' + (i + 1), x, 386, 125);
        }),
    };
  }
  const paths = [
    [postBirds, lights, (k) => trailMap(k, 0), starWheel, (k) => echoes(k, false), mirrors, bridge],
    [
      (k) => allotment(k, false),
      pitchers,
      watering,
      memory,
      (k) => weathervanes(k, false),
      (k) => trailMap(k, 1),
      wreath,
    ],
    [(k) => glow(k, false), countBugs, lanternRoad, reflection, (k) => trailMap(k, 2), address, ferry],
    [
      (k) => allotment(k, true),
      tower,
      ice,
      (k) => weathervanes(k, true),
      notes,
      (k) => echoes(k, true),
      (k) => glow(k, true),
    ],
  ];
  return challenge;
})();
