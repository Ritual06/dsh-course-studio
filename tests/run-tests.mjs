/**
 * HOST + CLIENT TESTS — v3.13 视觉讲解版
 *
 * 覆盖：
 *  1. 包元数据与工具白名单
 *  2. 内容契约：12 类图解写进 coach / spec / skill / content 规范
 *  3. 客户端 normalizeVisual：12 类图解字段归一化、边界与拒绝
 *  4. 客户端渲染：12 类图解都能产出可识别的 DOM 结构
 *  5. 公式规范化与 KaTeX 渲染
 *  6. PPTX → Markdown 与原始图片解包（含 lesson.images）
 *  7. 资源路由：鉴权、越界、MIME 白名单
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
import { TutorService } from '../lib/tutor.js';
import { parsePptx } from '../lib/pptx.js';
import { createPresentationAssetHandler, TUTOR_TOOL_ALLOWLIST } from '../runtime-v32.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_CONTENT = path.join(ROOT, 'content');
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

async function fresh() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-tutor-v3-'));
  tempRoots.push(root);
  const contentDir = path.join(root, 'content');
  const memoryDir = path.join(root, 'memory');
  await fs.cp(SOURCE_CONTENT, contentDir, { recursive: true });
  let tick = Date.parse('2026-12-18T00:00:00.000Z');
  const svc = new TutorService({ contentDir, memoryDir, now: () => new Date((tick += 1000)).toISOString() });
  // 公开仓库不带课程内容：临时目录里种一张配图和一章可交卷的种子课，保证路由/交卷测例自足。
  await fs.mkdir(path.join(contentDir, 'figures'), { recursive: true });
  await fs.writeFile(path.join(contentDir, 'figures', 'ch04-ct-window.png'), TINY_PNG);
  if (!manifestExists(await readJsonIfExists(path.join(contentDir, 'course.json')))) {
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

async function readJsonIfExists(file) {
  try { return JSON.parse(await fs.readFile(file, 'utf8')); } catch { return null; }
}

function manifestExists(manifest) {
  return !!(manifest && Array.isArray(manifest.chapters) && manifest.chapters.length);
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
  const factory = vm.runInNewContext(`${body}\n;createPlugin`, { console, KATEX: katex });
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
test('内容契约：12 类图解写进 coach、spec 与 skill', async () => {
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
test('normalizeVisual：12 类归一化、边界裁剪与非法输入拒绝', async () => {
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
test('VisualBlock：12 类图解都渲染出可识别结构', async () => {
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
test('资源路由：无认证 401、越界 404、扩展名白名单', async () => {
  const { contentDir } = await fresh();
  const handler = createPresentationAssetHandler(contentDir, 'images');
  const call = (url, authenticated = true) => new Promise((resolve) => {
    const req = { url, method: 'GET', authenticated };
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
  const { svc } = await fresh();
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
  const memory = await read(ROOT, 'memory/materials.md').catch(() => null);
  if (memory) assert.match(memory, /已吸收资料/);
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

  const passed = await svc.submit({ chapterId: chapter.id, answers: all });
  assert.equal(passed.passed, true);
  assert.equal(passed.score.correct, passed.score.total);
  const status = await svc.status();
  assert.equal(status.progress.passedChapters, 1);
  assert.equal(status.hasRecordedProgress, true);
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
