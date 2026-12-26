import test from 'node:test';
import assert from 'node:assert/strict';
import { models, match, normalizeStudio } from '../src/studio/index.js';
import { pen } from '../src/studio/core.js';
import { kepler } from '../src/studio/physics.js';
import { fft, stepResponse, convolution } from '../src/studio/signals.js';
import { normal, cdf } from '../src/studio/stats.js';
import { unwrap } from '../src/studio/humanities.js';
import coast from '../src/studio/coast.js';
import { labs } from '../src/studio/chem.js';
import { integrate, solveDC, balance } from '../src/studio/extended.js';
const near = (a, b, tol = 1e-8) => assert.ok(Math.abs(a - b) < tol, a + ' != ' + b);
const ctx = new Proxy(
  {
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
  },
  { get: (o, k) => o[k] ?? (() => {}) },
);
const draw = (m, p, t = 0.5, rows = []) =>
  m.draw({ ...pen(ctx, '#000'), t, rot: [0.3, 0.4], sel: 0, expr: [], rows, f: () => 0 }, p);
for (const m of models.values())
  test('模型边界 ' + m.id, () => {
    assert.equal(match(m.name).id, m.id);
    const v = normalizeStudio({ mode: m.id });
    for (const p of [v.params, m.params.map((q) => q.min), m.params.map((q) => q.max)]) {
      for (const t of [0, 0.4, 1]) assert.doesNotMatch(draw(m, p, t) || '', /NaN|Infinity|undefined/);
    }
  });
test('自动匹配与变体', () => {
  for (const [topic, id, p] of [
    ['信号与系统中的卷积', 'convolution'],
    ['如何画根轨迹', 'control'],
    ['二氧化碳通入澄清石灰水', 'lab3'],
    ['酸碱滴定曲线', 'titration'],
    ['正态分布', 'normal'],
    ['泊松分布', 'distribution', 2],
    ['RLC电路', 'circuit', 3],
    ['氨分子', 'molecule', 4],
    ['太阳系', 'orbit'],
    ['平抛运动', 'projectile'],
    ['中心极限定理', 'sample'],
    ['三维曲面', 'surface'],
    ['人物关系网', 'network'],
    ['英语长难句', 'read'],
    ['透视', 'perspective'],
    ['板块运动', 'plates'],
    ['量子隧穿', 'tunnel'],
    ['量子比特', 'bloch'],
    ['电场', 'field'],
    ['RC 电路', 'circuit', 1],
    ['傅里叶变换', 'fft'],
    ['三角形', 'geometry'],
  ]) {
    const v = normalizeStudio({ topic });
    assert.equal(v.mode, id, topic);
    if (p) assert.equal(v.params[0], p);
  }
});
test('参数限制与不可信输入', () => {
  assert.equal(normalizeStudio({ mode: 'nope' }).type, 'invalid');
  const v = normalizeStudio({
    mode: 'function',
    p: [Infinity, -100, 2.24],
    rows: Array(120).fill(['a'.repeat(900), {}, []]),
    expr: Array(6).fill('x'.repeat(800)),
  });
  assert.deepEqual(v.params.slice(0, 3), [1, -5, 2.2]);
  assert.equal(v.rows.length, 60);
  assert.equal(v.rows[0][0].length, 180);
  assert.equal(v.expr.length, 4);
  assert.equal(v.expr[0].length, 160);
});
test('FFT 复数结果与直接 DFT 一致', () => {
  const x = Array.from({ length: 64 }, (_, i) => Math.sin(i * 0.21) + i * 0.01);
  fft(x).forEach(([a, b], k) => {
    near(
      a,
      x.reduce((s, v, i) => s + v * Math.cos((i * k * Math.PI) / 32), 0),
    );
    near(
      b,
      x.reduce((s, v, i) => s - v * Math.sin((i * k * Math.PI) / 32), 0),
    );
  });
});
test('卷积、临界阻尼、欠阻尼、过阻尼', () => {
  const f = (x) => +(x >= 0 && x <= 1);
  near(convolution(f, f, 0.5, 2, 400), 0.5);
  near(stepResponse(1, 1, 1), 1 - 2 / Math.E);
  near(stepResponse(Math.PI, 1, 0), 2);
  for (const z of [0.3, 1, 2, 10]) {
    near(stepResponse(0, 1, z), 0);
    near(stepResponse(600, 1, z), 1);
  }
});
test('开普勒方程残差', () => {
  for (const e of [0, 0.1, 0.85, 0.95])
    for (let i = 0; i <= 120; i++) {
      const m = (i * Math.PI) / 60,
        E = kepler(m, e);
      near(E - e * Math.sin(E), m);
    }
});
test('概率分布与物理量参考值', () => {
  near(normal(0), 0.3989422804);
  near(cdf(1.96), 0.9750021, 1e-6);
  assert.match(draw(models.get('circuit'), [1, 10, 100, 1, 10], 1 / 6), /6.3212 V/);
  assert.match(draw(models.get('titration'), [0.1, 0.1, 20], 0.5), /pH 7$/);
  assert.match(draw(models.get('tunnel'), [1, 1, 1]), /透射率 0.8 /);
  assert.match(draw(models.get('networkDC'), [12, 10, 20, 20, 0]), /0.3 A/);
});
test('实验每步状态及器具完整', () => {
  labs.forEach(([name, , tools, steps], i) => {
    assert.ok(tools && name);
    assert.equal(new Set(steps).size, 4);
    steps.forEach((s, j) => assert.ok(draw(models.get('lab' + (i + 1)), [], (j + 0.5) / 4).includes(s)));
  });
});

test('平面两体一周期回归与质心', () => {
  const { b } = integrate(
    [
      [1, 0, 0, 0, 0],
      [1e-10, 1, 0, 0, 2 * Math.PI],
    ],
    1,
    2000,
  );
  near(b[1][1], 1, 1e-4);
  near(b[1][2], 0, 1e-4);
  near(b[0][3] + 1e-10 * b[1][3], 0);
});
test('电阻网络基准与浮空节点拒绝', () => {
  const u = solveDC(
    [
      ['+', 'A', 10],
      ['A', '0', 20],
      ['A', '0', 20],
    ],
    12,
  );
  near(u.get('A'), 6);
  assert.equal(
    solveDC(
      [
        ['+', '0', 10],
        ['A', 'B', 10],
      ],
      12,
    ),
    null,
  );
});
test('化学计量系数逐元素复核', () => {
  assert.deepEqual(
    balance([
      ['Fe', 1],
      ['O2', 1],
      ['Fe2O3', -1],
    ]),
    [4, 3, 2],
  );
  assert.deepEqual(
    balance([
      ['C2H6', 1],
      ['O2', 1],
      ['CO2', -1],
      ['H2O', -1],
    ]),
    [2, 7, 4, 6],
  );
  assert.equal(
    balance([
      ['H2', 1],
      ['O2', -1],
    ]),
    null,
  );
  assert.equal(
    balance([
      ['Ca(OH)2', 1],
      ['Ca', -1],
    ]),
    null,
  );
});

test('分段选项与数值协议顺序一致，单位和比值仍为连续参数', () => {
  for (const { params } of models.values())
    for (const { min, max, step, choices } of params) {
      if (choices) assert.equal(choices.length, 1 + (max - min) / step);
      if (step === 1 && min === 0 && max === 1) assert.equal(choices.length, 2);
    }
  assert.deepEqual(models.get('implicit').params[2].choices, ['双曲线', '椭圆']);
  assert.deepEqual(models.get('circuit').params[0].choices, ['RC', 'RL', 'RLC']);
  assert.equal(models.get('escape').params[0].choices, null);
  assert.equal(models.get('titration').params[0].choices, null);
});
test('离线海岸线相邻投影点不跨越日界线', () => {
  for (const ring of coast) {
    const p = unwrap(ring);
    assert.ok(p.every(([x], i) => !i || Math.abs(x - p[i - 1][0]) <= 180));
  }
});

test('4.0.1 根据教学主题检查模型和实际读数', () => {
  for (const [topic,id,expected] of [
    ['或门真值表','logic',/Y = 1/], ['与门','logic',/Y = 0/],
    ['异或门','logic',/Y = 1/], ['与非门','logic',/Y = 1/],
    ['CO₂ 分子结构','molecule',/CO₂.*180°/], ['CO2分子','molecule',/CO₂/],
    ['二氧化碳分子','molecule',/CO₂/], ['H₂O分子结构','molecule',/H₂O/],
    ['凹透镜','lens',/虚像/], ['凸透镜','lens',/实像/],
    ['全反射','optics',/^全反射$/], ['双缝干涉','diffraction',/远场/],
  ]) {
    const v = normalizeStudio({topic});
    assert.equal(v.mode,id,topic);
    assert.match(draw(models.get(id), v.params), expected, topic);
  }
  assert.equal(normalizeStudio({topic:'单缝衍射'}).params[1],0);
  assert.ok(normalizeStudio({topic:'双缝干涉'}).params[1]>0);
  assert.equal(normalizeStudio({topic:'凹透镜',p:[3]}).params[0],3);
});

test('教学主题匹配兼容化学式、轨道、英文门名和波形，未支持的分子不显示甲烷', () => {
  for (const [topic, mode, index, value] of [
    ['水的分子结构', 'molecule', 0, 2], ['NH₃分子结构', 'molecule', 0, 4],
    ['二氧化碳', 'molecule', 0, 3], ['苯分子结构', 'structure', 0, 3],
    ['丁烷键线式', 'structure', 0, 4], ['氢原子1s电子云', 'cloud', 0, 1],
    ['氢原子2p轨道', 'cloud', 0, 2], ['锯齿波傅里叶级数', 'fourier', 1, 2],
    ['XOR真值表', 'logic', 0, 3], ['NAND 门', 'logic', 0, 4],
    ['OR 门', 'logic', 0, 2], ['正弦波', 'signal', 0, 1],
  ]) {
    const v = normalizeStudio({ topic });
    assert.equal(v.mode, mode, topic);
    assert.equal(v.params[index], value, topic);
  }
  for (const topic of ['一氧化碳分子结构', 'HCl分子结构', '氧气分子结构', '同或门真值表', 'NOR真值表'])
    assert.equal(normalizeStudio({ topic }).type, 'invalid', topic);
  assert.equal(normalizeStudio({ mode: 'molecule', topic: '演示分子模型', p: [4] }).params[0], 4);
  assert.equal(normalizeStudio({ topic: '二氧化碳通入石灰水' }).mode, 'lab3');
});

test('回放、拖动和倒退后，静态缓存与独立绘制读数一致，动态表达式每帧更新', () => {
  for (const id of ['convolution', 'fft', 'implicit', 'surface', 'sample']) {
    const model = models.get(id);
    for (const dynamic of [true, false]) {
      const shared = {};
      const expr = [dynamic ? 'x*x+y*y-t' : 'x*x+y*y-1'];
      const { params } = normalizeStudio({ mode: id });
      const frame = (t, cache) => {
        let calls = 0, count = 0;
        const info = model.draw({
          ...pen(ctx, '#000'), rot: [0, 0], t, expr, cache,
          box() { count++; },
          f(i, x, y = 0) { calls++; return x*x + y*y - (dynamic ? t : 1); },
        }, params);
        return { info, count, calls };
      };
      const first = frame(1, shared);
      for (const t of [0.23, 0, 0.57, 0.119, 1]) {
        const reused = frame(t, shared), fresh = frame(t, {});
        assert.equal(reused.info, fresh.info, id);
        assert.equal(reused.count, fresh.count, id);
        if (dynamic) assert.equal(reused.calls, fresh.calls, id);
        else if (t === 1 && first.calls) assert.ok(reused.calls < first.calls, id);
      }
    }
  }
});

test('自定义卷积使用完整精度的当前时刻，固定网格不改变游标读数', () => {
  const cache = {}, model = models.get('convolution');
  for (const t of [0.7139, 1, 0.31, 0.001, 0]) {
    const result = model.draw({
      ...pen(ctx, '#000'), cache, t, expr: ['1', 'x'], f: (i, x) => i ? x : 1,
    }, [2,1]);
    const actual = Number(result.match(/卷积 = (\S+)/)[1]);
    near(actual, 12 * (8*t - 2), 0.001);
  }
});
