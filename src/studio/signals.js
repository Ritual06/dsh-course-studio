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

const band = (g, i, n, x, y, label, a = 0, b = 1) =>
  g(a, b, -y, y, [48, 23 + (i * 350) / n, 560, 350 / n - 48], x, label);

add(
  'signal',
  '信号变换与采样',
  /连续信号|离散信号|正弦波|正弦信号|波形|平移|翻转|伸缩|采样|混叠|奈奎斯特|信号与系统/,
  [
    ['振幅', 0.1, 2, 1, 0.1],
    ['频率 Hz', 1, 30, 5],
    ['时间缩放', -3, 3, 1, 0.1],
    ['延迟 s', -1, 1, 0, 0.01],
    ['采样 Hz', 2, 100, 12],
  ],
  ({ graph, dot, line, t, expr, f }, [a, b, k, d, n]) => {
    const g = band(graph, 0, 2, '时间 s', 2, '原信号'),
      h = band(graph, 1, 2, '时间 s', 2, '变换与采样');
    const F = expr.length ? (x) => f(0, x) : (x) => a * sin(tau * b * x),
      G = (x) => F(k * (x - d));
    g.curve(F);
    h.curve(G, 2);
    let j = 0;
    for (let i = 0; i <= n; i++) {
      const x = i / n;
      line(h.X(x), h.base, h.X(x), h.Y(G(x)), 1);
      dot(h.X(x), h.Y(G(x)), 3, 1);
      if (x <= t) j = i;
    }
    h.active(h.X(j / n), h.Y(G(j / n)), 6, 3);
    return (
      'x(k(t−d)) · 样值 ' +
      fmt(G(j / n)) +
      (expr.length
        ? ''
        : ' · 折叠频率 ' +
          fmt(abs(b * k - round((b * k) / n) * n)) +
          ' Hz' +
          (2 * abs(b * k) >= n ? ' · 达到或超过奈奎斯特频率' : ''))
    );
  },
);
function prepareConvolution(f, g, L = 6, n = 300) {
  const grid = new Float64Array(n), left = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    grid[i] = L * ((2 * i + 1) / n - 1);
    left[i] = f(grid[i]);
  }
  return t => {
    let sum = 0;
    for (let i = 0; i < n; i++) sum += left[i] * g(t - grid[i]);
    return (sum * 2 * L) / n;
  };
}
export function convolution(f, g, t, L = 6, n = 300) {
  return prepareConvolution(f, g, L, n)(t);
}
add(
  'convolution',
  '卷积逐步演示',
  /卷积|convolution/i,
  [
    ['脉宽 a', 0.2, 3, 2, 0.1],
    ['脉宽 b', 0.2, 3, 1, 0.1],
  ],
  ({ graph, t, expr, f, cache }, [a, b]) => {
    const F = expr[0] ? (x) => f(0, x) : (x) => +(x >= 0 && x < a),
      G = expr[1] ? (x) => f(1, x) : (x) => +(x >= 0 && x < b),
      z = 8 * t - 2;
    const frame = frameCache(cache, expr);
    const H = expr.length
      ? (frame.integral ??= prepareConvolution(F, G))
      : (x) => max(0, min(a, x) - max(0, x - b));
    const resolution = 250;
    const current = H(z);
    // Use fixed abscissas for the trace, but always integrate the exact playhead separately.
    const trace = (x) => {
      if (x === z) return current;
      const values = (frame.trace ??= []);
      const index = round(((x + 2) * resolution) / 8);
      return (values[index] ??= H(x));
    };
    const fs = [F, (x) => G(z - x), (x) => F(x) * G(z - x), H];
    fs.forEach((fn, i) => {
      const { curve, X, Y, base, active } = graph(
        -2,
        6,
        expr.length ? -2 : 0,
        i === 3 ? 3.2 : 1.2,
        [54, 24 + i * 89, 555, 45],
        '',
        ['x(τ)', 'h(t−τ)', '乘积', 'y(t)'][i],
      );
      const jumps = expr.length ? [] : [[0, a], [z - b, z], [0, a, z - b, z], []][i];
      if (i === 3 && expr.length) curve(trace, i, -2, 6, false, resolution, [], z);
      else curve(fn, i === 2 ? 1 : i, -2, i === 3 ? z : 6, i === 2, expr.length ? resolution : 800, jumps);
      if (i === 3) active(X(z), Y(current), 4, 3);
    });
    return (
      't = ' +
      fmt(z) +
      ' · 卷积 = ' +
      fmt(current) +
      (expr.length ? ' · 自定义信号在 [−6,6] 数值积分，图示局部区间' : ' · 单位矩形脉冲重叠长度')
    );
  },
);
add(
  'fourier',
  '傅里叶级数',
  /傅里叶级数|谐波|方波|锯齿波/,
  [
    ['初始项数', 1, 30, 2],
    ['方波 1 / 锯齿 2', 1, 2, 1],
  ],
  ({ graph, t }, [n, k]) => {
    n += floor(20 * t);
    const g = graph(-pi, pi, -1.5, 1.5);
    g.curve((x) => (k === 1 ? Math.sign(sin(x)) : x / pi), 1, -pi, pi, false, 901, k === 1 ? [0] : []);
    g.curve((x) => {
      let s = 0;
      for (let i = 1; i <= n; i++) {
        const j = k === 1 ? 2 * i - 1 : i;
        s += ((k === 1 ? 4 : 2 * (-1) ** (i + 1)) * sin(j * x)) / j / pi;
      }
      return s;
    });
    return n + ' 项 · 观察间断点附近的吉布斯现象';
  },
);
export function fft(x) {
  const n = x.length;
  if (n === 1) return [[x[0], 0]];
  const a = fft(x.filter((_, i) => !(i % 2))),
    b = fft(x.filter((_, i) => i % 2));
  return x.map((_, i) => {
    const j = i % (n / 2),
      u = (tau * i) / n,
      [r, s] = b[j];
    return [a[j][0] + r * cos(u) + s * sin(u), a[j][1] + s * cos(u) - r * sin(u)];
  });
}
add(
  'fft',
  '时域与 FFT 频谱',
  /傅里叶变换|FFT|频谱|时域与频域/i,
  [
    ['频率 a Hz', 1, 100, 6],
    ['频率 b Hz', 1, 100, 17],
    ['振幅 c', 0, 2, 0.5, 0.05],
    ['采样率 2ⁿ', 4, 8, 7],
  ],
  ({ graph, t, f, expr, box, dot, cache }, [a, b, c, k]) => {
    const n = 2 ** k,
      F = expr.length ? (x) => f(0, x) : (x) => sin(tau * a * x) + c * sin(tau * b * x);
    const frame = frameCache(cache, expr);
    const data = (frame.samples ??= Array.from({ length: n }, (_, i) => F(i / n)));
    const s = (frame.spectrum ??= fft(data)
      .slice(0, n / 2 + 1)
      .map(([x, y], i) => (Math.hypot(x, y) * (i && i < n / 2 ? 2 : 1)) / n));
    const g = band(graph, 0, 2, '时间 s', 3, '波形');
    g.curve(F);
    data.forEach((y, i) => dot(g.X(i / n), g.Y(y), 1.8, 1));
    const h = graph(0, n / 2, 0, max(1, ...s) * 1.1, [48, 207, 560, 110], 'Hz', '单边幅度');
    s.forEach((v, i) => box(h.X(i) - 1, h.base, 3, h.Y(v) - h.base, i === round((t * n) / 2) ? 1 : 2));
    return (
      '采样率 ' + n + ' Hz · 1 s 矩形窗 · ' + round((t * n) / 2) + ' Hz 幅值 ' + fmt(s[round((t * n) / 2)])
    );
  },
);
add(
  'filter',
  '滤波与伯德图',
  /低通|高通|滤波器|伯德图|波特图|频率响应|Bode/i,
  [
    ['截止频率 Hz', 1, 1000, 100],
    ['阶数', 1, 6, 1],
    ['低通 1 / 高通 2', 1, 2, 1],
  ],
  ({ graph, t, dot }, [f, n, k]) => {
    const mag = (x) => -10 * n * Math.log10(1 + (10 ** x / f) ** (k === 1 ? 2 : -2)),
      phase = (x) => n * ((k === 1 ? 0 : 90) - (Math.atan(10 ** x / f) * 180) / pi);
    [mag, phase].forEach((fn, i) => {
      const g = graph(
        0,
        4,
        i ? -540 : -480,
        i ? 540 : 0,
        [55, 28 + 175 * i, 550, 113],
        'log₁₀(f / Hz)',
        i ? '相位 °' : '增益 dB',
      );
      g.curve(fn, i);
      g.active(g.X(4 * t), g.Y(fn(4 * t)), 5, 2);
    });
    return (
      '相同一阶节级联 · 每节截止 ' +
      f +
      ' Hz · ' +
      fmt(10 ** (4 * t)) +
      ' Hz → ' +
      fmt(mag(4 * t)) +
      ' dB，' +
      fmt(phase(4 * t)) +
      '°'
    );
  },
);
add(
  'poles',
  '零极点与收敛域',
  /拉普拉斯|零极点|复平面|Z变换|Z 变换|收敛域|系统稳定性/i,
  [
    ['极点实部', -2, 2, -0.6, 0.05],
    ['虚部绝对值', 0, 2, 0.6, 0.05],
    ['零点', -2, 2, 0, 0.1],
    ['s 平面 1 / z 平面 2', 1, 2, 1],
  ],
  ({ graph, line, dot, box, t, c }, [a, b, z, k]) => {
    const { X, Y } = graph(-2, 2, -2, 2, [170, 25, 310, 310], 'Re', 'Im'),
      r = Math.hypot(a, b);
    if (k === 2) {
      dot(X(0), Y(0), 77.5, 2, true);
      c.save();
      c.beginPath();
      c.rect(170, 25, 310, 310);
      c.arc(X(0), Y(0), r * 77.5, 0, tau);
      c.clip('evenodd');
      box(170, 25, 310, 310, '#119f9733');
      c.restore();
    } else box(X(a), 25, 480 - X(a), 310, '#119f9733');
    for (const y of [b, -b]) for (const s of [-1, 1]) line(X(a) - 6, Y(y) - 6 * s, X(a) + 6, Y(y) + 6 * s, 3);
    dot(X(z), Y(0), 6, 0, true);
    return (
      '假设因果且无相消 · × 极点 ○ 零点 · ROC ' +
      (k === 1 ? 'Re(s) > ' + a : '|z| > ' + fmt(r)) +
      ' · ' +
      ((k === 1 ? a < 0 : r < 1) ? '稳定' : '非 BIBO 稳定')
    );
  },
);
export function stepResponse(t, w, z) {
  const b = sqrt(abs(1 - z * z)),
    u = w * t;
  if (abs(z - 1) < 1e-8) return 1 - exp(-u) * (1 + u);
  if (z < 1) return 1 - exp(-z * u) * (cos(b * u) + (z / b) * sin(b * u));
  return 1 - ((z + b) * exp((-z + b) * u) - (z - b) * exp((-z - b) * u)) / (2 * b);
}
add(
  'control',
  '反馈、根轨迹与阶跃响应',
  /根轨迹|反馈|自动控制|阶跃响应|阻尼比/,
  [
    ['增益 K', 0.1, 20, 4, 0.1],
    ['系数 a', 0.1, 5, 1, 0.1],
  ],
  ({ graph, dot, t }, [K, a]) => {
    const g = graph(-5, 1, -5, 5, [45, 47, 220, 225], 'Re', '闭环极点 Im'),
      h = graph(0, 12, 0, 2, [329, 47, 270, 225], '时间', '阶跃');
    for (let i = 0; i < 202; i++) {
      const k = i === 201 ? K : i / 10;
      for (const s of [-1, 1])
        dot(
          g.X(-a / 2 + s * sqrt(max(0, (a * a) / 4 - k))),
          g.Y(s * sqrt(max(0, k - (a * a) / 4))),
          i === 201 ? 5 : 1.5,
          i === 201 ? 1 : 0,
        );
    }
    const F = (x) => stepResponse(x, sqrt(K), a / (2 * sqrt(K)));
    h.curve(F);
    h.active(h.X(12 * t), h.Y(F(12 * t)), 5, 1);
    return '单位负反馈 · 开环 K/[s(s+a)] · y = ' + fmt(F(12 * t));
  },
);
function resistor({ path, text }, x, y, w, label) {
  path(
    [
      [x, y],
      [x + w * 0.16, y],
      ...Array.from({ length: 7 }, (_, i) => [x + w * (0.21 + i * 0.095), y + 9 * (-1) ** i]),
      [x + w * 0.84, y],
      [x + w, y],
    ],
    0,
  );
  text(label, x + w / 2, y - 17, 0);
}
add(
  'circuit',
  'RC、RL、RLC 暂态与示波器',
  /RC\s*(?:电路|充电|放电|暂态)|RL\s*电路|RLC|电路分析|暂态|示波器|电容充电/i,
  [
    ['RC 1 / RL 2 / RLC 3', 1, 3, 1],
    ['R Ω', 1, 200, 20],
    ['C μF', 1, 500, 100],
    ['L mH', 1, 200, 50],
    ['电源 V', 1, 24, 5],
  ],
  (d, [k, R, C, L, V]) => {
    const { path, line, dot, text, graph, t, arrow } = d;
    C /= 1e6;
    L /= 1000;
    path([
      [40, 91],
      [40, 50],
      [110, 50],
    ]);
    dot(40, 110, 19, 1, true);
    text('+', 40, 108);
    text('−', 40, 124);
    path([
      [40, 129],
      [40, 160],
      [580, 160],
      [580, 50],
      [510, 50],
    ]);
    resistor(d, 110, 50, 155, 'R');
    line(265, 50, 275, 50);
    if (k !== 1) {
      d.c.beginPath();
      d.c.moveTo(275, 50);
      for (let j = 0; j < 5; j++) d.c.arc(288.5 + 27 * j, 50, 13.5, pi, 2 * pi);
      d.c.strokeStyle = d.col(2);
      d.c.lineWidth = 2.5;
      d.c.stroke();
      text('L', 345, 23, 2);
    } else line(275, 50, 410, 50);
    if (k !== 2) {
      line(410, 50, 455, 50);
      line(455, 30, 455, 70, 1, 3);
      line(465, 30, 465, 70, 1, 3);
      line(465, 50, 510, 50);
      text('C', 460, 22, 1);
    } else line(410, 50, 510, 50);
    const w = 1 / sqrt(L * C),
      z = (R / 2) * sqrt(C / L),
      T = k === 1 ? 6 * R * C : k === 2 ? (6 * L) / R : 12 / w;
    const F = (x) => (k === 3 ? stepResponse(x * T, w, z) : 1 - exp(-6 * x)),
      v = F(t),
      I = k === 2 ? (v * V) / R : (C * V * (F(t + 1e-6) - v)) / (T * 1e-6);
    const g = graph(0, T * 1000, 0, V * 2, [50, 202, 555, 110], 'ms', k === 2 ? '电阻电压 V' : '电容电压 V');
    g.curve((x) => V * F(x / (T * 1000)));
    g.active(g.X(T * t * 1000), g.Y(V * v), 5, 1);
    if (abs(I) > 1e-12) arrow(250, 103, 250 + Math.sign(I) * 100, 103, 3);
    d.badge('i = ' + fmt(I) + ' A', 440, 103, 3);
    return (
      '零初始串联阶跃 · t = ' +
      fmt(t * T * 1000) +
      ' ms · 输出 ' +
      fmt(V * v) +
      ' V · ' +
      (k === 3 ? 'ζ = ' + fmt(z) : 'τ = ' + fmt((T / 6) * 1000) + ' ms')
    );
  },
);
add(
  'networkDC',
  '节点、网孔与戴维南等效',
  /节点电|网孔|基尔霍夫|戴维南|电阻|欧姆定律|KCL|KVL/i,
  [
    ['电源 V', 1, 24, 12],
    ['R₁ Ω', 1, 100, 10],
    ['R₂ Ω', 1, 100, 20],
    ['负载 Ω', 1, 100, 20],
    ['等效 0/1', 0, 1, 0],
  ],
  (d, [V, a, b, r, k]) => {
    const { text, path, dot, arrow } = d,
      U = (V * b) / (a + b),
      R = (a * b) / (a + b),
      u = (U * r) / (R + r),
      i = u / r;
    path([
      [65, 140],
      [65, 80],
      [120, 80],
    ]);
    resistor(d, 120, 80, 200, k ? 'Rth' : 'R₁');
    path([
      [320, 80],
      [540, 80],
      [540, 160],
    ]);
    path([
      [540, 215],
      [540, 290],
      [65, 290],
      [65, 200],
    ]);
    dot(65, 170, 30, 1, true);
    text('+', 65, 164);
    text('−', 65, 187);
    d.badge(fmt(k ? U : V) + ' V', 141, 170, 1);
    for (const [x, label] of k
      ? [[540, 'RL']]
      : [
          [540, 'RL'],
          [320, 'R₂'],
        ]) {
      path([
        [x, 80],
        [x, 160],
        [x - 15, 160],
        [x - 15, 215],
        [x + 15, 215],
        [x + 15, 160],
        [x, 160],
      ]);
      path([
        [x, 215],
        [x, 290],
      ]);
      text(label, x + 36, 193, 2);
    }
    dot(320, 80);
    text(fmt(u) + ' V', 365, 56);
    arrow(410, 112, 490, 112, 3);
    d.badge(fmt(i) + ' A', 450, 139, 3);
    return (
      'Uth = ' +
      fmt(U) +
      ' V · Rth = ' +
      fmt(R) +
      ' Ω · I负载 = ' +
      fmt(i) +
      ' A\n原网络网孔电流 ' +
      fmt((V - u) / a) +
      '、' +
      fmt(i) +
      ' A · KCL 残差 ' +
      fmt((V - u) / a - u / b - i) +
      ' A'
    );
  },
);
add(
  'phasor',
  '交流相量',
  /相量|复指数|阻抗|交流电/,
  [
    ['R', 1, 50, 10],
    ['感抗', 0, 50, 20],
    ['容抗', 0, 50, 10],
  ],
  ({ arrow, t }, [a, b, c]) => {
    const u = t * tau,
      P = (x, y) => [320 + 2.2 * (x * cos(u) - y * sin(u)), 180 - 2.2 * (x * sin(u) + y * cos(u))];
    arrow(320, 180, ...P(a, 0), 0);
    arrow(...P(a, 0), ...P(a, b), 1);
    arrow(...P(a, b), ...P(a, b - c), 3);
    arrow(320, 180, ...P(a, b - c), 2, 4);
    return (
      '单位电流 · 青 R，橙 L，红 C，紫合成 · |Z| = ' +
      fmt(Math.hypot(a, b - c)) +
      ' Ω · φ = ' +
      fmt((atan2(b - c, a) * 180) / pi) +
      '°'
    );
  },
);
add(
  'electronics',
  '二极管、三极管与运放',
  /二极管|三极管|运算放大|运放|晶体管/,
  [
    ['二极管 1 / NPN 2 / 同相运放 3', 1, 3, 1],
    ['β 或电阻比', 1, 150, 50],
    ['基极电流 μA', 1, 100, 25],
  ],
  ({ graph, t, dot }, [k, a, b]) => {
    const r = k === 1 ? 0.8 : k === 2 ? 10 : 1,
      g = graph(
        k === 3 ? -1 : 0,
        r,
        k === 3 ? -12 : 0,
        k === 1 ? 30 : k === 2 ? 16 : 12,
        undefined,
        '输入 V',
        k === 3 ? '输出 V' : '电流 mA',
      );
    const F = (x) =>
        k === 1
          ? 1e-9 * (exp(x / 0.034) - 1)
          : k === 2
            ? ((a * b) / 1000) * (1 - exp(-x / 0.1))
            : clamp(x * (1 + a), -12, 12),
      x = k === 3 ? 2 * t - 1 : r * t;
    g.curve(F);
    g.active(g.X(x), g.Y(F(x)), 5, 1);
    return '简化静态模型 · ' + fmt(x) + ' V → ' + fmt(F(x)) + (k === 3 ? ' V' : ' mA');
  },
);
add(
  'logic',
  '逻辑门与真值表',
  /逻辑门|真值表|异或|与非门|与门|或门|\b(?:XOR|NAND|AND|OR)\s*门/i,
  [
    ['与 / 或 / 异或 / 与非', 1, 4, 1],
    ['A', 0, 1, 1],
    ['B', 0, 1, 0],
  ],
  ({ c, col, box, text, line, dot }, [k, a, b]) => {
    const f = (x, y) => [x & y, x | y, x ^ y, 1 - (x & y)][k - 1];
    const curved = k === 2 || k === 3;
    c.beginPath();
    c.moveTo(130, 125);
    if (curved) {
      c.quadraticCurveTo(205, 121, 245, 175);
      c.quadraticCurveTo(205, 229, 130, 225);
      c.quadraticCurveTo(165, 175, 130, 125);
    } else {
      c.lineTo(190, 125);
      c.arc(190, 175, 50, -pi / 2, pi / 2);
      c.lineTo(130, 225);
    }
    c.closePath();
    c.fillStyle = col(0) + '1c';
    c.fill();
    if (k === 3) {
      c.moveTo(118, 125);
      c.quadraticCurveTo(153, 175, 118, 225);
    }
    c.strokeStyle = col(0);
    c.lineWidth = 3;
    c.stroke();
    if (k === 4) dot(248, 175, 8, 0, true);
    line(k === 4 ? 256 : curved ? 245 : 240, 175, 310, 175);
    dot(310, 175, 10, f(a, b) ? 0 : 3);
    for (const [i, v] of [a, b].entries()) {
      text(v, 42, 155 + i * 50);
      line(55, 150 + i * 50, curved ? 143 : 130, 150 + i * 50, v ? 0 : 3);
    }
    text('A     B     Y', 466, 75);
    for (let i = 0; i < 4; i++)
      text(
        [i >> 1, i % 2, f(i >> 1, i % 2)].join('     '),
        466,
        125 + i * 45,
        i === a * 2 + b ? 1 : null,
        20,
      );
    return '输出 Y = ' + f(a, b);
  },
);
