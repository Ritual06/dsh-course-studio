/**
 * HOST + CLIENT TESTS — 学习模式
 *
 * 覆盖：
 *  1. 包元数据与工具白名单
 *  2. 内容契约：13 类图解写进 coach / spec / skill / content 规范
 *  3. 客户端 normalizeVisual：13 类图解字段归一化、边界与拒绝
 *  4. 客户端渲染：13 类图解都能产出可识别的 DOM 结构
 *  5. 公式规范化与 KaTeX 渲染
 *  6. PPTX → Markdown 与原始图片解包（含 lesson.images）
 *  7. 资源路由：认证配置、越界、MIME 白名单
 *  8. 资料入库：Markdown / TXT / PNG / PPTX，拒绝未知类型
 *  9. 交卷门禁：少答拒收、错题进错题本、全对才推进
 * 10. 章节维护与笔记：saveChapter 校验、note 写入记忆
 *
 * 运行：node tests/run-tests.mjs
 */
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import katex from 'katex';
import { createExperimentKit, normalizeExperiment, experimentTypes, schedule, pageTrace } from '../src/experiments.js';
import { parseNumericAnswer } from '../lib/numeric-answer.js';
import { TutorService, normalizeAnswer } from '../lib/tutor.js';
import { parsePptx } from '../lib/pptx.js';
import { createSettingsHandler, createSettingsStore } from '../lib/settings.js';
import { discoverSkills, syncLiveSkills } from '../lib/skills-live.js';
import { assembleTutorPrompt, BUILTIN_PERSONAS, STYLE_DIMENSIONS } from '../lib/persona.js';
import { addOrUpdatePreference, removePreferences } from '../lib/preferences.js';
import { inferPreliminaryDiagnosis, ERROR_CAUSES } from '../lib/diagnosis.js';
import { discoverContextProviders, buildContextPreview } from '../lib/context-providers.js';
import { supplementSlides, inspectOcrEnvironment } from '../lib/ocr.js';
import { apply, defaultDataDir, createPresentationAssetHandler, isBlockedThirdPartyMemoryMessage, TUTOR_TOOL_ALLOWLIST } from '../runtime-v32.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tests = [];
const tempRoots = [];
const test = (name, fn) => tests.push({ name, fn });
// 1×1 透明 PNG：路由测例只关心扩展名与字节，不关心画面。
const TINY_PNG = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c6360000002000100ffff03000006000557bfabd40000000049454e44ae426082', 'hex');

async function read(dir, file) {
  return fs.readFile(path.join(dir, file), 'utf8');
}

async function rejectsCode(promise, code) {
  await assert.rejects(promise, (error) => {
    assert.equal(error.code, code);
    return true;
  });
}

async function fresh(seed = true) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-tutor-v3-'));
  tempRoots.push(root);
  const contentDir = path.join(root, 'content');
  const memoryDir = path.join(root, 'memory');
  let tick = Date.parse('2026-12-18T00:00:00.000Z');
  const svc = new TutorService({ contentDir, memoryDir, now: () => new Date((tick += 1000)).toISOString() });
  // 始终使用临时题库，不读取本机课程或学习记录。
  await fs.mkdir(path.join(contentDir, 'figures'), { recursive: true });
  await fs.writeFile(path.join(contentDir, 'figures', 'ch04-ct-window.png'), TINY_PNG);
  if (seed) {
    await svc.saveChapter({
      chapter: { id: 'ch-seed', title: '种子章', number: 1, importance: '核心', minutes: 10, body: '# 种子\n\n正文。\n' },
      questions: [
        { id: 'q1', type: 'single', prompt: '1+1=?', options: ['1', '2', '3'], answer: 'B', explanation: '两个一相加等于二。' },
        { id: 'q2', type: 'single', prompt: '天空通常是？', options: ['蓝', '红'], answer: 'A', explanation: '瑞利散射让天空偏蓝。' },
      ],
    });
  }
  return { root, contentDir, memoryDir, svc };
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** 最小 stored ZIP，用来构造含嵌入媒体的 OOXML 幻灯片。 */
function storedZip(files) {
  const parts = [];
  const central = [];
  let offset = 0;
  for (const [name, value] of Object.entries(files)) {
    const data = Buffer.isBuffer(value) ? value : Buffer.from(value, 'utf8');
    const nameBytes = Buffer.from(name, 'utf8');
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x800, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt32LE(crc32(data), 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(0x800, 8);
    cd.writeUInt16LE(0, 10);
    cd.writeUInt32LE(crc32(data), 16);
    cd.writeUInt32LE(data.length, 20);
    cd.writeUInt32LE(data.length, 24);
    cd.writeUInt16LE(nameBytes.length, 28);
    cd.writeUInt32LE(offset, 42);
    parts.push(local, nameBytes, data);
    central.push(cd, nameBytes);
    offset += local.length + nameBytes.length + data.length;
  }
  const directory = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 8);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, directory, end]);
}

function slideXml(text) {
  return `<p:sld xmlns:p="p" xmlns:a="a"><p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>${text}</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>`;
}

function slideRelsXml(rels) {
  return `<Relationships xmlns="r">${rels.map((rel, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${rel.type}" Target="${rel.target}"${rel.mode ? ` TargetMode="${rel.mode}"` : ''}/>`).join('')}</Relationships>`;
}

// 1×1 透明 PNG，足够验证位图解包与 MIME。
const PNG_1PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

function pptxBuffer() {
  return storedZip({
    '[Content_Types].xml': '<Types xmlns="t"/>',
    'ppt/presentation.xml': '<p:presentation xmlns:p="p"/>',
    'ppt/slides/slide1.xml': slideXml('第一页：图解演示'),
    'ppt/slides/slide2.xml': slideXml('第二页：带一张原始图'),
    'ppt/slides/_rels/slide2.xml.rels': slideRelsXml([{ type: 'image', target: '../media/image1.png' }]),
    'ppt/media/image1.png': PNG_1PX,
  });
}

// ---------------- 客户端加载：把 src/client-body.js 放进 vm ----------------
async function loadClient() {
  const body = await read(ROOT, 'src/client-body.js');
  const factory = vm.runInNewContext(`${body}\n;createPlugin`, { console, KATEX: katex, parseNumericAnswer, createExperimentKit, normalizeExperiment, experimentTypes });
  const react = {
    createElement: (type, props, ...children) => (
      typeof type === 'function'
        ? type({ ...(props || {}), children })
        : { type, props: props || {}, children }
    ),
    useState: (initial) => [typeof initial === 'function' ? initial() : initial, () => {}],
    useRef: (initial) => ({ current: initial }),
    useEffect: () => {},
    useMemo: (factory) => factory(),
    useCallback: (factory) => factory,
    Fragment: 'fragment',
  };
  const plugin = factory((name) => {
    assert.equal(name, 'react');
    return react;
  });
  return plugin.testApi;
}

// ---------------- 1. 包与工具白名单 ----------------
test('包元数据、客户端入口与工具白名单', async () => {
  const pkg = JSON.parse(await read(ROOT, 'package.json'));
  assert.equal(await read(ROOT, 'runtime.js'), await read(ROOT, 'runtime-v32.js'));
  assert.ok((await read(ROOT, 'client.js')).startsWith('/* DSH Course Studio v' + pkg.version + ' '));
  assert.match(pkg.version, /^3\.\d+\.\d+$/);
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml');
  assert.deepEqual(pkg.dsh.client, { platform: 'web', immediately: true, inject: ['@deepseek-ai/dsh-client-ui-conversation'] });
  assert.equal(pkg.exports['./client'], './client.js');
  assert.equal(pkg.exports['./runtime-v32'], './runtime-v32.js');
  assert.ok(pkg.files.includes('src/client-body.js'), '源码必须随包发布，便于恢复');
  assert.deepEqual([...TUTOR_TOOL_ALLOWLIST].sort(), ['compress', 'course_tutor', 'decompress', 'read', 'read_image', 'search_context', 'skill'].sort());
  const patch = await read(ROOT, 'cordis.patch.yml');
  assert.match(patch, /course-studio/);
  assert.match(await read(ROOT, 'client.js'), /\/course-studio\/api\//, 'bundle 必须构建自最新源码');
});

// ---------------- 2. 内容契约 ----------------
test('内容契约：13 类图解写进 coach、spec 与 skill', async () => {
  const types = ['flow', 'compare', 'timeline', 'lanes', 'lab', 'matrix', 'plot', 'memory', 'tree', 'sequence', 'code', 'image', 'custom', 'html'];
  const spec = await read(ROOT, 'docs/presentation-spec.md');
  let contentSpec = null;
  try { contentSpec = await read(ROOT, 'content/presentation-spec.md'); } catch { /* 公开仓库不带课程内容，跳过副本校验 */ }
  const coach = await read(ROOT, 'prompts/coach.md');
  const skill = await read(ROOT, 'skills/image-enhancement-tutor/SKILL.md');
  for (const doc of contentSpec ? [spec, contentSpec] : [spec]) {
    for (const type of types.slice(1)) {
      assert.match(doc, new RegExp(`"type":\\s*"${type}"`), `spec 缺少 ${type} 示例`);
    }
    assert.match(doc, /figure/);
    assert.match(doc, /images/);
    assert.match(doc, /https/);
  }
  for (const type of ['矩阵', '曲线', '内存', '树', '时序', '代码', '图片', '自定义', 'HTML', '分层']) {
    assert.match(coach, new RegExp(type), `coach 未提到 ${type} 图解`);
  }
  assert.match(coach, /PPT/);
  assert.match(coach, /PPTX/);
  assert.match(coach, /https/);
  assert.match(coach, /自主创作|自创|新画/);
  assert.ok(skill.length > 500, 'skill 应保留可读正文');
  assert.match(skill, /presentation|图解|figure/i);
});

// ---------------- 3. 图解归一化 ----------------
test('normalizeVisual：13 类归一化、边界裁剪与非法输入拒绝', async () => {
  const api = await loadClient();
  const base = { title: '测试图解' };
  const samples = {
    flow: { nodes: [{ label: '采集', detail: '读取原图' }, { label: '处理' }, { label: '输出' }] },
    compare: { columns: ['维度', '旧', '新'], rows: [['速度', '慢', '快']] },
    lanes: { shared: { label: '所有线程共享', items: ['PCB', '代码段', '堆'] }, lanes: [{ label: '线程 A', cells: [{ label: 'TCB', sub: 'PC=100' }, { label: '用户栈' }] }, { label: '线程 B', cells: [{ label: 'TCB', sub: 'PC=200' }] }] },
    timeline: { max: 20, tracks: [{ name: 'CPU', total: 20, rows: [{ label: '进程 A', segments: [{ from: 0, to: 12, label: '运行' }] }], markers: [{ at: 12, label: '截止' }] }] },
    lab: { controls: [{ id: 'sd', label: '空间标准差', min: 1, max: 6, step: 0.5, value: 3 }], panels: [{ kind: 'source', label: '带噪' }, { kind: 'gaussian', sigma: 'sd', label: '高斯' }] },
    matrix: { panels: [{ label: '输入', rows: [[1, 2], [3, 4]] }], highlight: [0, 0] },
    plot: { x: { label: '输入', min: 0, max: 10 }, y: { label: '输出', min: 0, max: 1 }, curves: [{ label: '线性', expr: '0.1*x' }] },
    memory: { blocks: [{ label: '代码段', from: '0x400000', to: '0x401000', size: 1 }, { label: '堆', from: '0x500000', to: '0x600000', size: 3 }] },
    tree: { nodes: [{ id: 'a', label: '根' }, { id: 'b', label: '叶', parent: 'a' }], path: ['a', 'b'] },
    sequence: { actors: ['客户端', '服务器', '数据库'], messages: [{ from: 0, to: 1, label: '请求' }, { from: 1, to: 2, label: '查询' }] },
    code: { language: 'c', code: 'x = y + 1;\nreturn x;', lines: [{ n: 1, note: '读入' }] },
    image: { ref: 'figures/ch04-ct-window.png', caption: '窗口' },
    custom: { width: 300, height: 200, shapes: [{ kind: 'box', label: '输入', x: 10, y: 10, w: 100, h: 40 }, { kind: 'arrow', x1: 110, y1: 30, x2: 200, y2: 30 }] },
    html: { html: '<div style="padding:12px;border:1px solid #345;border-radius:12px">自定义排版</div>', height: 220 },
  };
  for (const [type, payload] of Object.entries(samples)) {
    const visual = api.normalizeVisual({ ...base, type, ...payload });
    assert.ok(visual, `${type} 应被接受`);
    assert.equal(visual.type, type);
    assert.equal(visual.title, '测试图解');
  }
  assert.equal(api.normalizeVisual({ type: 'nope', title: 'x' }), null, '未知类型必须拒绝');
  assert.equal(api.normalizeVisual({ type: 'html', html: 'short' }), null, '过短 HTML 必须拒绝');
  assert.equal(api.normalizeVisual({ type: 'image', ref: '../etc/passwd' }), null, '越界图片 ref 必须拒绝');
  assert.equal(api.normalizeVisual({ type: 'custom', shapes: [] }), null, '没有形状的自定义图解必须拒绝');

  const many = api.normalizeVisual({ type: 'custom', width: 9999, height: 9999, shapes: Array.from({ length: 80 }, (_, i) => ({ kind: 'box', label: 'n' + i, x: i * 9, y: 5, w: 40, h: 20 })) });
  assert.ok(many.shapes.length <= 60, '自定义形状要限流');
  assert.ok(many.width <= 720 && many.height <= 720, '画布尺寸要限幅');
  const longHtml = api.normalizeVisual({ type: 'html', html: '<div>' + 'x'.repeat(50000) + '</div>' });
  assert.ok(longHtml.html.length <= 40000, 'HTML 体积要限幅');
});

// ---------------- 4. 渲染 ----------------
test('VisualBlock：13 类图解都渲染出可识别结构', async () => {
  const api = await loadClient();
  const samples = {
    flow: { nodes: [{ label: '采集' }, { label: '处理' }] },
    compare: { columns: ['维度', '旧', '新'], rows: [['速度', '慢', '快']] },
    lanes: { shared: { label: '所有线程共享', items: ['PCB', '代码段'] }, lanes: [{ label: '线程 A', cells: [{ label: 'TCB', sub: 'PC=100' }, { label: '用户栈' }] }] },
    timeline: { max: 20, tracks: [{ name: 'CPU', total: 20, rows: [{ label: '进程 A', segments: [{ from: 0, to: 12, label: '运行' }] }], markers: [{ at: 12, label: '截止' }] }] },
    lab: { controls: [{ id: 'sd', label: '空间标准差', min: 1, max: 6, step: 0.5, value: 3 }], panels: [{ kind: 'source', label: '带噪' }, { kind: 'gaussian', sigma: 'sd', label: '高斯' }] },
    matrix: { panels: [{ label: '输入', rows: [[1, 2], [3, 4]] }] },
    plot: { x: { label: '输入', min: 0, max: 10 }, y: { label: '输出', min: 0, max: 1 }, curves: [{ label: '线性', expr: '0.1*x' }] },
    memory: { blocks: [{ label: '代码段', from: '0x400000', to: '0x401000', size: 1 }, { label: '栈', from: '0x7fff', to: '0x7000', size: 2 }] },
    tree: { nodes: [{ id: 'a', label: '根' }, { id: 'b', label: '叶', parent: 'a' }], path: ['a', 'b'] },
    sequence: { actors: ['A', 'B'], messages: [{ from: 0, to: 1, label: 'hi' }] },
    code: { code: 'int x = 1;', lines: [{ n: 1, note: '声明' }] },
    image: { ref: 'figures/ch04-ct-window.png' },
    custom: { width: 200, height: 120, shapes: [{ kind: 'box', label: 'A', x: 10, y: 10, w: 80, h: 40 }] },
    html: { html: '<p style="padding:8px">hello world</p>' },
  };
  for (const [type, payload] of Object.entries(samples)) {
    const visual = api.normalizeVisual({ type, title: type + ' 图解', ...payload });
    assert.ok(visual, `${type} 归一化失败`);
    const tree = JSON.stringify(api.VisualBlock({ visual }));
    assert.match(tree, new RegExp(`"data-visual":"${type}"`), `${type} 未渲染`);
    if (type === 'html') assert.match(tree, /sandbox":"allow-scripts"/, 'HTML 必须沙箱隔离脚本');
    assert.doesNotMatch(tree, /allow-same-origin/, 'HTML 不得放开同源');
  }
});

// ---------------- 5. 公式 ----------------
test('公式：清理、审计与 KaTeX 渲染', async () => {
  const api = await loadClient();
  assert.equal(api.cleanMathSource('  s=255-r  '), 's=255-r');
  assert.ok(api.cleanMathSource('$$\\frac{a}{b}$$').includes('\\frac{a}{b}'));
  assert.ok(api.normalizeMathSource('s = 255 - r').length > 0);
  const audit = api.auditMathStyle('s = 255-r', 'display');
  assert.ok(audit === null || Array.isArray(audit), '审计结果应为 null 或问题数组');
  const html = api.renderKatexHtml('s=255-r', 'display');
  assert.ok(html.includes('katex'), '应渲染成 KaTeX 结构');
  assert.ok(katex.renderToString('s=255-r').length > 0);
});

// ---------------- 6. PPTX ----------------
test('PPTX：文字稿、嵌入图片解包与出界拒绝', async () => {
  const buffer = pptxBuffer();
  const { slides } = parsePptx(buffer);
  assert.ok(slides.length >= 2);
  assert.match(JSON.stringify(slides), /第一页|第二页/);
  const { contentDir, svc } = await fresh();
  const pptxPath = path.join(os.tmpdir(), `dsh-slides-${Date.now()}.pptx`);
  await fs.writeFile(pptxPath, buffer);
  try {
    const result = await svc.ingestMaterials({ paths: [pptxPath] });
    assert.equal(result.added.length, 1);
    const material = result.added[0];
    assert.equal(material.kind, 'pptx');
    assert.ok(material.images.length >= 1, '应解包出原始位图');
    assert.ok(await fs.stat(material.file), 'Markdown 转换稿必须落盘');
    const md = await fs.readFile(material.file, 'utf8');
    assert.match(md, /第一页：图解演示/);
    assert.match(md, /原始嵌入图像索引/);
    assert.ok(await fs.stat(material.images[0].file), '原始位图必须落盘');
    const manifest = JSON.parse(await fs.readFile(path.join(contentDir, 'course.json'), 'utf8'));
    assert.ok(manifest.materials.some((m) => m.kind === 'pptx' && m.images.length >= 1));
    const storedImages = manifest.materials.flatMap((m) => m.images ?? []);
    assert.ok(storedImages.length >= 1, 'PPTX 原图必须记进课程清单');
    assert.ok(storedImages.every((img) => !String(img.file).includes('..')), '图片路径不得越界');
  } finally {
    await fs.rm(pptxPath, { force: true });
  }
});

// ---------------- 7. 资源路由 ----------------
test('资源路由：HEAD、缓存再验证、越界 404、扩展名白名单', async () => {
  const { contentDir } = await fresh();
  const handler = createPresentationAssetHandler(contentDir, 'images');
  const call = (url, method = 'GET', headers = {}) => new Promise((resolve) => {
    const req = { url, method, headers };
    const res = {
      statusCode: 200,
      headers: {},
      setHeader(key, value) { this.headers[key.toLowerCase()] = value; },
      end(body) { resolve({ status: this.statusCode, headers: this.headers, body }); },
    };
    handler(req, res);
  });
  const ok = await call('/course-studio/api/content/figures/ch04-ct-window.png');
  assert.equal(ok.status, 200);
  assert.match(ok.headers['content-type'], /image\/png/);
  const url = '/course-studio/api/content/figures/ch04-ct-window.png';
  const head = await call(url, 'HEAD');
  assert.equal(head.body, undefined);
  assert.equal(head.headers['content-length'], String(TINY_PNG.length));
  const conditional = { 'if-none-match': ok.headers.etag };
  assert.equal((await call(url, 'GET', conditional)).status, 304);
  await fs.writeFile(path.join(contentDir, 'figures/ch04-ct-window.png'), PNG_1PX);
  assert.equal((await call(url, 'GET', conditional)).status, 200);
  const method = await new Promise((resolve) => {
    const res = { statusCode: 200, setHeader() {}, end() { resolve(this.statusCode); } };
    handler({ url: '/course-studio/api/content/figures/ch04-ct-window.png', method: 'POST' }, res);
  });
  assert.equal(method, 405, '非 GET/HEAD 必须拒绝');
  for (const bad of ['/course-studio/api/content/../../secret.txt', '/course-studio/api/content/chapters/../course.json/../../x', '/course-studio/api/content/x.exe']) {
    const response = await call(bad);
    assert.equal(response.status, 404, bad + ' 应被拒绝');
  }
});

// ---------------- 8. 资料入库 ----------------
test('资料入库：MD/TXT/PNG 落盘、索引与拒绝未知类型', async () => {
  const { svc, memoryDir } = await fresh();
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-materials-'));
  tempRoots.push(dir);
  const md = path.join(dir, 'note.md');
  const txt = path.join(dir, 'list.txt');
  const png = path.join(dir, 'shot.png');
  const bad = path.join(dir, 'evil.exe');
  await fs.writeFile(md, '# 笔记\n\n关键结论。\n');
  await fs.writeFile(txt, '纯文本要点\n');
  await fs.writeFile(png, PNG_1PX);
  await fs.writeFile(bad, 'MZ');
  const result = await svc.ingestMaterials({ paths: [md, txt, png, bad] });
  assert.equal(result.added.length, 3);
  assert.equal(result.rejected.length, 1);
  assert.match(result.rejected[0].reason, /不支持/);
  const kinds = result.added.map((item) => item.kind).sort();
  assert.deepEqual(kinds, ['image', 'markdown', 'text']);
  const index = await fs.readFile(result.index, 'utf8');
  assert.match(index, /note/);
  assert.match(index, /shot/);
  const manifest = JSON.parse(await fs.readFile(path.join(result.added[0].file, '..', '..', 'course.json'), 'utf8'));
  assert.equal(manifest.materials.length, 3);
  assert.match(await read(memoryDir, 'materials.md'), /已吸收资料/);
});

// ---------------- 9. 交卷门禁 ----------------
test('交卷：少答拒收、错题进错题本、全对才推进', async () => {
  const { svc, memoryDir } = await fresh();
  const manifest = await svc.manifest();
  const chapter = manifest.chapters[0];
  const bank = await svc.loadQuestions(chapter);
  const all = Object.fromEntries(bank.questions.map((q) => [q.id, Array.isArray(q.answer) ? [...q.answer] : q.answer]));
  const partial = { ...all };
  delete partial[bank.questions[0].id];
  await rejectsCode(svc.submit({ chapterId: chapter.id, answers: partial }), 'INCOMPLETE_ANSWERS');

  const wrong = { ...all };
  const first = bank.questions[0];
  if (first.type === 'multiple') {
    const letter = first.options.map((_, i) => String.fromCharCode(65 + i)).find((item) => !first.answer.includes(item));
    wrong[first.id] = [letter || 'A'];
  } else if (first.type === 'number') {
    wrong[first.id] = (first.answer ?? 0) + 100;
  } else {
    wrong[first.id] = first.options.map((_, i) => String.fromCharCode(65 + i)).find((item) => item !== first.answer);
  }
  const failed = await svc.submit({ chapterId: chapter.id, answers: wrong });
  assert.equal(failed.passed, false);
  assert.equal(failed.next.chapter, null, '没有全对不得推进');
  const mistakes = await fs.readFile(path.join(memoryDir, 'mistakes.md'), 'utf8');
  assert.match(mistakes, new RegExp(first.id));
  assert.ok(mistakes.includes('**你上次的错误答案**：A. 1'));
  assert.ok(mistakes.includes('**正确答案**：B. 2') && mistakes.includes(first.explanation));
  assert.doesNotMatch(mistakes, /null|undefined/);
  assert.doesNotMatch(JSON.stringify([await svc.lesson(), await svc.status()]), /"answer":|"explanation":|两个一相加/);

  const passed = await svc.submit({ chapterId: chapter.id, answers: all });
  assert.equal(passed.passed, true);
  assert.equal(passed.score.correct, passed.score.total);
  const status = await svc.status();
  assert.equal(status.progress.passedChapters, 1);
  assert.equal(status.hasRecordedProgress, true);
  assert.doesNotMatch(status.nextStep, /尚无作答/);
  assert.equal((await svc.lesson()).chapter.status, 'passed');
  assert.equal((await svc.next()).done, true);
  await svc.submit({ answers: wrong });
  await rejectsCode(svc.next(), 'CHAPTER_NOT_PASSED');
});

// ---------------- 10. 章节维护与笔记 ----------------
test('章节维护：saveChapter 校验与保留旧题库；note 写入记忆', async () => {
  const { svc, memoryDir } = await fresh();
  await rejectsCode(svc.saveChapter({ chapter: { id: 'BAD ID', title: 'x', body: 'y' } }), 'INVALID_CHAPTER');
  const chapter = {
    id: 'ch-demo', title: '演示章', number: 99, importance: '补充', minutes: 5,
    examFocus: ['演示'], objectives: ['演示'], body: '# 演示\n\n正文。\n',
    figures: [],
  };
  const questions = [{
    id: 'ch-demo-q1', type: 'single', prompt: '选一个？', options: ['A', 'B'], answer: 'A', explanation: '演示题。',
  }];
  const created = await svc.saveChapter({ chapter, questions });
  assert.equal(created.saved, true);
  const updated = await svc.saveChapter({ chapter: { ...chapter, body: '# 演示\n\n更新正文。\n' } });
  assert.ok(updated.chapter);
  const bank = await svc.loadQuestions((await svc.manifest()).chapters.find((c) => c.id === 'ch-demo'));
  assert.equal(bank.questions.length, 1, '省略 questions 时应保留原题库');
  await svc.note({ kind: 'question', content: '为什么先算边界？', chapterId: 'ch-demo', status: 'open' });
  await svc.note({ kind: 'teaching', content: '用窗口中心对齐讲边界外扩。', chapterId: 'ch-demo' });
  const questionsDoc = await fs.readFile(path.join(memoryDir, 'questions.md'), 'utf8');
  const teachingDoc = await fs.readFile(path.join(memoryDir, 'teaching.md'), 'utf8');
  assert.match(questionsDoc, /为什么先算边界/);
  assert.match(teachingDoc, /窗口中心对齐/);
});

test('真实工具入口：空课、先入库后建章、独立目录和路由认证配置', async () => {
  const { root, contentDir } = await fresh(false);
  const routes = [];
  let tool;
  apply({
    effect: fn => fn(), on: () => () => {},
    webServer: { register: route => { routes.push(route); } },
    inject: (_, register) => register({ tools: { register: spec => { tool = spec; } } }),
  }, { rootDir: root });
  assert.equal(routes.length, 2);
  assert.ok(routes.every(route => route.auth === 'required'));
  const run = (action, params) => tool.execute({ action, ...params });
  assert.equal((await run('status')).empty, true);
  await rejectsCode(run('lesson'), 'COURSE_EMPTY');
  const file = path.join(root, '课件.txt');
  await fs.writeFile(file, '十进制');
  assert.equal((await run('ingest', { paths: [file] })).count, 1);
  assert.equal((await run('status')).materials.length, 1);
  await run('save_chapter', { chapter: { id: 'ch01', title: '第一章', body: '正文' },
    questions: [{ type: 'number', prompt: '一千二百', answer: 1200, explanation: '十进制' }] });
  const status = await run('status');
  const light = await run('status', { brief: true });
  assert.deepEqual(light.progress, status.progress);
  assert.ok(JSON.stringify(light).length < JSON.stringify(status).length);
  const lesson = await run('lesson');
  const brief = await run('lesson', { brief: true });
  assert.equal(lesson.body, brief.body);
  assert.deepEqual(lesson.questions, brief.questions);
  assert.equal(brief.images, undefined);
  assert.equal(lesson.questions[0].id, 'ch01-q1');
  assert.equal((await run('submit', { answers: { 'ch01-q1': '１，２００' } })).passed, true);
  assert.equal((await run('next')).done, true);
  await fs.unlink(path.join(contentDir, 'course.json'));
  await rejectsCode(run('status'), 'COURSE_UNAVAILABLE');
  await fs.writeFile(path.join(contentDir, 'course.json'), '{');
  await rejectsCode(run('status'), 'COURSE_UNAVAILABLE');
});

test('末章先通过时回补前章，每次交卷每章题库只读一次', async () => {
  const { svc } = await fresh();
  await svc.saveChapter({ chapter: { id: 'last', title: '最后一章', body: '新章' },
    questions: [{ type: 'number', prompt: '一', answer: 1, explanation: '数一数' }] });
  const load = svc.loadQuestions.bind(svc);
  let reads = 0;
  svc.loadQuestions = ch => { reads++; return load(ch); };
  const result = await svc.submit({ chapterId: 'last', answers: { 'last-q1': 1 } });
  assert.equal(reads, 2);
  assert.equal(result.next.chapter.id, 'ch-seed');
  assert.equal((await svc.next()).currentId, 'ch-seed');
  await svc.submit({ answers: { q1: 'B', q2: 'A' } });
  assert.equal((await svc.next()).done, true);
});

test('跨章重号、未知题号、损坏档案在写入前拒绝', async () => {
  const { svc, contentDir, memoryDir } = await fresh();
  const before = await read(contentDir, 'course.json');
  const chapter = { id: 'ch02', title: '副本', body: '正文' };
  const questions = [{ id: 'q1', type: 'number', prompt: '一', answer: 1, explanation: '数一数' }];
  await rejectsCode(svc.saveChapter({ chapter, questions }), 'INVALID_QUESTION');
  await rejectsCode(svc.submit({ answers: { q1: 'B', q2: 'A', other: 1 } }), 'INVALID_ANSWERS');
  assert.equal((await svc.status()).progress.totalAttempts, 0);
  await fs.writeFile(path.join(memoryDir, 'state.json'), JSON.stringify({ courseId: 'other' }));
  await rejectsCode(svc.status(), 'MEMORY_UNREADABLE');
  await fs.writeFile(path.join(memoryDir, 'state.json'), '{');
  await rejectsCode(svc.saveChapter({ chapter, questions: [{ ...questions[0], id: 'unique' }] }), 'MEMORY_UNREADABLE');
  assert.equal(await read(contentDir, 'course.json'), before);
  await assert.rejects(fs.stat(path.join(contentDir, 'chapters/ch02.md')), { code: 'ENOENT' });
});

test('同进程两实例并发笔记不丢失，重复提问与解决沿用原编号', async () => {
  const { svc, contentDir, memoryDir } = await fresh();
  const second = new TutorService({ contentDir, memoryDir });
  const question = { kind: 'question', content: '为什么？', status: 'open' };
  const [a, b] = await Promise.all([svc.note(question), second.note(question),
    ...Array.from({ length: 6 }, (_, i) => (i % 2 ? second : svc).note({ kind: 'teaching', content: '方法' + i }))]);
  assert.equal(a.entry.id, b.entry.id);
  const resolved = await svc.note({ ...question, status: 'resolved' });
  assert.equal(resolved.entry.id, a.entry.id);
  assert.deepEqual((await second.status()).learnerRecords, { questions: 1, openQuestions: 0, teachingNotes: 6 });
  assert.match(await read(memoryDir, 'questions.md'), /待回看的问题（0）/);
});

test('测验卡和判分端共享数值规则，漏答与错误格式分开提示', async () => {
  const { quizDraft } = await loadClient();
  const questions = [{ key: 'a', type: 'single' }, { key: 'n', type: 'number' }];
  const draft = n => quizDraft(questions, { a: 'B', n });
  assert.equal(draft('').answerText, '第1题：B');
  assert.equal(draft('').canCopy, true);
  for (const text of ['1,2', '1..2', 'NaN', '1e999']) {
    assert.equal(draft(text).canCopy, false);
    assert.throws(() => normalizeAnswer(questions[1], text), { code: 'INVALID_ANSWER' });
  }
  for (const [text, value] of [['０', 0], ['−０．５', -0.5], ['1,200', 1200], ['2e-5', 0.00002]]) {
    assert.equal(draft(text).pending.length, 0);
    assert.equal(normalizeAnswer(questions[1], text), value);
  }
  assert.deepEqual(normalizeAnswer({ type: 'multiple', options: ['甲', '乙'] }, 'Ｂ、Ａ'), ['A', 'B']);
});

test('曲线：常数、幂优先级、域外与折线插值', async () => {
  const { compilePlotExpr: fn, samplePolyline: sample, normalizeVisual } = await loadClient();
  for (const [expr, result] of [['x', 2], ['3', 3], ['-x^2', -4], ['(-x)^2', 4], ['x^-2', 0.25], ['2^3^2', 512], ['-2^-2', -0.25]]) {
    assert.equal(fn(expr)(2), result, expr);
  }
  for (const expr of ['sin', '1 2', '2(x)', 'x*', 'x()', 'sin()', 'x..0']) assert.equal(fn(expr), null, expr);
  assert.equal(normalizeVisual({ type: 'plot', curves: [{expr:'oops'}] }).type, 'invalid');
  assert.equal(sample([[0, 4], [10, 24]], 2), 8);
  assert.ok(Number.isNaN(sample([[0, 4], [10, 24]], -1)));
  assert.ok(Number.isNaN(sample([[1, 1], [1, 2]], 1)));
});

test('时间轴：切换点、终点、未标注间隙、重叠与标注分层', async () => {
  const { normalizeVisual, timelineActiveRows, layoutTimelineMarkers } = await loadClient();
  const segments = [{ from: 0, to: 2, label: 'A' }, { from: 2, to: 3, label: 'B' }, { from: 4, to: 5, label: 'C' }];
  const raw = { type: 'timeline', max: 5, tracks: [{ rows: [{ label: 'CPU', segments }] }] };
  const track = normalizeVisual(raw).tracks[0];
  for (const [at, expected] of [[0,'A'],[2,'B'],[3,'未标注'],[4,'C'],[5,'时间轴结束']]) {
    assert.equal(timelineActiveRows(track, at, 5)[0].text, expected);
  }
  segments[1].from = 1;
  assert.equal(normalizeVisual(raw).type, 'invalid');
  const positions = layoutTimelineMarkers([{ at: 0, label: '任务到达' }, { at: 2, label: '下一任务到达' }, { at: 5, label: '截止' }], 5, 150);
  assert.ok(positions.every(p => p.left >= 0 && p.left + p.size <= 150));
  assert.notEqual(positions[0].level, positions[1].level);
});

test('教学示例：标题、图解、展开推导与结论可渲染', async () => {
  const { LessonCard, normalizeLesson } = await loadClient();
  const example = JSON.parse((await read(ROOT, 'prompts/coach.md')).match(/enhance-lesson\s*(\{[\s\S]*?\})\s*`{3}/)[1]);
  const point = normalizeLesson(example).points[0];
  assert.equal(point.visual.type, 'compare');
  assert.ok((point.steps.length || point.challenge?.steps?.length) && point.conclusion);
  const tree = JSON.stringify(LessonCard({ data: example }));
  assert.ok(tree.includes('details') && (point.expand ? tree.includes(point.expand) : tree.includes('查看详细解题过程')));
});

test('数据目录：空安装、旧本地课程与用户目录优先级', async () => {
  const {root} = await fresh(false);
  const home = path.join(root, 'home');
  const user = path.join(home, '.dsh-course-studio');
  assert.equal(defaultDataDir(root, home), user);
  await fs.writeFile(path.join(root, 'content/course.json'), '{}');
  assert.equal(defaultDataDir(root, home), root);
  await fs.mkdir(path.join(user, 'content'), {recursive: true});
  await fs.writeFile(path.join(user, 'content/course.json'), '{}');
  assert.equal(defaultDataDir(root, home), user);
});

test('PPTX 知识库：入库即索引，定位页码和原图，不计入学习进度', async () => {
  const {svc,root,memoryDir}=await fresh(false);
  const slides=path.join(root,'example.pptx');
  await fs.writeFile(slides,pptxBuffer());
  const added=await svc.ingestMaterials({paths:[slides]});
  assert.equal(added.knowledge.sources,1);
  const id=added.added[0].id;
  const state=await read(memoryDir,'state.json');
  const r=await svc.lookup({action:'search',sourceId:id,query:'带一张原始图'});
  assert.equal(r.hits[0].page,2);
  assert.equal(r.hits[0].deck,'example.pptx');
  assert.ok(r.hits[0].images[0].endsWith('.png'));
  assert.equal((await svc.lookup({action:'catalog',sourceId:id})).topics.length,2);
  assert.equal(await read(memoryDir,'state.json'),state);
});

test('知识库：同页码不同来源、非计算机学科、无关词、缓存更新和损坏恢复', async () => {
  const {svc,root,memoryDir,contentDir}=await fresh();
  const file=path.join(root,'物理.md');
  await fs.writeFile(file,'source: "力学.pptx"\n## 第 1 页 · 物理实验\n弹簧振子\n振动周期\nsource: "电学.pptx"\n## 第 1 页 · 物理实验\n欧姆定律\n电压与电流成正比');
  const item=(await svc.ingestMaterials({paths:[file]})).added[0];
  const ask=query=>svc.lookup({action:'search',query});
  const guide=await svc.lookup({action:'catalog',sourceId:item.id});
  assert.equal(guide.topics[1].deck,'电学.pptx');
  assert.equal(guide.topics[1].page,1);
  assert.ok(guide.topics[1].keywords.includes('欧姆定律'));
  assert.equal((await ask('欧姆定律')).hits[0].deck,'电学.pptx');
  assert.equal((await ask('振动周期')).hits[0].deck,'力学.pptx');
  assert.equal((await ask('量子算法')).hits.length,0);
  assert.equal((await ask('瑞利散射')).hits.length,0,'不能索引服务端题库解释');
  await fs.writeFile(item.file,'# 文学\n意象与叙述视角');
  assert.equal((await ask('振动周期')).hits.length,0);
  assert.equal((await ask('叙述视角')).hits.length,1);
  await fs.writeFile(path.join(memoryDir,'knowledge-index.json'),'{');
  const restarted=new TutorService({contentDir,memoryDir});
  assert.equal((await restarted.lookup({action:'search',query:'叙述视角'})).hits.length,1);
  await fs.unlink(item.file);
  assert.equal((await ask('叙述视角')).hits.length,0);
});

test('同名 PPT 页面分页、查询上限、跨页分段及章节更新',async()=>{
  const {svc}=await fresh();
  const body=Array.from({length:10},(_,i)=>'## 第 '+(i+1)+' 页 · 语言现象\n语法结构 '+i).join('\n');
  await svc.saveChapter({chapter:{id:'ch-seed',title:'语言学',body}});
  const a=await svc.lookup({action:'search',query:'语法结构',limit:50});
  assert.equal(a.hits.length,6);
  assert.equal(a.more,true);
  const b=await svc.lookup({action:'search',query:'语法结构',offset:6,limit:6});
  assert.equal(b.hits.length,4);
  assert.equal(b.more,false);
  await svc.saveChapter({chapter:{id:'ch-seed',title:'语言学',body:'语义分析。'.repeat(400)}});
  const updated=await svc.lookup({action:'search',query:'语义分析'});
  assert.ok(updated.hits.length && updated.hits.every(h=>h.text.length<=720));
  const section=await svc.lookup({action:'search',sourceId:'ch-seed',offset:1,limit:1});
  assert.equal(section.hits[0].part,2);
  assert.equal((await svc.lookup({action:'search',query:'语法结构'})).hits.length,0);
});

test('跨学科实验：同一表达式引擎、安全边界、原生交互类型与输入校验',async()=>{
  const api=await loadClient();
  const f=api.compilePlotExpr('d/v',['d','v']);
  assert.equal(f(null,{d:120,v:60}),2);
  assert.ok(Number.isNaN(f(null,{d:120,v:0})));
  assert.equal(api.compilePlotExpr('f(y)',['x']),null);
  for(const sample of [
    {type:'experiment',controls:[{id:'x',min:0,max:10,value:3}],outputs:[{label:'面积',expr:'x^2'}]},
    {type:'simulation',steps:[{label:'合并同类项'},{label:'验证',math:'x=3'}]},
    {type:'state',nodes:['液态','气态'],transitions:[{from:0,to:1,event:'汽化'}]},
    {type:'paging',algorithm:'LRU',frames:2,refs:[1,2,1,3]},
    {type:'scheduler',algorithm:'RR',processes:[{id:'A',arrival:0,burst:4}]},
  ]) {
    const visual=api.normalizeVisual(sample);
    assert.equal(visual.type,sample.type);
    assert.ok(JSON.stringify(api.VisualBlock({visual})).includes('"data-visual":"'+sample.type+'"'));
    assert.equal(api.normalizeVisual({type:sample.type}).type,'invalid');
  }
});

test('模拟器：调度边界与 FIFO、LRU、OPT 标准序列',async()=>{
  const jobs=[{id:'A',arrival:0,burst:8},{id:'B',arrival:2,burst:3},{id:'C',arrival:3,burst:1}];
  const rr=schedule(jobs,'RR',2);
  assert.deepEqual(rr.events.map(e=>e.id),['A','B','A','C','B','A','A']);
  assert.deepEqual(rr.metrics.map(m=>m.wait),[3,3,4]);
  assert.deepEqual(schedule(jobs,'SJF',2).events.map(e=>e.id),['A','C','B']);
  assert.deepEqual(schedule(jobs,'FCFS',2).events.map(e=>e.id),['A','B','C']);
  const refs=[7,0,1,2,0,3,0,4,2,3,0,3,2];
  for(const [name,count] of [['FIFO',10],['LRU',9],['OPT',7]]) {
    const trace=pageTrace(refs,name,3);
    assert.equal(trace.at(-1).faults,count);
    assert.deepEqual(trace[0].cells,[7,null,null]);
  }
});


test('目录折叠长节、公式与围栏、预算分页保留完整原文',async()=>{
  const {svc}=await fresh();
  const intro='分段测试：'+'甲'.repeat(540);
  const equation='$$\n'+'x+'.repeat(108)+'y\n$$';
  const code='~~~py\n# 这里是代码注释\n    x = 2\n~~~';
  await svc.saveChapter({chapter:{id:'ch-seed',title:'数学',body:'# 证明\n'+intro+'\n\n'+equation+'\n'+code+'\n## 第二题\n分段测试：'+'乙'.repeat(300)}});
  const args={action:'search',sourceId:'ch-seed'};
  const guide=await svc.lookup({...args,action:'catalog'});
  assert.equal(guide.topics.length,2);
  assert.equal(guide.topics[0].endPart,2);
  const first=await svc.lookup({...args,budget:128});
  assert.equal(first.hits.length,1);
  assert.equal(first.hits[0].text,intro);
  assert.equal(first.more,true);
  const rest=await svc.lookup({...args,offset:1});
  assert.ok(rest.hits[0].text.includes(equation));
  assert.ok(rest.hits[0].text.includes(code));
  assert.equal(rest.hits[1].part,3);
  assert.equal(rest.more,false);
});

test('OCR 保留原生内容，消除重复并显式标记识别结果',async()=>{
  const {addLines,supplementSlides}=await import('../lib/ocr.js');
  const {buildMarkdown}=await import('../lib/pptx.js');
  const slide={title:'月相',paragraphs:['月相','日月位置'],notes:['上弦月'],images:1};
  assert.equal(addLines(slide,['月 相','上 弦 月','新 月','新月','下 弦 月']),2);
  assert.deepEqual(slide.ocr,['新月','下弦月']);
  assert.equal((await supplementSlides([slide],[{slide:1}],'off')).attempted,0);
  const text=buildMarkdown({title:'天文',slides:[slide],sourceName:'天文.pptx'});
  assert.match(text,/OCR 待核对 · 新月/);
  assert.ok(text.includes('日月位置') && text.includes('上弦月'));
});

test('未配置向量模型时仍可限定来源并用 BM25 检索',async()=>{
  const {svc,root}=await fresh();
  const file=path.join(root,'语文.md');
  await fs.writeFile(file,'# 修辞\n比喻的本体和喻体\n# 语法\n主谓宾结构');
  const item=(await svc.ingestMaterials({paths:[file]})).added[0];
  const prev=process.env.COURSE_STUDIO_RAG_DIR;
  try {
    process.env.COURSE_STUDIO_RAG_DIR=path.join(root,'none');
    const r=await svc.lookup({action:'search',sourceId:item.id,query:'喻体 本体'});
    assert.equal(r.hits[0].heading,'修辞');
    assert.equal(svc.knowledge.lastStats.mode,'bm25');
    assert.ok(!JSON.stringify(r).includes(root));
  } finally {
    if(prev===undefined) delete process.env.COURSE_STUDIO_RAG_DIR;
    else process.env.COURSE_STUDIO_RAG_DIR=prev;
  }
});

test('PPTX 图表缓存按序号匹配，缺值不移位，不跟随外部工作簿',async()=>{
  const {svc,root}=await fresh();
  const file=path.join(root,'统计.pptx');
  const chart='<c:chart><c:plotArea><c:lineChart><c:ser><c:tx><c:v>增长率</c:v></c:tx>'+
    '<c:cat><c:pt idx="0"><c:v>去年</c:v></c:pt><c:pt idx="1"><c:v>今年</c:v></c:pt></c:cat>'+
    '<c:val><c:pt idx="1"><c:v>0</c:v></c:pt></c:val></c:ser></c:lineChart></c:plotArea></c:chart>';
  await fs.writeFile(file,storedZip({
    'ppt/presentation.xml':'<p:presentation/>',
    'ppt/slides/slide1.xml':slideXml('趋势')+'<c:chart r:id="rId1"/><c:chart r:id="rId2"/>',
    'ppt/slides/_rels/slide1.xml.rels':slideRelsXml([{type:'chart',target:'../charts/chart1.xml'},{type:'chart',target:'../charts/chart2.xml',mode:'External'}]),
    'ppt/charts/chart1.xml':chart,
    'ppt/charts/chart2.xml':chart.replace('增长率','外部数据'),
  }));
  const m=(await svc.ingestMaterials({paths:[file]})).added[0];
  const r=await svc.lookup({action:'search',query:'增长率',evidenceType:'图表缓存',sourceId:m.id});
  assert.equal(r.hits[0].page,1);
  assert.match(r.hits[0].text,/去年 = 〔缺值〕，今年 = 0/);
  assert.doesNotMatch(r.hits[0].text,/外部数据/);
  assert.match(r.hits[0].text,/图表 2 .*待核对/);
  assert.equal((await svc.lookup({action:'search',evidenceType:'公式',sourceId:m.id})).hits.length,0);
});

test('原生公式保留嵌套结构和上下标，不推断不可读的公式', async()=>{
  const {extractParagraphs}=await import('../lib/pptx.js');
  const m=x=>'<m:r><m:t>'+x+'</m:t></m:r>';
  const root='<m:rad><m:e>'+m('x')+'</m:e></m:rad>';
  const frac='<m:f><m:num>'+root+'</m:num><m:den>'+m('2')+'</m:den></m:f>';
  const power='<m:sSubSup><m:e>'+m('a')+'</m:e><m:sub>'+m('i')+'</m:sub><m:sup>'+m('2')+'</m:sup></m:sSubSup>';
  const read=x=>extractParagraphs('<a:p><a:r><a:t>计算</a:t></a:r><a14:m><m:oMath>'+x+'</m:oMath></a14:m></a:p>')[0];
  assert.equal(read(frac+m('+')+power),'计算【公式 (sqrt(x))/(2)+(a)_(i)^(2)】');
  assert.equal(read('<m:m><m:mr>'+m('x')+'</m:mr></m:m>'),'计算【公式待核对】');
  assert.equal(read('<m:f><m:num>'+m('x')+'</m:num></m:f>'),'计算【公式待核对】');
});

test('表格列保留空格位置，页码与分类查询一致',async()=>{
  const {svc,root}=await fresh();
  const file=path.join(root,'数据.pptx');
  const cell=v=>'<a:tc><a:p><a:r><a:t>'+v+'</a:t></a:r></a:p></a:tc>';
  await fs.writeFile(file,storedZip({
    'ppt/presentation.xml':'<p:presentation/>',
    'ppt/slides/slide1.xml':slideXml('封面'),
    'ppt/slides/slide2.xml':'<a:tbl><a:tr>'+cell('甲')+'<a:tc/>'+cell('-3.5')+'</a:tr></a:tbl>',
  }));
  const m=(await svc.ingestMaterials({paths:[file]})).added[0];
  const r=await svc.lookup({action:'search',sourceId:m.id,evidenceType:'表格'});
  assert.equal(r.hits.length,1);
  assert.equal(r.hits[0].page,2);
  assert.match(r.hits[0].text,/列1 甲 ｜ 列2 〔空〕 ｜ 列3 -3.5/);
  assert.deepEqual(r.hits[0].evidence,['表格']);
});

const linkQuestions=id=>[{id:id+'-item',type:'single',prompt:'1+1=?',options:['1','2'],answer:'B',explanation:'两个一相加等于二。'}];

test('跨章索引显式开启、按来源隔离、可回查并随章节更新',async()=>{
  const {svc}=await fresh();
  const save=(id,title,body)=>svc.saveChapter({chapter:{id,title,body},questions:linkQuestions(id)});
  await save('ch-seed','物理','## 功与热\n能量守恒是分析做功过程的依据。');
  await save('ch-light','光学','## 光的吸收\n能量守恒可以用来检查透射和吸收的总量。');
  await save('ch-copy','重复','## 功与热\n能量守恒是分析做功过程的依据。');
  const args={action:'search',chapterId:'ch-seed',query:'能量守恒'};
  const plain=await svc.lookup(args);
  assert.equal(plain.match,'exact');
  assert.equal(plain.related,undefined);
  const r=await svc.lookup({...args,related:true});
  assert.deepEqual(r.hits,plain.hits);
  assert.deepEqual(r.related.map(x=>x.sourceId),['ch-light']);
  assert.ok(r.related[0].shared.includes('能量守恒'));
  const link=r.related[0];
  const follow=await svc.lookup({action:'search',sourceId:link.sourceId,offset:link.part-1,limit:1});
  assert.ok(follow.hits[0].text.includes('透射'));
  assert.equal(follow.match,undefined);
  await save('ch-light','光学','## 光学实验\n透镜成像');
  assert.deepEqual((await svc.lookup({...args,related:true})).related,[]);
});

test('OCR 原词标为弱证据，严格过滤后按实际返回数翻页',async()=>{
  const {svc}=await fresh();
  const body='## 第 1 页 · 图片\n> OCR 待核对 · 季风\n## 第 2 页 · 气候\n季风的成因\n## 第 3 页 · 地形\n季风受地形影响';
  await svc.saveChapter({chapter:{id:'ch-seed',title:'地理',body}});
  const args={action:'search',sourceId:'ch-seed',query:'季风'};
  const weak=await svc.lookup({...args,page:1,related:true});
  assert.equal(weak.match,'weak');
  assert.equal(weak.related,undefined);
  const none=await svc.lookup({...args,page:1,strict:true});
  assert.equal(none.match,'none');
  assert.equal(none.hits.length,0);
  assert.match(none.hint,/弱匹配/);
  const a=await svc.lookup({...args,strict:true,limit:1});
  const b=await svc.lookup({...args,strict:true,limit:1,offset:1});
  assert.equal(a.more,true);
  assert.equal(b.more,false);
  assert.deepEqual([a.hits[0].page,b.hits[0].page].sort(),[2,3]);
});

test('跨章返回不超出显式预算，主命中保留完整正文',async()=>{
  const {svc}=await fresh();
  for (const [id,label] of [['ch-seed','语文'],['ch-poem','诗歌']]) {
    await svc.saveChapter({chapter:{id,title:label,body:'## '+label+'\n拟人让景物有了人的感情。'+label.repeat(130)},questions:linkQuestions(id)});
  }
  const args={action:'search',chapterId:'ch-seed',query:'拟人',related:true};
  const r=await svc.lookup({...args,budget:128});
  assert.ok(r.hits[0].text.length>250);
  assert.deepEqual(r.related,[]);
  assert.equal((await svc.lookup({...args,budget:1000})).related.length,1);
});

test('配置器按平台、驱动与强制 CPU 选后端，兼容无显卡主机',async()=>{
  const {backend,assets}=await import('../scripts/provision.mjs');
  const {interpreter}=await import('../lib/local.js');
  const machine=(platform,arch='x64',nvidia=false,rocm=false)=>({platform,arch,nvidia,rocm});
  assert.equal(backend(machine('win32','x64',true)),'auto');
  assert.equal(backend(machine('linux','x64',true),true),'cpu');
  assert.equal(backend(machine('linux','x64',false,true)),'rocm6.4');
  assert.equal(backend(machine('linux','arm64')),'cpu');
  assert.equal(backend(machine('darwin','arm64')),'mps');
  assert.equal(backend(machine('darwin')),'cpu');
  assert.equal(backend(machine('win32')),'cpu');
  assert.equal(interpreter('venv','win32'),path.join('venv','Scripts','python.exe'));
  assert.equal(interpreter('venv','linux'),path.join('venv','bin','python'));
  for (const platform of ['win32','darwin','linux']) for (const arch of ['x64','arm64']) {
    const {url,sha}=assets.wheels[platform+'-'+arch];
    assert.match(url,/^https:\/\/files\.pythonhosted\.org\//);
    assert.match(sha,/^[0-9a-f]{64}$/);
  }
});

test('下载遇到断点后续传，拒绝哈希错误的镜像和损坏替代文件',async()=>{
  const {download}=await import('../scripts/provision.mjs');
  const {createHash}=await import('node:crypto');
  const {root}=await fresh(false);
  const file=path.join(root,'fixture');
  const hash=createHash('sha256').update('abc').digest('hex');
  await fs.writeFile(file+'.part','a');
  await download(file,3,hash,['stub'],async(_,tmp,offset)=>{
    assert.equal(offset,1);
    await fs.appendFile(tmp,'bc');
  });
  assert.equal(await fs.readFile(file,'utf8'),'abc');
  await download(file,3,hash,[],()=>assert.fail('完整缓存无需网络'));
  await fs.writeFile(file,'old');
  await assert.rejects(download(file,3,hash,['bad'],async(_,tmp)=>fs.writeFile(tmp,'xxx')),/SHA-256/);
  assert.equal(await fs.readFile(file,'utf8'),'old');
  await download(file,3,hash,['bad','good'],async(url,tmp)=>fs.writeFile(tmp,url==='bad'?'xxx':'abc'));
  assert.equal(await fs.readFile(file,'utf8'),'abc');
});

test('托管环境不覆盖旧解释器，卸载只移除带归属标记的目录',async()=>{
  const {root}=await fresh(false);
  const {localConfig,managedDir}=await import('../lib/local.js');
  const {run}=await import('../scripts/provision.mjs');
  const setup=(...args)=>run(process.execPath,[path.join(ROOT,'scripts/setup.mjs'),...args],
    {env:{...process.env,COURSE_STUDIO_RAG_DIR:root}});
  const legacy=JSON.stringify({python:process.execPath,untouched:123});
  await fs.writeFile(path.join(root,'config.json'),legacy);
  const dir=managedDir(root);
  await fs.mkdir(dir);
  await fs.writeFile(path.join(dir,'settings.json'),JSON.stringify({rag:'rag-test',device:'cpu',models:'managed'}));
  assert.equal((await localConfig(root)).device,'cpu');
  assert.equal((await localConfig(root)).models,path.join(dir,'models'));
  await assert.rejects(setup('--uninstall'),/归属/);
  await fs.writeFile(path.join(dir,'.course-studio'),'course-studio-v1\n');
  await fs.mkdir(path.join(dir,'cache'));
  await setup('--clear-cache');
  assert.equal((await localConfig(root)).device,'cpu');
  await setup('--uninstall');
  assert.equal((await localConfig(root)).python,process.execPath);
  assert.equal(await fs.readFile(path.join(root,'config.json'),'utf8'),legacy);
});

test('未配置语义模型时环境诊断返回基础功能，不下载任何组件',async()=>{
  const {root}=await fresh(false);
  const original=process.env.COURSE_STUDIO_RAG_DIR;
  const dir=path.join(root,'missing');
  process.env.COURSE_STUDIO_RAG_DIR=dir;
  try {
    let tool;
    apply({effect:fn=>fn(),on:()=>()=>{},webServer:{register:()=>()=>{}},
      inject:(_,fn)=>fn({tools:{register:t=>tool=t}})},{rootDir:root});
    const r=await tool.execute({action:'environment'});
    assert.equal(r.retrieval,'bm25');
    assert.ok(['unconfigured','disabled'].includes(r.reason));
    assert.ok(r.setup.endsWith(process.platform==='win32'?'Setup.cmd':'Setup.command'));
    await assert.rejects(fs.stat(dir),{code:'ENOENT'});
  } finally {
    if (original===undefined) delete process.env.COURSE_STUDIO_RAG_DIR;
    else process.env.COURSE_STUDIO_RAG_DIR=original;
  }
});

// ---------------- 设置：存储与接口 ----------------
test('设置：默认值、越界收敛、坏文件恢复与提示词补充', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'studio-settings-'));
  tempRoots.push(dir);
  const file = path.join(dir, 'settings.json');
  const store = createSettingsStore(file);
  const def = store.get();
  assert.equal(def.version, 2);
  assert.equal(def.coachAppend, '');
  assert.equal(def.highlightKeys, true);
  assert.equal(def.pointSubtitle, true);
  assert.equal(def.searchLimit, 3);
  assert.equal(def.strict, false);
  assert.equal(def.budget, 0);
  assert.equal(def.ocr, 'auto');
  assert.equal(def.ocrConfig.strategy, 'auto');
  assert.equal(def.ocrConfig.sparseThreshold, 60);
  assert.equal(def.ocrConfig.engine, 'auto');
  assert.equal(def.skills, false);
  assert.deepEqual(def.skillsConfig.enabledSkills, ['image-enhancement-tutor']);
  assert.equal(def.injections['skill-catalog'], true);
  assert.equal(def.injections['memos-local-memory'], false);
  assert.equal(def.injections['ptc-mode'], false);
  assert.equal(def.personaId, 'default');
  assert.equal(def.memoryConfig.mistakeBook, true);
  assert.equal(def.memoryConfig.thirdPartyMemory, false);
  assert.equal(def.memoryConfig.otherSessionMemory, false);

  const updated = store.update({ searchLimit: 99, budget: -5, ocr: 'bogus', highlightKeys: false, coachAppend: ' 先给反例 ' });
  assert.equal(updated.searchLimit, 6);
  assert.equal(updated.budget, 0);
  assert.equal(updated.ocr, 'auto');
  assert.equal(updated.highlightKeys, false);
  assert.equal(updated.skills, false);
  assert.equal(store.promptText(), '先给反例');
  const injected = store.update({ injections: { 'skill-catalog': false, 'memos-local-memory': true, bogus: true } });
  assert.equal(injected.injections['skill-catalog'], false);
  assert.equal(injected.injections['memos-local-memory'], true);
  assert.equal(injected.injections['ptc-mode'], false, '未提供的注入项保持默认');
  assert.equal('bogus' in injected.injections, false, '未知注入名被忽略');
  await fs.writeFile(file, '{broken', 'utf8');
  assert.equal(store.get().searchLimit, 3, '损坏文件应回退默认值');
  const clamped = store.update({ coachAppend: 'x'.repeat(9000) });
  assert.equal(clamped.coachAppend.length, 8000);
  assert.equal(JSON.parse(await fs.readFile(file, 'utf8')).searchLimit, 3);
});

test('设置接口：GET、POST 局部更新与坏输入拒绝', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'studio-settings-http-'));
  tempRoots.push(dir);
  const store = createSettingsStore(path.join(dir, 'settings.json'));
  const handler = createSettingsHandler(store);
  const call = async (method, body) => {
    const chunks = body === undefined ? [] : [Buffer.from(body, 'utf8')];
    const req = { method, async *[Symbol.asyncIterator]() { for (const chunk of chunks) yield chunk; } };
    const res = { statusCode: 0, headers: {}, setHeader(key, value) { this.headers[key] = value; }, end(data) { this.body = data ?? ''; } };
    await handler(req, res);
    return { status: res.statusCode, body: res.body };
  };
  const got = await call('GET');
  assert.equal(got.status, 200);
  assert.equal(JSON.parse(got.body).values.searchLimit, 3);
  const posted = await call('POST', JSON.stringify({ searchLimit: 5, coachAppend: '多给例子' }));
  assert.equal(posted.status, 200);
  assert.equal(JSON.parse(posted.body).values.searchLimit, 5);
  assert.equal(store.get().coachAppend, '多给例子');
  assert.equal((await call('POST', '{oops')).status, 400);
  assert.equal((await call('POST', '[]')).status, 400);
  assert.equal((await call('PUT', 'x')).status, 405);
  assert.equal((await call('POST', 'x'.repeat(70000))).status, 413);
});

// ---------------- 讲义：高亮、副标题与设置页 ----------------
test('讲义：==高亮==、术语副标题与设置页可渲染', async () => {
  const api = await loadClient();
  const rich = JSON.stringify(api.renderRich('用 ==抢占式调度== 和 <red>优先级</red> 比较'));
  assert.match(rich, /csl-hl/);
  assert.match(rich, /抢占式调度/);
  assert.match(rich, /csl-sem-red/);
  const example = JSON.parse((await read(ROOT, 'prompts/coach.md')).match(/enhance-lesson\s*(\{[\s\S]*?\})\s*`{3}/)[1]);
  const data = api.normalizeLesson(example);
  assert.equal(data.points[0].title, '抢占式优先级调度');
  assert.equal(data.points[0].subtitle, '高优先级任务一定能赶上期限吗？');
  assert.match(JSON.stringify(api.LessonCard({ data })), /csl-point-sub/);
  assert.match(JSON.stringify(api.LessonSettingsPage({})), /正在读取设置/);
});

// ---------------- 技能开关：默认不挂，打开后挂载并可读 ----------------
test('技能开关：默认清空、打开挂载 ~/.dsh/skills 与 ~/.agents/skills', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'studio-skills-'));
  tempRoots.push(dir);
  const home = path.join(dir, 'home');
  const liveDir = path.join(dir, 'live');
  const dshSkill = path.join(home, '.dsh', 'skills', 'demo-skill');
  const agentsSkill = path.join(home, '.agents', 'skills', 'extra-skill');
  await fs.mkdir(dshSkill, { recursive: true });
  await fs.mkdir(agentsSkill, { recursive: true });
  await fs.writeFile(path.join(dshSkill, 'SKILL.md'), '---\nname: demo-skill\ndescription: 演示\n---\n# demo\n');
  await fs.writeFile(path.join(agentsSkill, 'SKILL.md'), '---\nname: extra-skill\ndescription: 额外\n---\n# extra\n');
  const off = syncLiveSkills(false, { home, liveDir });
  assert.deepEqual(off.linked, []);
  assert.deepEqual(await fs.readdir(liveDir), []);
  const on = syncLiveSkills(true, { home, liveDir });
  assert.deepEqual(on.linked, ['demo-skill', 'extra-skill']);
  assert.match(await fs.readFile(path.join(liveDir, 'demo-skill', 'SKILL.md'), 'utf8'), /demo/);
  assert.match(await fs.readFile(path.join(liveDir, 'extra-skill', 'SKILL.md'), 'utf8'), /extra/);
  const again = syncLiveSkills(false, { home, liveDir });
  assert.deepEqual(again.linked, []);
  assert.deepEqual(await fs.readdir(liveDir), []);
});

// ==================== v3.24.0 专项自动化测试 ====================

test('v3.24 配置迁移：旧版 settings.json 完整迁移、局部保存不丢项与恢复默认', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'studio-migrate-'));
  tempRoots.push(dir);
  const file = path.join(dir, 'settings.json');
  // 写入 v3.23.0 旧版结构
  await fs.writeFile(file, JSON.stringify({
    coachAppend: '老用户手写要求：多给反例',
    highlightKeys: false,
    pointSubtitle: true,
    searchLimit: 5,
    strict: true,
    budget: 640,
    ocr: 'all',
    skills: true,
    injections: { 'skill-catalog': false, 'memos-local-memory': true, 'ptc-mode': false },
  }), 'utf8');
  const store = createSettingsStore(file);
  const migrated = store.get();
  assert.equal(migrated.coachAppend, '老用户手写要求：多给反例');
  assert.equal(migrated.highlightKeys, false);
  assert.equal(migrated.searchLimit, 5);
  assert.equal(migrated.strict, true);
  assert.equal(migrated.budget, 640);
  assert.equal(migrated.ocr, 'all');
  assert.equal(migrated.ocrConfig.strategy, 'all');
  assert.equal(migrated.skillsConfig.injectCatalog, false);
  assert.equal(migrated.memoryConfig.thirdPartyMemory, true);
  assert.equal(migrated.memoryConfig.mistakeBook, true, '内置错题本保持启用');

  // 局部更新不能意外重置已有配置
  const patched = store.update({ personaId: 'socratic', style: { warmth: 'more' } });
  assert.equal(patched.coachAppend, '老用户手写要求：多给反例');
  assert.equal(patched.searchLimit, 5);
  assert.equal(patched.ocrConfig.strategy, 'all');
  assert.equal(patched.personaId, 'socratic');
  assert.equal(patched.style.warmth, 'more');
  assert.equal(patched.style.emoji, 'default');

  const reset = store.reset();
  assert.equal(reset.personaId, 'default');
  assert.equal(reset.searchLimit, 3);
  assert.equal(reset.coachAppend, '');
});

test('v3.24 技能管理：精确发现、仅挂载指定技能、关闭技能彻底移除', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'studio-skills-v324-'));
  tempRoots.push(dir);
  const home = path.join(dir, 'home');
  const liveDir = path.join(dir, 'live');
  for (const name of ['alpha-skill', 'beta-skill', 'gamma-skill']) {
    const p = path.join(home, '.agents', 'skills', name);
    await fs.mkdir(p, { recursive: true });
    await fs.writeFile(path.join(p, 'SKILL.md'), `---\nname: ${name}\ndescription: ${name} 简介\n---\n# ${name}\n正文。\n`);
  }
  const sysSkip = path.join(home, '.dsh', 'skills', '.system', 'hidden');
  await fs.mkdir(sysSkip, { recursive: true });
  await fs.writeFile(path.join(sysSkip, 'SKILL.md'), '# hidden');

  const discovered = discoverSkills({ home, pkgDir: ROOT });
  const ids = discovered.map((s) => s.id);
  assert.ok(ids.includes('image-enhancement-tutor'), '应包含内置技能');
  assert.ok(ids.includes('alpha-skill') && ids.includes('beta-skill') && ids.includes('gamma-skill'));
  assert.ok(!ids.includes('hidden'), '不应扫描 .system 目录');

  // 精确启用其中 2 个技能（内置 + alpha-skill），排除 beta 和 gamma
  const res = syncLiveSkills({ enabledSkills: ['image-enhancement-tutor', 'alpha-skill'], includeBuiltin: true }, { home, pkgDir: ROOT, liveDir });
  assert.deepEqual(res.linked, ['alpha-skill', 'image-enhancement-tutor']);
  const mounted = (await fs.readdir(liveDir)).sort();
  assert.deepEqual(mounted, ['alpha-skill', 'image-enhancement-tutor']);

  // 禁用 alpha-skill 后彻底移出受控目录
  const res2 = syncLiveSkills({ enabledSkills: ['image-enhancement-tutor'], includeBuiltin: true }, { home, pkgDir: ROOT, liveDir });
  assert.deepEqual(res2.linked, ['image-enhancement-tutor']);
  assert.deepEqual(await fs.readdir(liveDir), ['image-enhancement-tutor']);
});

test('v3.24 记忆与上下文隔离：真实发现宿主上下文、隔离第三方召回且不影响内置错题本', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'studio-mem-iso-'));
  tempRoots.push(dir);
  const store = createSettingsStore(path.join(dir, 'settings.json'));
  const fakeRoot = {
    get(name) {
      if (name !== 'systemPrompt') return undefined;
      return {
        layers: {
          global: {
            contexts: new Map([['skill-catalog', {}], ['ptc-mode', {}]]),
            sections: new Map([['tool:memos-local-memory', [{}]], ['dsh-context:prompt-prefix', [{}]]]),
          },
          scoped: new Map(),
        },
      };
    },
  };
  const info = discoverContextProviders({ rootCtx: fakeRoot, settings: store.get(), home: dir });
  assert.equal(info.canInspectLiveHost, true);
  assert.equal(info.builtinModules.length, 4);
  assert.ok(info.providers.some((p) => p.id === 'memos-local-memory' && p.status === 'isolated'));
  assert.ok(info.providers.some((p) => p.id === 'dsh-context:prompt-prefix' && p.status === 'isolated'));

  const memosMsg = { role: 'user', source: { plugin: 'memos-local-memory' }, content: [{ type: 'text', text: '<memos_context>无关旧记忆</memos_context>' }] };
  const normalMsg = { role: 'user', content: [{ type: 'text', text: '继续学习操作系统' }] };
  assert.equal(isBlockedThirdPartyMemoryMessage(memosMsg, store.get()), true, '默认隔离 MemOS 召回');
  assert.equal(isBlockedThirdPartyMemoryMessage(normalMsg, store.get()), false);
  const enabledThird = store.update({ injections: { 'memos-local-memory': true }, memoryConfig: { thirdPartyMemory: true } });
  assert.equal(isBlockedThirdPartyMemoryMessage(memosMsg, enabledThird), false, '显式开启后放行');

  // 上下文预览与 Token 预估
  const preview = buildContextPreview({ settings: store.get(), pkgDir: ROOT, home: dir, rootCtx: fakeRoot });
  assert.ok(preview.totalTokens > 100);
  assert.ok(preview.items.some((i) => i.id === 'base-coach' && i.tokens > 0));
});

test('v3.24 导师人设、独立风格与聊天内偏好增删改及冲突替换', async () => {
  assert.ok(BUILTIN_PERSONAS.length >= 9, '至少 9 种内置人设');
  assert.equal(STYLE_DIMENSIONS.length, 11, '11 项独立风格调节');

  const { root } = await fresh();
  let tool;
  apply({
    effect: (fn) => fn(),
    on: () => () => {},
    webServer: { register: () => () => {} },
    inject: (_, fn) => fn({ tools: { register: (t) => { tool = t; } } }),
  }, { rootDir: root });

  // 先写入手写补充，确认聊天偏好绝不会覆盖它
  const store = createSettingsStore(path.join(root, 'settings.json'));
  store.update({ coachAppend: '保留我的手写规则', personaId: 'rigorous', style: { emoji: 'less', derivationDetail: 'more' } });

  // 1. 聊天新增全局偏好
  const a1 = await tool.execute({ action: 'preference', op: 'add', scope: 'global', rule: '以后讲数学公式时先告诉我每个符号是什么意思' });
  assert.equal(a1.saved, true);
  assert.equal(a1.entry.scope, 'global');

  // 2. 聊天新增课程偏好
  const a2 = await tool.execute({ action: 'preference', op: 'add', scope: 'course', courseName: '操作系统', rule: '多给我一些可以拖动的交互动画' });
  assert.equal(a2.entry.scope, 'course');
  assert.equal(a2.entry.courseName, '操作系统');

  // 3. 冲突检测：先记「多夸我」，再记「不要夸我，直接指出错误」应替换旧条
  await tool.execute({ action: 'preference', op: 'add', scope: 'global', rule: '多夸我多鼓励我' });
  const a3 = await tool.execute({ action: 'preference', op: 'add', scope: 'global', rule: '不要每次都夸我，以后直接指出我的错误' });
  assert.equal(a3.replaced.length, 1, '冲突的旧偏好应被自动替换');

  // 4. 遗忘/删除偏好
  await tool.execute({ action: 'preference', op: 'add', scope: 'global', rule: '少用公式讲解' });
  const del = await tool.execute({ action: 'preference', op: 'remove', query: '少用公式' });
  assert.equal(del.removed.length, 1);

  // 5. 校验手写提示词完好无损，且提示词组装合并了人设、风格、偏好和手写补充
  const latest = store.get();
  assert.equal(latest.coachAppend, '保留我的手写规则');
  const assembled = assembleTutorPrompt(latest);
  assert.match(assembled, /严谨教授/);
  assert.match(assembled, /尽量不使用表情符号/);
  assert.match(assembled, /每个符号是什么意思/);
  assert.match(assembled, /保留我的手写规则/);
  assert.ok(!assembled.includes('多夸我多鼓励我'), '被替换的旧规则不应再注入');
});

test('v3.24 智能错因分析、非武断推断与知识点掌握度跨会话持久化', async () => {
  assert.ok(ERROR_CAUSES.length >= 13);
  // 1. 80% vs 20% 互补量混淆反推
  const preComplement = inferPreliminaryDiagnosis({ id: 'cpu-1', type: 'number', prompt: '求 CPU 利用率（%）', answer: 80 }, 20);
  assert.equal(preComplement.cause, 'concept_confusion');
  assert.equal(preComplement.certainty, 'hypothesis', '仅凭最终答案必须是推测而非武断结论');
  assert.ok(preComplement.followUpQuestion);

  // 2. 单位换算 1000 倍偏差反推
  const preUnit = inferPreliminaryDiagnosis({ id: 'u-1', type: 'number', prompt: '换算为毫秒', answer: 5000 }, 5);
  assert.equal(preUnit.cause, 'unit_conversion_error');

  // 3. 单选证据不足时不武断
  const preSingle = inferPreliminaryDiagnosis({ id: 's-1', type: 'single', prompt: '选哪个？', options: ['甲', '乙'], answer: 'A' }, 'B');
  assert.equal(preSingle.cause, 'insufficient_evidence');

  // 4. 完整 submit -> diagnose -> 订正答对闭环持久化
  const { svc, memoryDir } = await fresh(false);
  await svc.saveChapter({
    chapter: { id: 'os01', title: 'CPU 调度', body: '# CPU 调度\n\n正文。' },
    questions: [
      { id: 'os01-q1', type: 'number', prompt: '求 CPU 利用率（%）', answer: 80, explanation: '忙时间 8 ms / 总时间 10 ms = 80%。' },
    ],
  });
  const bad = await svc.submit({ chapterId: 'os01', answers: { 'os01-q1': 20 } });
  assert.equal(bad.passed, false);
  assert.equal(bad.results[0].diagnosis.cause, 'concept_confusion');
  assert.equal(bad.results[0].diagnosis.certainty, 'hypothesis');

  // 单次计算错误不直接标记为长期薄弱
  const d1 = await svc.diagnose({
    questionId: 'os01-q1',
    knowledgePoints: ['CPU 利用率计算'],
    cause: 'calculation_error',
    evidence: '公式正确，最后一步减法算错',
    confidence: 'high',
    certainty: 'confirmed',
    userConfirmed: true,
  });
  assert.equal(d1.knowledgePoints[0].status, 'uncertain', '单次粗心计算错不直接判为长期知识薄弱');

  // 确认概念混淆并再次记录 -> 标记薄弱并落盘 mistakes.md & mastery.md
  await svc.diagnose({
    questionId: 'os01-q1',
    knowledgePoints: ['CPU 利用率计算'],
    cause: 'concept_confusion',
    evidence: '学员确认把空闲率 20% 填成了利用率',
    confidence: 'high',
    certainty: 'confirmed',
    userConfirmed: true,
    remediation: '对比利用率与空闲率的定义与公式',
  });
  const mistakesMd = await read(memoryDir, 'mistakes.md');
  assert.match(mistakesMd, /相似概念混淆/);
  assert.match(mistakesMd, /学员已确认/);
  assert.match(mistakesMd, /CPU 利用率计算/);

  // 后续订正答对 -> 自动修正知识点掌握状态
  const fixed = await svc.submit({ chapterId: 'os01', answers: { 'os01-q1': 80 } });
  assert.equal(fixed.passed, true);
  const masteryMd = await read(memoryDir, 'mastery.md');
  assert.match(masteryMd, /CPU 利用率计算/);
});

test('v3.24 OCR 引擎选择、阈值配置、自动回退与显式指定不静默替换', async () => {
  const slides = [{ paragraphs: ['短文字'], notes: [], native: [] }];
  const images = [{ slide: 1, ext: '.png', data: Buffer.alloc(512, 1) }];

  // 1. 少字页阈值控制：短文字长度为 3，阈值设为 20 -> 触发；若段落长于阈值 -> 跳过
  const longSlides = [{ paragraphs: ['这是一段超过二十个字的完整幻灯片正文内容不需要识别'], notes: [], native: [] }];
  const skipped = await supplementSlides(longSlides, images, { strategy: 'auto', sparseThreshold: 20, engine: 'windows' }, async () => {
    assert.fail('超过阈值不应触发 OCR');
  });
  assert.equal(skipped.attempted, 0);

  // 2. 显式指定 rapidocr 但未安装或报错时，绝不静默切到 windows
  let calls = 0;
  const strictFail = await supplementSlides(slides, images, { strategy: 'all', engine: 'rapidocr' }, async () => {
    calls++;
    throw new Error('rapidocr failed');
  });
  assert.equal(strictFail.unavailable, true);
  assert.ok(calls <= 1, '显式指定引擎不能尝试其它引擎回退');

  // 3. inspectOcrEnvironment 返回真实引擎状态（不会虚报未安装引擎可用）
  const envInfo = await inspectOcrEnvironment({ device: 'auto' });
  assert.ok(Array.isArray(envInfo.engines) && envInfo.engines.length === 3);
  for (const e of envInfo.engines) {
    if (!e.installed) assert.equal(e.available, false, `${e.id} 未安装时不能显示可用`);
  }
});

test('v3.24 时间轴连续浮点拖动、统一标记覆盖层与窄段智能短标签', async () => {
  const api = await loadClient();
  assert.equal(api.shortTimelineLabel('CPU 空闲', 6), '空闲', '窄段不再出现 CPU ... 截断');
  assert.equal(api.shortTimelineLabel('A 计算', 20), 'A 计算');
  assert.equal(api.formatTimelineClock(14.37), '14.37');
  assert.equal(api.formatTimelineClock(20), '20');

  // 使用有状态的 React mock 验证 TimelineVisual 连续浮点 onChange 不吸附整数
  const body = await read(ROOT, 'src/client-body.js');
  const factory = vm.runInNewContext(`${body}\n;createPlugin`, { console, KATEX: katex, parseNumericAnswer, createExperimentKit, normalizeExperiment, experimentTypes });
  let latestVal = null;
  const react = {
    createElement: (type, props, ...children) => (typeof type === 'function' ? type({ ...(props || {}), children }) : { type, props: props || {}, children }),
    useState: (initial) => [typeof initial === 'function' ? initial() : initial, (v) => { latestVal = typeof v === 'function' ? v(initial) : v; }],
    useRef: (initial) => ({ current: initial }),
    useEffect: () => {},
    useMemo: (fn) => fn(),
    useCallback: (fn) => fn,
    Fragment: 'fragment',
  };
  const { TimelineVisual, normalizeVisual } = factory(() => react).testApi;
  const visual = normalizeVisual({
    type: 'timeline', title: '单道 vs 多道', max: 28, step: 1, start: 0, unit: 'ms',
    tracks: [{
      name: '单道',
      rows: [
        { label: '作业 A', segments: [{ from: 0, to: 4, label: 'A 计算', tone: 'compute' }, { from: 4, to: 10, label: 'A 等磁盘', tone: 'io' }] },
        { label: 'CPU', segments: [{ from: 0, to: 4, label: 'CPU 忙', tone: 'compute' }, { from: 4, to: 10, label: 'CPU 空闲', tone: 'idle' }] },
      ],
      markers: [{ at: 14, label: 'A 完成' }],
    }],
  });
  const tree = TimelineVisual({ visual });
  const json = JSON.stringify(tree);
  assert.ok(json.includes('csl-tl-overlay'), '必须使用统一覆盖层绘制贯穿标记线与游标');
  assert.ok(json.includes('csl-tl-marker-line'), '应渲染统一连续红色虚线');
  assert.ok(json.includes('csl-tl-cursor-line'), '应渲染统一连续白色游标线');

  // 找到 range input 并触发浮点值 14.37，确认不吸附回 14
  function findNode(node, pred) {
    if (!node || typeof node !== 'object') return null;
    if (pred(node)) return node;
    for (const c of [].concat(node.children || [])) {
      const hit = findNode(c, pred);
      if (hit) return hit;
    }
    return null;
  }
  const range = findNode(tree, (n) => n.type === 'input' && n.props?.type === 'range');
  assert.ok(range, '应存在时间轴滑块');
  assert.equal(range.props.step, 'any');
  range.props.onChange({ currentTarget: { value: '14.37' } });
  assert.equal(latestVal, 14.37, '拖动滑块必须保留连续浮点精度，不能四舍五入吸附');
});

test('v3.24 先思考折叠题：条件外显、分级提示折叠与旧版安全兼容', async () => {
  const { normalizeChallenge, extractLegacyGivens, ChallengeBlock, LessonCard } = await loadClient();
  const ch = normalizeChallenge({
    title: '动手算一算 · 抢占能让 B 提前多少？',
    context: '单核 CPU，忽略上下文切换开销，B 优先级高于 A。',
    givens: { columns: ['任务', '到达时间', '执行时间', '优先级'], rows: [['A', '0 ms', '8 ms', '低'], ['B', '2 ms', '2 ms', '高']] },
    note: 'B 必须在到达后 3 ms 内完成。',
    questions: ['非抢占下 B 何时完成？', '抢占下 B 何时完成？'],
    hints: ['先画出两条时间轴。', '抢占在 t=2 ms 发生切换。'],
    steps: ['非抢占：B 在 8-10 ms 运行。', '抢占：B 在 2-4 ms 运行。'],
    answer: '提前 6 ms。',
  });
  const html = JSON.stringify(ChallengeBlock({ challenge: ch }));
  // 题目条件与问题在 details 之前展示
  const idxGivens = html.indexOf('8 ms');
  const idxQuestion = html.indexOf('非抢占下 B 何时完成？');
  const idxDetails = html.indexOf('"type":"details"');
  assert.ok(idxGivens > 0 && idxGivens < idxDetails, '已知条件表格必须在折叠区外');
  assert.ok(idxQuestion > 0 && idxQuestion < idxDetails, '问题列表必须在折叠区外');
  assert.ok(html.includes('查看提示') && html.includes('查看详细解题过程') && html.includes('查看最终答案'));

  // 旧版安全兼容：已知条件第 1 步可外显，但含答案的不能误外显
  const safeLegacy = extractLegacyGivens([
    { text: '算例参数（单核、忽略切换开销）：A 在 0 ms 到达需 8 ms；B 在 2 ms 到达需 2 ms。', math: '' },
    { text: '非抢占：B 完成于 10 ms。', math: '' },
  ]);
  assert.ok(safeLegacy.givensStep, '纯参数条件步应安全外显');
  assert.equal(safeLegacy.restSteps.length, 1);

  const unsafeLegacy = extractLegacyGivens([
    { text: '已知条件：A 0-8 ms，所以答案完成于 10 ms。', math: '' },
    { text: '第二步', math: '' },
  ]);
  assert.equal(unsafeLegacy.givensStep, null, '含答案结论的步骤绝不外显');

  const legacyTree = JSON.stringify(LessonCard({
    data: {
      title: '旧版讲义',
      points: [{ title: '调度', expand: '算一遍', steps: ['算例参数：A=8ms，B=2ms。', '非抢占完成于 10 ms。', '抢占完成于 4 ms。'] }],
    },
  }));
  assert.ok(legacyTree.includes('data-legacy-givens'), '旧版讲义应将纯条件步安全外显');
});

test('v3.24 一键发送答案与手写图片混合交卷：原生会话桥接、防错发与重试', async () => {
  const { quizDraft, createHostBridge } = await loadClient();
  const qs = [
    { key: 'q1', type: 'single', prompt: '题1', options: ['甲', '乙'] },
    { key: 'q2', type: 'number', prompt: '题2' },
  ];
  // 1. 仅文字答案
  const textOnly = quizDraft(qs, { q1: 'A', q2: '42' }, []);
  assert.equal(textOnly.canSend, true);
  assert.match(textOnly.sendText, /第1题：A；第2题：42/);

  // 2. 仅手写图片答案（即使数字框为空也允许交卷）
  const imgOnly = quizDraft(qs, {}, [{ id: 'i1', name: 'paper.jpg', mediaType: 'image/jpeg', data: 'AQID', questionTarget: 'all' }]);
  assert.equal(imgOnly.canSend, true);
  assert.equal(imgOnly.uncoveredPending.length, 0);
  assert.match(imgOnly.sendText, /附手写解答图片 1 张/);

  // 3. 混合答案 + 补充说明
  const hybrid = quizDraft(qs, { q1: 'B' }, [{ id: 'i2', name: 'calc.png', mediaType: 'image/png', data: 'AQID', questionTarget: '2' }], '第2题过程见图');
  assert.equal(hybrid.canSend, true);
  assert.equal(hybrid.uncoveredPending.length, 0);
  assert.match(hybrid.sendText, /补充说明：第2题过程见图/);

  // 4. 原生宿主桥接：直接向目标 sessionId 发送图片与文字，不碰剪贴板，不发给其它会话
  const sentCalls = [];
  let abandoned = false;
  const fakeCtx = {
    get(name) {
      if (name === 'sessions') {
        return {
          binding(id) {
            if (id !== 'sess-lesson-1') return undefined;
            return {
              session: {
                beginSubmission: () => ({ requestId: 'req-1', abandon: () => { abandoned = true; } }),
                prompt: async (content, mode, _sig, reqId) => {
                  sentCalls.push({ id, content, mode, reqId });
                  return { ok: true };
                },
              },
            };
          },
        };
      }
      if (name === 'fileUpload') {
        return {
          uploadImage: async (_sid, _file, _mt, _name) => ({ ok: true, value: { receiptId: 'rcpt-img-1' } }),
        };
      }
      return undefined;
    },
  };
  const bridge = createHostBridge(fakeCtx);
  const okRes = await bridge.send({
    sessionId: 'sess-lesson-1',
    text: hybrid.sendText,
    images: [{ file: { size: 10 }, name: 'calc.png', mediaType: 'image/png', data: 'AQID', previewUrl: 'data:image/png;base64,AQID' }],
  });
  assert.equal(okRes.ok, true);
  assert.equal(sentCalls.length, 1);
  assert.equal(sentCalls[0].id, 'sess-lesson-1');
  assert.equal(sentCalls[0].content[0].type, 'file');
  assert.equal(sentCalls[0].content[0].receiptId, 'rcpt-img-1');
  assert.equal(sentCalls[0].content[1].type, 'text');
  assert.equal(abandoned, false);

  // 找不到目标会话时报错，绝不误发到其它会话
  await assert.rejects(bridge.send({ sessionId: 'sess-other', text: 'test', images: [] }), /尚未就绪|已关闭/);
});

test('v3.24 新设置页面 7 大分区均可无错渲染', async () => {
  const { LessonSettingsPage } = await loadClient();
  const initialData = {
    values: createSettingsStore(path.join(os.tmpdir(), 'nonexistent-v324-settings.json')).get(),
    meta: { personas: BUILTIN_PERSONAS, styleDimensions: STYLE_DIMENSIONS },
  };
  for (const sec of ['persona', 'teaching', 'skills', 'memory', 'ocr', 'retrieval', 'advanced']) {
    const rendered = JSON.stringify(LessonSettingsPage({
      initialSection: sec,
      initialData,
      initialSkills: { loading: false, items: [{ id: 'image-enhancement-tutor', name: 'image-enhancement-tutor', description: '内置', sourceLabel: '插件内置', builtin: true, skillFile: 'SKILL.md', preview: '# ok' }], error: '' },
      initialProviders: { loading: false, builtinModules: [], providers: [{ id: 'memos-local-memory', name: 'MemOS', source: '@memtensor/memos-local-plugin', description: '第三方记忆', installed: true, enabled: false }], error: '' },
      initialOcr: { loading: false, gpu: { available: true, name: 'RTX 5070', memory: '12227 MiB', driver: '621.01' }, engines: [{ id: 'windows', name: 'Windows OCR', available: true, installed: true, device: 'CPU', model: 'WinRT', version: '10', languages: ['zh-Hans-CN'], modelDir: '系统内置' }], error: '' },
      initialPreview: { loading: false, totalTokens: 820, items: [{ id: 'base-coach', label: '导师基础提示词', enabled: true, tokens: 820, preview: 'ok' }], error: '' },
    }));
    assert.ok(rendered.includes(`"data-settings-panel":"${sec}"`), `设置分区 ${sec} 应正常渲染`);
  }
});

// ---------------- runner ----------------
let passed = 0;
const failures = [];
for (const { name, fn } of tests) {
  try {
    await fn();
    passed += 1;
    console.log(`  ✓ ${name}`);
  } catch (error) {
    failures.push({ name, error });
    console.error(`  ✗ ${name}`);
    console.error(`    ${error && error.stack ? error.stack.split('\n').slice(0, 4).join('\n    ') : error}`);
  }
}
for (const root of tempRoots) await fs.rm(root, { recursive: true, force: true }).catch(() => {});
console.log(`\n${passed}/${tests.length} passed`);
if (failures.length) process.exitCode = 1;
