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
const deg = pi / 180;
add(
  'projectile',
  '抛体运动',
  /抛体|平抛|斜抛|自由落体|运动学/,
  [
    ['初速度 m/s', 0, 40, 20],
    ['仰角 °', 0, 90, 45],
    ['初始高度 m', 0, 40, 5],
    ['重力 m/s²', 1, 20, 9.8, 0.1],
  ],
  ({ graph, t, arrow, dot }, [v, a, h, g]) => {
    const u = v * cos(a * deg),
      w = v * sin(a * deg),
      T = (w + sqrt(w * w + 2 * g * h)) / g,
      x = t * T * u,
      y = h + w * t * T - (g * (t * T) ** 2) / 2;
    const { X, Y, curve, active } = graph(
      0,
      max(1, u * T * 1.1),
      0,
      max(1, 1.2 * (h + (w * w) / 2 / g)),
      undefined,
      '水平距离 m',
      '高度 m',
    );
    if (u > 0.0001) curve((x) => h + (w * x) / u - (g * (x / u) ** 2) / 2, 0, 0, u * T);
    active(X(x), Y(y), 7, 1);
    arrow(X(x), Y(y), X(x) + u, Y(y) - w + g * t * T, 2);
    arrow(X(x), Y(y), X(x), Y(y) + g * 2, 3);
    return (
      '忽略空气阻力 · t = ' +
      fmt(T * t) +
      ' s · 速度 (' +
      fmt(u) +
      ', ' +
      fmt(w - g * t * T) +
      ') m/s · 红色为重力方向'
    );
  },
);
add(
  'force',
  '斜面受力与摩擦',
  /受力|摩擦|斜面|牛顿第二/,
  [
    ['倾角 °', 0, 50, 25],
    ['质量 kg', 1, 10, 3],
    ['摩擦系数', 0, 1, 0.2, 0.01],
  ],
  ({ c, line, box, arrow, t, linear, path, dot, badge, col }, [a, m, k]) => {
    a *= deg;
    const N = m * 9.8 * cos(a),
      F = min(N * k, m * 9.8 * sin(a)),
      acc = 9.8 * sin(a) - F / m;
    const L = min(259, 138 / max(0.001, sin(a))),
      x0 = 320 - L * cos(a),
      y0 = 190 + L * sin(a);
    dot(320, y0, 290, '#0d23362b', false, 7);
    const plane = [
      [x0, y0],
      [640 - x0, 380 - y0],
      [640 - x0, y0],
      [x0, y0],
    ];
    path(plane, linear(310, 70, 310, 330, '#78a7be80', '#78a7be19'), 1, true);
    path(plane, '#84a6ba');
    if (a) {
      c.beginPath();
      c.arc(x0, y0, 56, -a, 0);
      c.strokeStyle = col(1);
      c.stroke();
      badge('θ', x0 + 78, y0 - 78 * tan(a / 2), 1);
    }
    const u = acc > 1e-5 ? 87 - 162 * t * t : 87,
      x = 320 + u * cos(a) - 20 * sin(a),
      y = 190 - u * sin(a) - 20 * cos(a);
    c.save();
    c.translate(x, y);
    c.rotate(-a);
    box(-30, -20, 60, 40, linear(-28, -20, 20, 23, '#efbf85', '#ab6935'));
    box(-30, -20, 60, 40, '#86522d', true);
    for (let j = 0; j < 3; j++) line(-24, 4 + j * 5, 25, j * 5, '#85481b55', 1);
    c.restore();
    const g = 78 + 2 * m,
      n = g * cos(a),
      f = (F * g) / (9.8 * m);
    arrow(x, y, x, y + g, 3, 3);
    badge('G', x, y + g + 15, 3);
    arrow(x, y, x - n * sin(a), y - n * cos(a), 0, 3);
    badge('N', x - (n + 16) * sin(a), y - (n + 16) * cos(a), 0);
    if (f) {
      arrow(x, y, x + f * cos(a), y - f * sin(a), 1, 3);
      badge('f', x + (f + 30) * cos(a), y - (f + 30) * sin(a), 1);
    }
    dot(x, y, 5, '#fdf6e9');
    dot(x, y, 3, '#27313d');
    return (
      'G = ' +
      fmt(m * 9.8) +
      ' N · N = ' +
      fmt(N) +
      ' N · f = ' +
      fmt(F) +
      ' N · 加速度 ' +
      fmt(acc) +
      ' m/s² · 静、动摩擦系数取相同值，位移按全程归一化'
    );
  },
);
add(
  'spring',
  '弹簧与受迫振动',
  /简谐|弹簧|共振|受迫振动/,
  [
    ['质量 kg', 0.5, 5, 1, 0.1],
    ['刚度 N/m', 1, 50, 9],
    ['驱动角频率', 0, 8, 3, 0.1],
    ['阻尼系数', 0.2, 3, 1, 0.1],
  ],
  ({ path, t, box, graph, dot, line, dash, linear }, [m, k, w, b]) => {
    const A = (x) => 1 / Math.hypot(k - m * x * x, b * x),
      x = 320 + (120 * A(w) * cos(12 * w * t - atan2(b * w, k - m * w * w))) / (1 + A(w));
    line(41, 22, 41, 124, 0, 4);
    for (let i = 0; i < 9; i++) line(25, 35 + 11 * i, 41, 22 + 11 * i, 0, 1);
    dash(343, 14, 343, 137, 2, 1.5);
    path(
      Array.from({ length: 451 }, (_, i) => [
        41 + ((x - 41) * i) / 450 + 6 * sin((i * tau) / 30),
        57 + 15 * sin((i * tau) / 30 + pi / 2),
      ]),
      linear(0, 41, 0, 74, 0, '#a7cbd2', 0),
      2.6,
    );
    line(41, 99, 131, 99);
    box(131, 88, 60, 22, 2, true);
    line(158, 90, 158, 108, 2, 4);
    line(158, 99, x, 99, 2);
    box(x, 38, 46, 79, linear(x, 38, x + 46, 117, 1, '#b67132'));
    const g = graph(
      0,
      8,
      0,
      max(...Array.from({ length: 401 }, (_, i) => A(i / 50))) * 1.1,
      [48, 170, 560, 145],
      '角频率',
      '稳态振幅',
    );
    g.curve(A);
    g.active(g.X(w), g.Y(A(w)), 5, 1);
    return (
      '单位驱动力 · 固有角频率 ' + fmt(sqrt(k / m)) + ' rad/s · 振幅 ' + fmt(A(w)) + ' m（上图压缩显示）'
    );
  },
);
add(
  'collision',
  '一维碰撞',
  /碰撞|动量守恒/,
  [
    ['m₁', 1, 8, 2],
    ['m₂', 1, 8, 3],
    ['恢复系数', 0, 1, 1, 0.05],
  ],
  ({ dot, t, arrow }, [a, b, e]) => {
    const v = (a - e * b) / (a + b),
      u = ((1 + e) * a) / (a + b),
      s = 220 * (t - 0.5);
    for (const [x, w, i] of [
      [295 + s * (t < 0.5 ? 1 : v), t < 0.5 ? 1 : v, 0],
      [345 + max(0, s) * u, t < 0.5 ? 0 : u, 1],
    ]) {
      dot(x, 180, 25, i);
      if (w) arrow(x, 135, x + 70 * w, 135, i);
    }
    return '初速 (1, 0) · 碰后速度 (' + fmt(v) + ', ' + fmt(u) + ') · 总动量 ' + a;
  },
);
add(
  'pendulum',
  '双摆',
  /双摆/,
  [
    ['初角 1 °', 0, 170, 100],
    ['初角 2 °', 0, 170, 50],
  ],
  ({ line, dot, path, t }, [a, b]) => {
    let u = 0,
      v = 0;
    a *= deg;
    b *= deg;
    const pts = [];
    for (let i = 0; i <= round(1200 * t); i++) {
      const d = a - b,
        r = cos(d),
        s = sin(d),
        f = -19.6 * sin(a) - v * v * s,
        h = -9.8 * sin(b) + u * u * s;
      u += (0.005 * (f - r * h)) / (2 - r * r);
      v += (0.005 * (2 * h - r * f)) / (2 - r * r);
      a += u * 0.005;
      b += v * 0.005;
      pts.push([320 + 78 * (sin(a) + sin(b)), 177 + 78 * (cos(a) + cos(b))]);
    }
    path(pts, 2, 1);
    const x = 320 + 78 * sin(a),
      y = 177 + 78 * cos(a),
      q = pts[pts.length - 1];
    line(320, 177, x, y);
    line(x, y, ...q);
    dot(x, y, 9);
    dot(...q, 9, 1);
    return '等质量、等长 1 m 双摆 · 半隐式数值近似 · ' + fmt(6 * t) + ' s';
  },
);
add(
  'field',
  '电场与磁场',
  /电场|磁场|带电粒子|向量场/,
  [
    ['电荷 q₁', -3, 3, 1],
    ['电荷 q₂', -3, 3, -1],
    ['磁感应强度 B', -3, 3, 1, 0.1],
  ],
  ({ arrow, dot, t }, [a, b, B]) => {
    for (let x = 20; x < 400; x += 24)
      for (let y = 20; y < 345; y += 24) {
        let u = 0,
          v = 0;
        for (const [X, q] of [
          [120, a],
          [288, b],
        ]) {
          const d = max(8, Math.hypot(x - X, y - 180)) ** 3;
          u += (q * (x - X)) / d;
          v += (q * (y - 180)) / d;
        }
        const r = Math.hypot(u, v);
        if (r) arrow(x, y, x + (14 * u) / r, y + (14 * v) / r, 0, 1);
      }
    dot(120, 180, 10, a < 0 ? 2 : 3);
    dot(288, 180, 10, b < 0 ? 2 : 3);
    const r = 85 / max(1, abs(B));
    if (B) dot(520, 180, r, 1, true);
    dot(B ? 520 + r * cos(tau * t * B) : 445 + t * 150, B ? 180 - r * sin(tau * t * B) : 180, 6, 1);
    return '左侧为点电荷合场方向。右侧为独立匀强磁场中的正电荷，轨道按视窗缩放 · q/m = 1，ω = ' + fmt(abs(B));
  },
);
add(
  'optics',
  '折射与反射',
  /折射|反射|全反射|斯涅尔/,
  [
    ['入射角 °', 0, 89, 40],
    ['n₁', 1, 2.5, 1, 0.01],
    ['n₂', 1, 2.5, 1.5, 0.01],
  ],
  ({ box, line, arrow, dash, badge, c, col }, [a, n, m]) => {
    box(0, 180, 640, 180, '#448fec22');
    dash(320, 10, 320, 350);
    badge('n₁ = ' + n, 81, 50);
    badge('n₂ = ' + m, 81, 310);
    function arc(angle, start, i) {
      c.beginPath();
      c.arc(320, 180, 48, start - angle, start);
      c.strokeStyle = col(i);
      c.lineWidth = 2;
      c.stroke();
    }
    arc(a * deg, -pi / 2, 1);
    line(0, 180, 640, 180);
    const x = 155 * sin(a * deg),
      y = 155 * cos(a * deg),
      q = (n * sin(a * deg)) / m;
    arrow(320 - x, 180 - y, 320, 180, 1);
    arrow(320, 180, 320 + x, 180 - y, 2);
    if (q <= 1) arrow(320, 180, 320 + 155 * q, 180 + 155 * sqrt(1 - q * q), 0);
    if (q <= 1) arc(Math.asin(q), pi / 2, 0);
    return q > 1 ? '全反射' : '折射角 ' + fmt(Math.asin(q) / deg) + '°';
  },
);
add(
  'lens',
  '薄透镜成像',
  /透镜|焦距/,
  [
    ['焦距', -8, 8, 4, 0.5],
    ['物距', 1, 12, 9, 0.5],
  ],
  ({ line, arrow, dot, dash, badge, c, col }, [f, u]) => {
    if (!f) return '焦距不能为零';
    const v = (f * u) / (u - f),
      s = 290 / max(12, Number.isFinite(v) ? abs(v) : 0);
    line(10, 180, 630, 180);
    c.beginPath();
    if (f > 0) {
      c.moveTo(320, 17);
      c.quadraticCurveTo(360, 180, 320, 343);
      c.quadraticCurveTo(280, 180, 320, 17);
    } else {
      c.moveTo(297, 17);
      c.lineTo(343, 17);
      c.quadraticCurveTo(310, 180, 343, 343);
      c.lineTo(297, 343);
      c.quadraticCurveTo(330, 180, 297, 17);
    }
    c.fillStyle = col(4) + '42';
    c.strokeStyle = col(4);
    c.fill();
    c.stroke();
    const H = Number.isFinite(v) ? min(45, (136 * u) / abs(v)) : 45,
      ox = 320 - u * s,
      oy = 180 - H;
    function ray(h, slope, i) {
      const y = 180 + h;
      line(ox, oy, 320, y, i);
      arrow(ox, oy, (ox + 320) / 2, (oy + y) / 2, i);
      line(320, y, 630, y + 310 * slope, i);
      const w = min(158, 125 / max(0.1, abs(slope)));
      arrow(320, y, 320 + w, y + w * slope, i);
      if (v < 0) dash(320, y, 320 + s * v, 180 + (H * v) / u, i);
    }
    ray(-H, H / (s * f), 0);
    ray(0, H / (s * u), 2);
    if (Number.isFinite(v)) {
      ray((H * v) / u, 0, 4);
      arrow(320 + v * s, 180, 320 + v * s, 180 + (H * v) / u, 3, 3);
    }
    arrow(ox, 180, ox, oy, 1, 3);
    for (const sign of [-1, 1]) {
      const x = 320 + sign * s * f;
      dot(x, 180, 4);
      badge(sign === 1 ? 'F′' : 'F', x, 204);
    }
    return (
      '像距 ' +
      fmt(v) +
      ' · 放大率 ' +
      fmt(-v / u) +
      (v < 0 ? ' · 虚像' : v === Infinity ? ' · 平行出射' : ' · 实像')
    );
  },
);
add(
  'wave',
  '行波、驻波与干涉',
  /行波|驻波|波动|波的传播|干涉|叠加原理/,
  [
    ['空间频率', 1, 6, 2],
    ['反向波振幅', 0, 1, 1, 0.05],
    ['相位', 0, 6.28, 0, 0.01],
  ],
  ({ graph, t }, [n, a, p]) => {
    const { curve } = graph(0, 1, -2.2, 2.2),
      u = (x) => sin(tau * (n * x - t)),
      v = (x) => a * sin(tau * (n * x + t) + p);
    curve(u);
    curve(v, 1);
    curve((x) => u(x) + v(x), 2);
    return '紫色为叠加波 · 反向等振幅时形成驻波';
  },
);
add(
  'diffraction',
  '单缝衍射与双缝干涉',
  /衍射|双缝/,
  [
    ['缝宽 / λ', 1, 10, 3, 0.5],
    ['间距 / λ（0 单缝）', 0, 25, 10, 0.5],
  ],
  ({ graph, box }, [a, b]) => {
    const F = (x) => (x ? sin(pi * a * x) / (pi * a * x) : 1) ** 2 * cos(pi * b * x) ** 2;
    const { curve } = graph(-1, 1, 0, 1, [50, 35, 560, 185], 'sin θ', '相对强度');
    curve(F);
    box(50, 260, 560, 64, '#131b2b');
    for (let i = 0; i < 560; i++) box(50 + i, 260, 1, 64, 'rgba(90,255,170,' + sqrt(F(i / 280 - 1)) + ')');
    return '远场近似 · 亮度按平方根增强' + (b && b < a ? ' · 间距小于缝宽，双缝模型不适用' : '');
  },
);
add(
  'gas',
  '理想气体与 PV 循环',
  /气体分子|热力学|PV图|PV 图|热循环/,
  [
    ['温度 K', 200, 600, 300],
    ['体积 L', 2, 20, 10],
    ['循环 0/1', 0, 1, 0],
  ],
  ({ graph, box, dot, t, path }, [T, V, k]) => {
    const u = t * 4,
      v = k ? 5 + 10 * clamp(u) - 10 * clamp(u - 2) : V,
      p = k ? 200 - 100 * clamp(u - 1) + 100 * clamp(u - 3) : (8.314 * T) / v;
    const g = graph(2, 20, 0, 2600, [330, 42, 282, 260], 'V / L', 'P / kPa');
    if (k)
      path(
        [
          [5, 200],
          [15, 200],
          [15, 100],
          [5, 100],
          [5, 200],
        ].map(([x, y]) => [g.X(x), g.Y(y)]),
        0,
      );
    else g.curve((x) => (8.314 * T) / x);
    g.active(g.X(v), g.Y(p), 5, 1);
    box(20, 40, v * 12, 260, 0, true);
    for (let i = 0; i < 50; i++) {
      const r = t * sqrt((p * v) / 8.314) * 0.4;
      dot(25 + (v * 12 - 10) * abs(sin(i * 71 + r)), 45 + 250 * abs(cos(i * 31 + r * (1 + (i % 4)))), 3, 2);
    }
    return (
      '1 mol · ' +
      fmt(v) +
      ' L · ' +
      fmt(p) +
      ' kPa · 分子仅示意' +
      (k ? ' · 矩形循环净功 1000 J' : ' · 等温')
    );
  },
);

export function kepler(M, e) {
  let E = M < pi ? M + e / 2 : M - e / 2;
  for (let i = 0; i < 12; i++) E -= (E - e * sin(E) - M) / (1 - e * cos(E));
  return E;
}
add(
  'orbit',
  '开普勒轨道与双星',
  /开普勒|行星|天体力学|双星|公转|椭圆轨道|圆周运动|太阳系/,
  [
    ['偏心率', 0, 0.95, 0.5, 0.01],
    ['半长轴 AU', 0.5, 5, 1, 0.1],
    ['伴星质量 M☉', 0, 3, 0, 0.05],
    ['倾角 °', 0, 90, 15],
    ['太阳系 0/1', 0, 1, 0],
  ],
  ({ path, dot, t, rot, arrow, sphere, linear, badge, dash, line }, [e, a, m, i, k]) => {
    for (let j = 0; j < 640; j += 40) {
      line(j, 0, j, 360, '#7facc41a', 1);
      if (j < 360) line(0, j, 640, j, '#7facc41a', 1);
    }
    const P = project([rot[0] - 0.36, rot[1] + 0.69], k ? 150 : min(167, 164 / (1 + e * 0.33))),
      point = (E, s) =>
        P(
          s * (cos(E) - e),
          s * sqrt(1 - e * e) * sin(E) * cos(i * deg),
          s * sqrt(1 - e * e) * sin(E) * sin(i * deg),
        ).slice(0, 2);
    const T = sqrt(a ** 3 / (1 + m)),
      E = kepler(tau * t, e);
    if (k) {
      sphere(320, 180, 10, 1, true);
      [0.387, 0.723, 1, 1.524, 5.203, 9.54, 19.19, 30.06].forEach((r, j) => {
        const R = 0.2 + 0.11 * j,
          q = (20 * t * tau) / r ** 1.5,
          pt = (u) => P(R * cos(u), R * sin(u), 0).slice(0, 2);
        path(
          Array.from({ length: 101 }, (_, l) => pt((tau * l) / 100)),
          '#8694a688',
          1,
        );
        sphere(...pt(q), 5, j);
      });
      return '太阳系八行星 · 简化共面圆轨道，半径与大小不按比例 · ' + fmt(20 * t) + ' 年';
    }
    const bodies = [];
    for (const [j, s] of [-m / (1 + m), 1 / (1 + m)].entries()) {
      const q = point(E, s);
      bodies.push([q, j]);
      if (!s) continue;
      const near = point(0, s),
        far = point(pi, s);
      dash(...near, ...far, '#7ba4b866', 1);
      path(
        Array.from({ length: 241 }, (_, l) => point((tau * l) / 240, s)),
        j ? 0 : 2,
        1.7,
      );
      path(
        [
          [320, 180],
          ...Array.from({ length: 61 }, (_, l) => point(kepler((tau * (1 + t - 0.1 + l / 600)) % tau, e), s)),
        ],
        linear(320, 180, ...q, '#60dbd553', '#29bfaec4'),
        1,
        true,
      );
      line(320, 180, ...q, 1, 2);
      const [X, Y] = point(E + 0.001, s),
        [u, v] = point(E - 0.001, s),
        scale = 59 / max(0.00001, Math.hypot(X - u, Y - v));
      const x = q[0] + (X - u) * scale,
        y = q[1] + (Y - v) * scale;
      arrow(...q, x, y, 2, 3);
      if (j) {
        const vx = clamp(x + 16, 17, 620),
          vy = clamp(y - 14, 14, 346);
        badge('v', vx, vy, 2);
        if (Math.hypot(q[0] - 320, q[1] - 180) > 45) badge('r', (320 + q[0]) / 2, (180 + q[1]) / 2, 1);
        if (!m) {
          dot(...near, 3, 0);
          dot(...far, 3, 0);
          for (const [label, pos, sign] of [
            ['近日点', near, 1],
            ['远日点', far, -1],
          ]) {
            const bx = clamp(pos[0] + sign * 52, 38, 602),
              by = clamp(pos[1] + sign * 21, 16, 344);
            badge(label, bx, abs(bx - vx) < 51 && abs(by - vy) < 29 ? by + (by < 180 ? 46 : -46) : by);
          }

          dot(near[0] + far[0] - 320, near[1] + far[1] - 180, 3, 2, true);
        }
      }
    }
    for (const [q, j] of bodies) sphere(...q, j ? 8 : 12, j ? 4 : 1, !j);
    return (
      '拖动旋转 · 周期 ' +
      fmt(T) +
      ' 年 · 间距 ' +
      fmt(a * (1 - e * cos(E))) +
      ' AU · 阴影为最近 0.1 周期扫过面积'
    );
  },
);
add(
  'escape',
  '宇宙速度与霍曼转移',
  /逃逸|宇宙速度|霍曼|转移轨道/,
  [
    ['速度 / 圆轨道速度', 0.5, 1.7, 1.2, 0.01],
    ['目标半径比', 1, 5, 2, 0.1],
    ['霍曼 0/1', 0, 1, 0],
  ],
  ({ dot, path, t, sphere }, [v, r, k]) => {
    const s = 145 / (k ? r : 3);
    sphere(320, 180, 10, 1, true);
    dot(320, 180, s, 0, true);
    let x = 1,
      y = 0,
      u = 0,
      w = k ? sqrt((2 * r) / (1 + r)) : v;
    if (k) dot(320, 180, s * r, 2, true);
    const dt = (k ? pi * ((1 + r) / 2) ** 1.5 : tau * 1.5) / 3000,
      pts = [];
    for (let i = 0; i <= round(t * 3000); i++) {
      pts.push([320 + s * x, 180 - s * y]);
      const d = (x * x + y * y) ** 1.5;
      u -= (dt * x) / d;
      w -= (dt * y) / d;
      x += dt * u;
      y += dt * w;
    }
    path(pts, 3);
    sphere(...pts[pts.length - 1], 6, 4);
    return k
      ? '两次变速 Δv / v₁ = ' +
          fmt(sqrt((2 * r) / (1 + r)) - 1) +
          '，' +
          fmt((1 - sqrt(2 / (1 + r))) / sqrt(r))
      : '点质量数值近似 · ' +
          (v >= sqrt(2) ? '逃逸' : v === 1 ? '圆轨道' : '椭圆轨道') +
          ' · 视窗外轨迹被裁剪';
  },
);
add(
  'gravity',
  '三体引力与拉格朗日点',
  /限制性三体|三体|拉格朗日点/,
  [
    ['次星质量占比', 0.01, 0.5, 0.1, 0.01],
    ['L₄ 附近扰动', -0.1, 0.1, 0, 0.01],
  ],
  ({ dot, text, path, t, sphere }, [m, h]) => {
    const P = (x, y) => [300 + 128 * x, 180 - 128 * y],
      r = (x) => x - ((1 - m) * (x + m)) / abs(x + m) ** 3 - (m * (x - 1 + m)) / abs(x - 1 + m) ** 3;
    for (const [i, p] of [
      [-m, 1 - m],
      [1 - m, 3],
      [-3, -m],
    ].entries()) {
      let [a, b] = p;
      for (let j = 0; j < 60; j++) {
        const x = (a + b) / 2;
        if (r(x) > 0) b = x;
        else a = x;
      }
      dot(...P(a, 0), 3, 1);
      text('L' + (i + 1), P(a, 0)[0], 160);
    }
    for (const j of [1, -1]) text(j > 0 ? 'L4' : 'L5', ...P(0.5 - m, j * 0.866), 0);
    sphere(...P(-m, 0), 10, 1, true);
    sphere(...P(1 - m, 0), 7, 2);
    let x = 0.5 - m + h,
      y = sqrt(3) / 2,
      u = 0,
      v = 0;
    const pts = [];
    for (let i = 0; i <= floor(t * 3000); i++) {
      const a = (1 - m) / Math.hypot(x + m, y) ** 3,
        b = m / Math.hypot(x + m - 1, y) ** 3;
      const f = 2 * v + x - a * (x + m) - b * (x + m - 1),
        g = -2 * u + y - (a + b) * y;
      u += 0.004 * f;
      v += 0.004 * g;
      x += 0.004 * u;
      y += 0.004 * v;
      pts.push(P(x, y));
    }
    path(pts, 3);
    dot(...P(x, y), 4, 3);
    return '圆型限制性三体 · 共转坐标系，红点为试验粒子，短时数值近似';
  },
);
add(
  'quantum',
  '无限深势阱与量子叠加',
  /量子力学|波函数|势阱|量子叠加|量子物理/,
  [
    ['量子数 n', 1, 7, 1],
    ['相邻态权重', 0, 1, 0.3, 0.01],
  ],
  ({ graph, t }, [n, p]) => {
    const w = (x, fn) =>
      sqrt(2 * (1 - p)) * sin(n * pi * x) * fn(-tau * t * n * n) +
      sqrt(2 * p) * sin((n + 1) * pi * x) * fn(-tau * t * (n + 1) ** 2);
    const g = graph(0, 1, -2, 4);
    g.curve((x) => w(x, cos), 0);
    g.curve((x) => w(x, sin), 1);
    g.curve((x) => w(x, cos) ** 2 + w(x, sin) ** 2, 2);
    return (
      '单位宽度 · 青 Re ψ，橙 Im ψ，紫 |ψ|² · 能量期望 / E₁ = ' + fmt((1 - p) * n * n + p * (n + 1) ** 2)
    );
  },
);
add(
  'tunnel',
  '矩形势垒穿透',
  /隧穿|势垒穿透/,
  [
    ['能量 E', 0.1, 5, 1, 0.1],
    ['高度 V', 0.1, 5, 2, 0.1],
    ['宽度 L', 0.1, 4, 1, 0.1],
  ],
  ({ graph, box, t }, [E, V, L]) => {
    const d = V - E,
      q = sqrt(abs(d)),
      k = sqrt(E),
      s = d > 0 ? Math.sinh(q * L) : sin(q * L);
    const T = 1 / (1 + (V * V * (abs(d) < 1e-10 ? L * L : (s * s) / abs(d))) / (4 * E)),
      A = sqrt(T);
    const g = graph(-5, 9, -2.1, 2.1);
    box(g.X(0), 30, g.X(L) - g.X(0), 285, '#e48c3333');
    const u = (x) => (abs(d) < 1e-10 ? 1 : d > 0 ? Math.cosh(q * x) : cos(q * x)),
      v = (x) => (abs(d) < 1e-10 ? x : (d > 0 ? Math.sinh(q * x) : sin(q * x)) / q);
    g.curve((x) => {
      const z = x - L,
        ph = tau * t;
      if (x >= L) return A * cos(k * z - ph);
      const f = (y) => A * (u(y) * cos(ph) + k * v(y) * sin(ph));
      return x >= 0
        ? f(z)
        : f(-L) * cos(k * x) + (A * (d * v(-L) * cos(ph) + k * u(-L) * sin(ph)) * sin(k * x)) / k;
    });
    return '定态散射实部，橙区为势垒 · ℏ²/(2m)=1 · 透射率 ' + fmt(T) + ' · 反射率 ' + fmt(1 - T);
  },
);
add(
  'bloch',
  '布洛赫球',
  /量子比特|布洛赫|量子态旋转|量子测量/,
  [
    ['θ °', 0, 180, 60],
    ['φ °', 0, 360, 45],
  ],
  ({ rot, t, arrow, dot, path }, [a, b]) => {
    const P = project(rot, 145),
      q = b * deg + t * tau;
    dot(320, 180, 145, 0, true);
    path(
      Array.from({ length: 101 }, (_, i) => P(cos((tau * i) / 100), sin((tau * i) / 100), 0)),
      2,
    );
    for (const v of [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
      [sin(a * deg) * cos(q), sin(a * deg) * sin(q), cos(a * deg)],
    ])
      arrow(320, 180, ...P(...v).slice(0, 2), v[2] === cos(a * deg) ? 1 : 0);
    return (
      '绕 z 轴旋转 · P(0) = ' + fmt(cos((a * deg) / 2) ** 2) + ' · P(1) = ' + fmt(sin((a * deg) / 2) ** 2)
    );
  },
);
add(
  'cloud',
  '氢原子电子云',
  /电子云|原子轨道|概率云|电子轨道|(?:1s|2p(?:_?z)?)\s*轨道/i,
  [['1s / 2p_z', 1, 2, 2]],
  ({ rot, dot, c }, [k]) => {
    const P = project(rot, k === 1 ? 45 : 17);
    let seed = 37;
    const r = () => ((seed = Math.imul(seed, 16807) >>> 0) + 1) / 4294967297;
    c.globalAlpha = 0.23;
    for (let i = 0; i < 3500; i++) {
      let d = 0;
      for (let j = 0; j < (k === 1 ? 3 : 5); j++) d -= log(r()) / (k === 1 ? 2 : 1);
      const u = k === 1 ? 2 * r() - 1 : Math.cbrt(2 * r() - 1),
        a = tau * r(),
        s = sqrt(1 - u * u) * d;
      dot(...P(s * cos(a), s * sin(a), d * u).slice(0, 2), 1.6, u > 0 || k === 1 ? 0 : 2);
    }
    return '拖动旋转 · 依 |ψ|² 采样，2p 两种颜色代表波函数异号，点不表示运动轨迹';
  },
);
