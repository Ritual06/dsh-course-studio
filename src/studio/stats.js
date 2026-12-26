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

export function normal(x) {
  return exp((-x * x) / 2) / sqrt(tau);
}
export function cdf(x) {
  const z = abs(x),
    t = 1 / (1 + 0.2316419 * z);
  const a =
    normal(z) *
    t *
    (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x < 0 ? a : 1 - a;
}
add(
  'normal',
  '正态分布与区间概率',
  /正态分布|高斯分布|概率密度|分布函数|置信区间|假设检验|拒绝域/i,
  [
    ['均值 μ', -3, 3, 0, 0.1],
    ['标准差 σ', 0.2, 3, 1, 0.1],
    ['区间左端', -6, 6, -1, 0.1],
    ['区间右端', -6, 6, 1, 0.1],
    ['样本量', 1, 1000, 25],
  ],
  ({ graph, t, line }, [m, s, l, r, n]) => {
    if (l > r) [l, r] = [r, l];
    const F = (x) => normal((x - m) / s) / s,
      G = (x) => cdf((x - m) / s);
    const g = graph(-7, 7, 0, 0.43 / s, [50, 25, 565, 115], 'x', 'PDF'),
      h = graph(-7, 7, 0, 1, [50, 203, 565, 115], 'x', 'CDF');
    g.curve(F);
    g.curve(F, 0, l, r, true);
    h.curve(G, 2);
    for (const [a, b] of [
      [-7, m - 1.96 * s],
      [m + 1.96 * s, 7],
    ])
      g.curve(F, 3, a, b, true);
    const x = l + (r - l) * t;
    g.active(g.X(x), g.Y(F(x)));
    h.active(h.X(x), h.Y(G(x)));
    return (
      '区间概率 ' +
      fmt(G(r) - G(l)) +
      ' · 红色为双侧 5% 尾区。若 μ 作样本均值，σ 已知，均值 95% 置信区间为 ' +
      fmt(m) +
      ' ± ' +
      fmt((1.96 * s) / sqrt(n))
    );
  },
);
add(
  'distribution',
  '二项、泊松与指数分布',
  /二项分布|泊松|指数分布/,
  [
    ['二项 1 / 泊松 2 / 指数 3', 1, 3, 1],
    ['n', 1, 40, 12],
    ['p', 0, 1, 0.4, 0.01],
    ['λ', 0.1, 10, 4, 0.1],
    ['阈值', 0, 40, 5],
  ],
  ({ graph, box, line }, [k, n, p, l, q]) => {
    const g = graph(0, 41, 0, k === 3 ? max(l, 1) : 1);
    if (k === 3) {
      g.curve((x) => l * exp(-l * x));
      g.curve((x) => 1 - exp(-l * x), 2);
      return '青色 PDF · 紫色 CDF · P(X≤阈值) = ' + fmt(1 - exp(-l * q));
    }
    let s = 0,
      z = 0,
      b = 1;
    for (let i = 0; i <= (k === 1 ? n : 40); i++) {
      if (i) b *= (k === 1 ? n - i + 1 : l) / i;
      const y = k === 1 ? b * p ** i * (1 - p) ** (n - i) : b * exp(-l);
      s += y;
      if (i <= q) z = s;
      box(g.X(i), g.base, 10, g.Y(y) - g.base, i <= q ? 0 : 1);
      line(g.X(i), g.Y(s), g.X(i + 1), g.Y(s), 2);
    }
    return '柱形为概率质量 · 紫色为累计概率 · P(X≤阈值) = ' + fmt(z);
  },
);
function rng() {
  let x = 31415;
  return () => (x = (Math.imul(1664525, x) + 1013904223) >>> 0) / 4294967296;
}
add(
  'sample',
  '中心极限定理与大数定律',
  /随机抽样|中心极限|大数定律|抽样分布/,
  [
    ['样本容量 n', 1, 100, 10],
    ['均匀 1 / 指数 2', 1, 2, 1],
  ],
  ({ graph, t, box, path, cache = {} }, [n, k]) => {
    const rand = (cache.random ??= rng()),
      means = (cache.means ??= []),
      N = 20 + floor(t * 980),
      bins = Array(32).fill(0),
      mu = k === 1 ? 0.5 : 1,
      s = k === 1 ? sqrt(1 / 12) : 1;
    const h = graph(0, N, 0, 2, [50, 219, 565, 100], '组数', '累计均值'),
      pts = [];
    let sum = 0;
    // Extend only the unseen part of this fixed-seed series, even after a backward seek.
    while (means.length < N) {
      let v = 0;
      for (let j = 0; j < n; j++) v += k === 1 ? rand() : -log(1 - rand());
      means.push(v / n);
    }
    for (let i = 1; i <= N; i++) {
      const mean = means[i - 1];
      sum += mean;
      pts.push([h.X(i), h.Y(sum / i)]);
      const b = floor(16 + (4 * (mean - mu) * sqrt(n)) / s);
      if (b >= 0 && b < 32) bins[b]++;
    }
    path(pts, 1);
    h.curve(() => mu, 2);
    const g = graph(-4, 4, 0, max(0.5, (4 * max(...bins)) / N), [50, 26, 565, 128], '标准化均值', '密度');
    bins.forEach((b, i) => box(g.X(i / 4 - 4), g.base, 16, g.Y((4 * b) / N) - g.base, 0));
    g.curve(normal, 2);
    return N + ' 组 · 总均值 ' + fmt(sum / N) + ' · 理论 ' + mu + ' · 固定随机种子，可复现';
  },
);
add(
  'monte',
  '蒙特卡洛估计 π',
  /蒙特卡洛|蒙特卡罗/,
  [['最大点数', 100, 5000, 1500, 100]],
  ({ dot, box, t }, [n]) => {
    const r = rng();
    n = 50 + floor((n - 50) * t);
    let m = 0;
    box(160, 20, 320, 320, null, true);
    dot(320, 180, 160, 2, true);
    for (let i = 0; i < n; i++) {
      const x = 2 * r() - 1,
        y = 2 * r() - 1,
        inCircle = x * x + y * y <= 1;
      if (inCircle) m++;
      dot(320 + 160 * x, 180 + 160 * y, 1.8, inCircle ? 0 : 1);
    }
    return 'π ≈ 4 × ' + m + ' / ' + n + ' = ' + fmt((4 * m) / n);
  },
);
add(
  'bayes',
  '贝叶斯概率树',
  /贝叶斯|条件概率|概率树/,
  [
    ['先验 P(A)', 0, 1, 0.2, 0.01],
    ['P(B|A)', 0, 1, 0.8, 0.01],
    ['P(B|非A)', 0, 1, 0.1, 0.01],
  ],
  ({ line, text }, [p, a, b]) => {
    for (const [i, q] of [p, 1 - p].entries()) {
      const y = 95 + 170 * i,
        r = i ? b : a;
      line(60, 180, 225, y, i);
      text((i ? '非A ' : 'A ') + fmt(q), 225, y - 10, i);
      for (const [j, z] of [r, 1 - r].entries()) {
        const Y = y + 90 * j - 45;
        line(225, y, 425, Y, j);
        text((j ? '非B ' : 'B ') + fmt(z) + ' → ' + fmt(q * z), 435, Y, j, 15, 'left');
      }
    }
    return 'P(A|B) = ' + fmt((p * a) / (p * a + (1 - p) * b));
  },
);
add(
  'stats',
  '散点回归、箱线与直方图',
  /散点|回归|残差|箱线|直方图|柱状图|条形图/,
  [
    ['回归 1 / 箱线 2 / 直方 3 / 柱形 4', 1, 4, 1],
    ['组数', 2, 16, 6],
  ],
  ({ rows, graph, box, line, dot, sel, text }, [k, b]) => {
    const d = rows.length
      ? rows.map(([x, y], i) => [Number.isFinite(+x) ? +x : i, +y]).filter(([x, y]) => Number.isFinite(x + y))
      : [
          [1, 3],
          [2, 5],
          [3, 4],
          [4, 8],
          [5, 7],
          [6, 10],
        ];
    if (!d.length) return '需要成对数据';
    const n = d.length,
      x = d.map((r) => r[0]),
      y = d.map((r) => r[1]),
      avg = (a) => a.reduce((s, v) => s + v, 0) / n,
      u = avg(x),
      v = avg(y);
    const a = avg(d.map(([x, y]) => (x - u) * (y - v))) / avg(x.map((x) => (x - u) ** 2)),
      f = (x) => v + a * (x - u);
    const l = min(...y),
      r = max(...y);
    if (k === 1) {
      const g = graph(min(...x) - 1, max(...x) + 1, l - 1, r + 1);
      if (Number.isFinite(a)) g.curve(f, 2);
      d.forEach(([x, y], i) => {
        if (Number.isFinite(a)) line(g.X(x), g.Y(y), g.X(x), g.Y(f(x)), 1);
        dot(g.X(x), g.Y(y), i === sel ? 7 : 4, 0);
      });
      return '最小二乘斜率 ' + fmt(a) + ' · 截距 ' + fmt(v - a * u) + ' · 橙线为残差';
    }
    if (k === 2) {
      y.sort((a, b) => a - b);
      const q = [0, 0.25, 0.5, 0.75, 1].map((p) => y[floor(p * (n - 1))]),
        { X } = graph(l - 1, r + 1, 0, 1);
      line(X(l), 170, X(r), 170);
      box(X(q[1]), 120, X(q[3]) - X(q[1]), 100, 0, true);
      q.forEach((z) => line(X(z), 145, X(z), 195, 1));
      return '最小值、下取整分位数与最大值 ' + q.map(fmt).join(' / ');
    }
    const h = k === 4 ? y : Array(b).fill(0);
    if (k === 3) y.forEach((z) => h[min(b - 1, floor((b * (z - l)) / (r - l || 1)))]++);
    const g = graph(0, h.length, min(0, ...h), max(1, ...h));
    h.forEach((z, i) => box(g.X(i), g.base, 560 / h.length - 1, g.Y(z) - g.base, i === sel ? 1 : 0));
    return '均值 ' + fmt(v) + ' · 范围 ' + l + ' 至 ' + r + ' · ' + h.map(fmt).join(' / ');
  },
);
add(
  'economy',
  '供需均衡',
  /供需|供给曲线|需求曲线|均衡价格/,
  [
    ['需求截距', 10, 100, 80],
    ['供给截距', 0, 40, 10],
    ['需求斜率绝对值', 0.5, 3, 1, 0.1],
    ['供给斜率', 0.5, 3, 1, 0.1],
  ],
  ({ graph, dot }, [a, b, c, d]) => {
    const { curve, X, Y, active } = graph(0, 100, 0, 100, undefined, '数量', '价格'),
      x = (a - b) / (c + d);
    curve((x) => a - c * x);
    curve((x) => b + d * x, 1);
    if (x >= 0) active(X(x), Y(b + d * x), 6, 2);
    return x < 0 ? '无非负交点' : '均衡数量 ' + fmt(x) + ' · 价格 ' + fmt(b + d * x);
  },
);
