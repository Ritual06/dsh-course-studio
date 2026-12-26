import {
  add,
  frameCache,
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

const abc = [...'abc'].map((c, i) => [c, -5, 5, i === 2 ? 0 : 1, 0.1]);
add(
  'function',
  '联动函数',
  /正弦函数|参数函数|函数图像|函数图象|函数曲线|分段函数/i,
  [...abc, ['横轴半宽', 1, 20, 6, 0.5], ['纵轴半高', 1, 30, 5, 0.5]],
  ({ graph, text, t, f, expr, dot }, [a, b, c, r, h]) => {
    const { curve, X, Y, active } = graph(-r, r, -h, h),
      x = r * (2 * t - 1);
    return (
      (expr.length ? expr : ['a sin(bx+c)'])
        .map((s, i) => {
          const fn = expr.length ? (x) => f(i, x) : (x) => a * sin(b * x + c);
          curve(fn, i);
          if (abs(fn(x)) <= h) active(X(x), Y(fn(x)), 5, i);
          return s + ' = ' + fmt(fn(x));
        })
        .join('  ·  ') +
      '   x = ' +
      fmt(x)
    );
  },
  '支持 x、a、b、c、t。播放扫描横坐标，t 从 0 变到 1。',
);
add(
  'polar',
  '极坐标与参数曲线',
  /极坐标|参数曲线|玫瑰线/,
  [
    ['瓣频率', 1, 10, 3],
    ['半径', 1, 5, 4],
  ],
  ({ path, line, t, dot, f, expr }, [n, r]) => {
    line(155, 180, 485, 180);
    line(320, 15, 320, 345);
    const pts = Array.from({ length: 601 }, (_, i) => {
      const u = (tau * i) / 600,
        R = expr.length ? f(0, u) : r * cos(n * u);
      return expr.length > 1
        ? [320 + 30 * f(0, u), 180 - 30 * f(1, u)]
        : [320 + 30 * R * cos(u), 180 - 30 * R * sin(u)];
    });
    path(pts, 0);
    dot(...pts[round(t * 600)], 6, 1);
    return 'θ = ' + fmt(t * tau) + ' rad · ' + (expr.join(' , ') || 'r = ' + r + ' cos(' + n + 'θ)');
  },
);
add(
  'implicit',
  '隐函数与圆锥曲线',
  /隐函数|椭圆方程|双曲线|圆锥曲线/,
  [
    ['半轴 a', 0.5, 5, 4, 0.1],
    ['半轴 b', 0.5, 5, 2, 0.1],
    ['椭圆 1 / 双曲线 −1', -1, 1, 1, 2],
  ],
  ({ graph, box, expr, f, t, cache }, [a, b, k]) => {
    const { X, Y, active } = graph(-6, 6, -6, 6, [165, 26, 310, 310]);
    const F = expr.length ? (x, y) => f(0, x, y) : (x, y) => (x * x) / a / a + (k * y * y) / b / b - 1;
    const frame = frameCache(cache, expr);
    if (!frame.contour) {
      const contour = [];
      // A rolling row shares vertices between adjacent cells without retaining the grid.
      const row = new Float64Array(161);
      for (let j = 0; j <= 160; j++) row[j] = F(-6, j * 0.075 - 6);
      for (let i = 0; i < 160; i++) {
        const x = i * 0.075 - 6, next = (i + 1) * 0.075 - 6;
        for (let j = 0; j < 160; j++) {
          const y = j * 0.075 - 6, z = row[j];
          row[j] = F(next, y);
          if (z * row[j] <= 0 || z * row[j + 1] <= 0) contour.push(x, y);
        }
        row[160] = F(next, 6);
      }
      frame.contour = contour;
    }
    const points = frame.contour;
    for (let i = 0; i < points.length; i += 2) box(X(points[i]), Y(points[i + 1]), 2.4, 2.4, 0);
    if (!expr.length && k === 1) active(X(a * cos(tau * t)), Y(b * sin(tau * t)), 5, 1);
    return (expr[0] || 'x²/a² + (' + k + ') y²/b² − 1') + ' = 0 · 网格近似';
  },
);
export function project([u, v], scale = 1) {
  const a = u + 0.55,
    b = v + 0.48;
  return (x, y, z) => [
    320 + scale * (x * cos(a) - y * sin(a)),
    180 + scale * ((x * sin(a) + y * cos(a)) * sin(b) - z * cos(b)),
    (x * sin(a) + y * cos(a)) * cos(b) + z * sin(b),
  ];
}
add(
  'surface',
  '三维曲面',
  /曲面|二元函数|多重积分|二重积分|三重积分|偏导数/,
  [...abc, ['截面 y', -3, 3, 0, 0.1]],
  ({ path, rot, f, expr, arrow, t, badge, cache, dot }, [a, b, c, y]) => {
    const P = project(rot, 33),
      F = expr.length ? (x, y) => f(0, x, y) : (x, y) => a * sin(b * x) * cos(y) + c;
    const frame = frameCache(cache, expr);
    if (!frame.mesh) {
      const points = Array.from({ length: 31 }, (_, i) =>
        Array.from({ length: 31 }, (_, j) => {
          const x = i / 5 - 3,
            y = j / 5 - 3,
            z = F(x, y);
          return [...P(x, y, z), z];
        }),
      );
      let sum = 0;
      const faces = [];
      for (let i = 0; i < 30; i++)
        for (let j = 0; j < 30; j++) {
          sum += F(i / 5 - 2.9, j / 5 - 2.9) * 0.04;
          const face = [points[i][j], points[i + 1][j], points[i + 1][j + 1], points[i][j + 1]];
          const mean = (k) => face.reduce((s, p) => s + p[k] / 4, 0);
          if (Number.isFinite(mean(2))) faces.push({ face, depth: mean(2), z: mean(3) });
        }
      frame.mesh = { sum, faces: faces.sort((a, b) => a.depth - b.depth) };
    }
    const { sum, faces } = frame.mesh;
    for (const { face, z } of faces) {
      path(face, 'hsla(' + (201 - 43 * Math.tanh(z)) + ',58%,' + (50 + 9 * Math.tanh(z)) + '%,.94)', 1, true);
      path([...face, face[0]], '#10385768', 0.85);
    }
    for (const [j, axis] of [
      [5, 0, 0],
      [0, 5, 0],
      [0, 0, 4.6],
    ].entries()) {
      const [x, y] = P(...axis);
      arrow(320, 180, x, y, null, 1.6);
      badge('xyz'[j], x + (x - 320) * 0.11, y + (y - 180) * 0.11);
    }
    path(
      Array.from({ length: 81 }, (_, i) => P(i * 0.075 - 3, y, F(i * 0.075 - 3, y))),
      1,
      4,
    );
    const x = 6 * t - 3, z = F(x, y);
    if (Number.isFinite(z)) {
      const [px, py] = P(x, y, z);
      dot(px, py, 6, 3);
    }
    return '拖动旋转 · z = ' + (expr[0] || 'a sin(bx) cos(y)+c') + ' · [−3,3]² 中点二重积分 ≈ ' + fmt(sum);
  },
);
add(
  'derivative',
  '割线到切线',
  /导数|微分中值|割线|切线|差商|极限/,
  [
    ['位置 a', -2, 2, 1, 0.1],
    ['增量 h', -2, 2, 1.5, 0.01],
  ],
  ({ graph, t, dot, f, expr }, [a, h]) => {
    const F = expr.length ? (x) => f(0, x) : (x) => x * x,
      h1 = h * (1 - t),
      d = (F(a + 0.00001) - F(a - 0.00001)) / 0.00002,
      k = h1 ? (F(a + h1) - F(a)) / h1 : d;
    const { curve, X, Y, active } = graph(-4, 4, -4, 16);
    curve(F);
    curve((x) => F(a) + d * (x - a), 2);
    curve((x) => F(a) + k * (x - a), 1);
    for (const x of [a, a + h1]) active(X(x), Y(F(x)), 5, 1);
    return (
      'h = ' + fmt(h1) + ' · 橙色斜率 ' + fmt(k) + ' · 紫色中心差分 ' + fmt(d) + '（仅在可导处近似导数）'
    );
  },
);
add(
  'integral',
  '黎曼和',
  /定积分|积分面积|黎曼和|积分逼近/,
  [
    ['初始分段', 1, 80, 5],
    ['上限', 0.1, 5, 3, 0.1],
  ],
  ({ graph, t, box, f, expr }, [n, b]) => {
    n += floor(t * 100);
    const F = expr.length ? (x) => f(0, x) : (x) => sin(x),
      { X, Y, curve, base } = graph(0, b, -2, 2);
    let s = 0;
    for (let i = 0; i < n; i++) {
      const z = F((b * (i + 0.5)) / n);
      s += (z * b) / n;
      box(X((i * b) / n), base, 562 / n - 1, clamp(Y(z), 30, 315) - base, z > 0 ? '#119f9766' : '#dd577766');
    }
    curve(F, 0, 0, b, true);
    return n + ' 个中点矩形 · 带符号面积 ≈ ' + fmt(s);
  },
);
add(
  'taylor',
  '泰勒展开',
  /泰勒|麦克劳林/,
  [
    ['起始阶数', 0, 15, 1],
    ['sin / cos / exp', 1, 3, 1],
  ],
  ({ graph, t }, [n, k]) => {
    const { curve } = graph(-5, 5, -3, 3);
    curve([sin, cos, exp][k - 1]);
    n += floor(t * 10);
    curve((x) => {
      let s = 0,
        d = 1;
      for (let i = 0; i <= n; i++) {
        s += d * (k === 3 ? 1 : (k === 1 ? [0, 1, 0, -1] : [1, 0, -1, 0])[i % 4]);
        d *= x / (i + 1);
      }
      return s;
    }, 1);
    return '青色原函数 · 橙色在 0 处的 ' + n + ' 阶展开';
  },
);
add(
  'geometry',
  '三角形与外接圆',
  /动态几何|外接圆|勾股|三角形/,
  [['顶点角位置 °', 15, 165, 70]],
  ({ dot, line, path, text, t }, [a]) => {
    const P = (u) => [320 + 146 * cos(u), 180 - 146 * sin(u)],
      A = P(pi),
      B = P(0),
      C = P((a * pi) / 180);
    dot(320, 180, 146, 0, true);
    path([A, B, C, A], 2);
    line(...C, C[0], 180, 1);
    for (const [i, q] of [A, B, C].entries()) {
      dot(...q, 5, 1);
      text('ABC'[i], q[0], q[1] - 10);
    }
    return (
      '直径 AB = 2，∠C = 90° · AC = ' +
      fmt(2 * cos((a * pi) / 360)) +
      ' · BC = ' +
      fmt(2 * sin((a * pi) / 360))
    );
  },
);
const mat = [...'abcd'].map((s, i) => [s, -3, 3, [2, 1, 0, 1][i], 0.1]);
add(
  'linear',
  '线性变换与特征向量',
  /线性变换|向量空间|特征向量|特征值|行列式/,
  mat,
  ({ path, arrow, t }, [a, b, c, d]) => {
    const P = (x, y) => [
      320 + 34 * (x * (1 - t + t * a) + t * b * y),
      180 - 34 * (y * (1 - t + t * d) + t * c * x),
    ];
    for (let i = -8; i <= 8; i++) {
      path([P(i, -10), P(i, 10)], '#8296a866', 1);
      path([P(-10, i), P(10, i)], '#8296a866', 1);
    }
    path([P(0, 0), P(1, 0), P(1, 1), P(0, 1)], '#119f9744', 1, true);
    arrow(...P(0, 0), ...P(1, 0), 0, 3);
    arrow(...P(0, 0), ...P(0, 1), 1, 3);
    const D = (a - d) ** 2 + 4 * b * c;
    if (D >= 0)
      for (const l of [(a + d + sqrt(D)) / 2, (a + d - sqrt(D)) / 2]) {
        const [x, y] = abs(b) + abs(l - a) > 1e-8 ? [b, l - a] : [l - d, c],
          r = Math.hypot(x, y);
        if (r) arrow(320, 180, 320 + (145 * x) / r, 180 - (145 * y) / r, 2);
      }
    return (
      '播放 I → A · det A = ' +
      fmt(a * d - b * c) +
      ' · λ = ' +
      fmt((a + d) / 2) +
      ' ± ' +
      fmt(sqrt(abs(D)) / 2) +
      (D < 0 ? 'i' : ' · 紫色为实特征方向')
    );
  },
);
add(
  'eliminate',
  '高斯消元',
  /消元|行变换|阶梯矩阵/,
  [...mat, ['右端 u', -5, 5, 3], ['右端 v', -5, 5, 1]],
  ({ text, t, line }, [a, b, c, d, u, v]) => {
    if (!a && c) {
      [a, b, u, c, d, v] = [c, d, v, a, b, u];
    }
    if (!a) return '首列全零，无唯一解。';
    const k = c / a,
      h = d - k * b,
      z = v - k * u;
    const data =
      t < 0.33
        ? [
            [a, b, u],
            [c, d, v],
          ]
        : t < 0.67 || abs(h) < 1e-10
          ? [
              [a, b, u],
              [0, h, z],
            ]
          : [
              [1, 0, (u - (b * z) / h) / a],
              [0, 1, z / h],
            ];
    data.forEach((row, i) => row.forEach((v, j) => text(fmt(v), 155 + j * 155, 142 + i * 80, i, 24)));
    line(390, 100, 390, 255);
    return t < 0.33
      ? '选非零主元，必要时交换行'
      : abs(h) < 1e-10
        ? '无唯一解'
        : t < 0.67
          ? 'R₂ ← R₂ − (' + fmt(k) + ')R₁'
          : '归一化并回代';
  },
);
