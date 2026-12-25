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

import coast from './coast.js';
// Unwrap before filling: closing an open subpath alone would restore the seam.
export function unwrap(points) {
  let shift = 0;
  return points.map(([x, y], i) => {
    if (i) {
      const delta = x - points[i - 1][0];
      if (abs(delta) > 180) shift -= 360 * Math.sign(delta);
    }
    return [x + shift, y];
  });
}
const land = coast.map((ring) => {
  const p = unwrap(ring),
    first = p[0],
    last = p.at(-1);
  if (abs(last[0] - first[0]) > 180) p.push([last[0], -90], [first[0], -90]);
  return p;
});
import { project } from './math.js';
add(
  'read',
  '原文精读与句法标注',
  /文言文|诗词|平仄|韵脚|意象|修辞|逐句|长难句|语法分析|从句|句子成分|词根|词缀|精读|论据|材料分析/,
  [],
  ({ rows, sel }) => rows[sel]?.join(' · ') || '请提供原文片段、成分类别与解释。',
  '点选句中片段，查看对应解释、译文或语法。',
);
add(
  'listen',
  '逐句听写与跟读',
  /英语听力|跟读|听写|单句循环/,
  [],
  () => '',
  '录音由学习者本地选择，字幕时间来自课程材料。',
);
add(
  'network',
  '人物、因果与论证关系',
  /人物关系|因果网络|因果关系|论证|观点对照|辩证|知识图谱|哲学|概念关系|答题逻辑|情节演变|关系网/,
  [],
  ({ rows, sel, arrow, box, text }) => {
    if (!rows.length) return '请提供 rows，每项为 [起点, 关系, 终点, 依据]。';
    const focus = rows[sel],
      links = [
        focus,
        ...rows.filter((r) => r !== focus && [r[0], r[2]].some((x) => x === focus[0] || x === focus[2])),
      ].slice(0, 7);
    const ids = [...new Set(links.flatMap((r) => [r[0], r[2]]))],
      P = (v) => {
        const a = (tau * ids.indexOf(v)) / ids.length;
        return [320 + 235 * cos(a), 180 + 143 * sin(a)];
      };
    for (let i = links.length - 1; i >= 0; i--) {
      const [x, r, y] = links[i],
        [a, b] = P(x),
        [u, v] = P(y),
        k = atan2(v - b, u - a),
        q = i ? '#8593a6' : 1;
      arrow(a, b, u - 55 * cos(k), v - 24 * sin(k), q, i ? 1 : 3);
      text(r, (a + u) / 2, (b + v) / 2 - 8, q, 15, 'center', 120);
    }
    ids.forEach((v) => {
      const [x, y] = P(v);
      box(x - 54, y - 18, 108, 36, '#176d71');
      text(v, x, y + 5, 'white', 15, 'center', 101);
    });
    return focus.join(' · ');
  },
  '点选人物或命题查看相邻关系，箭头方向由课程材料给出。',
);
add(
  'history',
  '多线历史与情节演变',
  /历史事件|历史时间|历史演变|多线|编年|大事年表|历史脉络/,
  [],
  ({ rows, sel, text, graph, line, dot, t }) => {
    const data = rows.filter((r) => Number.isFinite(+r[1]));
    if (!data.length) return '需要 [事件, 年份或序号, 线索, 说明]，公元前年份可用负数。';
    const tracks = [...new Set(data.map((r) => r[2]))].slice(0, 5),
      dates = data.map((r) => +r[1]),
      a = min(...dates) - 1,
      b = max(...dates) + 1;
    const g = graph(a, b, 0, tracks.length, [115, 30, 473, 278], '年份 / 序号', '');
    tracks.forEach((v, i) => {
      const y = g.Y(i + 0.5);
      text(v, 90, y, null, 14, 'right', 80);
      line(115, y, 588, y, i);
      data
        .filter((r) => r[2] === v)
        .forEach(([s, n], j) => {
          dot(g.X(n), y, s === rows[sel][0] ? 7 : 4, i);
          text(s, g.X(n), y + (j % 2 ? 20 : -10), i, 13, 'center', 92);
        });
    });
    line(g.X(a + t * (b - a)), 30, g.X(a + t * (b - a)), 308, 3);
    return rows[sel].join(' · ') + ' · 游标 ' + fmt(a + t * (b - a));
  },
);
add(
  'map',
  '历史地图与洋流',
  /地图|疆域|地理位置|经纬度|洋流|迁徙|航线/,
  [
    ['中心经度', -180, 180, 0],
    ['中心纬度', -85, 85, 0],
    ['放大倍数', 1, 24, 1, 0.5],
    ['点 1 / 路线 2 / 区域 3', 1, 3, 1],
  ],
  ({ rows, sel, path, arrow, dot, text, t, line, box, linear, badge, c, cache = {} }, [a, b, k, mode]) => {
    const P = (x, y) => [320 + (x - a) * 1.7 * k, 180 - (y - b) * 1.7 * k];
    box(0, 0, 640, 360, linear(0, 0, 0, 360, '#2876ae22', '#43bece0d'));
    const earth = linear(0, 40, 0, 335, '#65ae9e88', '#6abba069', '#a5b69488');
    c.save();
    c.beginPath();
    c.rect(...P(-180, 90), 612 * k, 306 * k);
    c.clip();
    cache.land ??= land.flatMap((p) => {
      const shift = p.some(([x]) => x > 180) ? -360 : p.some(([x]) => x < -180) ? 360 : 0;
      return (shift ? [0, shift] : [0]).map((d) => p.map(([x, y]) => P(x + d, y)));
    });
    for (const pts of cache.land) {
      path(pts, earth, 1, true);
      path(pts, '#5eaa9b99', 0.75);
    }
    c.restore();
    for (let i = -180; i <= 180; i += 30) {
      const [x, y] = P(i, i);
      line(x, 27, x, 333, '#7897b338', 1);
      if (!(i % 60) && x > 14 && x < 626) text(i + '°', x, 350, null, 11);
      if (abs(i) <= 60 && y > 24 && y < 330) {
        line(14, y, 626, y, '#7897b338', 1);
        text(i + '°', 24, y - 4, null, 11);
      }
    }
    const valid = rows.filter((r) => abs(+r[1]) <= 180 && abs(+r[2]) <= 90),
      years = valid
        .map((r) => +r[3])
        .filter(Number.isFinite)
        .sort((a, b) => a - b);
    const year = years.length ? years[floor(t * (years.length - 1))] : null,
      points = valid.filter((r) => !Number.isFinite(+r[3]) || (mode === 3 ? +r[3] === year : +r[3] <= year));
    const coords = points.map((r) => P(+r[1], +r[2]));
    if (mode === 3 && coords.length > 2) {
      const polygon = unwrap(points.map((r) => [+r[1], +r[2]]));
      c.save();
      c.beginPath();
      c.rect(...P(-180, 90), 612 * k, 306 * k);
      c.clip();
      for (const d of [-360, 0, 360])
        path(
          polygon.map(([x, y]) => P(x + d, y)),
          '#da8a4477',
          2,
          true,
        );
      c.restore();
    }
    const labels = [];
    points.forEach((r, i) => {
      const [x, y] = coords[i];
      if (mode === 2 && i) {
        const [u, v] = coords[i - 1],
          dx = x - u;
        const route = (a, b) => arrow(a, v, b, y, linear(a, v, b, y, '#21afa8', '#e6804f'), 3);
        if (abs(dx) > 306 * k) {
          const shift = Math.sign(dx) * 612 * k;
          route(u, x - shift);
          route(u + shift, x);
        } else route(u, x);
      }
      dot(x, y, r === rows[sel] ? 6 : 3, 1);
      if (x >= 0 && x <= 640 && y >= 0 && y <= 360) {
        const X = clamp(x, 63, 577),
          Y = [-22, 22, -50, 50, -78, 78]
            .map((d) => y + d)
            .find(
              (v) =>
                v >= 14 &&
                v < 346 &&
                !labels.some(
                  ([u, w]) => abs(X - u) < min(128, 20 + 13 * String(r[0]).length) && abs(v - w) < 25,
                ),
            );
        if (Y != null) {
          labels.push([X, Y]);
          if (abs(Y - y) > 24 || X !== x) line(x, y, X, Y, 1, 1);
          badge(r[0], X, Y, null, 13, 110);
        }
      }
    });
    return (
      'Natural Earth 等距圆柱投影 · 仅示海岸线' +
      (year != null ? ' · 时点 ' + year : '') +
      ' · ' +
      (rows[sel]?.join(' / ') || '导入经纬度和年份以叠加课程内容')
    );
  },
);
add(
  'climate',
  '气温、降水与地形剖面',
  /气候图|降水|气温|地形剖面/,
  [['气候 1 / 地形 2', 1, 2, 1]],
  ({ rows, graph, path, box, text }, [k]) => {
    const r = rows.length
      ? rows
      : [
          ['1', 4, 20],
          ['2', 7, 25],
          ['3', 13, 46],
          ['4', 18, 60],
          ['5', 22, 90],
          ['6', 25, 120],
          ['7', 28, 180],
          ['8', 27, 150],
          ['9', 23, 90],
          ['10', 18, 50],
          ['11', 10, 25],
          ['12', 5, 20],
        ];
    const a = r.map((v) => +v[1]),
      b = r.map((v) => +v[2] || 0),
      g = graph(
        0,
        r.length,
        min(0, ...a),
        max(1, ...a),
        undefined,
        k === 1 ? '月份' : '等距位置',
        k === 1 ? '气温 °C' : '海拔 m',
      ),
      h = max(1, ...b);
    if (k === 1) b.forEach((v, i) => box(g.X(i + 0.15), 315, 390 / r.length, (-v / h) * 275, '#448fec66'));
    const pts = a.map((v, i) => [g.X(i + 0.5), g.Y(v)]);
    path(pts, 1);
    if (k === 2) path([[g.X(0.5), 315], ...pts, [g.X(a.length - 0.5), 315]], '#119f9755', 1, true);
    return (
      (rows.length ? '课程数据' : '示例数据') +
      (k === 1 ? ' · 蓝柱降水量峰值 ' + h + ' mm' : ' · 高差 ' + fmt(max(...a) - min(...a)) + ' m')
    );
  },
);
add(
  'plates',
  '板块运动',
  /板块|俯冲|海岭/,
  [['汇聚 1 / 张裂 2 / 错动 3', 1, 3, 1]],
  ({ path, box, arrow, t }, [k]) => {
    if (k === 3) {
      for (const i of [-1, 1]) {
        box(320 + i * (40 + t * 55) - 190, 180 + i * 55 - 50, 380, 100, i === 1 ? 0 : 1);
        arrow(320, 180 + i * 55, 320 + i * 100, 180 + i * 55, 2);
      }
    } else {
      const x = k === 1 ? 0 : t * 100;
      box(320 + x, 125, 300, 49, 1);
      box(20 - x, 125, 300, 49, 0);
      if (k === 1)
        path(
          [
            [302, 149],
            [320, 149],
            [360 + t * 140, 183 + t * 120],
          ],
          0,
          38,
        );
      else
        path(
          [
            [320 - x, 170],
            [320, 107],
            [320 + x, 170],
          ],
          3,
          1,
          true,
        );
      for (const i of [-1, 1]) arrow(320 + i * 160, 93, 320 + i * (k === 1 ? 80 : 240), 93, 2);
    }
    return ['汇聚与俯冲', '张裂与岩浆上涌', '水平错动'][k - 1] + ' · 运动方向示意';
  },
);
add(
  'color',
  '色相环与混色',
  /色相|色彩|明度|饱和度|RGB|HSV|CMYK|互补色/i,
  [
    ['色相 °', 0, 360, 195],
    ['饱和度 %', 0, 100, 75],
    ['明度 %', 0, 100, 85],
  ],
  ({ path, box, dot, text }, [h, s, v]) => {
    s /= 100;
    v /= 100;
    const rgb = (h) =>
      [5, 3, 1].map((n) => {
        const k = (n + h / 60) % 6;
        return round(255 * v * (1 - s * max(0, min(k, 4 - k, 1))));
      });
    const color = (h) => 'rgb(' + rgb(h).join(',') + ')',
      P = (h) => [186 + 132 * cos((h * pi) / 180), 180 + 132 * sin((h * pi) / 180)];
    for (let i = 0; i < 360; i++) path([[186, 180], P(i), P(i + 1.2)], color(i), 1, true);
    for (const i of [0, 1]) {
      const a = (h + i * 180) % 360;
      dot(...P(a), 7, 'white', true);
      box(370, 70 + 124 * i, 212, 84, color(a));
      text(i ? '互补色' : '当前色', 476, 58 + 124 * i);
    }
    const r = rgb(h),
      m = max(...r);
    return (
      'RGB ' +
      r.join(' / ') +
      ' · 理想 CMYK % ' +
      [...r.map((x) => (m ? round(100 * (1 - x / m)) : 0)), round(100 * (1 - m / 255))].join(' / ')
    );
  },
);
add(
  'perspective',
  '透视与构图',
  /透视|消失点|构图|黄金分割|九宫格/,
  [
    ['消失点横位', 20, 620, 320],
    ['地平线', 25, 325, 130],
    ['一点 / 两点 / 三点', 1, 3, 1],
    ['三分 1 / 黄金 2', 1, 2, 1],
  ],
  ({ line, dot, path }, [x, y, k, g]) => {
    const r = g === 1 ? 1 / 3 : 0.382;
    for (const s of [r, 1 - r]) {
      line(640 * s, 0, 640 * s, 360, '#8a9aaa77');
      line(0, 360 * s, 640, 360 * s, '#8a9aaa77');
    }
    line(0, y, 640, y, 2);
    for (const [i, [a, b]] of [
      [x, y],
      [640 - x, y],
      [320, 12],
    ]
      .slice(0, k)
      .entries()) {
      dot(a, b, 6, i);
      for (const u of [245, 395]) for (const v of [168, 302]) line(a, b, u, v, i, 1);
    }
    path(
      [
        [245, 168],
        [395, 168],
        [395, 302],
        [245, 302],
        [245, 168],
      ],
      1,
      3,
    );
    return '拖动改变主消失点 · 辅助线网格与参考画框';
  },
);
add(
  'solid',
  '素描球体光影',
  /素描|光影|光源|明暗|几何体/,
  [
    ['光源方位 °', 0, 360, 135],
    ['环境光', 0, 1, 0.15, 0.05],
  ],
  ({ c, dot, rot, t }, [a, b]) => {
    const q = (a * pi) / 180 + rot[0] + tau * t,
      x = cos(q),
      y = sin(q + rot[1]);
    dot(320 - 87 * x, 295, 150, '#17243240', false, 28);
    const g = c.createRadialGradient(320 + 66 * x, 168 - 66 * y, 0, 320, 168, 130);
    g.addColorStop(0, '#fafafa');
    g.addColorStop(0.68, '#999999');
    g.addColorStop(1, 'hsl(0,0%,' + (8 + b * 50) + '%)');
    dot(320, 168, 130, g);
    dot(320 + 153 * x, 168 - 153 * y, 7, 1);
    return '橙点为光源方向 · 球体明暗与投影为绘画示意';
  },
);
add(
  'layers',
  '图层混合',
  /图层|混合模式|叠加模式/,
  [
    ['透明度', 0, 1, 0.7, 0.01],
    ['正常 / 正片叠底 / 滤色 / 叠加', 1, 4, 1],
  ],
  ({ c, dot, box, t }, [a, k]) => {
    box(110, 24, 420, 308, '#dcded9');
    dot(264, 180, 119, 0);
    c.globalAlpha = a;
    c.globalCompositeOperation = ['source-over', 'multiply', 'screen', 'overlay'][k - 1];
    dot(380 + 60 * sin(tau * t), 180, 118, 1);
    return '橙色上层 · ' + c.globalCompositeOperation;
  },
);
add(
  'cell',
  '细胞结构与生理过程',
  /细胞结构|细胞膜|细胞器|细胞呼吸|生物学|细胞核|细胞质/,
  [['细胞膜 / 细胞核 / 线粒体 / 物质转运', 1, 4, 1]],
  ({ dot, arrow, text, path, t, linear, sphere, badge }, [k]) => {
    dot(300, 180, 215, '#3bc6ad29', false, 146);
    dot(300, 180, 208, linear(100, 80, 500, 280, '#55d1be4d', '#35b6c81f'), false, 139);
    for (let j = 0; j < 65; j++)
      dot(300 + 177 * cos(j * 43) * sin(j), 180 + 113 * sin(j * 43) * sin(j), 2, '#479aba72');
    for (let j = 0; j < 5; j++)
      path(
        Array.from({ length: 30 }, (_, i) => [303 + j * 7 + 13 * sin(i * 0.12), 117 + i * 3]),
        '#927adc83',
        3,
      );

    dot(300, 180, 208, k === 1 ? 1 : 0, true, 139);
    sphere(245, 160, 62, k === 2 ? 1 : 2);
    sphere(258, 168, 17, 3);
    for (const [x, y] of [
      [385, 121],
      [347, 250],
      [180, 238],
    ]) {
      dot(x, y, 43, k === 3 ? 1 : 0, false, 21);
      path(
        Array.from({ length: 51 }, (_, i) => [x - 33 + i * 1.3, y + 11 * sin(i * 0.5)]),
        'white',
        2,
      );
    }
    for (const [label, x, y, u, v] of [
      ['细胞膜', 151, 83, 83, 48],
      ['细胞核', 209, 146, 70, 142],
      ['线粒体', 410, 112, 541, 82],
    ]) {
      path(
        [
          [x, y],
          [u, v],
        ],
        '#83a6be',
        1.4,
      );
      badge(label, u, v);
    }
    if (k === 4) {
      arrow(585, 180, 395, 180, 1);
      dot(580 - 180 * t, 180, 8, 1);
    }
    text(['细胞膜', '细胞核', '线粒体', '跨膜转运'][k - 1], 320, 348);
    return (
      ['选择性屏障', '遗传信息存储与调控', '有氧呼吸的重要场所', '示意跨膜移动，实际方向取决于转运机制'][
        k - 1
      ] + ' · 动物细胞简图'
    );
  },
);
add(
  'anatomy',
  '循环系统与解剖分层',
  /解剖|医学|循环系统|心脏|血液循环|生理过程/,
  [['轮廓 / 器官 / 循环', 1, 3, 3]],
  ({ dot, path, t, rows, sel, c, linear, badge }, [k]) => {
    function organ(d, fill, edge) {
      c.beginPath();
      d();
      c.closePath();
      c.fillStyle = fill;
      c.fill();
      c.strokeStyle = edge;
      c.lineWidth = 1.6;
      c.stroke();
    }
    dot(320, 43, 29, '#8bb1c54a', false, 35);
    organ(
      () => {
        c.moveTo(297, 66);
        c.bezierCurveTo(306, 105, 179, 64, 199, 160);
        c.quadraticCurveTo(207, 222, 220, 320);
        c.lineTo(420, 320);
        c.bezierCurveTo(447, 119, 483, 112, 364, 89);
        c.quadraticCurveTo(338, 84, 343, 66);
      },
      linear(200, 90, 430, 300, '#86b6c644', '#8799b41c'),
      '#86a6b466',
    );
    if (k > 1) {
      for (const side of [-1, 1]) {
        c.save();
        c.translate(320, 0);
        c.scale(side, 1);
        organ(
          () => {
            c.moveTo(16, 146);
            c.bezierCurveTo(42, 57, 91, 129, 87, 191);
            c.bezierCurveTo(78, 227, 4, 201, 16, 146);
          },
          linear(10, 127, 87, 205, '#f6a294ba', '#d6577666'),
          '#cb6876',
        );
        path(
          [
            [0, 85],
            [0, 130],
            [39, 153],
            [52, 180],
          ],
          '#94b8c9',
          5,
        );
        path(
          [
            [39, 153],
            [64, 145],
          ],
          '#94b8c9',
          3,
        );
        c.restore();
      }
      organ(
        () => {
          c.moveTo(320, 185);
          c.bezierCurveTo(278, 151, 279, 221, 330, 238);
          c.bezierCurveTo(372, 188, 342, 158, 320, 185);
        },
        linear(290, 170, 345, 239, '#ee9391', '#b42e53'),
        '#e87276',
      );
      path(
        [
          [248, 152],
          [143, 131],
        ],
        '#90a5bb',
      );
      badge('肺', 129, 131);
      path(
        [
          [343, 214],
          [477, 240],
        ],
        '#90a5bb',
      );
      badge('心脏', 497, 240);
    }
    if (k === 3)
      for (const i of [-1, 1]) {
        const P = (u) => [320 + i * 56 * sin(tau * u), 207 - 85 * sin(2 * tau * u)];
        path(
          Array.from({ length: 161 }, (_, j) => P(j / 320)),
          i === 1 ? 3 : 4,
          3,
        );
        dot(...P(t / 2), 5, i === 1 ? 3 : 4);
      }
    return rows[sel]?.join(' · ') || '示意路径：右心 → 肺 → 左心 → 全身 → 右心。仅作教学简图。';
  },
);
