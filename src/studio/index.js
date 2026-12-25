import { models, match, pen, clamp, fmt, colors, round } from './core.js';
import './math.js';
import './stats.js';
import './physics.js';
import './signals.js';
import './chem.js';
import './humanities.js';
import './extended.js';
import { artKit } from './art.js';
import { add } from './core.js';
add(
  'art',
  '作品对照与图像频谱',
  /作品对比|流派对比|图像频谱|图像频域|作品对照|图片实验/,
  [],
  () => '',
  '选择本地图片，拖动分割线或比较两个图层。',
);
export { models, match };
const str = (v, n = 100) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const array = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
function presets(id, s) {
  const rules = {
    distribution: [
      [/泊松/, [2]],
      [/指数/, [3]],
    ],
    stats: [
      [/箱线/, [2]],
      [/直方/, [3]],
      [/柱状|条形/, [4]],
    ],
    projectile: [
      [/自由落体/, [0, 0, 30]],
      [/平抛/, [15, 0, 20]],
    ],
    wave: [[/行波/, [2, 0]]],
    orbit: [
      [/太阳系/, [1, 1, 0, 15, 1]],
      [/双星/, [0.3, 1, 1]],
      [/圆周/, [0]],
    ],
    escape: [
      [/霍曼|转移轨道/, [1, 2, 1]],
      [/逃逸/, [1.5]],
    ],
    molecule: [
      [/二氧化碳/, [3]],
      [/水分子/, [2]],
      [/氨/, [4]],
      [/异构|手性/, [5]],
    ],
    structure: [
      [/苯|键线/, [3]],
      [/二氧化碳/, [2]],
      [/丁烷/, [4]],
    ],
    electronics: [
      [/三极管|晶体管/, [2]],
      [/运放|运算放大/, [3]],
    ],
    circuit: [
      [/RLC/i, [3]],
      [/RL/i, [2]],
    ],
    filter: [[/高通/, [100, 1, 2]]],
    poles: [[/z\s*变换/i, [-0.6, 0.6, 0, 2]]],
    logic: [
      [/异或/, [3]],
      [/与非/, [4]],
    ],
    climate: [[/地形/, [2]]],
    plates: [
      [/张裂/, [2]],
      [/错动/, [3]],
    ],
    perspective: [
      [/两点/, [180, 130, 2]],
      [/三点/, [180, 130, 3]],
    ],
    gas: [[/循环/, [300, 10, 1]]],
    diffraction: [[/单缝/, [3, 0]]],
    implicit: [[/双曲线/, [4, 2, -1]]],
    map: [
      [/洋流|迁徙|航线/, [0, 0, 1, 2]],
      [/疆域/, [0, 0, 1, 3]],
    ],
  };
  return rules[id]?.find(([re]) => re.test(s))?.[1] || [];
}
export function normalizeStudio(raw, context = '') {
  const topic = str(raw.topic, 180) || [str(raw.title), str(context, 220)].filter(Boolean).join(' ');
  const model = !raw.mode || raw.mode === 'auto' ? match(topic) : models.get(raw.mode);
  if (!model)
    return { type: 'invalid', title: '交互演示', lead: '未匹配到模型，请指定有效的 mode 或使用原图。' };
  const rows = array(raw.rows, 60)
    .map((row) => array(row, 6).map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : str(v, 180))))
    .filter((row) => row.length);
  const defaults = presets(model.id, topic);
  const params = model.params.map(({ min, max, value, step }, i) => {
    const v = raw.p?.[i] ?? defaults[i];
    return typeof v === 'number' && Number.isFinite(v)
      ? +clamp(min + round((v - min) / step) * step, min, max).toFixed(8)
      : value;
  });
  return {
    type: 'studio',
    mode: model.id,
    title: str(raw.title) || model.name,
    lead: str(raw.lead, 220) || model.guide,
    params,
    rows,
    expr: array(typeof raw.expr === 'string' ? [raw.expr] : raw.expr, 4).map((x) => str(x, 160)),
    topic,
  };
}
export function studioKit(R, { header, compile }) {
  const { createElement: h, useState, useEffect, useRef, useMemo } = R;
  const Art = artKit(R);
  function Listen({ rows }) {
    const player = useRef(null),
      [url, set] = useState(''),
      [loop, repeat] = useState(false),
      [i, pick] = useState(0),
      [hide, toggle] = useState(true);
    useEffect(
      () => () => {
        if (url) URL.revokeObjectURL(url);
      },
      [url],
    );
    return h(
      'div',
      null,
      '选择本地学习录音（仅在本机播放）',
      h('input', {
        type: 'file',
        accept: 'audio/*',
        onChange: (e) => {
          const f = e.target.files[0];
          if (f) set(URL.createObjectURL(f));
        },
      }),
      h('audio', {
        style: { width: '100%' },
        controls: true,
        ref: player,
        src: url || undefined,
        onTimeUpdate: (e) => {
          const a = e.currentTarget,
            t = a.currentTime,
            r = rows[i];
          if (loop && r && +r[1] > +r[0] && t >= +r[1]) a.currentTime = Math.max(0, +r[0]);
          else {
            const k = rows.findIndex(([a, b]) => t >= +a && t < +b);
            if (k >= 0) pick(k);
          }
        },
      }),
      h('button', { onClick: () => repeat(!loop) }, loop ? '停止循环' : '单句循环'),
      h('button', { onClick: () => toggle(!hide) }, hide ? '显示原文' : '隐藏原文'),
      ...rows.map(([a, b, t], k) =>
        h(
          'div',
          { key: k },
          h(
            'button',
            {
              onClick: () => {
                pick(k);
                if (url && Number.isFinite(+a)) {
                  player.current.currentTime = Math.max(0, +a);
                  player.current.play().catch(() => {});
                }
              },
            },
            (k === i ? '▶ ' : '') + a + '–' + b + ' s',
          ),
          hide ? '' : t,
        ),
      ),
      h('textarea', { placeholder: '听写后展开原文自行核对', style: { width: '100%' } }),
    );
  }
  function Panel({ v }) {
    const m = models.get(v.mode),
      [p, set] = useState(v.params),
      [time, seek] = useState(0),
      [play, run] = useState(false);
    const [sel, pick] = useState(0),
      [rot, rotate] = useState([0, 0]),
      [info, report] = useState(''),
      canvas = useRef(null),
      drag = useRef(null);
    const [speed, pace] = useState(1),
      [theme, repaint] = useState(0);
    const animated = ![
      'geometry',
      'distribution',
      'bayes',
      'stats',
      'economy',
      'optics',
      'lens',
      'diffraction',
      'poles',
      'logic',
      'networkDC',
      'periodic',
      'balance',
      'read',
      'network',
      'climate',
      'color',
      'perspective',
      'dc',
      'structure',
      'cloud',
    ].includes(m.id);
    useEffect(() => {
      const root = canvas.current?.closest('.csl-root');
      if (!root) return;
      const observer = new MutationObserver(() => repaint((i) => i + 1));
      observer.observe(root, { attributes: true, attributeFilter: ['data-csl-theme', 'data-csl-surface'] });
      return () => observer.disconnect();
    }, []);
    const fns = useMemo(() => v.expr.map((s) => compile(s, ['x', 'y', 'a', 'b', 'c', 't'])), [v]);
    const coords = useMemo(
      () =>
        m.id === 'scene'
          ? v.rows.map((row) => row.map((s, i) => (i < 2 ? null : compile(String(s), ['a', 'b', 'c', 't']))))
          : [],
      [v],
    );
    useEffect(() => {
      if (!play) return;
      let frame,
        last = 0;
      function tick(now) {
        if (!last) last = now;
        if (now - last >= 40) {
          const dt = (Math.min(now - last, 150) * speed) / 12000;
          seek((t) => Math.min(1, t + dt));
          last = now;
        }
        frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(frame);
    }, [play, speed]);
    useEffect(() => {
      if (time >= 1) run(false);
    }, [time]);
    useEffect(() => {
      const el = canvas.current;
      if (!el) return;
      const c = el.getContext('2d');
      if (!c) {
        report('当前环境没有 Canvas 支持');
        return;
      }
      c.setTransform(2, 0, 0, 2, 0, 0);
      c.clearRect(0, 0, 640, 360);
      c.lineJoin = c.lineCap = 'round';
      c.save();
      try {
        const api = {
          ...pen(c, getComputedStyle(el).color),
          t: time,
          sel,
          rot,
          rows: v.rows,
          expr: v.expr,
          point: (i, j) => coords[i]?.[j]?.(0, { a: p[0], b: p[1], c: p[2], t: time }) ?? NaN,
          f: (i, x, y = 0) => fns[i]?.(x, { x, y, a: p[0], b: p[1], c: p[2], t: time }) ?? NaN,
        };
        report(fns.some((f) => !f) ? '表达式无效，请检查变量和括号' : String(m.draw(api, p) || ''));
      } catch {
        report('无法绘制，请检查输入数据。');
      } finally {
        c.restore();
      }
    }, [time, p, rot, sel, v, theme]);
    const button = (label, action, key = label, active = false) =>
      h(
        'button',
        {
          key,
          type: 'button',
          onClick: action,
          'aria-pressed': active,
          style: {
            color: 'inherit',
            border: '1px solid #8899a566',
            background: active ? '#119f9733' : 'transparent',
            borderRadius: 8,
            padding: '5px 10px',
            cursor: 'pointer',
          },
        },
        label,
      );
    const row = { display: 'flex', flexWrap: 'wrap', gap: 7, alignItems: 'center' };
    const change = (i, n) =>
      set((old) => old.map((x, k) => (i === k ? clamp(n, m.params[i].min, m.params[i].max) : x)));
    const lab = /^lab\d+$|^chem$/.test(m.id);
    const data = ['read', 'network', 'map', 'history', 'stats', 'anatomy'].includes(m.id);
    return h(
      'section',
      { className: 'csl-visual', 'data-visual': 'studio', 'data-mode': m.id, style: { minWidth: 0 } },
      h(header, { visual: v }),
      m.id === 'art'
        ? h(Art)
        : m.id === 'listen'
          ? h(Listen, { rows: v.rows })
          : h(
              'div',
              { style: { display: 'grid', gap: 10, minWidth: 0 } },
              h('canvas', {
                ref: canvas,
                width: 1280,
                height: 720,
                role: 'img',
                'aria-label': m.name + ' ' + info,
                style: {
                  width: '100%',
                  display: 'block',
                  background: '#8192a50b',
                  borderRadius: 12,
                  touchAction: 'pan-y',
                  cursor: 'grab',
                  color: 'inherit',
                },
                onPointerDown: (e) => {
                  drag.current = [e.clientX, e.clientY, ...rot];
                  e.currentTarget.setPointerCapture(e.pointerId);
                },
                onPointerUp: () => (drag.current = null),
                onPointerCancel: () => (drag.current = null),
                onPointerMove: (e) => {
                  if (!drag.current) return;
                  const [x, y, a, b] = drag.current;
                  if (
                    [
                      'surface',
                      'molecule',
                      'orbit',
                      'bloch',
                      'cloud',
                      'solid',
                      'volume',
                      'molecular',
                    ].includes(m.id)
                  )
                    rotate([a + (e.clientX - x) / 85, b + (e.clientY - y) / 85]);
                  else if (p.length) {
                    const r = e.currentTarget.getBoundingClientRect(),
                      { min, max, step } = m.params[0];
                    change(
                      0,
                      +(min + round((((e.clientX - r.left) / r.width) * (max - min)) / step) * step).toFixed(
                        8,
                      ),
                    );
                  }
                },
              }),
              h(
                'div',
                {
                  style: {
                    borderLeft: '3px solid ' + colors[0],
                    paddingLeft: 10,
                    whiteSpace: 'pre-line',
                    overflowWrap: 'anywhere',
                    fontSize: '0.94em',
                  },
                },
                info,
              ),
              m.id === 'customLab'
                ? h(
                    'div',
                    { style: row },
                    ...v.rows.map((r, i) =>
                      button(
                        '步骤 ' + (i + 1),
                        () => {
                          run(false);
                          seek((i + 0.5) / v.rows.length);
                        },
                        i,
                        Math.min(v.rows.length - 1, Math.floor(time * v.rows.length)) === i,
                      ),
                    ),
                  )
                : null,
              lab
                ? h(
                    'div',
                    { style: row },
                    ...['准备', '操作', '观察', '结论'].map((s, i) =>
                      button(
                        i + 1 + ' ' + s,
                        () => {
                          run(false);
                          seek(i === 3 ? 1 : (i + 0.5) / 4);
                        },
                        i,
                        Math.min(3, Math.floor(time * 4)) === i,
                      ),
                    ),
                  )
                : null,
              data && v.rows.length > 0
                ? h(
                    'div',
                    { style: { ...row, maxHeight: 125, overflow: 'auto' } },
                    ...v.rows.map((r, i) => button(String(r[0]).slice(0, 28), () => pick(i), i, i === sel)),
                  )
                : null,
              ...m.params.map(({ label, min, max, step }, i) =>
                h(
                  'label',
                  { key: i, style: { ...row, fontSize: 14 } },
                  h('span', { style: { flex: '1 0 130px' } }, label + '  ' + fmt(p[i])),
                  h('input', {
                    style: { flex: '2 1 135px', minWidth: 80, accentColor: colors[i % 6] },
                    type: 'range',
                    min,
                    max,
                    step,
                    value: p[i],
                    onChange: (e) => change(i, +e.target.value),
                  }),
                ),
              ),
              h(
                'div',
                { style: row },
                animated
                  ? h(
                      R.Fragment,
                      null,
                      button(play ? '暂停' : '播放', () => {
                        if (time >= 1) seek(0);
                        run(!play);
                      }),
                      button('−', () => {
                        run(false);
                        seek(clamp(time - 0.05));
                      }),
                      h('input', {
                        type: 'range',
                        'aria-label': '演示进度',
                        style: { flex: 1, minWidth: 60, width: 100 },
                        min: 0,
                        max: 1,
                        step: 0.001,
                        value: time,
                        onChange: (e) => {
                          run(false);
                          seek(+e.target.value);
                        },
                      }),
                      button('+', () => {
                        run(false);
                        seek(clamp(time + 0.05));
                      }),
                      button(speed + '×', () => pace(speed === 2 ? 0.5 : speed * 2)),
                    )
                  : null,
                button('重置', () => {
                  run(false);
                  seek(0);
                  rotate([0, 0]);
                  set(v.params);
                  pick(0);
                  pace(1);
                }),
              ),
            ),
    );
  }
  return function Studio({ visual }) {
    const [choice, select] = useState('');
    const v = useMemo(
      () => (choice && choice !== visual.mode ? normalizeStudio({ mode: choice }) : visual),
      [choice, visual],
    );
    return h(
      'div',
      null,
      h(Panel, { key: JSON.stringify(v), v }),
      h(
        'label',
        { style: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, paddingTop: 8 } },
        '切换演示',
        h(
          'select',
          {
            'aria-label': '切换演示',
            value: v.mode,
            onChange: (e) => select(e.target.value),
            style: {
              maxWidth: '70%',
              background: 'transparent',
              color: 'inherit',
              border: '1px solid #8292a677',
              padding: 4,
              borderRadius: 6,
            },
          },
          ...Array.from(models.values(), (m) =>
            h(
              'option',
              { key: m.id, value: m.id, style: { color: '#22303c', background: '#fff' } },
              m.name + (m.id === visual.mode ? ' · 本课' : ''),
            ),
          ),
        ),
      ),
    );
  };
}
