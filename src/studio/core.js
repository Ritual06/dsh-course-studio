export const { PI: pi, sin, cos, tan, exp, sqrt, abs, log, pow, min, max, atan2, floor, round } = Math;
export const tau = 2 * pi,
  clamp = (v, a = 0, b = 1) => min(b, max(a, v));
export const fmt = (v) => (Number.isFinite(v) ? String(+v.toPrecision(5)) : '未定义');
export const colors = ['#119f97', '#e48c33', '#9081ef', '#dd5777', '#448fec', '#80ac46'];
export const models = new Map();
export function add(id, name, pattern, params, draw, guide = '拖动参数，比较图形和读数的变化。') {
  if (models.has(id)) throw Error(id);
  models.set(id, {
    id,
    name,
    pattern,
    params: params.map(([label, min, max, value, step = 1]) => ({ label, min, max, value, step })),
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
export function pen(c, ink) {
  const col = (i) => (typeof i === 'number' ? colors[i % 6] : i || ink);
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
    line(x, y, X, Y, i, w);
    const a = atan2(Y - y, X - x);
    path(
      [-0.42, 0, 0.42].map((b) => [X - (b ? 10 : 0) * cos(a + b), Y - (b ? 10 : 0) * sin(a + b)]),
      i,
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
    c.font = '500 ' + size + 'px system-ui, sans-serif';
    c.fillText(String(s), x, y, width);
  }
  function box(x, y, w, h, i, outline = false) {
    c.lineWidth = 1.6;
    c.fillStyle = c.strokeStyle = col(i);
    outline ? c.strokeRect(x, y, w, h) : c.fillRect(x, y, w, h);
  }
  // Coordinates are in a 640 × 360 logical viewport.
  function graph(x0, x1, y0, y1, rect = [52, 30, 562, 285], label = 'x', vertical = 'y') {
    const [l, t, w, h] = rect,
      X = (x) => l + ((x - x0) * w) / (x1 - x0),
      Y = (y) => t + h - ((y - y0) * h) / (y1 - y0);
    const base = Y(clamp(0, y0, y1));
    c.save();
    c.globalAlpha = 0.17;
    for (let k = 0; k <= 4; k++) {
      line(l, t + (h * k) / 4, l + w, t + (h * k) / 4, ink, 1);
      line(l + (w * k) / 4, t, l + (w * k) / 4, t + h, ink, 1);
    }
    c.restore();
    line(l, base, l + w, base, ink, 1);
    const ax = X(clamp(0, x0, x1));
    line(ax, t, ax, t + h, ink, 1);
    for (const n of [x0, x1]) text(fmt(n), X(n), t + h + 18, null, 13);
    for (const n of [y0, y1]) text(fmt(n), l - 6, Y(n) + 4, null, 12, 'right', 42);
    text(label, l + w / 2, t + h + 19, null, 14);
    text(vertical, l, t - 9, null, 14, 'left');
    function curve(fn, i = 0, a = x0, b = x1, area = false, n = 380) {
      c.save();
      c.beginPath();
      c.rect(l, t, w, h);
      c.clip();
      const pts = [];
      for (let k = 0; k <= n; k++) {
        const x = a + ((b - a) * k) / n,
          y = fn(x);
        pts.push([X(x), abs(y) > 1e8 ? NaN : Y(y)]);
      }
      if (area) {
        c.globalAlpha = 0.25;
        path([[X(a), base], ...pts, [X(b), base]], i, 1, true);
      } else path(pts, i, 2.6);
      c.restore();
    }
    return { X, Y, curve, base };
  }
  return { c, ink, path, line, arrow, dot, text, box, graph };
}
