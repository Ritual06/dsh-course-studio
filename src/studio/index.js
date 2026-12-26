import { models, match, pen, clamp, fmt, colors, round } from './core.js';
import './math.js';
import './stats.js';
import './physics.js';
import './signals.js';
import { labs } from './chem.js';
import { labKit } from './glass.js';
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
    cloud: [[/1s/i, [1]], [/2p/i, [2]]],
    fourier: [[/锯齿/, [2, 2]]],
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
    lens: [[/凹透镜|发散透镜/, [-4]]],
    optics: [[/全反射/, [50, 1.5, 1]]],
    molecule: [
      [/二氧化碳|\bCO2\b/, [3]],
      [/甲烷|\bCH4\b/, [1]],
      [/水的?分子|水的?键角|\bH2O\b/, [2]],
      [/氨的?分子|氨的?键角|^氨$|\bNH3\b/, [4]],
      [/异构|手性/, [5]],
    ],
    structure: [
      [/丁烷|C4H10/, [4]],
      [/苯|C6H6|键线/, [3]],
      [/二氧化碳|CO2/, [2]],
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
      [/异或|\bXOR\b/i, [3]],
      [/与非|\bNAND\b/i, [4]],
      [/或门|\bOR\b/i, [2]],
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
  const normalizedTopic = topic.replace(/[₀-₉]/g, c => String(c.charCodeAt(0) - 0x2080));
  const model = !raw.mode || raw.mode === 'auto' ? match(normalizedTopic) : models.get(raw.mode);
  if (!model)
    return { type: 'invalid', title: '交互演示', lead: '未匹配到模型，请指定有效的 mode 或使用原图。' };
  const rows = array(raw.rows, 60)
    .map((row) => array(row, 6).map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : str(v, 180))))
    .filter((row) => row.length);
  const defaults = presets(model.id, normalizedTopic);
  // A named substance must not silently inherit the methane example.
  if (model.id === 'molecule' && !defaults.length && !Number.isFinite(raw.p?.[0]) &&
      /分子(?:模型|结构)|键角/.test(normalizedTopic) &&
      !/^(?:三维)?(?:分子结构|分子模型|键角)$/.test(normalizedTopic)) {
    return {type:'invalid', title:'分子结构', lead:'未识别该分子。请选择甲烷、水、二氧化碳、氨或手性中心，其他分子请提供原图或原子坐标。'};
  }
  if (model.id === 'logic' && !Number.isFinite(raw.p?.[0]) &&
      /或非门|同或门|(?<!与)非门|\b(?:NOR|NOT|XNOR)\b/i.test(normalizedTopic)) {
    return {type:'invalid', title:'逻辑门', lead:'当前支持与、或、异或和与非门。其他门请使用真值表。'};
  }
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

  const Lab = labKit(R);
  function Read({ rows }) {
    const [i, pick] = useState(0);
    if (!rows.length) return h('p', null, models.get('read').draw({ rows, sel: 0 }));
    const types = [...new Set(rows.map((r) => r[1]))];
    function tone(k) {
      const j = [/状语/, /主语/, /谓语/, /宾语/, /定语|补语/, /表语|同位/].findIndex((re) => re.test(k));
      return j < 0 ? types.indexOf(k) % 6 : j;
    }
    const [s, k, note, ipa] = rows[i];
    return h(
      'div',
      { className: 'csl-studio-stack' },
      h(
        'div',
        { className: 'csl-studio-sentence' },
        rows.map(([part, type], j) => {
          const gap = j && /[a-z0-9.,!?;:")”’\]]$/i.test(rows[j - 1][0]) && /^[a-z0-9“"(\[]/i.test(part);
          return h(
            R.Fragment,
            { key: j },
            gap ? ' ' : null,
            h(
              'button',
              {
                type: 'button',
                className: 'csl-studio-word',
                'data-tone': tone(type),
                'aria-pressed': i === j,
                onFocus: () => pick(j),
                onClick: () => pick(j),
              },
              h('span', null, part),
              h('small', null, type || '批注'),
            ),
          );
        }),
      ),
      h(
        'div',
        { className: 'csl-studio-detail', 'data-tone': tone(k), 'aria-live': 'polite' },
        h(
          'div',
          { className: 'csl-studio-row' },
          h('b', null, k || '批注'),
          h('strong', null, s),
          ipa ? h('em', null, ipa) : null,
        ),
        h('p', null, note || '暂无批注'),
        h(
          'div',
          { className: 'csl-studio-row' },
          [
            ['上一个', i - 1],
            ['下一个', i + 1],
            ['重置', 0],
          ].map(([name, j]) =>
            h(
              'button',
              { key: name, type: 'button', disabled: j < 0 || j >= rows.length, onClick: () => pick(j) },
              name,
            ),
          ),
          i + 1 + ' / ' + rows.length,
        ),
      ),
    );
  }
  function Readouts({ info, stage }) {
    const values = [],
      notes = [];
    for (const piece of info.split(/\s*·\s*|\n/)) {
      if (!piece) continue;
      const metric =
        piece.length <= 38 &&
        !/[。？]|阴影为|示意|注意|近似显示|观察|原理/.test(piece) &&
        /[0-9=≈°%]|全反射|虚像|实像/.test(piece);
      (metric ? values : notes).push(piece);
    }
    if (stage) {
      notes.unshift(...values.splice(0));
      values.unshift(stage);
    }
    return h(
      'div',
      { className: 'csl-studio-info' },
      values.length
        ? h(
            'div',
            { className: 'csl-studio-values' },
            values.map((v, i) => h('span', { key: i }, v)),
          )
        : null,
      notes.length ? h('div', null, notes.join(' · ')) : null,
    );
  }
  function Range(props) {
    const { value, min, max } = props;
    const ref = useRef(null);
    R.useLayoutEffect(() => {
      ref.current.style.setProperty('--fill', (100 * (value - min)) / (max - min) + '%');
    }, [value, min, max]);
    return h('input', { ...props, type: 'range', ref });
  }
  function Listen({ rows }) {
    const player = useRef(null),
      [playing, playingNow] = useState(false),
      [duration, length] = useState(0),
      [position, move] = useState(0),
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
      { className: 'csl-studio-stack' },
      '选择本地学习录音（仅在本机播放）',
      h('input', {
        type: 'file',
        accept: 'audio/*',
        onChange: (e) => {
          const f = e.target.files[0];
          if (f) {
            move(0);
            length(0);
            playingNow(false);
            set(URL.createObjectURL(f));
          }
        },
      }),
      h('audio', {
        hidden: true,
        onPlay: () => playingNow(true),
        onPause: () => playingNow(false),
        onLoadedMetadata: (e) => length(Number.isFinite(e.target.duration) ? e.target.duration : 0),
        ref: player,
        src: url || undefined,
        onTimeUpdate: (e) => {
          const a = e.currentTarget,
            t = a.currentTime,
            r = rows[i];
          move(t);
          if (loop && r && +r[1] > +r[0] && t >= +r[1]) a.currentTime = Math.max(0, +r[0]);
          else {
            const k = rows.findIndex(([a, b]) => t >= +a && t < +b);
            if (k >= 0) pick(k);
          }
        },
      }),
      h(
        'div',
        { className: 'csl-studio-row' },
        h(
          'button',
          {
            type: 'button',
            disabled: !url,
            onClick: () => (playing ? player.current.pause() : player.current.play().catch(() => {})),
          },
          playing ? '暂停' : '播放',
        ),
        h(Range, {
          'aria-label': '录音进度',
          min: 0,
          max: duration || 1,
          disabled: !duration,
          step: 0.01,
          value: position,
          onChange: (e) => {
            player.current.currentTime = +e.target.value;
            move(+e.target.value);
          },
        }),
        h('span', null, position.toFixed(1) + ' s'),
      ),
      h('button', { 'aria-pressed': loop, onClick: () => repeat(!loop) }, loop ? '停止循环' : '单句循环'),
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
      h('textarea', { placeholder: '听写后展开原文自行核对' }),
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
      const resize = () => repaint((i) => i + 1);
      window.addEventListener('resize', resize);
      const observer = new MutationObserver(resize);
      const size = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
      size?.observe(canvas.current);
      observer.observe(root, { attributes: true, attributeFilter: ['data-csl-theme', 'data-csl-surface'] });
      return () => {
        observer.disconnect();
        size?.disconnect();
        window.removeEventListener('resize', resize);
      };
    }, []);
    const cache = useMemo(() => ({}), [v, p, rot, theme]);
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
        if (now > last) {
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
    R.useLayoutEffect(() => {
      const el = canvas.current;
      if (!el) return;
      const c = el.getContext('2d');
      if (!c) {
        report('当前环境没有 Canvas 支持');
        return;
      }
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const tall = (cache.tall ??=
        ['convolution', 'fft', 'signal', 'filter', 'normal', 'sample'].includes(m.id) &&
        el.clientWidth < 480);
      const height = tall ? 648 : 360;
      if (el.width !== round(640 * ratio) || el.height !== round(height * ratio)) {
        el.width = round(640 * ratio);
        el.height = round(height * ratio);
      }
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      c.clearRect(0, 0, 640, height);
      c.lineJoin = c.lineCap = 'round';
      c.save();
      try {
        const api = {
          ...(cache.pen ??= pen(c, getComputedStyle(el).color, !!el.closest('[data-csl-theme=light]'), tall)),
          cache,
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
    const button = (label, action, key = label, active) =>
      h(
        'button',
        {
          key,
          type: 'button',
          onClick: action,
          className: ['播放', '暂停'].includes(label) ? 'csl-studio-play' : undefined,
          'aria-pressed': active,
        },
        label,
      );
    const row = { className: 'csl-studio-row' };
    const change = (i, n) =>
      set((old) => {
        const value = clamp(n, m.params[i].min, m.params[i].max);
        return old[i] === value ? old : old.map((x, k) => (i === k ? value : x));
      });
    const lab = /^lab\d+$|^chem$/.test(m.id);
    const glass = lab || m.id === 'customLab';
    const stage = lab ? labs[m.id === 'chem' ? p[0] - 1 : +m.id.slice(3) - 1] : null;
    const data = ['network', 'map', 'history', 'stats', 'anatomy'].includes(m.id);
    return h(
      'section',
      { className: 'csl-visual', 'data-visual': 'studio', 'data-mode': m.id },
      h(header, { visual: v }),
      m.id === 'read'
        ? h(Read, { rows: v.rows })
        : m.id === 'art'
          ? h(Art)
          : m.id === 'listen'
            ? h(Listen, { rows: v.rows })
            : h(
                'div',
                { className: 'csl-studio-stack' },
                glass
                  ? h(Lab, { stage, rows: v.rows, t: time })
                  : h('canvas', {
                      ref: canvas,
                      width: 640,
                      height: 360,
                      role: 'img',
                      'aria-label': m.name + ' ' + info,
                      className: 'csl-studio-stage',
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
                        else if (p.length && !m.params[0].choices) {
                          const r = e.currentTarget.getBoundingClientRect(),
                            { min, max, step } = m.params[0];
                          change(
                            0,
                            +(
                              min +
                              round((((e.clientX - r.left) / r.width) * (max - min)) / step) * step
                            ).toFixed(8),
                          );
                        }
                      },
                    }),
                h(Readouts, {
                  info: glass ? m.draw({ t: time, rows: v.rows }, p) : info,
                  stage: stage ? stage[0] + ' · ' + stage[2] : null,
                }),
                m.id === 'customLab'
                  ? h(
                      'div',
                      row,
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
                      row,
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
                      { className: 'csl-studio-row csl-studio-items' },
                      ...v.rows.map((r, i) => button(String(r[0]).slice(0, 28), () => pick(i), i, i === sel)),
                    )
                  : null,
                m.params.length
                  ? h(
                      'div',
                      { className: 'csl-studio-params' },
                      m.params.map(({ title, min, max, step, choices }, i) => {
                        const attrs = {
                          'aria-label': title,
                          value: p[i],
                          onChange: (e) => change(i, +e.target.value),
                        };
                        if (m.id === 'chem')
                          return h(
                            'label',
                            { key: i, ...row },
                            title,
                            h(
                              'select',
                              attrs,
                              labs.map(([name], j) => h('option', { key: j, value: j + 1 }, name)),
                            ),
                          );
                        if (choices)
                          return h(
                            'div',
                            { key: i, ...row, role: 'group', 'aria-label': title },
                            h('span', null, title),
                            h(
                              'div',
                              { className: 'csl-studio-segments' },
                              choices.map((name, j) =>
                                button(name, () => change(i, min + j * step), j, p[i] === min + j * step),
                              ),
                            ),
                          );
                        return h(
                          'label',
                          { key: i, className: 'csl-studio-param' },
                          h('span', null, title),
                          h('output', null, fmt(p[i])),
                          h(Range, { ...attrs, min, max, step }),
                        );
                      }),
                    )
                  : null,
                h(
                  'div',
                  row,
                  animated
                    ? h(
                        R.Fragment,
                        null,
                        button(
                          play ? '暂停' : '播放',
                          () => {
                            if (time >= 1) seek(0);
                            run(!play);
                          },
                          'play',
                          play,
                        ),
                        button('−', () => {
                          run(false);
                          seek(clamp(time - 0.05));
                        }),
                        h(Range, {
                          'aria-label': '演示进度',
                          min: 0,
                          max: 1,
                          step: 0.0001,
                          value: time,
                          onChange: (e) => {
                            run(false);
                            seek(+e.target.value);
                          },
                        }),
                        h('output', null, round(time * 100) + '%'),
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
      { className: 'csl-studio' },
      h(Panel, { key: JSON.stringify(v), v }),
      h(
        'label',
        { className: 'csl-studio-row csl-studio-switch' },
        '切换演示',
        h(
          'select',
          {
            'aria-label': '切换演示',
            value: v.mode,
            onChange: (e) => select(e.target.value),
          },
          ...Array.from(models.values(), (m) =>
            h('option', { key: m.id, value: m.id }, m.name + (m.id === visual.mode ? ' · 本课' : '')),
          ),
        ),
      ),
    );
  };
}
