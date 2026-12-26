import { fft } from './signals.js';
import { clamp } from './core.js';
// The two FFT passes operate on a downsampled square-padded luminance image.
export function spectrum(data, n) {
  const rows = Array.from({ length: n }, (_, y) =>
    fft(
      Array.from({ length: n }, (_, x) => {
        const j = (y * n + x) * 4;
        return (0.2126 * data[j] + 0.7152 * data[j + 1] + 0.0722 * data[j + 2]) * (-1) ** (x + y);
      }),
    ),
  );
  const values = new Float64Array(n * n);
  let peak = 0;
  for (let x = 0; x < n; x++) {
    const r = fft(rows.map((row) => row[x][0])),
      s = fft(rows.map((row) => row[x][1]));
    for (let y = 0; y < n; y++) {
      const z = Math.log1p(Math.hypot(r[y][0] - s[y][1], r[y][1] + s[y][0]));
      values[y * n + x] = z;
      peak = Math.max(peak, z);
    }
  }
  return values.map((v) => (peak ? (255 * v) / peak : 0));
}
export function artKit(R) {
  const { createElement: h, useState, useRef, useEffect } = R;
  return function Art() {
    const canvas = useRef(null),
      generation = useRef(0),
      [images, set] = useState([]),
      [mode, choose] = useState('对照'),
      [value, change] = useState(50),
      [msg, report] = useState('');
    useEffect(() => () => images.forEach((image) => image.close()), [images]);
    useEffect(
      () => () => {
        generation.current++;
      },
      [],
    );
    useEffect(() => {
      const el = canvas.current,
        c = el.getContext('2d', { willReadFrequently: true }),
        [a, b] = images;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      if (el.width !== Math.round(640 * ratio)) {
        el.width = Math.round(640 * ratio);
        el.height = Math.round(360 * ratio);
      }
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      c.clearRect(0, 0, 640, 360);
      if (!a) {
        c.fillStyle = '#8797a6';
        c.textAlign = 'center';
        c.font = '18px system-ui';
        c.fillText('从本机选择一至两张课程图片', 320, 185);
        return;
      }
      const paint = (img, x, y, w, h) => {
        const r = Math.min(w / img.width, h / img.height);
        c.drawImage(
          img,
          x + (w - img.width * r) / 2,
          y + (h - img.height * r) / 2,
          img.width * r,
          img.height * r,
        );
      };
      if (mode === '频谱') {
        paint(a, 0, 20, 320, 320);
        const temp = document.createElement('canvas');
        temp.width = temp.height = 128;
        const g = temp.getContext('2d'),
          r = 128 / Math.max(a.width, a.height);
        g.drawImage(a, (128 - a.width * r) / 2, (128 - a.height * r) / 2, a.width * r, a.height * r);
        const d = g.getImageData(0, 0, 128, 128),
          values = spectrum(d.data, 128);
        values.forEach((v, i) => d.data.set([v, v, v, 255], i * 4));
        g.putImageData(d, 0, 0);
        c.drawImage(temp, 320, 20, 320, 320);
        return;
      }
      paint(a, 0, 0, 640, 360);
      c.save();
      if (mode === '叠加') {
        c.globalAlpha = value / 100;
        paint(b || a, 0, 0, 640, 360);
      } else {
        c.beginPath();
        c.rect(6.4 * value, 0, 640, 360);
        c.clip();
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        if (el.width !== Math.round(640 * ratio)) {
          el.width = Math.round(640 * ratio);
          el.height = Math.round(360 * ratio);
        }
        c.setTransform(ratio, 0, 0, ratio, 0, 0);
        c.clearRect(0, 0, 640, 360);
        c.filter = mode === '模糊' ? 'blur(4px)' : mode === '灰度' || !b ? 'grayscale(1)' : 'none';
        paint(mode === '对照' && b ? b : a, 0, 0, 640, 360);
      }
      c.restore();
      if (mode !== '叠加') {
        c.fillStyle = '#e48c33';
        c.fillRect(6.4 * value, 0, 2, 360);
      }
    }, [images, mode, value]);
    return h(
      'div',
      { className: 'csl-studio-stack' },
      h('input', {
        type: 'file',
        multiple: true,
        accept: 'image/png,image/jpeg,image/webp',

        onChange: async (e) => {
          const files = Array.from(e.target.files).slice(0, 2);
          const token = ++generation.current;
          const decoded = await Promise.allSettled(files.map(async (f) => {
            if (f.size > 20 * 1024 * 1024 || !['image/png', 'image/jpeg', 'image/webp'].includes(f.type))
              throw Error();
            return createImageBitmap(f);
          }));
          const next = decoded.filter(r => r.status === 'fulfilled').map(r => r.value);
          if (token !== generation.current || next.length !== files.length) {
            next.forEach(image => image.close());
            if (token === generation.current) report('请选择每张不超过 20 MB 的 PNG、JPEG 或 WebP。');
            return;
          }
          set(next);
          report('');
        },
      }),
      h('canvas', {
        width: 640,
        height: 360,
        ref: canvas,
        role: 'img',
        'aria-label': '原图与处理效果 ' + mode,
        className: 'csl-studio-stage',
      }),
      h(
        'select',
        { 'aria-label': '处理方式', value: mode, onChange: (e) => choose(e.target.value) },
        ...['对照', '灰度', '模糊', '叠加', '频谱'].map((m) => h('option', { key: m }, m)),
      ),
      mode !== '频谱'
        ? h('input', {
            'aria-label': '分割位置或叠加透明度',
            type: 'range',
            ref: (el) => el?.style.setProperty('--fill', value + '%'),
            min: 0,
            max: 100,
            value,
            onChange: (e) => change(+e.target.value),
          })
        : null,
      h(
        'p',
        null,
        msg ||
          (mode === '频谱'
            ? '右侧为 128×128 补边灰度图的二维 FFT 对数幅度谱，低频居中。'
            : '图片只在本地处理。单图对照默认显示灰度效果。'),
      ),
    );
  };
}
