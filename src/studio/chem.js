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
const blue = '#408af29a',
  clear = '#7fc9d740',
  pink = '#ed4aaf8a',
  brown = '#ba673e',
  chalk = '#b8c6cf',
  green = '#5eaf8e88';
export const labs = [
  [
    '酸碱滴定',
    /酸碱滴定|中和滴定|酚酞/,
    '滴定管 · 锥形瓶',
    [
      '碱液在滴定管中，瓶内为含酚酞的酸液',
      '滴入碱液，局部出现粉红色',
      '混匀后局部颜色褪去',
      '微过量时出现持久浅粉色',
    ],
    clear,
    '#f287b888',
    'neutral',
  ],
  [
    '碳酸盐与酸',
    /碳酸钙与|碳酸盐与|二氧化碳制取|制取二氧化碳|酸与碳酸盐/,
    '滴管 · 试管',
    ['观察白色碳酸钙', '加入酸液', '固体表面冒出气泡', '固体减少，逸出 CO₂'],
    clear,
    clear,
    'bubble',
  ],
  [
    '石灰水检验 CO₂',
    /石灰水|检验二氧化碳/,
    '导气管 · 试管',
    ['澄清石灰水', '通入二氧化碳', '生成白色碳酸钙沉淀', '继续通入过量 CO₂，沉淀逐渐溶解'],
    clear,
    clear,
    'lime',
  ],
  [
    '氢氧化铜沉淀',
    /氢氧化铜|蓝色沉淀/,
    '滴管 · 试管',
    ['蓝色硫酸铜溶液', '加入碱液', '出现蓝色絮状沉淀', '静置后蓝色沉淀下沉'],
    blue,
    clear,
    'solid',
    '#2482db',
  ],
  [
    '铁置换铜',
    /铁.*硫酸铜|置换反应|铁钉/,
    '烧杯 · 铁片',
    ['蓝色硫酸铜溶液', '浸入铁片', '表面析出红色铜', '溶液逐渐变浅绿'],
    blue,
    green,
    'metal',
  ],
  [
    '混合物过滤',
    /过滤|滤纸/,
    '漏斗 · 滤纸 · 玻璃棒 · 烧杯',
    ['安装漏斗和滤纸', '沿玻璃棒引流悬浊液', '固体被滤纸截留', '下方收集较澄清的滤液'],
    clear,
    clear,
    'filter',
  ],
  [
    '蒸发结晶',
    /蒸发结晶|蒸发皿|食盐结晶/,
    '蒸发皿 · 玻璃棒 · 加热台',
    ['溶液置于蒸发皿', '水分逐渐蒸发', '溶液浓缩，出现晶体', '停止加热，余热继续蒸发'],
    clear,
    clear,
    'evaporate',
  ],
  [
    '淀粉遇碘',
    /碘.*淀粉|淀粉.*碘/,
    '滴管 · 试管',
    ['观察淀粉液', '加入碘液', '蓝色扩散', '混匀后呈蓝黑色'],
    clear,
    '#263979db',
    'color',
  ],
  [
    '氢氧化铁沉淀',
    /氢氧化铁|红褐色沉淀/,
    '滴管 · 试管',
    ['黄色铁盐溶液', '加入碱液', '形成红褐色絮状物', '静置，观察分层'],
    '#eac45088',
    clear,
    'solid',
    brown,
  ],
  [
    '氯化银沉淀',
    /氯化银|银离子检验/,
    '滴管 · 试管',
    ['含氯离子的澄清溶液', '加入硝酸银溶液', '出现白色浑浊', '白色氯化银沉淀聚集'],
    clear,
    clear,
    'solid',
    chalk,
  ],
  [
    '溶解与扩散',
    /扩散实验|溶解实验|高锰酸钾扩散/,
    '烧杯 · 玻璃棒',
    ['观察清水', '加入有色晶体', '颜色扩散', '搅拌后颜色趋于均匀'],
    clear,
    '#873cc899',
    'dissolve',
  ],
  [
    '量筒读数',
    /量筒|凹液面|俯视读数/,
    '量筒 · 滴管',
    ['量筒放在水平面上', '加入液体', '观察凹液面', '视线平齐凹液面最低处'],
    clear,
    clear,
    'measure',
  ],
  [
    '分液',
    /分液漏斗|油水分离/,
    '分液漏斗 · 烧杯',
    ['静置观察油水分层', '下层水相清晰', '打开活塞，水相流出', '界面到达活塞时关闭，油相留在漏斗内'],
    clear,
    clear,
    'separate',
  ],
  [
    '酸碱指示剂',
    /石蕊|酸碱指示剂/,
    '滴管 · 试管',
    ['中性石蕊呈紫色', '加入酸液', '酸性时变红', '另一份样品加碱后变蓝'],
    '#9862bf88',
    blue,
    'litmus',
  ],
  [
    '硫酸钡沉淀',
    /硫酸钡|硫酸根检验/,
    '滴管 · 试管',
    ['澄清硫酸盐溶液', '加入钡盐溶液', '出现白色浑浊', '白色不溶物沉降'],
    clear,
    clear,
    'solid',
    chalk,
  ],
  [
    '氧气助燃',
    /氧气检验|检验氧气|带火星/,
    '集气瓶 · 木条',
    ['瓶中为待测氧气', '靠近带火星木条', '木条伸入瓶中', '木条复燃，说明气体具有助燃性'],
    null,
    null,
    'oxygen',
  ],
  [
    '稀释与定容',
    /容量瓶|定容|溶液配制/,
    '容量瓶 · 滴管',
    ['已冷却的溶液转移入瓶', '补入洗涤液并加水', '接近刻线时改用滴管', '凹液面最低处与刻线相切，塞紧后混匀'],
    clear,
    clear,
    'flask',
  ],
  [
    '纸色谱',
    /纸色谱|纸层析/,
    '烧杯 · 滤纸条',
    ['样品点高于液面', '展开剂沿纸上升', '不同组分迁移速率不同', '标记溶剂前沿，比较色带距离'],
    clear,
    clear,
    'paper',
  ],
];
function vessel(d, x, y, w, h, level, liquid, kind) {
  const { c, path, line, box, dot } = d,
    r = w / 2;
  let pts =
    kind === 'flask'
      ? [
          [x - 14, y],
          [x - 14, y + 80],
          [x - r, y + h - 10],
          [x - r + 8, y + h],
          [x + r - 8, y + h],
          [x + r, y + h - 10],
          [x + 14, y + 80],
          [x + 14, y],
        ]
      : [
          [x - r, y],
          [x - r, y + h - 15],
          [x - r + 10, y + h],
          [x + r - 10, y + h],
          [x + r, y + h - 15],
          [x + r, y],
        ];
  c.save();
  path(pts, clear, 1, true);
  c.clip();
  if (liquid) box(x - r, y + h - level, w, level, liquid);
  c.restore();
  path(pts, '#6d9ba9', 2.8);
  if (kind === 'beaker' || kind === 'measure')
    for (let i = 1; i < 10; i++)
      line(x - r, y + ((h - 10) * i) / 10, x - r + (i % 2 ? 10 : 20), y + ((h - 10) * i) / 10, '#6d9ba9');
}
function drawLab(d, index) {
  const { t, text, line, dot, path, box, c } = d,
    [title, , tools, steps, start, end, kind, solid] = labs[index];
  const step = min(3, floor(t * 4)),
    q = clamp((t - 0.25) * 2),
    s = clamp(4 * t - 3),
    x = 190;
  text(title, 410, 55, 0, 21, 'left', 220);
  text('器具', 410, 98, 2, 14, 'left');
  text(tools, 410, 125, null, 15, 'left', 215);
  steps.forEach((_, i) => {
    dot(422 + i * 46, 170, i === step ? 8 : 5, i <= step ? 0 : '#91a6b6');
    text(i + 1, 422 + i * 46, 197);
  });
  const drop = (x, y) => {
    if (t > 0.25 && t < 0.75) dot(x, y + ((t * 10) % 1) * 54, 4, 0, false, 7);
  };
  function pipette(x, y) {
    dot(x, y, 10, 3, false, 15);
    path(
      [
        [x - 6, y + 11],
        [x - 6, y + 65],
        [x, y + 83],
        [x + 6, y + 65],
        [x + 6, y + 11],
      ],
      '#7294a6',
    );
    box(x - 4, y + 23 + 22 * q, 8, 40 - 22 * q, blue);
    drop(x, y + 86);
  }
  if (kind === 'filter' || kind === 'separate') {
    const sep = kind === 'separate';
    vessel(d, x, 225, 136, 105, 12 + 63 * q, clear, 'beaker');
    path(
      [
        [95, 57],
        [182, 157],
        [182, 221],
        [198, 221],
        [198, 157],
        [285, 57],
      ],
      '#659cab',
      3,
    );
    if (sep) {
      const y = 155 - 65 * (1 - q),
        w = 8 + 65 * (1 - q) * 0.8;
      path(
        [
          [x - w, y],
          [182, 155],
          [198, 155],
          [x + w, y],
        ],
        blue,
        1,
        true,
      );
      path(
        [
          [x - w, y],
          [x + w, y],
          [x + w + 24, y - 30],
          [x - w - 24, y - 30],
        ],
        '#eeaa4399',
        1,
        true,
      );
      line(166, 174, 215, 174, 1, 5);
    } else {
      path(
        [
          [115, 68],
          [190, 147],
          [265, 68],
        ],
        chalk,
        4,
      );
      line(49, 20, 182, 115, 0, 4);
      if (step) {
        for (let i = 0; i < 32; i++) dot(190 + sin(i * 8) * (i % 22), 135 - (i % 22), 2, brown);
      }
      if (step === 1 || step === 2) line(55, 32, 169, 114, brown, 5);
    }
    drop(x, 225);
  } else if (kind === 'evaporate') {
    box(90, 245, 200, 30, 2);
    path(
      [
        [63, 158],
        [99, 216],
        [280, 216],
        [318, 158],
      ],
      '#7396a6',
      4,
    );
    box(100, 160 + 51 * q, 180, 55 - 51 * q, blue);
    line(42, 55, 202, 209, 0, 4);
    if (step === 1 || step === 2)
      for (let j = 0; j < 8; j++) dot(105 + 22 * j, 150 - ((t * 360 + j * 17) % 100), 5, '#92bcc7aa');
    if (step > 1) for (let j = 0; j < 42; j++) box(108 + j * 4, 206 - (j % 9), 6, 6, chalk);
  } else if (kind === 'neutral') {
    vessel(d, x, 174, 165, 154, 45 + 22 * t, step === 3 ? end : start, 'flask');
    line(88, 26, 88, 326, 2, 4);
    line(42, 326, 126, 326, 2, 6);
    line(88, 63, 192, 63, 2, 4);
    box(181, 15, 18, 113, 0, true);
    box(184, 20 + t * 55, 12, 104 - 55 * t, blue);
    for (let i = 0; i < 12; i++) line(181, 21 + 9 * i, 189, 21 + 9 * i);
    line(169, 129, 211, 129, 1, 4);
    line(190, 129, 190, 157, 0, 3);
    drop(190, 164);
    if (step === 1) dot(190, 285, 14, pink);
  } else if (kind === 'paper') {
    vessel(d, x, 130, 160, 190, 30, clear, 'beaker');
    box(164, 50, 52, 253, chalk);
    line(164, 265, 216, 265);
    box(164, 265 - 183 * t, 52, 183 * t, '#4388bb44');
    for (let i = 0; i < 3; i++) dot(190, 265 - t * (43 + i * 47), 9, i);
  } else if (kind === 'flask') {
    vessel(d, x, 115, 180, 211, 60 + 116 * t, blue, 'flask');
    line(164, 150, 216, 150, 3, 2);
    pipette(x, 17);
  } else if (kind === 'measure') {
    vessel(d, x, 85, 74, 215, 25 + 100 * q, blue, 'measure');
    box(120, 300, 140, 9, 0);
    path(
      [
        [153, 267 - 100 * q],
        [170, 274 - 100 * q],
        [190, 275 - 100 * q],
        [210, 274 - 100 * q],
        [227, 267 - 100 * q],
      ],
      0,
    );
    if (step === 3) line(80, 175, 342, 175, 3);
  } else {
    const wide = ['metal', 'dissolve', 'oxygen'].includes(kind);
    vessel(
      d,
      x,
      126,
      wide ? 158 : 86,
      204,
      109 + 17 * q,
      kind === 'litmus' && step === 2 ? '#ec526888' : step > 1 ? end : start,
      wide ? 'beaker' : 'tube',
    );
    if (kind === 'metal') {
      box(175, 28 + 138 * q, 30, 143, '#8593a5');
      if (step > 1) for (let i = 0; i < 45; i++) dot(179 + (i % 7) * 4, 209 + i * 2, 3, brown);
    } else if (kind === 'oxygen') {
      line(190, 20 + 97 * q, 190, 119 + 97 * q, brown, 7);
      dot(190, 119 + 97 * q, step === 3 ? 17 : 4, 1, false, step === 3 ? 30 : 5);
    } else if (kind === 'lime') {
      path(
        [
          [48, 60],
          [190, 60],
          [190, 278],
        ],
        0,
        5,
      );
    } else if (kind === 'dissolve') line(95, 58, 205, 283, 2, 4);
    else pipette(190, 25);
    if (kind === 'bubble') dot(190, 304, 18 - 15 * q, chalk);
    if ((kind === 'bubble' || kind === 'lime') && step > 0)
      for (let i = 0; i < 15; i++)
        dot(x + 25 * sin(i * 31), 284 - ((i * 19 + t * 330) % 75), 3 + (i % 3), 0, true);
    if (kind === 'solid' || kind === 'lime')
      for (let j = 0; j < floor(105 * q * (kind === 'lime' ? 1 - s : 1)); j++) {
        dot(
          x + sin(j * 17) * 31,
          307 - (j % 91) * (kind === 'lime' ? 1 : 1 - 0.88 * s),
          3 + (j % 3),
          solid || chalk,
        );
      }
    if (['color', 'litmus', 'dissolve'].includes(kind) && step === 1) dot(x, 241, 5 + 21 * q, end);
  }
  text('阶段 ' + (step + 1) + ' / 4', 410, 242, 0, 16, 'left');
  text('课堂模拟 · 非实操规程', 410, 279, null, 13, 'left');
  return (
    steps[step] +
    '。' +
    (step < 3
      ? ' 下一步预测：' + ['加入试剂或改变条件后会怎样？', '哪些现象支持判断？', '最终能观察到什么？'][step]
      : '请区分观察到的现象和推断出的结论。')
  );
}
labs.forEach(([name, re], i) =>
  add(
    'lab' + (i + 1),
    name,
    re,
    [],
    (d) => drawLab(d, i),
    '播放或按步骤查看器具和现象。颜色、时间与用量为示意。',
  ),
);
add(
  'chem',
  '化学实验台',
  /化学实验|实验器具|实验流程|实验现象/,
  [['实验编号', 1, labs.length, 1]],
  (d, [i]) => drawLab(d, i - 1),
);
add(
  'titration',
  '强酸强碱滴定曲线',
  /滴定曲线|pH曲线/i,
  [
    ['酸浓度 mol/L', 0.01, 1, 0.1, 0.01],
    ['碱浓度 mol/L', 0.01, 1, 0.1, 0.01],
    ['酸体积 mL', 5, 50, 20],
  ],
  ({ graph, dot, t }, [a, b, v]) => {
    const V = (a * v) / b,
      F = (x) => {
        const z = (a * v - b * x) / (v + x);
        return z >= 0
          ? -Math.log10((z + sqrt(z * z + 4e-14)) / 2)
          : 14 + Math.log10((-z + sqrt(z * z + 4e-14)) / 2);
      };
    const g = graph(0, 2 * V, 0, 14, undefined, '碱体积 mL', 'pH');
    g.curve(F);
    dot(g.X(2 * t * V), g.Y(F(2 * t * V)), 6, 1);
    return '25 °C 理想一元强酸强碱 · 等当点 ' + fmt(V) + ' mL · pH ' + fmt(F(2 * t * V));
  },
);

const elements =
  'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(
    ' ',
  );
add('periodic', '元素周期表', /周期表|元素周期/, [['原子序数', 1, 118, 8]], ({ box, text }, [z]) => {
  let n = 0;
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 18; j++) {
      if ((!i && j > 0 && j < 17) || (i > 0 && i < 3 && j >= 2 && j < 12)) continue;
      if (j === 2 && i >= 5) {
        for (let k = 0; k < 14; k++) cell(3 + k, i + 2.5);
      }
      cell(j, i);
    }
  function cell(j, i) {
    const x = 14 + j * 34,
      y = 10 + i * 33;
    n++;
    box(x, y, 32, 31, z === n ? 1 : '#8299aa28');
    text(elements[n - 1], x + 16, y + 21, null, 13);
  }
  return z + ' · ' + elements[z - 1] + ' · 长式表分列 La–Yb、Ac–No';
});
add(
  'atom',
  '原子结构与电子排布',
  /原子结构|电子排布|电子层/,
  [['原子序数', 1, 20, 8]],
  ({ dot, text, t }, [z]) => {
    const shells = [min(2, z), clamp(z - 2, 0, 8), clamp(z - 10, 0, 8), max(z - 18, 0)];
    dot(320, 180, 23, 1);
    text(elements[z - 1], 320, 185);
    shells.forEach((n, i) => {
      if (!n) return;
      const r = 54 + i * 35;
      dot(320, 180, r, 0, true);
      for (let j = 0; j < n; j++)
        dot(320 + r * cos(tau * (j / n + t)), 180 + r * sin(tau * (j / n + t)), 5, 2);
    });
    return (
      '前 20 种中性原子 · 各层电子 ' + shells.filter(Boolean).join(' / ') + ' · 层状示意，不表示电子真实轨道'
    );
  },
);
const molecules = [
  [
    '甲烷 CH₄',
    'C',
    'H',
    [
      [1, 1, 1],
      [1, -1, -1],
      [-1, 1, -1],
      [-1, -1, 1],
    ],
    '正四面体 109.47°',
  ],
  [
    '水 H₂O',
    'O',
    'H',
    [
      [0.79, 0.61, 0],
      [-0.79, 0.61, 0],
    ],
    '折线形 104.5°',
  ],
  [
    '二氧化碳 CO₂',
    'C',
    'O',
    [
      [-1.5, 0, 0],
      [1.5, 0, 0],
    ],
    '直线形 180°',
  ],
  [
    '氨 NH₃',
    'N',
    'H',
    [
      [1, 0, -0.38],
      [-0.5, 0.866, -0.38],
      [-0.5, -0.866, -0.38],
    ],
    '三角锥，约 107°',
  ],
  [
    '四面体手性中心',
    'C',
    'HFClBr',
    [
      [1, 1, 1],
      [1, -1, -1],
      [-1, 1, -1],
      [-1, -1, 1],
    ],
    '切换镜像比较对映体',
  ],
];
add(
  'molecule',
  '三维分子结构',
  /水分子|氨分子|分子结构|分子模型|甲烷|球棍|空间填充|键角|立体异构|手性中心/,
  [
    ['CH₄ / 水 / CO₂ / 氨 / 手性', 1, 5, 1],
    ['球棍 0 / 填充 1', 0, 1, 0],
    ['镜像', 0, 1, 0],
  ],
  ({ rot, t, dot, line, text }, [k, s, m]) => {
    const [name, a, b, points, note] = molecules[k - 1],
      P = project([rot[0] + t * tau, rot[1]], k === 1 || k === 5 ? 70 : 95);
    const pts = points.map(([x, y, z], i) => [
      ...P(m ? -x : x, y, z),
      k === 5 ? ['H', 'F', 'Cl', 'Br'][i] : b,
    ]);
    for (const [x, y] of pts) {
      line(320, 180, x, y, '#92a3ae', 8);
      if (k === 3) line(320, 166, x, y - 14, '#92a3ae', 4);
    }
    for (const [x, y, z, v] of [...pts, [320, 180, 0, a]].sort((a, b) => a[2] - b[2])) {
      dot(
        x,
        y,
        (v === 'H' ? 17 : 28) * (s ? 2.6 : 1),
        { H: '#dde7f0', C: '#495767', O: '#d74f62', N: '#448fec', F: '#60b8a2', Cl: '#70a63c', Br: brown }[v],
      );
      text(v, x, y + 5, v === 'H' ? '#234' : 'white');
    }
    return name + ' · ' + note + ' · 拖动旋转，球半径示意';
  },
);
add(
  'structure',
  '路易斯式与键线式',
  /路易斯|Lewis|键线式|苯环|有机结构/i,
  [['水 / CO₂ / 苯 / 丁烷', 1, 4, 1]],
  ({ text, dot, path, line }, [k]) => {
    if (k < 3) {
      (k === 1 ? ['H', 'O', 'H'] : ['O', 'C', 'O']).forEach((s, i) => text(s, 200 + i * 120, 192, null, 32));
      for (const x of [260, 380])
        for (const y of k === 1 ? [180] : [168, 192]) {
          dot(x - 6, y);
          dot(x + 6, y);
        }
      for (const x of k === 1 ? [320] : [200, 440])
        for (const y of [140, 220]) {
          dot(x - 6, y, 4, 1);
          dot(x + 6, y, 4, 1);
        }
    } else if (k === 3) {
      path(
        Array.from({ length: 7 }, (_, i) => [320 + 110 * cos((i * pi) / 3), 180 + 110 * sin((i * pi) / 3)]),
        0,
        3,
      );
      dot(320, 180, 65, 2, true);
    } else
      path(
        [
          [150, 220],
          [260, 140],
          [370, 220],
          [480, 140],
        ],
        0,
        4,
      );
    return k < 3 ? '青色共用电子对，橙色孤电子对 · 仅示连接关系' : '顶点与端点为碳，省略碳上氢';
  },
);
add(
  'balance',
  '化学方程式配平',
  /配平|质量守恒/,
  [
    ['H₂ 系数', 1, 6, 1],
    ['O₂ 系数', 1, 6, 1],
    ['H₂O 系数', 1, 6, 1],
  ],
  ({ text, box }, [a, b, c]) => {
    text(a + ' H₂ + ' + b + ' O₂ → ' + c + ' H₂O', 320, 58, null, 25);
    [
      [2 * a, 2 * c],
      [2 * b, c],
    ].forEach(([l, r], i) => {
      const y = 140 + i * 95;
      text(i ? 'O' : 'H', 65, y);
      box(110, y - 24, 34 * l, 20, 0);
      box(110, y + 3, 34 * r, 20, 1);
    });
    return a === c && 2 * b === c
      ? b === 1
        ? '最简整数比，已配平'
        : '已守恒，仍可约分'
      : '比较反应前后的氢、氧原子数';
  },
);
add(
  'energy',
  '反应能量与催化剂',
  /活化能|反应能量|催化剂/,
  [
    ['ΔH', -50, 50, -25],
    ['能垒参数', 60, 100, 90],
  ],
  ({ graph, t, dot }, [h, b]) => {
    const g = graph(0, 1, -60, 135, undefined, '反应坐标', '相对能量'),
      F = (x) => h * x + b * sin(pi * x) ** 2;
    g.curve(F);
    g.curve((x) => h * x + 0.6 * b * sin(pi * x) ** 2, 1);
    dot(g.X(t), g.Y(F(t)), 5, 2);
    return '橙色为催化途径 · ΔH = ' + h + ' · 示意势能路径';
  },
);
add(
  'equilibrium',
  '化学平衡移动',
  /化学平衡|平衡移动|勒夏特列|反应动力学/,
  [
    ['正向速率常数', 0.1, 3, 1, 0.1],
    ['逆向速率常数', 0.1, 3, 0.5, 0.1],
    ['补加 A', 0, 3, 1, 0.1],
  ],
  ({ graph, t, dot }, [a, b, c]) => {
    const g = graph(0, 10, 0, 4, undefined, '时间', '浓度'),
      B = (x) => (a / (a + b)) * (1 - exp(-(a + b) * x) + c * (1 - exp(-(a + b) * max(0, x - 4))));
    g.curve(B);
    g.curve((x) => 1 + (x >= 4 ? c : 0) - B(x), 1);
    dot(g.X(10 * t), g.Y(B(10 * t)), 5, 2);
    return '一级可逆 A ⇌ B · t=4 补加 A · 青 B，橙 A · K = ' + fmt(a / b);
  },
);
