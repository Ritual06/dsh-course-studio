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
import 'katex/contrib/mhchem';
import {normalizeStudio,studioKit} from '../src/studio/index.js';
import { createExperimentKit, normalizeExperiment, experimentTypes, schedule, pageTrace } from '../src/experiments.js';
import { parseNumericAnswer } from '../lib/numeric-answer.js';
import { TutorService, normalizeAnswer } from '../lib/tutor.js';
import { parsePptx } from '../lib/pptx.js';
import { createSettingsHandler, createSettingsStore } from '../lib/settings.js';
import { discoverSkills, syncLiveSkills } from '../lib/skills-live.js';
import { assembleTutorPrompt, BUILTIN_PERSONAS, STYLE_DIMENSIONS } from '../lib/persona.js';
import { addOrUpdatePreference, removePreferences } from '../lib/preferences.js';
import { inferPreliminaryDiagnosis, evaluateRemedialNeed, ERROR_CAUSES } from '../lib/diagnosis.js';
import { discoverContextProviders, buildContextPreview } from '../lib/context-providers.js';
import { supplementSlides, inspectOcrEnvironment } from '../lib/ocr.js';
import { parseSemver, compareSemver, checkForUpdates } from '../lib/update-checker.js';
import {
  distillLessonCard,
  extractMainContext,
  resolveSessionModelFromEvents,
  resolveSideEffort,
  buildSideSystemPrompt,
  prepareSideMessages,
  normalizeSideVisualCard,
  executeSideTool,
  runSideChatTurn,
  createSideChatHandlers,
} from '../lib/side-chat.js';
import { apply, defaultDataDir, createPresentationAssetHandler, isBlockedThirdPartyMemoryMessage, lookupUserGuide, TUTOR_TOOL_ALLOWLIST } from '../runtime-v32.js';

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
  const factory = vm.runInNewContext(`${body}\n;createPlugin`, { console, KATEX: katex, normalizeStudio, studioKit, parseNumericAnswer, createExperimentKit, normalizeExperiment, experimentTypes });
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
  assert.match(pkg.version, /^4\.\d+\.\d+$/);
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
  const archived=(await svc.status()).archives[0];
  assert.equal(archived.chapterId,'last');
  assert.equal(archived.nextId,'ch-seed');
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

test('测验卡允许自由输入单位与文字，判分端安全解析数值与拒绝畸形数字', async () => {
  const { quizDraft } = await loadClient();
  const questions = [{ key: 'a', type: 'single' }, { key: 'n', type: 'number' }];
  const draft = n => quizDraft(questions, { a: 'B', n });
  assert.equal(draft('').answerText, '第1题：B');
  assert.equal(draft('').canCopy, true);
  // 前端不再因为输入带单位或文字而阻断交卷
  for (const text of ['10ms', '4 ms', '10 毫秒', '不会', '因为 B 先执行']) {
    const d = draft(text);
    assert.equal(d.canSend, true, text + ' 不应被前端拦截');
    assert.equal(d.canCopy, true);
    assert.equal(d.pending.length, 0);
  }
  // 后端确定性数值解析仍拒绝畸形数字，同时兼容常见单位与简单分数
  for (const text of ['1,2', '1..2', 'NaN', '1e999']) {
    assert.throws(() => normalizeAnswer(questions[1], text), { code: 'INVALID_ANSWER' });
  }
  for (const [text, value] of [['０', 0], ['−０．５', -0.5], ['1,200', 1200], ['2e-5', 0.00002], ['10ms', 10], ['4 ms', 4], ['10 毫秒', 10], ['1,200 KB', 1200], ['1/2', 0.5]]) {
    assert.equal(draft(text).pending.length, 0);
    assert.equal(normalizeAnswer(questions[1], text), value);
  }
  assert.equal(normalizeAnswer(questions[1], '不会'), '__UNKNOWN__');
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
  const factory = vm.runInNewContext(`${body}\n;createPlugin`, { console, KATEX: katex, normalizeStudio, studioKit, parseNumericAnswer, createExperimentKit, normalizeExperiment, experimentTypes });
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

// ==================== v3.25.0 专项自动化测试 ====================

test('v3.25 填空/文本题型支持与无限制打字交卷', async () => {
  const { LessonFence, Quiz } = await loadClient();
  const { svc } = await fresh(false);
  await svc.saveChapter({
    chapter: { id: 'os-fill', title: '调度与填空', body: '# 调度\n\n正文。' },
    questions: [
      { id: 'f1', type: 'number', prompt: 'B 在多少 ms 完成？', answer: 4, explanation: '2 + 2 = 4 ms。' },
      { id: 'f2', type: 'text', prompt: '批处理系统最主要的缺点是什么？', answer: ['缺乏交互能力', '没有交互能力'], explanation: '作业提交后用户无法干预。' },
    ],
  });
  // 带单位 4ms 与文本填空均能正确判分
  const ok = await svc.submit({ chapterId: 'os-fill', answers: { f1: '4ms', f2: '没有交互能力。' } });
  assert.equal(ok.passed, true);
  assert.equal(ok.results[0].correct, true);
  assert.equal(ok.results[1].correct, true);

  // 明确回答「不会」被判为错并归因到核心概念未掌握（需补测），不抛格式错误
  const unk = await svc.submit({ chapterId: 'os-fill', answers: { f1: '不会', f2: '不会' } });
  assert.equal(unk.passed, false);
  assert.equal(unk.results[0].diagnosis.cause, 'concept_gap');
  assert.equal(unk.results[0].diagnosis.severity, 'severe');
  assert.equal(unk.results[0].diagnosis.needsRemedial, true);

  // 前端 LessonFence 保留 text 题型，且 Quiz 渲染 textarea / 普通 text 输入框，无 decimal 拦截提示
  const rendered = JSON.stringify(LessonFence({
    code: JSON.stringify({
      title: '随堂练习',
      quiz: {
        title: '填空与计算',
        questions: [
          { id: 'f1', type: 'number', prompt: '算 B 完成时间' },
          { id: 'f2', type: 'fill', prompt: '批处理主要缺点' },
        ],
      },
    }),
  }));
  assert.ok(rendered.includes('填空 / 简答'), '应识别并渲染填空/简答题型');
  assert.ok(rendered.includes('csl-text-input'), '填空题应渲染文本输入区');
  assert.ok(!rendered.includes('请输入一个有效数字'), '不应再显示纯数字硬拦截提示');
  assert.ok(!rendered.includes('请先修正数值'), '交卷按钮不应被纯数字校验锁死');
});

test('v3.25 错因严重程度分级补测与真实累计趋势统计', async () => {
  // 1. 单次计算错误 / 笔误 -> minor 免补测；重复出错 -> 升级建议补测
  assert.equal(evaluateRemedialNeed('calculation_error', { wrongCount: 1 }).severity, 'minor');
  assert.equal(evaluateRemedialNeed('calculation_error', { wrongCount: 1 }).needsRemedial, false);
  assert.equal(evaluateRemedialNeed('typo_or_input_error', { wrongCount: 1 }).needsRemedial, false);
  assert.equal(evaluateRemedialNeed('calculation_error', { wrongCount: 2 }).needsRemedial, true);

  // 2. 概念未掌握 / 概念混淆 / 公式选错用错 -> severe 必须补测
  for (const severeCause of ['concept_gap', 'concept_confusion', 'wrong_formula_choice', 'wrong_formula_usage', 'derivation_error']) {
    const res = evaluateRemedialNeed(severeCause, { wrongCount: 1 });
    assert.equal(res.severity, 'severe');
    assert.equal(res.needsRemedial, true);
  }

  // 3. 首次测验有错题时：返回原题 options 与错因，但延迟 cumulativeStats 与 chaptersProgress（章节未结束不统计展示）
  const { svc, memoryDir } = await fresh(false);
  await svc.saveChapter({
    chapter: { id: 'c1', title: '第1章', body: '# 第一章\n\n正文。' },
    questions: [
      { id: 'c1-q1', type: 'multiple', prompt: '多选题题干', options: ['甲', '乙', '丙', '丁'], answer: ['A', 'B'], explanation: '甲乙正确。' },
      { id: 'c1-q2', type: 'number', prompt: '计算题', answer: 10, explanation: '结果为 10。' },
    ],
  });
  await svc.saveChapter({
    chapter: { id: 'c2', title: '第2章', body: '# 第二章\n\n正文。' },
    questions: [
      { id: 'c2-q1', type: 'single', prompt: '第二章单选题', options: ['对', '错'], answer: 'A', explanation: '选 A。' },
    ],
  });
  const r1 = await svc.submit({ chapterId: 'c1', answers: { 'c1-q1': ['A', 'B', 'C'], 'c1-q2': '10ms' } });
  assert.deepEqual(r1.results[0].options, ['甲', '乙', '丙', '丁'], 'submit 必须返回原题完整选项');
  assert.equal(r1.results[0].diagnosis.cause, 'concept_confusion');
  assert.equal(r1.results[0].diagnosis.needsRemedial, true);
  assert.equal(r1.passed, false);
  assert.equal(r1.chapterCompleted, false);
  assert.equal(r1.showStatsAndProgress, false);
  assert.equal(r1.statsDeferred, true);
  assert.equal(r1.cumulativeStats, undefined, '未通过章节时不应提前暴露 cumulativeStats');
  assert.equal(r1.chaptersProgress, undefined, '未通过章节时不应提前暴露 chaptersProgress');
  assert.deepEqual(r1.remedialSummary.requiredQuestionIds, ['c1-q1']);

  // 4. 补测第一轮仍错（概念混淆）：仍未结章，不返回统计，给出不重复题干清单；若复用了原题干则给出警告
  const remFail = await svc.submitRemedial({
    chapterId: 'c1',
    items: [{
      id: 'rem-1',
      prompt: '多选题题干', // 故意复用原题干，验证重复检测
      targetQuestionIds: ['c1-q1'],
      correct: false,
      yourAnswer: 'ABC',
      correctAnswer: 'AB',
      cause: 'concept_confusion',
      severity: 'severe',
      needsRemedial: true,
    }],
  });
  assert.equal(remFail.passed, false);
  assert.equal(remFail.chapterCompleted, false);
  assert.equal(remFail.statsDeferred, true);
  assert.equal(remFail.cumulativeStats, undefined, '补测未通过时不应提前暴露 cumulativeStats');
  assert.equal(remFail.needsNewRemedial, true);
  assert.ok(remFail.repeatedPrompts.length === 1 && remFail.repeatedPromptsWarning, '重复原题干应被检出并警告');
  assert.ok(Array.isArray(remFail.doNotRepeatPrompts) && remFail.doNotRepeatPrompts.includes('多选题题干'));

  // 5. 补测第二轮使用全新变式题答对：补测过了就算过了，直接结章且允许 next()，无需重做原卷错题！
  const remPass = await svc.submitRemedial({
    chapterId: 'c1',
    items: [{
      id: 'rem-2',
      prompt: '关于多选概念边界的新变式题：下列哪些说法正确？',
      targetQuestionIds: ['c1-q1'],
      correct: true,
      yourAnswer: 'AB',
      correctAnswer: 'AB',
    }],
  });
  assert.equal(remPass.passed, true);
  assert.equal(remPass.chapterCompleted, true);
  assert.equal(remPass.showStatsAndProgress, true);
  assert.deepEqual(remPass.clearedQuestionIds, ['c1-q1']);
  assert.deepEqual(remPass.remainingWrongQuestionIds, []);
  assert.equal(remPass.cumulativeStats.totalQuestionSubmissions, 4, '应真实累计原卷 2 题 + 两轮补测 2 题');
  assert.equal(remPass.cumulativeStats.totalCorrectSubmissions, 2, '原卷对 1 + 补测第 2 轮对 1');
  assert.equal(remPass.cumulativeStats.firstCorrectRate, 50, '首次答卷正确率保持真实 50%');
  assert.equal(remPass.cumulativeStats.recentTrend.length, 3, '趋势应包含原卷与两轮补测');
  assert.equal(remPass.cumulativeStats.recentTrend[2].percent, 100);
  assert.equal(remPass.chaptersProgress[0].status, 'passed');
  assert.equal(remPass.next.chapter.id, 'c2');

  // 补测通过后可以直接调用 next() 进入下一章，绝不需要重做原卷 c1-q1
  const advanced = await svc.next();
  assert.equal(advanced.currentId, 'c2');
  const mistakesMd = await read(memoryDir, 'mistakes.md');
  assert.match(mistakesMd, /补测通过于/);

  // 6. 第2章首次全对：立即结章并返回 cumulativeStats 与 chaptersProgress
  const r2 = await svc.submit({ chapterId: 'c2', answers: { 'c2-q1': 'A' } });
  assert.equal(r2.passed, true);
  assert.equal(r2.chapterCompleted, true);
  assert.equal(r2.showStatsAndProgress, true);
  assert.ok(r2.cumulativeStats && r2.chaptersProgress.length === 2);
});

test('v3.25 轻微计算/笔误免补测结章与 runtime remedial_submit 工具集成', async () => {
  const { root } = await fresh(false);
  let tool;
  apply({
    effect: (fn) => fn(),
    on: () => () => {},
    webServer: { register: () => () => {} },
    inject: (_, fn) => fn({ tools: { register: (t) => { tool = t; } } }),
  }, { rootDir: root });

  await tool.execute({
    action: 'save_chapter',
    chapter: { id: 'calc1', title: '调度计算', body: '# 调度计算\n\n正文。' },
    questions: [
      { id: 'calc1-q1', type: 'number', prompt: 'B 在多少 ms 完成？', answer: 10, explanation: '8 + 2 = 10 ms。' },
    ],
  });
  // 首次计算粗心算成 9.8 -> submit 暂不结章，再由导师判定轻微计算失误免补测并调用 remedial_submit(waivedQuestionIds) 结章
  const first = await tool.execute({ action: 'submit', chapterId: 'calc1', answers: { 'calc1-q1': 9.8 } });
  assert.equal(first.chapterCompleted, false);
  assert.equal(first.results[0].diagnosis.severity, 'minor');
  assert.equal(first.results[0].diagnosis.needsRemedial, false);

  const waived = await tool.execute({ action: 'remedial_submit', chapterId: 'calc1', waivedQuestionIds: ['calc1-q1'] });
  assert.equal(waived.chapterCompleted, true);
  assert.equal(waived.showStatsAndProgress, true);
  assert.deepEqual(waived.clearedQuestionIds, ['calc1-q1']);
  assert.equal(waived.chaptersProgress[0].status, 'passed');
});

test('v3.25 可视化批改卡：未结章拦截统计与进度，补测通过结章后展示完整仪表盘与继续学习', async () => {
  const { LessonCard, normalizeLesson, ContinueActionBar, quizDraft } = await loadClient();

  // A. 未结章批改卡（有严重错题 + 补测题）：即使 JSON 误带了 stats / progress / continueAction，前端也必须拦截不显示
  const unfinishedPayload = {
    version: 2,
    accent: 'teal',
    eyebrow: '第4章 · 测验批改',
    title: '第4章 · Harris 角点检测测验批改',
    grading: {
      percent: 83.3, score: 50, maxScore: 60, scoreUnit: '分', correct: 5, wrong: 1, total: 6, passed: false,
      summary: 'Harris 计算题全部正确，先纠正第 1 题概念边界并完成补测。',
      items: [
        { no: 1, label: '局部特征的特点', correct: false, statusText: '错误' },
        { no: 2, label: '边缘区域的移动方向', correct: true, statusText: '正确' },
      ],
    },
    mistakes: [{
      no: '01', questionNo: 1, type: '多选', scoreText: '0/10分',
      prompt: '优秀的局部特征及匹配方法应具备哪些特点？',
      options: ['可重复性', '显著性、独特性', '计算高效', '最近邻描述符一定就是真实对应点'],
      yourAnswer: 'ABCD', correctAnswer: 'ABC',
      heading: '为什么 D 错误？',
      severity: 'severe', needsRemedial: true, causeLabel: '相似概念混淆',
      pitfall: '描述符距离最近，不代表两个特征点一定是真实对应点。',
      explanation: '重复纹理（如相同的窗户）会导致误匹配。',
      visual: {
        type: 'custom', title: '重复纹理导致误匹配示意', width: 320, height: 140,
        shapes: [
          { kind: 'box', x: 20, y: 40, w: 90, h: 40, label: '图像 A 窗户', tone: 'a' },
          { kind: 'box', x: 200, y: 40, w: 90, h: 40, label: '图像 B 窗户', tone: 'e' },
          { kind: 'arrow', from: [110, 60], to: [200, 60], label: '误匹配', tone: 'e', dashed: true },
        ],
      },
      steps: [{ text: '计算欧氏距离', math: 'D(d, d_2) = 1 < \\sqrt{5}' }],
      remediationNote: '本题属于核心概念边界问题，已在下方安排新题补测巩固。',
    }],
    quiz: {
      title: '针对性补测 · 局部特征匹配',
      questions: [{ id: 'rem-harris-1', type: 'single', prompt: '为什么重复纹理容易误匹配？', options: ['描述符相近', '像素越多越慢'] }],
    },
    stats: { cumulativeRate: 81.4, firstRate: 80.9, trend: [{ label: 'Harris', percent: 83.3 }] },
    progress: { chapterPercent: 83.3, chapterTitle: '第4章', coursePercent: 37.0 },
    continueAction: { label: '重做第1题', prompt: '重做第1题' },
  };
  const unfinishedView = normalizeLesson(unfinishedPayload);
  assert.equal(unfinishedView.grading.percent, 83.3);
  assert.equal(unfinishedView.mistakes[0].options[3].state, 'extra', '自动标注多选/错选项');
  assert.equal(unfinishedView.mistakes[0].options[0].state, 'correct', '自动标注正确项');
  assert.equal(unfinishedView.mistakes[0].visual.type, 'custom', '错题解析支持内嵌可视化图解');
  assert.equal(unfinishedView.statsSuppressed, true, '未结章时必须拦截 stats/progress');
  assert.equal(unfinishedView.stats, null);
  assert.equal(unfinishedView.progress, null);
  assert.equal(unfinishedView.actions.length, 0, '附带补测卷时不应显示重做/继续学习条');

  const unfinishedHtml = JSON.stringify(LessonCard({ data: unfinishedPayload }));
  assert.ok(unfinishedHtml.includes('data-grading-card'), '应渲染可视化打分卡');
  assert.ok(unfinishedHtml.includes('data-mistake-original'), '应先重现错题原题');
  assert.ok(unfinishedHtml.includes('data-mistake-pitfall'), '应高亮易错点');
  assert.ok(unfinishedHtml.includes('data-visual":"custom'), '应在错题解析中渲染可视化图解');
  assert.ok(!unfinishedHtml.includes('data-stats-card'), '未结章严禁渲染累计成绩卡');
  assert.ok(!unfinishedHtml.includes('data-progress-card'), '未结章严禁渲染章节进度卡');
  assert.ok(!unfinishedHtml.includes('data-continue-bar'), '未结章严禁渲染继续/重做操作条');

  // 补测答题卡草稿自动标记「我的补测答题卡答案」
  const remDraft = quizDraft([{ key: 'q0', type: 'single', prompt: '补测1', options: ['甲', '乙'] }], { q0: 'A' }, [], '', { isRemedial: true });
  assert.match(remDraft.sendText, /^我的补测答题卡答案：第1题：A/);

  // B. 补测全部通过的结章批改卡：先可视化打分（补测模式），再展示累计成绩、趋势折线图、章节/课程进度与一键继续学习
  const completedPayload = {
    version: 2,
    accent: 'teal',
    eyebrow: '第4章 · 补测批改',
    title: '第4章 · 补测通过，本章学习结束',
    chapterCompleted: true,
    grading: {
      isRemedial: true,
      percent: 100, score: 1, maxScore: 1, scoreUnit: '题', correct: 1, wrong: 0, total: 1, passed: true,
      summary: '补测全部答对，第 4 章已彻底过关！',
      items: [{ no: 1, label: '重复纹理误匹配辨析（变式）', correct: true, statusText: '正确' }],
    },
    stats: {
      cumulativeRate: 85.7, cumulativeDetail: '6 / 7 题（含补测）', firstRate: 83.3, firstDetail: '5 / 6 题',
      trend: [{ label: '边缘检测', percent: 100 }, { label: 'Harris', percent: 83.3 }, { label: 'Harris·补测', percent: 100 }],
      rows: [{ label: '本轮新增错点', value: '0 项', tone: 'ok' }, { label: '本轮计算题正确率', value: '100% (3/3)', tone: 'ok' }],
    },
    progress: {
      chapterPercent: 100, chapterTitle: '第4章 · 特征检测', chapterSubtitle: '本章全部知识点已通过',
      units: [{ title: 'Harris 角点检测', meta: 'P7-17', status: 'passed', statusText: '已通过' }],
      coursePercent: 42.0,
      courseMetrics: [{ value: '2', label: '已通过章节' }, { value: '3', label: '待学章节' }, { value: '0', label: '待巩固错题' }],
      footerNote: '本章补测通过，成绩与进度已保存。',
    },
    continueAction: { label: '继续学习', prompt: '继续学习下一单元：斑点检测', subtitle: '下一轮：斑点检测与尺度空间' },
  };
  const completedView = normalizeLesson(completedPayload);
  assert.equal(completedView.grading.isRemedial, true);
  assert.equal(completedView.statsSuppressed, false);
  assert.equal(completedView.stats.trend.length, 3);
  assert.equal(completedView.progress.coursePercent, 42.0);
  assert.equal(completedView.actions[0].label, '继续学习');

  const completedHtml = JSON.stringify(LessonCard({ data: completedPayload }));
  assert.ok(completedHtml.includes('"data-grading-mode":"remedial"'), '补测批改卡应标注 remedial 模式');
  assert.ok(completedHtml.includes('补测正确率') && completedHtml.includes('补测已通过'));
  assert.ok(completedHtml.includes('data-stats-card') && completedHtml.includes('csl-trend-svg'), '结章后应渲染累计成绩与趋势折线图');
  assert.ok(completedHtml.includes('data-progress-card') && completedHtml.includes('csl-course-bar-fill'), '结章后应渲染章节与全课程进度卡');
  assert.ok(completedHtml.includes('data-continue-bar'), '结章后应渲染继续学习操作条');

  // C. 仅轻微计算/笔误失误（needsRemedial:false，无补测卷）结章卡：允许同时渲染错题提醒与结章统计/进度
  const minorWaivedView = normalizeLesson({
    title: '第1章 · 测验批改',
    chapterCompleted: true,
    grading: { percent: 83.3, correct: 5, wrong: 1, total: 6, passed: false },
    mistakes: [{ no: '01', questionNo: 2, prompt: '计算 B 完成时间', severity: 'minor', needsRemedial: false, explanation: '公式正确，最后一步加法笔误，免补测。' }],
    stats: { cumulativeRate: 83.3, firstRate: 83.3 },
    progress: { chapterPercent: 100, coursePercent: 25 },
  });
  assert.equal(minorWaivedView.statsSuppressed, false, '轻微笔误免补测结章应展示统计与进度');
  assert.ok(minorWaivedView.stats && minorWaivedView.progress);

  // 点击「继续学习」按钮应直接通过 hostBridge 发送提示词到当前会话
  const sent = [];
  const barTree = ContinueActionBar({
    actions: completedView.actions,
    sessionId: 'sess-cont-1',
    onSend: async (msg) => { sent.push(msg); },
  });
  function findBtn(node) {
    if (!node || typeof node !== 'object') return null;
    if (Array.isArray(node)) {
      for (const item of node) {
        const hit = findBtn(item);
        if (hit) return hit;
      }
      return null;
    }
    if (node.type === 'button' && node.props?.['data-continue-action'] === 'primary') return node;
    return findBtn(node.children);
  }
  const btn = findBtn(barTree);
  assert.ok(btn, '应存在继续学习主按钮');
  await btn.props.onClick();
  assert.equal(sent.length, 1);
  assert.equal(sent[0].sessionId, 'sess-cont-1');
  assert.equal(sent[0].text, '继续学习下一单元：斑点检测');
});

test('v3.25 JSON 容错：字符串内未转义英文双引号自动修复与兼容字符串版 rows/units/courseMetrics', async () => {
  const { parseLesson, normalizeLesson, LessonFence } = await loadClient();
  // 复现真实模型输出：summary 含未转义英文双引号，rows/courseMetrics 为字符串数组，units 使用 label + 中文 status
  const brokenJson = '{"version":2,"accent":"teal","eyebrow":"第 1 章 · 补测讲评","title":"补测通过：第 1 章正式结章","grading":{"percent":100,"score":2,"maxScore":2,"scoreUnit":"题","correct":2,"wrong":0,"total":2,"passed":true,"isRemedial":true,"summary":"两道补测全对：多选辨析你能正确识别"多道提高的是利用率而非可靠性"，调度变式也能准确算出 B 的完成时刻，原卷三道错题一并记为通过。","items":[{"no":1,"label":"批处理与多道的概念辨析","correct":true,"statusText":"ACD，正确"},{"no":2,"label":"抢占式下 B 的完成时刻（新参数）","correct":true,"statusText":"答 6，正确"}]},"stats":{"cumulativeRate":57.1,"cumulativeDetail":"累计 14 次提交中 8 次正确","firstRate":50,"firstDetail":"首次作答 6 题中 3 题正确","trend":[{"label":"第 1 章 首答","percent":50},{"label":"第 1 章 补测","percent":100}],"rows":["本轮新增错点：0 个","补测正确率：2 / 2 (100%)"]},"progress":{"chapterPercent":100,"chapterTitle":"第 1 章 操作系统运行基础","chapterSubtitle":"6 题全部通过","units":[{"label":"第 1 章 运行基础","percent":100,"status":"已通过"},{"label":"第 2 章 线程与并发","percent":0,"status":"未开始"}],"coursePercent":42.9,"courseMetrics":["已作答 6 / 14 题","首次答对 3 题，订正后 6 题通过","通过章节 1 / 5","累计提交 14 次"],"footerNote":"以上数据取自本次 remedial_submit 的真实记录。"},"continueAction":{"label":"继续学习第 2 章","prompt":"继续学习","subtitle":"第 2 章 线程与并发执行"}}';
  const parsed = parseLesson(brokenJson);
  assert.ok(parsed, '包含未转义英文双引号的 JSON 应被自动修复解析，不退回纯代码块');
  assert.match(parsed.grading.summary, /多道提高的是利用率而非可靠性/);
  const view = normalizeLesson(parsed);
  assert.equal(view.grading.isRemedial, true);
  assert.equal(view.stats.rows.length, 2, '字符串形式的 stats.rows 应被正常解析');
  assert.equal(view.stats.rows[0].label, '本轮新增错点');
  assert.equal(view.stats.rows[0].value, '0 个');
  assert.equal(view.progress.units.length, 2, '使用 label 和中文 status 的 progress.units 应被正常解析');
  assert.equal(view.progress.units[0].status, 'passed');
  assert.equal(view.progress.units[0].meta, '100%');
  assert.equal(view.progress.courseMetrics.length, 4, '字符串形式的 courseMetrics 应被正常解析');
  assert.equal(view.progress.courseMetrics[1].value, '首次答对 3 题');
  assert.equal(view.progress.courseMetrics[1].label, '订正后 6 题通过');
  assert.equal(view.progress.courseMetrics[2].label, '通过章节');
  assert.equal(view.progress.courseMetrics[2].value, '1 / 5');
  const rendered = JSON.stringify(LessonFence({ code: brokenJson }));
  assert.ok(rendered.includes('is-cols-2'), '4 项指标应采用对称 2x2 网格而非挤在 3 列');
  assert.ok(rendered.includes('data-grading-card') && rendered.includes('data-stats-card') && rendered.includes('data-progress-card') && rendered.includes('data-continue-bar'));
});

test('v3.25 新版本检测、缓存/强制刷新、离线降级与设置提醒开关（默认开启）', async () => {
  // 1. SemVer 解析与比较
  assert.equal(parseSemver('v3.25.0').normalized, '3.25.0');
  assert.equal(compareSemver('3.26.0', '3.25.0'), 1);
  assert.equal(compareSemver('3.25.0', '3.25.0'), 0);
  assert.equal(compareSemver('3.25.0-beta.1', '3.25.0'), -1);

  // 2. GitHub Releases 命中新版本 + 缓存复用 + force 绕过缓存
  let calls = 0;
  const cache = { key: '', at: 0, value: null };
  const fakeFetch = async (url) => {
    calls++;
    if (url.includes('/releases/latest')) {
      return { ok: true, status: 200, json: async () => ({ tag_name: 'v3.26.0', html_url: 'https://github.com/Ritual06/dsh-course-studio/releases/tag/v3.26.0', name: 'v3.26.0', body: '更新说明' }) };
    }
    return { ok: true, status: 200, json: async () => ({ version: '3.25.0' }) };
  };
  const first = await checkForUpdates({ currentVersion: '3.25.0', fetchImpl: fakeFetch, cache });
  assert.equal(first.ok, true);
  assert.equal(first.hasUpdate, true);
  assert.equal(first.latestVersion, '3.26.0');
  assert.equal(first.source, 'github-release');
  assert.equal(first.cached, false);

  const second = await checkForUpdates({ currentVersion: '3.25.0', fetchImpl: fakeFetch, cache });
  assert.equal(second.cached, true, 'TTL 内应命中缓存不重复请求');
  assert.equal(calls, 2);

  const forced = await checkForUpdates({ currentVersion: '3.25.0', force: true, fetchImpl: fakeFetch, cache });
  assert.equal(forced.cached, false);
  assert.equal(calls, 4);

  // 3. 无 Release 时自动回退 master/package.json
  const fallbackRes = await checkForUpdates({
    currentVersion: '3.25.0',
    cache: { key: '', at: 0, value: null },
    fetchImpl: async (url) => {
      if (url.includes('/releases/latest')) return { ok: false, status: 404, json: async () => ({}) };
      return { ok: true, status: 200, json: async () => ({ version: '3.27.1' }) };
    },
  });
  assert.equal(fallbackRes.ok, true);
  assert.equal(fallbackRes.hasUpdate, true);
  assert.equal(fallbackRes.latestVersion, '3.27.1');
  assert.equal(fallbackRes.source, 'github-package');

  // 4. 离线或超时时静默降级不抛异常
  const offlineRes = await checkForUpdates({
    currentVersion: '3.25.0',
    cache: { key: '', at: 0, value: null },
    fetchImpl: async () => { throw new Error('ENOTFOUND'); },
  });
  assert.equal(offlineRes.ok, false);
  assert.equal(offlineRes.hasUpdate, false);
  assert.ok(offlineRes.error);

  // 5. 设置默认开启新版本提醒，并支持关闭与忽略版本
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'studio-update-set-'));
  tempRoots.push(dir);
  const store = createSettingsStore(path.join(dir, 'settings.json'));
  assert.equal(store.get().updateConfig.notifyOnNewVersion, true, '新版本提醒默认必须开启');
  assert.equal(store.update({ updateConfig: { notifyOnNewVersion: false } }).updateConfig.notifyOnNewVersion, false);
  assert.equal(store.update({ updateConfig: { dismissedVersion: '3.26.0' } }).updateConfig.dismissedVersion, '3.26.0');

  // 6. 前端更新横幅与设置页渲染验证
  const { UpdateNoticeBanner, LessonSettingsPage } = await loadClient();
  const shownBanner = JSON.stringify(UpdateNoticeBanner({ initialInfo: { shouldNotify: true, hasUpdate: true, currentVersion: '3.25.0', latestVersion: '3.26.0', releaseUrl: 'https://github.com/Ritual06/dsh-course-studio' } }));
  assert.ok(shownBanner.includes('发现插件新版本 v3.26.0'));
  const hiddenBanner = UpdateNoticeBanner({ initialInfo: { shouldNotify: false, hasUpdate: true, currentVersion: '3.25.0', latestVersion: '3.26.0' } });
  assert.equal(hiddenBanner, null, '关闭提醒或忽略版本后不显示更新条');

  const settingsAdv = JSON.stringify(LessonSettingsPage({
    initialSection: 'advanced',
    initialData: { values: store.reset(), meta: { version: '3.25.0', personas: BUILTIN_PERSONAS, styleDimensions: STYLE_DIMENSIONS } },
    initialPreview: { loading: false, totalTokens: 500, items: [] },
    initialUpdate: { loading: false, data: { ok: true, hasUpdate: true, currentVersion: '3.25.0', latestVersion: '3.26.0', releaseUrl: 'https://github.com/Ritual06/dsh-course-studio' }, error: '' },
  }));
  assert.ok(settingsAdv.includes('data-update-settings'), '高级设置应包含版本检测与提醒卡片');
  assert.ok(settingsAdv.includes('自动检测新版本并提醒'));
  assert.ok(settingsAdv.includes('3.26.0'));
});

// ==================== v3.26.0 外观同步与透明背景测试 ====================

test('v3.26 外观设置：默认同步 DSH 与透明背景、非法值收敛、局部更新与立即生效提示', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'studio-appearance-set-'));
  tempRoots.push(dir);
  const file = path.join(dir, 'settings.json');
  const store = createSettingsStore(file);

  // 1. 默认值：自动同步 DSH 外观 + 背景透明兼容美化插件
  const def = store.get();
  assert.deepEqual(def.appearanceConfig, { themeMode: 'sync', transparentBg: true });

  // 2. 局部更新与非法值收敛
  const afterLight = store.update({ appearanceConfig: { themeMode: 'light' } });
  assert.deepEqual(afterLight.appearanceConfig, { themeMode: 'light', transparentBg: true });
  const afterSolid = store.update({ appearanceConfig: { transparentBg: false } });
  assert.deepEqual(afterSolid.appearanceConfig, { themeMode: 'light', transparentBg: false });
  const afterBogus = store.update({ appearanceConfig: { themeMode: 'neon-pink', transparentBg: 'yes' } });
  assert.deepEqual(afterBogus.appearanceConfig, { themeMode: 'sync', transparentBg: true });

  // 3. HTTP 设置接口：保存外观后返回 immediate 立即生效提示
  const handler = createSettingsHandler(store);
  const req = {
    method: 'POST',
    async *[Symbol.asyncIterator]() {
      yield JSON.stringify({ appearanceConfig: { themeMode: 'dark', transparentBg: false } });
    },
  };
  let statusCode = 0;
  let bodyText = '';
  const res = {
    setHeader() {},
    end(chunk) { bodyText += String(chunk || ''); },
    set statusCode(code) { statusCode = code; },
    get statusCode() { return statusCode; },
  };
  await handler(req, res);
  assert.equal(statusCode, 200);
  const payload = JSON.parse(bodyText);
  assert.deepEqual(payload.values.appearanceConfig, { themeMode: 'dark', transparentBg: false });
  assert.ok(payload.effectHints.immediate.some((h) => h.includes('外观')), '外观改动应提示立即生效');
});

test('v3.26 讲义卡外观同步、浅/深色切换、透明/纯色背景与设置页外观分区渲染', async () => {
  const api = await loadClient();
  const sampleLesson = {
    eyebrow: '第 1 章 · 补测讲评',
    title: '外观同步测试',
    points: [{ title: '透明适配', text: '外层背景透明，内层卡片半透明。' }],
  };

  // 1. 默认同步 DSH 浅色 + 透明背景
  const syncLight = api.resolveAppearance({ themeMode: 'sync', transparentBg: true }, 'light');
  assert.equal(syncLight.resolvedTheme, 'light');
  assert.equal(syncLight.surface, 'transparent');
  assert.equal(syncLight.syncWithHost, true);

  // 2. 同步 DSH 深色 + 透明背景
  const syncDark = api.resolveAppearance({ themeMode: 'sync', transparentBg: true }, 'dark');
  assert.equal(syncDark.resolvedTheme, 'dark');
  assert.equal(syncDark.surface, 'transparent');
  assert.equal(syncDark.syncWithHost, true);

  // 3. 手动固定浅色/深色 + 关闭透明背景
  const manualLightSolid = api.resolveAppearance({ themeMode: 'light', transparentBg: false }, 'dark');
  assert.equal(manualLightSolid.resolvedTheme, 'light');
  assert.equal(manualLightSolid.surface, 'solid');
  assert.equal(manualLightSolid.syncWithHost, false);

  // 4. LessonCard 与 LessonFence 正确输出主题/表面属性与完整透明+浅色 CSS
  const lightTree = JSON.stringify(api.LessonCard({
    data: sampleLesson,
    appearance: { themeMode: 'sync', transparentBg: true },
    hostTheme: 'light',
  }));
  assert.ok(lightTree.includes('"data-csl-theme":"light"'));
  assert.ok(lightTree.includes('"data-csl-surface":"transparent"'));
  assert.ok(lightTree.includes('"data-csl-sync":"true"'));
  assert.ok(lightTree.includes('background:transparent'));
  assert.ok(lightTree.includes('data-csl-theme=\\"light\\"'));

  const solidDarkFence = JSON.stringify(api.LessonFence({
    streaming: true,
    appearance: { themeMode: 'dark', transparentBg: false },
    hostTheme: 'light',
  }));
  assert.ok(solidDarkFence.includes('"data-csl-theme":"dark"'));
  assert.ok(solidDarkFence.includes('"data-csl-surface":"solid"'));
  assert.ok(solidDarkFence.includes('"data-csl-sync":"false"'));

  // 5. 设置页新增「外观与主题」分区可无错渲染
  const initialData = {
    values: createSettingsStore(path.join(os.tmpdir(), 'nonexistent-v326-appearance.json')).get(),
    meta: { version: '3.26.0', personas: BUILTIN_PERSONAS, styleDimensions: STYLE_DIMENSIONS },
  };
  const renderedApp = JSON.stringify(api.LessonSettingsPage({
    initialSection: 'appearance',
    initialData,
    hostTheme: 'light',
  }));
  assert.ok(renderedApp.includes('"data-settings-panel":"appearance"'), '应渲染外观与主题分区');
  assert.ok(renderedApp.includes('data-appearance-settings'), '应包含外观设置卡片');
  assert.ok(renderedApp.includes('同步 DSH 外观'));
  assert.ok(renderedApp.includes('讲义背景透明（兼容壁纸与美化插件）'));
  assert.ok(renderedApp.includes('当前已同步 DSH 外观：浅色模式'));

  // 6. 宿主 ctx.theme 接入与 Wallpaper Engine 主题识别验证
  const body = await read(ROOT, 'src/client-body.js');
  const factory = vm.runInNewContext(`${body}\n;createPlugin`, {
    console, KATEX: katex, normalizeStudio, studioKit, parseNumericAnswer, createExperimentKit, normalizeExperiment, experimentTypes,
  });
  const reactStub = {
    createElement: (type, props, ...children) => (typeof type === 'function' ? type({ ...(props || {}), children }) : { type, props: props || {}, children }),
    useState: (initial) => [typeof initial === 'function' ? initial() : initial, () => {}],
    useRef: (initial) => ({ current: initial }),
    useEffect: () => {},
    useMemo: (f) => f(),
    useCallback: (f) => f,
    Fragment: 'fragment',
  };
  const plugin = factory(() => reactStub);
  let activeSnapshot = { active: { id: 'wallpaper-glass', colorScheme: 'dark' } };
  let themeChangeHandler = null;
  plugin.apply({
    get(name) {
      if (name === 'theme') return { getTheme: () => activeSnapshot };
      return null;
    },
    on(event, fn) {
      if (event === 'theme/change') themeChangeHandler = fn;
      return () => {};
    },
    slots: { inject() {}, register() {} },
  });
  assert.equal(plugin.testApi.detectHostTheme(), 'dark', '应识别 Wallpaper Engine 深色玻璃为 dark');
  assert.equal(plugin.testApi.detectBeautifyActive(), true, '应检测到自定义美化主题插件已接管');
  activeSnapshot = { active: { id: 'wallpaper-glass-light', colorScheme: 'light' } };
  assert.equal(plugin.testApi.detectHostTheme(), 'light', '应实时跟随浅色玻璃主题切换为 light');
  assert.equal(typeof themeChangeHandler, 'function', '应订阅 DSH theme/change 事件');
});

import {studyPolicy, limits, effort, classify, safeRange} from '../lib/study-policy.js';
import {createStudyRuntime, recallCard, mergeOverlap, reuseEvidence} from '../lib/study-runtime.js';

test('v3.27 旧设置默认开启动态思考，局部修改持久化，自定义预算与模型窗口校验', async()=>{
  const {root}=await fresh(false);
  const file=path.join(root,'settings.json');
  await fs.writeFile(file,JSON.stringify({coachAppend:'保留旧偏好'}));
  const store=createSettingsStore(file);
  const p=store.get().study;
  assert.equal(p.dynamic,true);
  assert.deepEqual(limits(p,1000000),{threshold:65536,retain:16384,summary:4096});
  assert.equal(limits({...p,mode:'host'},1000000),null);
  assert.equal(limits(p,32768,8192).threshold<24576,true);
  assert.equal(limits(p,8192,7500),null);
  store.update({study:{dynamic:false,lesson:'low',mode:'custom',threshold:30,retain:99}});
  store.update({study:{grading:'follow'}});
  const saved=createSettingsStore(file).get();
  assert.equal(saved.coachAppend,'保留旧偏好');
  assert.equal(saved.study.dynamic,false);
  assert.equal(saved.study.lesson,'low');
  assert.equal(saved.study.retain,26);
  assert.equal(saved.study.grading,'follow');
  assert.equal(saved.injections['memos-local-memory'],false);
  const {LessonSettingsPage}=await loadClient();
  const panel=JSON.stringify(LessonSettingsPage({initialSection:'memory',initialData:{values:saved}}));
  assert.match(panel,/触发阈值/);
  assert.doesNotMatch(panel,/按学习任务自动调整/);
  const depth=JSON.stringify(LessonSettingsPage({initialSection:'depth',initialData:{values:saved}}));
  assert.match(depth,/自动思考深度/);
  assert.match(depth,/按学习任务自动调整/);
  assert.doesNotMatch(depth,/各类任务的思考深度/);
  const auto=JSON.stringify(LessonSettingsPage({initialSection:'depth',initialData:{values:{...saved,study:p}}}));
  assert.match(auto,/各类任务的思考深度/);
  assert.match(auto,/复杂出题/);
  assert.doesNotMatch(auto,/触发阈值/);
});

const modelInfo={context:{contextWindow:1000000},reasoning:{efforts:['high','low','medium'].map(id=>({id}))}};
test('v3.27 分类、显式指定与不支持的档位',async()=>{
  for(const [text,task] of Object.entries({'继续':'simple','解释原理':'lesson','整理讲义':'summary','出题':'quiz','出综合题':'challenge',
    '公式推导':'proof','算法分析':'code','补测答案':'grading','跨章节综合分析':'synthesis','随意发挥':'follow'}))
    assert.equal(classify(text),task);
  assert.equal(effort(studyPolicy(),'用高强度思考讲解原理',null,modelInfo),'high');
  assert.equal(effort(studyPolicy(),'继续',null,{}),undefined);
  assert.equal(effort(studyPolicy(),'继续',null,{reasoning:{efforts:[{id:'high'}]}}),undefined);
  assert.equal(effort(studyPolicy({dynamic:false}),'继续',null,modelInfo),undefined);
  assert.equal(effort(studyPolicy(),'继续','submit',modelInfo),'high');
});

function fixtureStudy() {
  const route={provider:'fixture',model:'example'}, signal=new AbortController().signal;
  const text=t=>({type:'text',text:t});
  const events=[{type:'system/message'}, {type:'user/message'},
    {type:'assistant/message',data:{turn:1,message:{content:[text('```enhance-lesson\n{"title":"图解"}\n```')]}}},
    {type:'user/message'},{type:'assistant/message',data:{turn:2,message:{content:[text('已学完')]}}}];
  const nodes=events.map((_,seq)=>({seq,tokens:[500,1500,52000,3000,17000][seq]}));
  const measure={nodes,totalTokens:74000};
  const session={id:'one',seq:5,surface:{nodes:nodes.map(x=>x.seq)},eventAt:i=>events[i],requestHeader:()=>({config:route})};
  const request=Object.freeze({...route,signal,sessionId:session.id,tools:[{name:'course_tutor'}],reasoningEffort:'high'});
  const settings={study:{}},runtime=createStudyRuntime({get:()=>settings});
  const sent=[],ranges=[];
  const services={
    tokenMeter:{measure:()=>measure},
    llm:{resolveModelInfo:async()=>modelInfo,stream:r=>runtime.stream(r,()=>sent.push(r))},
    compaction:{async compactRegion(start,end){
      ranges.push([start,end]);
      services.llm.stream({...request,purpose:'compaction',messages:[{role:'user',content:[text('compact')]}]});
    }},
  };
  const payload={agent:{session,ctx:{get:k=>services[k]}},turn:3,step:1,signal,modelSelection:route,
    messages:[{role:'user',source:{kind:'user'},content:[text('继续')]}]};
  return {runtime,payload,services,settings,session,events,measure,request,ranges,sent};
}

test('v3.27 完整轮次压缩、原卡回读、请求隔离与关闭后原样透传',async()=>{
  const {runtime,payload,services,settings,session,request,ranges,sent}=fixtureStudy();
  await runtime.before(payload);
  assert.deepEqual(ranges,[[1,2]]);
  const guide=sent[0].messages.at(-1).content.at(-1).text;
  const id=guide.match(/2-0-[0-9a-f]{16}/)[0];
  assert.match(recallCard(session,id).raw,/图解/);
  assert.ok(recallCard({...session,id:'other'},id).error);
  services.llm.stream(request);
  assert.equal(sent.length,2);
  assert.equal(sent[1].reasoningEffort,'low');
  assert.equal(request.reasoningEffort,'high');
  for(const patch of [{sessionId:'other'},{signal:new AbortController().signal},{purpose:'title'},{tools:[]},{model:'another'}]){
    const other={...request,...patch}; services.llm.stream(other); assert.equal(sent.at(-1),other);
  }
  settings.study={dynamic:false,mode:'host'};
  await runtime.before(payload);
  services.llm.stream(request);
  assert.equal(sent.at(-1),request);
  assert.equal(ranges.length,1);
});

test('v3.27 不在工具步骤、未结测验或压缩失败后反复压缩',async()=>{
  const {runtime,payload,services,session,measure,events,ranges}=fixtureStudy();
  assert.equal(safeRange(session,{...measure,totalTokens:500},limits(studyPolicy(),1000000)),undefined);
  await runtime.before({...payload,step:2});
  events[2].data.message.content[0].text='{"quiz":{"questions":[]}}';
  await runtime.before(payload);
  assert.equal(ranges.length,0);
  events[2].data.message.content[0].text='讲义';
  let attempts=0;
  services.compaction.compactRegion=async()=>{attempts++;throw Error('offline')};
  await assert.rejects(runtime.before(payload),/offline/);
  await runtime.before({...payload,turn:4});
  assert.equal(attempts,1);
  assert.deepEqual(session.surface.nodes,[0,1,2,3,4]);
});

test('v3.27 仅复用仍可见且完全相同的证据，重叠合并保留分页信息',async()=>{
  const shared='课件'.repeat(140),a={sourceId:'a',deck:'讲义',page:4,part:1,text:'定义'+shared};
  const b={...a,part:2,text:shared+'公式'};
  const merged=mergeOverlap({hits:[a,b],more:true});
  assert.equal(merged.consumed,2);
  assert.equal(merged.hits[0].text,'定义'+shared+'公式');
  assert.equal(mergeOverlap({hits:[a,{...b,page:5}]}).hits.length,2);
  const events=[{type:'assistant/message',data:{message:{content:[{type:'tool-call',name:'course_tutor',id:'tool1'}]}}},
    {type:'tool/result',data:{message:{toolCallId:'tool1',content:[{type:'text',text:JSON.stringify(merged)}]}}}];
  const session={surface:{nodes:[0,1]},eventAt:i=>events[i]};
  const short=reuseEvidence(merged,session);
  assert.equal(short.hits[0].previousResult,1);
  assert.ok(JSON.stringify(short).length<JSON.stringify(merged).length);
  assert.equal(reuseEvidence({hits:[b]},session).hits[0].text,b.text);
  session.surface.nodes=[];
  assert.equal(reuseEvidence(merged,session),merged);
});

test('v3.27 相同版本静态工具定义不随学习记录改变',async()=>{
  const {root}=await fresh();
  function register(){
    let tool;
    apply({effect:fn=>fn(),on:()=>()=>{},webServer:{register(){}},
      inject:(_,fn)=>fn({tools:{register:spec=>{tool=spec;}}})},{rootDir:root});
    return tool;
  }
  const tool=register(),schema=JSON.stringify(tool);
  await tool.execute({action:'status',brief:true});
  await tool.execute({action:'lesson',brief:true});
  await tool.execute({action:'preference',op:'add',rule:'先说明概念再举例',scope:'global'});
  assert.equal(JSON.stringify(register()),schema);
});


test('v3.28 模型菜单开关和输入栏只挂载在学习主会话',async()=>{
  const source=await read(ROOT,'src/client-body.js');
  const factory=vm.runInNewContext(source+'\n;createPlugin',{console,KATEX:katex,parseNumericAnswer,createExperimentKit,normalizeExperiment,experimentTypes});
  const slots=new Map();
  const react={
    createElement:(type,props,...children)=>typeof type==='function'?type({...props,children}):{type,props,children},
    useState:v=>[v,()=>{}],useRef:v=>({current:v}),useEffect(){},useLayoutEffect(){},useId:()=>'depth',
  };
  const plugin=factory(name=>name==='react'?react:{Switch:props=>({nativeSwitch:props.label})});
  plugin.apply({slots:{inject:(_,fn)=>fn(),register:(spec,fn)=>slots.set(spec.name,fn)}});
  const props=(preset,origin)=>({sessionId:'s',useProjection:()=>preset,useSessions:f=>f({byId:{s:{origin}}})});
  for (const key of ['conversation.input.overlay','conversation.input.model.options']) {
    const render=slots.get(key);
    assert.equal(render(props('standard')),null);
    assert.equal(render(props('image-enhancement','subagent')),null);
    const control=render(props('image-enhancement'));
    if (key.endsWith('options')) assert.match(JSON.stringify(control),/"nativeSwitch":"自动思考深度"/);
    else assert.equal(control.props.hidden,true);
  }
});

test('侧边伴学追问：设置默认值、边界收敛、局部保存与首次指引状态', async () => {
  const { root } = await fresh();
  const store = createSettingsStore(path.join(root, 'settings.json'));
  const init = store.get();
  assert.equal(init.sideChatConfig.enabled, true);
  assert.equal(init.sideChatConfig.contextBudget, 'balanced');
  assert.equal(init.sideChatConfig.reasoningMode, 'auto');
  assert.equal(init.sideChatConfig.allowVisualTools, true);
  assert.equal(init.sideChatConfig.maxHistoryTurns, 6);
  assert.equal(init.sideChatConfig.onboardingSeen, false);

  const clamped = store.update({
    sideChatConfig: {
      contextBudget: 'invalid_mode',
      reasoningMode: 'ultra',
      maxHistoryTurns: 99,
      onboardingSeen: true,
    },
  });
  assert.equal(clamped.sideChatConfig.contextBudget, 'balanced');
  assert.equal(clamped.sideChatConfig.reasoningMode, 'auto');
  assert.equal(clamped.sideChatConfig.maxHistoryTurns, 12);
  assert.equal(clamped.sideChatConfig.onboardingSeen, true);

  // 局部更新不丢失其它配置
  const handler = createSettingsHandler(store);
  const req = { method: 'POST', async *[Symbol.asyncIterator]() { yield JSON.stringify({ sideChatConfig: { contextBudget: 'economy' } }); } };
  let body = '';
  const res = { statusCode: 0, headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(s) { body = s; } };
  await handler(req, res);
  assert.equal(res.statusCode, 200);
  const parsed = JSON.parse(body);
  assert.equal(parsed.values.sideChatConfig.contextBudget, 'economy');
  assert.equal(parsed.values.sideChatConfig.onboardingSeen, true);
  assert.ok(parsed.effectHints.immediate.some((h) => h.includes('侧边伴学追问')));
});

test('侧边伴学追问：主对话精简上下文提取、enhance-lesson 蒸馏与 Token 预算控制', async () => {
  const { svc } = await fresh();
  const hugeLesson = {
    version: 2,
    title: '抢占式优先级调度',
    thesis: '高优先级任务到达时立刻抢占 CPU，但仍受截止时间与切换开销制约。',
    formula: { expr: 'T_{\\text{wait}} = t_{\\text{start}} - t_{\\text{arrive}}', note: '等待时间公式' },
    points: [
      {
        title: '抢占与非抢占对比',
        text: '单核场景下，A 先运行 8ms，B 第 2ms 到达需 3ms。' + '详细背景铺垫。'.repeat(60),
        visual: { type: 'plot', samples: Array.from({ length: 200 }, (_, i) => [i, i * i]) },
        conclusion: '抢占让 B 在 5ms 完成，非抢占需等到 11ms。',
      },
    ],
    trap: { title: '优先级反转', text: '低优先级持锁可能阻塞高优先级任务。' },
  };
  const rawFence = '```enhance-lesson\n' + JSON.stringify(hugeLesson) + '\n```';
  const distilled = distillLessonCard(JSON.stringify(hugeLesson), '2-0-abcdef0123456789');
  assert.match(distilled, /\[讲义卡:2-0-abcdef0123456789\]/);
  assert.match(distilled, /抢占式优先级调度/);
  assert.match(distilled, /抢占让 B 在 5ms 完成/);
  assert.ok(distilled.length < rawFence.length / 4, '蒸馏后应大幅缩减原始 JSON 体积');

  const events = [
    { seq: 1, type: 'user/message', data: { message: { role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: '请讲讲抢占式调度' }] } } },
    { seq: 2, type: 'assistant/message', data: { message: { role: 'assistant', content: [{ type: 'text', text: rawFence }] } } },
    { seq: 3, type: 'user/message', data: { message: { role: 'user', source: { kind: 'plugin:memos' }, content: [{ type: 'text', text: '<memos_context>无关旧记忆</memos_context>' }] } } },
  ];
  const rootCtx = {
    get(name) {
      if (name === 'sessions') return { get: (id) => (id === 'main-1' ? { snapshotEvents: () => events } : undefined) };
      return undefined;
    },
  };
  const anchor = {
    cardTitle: '抢占式优先级调度',
    sectionType: 'point',
    sectionTitle: '抢占与非抢占对比',
    selectedText: '抢占让 B 在 5ms 完成',
  };

  const focused = await extractMainContext({ rootCtx, sessionId: 'main-1', tutor: svc, anchor, budgetMode: 'economy', contextMode: 'focused' });
  assert.match(focused.digest, /学生正在查看的位置/);
  assert.match(focused.digest, /抢占让 B 在 5ms 完成/);
  assert.match(focused.digest, /种子章/);
  assert.doesNotMatch(focused.digest, /无关旧记忆/, '必须跳过非用户输入注入');
  assert.ok(focused.estimatedTokens <= focused.maxTokens + 80, '上下文 Token 应受预算约束');

  const anchorOnly = await extractMainContext({ rootCtx, sessionId: 'main-1', tutor: svc, anchor, budgetMode: 'economy', contextMode: 'anchor_only' });
  assert.match(anchorOnly.digest, /抢占让 B 在 5ms 完成/);
  assert.doesNotMatch(anchorOnly.digest, /主对话近期精简上下文/, '仅当前选段模式不应拉取主对话历史');
  assert.ok(anchorOnly.estimatedTokens < focused.estimatedTokens);
});

test('侧边伴学追问：导师性格继承、模型路由、推理档位与前缀缓存防膨胀', async () => {
  const sys = buildSideSystemPrompt({
    personaId: 'humorous',
    style: { warmth: 'more', detail: 'less' },
    learnedPreferences: [{ id: 'p1', scope: 'global', rule: '先给生活例子再写公式' }],
    coachAppend: '每次最后附一句记忆口诀',
  }, { allowVisualTools: true });
  assert.match(sys, /幽默风趣/);
  assert.match(sys, /先给生活例子再写公式/);
  assert.match(sys, /每次最后附一句记忆口诀/);
  assert.match(sys, /side_visualize/);

  const route = resolveSessionModelFromEvents([
    { type: 'request/header', data: { header: { config: { provider: 'deepseek', model: 'deepseek-chat', reasoningEffort: 'high' }, adapterDefaults: { reasoningEffort: true } } } },
    { type: 'model/selection', data: { provider: 'openai', model: 'gpt-5', reasoningEffort: 'medium' } },
  ]);
  assert.deepEqual(route, { provider: 'openai', model: 'gpt-5', reasoningEffort: 'medium' });

  // 非推理模型不得发送 reasoningEffort
  const noReasonLlm = { resolveModelInfo: async () => ({ reasoning: { efforts: [] } }) };
  assert.equal(await resolveSideEffort(noReasonLlm, route, { question: '这个词什么意思', reasoningMode: 'auto' }), undefined);

  // 推理模型按问题类型轻量选档
  const reasonLlm = { resolveModelInfo: async () => ({ reasoning: { efforts: [{ id: 'low' }, { id: 'medium' }, { id: 'high' }] } }) };
  assert.equal(await resolveSideEffort(reasonLlm, route, { question: '这个符号什么意思', reasoningMode: 'auto' }), 'low');
  assert.equal(await resolveSideEffort(reasonLlm, route, { question: '请推导这个积分公式', reasoningMode: 'auto' }), 'medium');
  assert.equal(await resolveSideEffort(reasonLlm, route, { question: '继续', reasoningMode: 'follow' }), 'medium');

  // 历史滑窗与 enhance-lesson JSON 折叠
  const longHistory = [];
  for (let i = 0; i < 8; i++) {
    longHistory.push({ role: 'user', text: '问题' + i });
    longHistory.push({
      role: 'assistant',
      text: '解释' + i + '\n```enhance-lesson\n{"title":"超大卡片","points":[' + '"x",'.repeat(50) + '"y"]}\n```',
      visualCards: [{ title: '图解' + i }],
    });
  }
  const prep = prepareSideMessages({
    history: longHistory,
    question: '那边界情况呢？',
    pinnedContext: '固定主对话前缀',
    anchorDelta: '聚焦位置：边界条件',
    maxHistoryTurns: 4,
  });
  assert.equal(prep.trimmedCount, 8);
  assert.match(prep.messages[0].content[0].text, /固定主对话前缀/);
  assert.match(prep.messages.at(-1).content[0].text, /聚焦位置：边界条件/);
  assert.doesNotMatch(JSON.stringify(prep.messages), /超大卡片/, '历史里的巨型 JSON 讲义卡必须被折叠');
});

test('侧边伴学追问：流式可视化工具调用（side_visualize）、只读检索与 HTTP 路由', async () => {
  const { root, svc } = await fresh();
  const store = createSettingsStore(path.join(root, 'settings.json'));
  store.update({ personaId: 'rigorous', coachAppend: '务必注明前提条件' });

  // 拒绝非法写入动作和过大图解
  const badWrite = await executeSideTool('course_lookup', { action: 'submit' }, { tutor: svc });
  assert.equal(badWrite.ok, false);
  assert.match(badWrite.result.error, /只读/);
  assert.ok(normalizeSideVisualCard({ title: 'x', visual: { type: 'bad_type' } }).error);

  let stepCalls = 0;
  const seenRequests = [];
  const mockLlm = {
    resolveModelInfo: async () => ({ reasoning: { efforts: [{ id: 'low' }, { id: 'medium' }] } }),
    async *stream(opts) {
      seenRequests.push(opts);
      stepCalls += 1;
      if (stepCalls === 1) {
        yield {
          type: 'tool-call',
          id: 'tc-vis-1',
          name: 'side_visualize',
          arguments: {
            title: '抢占与非抢占时间对照',
            accent: 'teal',
            visual: { type: 'compare', columns: ['策略', 'B 完成'], rows: [['抢占', '5 ms'], ['非抢占', '11 ms']] },
            conclusion: '抢占式可将高优先级任务响应缩短至 5 ms。',
          },
        };
        yield { type: 'usage', inputTokens: 620, outputTokens: 110, cacheReadTokens: 400 };
        yield { type: 'finish', reason: 'tool-calls' };
      } else {
        yield { type: 'text-delta', delta: '看上方对照表：' };
        yield { type: 'text-delta', delta: '因为 B 优先级更高，在第 2 ms 直接抢占 CPU。' };
        yield { type: 'usage', inputTokens: 780, outputTokens: 60, cacheReadTokens: 620 };
        yield { type: 'finish', reason: 'stop' };
      }
    },
  };

  const rootCtx = {
    get(name) {
      if (name === 'llm') return mockLlm;
      if (name === 'agentDefaultModel') return { currentSelection: () => ({ provider: 'deepseek', model: 'deepseek-chat' }) };
      if (name === 'sessions') return { get: () => undefined };
      return undefined;
    },
  };

  const emitted = [];
  const result = await runSideChatTurn({
    rootCtx,
    settingsStore: store,
    tutor: svc,
    sessionId: 'sess-demo',
    question: '能画个表对比一下抢占和非抢占吗？',
    anchor: { cardTitle: '调度基础', sectionTitle: '抢占调度' },
    emit: (ev, data) => emitted.push({ ev, data }),
  });

  assert.equal(stepCalls, 2);
  assert.match(seenRequests[0].system, /严谨教授/);
  assert.match(seenRequests[0].system, /务必注明前提条件/);
  assert.equal(result.visualCards.length, 1);
  assert.equal(result.visualCards[0].title, '抢占与非抢占时间对照');
  assert.match(result.text, /第 2 ms 直接抢占 CPU/);
  assert.equal(result.usage.cacheReadTokens, 1020);
  assert.ok(emitted.some((e) => e.ev === 'tool_result' && e.data.visualCard?.title === '抢占与非抢占时间对照'));

  // HTTP handlers: /context, /stream, /note
  const handlers = createSideChatHandlers({ rootCtx, settingsStore: store, tutor: svc });
  let ctxOut = '';
  await handlers.contextHandler(
    { method: 'POST', async *[Symbol.asyncIterator]() { yield JSON.stringify({ sessionId: 'sess-demo', anchor: { cardTitle: '调度基础' } }); } },
    { statusCode: 0, setHeader() {}, end(s) { ctxOut = s; } },
  );
  const ctxJson = JSON.parse(ctxOut);
  assert.equal(ctxJson.ok, true);
  assert.equal(ctxJson.personaName, '严谨教授');

  store.update({sideChatConfig:{personaId:'deskmate'}});
  await handlers.contextHandler(
    { method:'POST', async *[Symbol.asyncIterator]() { yield '{"sessionId":"sess-demo"}'; } },
    { setHeader() {}, end(s) { ctxOut = s; } },
  );
  assert.equal(JSON.parse(ctxOut).personaName, '学霸同桌');
  let sseOut = '';
  stepCalls = 0;
  await handlers.streamHandler(
    { method: 'POST', once() {}, off() {}, async *[Symbol.asyncIterator]() { yield JSON.stringify({ sessionId: 'sess-demo', question: '再对比一次' }); } },
    { statusCode: 0, writableEnded: false, destroyed: false, setHeader() {}, flushHeaders() {}, once() {}, off() {}, write(c) { sseOut += c; }, end() { this.writableEnded = true; } },
  );
  assert.match(sseOut, /event: meta/);
  assert.match(sseOut, /"personaName":"学霸同桌"/);
  assert.match(sseOut, /event: tool_result/);
  assert.match(sseOut, /event: done/);

  let noteOut = '';
  await handlers.noteHandler(
    { method: 'POST', async *[Symbol.asyncIterator]() { yield JSON.stringify({ content: '侧边追问：抢占式调度何时切换' }); } },
    { statusCode: 0, setHeader() {}, end(s) { noteOut = s; } },
  );
  assert.equal(JSON.parse(noteOut).ok, true);
  const qFile = await fs.readFile(path.join(root, 'memory', 'questions.md'), 'utf8');
  assert.match(qFile, /抢占式调度何时切换/);
});

test('伴读原生侧边对话：宿主重命名路由、缓存友好的伴读提示、只读门禁与轻量推理档位', async () => {
  const { root, svc } = await fresh();
  const store = createSettingsStore(path.join(root, 'settings.json'));

  // 1. /rename 路由调用 sessionTitle.rename 固定名称为「伴读」
  let renamedTo = null;
  const fakeSession = { id: 'side-1', origin: 'side' };
  const handlers = createSideChatHandlers({
    rootCtx: {
      get(k) {
        if (k === 'sessions') return { get: (id) => (id === 'side-1' ? fakeSession : undefined) };
        if (k === 'sessionTitle') return { rename: (s, t) => { renamedTo = { id: s.id, title: t }; return { title: t }; } };
        return undefined;
      },
    },
    settingsStore: store,
    tutor: svc,
  });
  let renOut = '';
  await handlers.renameHandler(
    { method: 'POST', async *[Symbol.asyncIterator]() { yield JSON.stringify({ sessionId: 'side-1', title: '伴读' }); } },
    { statusCode: 0, setHeader() {}, end(s) { renOut = s; } },
  );
  assert.equal(JSON.parse(renOut).ok, true);
  assert.deepEqual(renamedTo, { id: 'side-1', title: '伴读' });

  // 2. runtime-v32 对学习模式的 origin='side' 伴读会话仅注入 systemPrompt.section（绝不改写用户消息气泡）、解除死板模板、拒绝写操作并开放 help 查手册
  const guards = [];
  const sections = [];
  let preStepHook = null;
  let registeredTool = null;
  const createdListeners = [];
  const rootStub = {
    get(k) {
      if (k === 'agentPresets') return { composedPreset: () => 'image-enhancement' };
      return undefined;
    },
    on(ev, fn) {
      if (ev === 'agent/created') createdListeners.push(fn);
      return () => {};
    },
  };
  apply({
    [Symbol.for('cordis.root')]: rootStub,
    effect: (fn) => fn(),
    webServer: { register: () => () => {} },
    inject: (_deps, fn) => fn({ tools: { register: (t) => { registeredTool = t; } }, webServer: { register: () => () => {} } }),
  }, { rootDir: root });

  const sideAgent = {
    session: { id: 'side-2', origin: 'side', header: { origin: 'side' } },
    ctx: {
      get: (k) => (k === 'systemPrompt' ? { section: (s) => sections.push(s), context() {}, getContextOrder: () => 0 } : undefined),
      on(ev, fn) { if (ev === 'agent/pre-step') preStepHook = fn; },
      tools: {
        names: () => ({ restrictable: new Set(TUTOR_TOOL_ALLOWLIST) }),
        restrict() {},
        guard(fn) { guards.push(fn); },
      },
    },
  };
  for (const fn of createdListeners) fn({ agent: sideAgent });
  assert.ok(preStepHook, '应挂载 pre-step 钩子');
  const sideSection = sections.find((s) => s.name === 'course-studio/side-companion');
  assert.ok(sideSection, '伴读规则应写在系统提示词 section，不污染用户消息');
  assert.equal(sideSection.order, 999);
  const sideSectionText = typeof sideSection.text === 'function' ? sideSection.text() : sideSection.text;
  assert.match(sideSectionText, /禁止套讲义卡片模板/);
  assert.match(sideSectionText, /compact/);

  const rawUserMsg = { role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: '这里没懂' }] };
  const decision = await preStepHook(
    { agent: sideAgent, signal: new AbortController().signal },
    async () => ({ kind: 'enter', messages: [rawUserMsg] }),
  );
  assert.deepEqual(decision.messages, [rawUserMsg], '用户发出的消息必须原样保留，不能夹带任何尖括号标签');
  assert.match(guards[0]({ name: 'course_tutor', arguments: { action: 'submit' } }), /伴读/);
  assert.match(guards[0]({ name: 'course_tutor', arguments: { action: 'next' } }), /伴读/);
  assert.equal(guards[0]({ name: 'course_tutor', arguments: { action: 'search' } }), undefined);
  assert.equal(guards[0]({ name: 'course_tutor', arguments: { action: 'help' } }), undefined);

  // 3. 使用手册按需查询：平常不进入系统提示词，用户问用法时用 action='help' 精准检索
  const coachText = await read(ROOT, 'prompts/coach.md');
  assert.doesNotMatch(coachText, /# 学习模式（DSH Course Studio）使用手册/, '手册正文不得常驻提示词浪费 Token');
  // 伴读人设组装跳过讲义术语标红和蓝色副标题追问；stripMainCardMandate 清除主对话 enhance-lesson 强制要求
  const sidePersonaPrompt = assembleTutorPrompt({ personaId: 'humorous', highlightKeys: true, pointSubtitle: true }, { isSide: true });
  assert.match(sidePersonaPrompt, /幽默风趣/);
  assert.doesNotMatch(sidePersonaPrompt, /points\[\]\.subtitle|小节标题/);
  const { stripMainCardMandate } = await import('../lib/study-runtime.js');
  const cleanedSideSys = stripMainCardMandate(coachText + '\n\n' + sideSectionText);
  assert.doesNotMatch(cleanedSideSys, /一律只发一个标为 `enhance-lesson`/, '伴读请求不得再含主对话强制卡片规则');
  assert.match(cleanedSideSys, /禁止套讲义卡片模板/);
  const guideMatched = await registeredTool.execute({ action: 'help', query: '伴读' });
  assert.equal(guideMatched.ok, true);
  assert.equal(guideMatched.mode, 'matched');
  assert.match(guideMatched.manual, /右上角工具栏的「伴读」按钮/);
  const guideFull = await lookupUserGuide(ROOT, { fullEvidence: true });
  assert.equal(guideFull.ok, true);
  assert.match(guideFull.manual, /省 Token/);

  // The host invokes this same synchronous section again after switching courses.
  const coach = sections.find(s => s.name === 'course-studio/coach');
  const file = path.join(root, 'content', 'course.json');
  await fs.mkdir(path.dirname(file), {recursive:true});
  await fs.writeFile(file, JSON.stringify({id:'A',title:'数学',chapters:[]}));
  await registeredTool.execute({action:'preference',op:'add',scope:'course',rule:'每次先画数学坐标轴'});
  assert.match(coach.text(), /每次先画数学坐标轴/);
  await fs.writeFile(file, JSON.stringify({id:'B',title:'物理',chapters:[]}));
  assert.doesNotMatch(coach.text(), /每次先画数学坐标轴/);
});

test('伴读原生侧边对话：无主对话追问按钮、无聚焦显示、默认首条欢迎语、自动弹出且非学习模式不显示', async () => {
  const api = await loadClient();
  const lessonData = {
    version: 2,
    title: '线程与并发',
    subtitle: '进程和线程的区别',
    thesis: '进程是资源分配单位，线程是调度执行单位。',
    formula: { label: '加速比', expr: 'S = \\frac{1}{(1-p) + p/N}', note: 'Amdahl 定律' },
    points: [{ title: '共享与私有资源', text: '同进程线程共享地址空间，各自独立栈。', conclusion: '切换线程无需换页表。' }],
    trap: { title: '共享栈误区', text: '线程栈彼此独立，不共享局部变量。' },
  };

  // 1. 主对话讲义卡彻底无追问按钮、无「看讲解卡住了」引导框、无聚焦条；单节卡片不显示 01 编号
  const card = api.LessonCard({ data: lessonData });
  const cardJson = JSON.stringify(card);
  assert.doesNotMatch(cardJson, /侧边追问|追问公式|追问此题|data-side-ask-trigger|data-side-onboarding|看讲解卡住了/);
  assert.doesNotMatch(cardJson, /"className":"csl-point-index"/, '只有一节时不应死板地编号 01');

  // 1b. 伴读纯图解精简块：无「学习模式」大标题模板、直接渲染图解
  const compactVisCard = api.LessonCard({
    data: { version: 2, compact: true, visual: { type: 'compare', columns: ['方案', '调度权'], rows: [['用户级', '应用'], ['混合', '应用+内核']] } },
  });
  const compactVisJson = JSON.stringify(compactVisCard);
  assert.match(compactVisJson, /is-compact-visual/);
  assert.doesNotMatch(compactVisJson, /"className":"csl-hero"|本节讲解/);
  assert.match(compactVisJson, /应用\+内核/);

  // 2. 名称为「伴读」，默认首条欢迎消息文案准确
  assert.equal(api.COMPANION_TITLE, '伴读');
  assert.equal(api.COMPANION_GREETING, '嗨~我是你的伴读，有什么问题可以随时在这询问我哦~');

  // 3. CompanionSlot 门控：非学习模式与子代理返回 null；学习主会话自动弹出；伴读侧会话挂载欢迎语
  const mkProps = (preset, origin) => ({
    sessionId: 's-1',
    useProjection: () => preset,
    useSessions: (sel) => sel({ byId: { 's-1': { id: 's-1', origin, projectionValues: { agentPreset: preset } } } }),
  });
  assert.equal(api.CompanionSlot(mkProps('standard')), null);
  assert.equal(api.CompanionSlot(mkProps('standard', 'side')), null);
  assert.equal(api.CompanionSlot(mkProps('image-enhancement', 'subagent')), null);
  const mainSlot = api.CompanionSlot(mkProps('image-enhancement'));
  assert.equal(mainSlot.props['data-course-companion-auto'], 's-1');
  const sideSlot = api.CompanionSlot(mkProps('image-enhancement', 'side'));
  assert.equal(sideSlot.props['data-greeting-text'], '嗨~我是你的伴读，有什么问题可以随时在这询问我哦~');

  // 4. 设置页显示精简的「伴读（原生侧边对话）」配置，不含已移除的旧文本框/引导按钮
  const setPage = api.LessonSettingsPage({
    initialSection: 'teaching',
    initialData: { values: { sideChatConfig: { enabled: true, reasoningMode: 'auto' } }, meta: {} },
  });
  const setJson = JSON.stringify(setPage);
  assert.match(setJson, /伴读（原生侧边对话）/);
  assert.match(setJson, /进入学习模式自动弹出伴读/);
  assert.doesNotMatch(setJson, /重新显示指引/);

  // 5. 自动弹出：学习模式 fork 并重命名为「伴读」打开 DSH 原生侧边对话；非学习模式绝不触发；不注册全局 guide 卡片
  const body = await read(ROOT, 'src/client-body.js');
  const factory = vm.runInNewContext(`${body}\n;createPlugin`, { console, KATEX: katex, normalizeStudio, studioKit, parseNumericAnswer, createExperimentKit, normalizeExperiment, experimentTypes });
  const react = {
    createElement: (type, props, ...children) => (typeof type === 'function' ? type({ ...(props || {}), children }) : { type, props: props || {}, children }),
    useState: (v) => [typeof v === 'function' ? v() : v, () => {}],
    useRef: (v) => ({ current: v }),
    useEffect: () => {},
    useMemo: (f) => f(),
    useCallback: (f) => f,
    Fragment: 'fragment',
  };
  const plugin = factory(() => react);
  const registeredTabs = [];
  const openedResources = [];
  const renamed = [];
  const forkedCalls = [];
  const sessionsById = {
    'std-1': { id: 'std-1', displayTitle: '普通对话', projectionValues: { agentPreset: 'standard' } },
    'learn-1': { id: 'learn-1', displayTitle: '操作系统', projectionValues: { agentPreset: 'image-enhancement' } },
    'learn-2': { id: 'learn-2', displayTitle: '计算机视觉', projectionValues: { agentPreset: 'image-enhancement' } },
    'side-existing': { id: 'side-existing', displayTitle: '伴读', origin: 'side', parentId: 'learn-2', projectionValues: { agentPreset: 'image-enhancement' } },
  };
  const fakeCtx = {
    get(k) {
      if (k === 'sidebarRight') {
        return {
          mounted: { getSnapshot: () => 'learn-1' },
          openTabs: { getSnapshot: () => [] },
          openResourceIn: (main, addr) => openedResources.push({ main, addr }),
        };
      }
      if (k === 'sidebarRightTabs') {
        return {
          get: (kind) => (kind === 'sidechat' ? { id: '@deepseek-ai/dsh-client-ui-sidechat' } : undefined),
          register: (def) => { registeredTabs.push(def); return () => {}; },
        };
      }
      if (k === 'resources') return { register: () => () => {} };
      if (k === 'sessions') {
        return {
          list: { getSnapshot: () => ({ byId: sessionsById }) },
          fork: async (opts) => {
            forkedCalls.push(opts);
            const id = 'side-new-1';
            opts.onCreated?.(id);
            sessionsById[id] = { id, displayTitle: '操作系统 2', origin: 'side', parentId: opts.sessionId };
            return id;
          },
          binding: (id) => ({ session: { rename: async (title) => { renamed.push({ id, title }); sessionsById[id].displayTitle = title; } } }),
        };
      }
      return undefined;
    },
    inject(_deps, fn) { return fn(fakeCtx); },
    slots: { inject: (_, fn) => fn(), register: () => () => {} },
  };
  plugin.apply(fakeCtx);
  // 确保降级标签绝不注册 guide（否则非学习模式右侧栏开始页会出现伴读）
  assert.ok(registeredTabs.every((t) => !t.guide), '绝不可注册全局 guide 卡片，避免非学习模式露出伴读');

  // 非学习模式：绝不弹出、绝不 fork
  const nonLearnRes = await plugin.testApi.ensureCompanionOpen('std-1');
  assert.equal(nonLearnRes.ok, false);
  assert.equal(nonLearnRes.reason, 'not-learning-mode');
  assert.equal(forkedCalls.length, 0);
  assert.equal(openedResources.length, 0);

  // 学习模式首次自动弹出：fork 原生 side 会话 -> 重命名为「伴读」-> 打开原生 sidechat 资源
  const learnRes = await plugin.testApi.ensureCompanionOpen('learn-1');
  assert.equal(learnRes.ok, true);
  assert.equal(learnRes.childId, 'side-new-1');
  assert.deepEqual(renamed, [{ id: 'side-new-1', title: '伴读' }]);
  assert.deepEqual(openedResources[0], { main: 'learn-1', addr: 'dsh-resource://sidechat/session/side-new-1' });

  // 已有「伴读」子会话时直接复用，不重复 fork
  const reuseRes = await plugin.testApi.ensureCompanionOpen('learn-2');
  assert.equal(reuseRes.ok, true);
  assert.equal(reuseRes.reused, true);
  assert.equal(reuseRes.childId, 'side-existing');
  assert.equal(forkedCalls.length, 1);
  assert.deepEqual(openedResources[1], { main: 'learn-2', addr: 'dsh-resource://sidechat/session/side-existing' });

  // 6. 关闭伴读后通过主会话顶栏「伴读」按钮可强制重新打开；非学习模式/侧会话不渲染此按钮
  const hdrNonLearn = plugin.testApi.CompanionHeaderButton({ sessionId: 'std-1', preset: 'standard', listed: sessionsById['std-1'] });
  assert.equal(hdrNonLearn, null);
  const hdrSide = plugin.testApi.CompanionHeaderButton({ sessionId: 'side-existing', preset: 'image-enhancement', listed: sessionsById['side-existing'] });
  assert.equal(hdrSide, null);
  const hdrLearn = plugin.testApi.CompanionHeaderButton({ sessionId: 'learn-2', preset: 'image-enhancement', listed: sessionsById['learn-2'] });
  assert.match(JSON.stringify(hdrLearn), /"data-course-companion-reopen":"learn-2"/);
  assert.match(JSON.stringify(hdrLearn), /"伴读"/);
  // 模拟点 × 关闭后再次点击顶栏按钮（force: true），应重新打开同一个伴读会话
  const reopenRes = await plugin.testApi.ensureCompanionOpen('learn-2', { force: true });
  assert.equal(reopenRes.ok, true);
  assert.equal(reopenRes.childId, 'side-existing');
  assert.equal(openedResources.length, 3);

  sessionsById['learn-3']={...sessionsById['learn-1'],id:'learn-3'};
  sessionsById.notes={id:'notes',origin:'side',parentId:'learn-3',displayTitle:'私人笔记'};
  const api3=plugin.testApi;
  api3.setSideChatConfig({enabled:false});
  assert.equal((await api3.ensureCompanionOpen('learn-3')).reason,'disabled');
  assert.ok(api3.CompanionHeaderButton({sessionId:'learn-3',listed:sessionsById['learn-3']}));
  const manual = () => api3.ensureCompanionOpen('learn-3',{force:true});
  const [one,two] = await Promise.all([manual(),manual()]);
  assert.ok(one.ok && two.ok);
  assert.equal(one.childId,two.childId);
  assert.equal(forkedCalls.length,2);
  assert.equal(openedResources.length,4);
  assert.equal(sessionsById.notes.displayTitle,'私人笔记');
  assert.notEqual(one.childId,'notes');
  sessionsById[one.childId].displayTitle='我的伴读';
  assert.equal((await manual()).childId,one.childId);
  assert.equal(sessionsById[one.childId].displayTitle,'我的伴读');
  assert.equal(forkedCalls.length,2);

  // 7. 视觉隐藏继承的历史消息与分隔线，但绝不隐藏欢迎语、新追问消息或输入框
  const makeEl = (tag, attrs = {}) => {
    const map = new Map(Object.entries(attrs));
    return {
      nodeType: 1, tagName: tag, parentElement: null, previousElementSibling: null, nextElementSibling: null,
      setAttribute(k, v) { map.set(k, v); }, getAttribute(k) { return map.get(k); },
      hasAttribute(k) { return map.has(k); }, contains(x) { return x === this; },
      querySelector() { return null; },
    };
  };
  const turn1 = makeEl('DIV');
  const turn2 = makeEl('DIV');
  const divider = makeEl('DIV');
  const greet = makeEl('DIV', { 'data-course-companion-greeting': 'side-1' });
  const newMsg = makeEl('DIV');
  const composer = makeEl('DIV', { 'data-composer-card': '' });
  const list = makeEl('DIV');
  const root = makeEl('DIV');
  root.querySelector = (sel) => (sel === '[data-composer-card]' ? composer : null);
  const siblings = [turn1, turn2, divider, greet, newMsg];
  siblings.forEach((el, idx) => {
    el.parentElement = list;
    el.previousElementSibling = idx > 0 ? siblings[idx - 1] : null;
    el.nextElementSibling = idx < siblings.length - 1 ? siblings[idx + 1] : null;
  });
  list.parentElement = root;
  list.nextElementSibling = composer;
  composer.parentElement = root;
  composer.previousElementSibling = list;

  api.hideInheritedHistory(root, divider);
  assert.equal(turn1.getAttribute('data-course-companion-inherited'), 'true');
  assert.equal(turn2.getAttribute('data-course-companion-inherited'), 'true');
  assert.equal(divider.getAttribute('data-course-companion-inherited'), 'true');
  assert.equal(greet.getAttribute('data-course-companion-inherited'), undefined);
  assert.equal(newMsg.getAttribute('data-course-companion-inherited'), undefined);
  assert.equal(composer.getAttribute('data-course-companion-inherited'), undefined);
});

test('v4.0 动态思考深度：开始学习与工具调度步降档、派生 signal 单步兜底、绝不回退到 off/none', async () => {
  // 1. 「开始学习」与纯查询/推进工具动作归入 simple(low)，进入 lesson 立刻升为 medium，判分升为 high
  assert.equal(classify('开始学习'), 'simple');
  assert.equal(classify('开始'), 'simple');
  assert.equal(classify('帮我看一下', 'status'), 'simple');
  assert.equal(classify('帮我看一下', 'catalog'), 'simple');
  assert.equal(classify('帮我看一下', 'next'), 'simple');
  assert.equal(classify('开始学习', 'lesson'), 'lesson');
  assert.equal(classify('推导公式', 'status'), 'proof');
  assert.equal(effort(studyPolicy(), '开始学习', undefined, modelInfo), 'low');
  assert.equal(effort(studyPolicy(), '开始学习', 'next', modelInfo), 'low');
  assert.equal(effort(studyPolicy(), '开始学习', 'lesson', modelInfo), 'medium');
  assert.equal(effort(studyPolicy(), '开始学习', 'submit', modelInfo), 'high');

  // 2. 宿主为单步派生子 AbortSignal 时，单步兜底仍命中一次（同时覆盖思考深度与伴读去模板），后续无关请求绝不串用
  const route = { provider: 'qwen-plan', model: 'deepseek-v4.1-flash-1017' };
  const sideSession = { id: 'side-derived', origin: 'side', seq: 1, surface: { nodes: [] }, eventAt: () => null, requestHeader: () => ({ config: route }) };
  const sent = [];
  const runtime = createStudyRuntime({ get: () => ({ study: { dynamic: true }, sideChatConfig: { reasoningMode: 'auto' } }) });
  const offModelInfo = { context: { contextWindow: 1000000 }, reasoning: { efforts: [{ id: 'off' }, { id: 'none' }, { id: 'minimal' }, { id: 'medium' }, { id: 'high' }] } };
  const services = {
    llm: {
      resolveModelInfo: async () => offModelInfo,
      stream: (r) => runtime.stream(r, () => sent.push(r)),
    },
  };
  const turnAc = new AbortController();
  await runtime.before({
    agent: { session: sideSession, ctx: { get: (k) => services[k] } },
    turn: 1,
    step: 1,
    signal: turnAc.signal,
    modelSelection: route,
    messages: [{ role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: '这句啥意思' }] }],
  });
  const derivedReq = {
    ...route,
    signal: new AbortController().signal,
    sessionId: sideSession.id,
    tools: [{ name: 'course_tutor' }],
    reasoningEffort: 'high',
    system: '前置\n## 教学与批改输出\n必须输出 enhance-lesson\n跳章后可能要回补，所有章当前通过才结课。\n后置',
  };
  services.llm.stream(derivedReq);
  assert.equal(sent.length, 1);
  // 绝不退回 off/none，而是落到最低思考档 minimal；同时剥离主对话模板指令
  assert.equal(sent[0].reasoningEffort, 'minimal');
  assert.doesNotMatch(sent[0].system, /教学与批改输出/);
  // 单步兜底已消费，紧接着的无关新 signal 请求必须原样透传
  const strayReq = { ...derivedReq, signal: new AbortController().signal };
  services.llm.stream(strayReq);
  assert.equal(sent.length, 2);
  assert.equal(sent[1], strayReq);

  // 3. turn abort 后待消费兜底自动失效
  const ac2 = new AbortController();
  await runtime.before({
    agent: { session: sideSession, ctx: { get: (k) => services[k] } },
    turn: 2,
    step: 1,
    signal: ac2.signal,
    modelSelection: route,
    messages: [{ role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: '再来一句' }] }],
  });
  ac2.abort();
  const afterAbortReq = { ...derivedReq, signal: new AbortController().signal };
  services.llm.stream(afterAbortReq);
  assert.equal(sent.at(-1), afterAbortReq);

  // 4. resolveSideEffort 同样绝不回退到 off/none
  const offLlm = { resolveModelInfo: async () => offModelInfo };
  assert.equal(await resolveSideEffort(offLlm, route, { question: '这是什么', reasoningMode: 'auto' }), 'minimal');
});

test('v4.0 伴读独立人设预设、自定义人设、防 OOC 身份切割与设置页联动', async () => {
  const { BUILTIN_COMPANION_PERSONAS, resolveCompanionPersona, buildCompanionSystemPrompt, assembleTutorPrompt } = await import('../lib/persona.js');
  assert.ok(BUILTIN_COMPANION_PERSONAS.length >= 7);
  assert.equal(BUILTIN_COMPANION_PERSONAS[0].id, 'follow');

  // 1. 默认 follow 继承主导师人设，不注入独立防 OOC 段
  const { root } = await fresh(false);
  const store = createSettingsStore(path.join(root, 'settings.json'));
  const def = store.get();
  assert.equal(def.sideChatConfig.personaId, 'follow');
  const followSys = buildCompanionSystemPrompt(def);
  assert.match(followSys, /保持与主对话一致的导师性格/);
  assert.doesNotMatch(followSys, /防出戏/);

  // 2. 切换为独立预设（如 deskmate）：主导师严谨人设与冷淡风格不再污染伴读，伴读启用防 OOC 身份切割 + 语气锚点，仍保留长期偏好与手写补充
  store.update({
    personaId: 'rigorous',
    style: { warmth: 'less' },
    coachAppend: '公式必须标清单位',
    sideChatConfig: { personaId: 'deskmate' },
  });
  const saved = store.get();
  assert.equal(saved.sideChatConfig.personaId, 'deskmate');
  const mainPrompt = assembleTutorPrompt(saved, { isSide: false });
  const sideCoachPrompt = assembleTutorPrompt(saved, { isSide: true });
  assert.match(mainPrompt, /严谨教授/);
  assert.match(mainPrompt, /公事公办/);
  assert.doesNotMatch(sideCoachPrompt, /严谨教授/);
  assert.doesNotMatch(sideCoachPrompt, /公事公办/);
  assert.match(sideCoachPrompt, /公式必须标清单位/);
  const deskmateSys = buildCompanionSystemPrompt(saved);
  assert.match(deskmateSys, /独立伴读人设与防出戏/);
  assert.match(deskmateSys, /主讲导师/);
  assert.match(deskmateSys, /学霸同桌/);
  assert.match(deskmateSys, /语气参考锚点/);

  // 3. 自定义伴读人设与欢迎语（含空 prompt 自动安全回退到 follow）
  store.update({ sideChatConfig: { personaId: 'custom', customPersonaName: '赛博助教', customPersonaPrompt: '', customGreeting: '' } });
  assert.equal(resolveCompanionPersona(store.get().sideChatConfig).independent, false);
  store.update({ sideChatConfig: { personaId: 'custom', customPersonaName: '赛博助教', customPersonaPrompt: '说话利落带点极客味', customGreeting: '终端已上线，直接说卡壳点。' } });
  const customResolved = resolveCompanionPersona(store.get().sideChatConfig);
  assert.equal(customResolved.independent, true);
  assert.equal(customResolved.name, '赛博助教');
  assert.equal(customResolved.greeting, '终端已上线，直接说卡壳点。');
  assert.match(buildCompanionSystemPrompt(store.get()), /赛博助教/);
  assert.match(buildCompanionSystemPrompt(store.get()), /说话利落带点极客味/);

  // 4. 非法 personaId 自动清洗回 follow
  store.update({ sideChatConfig: { personaId: 'not-a-real-persona' } });
  assert.equal(store.get().sideChatConfig.personaId, 'follow');

  // 5. 前端设置页渲染所有伴读人设卡片 + 自定义表单 + 欢迎语联动
  const clientMod = await loadClient();
  const { LessonSettingsPage } = clientMod;
  assert.equal(clientMod.resolveCompanionGreeting({ personaId: 'follow' }), clientMod.COMPANION_GREETING);
  assert.match(clientMod.resolveCompanionGreeting({ personaId: 'senior' }), /拆开看/);
  assert.equal(clientMod.resolveCompanionGreeting({ personaId: 'custom', customPersonaPrompt: '简洁', customGreeting: '自定义你好' }), '自定义你好');
  assert.equal(clientMod.resolveCompanionGreeting({personaId:'custom',customPersonaPrompt:' ',customGreeting:'未生效'}),clientMod.COMPANION_GREETING);
  const teachingPreset = JSON.stringify(LessonSettingsPage({
    initialSection: 'teaching',
    initialData: { values: { ...store.get(), sideChatConfig: { ...store.get().sideChatConfig, personaId: 'sharp_ta' } } },
  }));
  assert.match(teachingPreset, /data-companion-persona-picker/);
  assert.match(teachingPreset, /温柔学姐\/学长/);
  assert.match(teachingPreset, /学霸同桌/);
  assert.match(teachingPreset, /犀利硬核助教/);
  assert.match(teachingPreset, /极简速查助手/);
  assert.match(teachingPreset, /启发讨论搭子/);
  assert.match(teachingPreset, /应试避坑助教/);
  assert.match(teachingPreset, /data-companion-persona-preview":"sharp_ta"/);
  const teachingCustom = JSON.stringify(LessonSettingsPage({
    initialSection: 'teaching',
    initialData: { values: { ...store.get(), sideChatConfig: { ...store.get().sideChatConfig, personaId: 'custom' } } },
  }));
  assert.match(teachingCustom, /data-companion-persona-custom/);
});

test('4.0.1 主讲与伴读按课程 ID 隔离偏好，旧记录仅按课程名精确匹配', () => {
  const settings = { learnedPreferences:[
    {scope:'global',rule:'GLOBAL'},
    {scope:'course',courseId:'A',rule:'ONLY_A'},
    {scope:'course',courseId:'B',rule:'ONLY_B'},
    {scope:'course',courseName:'数学',rule:'LEGACY'},
  ]};
  for (const isSide of [false,true]) {
    const render = (courseId,courseName) => assembleTutorPrompt(settings,{isSide,courseId,courseName});
    assert.match(render('A','数学'), /ONLY_A/);
    assert.match(render('A','数学'), /LEGACY/);
    assert.doesNotMatch(render('A','数学'), /ONLY_B/);
    assert.doesNotMatch(render('B','物理'), /ONLY_A|LEGACY/);
    assert.match(render('B','物理'), /ONLY_B/);
    assert.match(render(null), /GLOBAL/);
    assert.doesNotMatch(render(null), /ONLY_|LEGACY/);
  }
});

test('4.0.1 伴读尊重手动档位，倒序模型列表选择最低可用档', async () => {
  const {createStudyRuntime} = await import('../lib/study-runtime.js');
  const route={provider:'local',model:'test'};
  const llm={resolveModelInfo:async()=>({reasoning:{efforts:['high','medium','off']}}),stream:r=>r.reasoningEffort};
  assert.equal(await resolveSideEffort(llm,route,{reasoningMode:'low'}),'medium');
  for (const [dynamic,reasoningMode,want] of [[false,'auto','high'],[true,'auto','medium'],[false,'low','medium'],[true,'follow','high']]) {
    const runtime=createStudyRuntime({get:()=>({study:{mode:'host',dynamic},sideChatConfig:{reasoningMode}})});
    const signal=new AbortController().signal;
    const session={id:'s',origin:'side'};
    await runtime.before({agent:{session,ctx:{get:()=>llm}},step:1,turn:1,signal,modelSelection:route,messages:[]});
    const options={...route,sessionId:'s',signal,tools:[{name:'course_tutor'}],reasoningEffort:'high'};
    assert.equal(runtime.stream(options,()=>options.reasoningEffort),want);
  }
});

test('4.0.1 冷启动等待远端开关，不能抢先创建伴读',async()=>{
  const source=await read(ROOT,'src/client-body.js');
  let resolveSettings;
  const fetch=()=>new Promise(resolve=>{resolveSettings=resolve;});
  const factory=vm.runInNewContext(source+'\n;createPlugin',{console,fetch,KATEX:katex,parseNumericAnswer,createExperimentKit,normalizeExperiment,experimentTypes});
  const api=factory(()=>({})).testApi;
  let forks=0;
  const ctx={sessions:{fork:async()=>{forks++;return 'side';}},sidebarRight:{openResourceIn(){}}};
  const opening=api.ensureCompanionOpen('s',{ctx,preset:'image-enhancement'});
  await Promise.resolve();
  assert.equal(forks,0);
  resolveSettings({ok:true,json:async()=>({values:{sideChatConfig:{enabled:false}}})});
  assert.equal((await opening).reason,'disabled');
  assert.equal(forks,0);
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
