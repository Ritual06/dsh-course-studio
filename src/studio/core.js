export const { PI: pi, sin, cos, tan, exp, sqrt, abs, log, pow, min, max, atan2, floor, round } = Math;
export const tau = 2 * pi,
  clamp = (v, a = 0, b = 1) => min(b, max(a, v));
export const fmt = (v) => (Number.isFinite(v) ? String(+v.toPrecision(5)) : '未定义');
export const colors = ['#119f97', '#e48c33', '#9081ef', '#dd5777', '#448fec', '#80ac46'];
export const models = new Map();

// Panel creates a fresh cache on changes to the model, parameters, rotation or theme.
// A time-dependent expression must only share intermediate values within one frame.
export function frameCache(cache, expr) {
  return cache && !expr.some(source => /\bt\b/.test(source)) ? cache : {};
}

function parameter([label, min, max, value, step = 1]) {
  const binary = min === 0 && max === 1 && step === 1;
  const names = label.split(' / ').map((s) => s.replace(/ [−-]?\d+$/, ''));
  const choices =
    step >= 1 && names.length > 1 && names.length === 1 + (max - min) / step
      ? min === -1
        ? names.reverse()
        : names
      : binary
        ? ['关', '开']
        : null;
  const title =
    choices === null
      ? label
      : choices[0] === '关'
        ? label.replace(/ 0\/1$/, '')
        : {
            球棍: '显示方式',
            'CH₄': '分子',
            RC: '电路',
            与: '逻辑门',
            点: '图层',
            细胞膜: '观察对象',
            一点: '透视',
            三分: '构图',
            轮廓: '解剖层次',
          }[choices[0]] || '类型';
  return { label, min, max, value, step, choices, title };
}
export function add(id, name, pattern, params, draw, guide = '拖动参数，比较图形和读数的变化。') {
  if (models.has(id)) throw Error(id);
  models.set(id, {
    id,
    name,
    pattern,
    params: params.map(parameter),
    draw,
    guide,
  });
}
export function match(topic) {
  const full = String(topic || '').slice(0, 400);
  const exact = [...models.values()].find((m) => m.name === full);
  if (exact) return exact;
  const focused = full.replace(
    /信号与系统|电路分析|量子物理|化学实验|实验现象|实验器具|实验流程|高等数学|普通物理|量子力学/g,
    '',
  );
  const text = [...models.values()].some((m) => m.pattern.test(focused)) ? focused : full;
  const priority = [
    [/双缝/, 'diffraction'],
    [/(?:丁烷|苯|C6H6|C4H10)的?分子结构/, 'structure'],
    [/^(?:二氧化碳|CO2|NH3|H2O|CH4)$/, 'molecule'],
    [/图像频谱|图像频域/, 'art'],
    [/卷积/, 'convolution'],
    [/滴定曲线/, 'titration'],
    [/石灰水/, 'lab3'],
    [/根轨迹/, 'control'],
    [/傅里叶级数/, 'fourier'],
    [/傅里叶变换|FFT/i, 'fft'],
    [/量子隧穿/, 'tunnel'],
    [/三重积分/, 'volume'],
    [/二重积分/, 'surface'],
    [/向量场|矢量场/, 'vector'],
    [/多体引力/, 'nbody'],
    [/RLC/i, 'circuit'],
    [/电阻网络|电桥/, 'dc'],
    [/电路.*节点|基尔霍夫/, 'networkDC'],
  ];
  const preferred = priority.find(([re]) => re.test(text));
  if (preferred) return models.get(preferred[1]);
  return [...models.values()]
    .map((m) => [m, max(text.includes(m.name) ? m.name.length : 0, text.match(m.pattern)?.[0].length || 0)])
    .sort((a, b) => b[1] - a[1])
    .find((x) => x[1])?.[0];
}
export function pen(c, ink, light = false, tall = false) {
  const palette = light
    ? ['#007972', '#ac5808', '#6451c2', '#c0345b', '#2268bb', '#507824']
    : ['#48d3c2', '#ffb567', '#b6a4ff', '#ff819e', '#7ebaff', '#b1d97b'];
  const col = (i) => (typeof i === 'number' ? palette[i % 6] : i || ink);
  const paper = light ? '#f6fafdf2' : '#16232ff2';
  function gradient(g, ...stops) {
    stops.forEach((v, i) => g.addColorStop(i / (stops.length - 1), col(v)));
    return g;
  }
  const ramps = new Map();
  function linear(x, y, X, Y, ...stops) {
    const key = [x, y, X, Y, ...stops].join('|');
    if (!ramps.has(key)) {
      if (ramps.size >= 64) ramps.clear();
      ramps.set(key, gradient(c.createLinearGradient(x, y, X, Y), ...stops));
    }
    return ramps.get(key);
  }
  function dash(...args) {
    c.save();
    c.setLineDash([4, 5]);
    line(...args);
    c.restore();
  }
  function badge(s, x, y, i, size = 14, limit = 128) {
    c.save();
    c.font = '500 ' + size + 'px system-ui';
    const w = min(limit, c.measureText(String(s))?.width || limit) + 16;
    x = clamp(x, w / 2 + 1, 639 - w / 2);
    y = clamp(y, 14, 346);
    c.beginPath();
    c.roundRect(x - w / 2, y - size / 2 - 5, w, size + 10, 7);
    c.shadowColor = '#09162933';
    c.shadowBlur = 6;
    c.fillStyle = paper;
    c.fill();
    c.shadowBlur = 0;
    text(s, x, y + size * 0.35, i, size, 'center', limit);
    c.restore();
  }
  function sphere(x, y, r, i, glow = false) {
    if (!Number.isFinite(x + y + r)) return;
    if (glow)
      dot(x, y, r * 3.6, gradient(c.createRadialGradient(x, y, 0, x, y, r * 3.6), '#ffbc61a0', '#ffac3900'));
    dot(
      x,
      y,
      r,
      gradient(
        c.createRadialGradient(x - r * 0.32, y - r * 0.4, 0, x, y, r),
        '#fff',
        i,
        i,
        glow ? '#e77c2e' : '#293952',
      ),
    );
    dot(x - r * 0.36, y - r * 0.43, r * 0.1, '#ffffffba');
  }
  function path(points, i, w = 2, fill = false) {
    c.beginPath();
    let start = true;
    for (const [x, y] of points) {
      if (!Number.isFinite(x + y)) {
        start = true;
        continue;
      }
      if (start) c.moveTo(x, y);
      else c.lineTo(x, y);
      start = false;
    }
    c.lineWidth = w;
    c.strokeStyle = c.fillStyle = col(i);
    if (fill) c.fill();
    else c.stroke();
  }
  const line = (x, y, X, Y, i, w) =>
    path(
      [
        [x, y],
        [X, Y],
      ],
      i,
      w,
    );
  function arrow(x, y, X, Y, i, w) {
    const len = Math.hypot(Y - y, X - x);
    if (len < 0.01) return;
    const head = min(len * 0.55, 10 + (w || 2));
    line(x, y, X - ((X - x) * head * 0.65) / len, Y - ((Y - y) * head * 0.65) / len, i, w);
    const a = atan2(Y - y, X - x);
    path(
      [-0.42, 0, 0.42].map((b) => [X - (b ? head : 0) * cos(a + b), Y - (b ? head : 0) * sin(a + b)]),
      i,
      1,
      true,
    );
  }
  function dot(x, y, r = 4, i = 0, outline = false, ry = r) {
    if (!Number.isFinite(x + y + r + ry)) return;
    c.beginPath();
    c.ellipse(x, y, abs(r), abs(ry), 0, 0, tau);
    c.fillStyle = c.strokeStyle = col(i);
    c.lineWidth = 2;
    outline ? c.stroke() : c.fill();
  }
  function text(s, x, y, i, size = 15, align = 'center', width = 580) {
    c.fillStyle = col(i);
    c.textAlign = align;
    c.font =
      '500 ' + size + (/^[−+0-9.e-]+$/.test(s) ? 'px Consolas, monospace' : 'px system-ui, sans-serif');
    c.fillText(String(s), x, y, width);
  }
  function box(x, y, w, h, i, outline = false) {
    c.lineWidth = 1.6;
    c.fillStyle = c.strokeStyle = col(i);
    outline ? c.strokeRect(x, y, w, h) : c.fillRect(x, y, w, h);
  }
  // Narrow stacked plots reflow vertically without stretching strokes or text.
  function graph(x0, x1, y0, y1, rect = [52, 30, 562, 285], label = 'x', vertical = 'y') {
    const [l, top, w, height] = rect,
      t = tall ? top * 1.8 : top,
      h = tall ? height * 1.8 : height,
      X = (x) => l + ((x - x0) * w) / (x1 - x0),
      Y = (y) => t + h - ((y - y0) * h) / (y1 - y0);
    const base = Y(clamp(0, y0, y1));
    function ticks(a, b, count) {
      const raw = (b - a) / count;
      if (!(raw > 0 && Number.isFinite(raw))) return [];
      const unit = 10 ** floor(Math.log10(raw)),
        step = unit * ([1, 2, 2.5, 5, 10].find((n) => unit * n >= raw) || 10);
      return Array.from(
        { length: count + 2 },
        (_, i) => +((Math.ceil(a / step) + i) * step).toPrecision(8),
      ).filter((n) => n >= a && n <= b);
    }
    const xs = ticks(x0, x1, floor(w / (tall ? 90 : 65))),
      ys = ticks(y0, y1, max(2, floor(h / (tall ? 52 : 32))));
    c.save();
    c.globalAlpha = light ? 0.15 : 0.13;
    c.setLineDash([3, 4]);
    for (const x of xs) line(X(x), t, X(x), t + h, ink, 1);
    for (const y of ys) line(l, Y(y), l + w, Y(y), ink, 1);
    c.restore();
    const ax = X(clamp(0, x0, x1));
    c.save();
    c.globalAlpha = 0.58;
    line(l, base, l + w, base, ink, 1.4);
    line(ax, t, ax, t + h, ink, 1.4);
    c.restore();
    for (const x of xs)
      text(fmt(x), X(x), t + h + (tall ? 24 : 16), null, tall ? 20 : 12, 'center', tall ? 72 : 48);
    if (vertical)
      for (const y of ys)
        text(fmt(y), l - 7, Y(y) + (tall ? 6 : 4), null, tall ? 19 : 12, 'right', min(42, l - 8));
    text(label, l + w, t - (tall ? 14 : 9), null, tall ? 21 : 13, 'right');
    text(vertical, l, t - (tall ? 14 : 9), null, tall ? 22 : 14, 'left');
    function active(x, y, r = 5, i = 1) {
      if (!Number.isFinite(x + y) || x < l || x > l + w || y < t || y > t + h) return;
      dash(x, base, x, y, i, 1.25);
      dot(x, y, r + 6, col(i) + '32');
      dot(x, y, r + 1.7, paper);
      dot(x, y, r, i);
    }
    function curve(fn, i = 0, a = x0, b = x1, area = false, n = 900, jumps = [], until = Infinity) {
      c.save();
      c.beginPath();
      c.rect(l, t, w, h);
      c.clip();
      const pts = [];
      const cuts = jumps.filter((x) => x >= a && x <= b).sort((a, b) => a - b);
      for (let k = 0; k <= n; k++) {
        const x = min(until, a + ((b - a) * k) / n),
          y = fn(x);
        while (cuts.length && cuts[0] <= x) {
          const u = cuts.shift(),
            eps = (x1 - x0) * 1e-9;
          pts.push([X(u), Y(fn(u - eps))], [X(u), Y(fn(u + eps))]);
        }
        if (jumps.includes(x)) continue;
        pts.push([X(x), abs(y) > 1e8 ? NaN : Y(y)]);
        if (x === until) break;
      }
      if (area) {
        const fill = linear(0, t, 0, t + h, col(i) + '52', col(i) + '38');
        path([[X(a), base], ...pts, [X(b), base]], fill, 1, true);
      }
      path(pts, i, 2.6);
      c.restore();
    }
    return { X, Y, curve, base, active };
  }
  return { c, ink, path, line, arrow, dot, text, box, graph, badge, dash, sphere, linear, col, paper };
}

// Bond segments and atoms share the same depth order. Stop cylinders at the sphere surfaces.
export function drawAtoms({ sphere, line, linear, text }, atoms, bonds) {
  const paint = [];
  for (const [x, y, z, e, r] of atoms) {
    paint.push([
      z,
      () => {
        sphere(
          x,
          y,
          r,
          {
            H: '#d6ecfa',
            O: '#d94a63',
            C: '#485870',
            N: '#397acb',
            Cl: '#78ab3e',
            F: '#41b5a3',
            Br: '#b76645',
          }[e] || 0,
        );
        text(e, x, y + 5, e === 'H' ? '#253347' : 'white', min(16, r), 'center', r * 1.6);
      },
    ]);
  }
  for (const [a, b, count = 1] of bonds) {
    const [x, y, z, , r] = atoms[a],
      [X, Y, Z, , R] = atoms[b],
      d = Math.hypot(X - x, Y - y);
    if (d < r + R) continue;
    const u = (X - x) / d,
      v = (Y - y) / d;
    for (const side of count === 2 ? [-6, 6] : [0]) {
      const w = count === 2 ? 6 : 10,
        px = x - v * side,
        py = y + u * side;
      const metal = linear(
        px + (v * w) / 2,
        py - (u * w) / 2,
        px - (v * w) / 2,
        py + (u * w) / 2,
        '#51687d',
        '#e1f0ff',
        '#627991',
      );
      for (let j = 0; j < 12; j++) {
        const from = r + ((d - r - R) * j) / 12,
          to = r + ((d - r - R) * (j + 1)) / 12;
        paint.push([
          z + ((Z - z) * (from + to)) / (2 * d),
          () => line(px + u * from, py + v * from, px + u * to, py + v * to, metal, w),
        ]);
      }
    }
  }
  paint.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());
}
