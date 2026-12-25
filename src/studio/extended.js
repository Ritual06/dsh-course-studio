import {
  add,
  pi,
  tau,
  sin,
  cos,
  tan,
  exp,
  sqrt,
  abs,
  log,
  pow,
  min,
  max,
  atan2,
  floor,
  round,
  clamp,
  fmt,
  colors,
} from './core.js';

import { project } from './math.js';
// Numeric rows only. Units are AU, solar masses and years.
export function integrate(bodies, years, steps = 800) {
  const b = bodies.map((a) => a.slice()),
    dt = years / steps;
  const traces = b.map(() => []);
  function kick(h) {
    for (let i = 0; i < b.length; i++)
      for (let j = i + 1; j < b.length; j++) {
        const a = b[i],
          q = b[j],
          x = q[1] - a[1],
          y = q[2] - a[2],
          r = (tau * tau * h) / (x * x + y * y + 1e-8) ** 1.5;
        a[3] += q[0] * x * r;
        a[4] += q[0] * y * r;
        q[3] -= a[0] * x * r;
        q[4] -= a[0] * y * r;
      }
  }
  for (let k = 0; k <= steps; k++) {
    b.forEach((a, i) => traces[i].push([a[1], a[2]]));
    if (k === steps) break;
    kick(dt / 2);
    for (const a of b) {
      a[1] += dt * a[3];
      a[2] += dt * a[4];
    }
    kick(dt / 2);
  }
  return { b, traces };
}
add(
  'nbody',
  '多体引力模拟',
  /多体|N体模拟/i,
  [
    ['年', 0.1, 5, 1, 0.1],
    ['视野半径 AU', 1, 12, 2, 0.1],
  ],
  ({ path, dot, text, rows, t }, [years, r]) => {
    const bodies = rows.length
      ? rows.slice(0, 8).map((row) => row.slice(1, 6).map(Number))
      : [
          [1, 0, 0, 0, 0],
          [0.000003, 1, 0, 0, tau],
          [0.00000032, 1.52, 0, 0, tau / sqrt(1.52)],
        ];
    if (
      bodies.length < 2 ||
      bodies.some((a) => a.length !== 5 || a[0] <= 0 || a.some((v) => !Number.isFinite(v) || abs(v) > 100))
    )
      return '提供 2–8 行 [名称, 质量, x, y, vx, vy]，质量为正，各量绝对值 ≤100。';
    const { traces } = integrate(bodies, years, 1400),
      P = ([x, y]) => [320 + (159 * x) / r, 180 - (159 * y) / r];
    traces.forEach((tr, i) => {
      const n = round(1400 * t),
        p = P(tr[n]);
      path(tr.slice(0, n + 1).map(P), i, 1.5);
      dot(...p, i ? 5 : 9, i);
      text(rows[i]?.[0] || ['太阳', '地球', '火星'][i], p[0], p[1] - 11, i);
    });
    return fmt(t * years) + ' 年 · 二维牛顿引力，蛙跳积分，默认近圆初值。近距离相遇误差大，未模拟碰撞。';
  },
);
add(
  'volume',
  '三重积分切片',
  /三重积分|体积分|立体截面/,
  [
    ['半轴 a', 0.5, 2, 1, 0.1],
    ['半轴 b', 0.5, 2, 1, 0.1],
    ['半轴 c', 0.5, 2, 1, 0.1],
    ['切片数', 2, 50, 10],
  ],
  ({ rot, t, path }, [a, b, c, n]) => {
    const P = project(rot, 76),
      dz = (2 * c) / n;
    let s = 0;
    for (let i = 0; i < n; i++) {
      const z = -c + (i + 0.5) * dz,
        r = sqrt(max(0, 1 - (z / c) ** 2)),
        points = Array.from({ length: 81 }, (_, j) =>
          P(a * r * cos((tau * j) / 80), b * r * sin((tau * j) / 80), z),
        );
      if (i <= floor(t * (n - 1))) {
        s += pi * a * b * r * r * dz;
        path(points, '#119f971a', 1, true);
      }
      path(points, i === floor(t * (n - 1)) ? 1 : 0, 1.4);
    }
    return (
      '椭球 ∭ 1 dV · 当前中点切片和 ' + fmt(s) + ' · 完整体积 4πabc/3 = ' + fmt((4 * pi * a * b * c) / 3)
    );
  },
);
add(
  'vector',
  '向量场与流线',
  /向量场|矢量场|散度|旋度/,
  [
    ['径向 a', -2, 2, 0, 0.1],
    ['旋转 b', -2, 2, 1, 0.1],
  ],
  ({ arrow, path, f, expr, t }, [a, b]) => {
    const F = (x, y) => (expr.length === 2 ? [f(0, x, y), f(1, x, y)] : [a * x - b * y, b * x + a * y]);
    for (let x = -9; x <= 9; x++)
      for (let y = -5; y <= 5; y++) {
        const [u, v] = F(x / 3, y / 3),
          l = Math.hypot(u, v),
          X = 320 + 31 * x,
          Y = 180 - 31 * y;
        if (l > 0) arrow(X, Y, X + (19 * u) / l, Y - (19 * v) / l, 0, 1.5);
      }
    let x = 1,
      y = 0;
    const q = [];
    for (let i = 0; i <= floor(500 * t); i++) {
      q.push([320 + 93 * x, 180 - 93 * y]);
      const [u, v] = F(x, y),
        [m, n] = F(x + 0.006 * u, y + 0.006 * v);
      x += 0.012 * m;
      y += 0.012 * n;
    }
    path(q, 1, 3);
    return (
      '箭头只表示方向 · 橙色从 (1,0) 积分 · ' +
      (expr.length === 2 ? expr.join(' / ') : '散度 ' + fmt(2 * a) + ' · 旋度 z 分量 ' + fmt(2 * b))
    );
  },
);
add(
  'scene',
  '自定义动态场景',
  /自定义动态场景/,
  [
    ['a', -10, 10, 1, 0.1],
    ['b', -10, 10, 1, 0.1],
    ['c', -10, 10, 1, 0.1],
  ],
  ({ rows, expr, point, dot, arrow, path, text, box, t }) => {
    if (!rows.length)
      return '按行提供图元：[point 或 arrow 或 line 或 box, 标签, x, y, 终点 x, 终点 y]。坐标范围 0–100，可用 a,b,c,t 的表达式。';
    let invalid = 0;
    rows.forEach(([kind, name], i) => {
      const [x, y, u, v] = [2, 3, 4, 5].map((j) => point(i, j) * (j % 2 ? 3 : 5.8) + (j % 2 ? 30 : 30));
      if (!Number.isFinite(x + y) || (kind !== 'point' && !Number.isFinite(u + v))) {
        invalid++;
        return;
      }
      if (kind === 'point') dot(x, y, 7, i);
      else if (kind === 'line')
        path(
          [
            [x, y],
            [u, v],
          ],
          i,
          3,
        );
      else if (kind === 'arrow') arrow(x, y, u, v, i, 3);
      else if (kind === 'box') box(x, y, u - x, v - y, i, true);
      else {
        invalid++;
        return;
      }
      text(name, x, y - 10, i, 15, 'center', 150);
    });
    return (
      't = ' +
      fmt(t) +
      ' · ' +
      (rows.length - invalid) +
      ' 个图元' +
      (invalid ? ' · ' + invalid + ' 行无效' : '')
    );
  },
);
add('customLab', '自定义实验记录', /自定义实验记录/, [], ({ rows, t, box, text, dot, path, line }) => {
  const i = min(rows.length - 1, floor(t * rows.length)),
    r = rows[i];
  if (!r) return '请给出 [器具, 操作, 现象, 颜色, 效果, 液面百分比]。';
  const [v, action, obs, color, effect, fill] = r;
  const hue = { 蓝: 4, 红: 3, 黄: 1, 绿: 5, 紫: 2, 白: 6 }[color] ?? 0,
    liquid = hue === 6 ? '#bdc5cd' : colors[hue];
  const w = v === '试管' ? 35 : 88,
    y = 300 - 170 * clamp(Number.isFinite(+fill) ? +fill / 100 : 0.5);
  path(
    [
      [180 - w, 94],
      [180 - w, 300],
      [180 + w, 300],
      [180 + w, 94],
    ],
    '#6897a9',
    4,
  );
  box(180 - w, y, w * 2, 300 - y, liquid + '99');
  if (v === '量筒' || v === '烧杯')
    for (let j = 0; j < 9; j++) line(180 - w, 120 + j * 20, 196 - w, 120 + j * 20);
  if (effect === '滴加') {
    path(
      [
        [170, 8],
        [170, 66],
        [180, 83],
        [190, 66],
        [190, 8],
      ],
      0,
    );
    dot(180, 87 + (y - 87) * ((t * 18) % 1), 5, liquid);
  }
  if (effect === '气泡' || effect === '沉淀')
    for (let j = 0; j < 35; j++)
      dot(
        180 + (w - 6) * sin(j * 314),
        effect === '气泡' ? 296 - (290 - y) * ((t * 10 + j * 0.11) % 1) : 292 - (j % 14),
        4,
        effect === '沉淀' ? liquid : 0,
        effect === '气泡',
      );
  text(v, 180, 332);
  text('步骤 ' + (i + 1) + ' / ' + rows.length, 338, 95, 0, 20, 'left');
  text(action, 338, 151, null, 16, 'left', 270);
  text(obs, 338, 221, 1, 16, 'left', 270);
  return v + ' · ' + action + ' → ' + obs + '。按课件记录演示，未计算反应。';
});
add(
  'molecular',
  '自定义分子坐标',
  /分子坐标/,
  [
    ['球半径', 6, 36, 18],
    ['缩放', 10, 100, 46],
  ],
  ({ rows, rot, t, line, text, dot }, [r, s]) => {
    if (!rows.length) return '提供 [元素,x,y,z,连接的原子序号（从 1 起，以空格分隔）]。';
    const P = project([rot[0] + tau * t, rot[1]], s),
      q = rows.map(([e, x, y, z = 0, links = '']) => [...P(+x, +y, +z), e, links]);
    if (q.some((p) => !Number.isFinite(p[0] + p[1]))) return '请检查原子坐标。';
    for (const [x, y, , , links] of q)
      for (const i of String(links).split(/\s+/).slice(0, 8)) {
        const b = q[Number(i) - 1];
        if (b) line(x, y, b[0], b[1], '#8397aa', 5);
      }
    q.sort((a, b) => a[2] - b[2]).forEach(([x, y, z, e]) => {
      dot(x, y, r, { C: '#45536b', N: '#387aca', O: '#c54b5f', H: '#798797' }[e] || 0);
      text(e, x, y + 5, 'white', 14);
    });
    return '课件坐标投影，键由连接表给出 · ' + rows.length + ' 个原子';
  },
);

// A resistive network with fixed input and ground. Conductance matrix uses partial pivoting.
export function solveDC(edges, V) {
  if (
    !edges.length ||
    edges.length > 16 ||
    edges.some(([a, b, r]) => !a || !b || a === b || !(r > 0 && r <= 1e9))
  )
    return null;
  const ids = [...new Set(edges.flatMap(([a, b]) => [a, b]))];
  if (!ids.includes('0') || !ids.includes('+') || ids.length > 10) return null;
  const vars = ids.filter((id) => id !== '0' && id !== '+'),
    n = vars.length;
  const A = vars.map(() => Array(n + 1).fill(0));
  for (const [x, y, r] of edges)
    for (const [a, b] of [
      [x, y],
      [y, x],
    ]) {
      const i = vars.indexOf(a),
        j = vars.indexOf(b);
      if (i < 0) continue;
      A[i][i] += 1 / r;
      if (j >= 0) A[i][j] -= 1 / r;
      else if (b === '+') A[i][n] += V / r;
    }
  for (let i = 0; i < n; i++) {
    let k = i;
    for (let j = i + 1; j < n; j++) if (abs(A[j][i]) > abs(A[k][i])) k = j;
    if (abs(A[k][i]) < 1e-14) return null;
    [A[i], A[k]] = [A[k], A[i]];
    const d = A[i][i];
    A[i] = A[i].map((x) => x / d);
    for (let j = 0; j < n; j++)
      if (i !== j) {
        const f = A[j][i];
        A[j] = A[j].map((x, l) => x - f * A[i][l]);
      }
  }
  return new Map([['+', V], ['0', 0], ...vars.map((id, i) => [id, A[i][n]])]);
}
add(
  'dc',
  '电阻网络求解',
  /电阻网络|电桥|节点分析法/,
  [
    ['电压 V', 0, 50, 10, 0.1],
    ['首支路倍率', 0.1, 5, 1, 0.1],
  ],
  ({ rows, text, line, dot, arrow, box }, [v, k]) => {
    const edges = (
      rows.length
        ? rows
        : [
            ['+', 'A', 100],
            ['A', '0', 100],
            ['+', 'B', 200],
            ['B', '0', 100],
            ['A', 'B', 50],
          ]
    ).map(([x, y, r], i) => [String(x), String(y), +r * (i ? 1 : k)]);
    const U = solveDC(edges, v);
    if (!U) return '请检查网络连接。需要 + 和 0 两端、正电阻、最多 10 个节点和 16 条支路。';
    const ids = [...U.keys()],
      P = (id) => {
        const i = ids.indexOf(id),
          a =
            i < 2
              ? i * pi
              : ((pi * (1 + 2 * floor((i - 2) / 2))) / (2 * Math.ceil((ids.length - 2) / 2))) *
                (i % 2 ? 1 : -1);
        return [320 + 233 * cos(a), 180 + 128 * sin(a)];
      };
    const currents = edges.map(([a, b, r], i) => {
      const [x, y] = P(a),
        [u, w] = P(b),
        I = (U.get(a) - U.get(b)) / r;
      line(x, y, u, w, 0);
      const X = (x + u) / 2,
        Y = (y + w) / 2;
      if (I) arrow(X, Y, X + 0.31 * (u - x) * Math.sign(I), Y + 0.31 * (w - y) * Math.sign(I), 1);
      box(X - 31, Y - 11, 62, 22, '#405465');
      text(fmt(r) + 'Ω', X, Y + 5, 'white', 13, 'center', 58);
      return a + '→' + b + ' ' + fmt(I * 1000) + ' mA';
    });
    for (const id of ids) {
      const [x, y] = P(id);
      dot(x, y, 6, 1);
      text(id + ' ' + fmt(U.get(id)) + ' V', x, y - 15, null, 15, 'center', 135);
    }
    return '理想直流网络 · ' + currents.join(' · ');
  },
);
// Parse flat molecular formulae. Reject ambiguous notation instead of silently dropping characters.
export function balance(formulae) {
  if (formulae.length < 2 || formulae.length > 8) return null;
  const elements = new Set(),
    atoms = [];
  for (const [s, side] of formulae) {
    if (!/^(?:[A-Z][a-z]?[1-9]?[0-9]?)+$/.test(s) || s.length > 40 || ![1, -1].includes(side)) return null;
    const m = new Map();
    for (const [, e, n] of s.matchAll(/([A-Z][a-z]?)(\d*)/g)) {
      if (n && +n === 0) return null;
      elements.add(e);
      m.set(e, (m.get(e) || 0) + side * (+n || 1));
    }
    atoms.push(m);
  }
  const A = Array.from(elements, (e) => atoms.map((m) => m.get(e) || 0)),
    pivots = [];
  for (let j = 0; j < atoms.length; j++) {
    const i = pivots.length,
      k = A.findIndex((r, l) => l >= i && abs(r[j]) > 1e-9);
    if (k < 0) continue;
    [A[i], A[k]] = [A[k], A[i]];
    const u = A[i][j];
    A[i] = A[i].map((v) => v / u);
    for (let l = 0; l < A.length; l++)
      if (l !== i) {
        const a = A[l][j];
        A[l] = A[l].map((v, h) => v - a * A[i][h]);
      }
    pivots.push(j);
  }
  if (pivots.length !== atoms.length - 1) return null;
  const free = atoms.findIndex((_, i) => !pivots.includes(i));
  for (let n = 1; n <= 1000; n++) {
    const q = atoms.map((_, i) => (i === free ? n : round(-A[pivots.indexOf(i)][free] * n)));
    if (
      q.every((v) => v > 0 && v <= 10000) &&
      [...elements].every((e) => atoms.reduce((s, m, j) => s + (m.get(e) || 0) * q[j], 0) === 0)
    )
      return q;
  }
  return null;
}
add('equation', '方程式自动配平', /自动配平|守恒方程/, [], ({ rows, text, t }, []) => {
  const d = rows.length
      ? rows
      : [
          ['Fe', 1],
          ['O2', 1],
          ['Fe2O3', -1],
        ],
    q = balance(d);
  if (!q) return '仅支持无括号中性分子式，按 [化学式,反应物 1 或产物 −1] 输入，须有唯一正整数最简比。';
  const equation = (k) =>
    [1, -1]
      .map((side) =>
        d
          .map(([s, j], i) => (j === side ? (k && q[i] > 1 ? q[i] : '') + s : null))
          .filter(Boolean)
          .join(' + '),
      )
      .join(' → ');
  text(equation(false), 320, 85, null, 21);
  text('各元素原子数守恒', 320, 170, 2, 17);
  if (t >= 0.5) text(equation(true), 320, 260, 0, 23);
  return t < 0.5
    ? '预测系数后播放至中点揭示答案。'
    : '最简整数比 ' + q.join(' ∶ ') + ' · 已逐元素复核。仅做原子计数，不判断能否反应。';
});
