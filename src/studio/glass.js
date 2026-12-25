import { clamp } from './core.js';

// All vessel geometry is in a 640 × 360 viewBox. IDs are local to one mounted experiment.
let serial = 0;
export function labKit({ createElement: h, useState }) {
  return function Glass({ stage, t, rows }) {
    const [prefix] = useState(() => 'csl-vessel-' + ++serial + '-');
    const id = (k) => prefix + k,
      url = (k) => 'url(#' + id(k) + ')';
    const n = Math.min(rows.length - 1, Math.floor(t * rows.length)),
      [tool, , , color, effect, pct] = rows[n] || [];
    const hue =
      {
        __proto__: null,
        蓝: '#368ef5',
        红: '#e95879',
        黄: '#e8ac3c',
        绿: '#53b786',
        紫: '#a775ec',
        白: '#dce6ef',
      }[color] || '#57bcc5';
    const [name, , , , initial, end, kind, solid] = stage || [
      tool,
      ,
      ,
      ,
      hue + '80',
      hue,
      { __proto__: null, 滴加: 'drop', 气泡: 'gas', 沉淀: 'solid' }[effect] || 'still',
      hue,
    ];
    const q = clamp((t - 0.25) * 4),
      mix = clamp((t - 0.5) * 4),
      settle = clamp((t - 0.75) * 4),
      phase = (t * 13) % 1;
    const defs = [],
      items = [];
    const add = (tag, attrs, ...kids) => items.push(h(tag, attrs, ...kids));
    const path = (d, fill = 'none', stroke = 'none', strokeWidth = 1, attrs = {}) =>
      add('path', { d, fill, stroke, strokeWidth, ...attrs });
    const oval = (cx, cy, rx, ry, fill, attrs = {}) => add('ellipse', { cx, cy, rx, ry, fill, ...attrs });
    const rect = (x, y, width, height, fill, rx = 3) => add('rect', { x, y, width, height, rx, fill });
    const label = (x, y, s) =>
      add('text', { x, y, fill: 'currentColor', fontSize: 14, textAnchor: 'middle' }, s);
    const grad = (key, stops, radial = false) =>
      defs.push(
        h(
          radial ? 'radialGradient' : 'linearGradient',
          { id: id(key) },
          ...stops.map((stopColor, i) => h('stop', { offset: i / (stops.length - 1), stopColor })),
        ),
      );
    const steel = url('steel'),
      glass = url('glass'),
      edge = '#8fbace',
      water = '#68cbe9';
    grad('steel', ['#46596d', '#b6c7d3', '#e4edf1', '#8094a7', '#47586c']);
    grad('glass', ['#a2d4ee50', '#ffffff48', '#ffffff0b', '#72bbdf09', '#509ec825', '#ffffff66']);
    grad('base', ['#4ea9ca74', '#91dfef55', '#388ebc88']);
    grad('fire', ['#fff6cc', '#ffc04c', '#fa713200'], true);
    defs.push(
      h(
        'marker',
        {
          id: id('arrow'),
          viewBox: '0 0 10 10',
          refX: 9,
          refY: 5,
          markerWidth: 6,
          markerHeight: 6,
          orient: 'auto-start-reverse',
        },
        h('path', { d: 'M0 0L10 5L0 10Z', fill: edge }),
      ),
    );
    for (const [key, stdDeviation] of [
      ['blur', 5],
      ['soft', 2],
    ])
      defs.push(
        h(
          'filter',
          { id: id(key), x: '-50%', y: '-50%', width: '200%', height: '200%' },
          h('feGaussianBlur', { stdDeviation }),
        ),
      );
    const clip = (key, d) => {
      defs.push(h('clipPath', { id: id(key) }, h('path', { d })));
      return url(key);
    };
    function group(attrs, fn) {
      const start = items.length;
      fn();
      const nodes = items.splice(start);
      add('g', attrs, ...nodes);
    }
    function tube(d, w = 9) {
      path(d, 'none', '#769bb5', w);
      path(d, 'none', '#d2ebf4', w * 0.69);
      path(d, 'none', '#7cb7cf', w * 0.32);
      path(d, 'none', '#ffffffc9', 1.3, { transform: 'translate(-1.6 -1)' });
    }
    function stand(y) {
      oval(256, 322, 156, 10, '#14243635', { filter: url('blur') });
      path('M116 310L138 295H223L244 311V319H116Z', steel, '#587189');
      rect(116, 309, 128, 10, '#506476');
      rect(168, 23, 14, 285, steel, 6);
      rect(155, y - 12, 40, 24, steel);
      rect(144, y - 5, 14, 10, '#71889d');
      rect(186, y - 4, 112, 8, steel);
    }
    function tap(x, y) {
      rect(x - 19, y - 6, 38, 12, steel);
      rect(x - 27, y - 12, 9, 24, '#359ea9');
      oval(x, y, 7, 7, '#7c94a7');
      rect(x - 3, y - 12, 6, 24, '#c7dee7');
    }
    function ticks(x, y, n, delta) {
      for (let j = 0; j <= n; j++) {
        path('M' + x + ' ' + (y + j * delta) + 'h' + (j % 5 ? 9 : 18), 'none', edge, 1.4);
        if (!(j % 5)) label(x + (n === 25 ? 52 : -24), y + j * delta + 4, n === 25 ? j : n - j);
      }
    }
    function vessel(key, d, x, y, w, bottom, level, fill, inside, lip = w) {
      const wall = clip(key, d),
        surface = level + Math.sin(t * 60) * 0.65 * Math.sin(Math.PI * t);
      path(d, glass, edge, 2.5);
      group({ clipPath: wall }, () => {
        if (fill && level < bottom) {
          group({ clipPath: clip(key + 'fluid', 'M0 ' + (surface - 4) + 'H640V360H0Z') }, () => {
            rect(x - w, surface, 2 * w, bottom - surface + 6, url('base'));
            rect(x - w, surface, 2 * w, bottom - surface + 6, fill);
            inside?.(surface);
          });
          oval(x, surface, w, 4, '#b5eafa5c', { stroke: '#d5f4f9ab', strokeWidth: 1.2 });
          oval(x - w * 0.28, surface - 1, w * 0.33, 1, '#ffffffae');
        }
        path(d, 'none', '#ffffff50', 8);
        rect(x - w * 0.81, y + 7, 5, bottom - y - 20, '#ffffff72');
        rect(x + w * 0.68, y + 12, 2, bottom - y - 32, '#ffffff61');
      });
      oval(x, y, lip, 3.6, '#adcede40', { stroke: edge, strokeWidth: 2 });
      path(
        'M' + (x - lip * 0.77) + ' ' + y + 'q' + lip * 0.77 + ' 5 ' + lip * 1.54 + ' 0',
        'none',
        '#ffffffbf',
        1.5,
      );
    }
    function cloud(x, y, r, c, opacity) {
      if (opacity <= 0) return;
      const key = 'plume' + c.slice(1);
      if (!defs.some((d) => d.props.id === id(key)))
        grad(key, [c, c.slice(0, 7) + 'a0', c.slice(0, 7) + '00'], true);
      oval(x, y, r, r * 0.8, url(key), { opacity, filter: url('blur') });
    }
    function drops(x, from, to, active) {
      if (!active || to <= from) return;
      const y = from + (to - from) * phase ** 2;
      path('M0 -8C-2 -4 -7 1 -4 5Q0 10 4 5C7 1 2 -4 0 -8Z', water, '#c7f2ff', 1, {
        transform: 'translate(' + x + ' ' + y + ')',
      });
      for (let j = 0; j < 2; j++) {
        const u = (phase + j * 0.5) % 1;
        oval(x, to, 3 + u * 23, 1 + u * 3, 'none', { stroke: '#dcfbff', opacity: 1 - u });
      }
    }
    function pipette(x, y) {
      rect(x - 9, y, 18, 29, '#439eaa', 9);
      path('M-6 23V58L-2 68V78H2V68L6 58V23Z', glass, edge, 2, {
        transform: 'translate(' + x + ' ' + y + ')',
      });
      rect(x - 3, y + 35, 6, 25, water);
    }
    function flame(x, y) {
      const f = 3 * Math.sin(t * 78);
      oval(x, y - 18, 38, 48, url('fire'), { opacity: 0.48 });
      path('M0 0Q-20 -6 0 -44Q22 -5 0 0', '#ffa242', '#ffd084', 1, {
        transform: 'translate(' + x + ' ' + y + ') skewX(' + f + ')',
      });
      oval(x, y - 10, 5, 11, '#fff5cf');
    }
    oval(320, 327, 210, 10, '#0b243937', { filter: url('blur') });
    path('M55 328H585', 'none', '#8eb2c653', 1);
    const beaker = (level, inside, fill = initial) =>
      vessel(
        'cup',
        'M247 197Q261 209 261 216V312Q261 324 273 324H413Q425 324 425 312V197Z',
        343,
        197,
        82,
        324,
        level,
        fill,
        inside,
      );
    if (kind === 'neutral') {
      stand(89);
      vessel(
        'burette',
        'M307 19H333V161Q333 168 324 172V207L321 213H318L316 172Q307 168 307 161Z',
        320,
        19,
        13,
        213,
        36 + 52 * clamp((t - 0.25) * 1.8),
        initial,
      );
      ticks(308, 41, 25, 4.6);
      tap(320, 179);
      path('M226 88H283Q299 73 310 79M283 88Q299 104 310 98', 'none', '#92a5b8', 7);
      rect(305, 75, 10, 9, '#437c8c');
      rect(305, 94, 10, 9, '#437c8c');
      const level = 288 - 19 * clamp((t - 0.25) * 1.8);
      vessel(
        'flask',
        'M301 203V233Q301 239 294 248L249 306Q238 323 260 324H380Q402 323 391 306L346 248Q339 239 339 233V203Z',
        320,
        203,
        75,
        324,
        level,
        initial,
        () => {
          rect(240, level, 160, 60, 'rgba(248,119,168,' + settle * 0.64 + ')');
          cloud(320, level + 9, 15 + q * 30, '#f04f97', q * (1 - mix));
        },
        20,
      );
      drops(320, 216, level, t > 0.24 && t < 0.78);
    } else if (kind === 'filter') {
      stand(118);
      const level = 324 - 88 * clamp((t - 0.31) * 1.6);
      group({ transform: 'translate(86 0)' }, () => beaker(level));
      oval(354, 118, 65, 8, 'none', { stroke: '#70899e', strokeWidth: 6 });
      vessel('cone', 'M271 78L348 161V226L359 227V161L437 78Z', 354, 78, 83, 227, 227, null);
      path('M284 88L354 158L425 88Z', '#dae7e7ad', '#d9edf2', 2);
      path('M287 87L354 158L312 88Z', '#ffffff77');
      path('M290 118Q354 135 419 118', 'none', '#879cad', 5);
      if (q) {
        path('M319 115L354 151L389 115Z', '#b89660aa', 'none', 1, { opacity: q });
        path('M342 141L354 155L366 141Z', '#80522e', 'none', 1, { opacity: q });
      }
      tube('M247 18L325 126', 7);
      if (q && t < 0.86) {
        // The lip of the pouring beaker meets the glass rod.
        const jug = 'M251 27L226 6L181 38Q177 41 180 47L204 78Q209 84 215 78L246 39Z';
        path(jug, glass, edge, 2);
        group({ clipPath: clip('pour', jug) }, () => {
          rect(176, 29, 76, 66, '#b68a4d91');
          path('M187 45L207 72', 'none', '#ffffffb0', 3);
        });
        path('M251 27L315 121', 'none', '#ddb072', 2.5);
      }
      group({ transform: 'translate(86 0)' }, () =>
        group({ clipPath: url('cup') }, () => drops(268, 229, level, t > 0.32 && t < 0.94)),
      );
    } else if (kind === 'evaporate') {
      path('M247 160L202 323M393 160L438 323M320 160V299', 'none', '#74889a', 8);
      rect(207, 153, 226, 10, '#596f7c');
      for (let i = 212; i < 431; i += 6) path('M' + i + ' 154l-4 8', 'none', '#c1d1d8', 1);
      vessel(
        'lamp',
        'M304 232V249C244 274 257 324 288 324H352C383 324 396 274 336 249V232Z',
        320,
        232,
        57,
        324,
        286,
        initial,
        null,
        16,
      );
      rect(300, 227, 40, 14, steel);
      rect(315, 218, 10, 12, '#796355');
      if (t > 0.25 && t < 0.75) flame(320, 221);
      vessel(
        'dish',
        'M207 97Q227 153 301 153H339Q413 153 433 97Z',
        320,
        97,
        113,
        153,
        108 + 44 * clamp((t - 0.25) * 2),
        initial,
      );
      tube('M386 28L312 138', 6);
      for (let j = 0; j < 4; j++) {
        const x = 265 + j * 30 + Math.sin(t * 40 + j) * 6;
        path('M' + x + ' 94q-21 -20 0 -44t0 -36', 'none', '#a3c8da', 4, {
          filter: url('soft'),
          opacity: q * (1 - settle) * 0.65,
        });
      }
      for (let j = 0; j < 14; j++)
        path('M0 0l5 -6 7 4 -4 5Z', '#e1eef5', edge, 1, {
          opacity: mix,
          transform: 'translate(' + (273 + j * 6.5) + ' ' + (141 + 5 * Math.sin(j)) + ')',
        });
    } else if (kind === 'separate') {
      const out = clamp((t - 0.5) * 4);
      beaker(324 - out * 64);
      vessel(
        'sep',
        'M322 22V44C243 89 332 130 337 153V217H349V153C354 130 443 89 364 44V22Z',
        343,
        22,
        58,
        217,
        55 + out * 44,
        '#ecb552a8',
        () => rect(280, 91 + out * 62, 130, 135, '#67c9e9'),
        21,
      );
      tap(343, 163);
      drops(343, 219, 324 - out * 64, t > 0.5 && t < 0.75);
    } else {
      const cup = ['metal', 'dissolve', 'paper', 'oxygen'].includes(kind) || tool === '烧杯',
        measure = kind === 'measure' || tool === '量筒',
        flask = kind === 'flask';
      const level = !stage
        ? (measure ? 315 : 324) -
          (cup ? 116 : measure ? 201 : 210) * clamp(Number.isFinite(+pct) ? +pct / 100 : 0.5)
        : flask
          ? 253 - 100 * q - 25 * mix
          : measure
            ? 245 - 88 * q
            : kind === 'paper'
              ? 292
              : 193 - 32 * q;
      const x = cup ? 343 : 320,
        w = cup ? 82 : measure ? 37 : 43;
      function react(y) {
        if (['color', 'litmus', 'dissolve', 'metal'].includes(kind)) {
          const c = kind === 'litmus' ? '#d83765' : end;
          group({ opacity: mix }, () => rect(230, y, 220, 180, c));
          cloud(x, kind === 'dissolve' ? 297 : y + 24, 20 + q * 77, c, q * (1 - mix));
          if (kind === 'litmus') group({ opacity: settle }, () => rect(230, y, 220, 180, end));
        }
        if (kind === 'solid' || kind === 'lime') {
          const strength = !stage ? 1 : q * (kind === 'lime' ? 1 - settle : 1);
          const shift = kind === 'lime' ? 0 : settle;
          for (let j = 0; j < 6; j++)
            cloud(
              x + Math.sin(j * 4) * 15,
              304 - (1 - shift) * (j * 22),
              38 - 10 * shift,
              solid || '#e6eef2',
              strength * 0.82,
            );
        }
        if (kind === 'bubble')
          path('M291 294L308 278L329 286L348 301L332 322H309Z', '#d9e5e8', edge, 1, {
            opacity: 1 - 0.9 * mix,
          });
        if (['bubble', 'lime', 'gas'].includes(kind) && (!stage || (t > 0.25 && t < 1)))
          for (let j = 0; j < 24; j++) {
            const u = (j * 0.176 + t * 4) % 1;
            oval(
              x + Math.sin(j * 37 + u * 3) * u * 26,
              282 - (282 - y) * u,
              1 + (j % 4) * 0.64,
              1 + (j % 4) * 0.64,
              '#c6f5ff30',
              { stroke: '#609faf', opacity: 1 - u * 0.48 },
            );
          }
      }
      if (kind === 'oxygen') {
        vessel(
          'jar',
          'M304 154V179Q304 188 281 191Q261 193 261 210V313Q261 324 273 324H413Q425 324 425 313V210Q425 193 405 191Q382 188 382 179V154Z',
          343,
          154,
          82,
          324,
          324,
          null,
          null,
          39,
        );
      } else if (cup) {
        const height = kind === 'paper' || !stage ? level : level + 55;
        beaker(height, react);
      } else if (flask) {
        vessel(
          'vol',
          'M302 89V189C302 208 243 227 250 283Q254 324 300 324H340Q386 324 390 283C397 227 338 208 338 189V89Z',
          320,
          89,
          71,
          324,
          level,
          initial,
          null,
          18,
        );
        path('M300 132H340', 'none', '#df7268', 2);
      } else if (measure) {
        rect(252, 314, 136, 11, steel);
        vessel('cyl', 'M270 93H357V315H283V110Z', 320, 93, w, 315, level, initial, react);
        ticks(284, 113, 30, 6);
        path('M472 ' + (level + 4) + 'H357', 'none', edge, 1.4, {
          strokeDasharray: '4 4',
          markerEnd: url('arrow'),
        });
      } else vessel('tube', 'M277 93V281A43 43 0 0 0 363 281V93Z', 320, 93, 43, 324, level, initial, react);
      if (kind === 'flask' && t > 0.8) {
        rect(300, 76, 40, 16, steel);
        rect(293, 67, 54, 12, glass);
      } else if (kind === 'lime') {
        tube('M153 45H296Q320 45 320 69V282', 13);
        path('M180 30H255', 'none', edge, 1.6, { markerEnd: url('arrow') });
        label(121, 50, 'CO₂');
        oval(320, 282, 6, 2, '#6996a7');
      } else if (kind === 'metal') {
        rect(319, 38 + q * 92, 42, 164, steel);
        rect(319, 218, 42, 76, 'rgba(186,91,45,' + mix * 0.87 + ')');
      } else if (kind === 'paper') {
        rect(320, 57, 46, 252, '#e9e4d3');
        rect(320, 282 - q * 185, 46, 25 + q * 185, '#9dcbe277');
        for (let j = 0; j < 3; j++)
          oval(343, 277 - q * (50 + 55 * j), 13, 5, ['#d9626c', '#368dc2', '#649349'][j], {
            filter: url('soft'),
          });
      } else if (kind === 'oxygen') {
        const y = 136 + mix * 132;
        path('M343 ' + y + 'l35 -125', 'none', '#bc854a', 9);
        if (settle) flame(343, y);
        else oval(343, y, 5, 7, url('fire'));
      } else if (kind === 'dissolve') tube('M280 45L370 300', 7);
      else if (stage || kind === 'drop') {
        pipette(x, 6);
        drops(x, 85, level, !stage || (t > 0.24 && t < 0.65));
      }
    }
    return h(
      'svg',
      {
        className: 'csl-studio-stage',
        viewBox: '0 0 640 360',
        role: 'img',
        'aria-label': name || '自定义实验',
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      },
      h('defs', null, ...defs),
      ...items,
    );
  };
}
