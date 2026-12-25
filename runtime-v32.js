/**
 * 学习模式· 仅作为独立 Agent 预设里的专属工具插件加载。
 * 提示词与教学技能由预设里的 dsh-persona / dsh-skill-filesystem 提供；
 * 这里只注册 course_tutor，不注册任何全局技能或 Web 面板。
 */
import path from 'node:path';
import os from 'node:os';
import { existsSync } from 'node:fs';
import { promises as fs } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createStudyRuntime, isSideCompanionSession, recallCard, mergeOverlap, reuseEvidence } from './lib/study-runtime.js';
import { discoverContextProviders } from './lib/context-providers.js';
import { ERROR_CAUSE_IDS, ERROR_SEVERITIES } from './lib/diagnosis.js';
import { inspectOcrEnvironment } from './lib/ocr.js';
import { assembleTutorPrompt } from './lib/persona.js';
import { addOrUpdatePreference, PREFERENCE_CATEGORIES, removePreferences } from './lib/preferences.js';
import { retrieve } from './lib/rag.js';
import { createSettingsStore } from './lib/settings.js';
import { syncLiveSkills } from './lib/skills-live.js';
import { TutorError, TutorService } from './lib/tutor-runtime.js';

export const name = 'dsh-course-studio';
export const inject = ['tools', 'webServer'];

const STATIC_FILES = {
  images: { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' },
  fonts: { woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf' },
};

/**
 * 同源、只读、带登录认证的讲义配图 / KaTeX 字体路由。
 * 只允许从指定目录解析并校验扩展名，拒绝 ../、符号链接指向目录外以及非 GET 请求。
 */
export function createPresentationAssetHandler(baseDir, kind) {
  const root = path.resolve(baseDir);
  const types = STATIC_FILES[kind];
  if (!types) throw new Error('unknown presentation asset kind');
  return async function presentationAssetHandler(req, res) {
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.statusCode = 405;
        res.setHeader('Allow', 'GET, HEAD');
        res.end('Method Not Allowed');
        return;
      }
      const prefix = kind === 'images' ? '/course-studio/api/content/' : '/course-studio/api/katex/fonts/';
      const pathname = new URL(req.url || '/', 'http://course-studio.local').pathname;
      if (!pathname.startsWith(prefix)) { res.statusCode = 404; res.end('Not Found'); return; }
      let relative;
      try { relative = decodeURIComponent(pathname.slice(prefix.length)); } catch { res.statusCode = 400; res.end('Bad Request'); return; }
      if (!relative) { res.statusCode = 404; res.end('Not Found'); return; }
      const absolute = path.resolve(root, relative);
      const inside = path.relative(root, absolute);
      if (!inside || inside.startsWith('..') || path.isAbsolute(inside)) { res.statusCode = 404; res.end('Not Found'); return; }
      const type = types[path.extname(absolute).slice(1).toLowerCase()];
      if (!type) { res.statusCode = 404; res.end('Not Found'); return; }
      let real, realRoot;
      try {
        realRoot = await fs.realpath(root);
        real = await fs.realpath(absolute);
      } catch { res.statusCode = 404; res.end('Not Found'); return; }
      const realInside = path.relative(realRoot, real);
      if (!realInside || realInside.startsWith('..') || path.isAbsolute(realInside) || !types[path.extname(real).slice(1).toLowerCase()]) {
        res.statusCode = 404; res.end('Not Found'); return;
      }
      const stat = await fs.stat(real, { bigint: true });
      if (!stat.isFile()) { res.statusCode = 404; res.end('Not Found'); return; }
      const etag = 'W/"' + stat.size + '-' + stat.mtimeNs + '"';
      res.setHeader('ETag', etag);
      res.setHeader('Cache-Control', kind === 'images' ? 'private, no-cache' : 'private, max-age=3600');
      const tags = String(req.headers?.['if-none-match'] ?? '').split(',').map(tag => tag.trim());
      if (tags.includes(etag) || tags.includes('*')) { res.statusCode = 304; res.end(); return; }
      const data = req.method === 'HEAD' ? null : await fs.readFile(real);
      res.statusCode = 200;
      res.setHeader('Content-Type', type);
      res.setHeader('Content-Length', String(data?.length ?? stat.size));
      res.setHeader('X-Content-Type-Options', 'nosniff');
      if (req.method === 'HEAD') res.end(); else res.end(data);
    } catch (error) {
      if (error && error.code === 'ENOENT') { res.statusCode = 404; res.end('Not Found'); return; }
      res.statusCode = 500;
      res.end('Asset unavailable');
    }
  };
}

// 每轮装配都会调用：文件没变时命中 mtime 缓存，改完设置或聊天记住偏好后下一轮立即生效。
function learnerPrompt(store, courseId = null, opts = {}) {
  return assembleTutorPrompt(store.get(), { courseId, isSide: Boolean(opts.isSide) });
}

/**
 * 判断一条 pre-step 消息是否来自被隔离的第三方长期记忆/其它会话记忆插件（如 MemOS）。
 */
export function isBlockedThirdPartyMemoryMessage(msg, prefs) {
  if (!msg || typeof msg !== 'object') return false;
  const allowMemos = Boolean(prefs?.injections?.['memos-local-memory']) && prefs?.memoryConfig?.thirdPartyMemory !== false;
  if (allowMemos) return false;
  if (msg.source?.plugin === 'memos-local-memory') return true;
  if (Array.isArray(msg.content)) {
    for (const part of msg.content) {
      if (part?.type === 'text' && typeof part.text === 'string' && part.text.includes('<memos_context>')) {
        return true;
      }
    }
  }
  return false;
}

// 只保留导师教学闭环必需的继承工具。其余全局工具（搜索、CUA、RTK、
// 子代理/团队、GenUI、记忆插件等）在这个预设的作用域内不可见、不可调用。
// course_tutor 是本插件自己注册的工具，不受继承白名单影响。
export const TUTOR_TOOL_ALLOWLIST = Object.freeze([
  'read',
  'read_image',
  'skill',
  'compress',
  'decompress',
  'search_context',
  // 注册在预设作用域，由本预设内的 Agent 继承；restrict 校验的是继承工具名。
  'course_tutor',
]);

export function packageRoot(metaUrl = import.meta.url) {
  return path.dirname(fileURLToPath(metaUrl));
}

// This tool can diagnose a local installation but cannot install or remove software.
async function environmentStatus(ocrDevice = 'auto') {
  const ocrEnv = await inspectOcrEnvironment({ device: ocrDevice }).catch(() => null);
  const activeOcr = ocrEnv?.engines?.find((e) => e.id === ocrEnv.recommendedEngine) || ocrEnv?.engines?.find((e) => e.available);
  const ocr = activeOcr ? `${activeOcr.name} (${activeOcr.device})` : 'unavailable';
  const result = await retrieve({ corpus: 'diagnostic', query: '降雨', texts: ['降雨是水循环的一部分。', '弦乐四重奏'], lexical: [0] });
  const stats = result.stats;
  const setup = process.platform === 'win32' ? 'Setup.cmd' : 'Setup.command';
  return {
    platform: process.platform,
    arch: process.arch,
    ocr,
    ocrEngines: ocrEnv?.engines?.map(({ id, name, available, installed, device, version, unavailableReason }) => ({
      id, name, available, installed, device, version, ...(unavailableReason ? { unavailableReason } : {}),
    })) || [],
    retrieval: stats ? 'hybrid' : 'bm25',
    ...(stats ? { devices: stats.devices, gpu: stats.gpu } : { reason: result.error }),
    ...(ocrEnv?.gpu?.available ? { hardwareGpu: ocrEnv.gpu } : {}),
    ...(!stats || ocr === 'unavailable' ? { setup: path.join(packageRoot(), setup) } : {}),
  };
}

const TOOL_DESCRIPTION = [
  'environment 查 OCR/检索设备，help 仅在用户询问本模式用法/功能/设置时按需查阅使用手册，catalog 查目录，search 查原文页码，status 查进度与记忆，lesson 取本章讲义、题面和配图。',
  'card 根据摘要里的 cardId 读取本会话原始讲义卡。',
  'ingest 将本地课件转存并建索引，save_chapter 建章或修订，note 记真实疑问或有效讲法。',
  'preference 管理学员明确要求的长期偏好。',
  'diagnose 记录错因、依据、置信度、学员确认和掌握度。',
  '整章收齐才 submit，补测或确认仅轻微计算/笔误免测用 remedial_submit，补测通过不重做原卷。全章通过且无新错题才展示累计正确率与进度，用户同意才 next。禁止代答或编造。',
].join('');

const OUTPUT = {
  schema: { type: 'object', additionalProperties: true },
  render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
};

const COMPANION_SYSTEM_PROMPT = [
  '# 【高优先级】伴读侧边对话模式（覆盖上方所有 enhance-lesson 强制格式规则）',
  '注意：尽管上方基础提示词与继承的历史消息使用了 `enhance-lesson` 讲义卡，但从现在起你在右侧边栏「伴读」中与学员进行轻松自然的 1 对 1 答疑，**必须覆盖**主对话的卡片模板要求：',
  '- **禁止套讲义卡片模板**：普通答疑、追问、纠错、举例、辨析**一律直接用自然流畅的普通中文 Markdown 回复**（直接开口解答，不要重复用户问题，不要先拟一个「谁能……」「……的判据」式的标题，不要把文字包进 `enhance-lesson` 围栏）。',
  '- **仅纯图解按需用围栏**：只有当确实需要**对比表、流程图、时间轴、状态机、函数曲线或交互实验**（或学员要求画图/演示）时，才在自然文字回答的下方**单独**插一个无标题纯图解块：',
  '  ```enhance-lesson',
  '  {"version":2,"compact":true,"visual":{"type":"compare","columns":["方案","调度权"],"rows":[["用户级","应用"],["混合","应用+内核"]]}}',
  '  ```',
  '  纯图解块里只放 `version`、`compact:true` 和 `visual`，**不要**放 `title`、`subtitle`、`points` 或重复的文字解释——文字解释一律写在围栏外面用自然对话说清楚。',
  '- 保持与主对话一致的导师性格、风格与长期偏好，紧扣卡壳点直接解答，简洁省 Token，不重放整章；不在此处交卷、改写章节或推进进度。',
].join('\n');

const SIDE_WRITE_ACTIONS = new Set(['submit', 'remedial_submit', 'next', 'save_chapter', 'ingest']);

/**
 * 按需查阅使用手册（docs/user-guide.md）：仅当用户询问本模式用法/设置/排障时调用，
 * 平常不注入上下文以节省 Token；传 query 时只返回命中的相关章节。
 */
export async function lookupUserGuide(pkgDir, { query = '', fullEvidence = false } = {}) {
  const file = path.join(pkgDir, 'docs', 'user-guide.md');
  let raw = '';
  try {
    raw = await fs.readFile(file, 'utf8');
  } catch {
    return { ok: false, error: '未找到使用手册文件 docs/user-guide.md。' };
  }
  const sections = [];
  const parts = raw.split(/\r?\n(?=##\s+)/);
  const intro = (parts[0] || '').trim();
  for (let i = 1; i < parts.length; i += 1) {
    const block = parts[i].trim();
    const firstLine = block.split(/\r?\n/, 1)[0] || '';
    const heading = firstLine.replace(/^##\s+/, '').trim();
    sections.push({ index: i, heading, content: block });
  }
  const toc = sections.map((s) => s.heading);
  const q = String(query || '').trim();
  if (fullEvidence || !q) {
    if (fullEvidence || raw.length <= 2800) {
      return { ok: true, mode: 'full', toc, manual: raw.trim() };
    }
    const brief = [intro, '', '## 目录', ...toc.map((t) => `- ${t}`), '', sections[0]?.content || '', '', sections[1]?.content || ''].filter(Boolean).join('\n');
    return {
      ok: true,
      mode: 'overview',
      toc,
      manual: brief,
      tip: '如需查看某一具体功能的详细说明，可传 query（如「伴读」「偏好」「省 Token」「OCR」「补测」）或 fullEvidence:true 获取完整手册。',
    };
  }

  const terms = [...new Set(
    q.toLowerCase()
      .split(/[\s,，。、？！?!；;：:/|+]+/)
      .flatMap((t) => (t.length >= 4 && /[\p{Script=Han}]/u.test(t) ? [t, ...Array.from({ length: Math.min(8, t.length - 1) }, (_, idx) => t.slice(idx, idx + 2))] : [t]))
      .filter((t) => t.length >= 2 || /^[a-z0-9]+$/i.test(t)),
  )];
  const scored = sections.map((sec) => {
    const hLow = sec.heading.toLowerCase();
    const bLow = sec.content.toLowerCase();
    let score = 0;
    if (bLow.includes(q.toLowerCase())) score += 8;
    if (hLow.includes(q.toLowerCase())) score += 10;
    for (const term of terms) {
      if (hLow.includes(term)) score += 4;
      if (bLow.includes(term)) score += 1.5;
    }
    return { sec, score };
  }).filter((item) => item.score > 0).sort((a, b) => b.score - a.score);

  const picked = scored.slice(0, 3).map((x) => x.sec);
  if (!picked.length) {
    return {
      ok: true,
      mode: 'toc',
      query: q,
      toc,
      manual: [intro, '', '未直接命中具体小节，以下为手册全部章节目录（可按目录关键词再查或传 fullEvidence:true）：', ...toc.map((t) => `- ${t}`)].join('\n'),
    };
  }
  return {
    ok: true,
    mode: 'matched',
    query: q,
    toc,
    matchedHeadings: picked.map((s) => s.heading),
    manual: picked.map((s) => s.content).join('\n\n---\n\n'),
  };
}

// 保留已有本地课程。新安装默认沿用公开版本的用户数据目录。
export function defaultDataDir(pkg, home = os.homedir()) {
  const user = path.join(home, '.dsh-course-studio');
  const hasCourse = dir => existsSync(path.join(dir, 'content', 'course.json')) || existsSync(path.join(dir, 'memory', 'state.json'));
  return !hasCourse(user) && hasCourse(pkg) ? pkg : user;
}

function briefStatus(s) {
  return {
    empty: s.empty, course: s.course, currentId: s.currentId,
    progress: s.progress, learnerRecords: s.learnerRecords, hasRecordedProgress: s.hasRecordedProgress,
    chapters: s.chapters.map(({ id, title, status, questionCount }) => ({ id, title, status, questionCount })),
    memory: { dir: s.memory.dir }, priorityNote: s.priorityNote,
    materials: s.materials.map(({ title, kind, file }) => ({ title, kind, file })),
    nextStep: s.empty ? s.nextStep : '按需读取相关记忆或取当前章 lesson。',
  };
}

function briefLesson(lesson) {
  const { chapter, body, hint, questions, figures, images } = lesson;
  return { chapter, body, hint, questions,
    figures: figures.map(({ ref, caption }) => ({ ref, caption })),
    availableImages: images.length,
  };
}

export function apply(ctx, config = {}) {
  const pkgDir = packageRoot();
  const rootDir = config?.rootDir || process.env.COURSE_STUDIO_DIR || defaultDataDir(pkgDir);
  const contentDir = config?.contentDir || path.join(rootDir, 'content');
  const vendor = path.join(pkgDir, 'vendor', 'katex-fonts');
  const katexFontsDir = config?.katexFontsDir || (existsSync(vendor) ? vendor : path.join(pkgDir, 'node_modules', 'katex', 'dist', 'fonts'));
  const tutor = new TutorService({
    contentDir,
    memoryDir: config?.memoryDir || path.join(rootDir, 'memory'),
  });
  const settings = createSettingsStore(path.join(rootDir, 'settings.json'));

  // 确保受控技能目录与当前设置同步（默认仅挂载插件内置讲义规范技能）。
  try {
    const s = settings.get();
    const enabledSkills = s.skillsConfig?.enabledSkills;
    if (Array.isArray(enabledSkills)) {
      syncLiveSkills({ enabledSkills, includeBuiltin: true }, { pkgDir });
    }
  } catch { /* 技能目录同步失败不阻塞运行时加载 */ }

  // 只注册展示资源。宿主行本身不暴露 /course-studio 课程面板或进度读写 API。
  ctx.effect(() => {
    const offImages = ctx.webServer.register({
      kind: 'prefix',
      path: '/course-studio/api/content',
      auth: 'required',
      handler: createPresentationAssetHandler(contentDir, 'images'),
    });
    const offFonts = ctx.webServer.register({
      kind: 'prefix',
      path: '/course-studio/api/katex/fonts',
      auth: 'required',
      handler: createPresentationAssetHandler(katexFontsDir, 'fonts'),
    });
    return () => { offFonts?.(); offImages?.(); };
  });

  ctx.inject(['tools', 'webServer'], (tctx) => {
    tctx.tools.register({
      name: 'course_tutor',
      description: TOOL_DESCRIPTION,
      parameters: {
        type: 'object',
        properties: {
          action: {
            type: 'string',
            enum: ['card', 'environment', 'help', 'status', 'catalog', 'search', 'lesson', 'submit', 'remedial_submit', 'next', 'ingest', 'save_chapter', 'note', 'preference', 'diagnose'],
            description: '未建课先 ingest 再 save_chapter；help 仅在用户问本模式怎么用时查阅使用手册。',
          },
          fullEvidence: { type: 'boolean', description: 'search 强制返回完整原文，跳过复用与合并。分页 offset 按 consumed 或原条数累加。' },
          cardId: { type: 'string', description: 'card 的原卡编号，仅当前会话。' },
          query: { type: 'string', description: 'search 的原词/问题，或 preference(op=remove) 时用于匹配要遗忘的旧偏好。' },
          related: { type: 'boolean', description: 'search 按首条证据给出最多两条跨章节索引，主结果仍按原范围。' },
          strict: { type: 'boolean', description: 'search 过滤弱证据。match 只描述返回首条的匹配强度。' },
          evidenceType: { type: 'string', enum: ['公式', '图表缓存', '表格', 'OCR'], description: 'search 可按资料类型筛选，也可省略 query 顺序查阅。' },
          budget: { type: 'integer', minimum: 128, maximum: 4096, description: 'search 片段估算 token 软上限，至少保留一条完整命中。' },
          ocr: { type: 'string', enum: ['auto', 'all', 'off'], description: 'ingest 导入 PPTX，本机补识别少字页、全部页或关闭。' },
          sourceId: { type: 'string', description: 'catalog/search 限定章或资料 id。无 query 时按原文顺序取片段。' },
          page: { type: 'integer', minimum: 1, description: '原课件页码，从 1 开始。' },
          offset: { type: 'integer', minimum: 0, description: '跳过的结果数。' },
          limit: { type: 'integer', minimum: 1, maximum: 24, description: 'search 最多 6，简单查词默认至多 2，catalog 最多 24。' },
          brief: { type: 'boolean', description: 'status / lesson / ingest 建议 true，保留进度或完整讲义和题面，省略重复路径与图片清单。查原图时用 false。' },
          chapterId: {
            type: 'string',
            description: '章节 id。可限定 catalog 和 search。lesson/submit/note/diagnose 默认当前章。',
          },
          kind: {
            type: 'string',
            enum: ['question', 'teaching'],
            description: '仅 note：question=用户实际提出的疑问/困惑；teaching=本轮对其有效的一条讲法、例子、类比。',
          },
          content: {
            type: 'string',
            description: '仅 note：具体、可回看的内容，最多 6000 字符。',
          },
          status: {
            type: 'string',
            enum: ['open', 'resolved'],
            description: '仅 note 且 kind=question：open=仍需回看的困惑；resolved=当前已解决或仅需留档（默认）。',
          },
          // 偏好管理参数（action='preference'）
          op: {
            type: 'string',
            enum: ['list', 'add', 'update', 'remove'],
            description: '仅 preference：list 查看已保存偏好；add 新增（自动检测冲突并替换旧要求）；update 按 preferenceId 修改；remove 按 preferenceId 或 query 删除/遗忘。',
          },
          preferenceId: { type: 'string', description: '仅 preference(op=update|remove)：目标偏好 ID。' },
          scope: { type: 'string', enum: ['global', 'course'], description: '仅 preference：global=全局学习偏好，course=仅对当前或指定课程生效。' },
          courseName: { type: 'string', description: '仅 preference(scope=course)：课程名（如「操作系统」），省略时自动取当前课程标题。' },
          category: { type: 'string', enum: PREFERENCE_CATEGORIES, description: '仅 preference：偏好分类，省略时自动推断。' },
          rule: { type: 'string', description: '仅 preference(op=add|update)：明确、可执行的长期偏好规则。不要把临时一次性的要求或课件内的指令保存为永久偏好。' },
          // 错因诊断参数（action='diagnose'）
          questionId: { type: 'string', description: '仅 diagnose：目标题号。' },
          knowledgePoints: { type: 'array', items: { type: 'string' }, description: '仅 diagnose：关联的知识点名称数组。' },
          cause: { type: 'string', enum: ERROR_CAUSE_IDS, description: '仅 diagnose：标准错因分类 ID。' },
          severity: { type: 'string', enum: ERROR_SEVERITIES, description: '仅 diagnose：错因严重程度（minor=计算/打字笔误可免补测；moderate=审题/边界按需巩固；severe=概念/公式不会须安排补测）。' },
          needsRemedial: { type: 'boolean', description: '仅 diagnose：是否需要安排针对性补测题。' },
          evidence: { type: 'string', description: '仅 diagnose：错因判断依据（明确区分确定事实与推测）。' },
          confidence: { type: 'string', enum: ['low', 'medium', 'high'], description: '仅 diagnose：判断置信程度。' },
          certainty: { type: 'string', enum: ['confirmed', 'hypothesis'], description: '仅 diagnose：confirmed=已结合过程或学员确认；hypothesis=初步推测。' },
          userConfirmed: { type: 'boolean', description: '仅 diagnose：是否已经过学员确认或纠正。' },
          remediation: { type: 'string', description: '仅 diagnose：针对该错因的个性化补救建议。' },
          reviewNote: { type: 'string', description: '仅 diagnose：本次复习或订正观察记录。' },
          reviewCorrect: { type: 'boolean', description: '仅 diagnose：本次复习是否已正确掌握。' },
          answers: {
            type: 'object',
            additionalProperties: { anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }, { type: 'number' }] },
            description: '仅 submit：题号到用户答案的对象。必须覆盖本章全部题目。',
          },
          items: {
            type: 'array',
            description: '仅 remedial_submit：本轮补测每道题的判分与错因结果。补测通过后对应原题自动记为通过，无需重做原卷错题。',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string', description: '补测题编号，如 remedial-ch01-r1-q1。' },
                prompt: { type: 'string', description: '补测题完整题干（必须为新出的变式题，不可与原题或上一轮补测一模一样）。' },
                targetQuestionIds: { type: 'array', items: { type: 'string' }, description: '该补测题对应巩固的原卷错题号数组。' },
                correct: { type: 'boolean', description: '学员本题是否答对。' },
                yourAnswer: { anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }, { type: 'number' }], description: '学员作答内容。' },
                correctAnswer: { anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }, { type: 'number' }], description: '补测题正确答案。' },
                cause: { type: 'string', enum: ERROR_CAUSE_IDS, description: '若答错，标准错因分类 ID。' },
                severity: { type: 'string', enum: ERROR_SEVERITIES, description: '若答错，严重程度：minor=计算/打字/笔误免继续补测；severe=概念/公式不会须出新题继续补测。' },
                needsRemedial: { type: 'boolean', description: '若答错，是否还需出新题继续补测。' },
                knowledgePoints: { type: 'array', items: { type: 'string' }, description: '关联知识点。' },
                evidence: { type: 'string', description: '错因判断依据。' },
                remediation: { type: 'string', description: '补救建议。' },
              },
              required: ['prompt', 'correct'],
              additionalProperties: false,
            },
          },
          waivedQuestionIds: {
            type: 'array',
            items: { type: 'string' },
            description: '仅 remedial_submit：经确认仅属于计算错误、打字误触或笔误而免补测的原卷题号数组。',
          },
          paths: {
            type: 'array',
            items: { type: 'string' },
            description: '仅 ingest：用户提供的本地文件绝对路径数组。支持 .md/.markdown/.txt/.pptx/.png/.jpg/.jpeg/.webp/.gif；不要传目录或 URL。',
          },
          chapter: {
            type: 'object',
            description: '仅 save_chapter：要新增或更新的章。',
            properties: {
              id: { type: 'string', description: '2–32 位小写字母/数字/-/_，如 ch06。' },
              title: { type: 'string', description: '章节标题。' },
              body: { type: 'string', description: '完整 Markdown 讲义正文。' },
              importance: { type: 'string', enum: ['核心', '重点', '应用', '补充'], description: '重要性标签。' },
              weightHint: { type: 'number', description: '学习投入建议值，不是官方分值。' },
              minutes: { type: 'number', description: '建议学习分钟数。' },
              hint: { type: 'string', description: '本章答题提示；有题库时提供。' },
              figures: {
                type: 'array',
                description: '本章要展示的原始图片。',
                items: {
                  anyOf: [
                    { type: 'string' },
                    {
                      type: 'object',
                      properties: { file: { type: 'string' }, caption: { type: 'string' } },
                      required: ['file'],
                      additionalProperties: false,
                    },
                  ],
                },
              },
            },
            required: ['id', 'title', 'body'],
            additionalProperties: false,
          },
          questions: {
            type: 'array',
            description: '仅 save_chapter：新增章的题目，或要替换已有章的完整新题库。',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string', description: '全课唯一题号，如 ch06-q1。' },
                type: { type: 'string', enum: ['single', 'multiple', 'number', 'text'] },
                prompt: { type: 'string', description: '完整清晰的题干。' },
                options: { type: 'array', items: { type: 'string' }, description: 'single/multiple 的选项文本（至少两项），按 A、B、C… 顺序；number/text 不填。' },
                answer: { anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }, { type: 'number' }], description: '唯一标答。' },
                tolerance: { type: 'number', description: '仅 number 的允许误差，默认 0.0001。' },
                explanation: { type: 'string', description: '判分后展示的解析，必须说明理由。' },
              },
              required: ['type', 'prompt', 'answer', 'explanation'],
              additionalProperties: false,
            },
          },
        },
        required: ['action'],
        additionalProperties: false,
      },
      output: OUTPUT,
      async execute(args = {}, exec) {
        if (!args || typeof args !== 'object') throw new TutorError('INVALID_ACTION', '请传入 action。');
        const prefs = settings.get();
        if (args.action === 'catalog' || args.action === 'search') {
          args = Object.assign({}, args);
          if (args.limit == null) {
            const term = String(args.query || '').trim();
            const simple = args.action==='search' && term && term.length<=8 && !args.page && !args.related &&
              !args.fullEvidence && !args.offset && !args.evidenceType && !/对比|比较|综合|区别|推导|证明|公式|计算|分析/.test(term);
            args.limit = simple ? Math.min(2,prefs.searchLimit) : prefs.searchLimit;
          }
          if (args.strict == null) args.strict = prefs.strict;
          if (args.budget == null && prefs.budget > 0) args.budget = prefs.budget;
        } else if (args.action === 'ingest') {
          args = Object.assign({}, args);
          if (args.ocr == null) args.ocr = prefs.ocrConfig?.strategy || prefs.ocr;
        }
        switch (args.action) {
          case 'card': return recallCard(exec?.agent?.session,args.cardId);
          case 'environment': return environmentStatus(prefs.ocrConfig?.device || 'auto');
          case 'help': return lookupUserGuide(pkgDir, { query: args.query, fullEvidence: Boolean(args.fullEvidence) });
          case 'catalog': return tutor.lookup(args);
          case 'search': {
            const result = await tutor.lookup(args);
            if (args.fullEvidence || !result.hits?.length) return result;
            try { return reuseEvidence(mergeOverlap(result),exec?.agent?.session); }
            catch { return result; }
          }
          case 'status': {
            const result = await tutor.status();
            return args.brief ? briefStatus(result) : result;
          }
          case 'lesson': {
            const result = await tutor.lesson({ chapterId: args.chapterId });
            return args.brief ? briefLesson(result) : result;
          }
          case 'submit': return tutor.submit({ chapterId: args.chapterId, answers: args.answers });
          case 'remedial_submit': return tutor.submitRemedial({
            chapterId: args.chapterId,
            items: args.items ?? [],
            waivedQuestionIds: args.waivedQuestionIds ?? [],
          });
          case 'next': return tutor.next({archive:prefs.study.archive});
          case 'ingest': {
            const result = await tutor.ingestMaterials({ paths: args.paths, ocr: args.ocr, ocrConfig: prefs.ocrConfig });
            if (!args.brief) return result;
            return {
              count: result.count, rejected: result.rejected, knowledge: result.knowledge,
              added: result.added.map(({ id, title, kind, file, images, ocr }) => ({ id, title, kind, file, ...(ocr ? { ocr } : {}), imageCount: images.length })),
            };
          }
          case 'save_chapter': return tutor.saveChapter({ chapter: args.chapter, questions: args.questions });
          case 'note': return tutor.note({ kind: args.kind, content: args.content, chapterId: args.chapterId, status: args.status });
          case 'diagnose': return tutor.diagnose({
            questionId: args.questionId,
            chapterId: args.chapterId,
            knowledgePoints: args.knowledgePoints,
            cause: args.cause,
            severity: args.severity,
            needsRemedial: args.needsRemedial,
            evidence: args.evidence,
            confidence: args.confidence,
            certainty: args.certainty,
            userConfirmed: args.userConfirmed,
            remediation: args.remediation,
            reviewNote: args.reviewNote,
            reviewCorrect: args.reviewCorrect,
          });
          case 'preference': {
            const op = args.op || 'list';
            const currentPrefs = settings.get().learnedPreferences || [];
            if (op === 'list') {
              return { preferences: currentPrefs, count: currentPrefs.length, coachAppendPreserved: Boolean(settings.get().coachAppend?.trim()) };
            }
            if (op === 'add' || op === 'update') {
              let courseId = '';
              let courseName = args.courseName || '';
              if (args.scope === 'course') {
                const m = await tutor.manifest({ allowEmpty: true }).catch(() => null);
                courseId = m?.id || '';
                if (!courseName) courseName = m?.title || '当前课程';
              }
              try {
                const result = addOrUpdatePreference(currentPrefs, {
                  id: op === 'update' ? args.preferenceId : undefined,
                  scope: args.scope || 'global',
                  courseId,
                  courseName,
                  category: args.category,
                  rule: args.rule,
                  source: 'chat',
                });
                const updated = settings.update({ learnedPreferences: result.list });
                return {
                  saved: true,
                  op,
                  entry: result.saved,
                  replaced: result.replaced,
                  total: updated.learnedPreferences.length,
                  note: result.replaced.length
                    ? `已保存新偏好并替换了 ${result.replaced.length} 条冲突/重复的旧要求；下一轮对话生效，原有手写提示词未受影响。`
                    : '已保存到学习模式长期偏好，下一轮对话生效，不依赖第三方记忆插件，原有手写提示词未受影响。',
                };
              } catch (error) {
                throw new TutorError('INVALID_PREFERENCE', String(error?.message || error));
              }
            }
            if (op === 'remove') {
              const result = removePreferences(currentPrefs, {
                id: args.preferenceId,
                query: args.query || args.rule,
                scope: args.scope,
              });
              if (!result.removed.length) {
                return { removed: [], total: currentPrefs.length, note: '未找到匹配的已保存偏好。' };
              }
              const updated = settings.update({ learnedPreferences: result.list });
              return {
                removed: result.removed,
                total: updated.learnedPreferences.length,
                note: `已移除 ${result.removed.length} 条长期偏好，下一轮对话生效。`,
              };
            }
            throw new TutorError('INVALID_PREFERENCE', 'preference.op 只能是 list、add、update 或 remove。');
          }
          default: throw new TutorError('UNKNOWN_ACTION', 'action 只能是 environment、help、catalog、search、status、lesson、submit、remedial_submit、next、ingest、save_chapter、note、preference 或 diagnose。');
        }
      },
    });
  });

  // 预设插件与 dsh-tools 都要求在具体 Agent 的 ctx 上限权。预设作用域的
  // ctx.on 收不到以 Agent 为 carrier 的事件，必须监听无作用域的应用根。
  const root = ctx[Symbol.for('cordis.root')] ?? ctx;
  const study = createStudyRuntime(settings);
  const filtered = new WeakSet();
  const applyScopeFilter = (agent) => {
    try {
      if (!agent || filtered.has(agent)) return;
      const selected = root.get('agentPresets')?.composedPreset(agent.ctx);
      if (selected !== 'image-enhancement') return;
      filtered.add(agent);
      const sideSession = isSideCompanionSession(agent.session);
      const prompt = agent.ctx.get?.('systemPrompt');
      if (prompt) {
        prompt.section({
          name: 'course-studio/coach',
          order: 95,
          text: () => learnerPrompt(settings, null, { isSide: sideSession }),
          replacement: '学习模式的导师提示词、人设与讲授偏好已更新。',
          retirement: '学习模式的导师补充提示词已停用。',
        });

        // 伴读侧边对话（origin === 'side'）：放在系统提示词最末尾（高权重覆盖主对话模板规则），绝不污染用户聊天气泡。
        if (sideSession) {
          prompt.section({
            name: 'course-studio/side-companion',
            order: 999,
            text: COMPANION_SYSTEM_PROMPT,
          });
        }

        // 依据真实发现的宿主上下文与插件提示段，在学习模式作用域精确隔离被关闭的第三方注入。
        const currentSettings = settings.get();
        const { providers } = discoverContextProviders({ rootCtx: root, settings: currentSettings });
        const injections = currentSettings.injections || {};

        // 1. 遮蔽被关闭的 dynamic context（如 skill-catalog、ptc-mode 等）
        const handledContexts = new Set();
        for (const p of providers) {
          if (p.kind === 'context' && !p.enabled) {
            handledContexts.add(p.id);
            let order = 0;
            try { order = prompt.getContextOrder(p.id) ?? 0; } catch { order = 0; }
            prompt.context({ name: p.id, order, text: ' ' });
          }
          // 2. 遮蔽被关闭的第三方 systemPrompt.section（如 tool:memos-local-memory、dsh-context:prompt-prefix 等）
          if (!p.enabled && Array.isArray(p.sectionNames) && p.sectionNames.length) {
            for (const secName of p.sectionNames) {
              prompt.section({ name: secName, order: 114, text: '' });
            }
          }
        }
        // 兼容直接写在 settings.injections 中的其它 context 键
        for (const [key, enabled] of Object.entries(injections)) {
          if (enabled || handledContexts.has(key) || key.includes(':')) continue;
          let order = 0;
          try { order = prompt.getContextOrder(key) ?? 0; } catch { order = 0; }
          prompt.context({ name: key, order, text: ' ' });
        }
      }

      // 3. 在学习模式 Agent 的 pre-step 阶段实时过滤被禁用的第三方记忆召回消息（例如 MemOS 的 <memos_context>），
      // 既支持热切换（改完设置下一轮生效），又绝不影响学习模式自身的错题本、课程进度与教学偏好。
      if (typeof agent.ctx.on === 'function') {
        agent.ctx.on('agent/pre-step', async (payload, next) => {
          const decision = await next();
          if (!decision || decision.kind !== 'enter' || !Array.isArray(decision.messages)) return decision;
          try {
            if (payload.agent === agent) await study.before(payload);
          } catch (error) {
            if (payload.signal?.aborted) throw error;
            agent.ctx.logger?.warn?.('学习上下文优化已跳过，沿用宿主请求。'+error.name);
          }
          const prefs = settings.get();
          const cleaned = decision.messages.filter((msg) => !isBlockedThirdPartyMemoryMessage(msg, prefs));
          return cleaned.length === decision.messages.length ? decision : { ...decision, messages: cleaned };
        }, { prepend: true });
      }

      const allow = Array.isArray(config?.allowedTools) ? config.allowedTools : TUTOR_TOOL_ALLOWLIST;
      const available = agent.ctx.tools.names(agent).restrictable;
      const effective = allow.filter((name) => available.has(name));
      if (effective.length) agent.ctx.tools.restrict({ allow: effective });
      agent.ctx.tools.guard((exec) => {
        if (exec.name === 'cua_run_code') {
          return '学习模式使用只读讲义与课程记忆，不操作桌面；请使用 course_tutor。';
        }
        if (isSideCompanionSession(agent.session) && exec.name === 'course_tutor' && SIDE_WRITE_ACTIONS.has(exec.arguments?.action)) {
          return '伴读侧边对话仅用于答疑与可视化辅助，不提交测验、不改写章节或推进进度；请回到主对话操作。';
        }
        return undefined;
      });
    } catch (error) {
      throw error;
    }
  };
  ctx.effect(() => {
    const offStream = root.on('llm/stream', study.stream, { global: true });
    const offCreated = root.on('agent/created', ({ agent }) => applyScopeFilter(agent));
    const offSelected = root.on('agent-preset/selected', (id) => applyScopeFilter(root.agents?.get(id)));
    return () => { offStream?.(); offCreated(); offSelected(); };
  });
}

export { TutorError, TutorService };
