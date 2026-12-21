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
import { localConfig } from './lib/local.js';
import { recognize } from './lib/ocr.js';
import { retrieve } from './lib/rag.js';
import { TutorError, TutorService } from './lib/tutor-runtime.js';
import { createSettingsStore } from './lib/settings.js';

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
      try { relative = decodeURIComponent(pathname.slice(prefix.length)); } catch (error) { res.statusCode = 400; res.end('Bad Request'); return; }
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
      } catch (error) { res.statusCode = 404; res.end('Not Found'); return; }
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

// 每轮装配都会调用：文件没变时命中 mtime 缓存，改完设置下一轮立即生效。
function learnerPrompt(store) {
  const s = store.get();
  const lines = [];
  if (s.coachAppend.trim()) lines.push('学员对讲法的补充要求（优先遵守）：\n' + s.coachAppend.trim());
  if (s.highlightKeys) lines.push('术语标记：每个小节用 <red>…</red> 标出 1–3 个关键术语（例如「抢占式优先级调度」），术语首次定义可用 <blue>…</blue>；只标词语或短句，不要整句着色，也不要重复标记同一词。');
  if (s.pointSubtitle) lines.push('小节标题：points[].title 写概念全称（如「三类系统的进程调度」），另给 points[].subtitle 一句读者会追问的话（如「高优先级任务一定能赶上期限吗」）；追问句显示在标题下方，不要用问句充当主标题。');
  return lines.join('\n\n');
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
async function environmentStatus() {
  const config=await localConfig().catch(()=>({}));
  const options=process.platform==='win32' ? [undefined] : [];
  if (config.ocr) {
    if (config.portable) options.unshift(config.ocr);
    else options.push(config.ocr);
  }
  let ocr='unavailable';
  for (const python of options) {
    try {
      const response=await recognize([],python);
      ocr=(response.engine || 'Windows')+' '+response.lang;
      break;
    } catch { /* Try the next installed engine. */ }
  }
  const result=await retrieve({corpus:'diagnostic',query:'降雨',texts:['降雨是水循环的一部分。','弦乐四重奏'],lexical:[0]});
  const stats=result.stats;
  const setup=process.platform==='win32'?'Setup.cmd':'Setup.command';
  return {platform:process.platform,arch:process.arch,ocr,
    retrieval:stats ? 'hybrid' : 'bm25',
    ...(stats ? {devices:stats.devices,gpu:stats.gpu} : {reason:result.error}),
    ...(!stats || ocr==='unavailable' ? {setup:path.join(packageRoot(),setup)} : {})};
}

const TOOL_DESCRIPTION = [
  '学习模式。environment 检查本机 OCR 和检索设备。catalog 查课程或来源目录，search 查知识点原文与页码，status 查进度和记忆目录，lesson 取一章讲义、公开题面和配图。',
  'ingest 将本地课件转存并建索引，save_chapter 建章或修订，note 记真实疑问或有效讲法。',
  '收齐用户答案才 submit，当前全对且用户同意才 next。禁止代答或编造记录。',
].join('');

const OUTPUT = {
  schema: { type: 'object', additionalProperties: true },
  render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
};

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
  const rootDir = config?.rootDir || process.env.COURSE_STUDIO_DIR || defaultDataDir(packageRoot());
  const contentDir = config?.contentDir || path.join(rootDir, 'content');
  const vendor = path.join(packageRoot(), 'vendor', 'katex-fonts');
  const katexFontsDir = config?.katexFontsDir || (existsSync(vendor) ? vendor : path.join(packageRoot(), 'node_modules', 'katex', 'dist', 'fonts'));
  const tutor = new TutorService({
    contentDir,
    memoryDir: config?.memoryDir || path.join(rootDir, 'memory'),
  });
  const settings = createSettingsStore(path.join(rootDir, 'settings.json'));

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
    const allow = Array.isArray(config?.allowedTools) ? config.allowedTools : TUTOR_TOOL_ALLOWLIST;
    tctx.tools.register({
      name: 'course_tutor',
      description: TOOL_DESCRIPTION,
      parameters: {
        type: 'object',
        properties: {
          action: {
            type: 'string',
            enum: ['environment', 'status', 'catalog', 'search', 'lesson', 'submit', 'next', 'ingest', 'save_chapter', 'note'],
            description: '按需要选择一个动作。未建课时先 ingest 再 save_chapter。',
          },
          query: {type:'string', description:'search 的原词、缩写或自然语言问题。'},
          related: {type:'boolean', description:'search 按首条证据给出最多两条跨章节索引，主结果仍按原范围。'},
          strict: {type:'boolean', description:'search 过滤弱证据。match 只描述返回首条的匹配强度。'},
          evidenceType: {type:'string', enum:['公式','图表缓存','表格','OCR'], description:'search 可按资料类型筛选，也可省略 query 顺序查阅。'},
          budget: {type:'integer', minimum:128, maximum:4096, description:'search 片段估算 token 软上限，至少保留一条完整命中。'},
          ocr: {type:'string', enum:['auto','all','off'], description:'ingest 导入 PPTX，Windows 本机补识别少字页、全部页或关闭。'},
          sourceId: {type:'string', description:'catalog/search 限定章或资料 id。无 query 时按原文顺序取片段。'},
          page: {type:'integer', minimum:1, description:'原课件页码，从 1 开始。'},
          offset: {type:'integer', minimum:0, description:'跳过的结果数。'},
          limit: {type:'integer', minimum:1, maximum:24, description:'search 默认 3 最多 6，catalog 默认 12 最多 24。'},
          brief: { type: 'boolean', description: 'status / lesson / ingest 建议 true，保留进度或完整讲义和题面，省略重复路径与图片清单。查原图时用 false。' },
          chapterId: {
            type: 'string',
            description: '章节 id。可限定 catalog 和 search。lesson/submit/note 默认当前章。',
          },
          kind: {
            type: 'string',
            enum: ['question', 'teaching'],
            description: '仅 note：question=用户实际提出的疑问/困惑；teaching=本轮对其有效的一条讲法、例子、类比或经用户确认的学习偏好。',
          },
          content: {
            type: 'string',
            description: '仅 note：具体、可回看的内容，最多 6000 字符。question 写清用户的原问题（可附关键上下文），不要编造；teaching 写清概念及为何这样讲有效，不要复制整章讲义。',
          },
          status: {
            type: 'string',
            enum: ['open', 'resolved'],
            description: '仅 note 且 kind=question：open=仍需回看的困惑；resolved=当前已解决或仅需留档（默认）。解决旧问题时请使用原章节和原问题全文。teaching 省略此字段。',
          },
          answers: {
            type: 'object',
            additionalProperties: { anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }, { type: 'number' }] },
            description: '仅 submit：题号到用户答案的对象。单选写选项字母（"B"），多选写字母数组（["A","C"]），计算题写纯数字。必须覆盖本章全部题目：重答时把本次作答与此前已答对的旧答案合并后提交，不得代填用户没给的新答案。',
          },
          paths: {
            type: 'array',
            items: { type: 'string' },
            description: '仅 ingest：用户提供的本地文件绝对路径数组。支持 .md/.markdown/.txt/.pptx/.png/.jpg/.jpeg/.webp/.gif；不要传目录或 URL。',
          },
          chapter: {
            type: 'object',
            description: '仅 save_chapter：要新增或更新的章。新增时 title/body 与 questions 必填；更新已有章时 id/title/body 必填，省略 questions 会沿用原题库（只改讲义），省略 figures 会沿用原配图；如提供新 questions 会按新题库重置该章作答记录。',
            properties: {
              id: { type: 'string', description: '2–32 位小写字母/数字/-/_，如 ch06。' },
              title: { type: 'string', description: '章节标题。' },
              body: { type: 'string', description: '完整 Markdown 讲义正文；深度系统课应包含白话解释、微型算例和易错点，而不只是课件要点提纲。' },
              importance: { type: 'string', enum: ['核心', '重点', '应用', '补充'], description: '重要性标签。' },
              weightHint: { type: 'number', description: '学习投入建议值，不是官方分值。' },
              minutes: { type: 'number', description: '建议学习分钟数。' },
              hint: { type: 'string', description: '本章答题提示；有题库时提供。' },
              figures: {
                type: 'array',
                description: '本章要展示的原始图片（来自已吸收资料或已复制到课程 content 内的 PNG/JPEG/GIF/WebP）。每项可写相对 content 目录的路径字符串，或 { file, caption }；只挂与本章相关的图，不要把示意图说成原始 PPT。',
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
            description: '仅 save_chapter：新增章的题目，或要替换已有章的完整新题库。每章至少一道题，可覆盖本章全部随堂题；题号在全课内唯一。',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string', description: '全课唯一题号，如 ch06-q1。省略时自动加章节前缀生成。' },
                type: { type: 'string', enum: ['single', 'multiple', 'number'] },
                prompt: { type: 'string', description: '完整清晰的题干。' },
                options: { type: 'array', items: { type: 'string' }, description: 'single/multiple 的选项文本（至少两项），按 A、B、C… 顺序；number 不填。' },
                answer: { anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }, { type: 'number' }], description: '唯一标答：single 写 "B"；multiple 写 ["A","C"]；number 写数字。' },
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
      async execute(args = {}) {
        if (!args || typeof args !== 'object') throw new TutorError('INVALID_ACTION', '请传入 action。');
        const prefs = settings.get();
        if (args.action === 'catalog' || args.action === 'search') {
          args = Object.assign({}, args);
          if (args.limit == null) args.limit = prefs.searchLimit;
          if (args.strict == null) args.strict = prefs.strict;
          if (args.budget == null && prefs.budget > 0) args.budget = prefs.budget;
        } else if (args.action === 'ingest') {
          args = Object.assign({}, args);
          if (args.ocr == null) args.ocr = prefs.ocr;
        }
        switch (args.action) {
          case 'environment': return environmentStatus();
          case 'catalog': case 'search': return tutor.lookup(args);
          case 'status': {
            const result = await tutor.status();
            return args.brief ? briefStatus(result) : result;
          }
          case 'lesson': {
            const result = await tutor.lesson({ chapterId: args.chapterId });
            return args.brief ? briefLesson(result) : result;
          }
          case 'submit': return tutor.submit({ chapterId: args.chapterId, answers: args.answers });
          case 'next': return tutor.next();
          case 'ingest': {
            const result = await tutor.ingestMaterials({paths:args.paths,ocr:args.ocr});
            if (!args.brief) return result;
            return { count:result.count, rejected:result.rejected, knowledge:result.knowledge,
              added:result.added.map(({id,title,kind,file,images,ocr})=>({id,title,kind,file,...(ocr ? {ocr}:{}),imageCount:images.length})) };
          }
          case 'save_chapter': return tutor.saveChapter({ chapter: args.chapter, questions: args.questions });
          case 'note': return tutor.note({ kind: args.kind, content: args.content, chapterId: args.chapterId, status: args.status });
          default: throw new TutorError('UNKNOWN_ACTION', 'action 只能是 environment、catalog、search、status、lesson、submit、next、ingest、save_chapter 或 note。');
        }
      },
    });
  });

  // 预设插件与 dsh-tools 都要求在具体 Agent 的 ctx 上限权。预设作用域的
  // ctx.on 收不到以 Agent 为 carrier 的事件，必须监听无作用域的应用根。
  // 新会话先以默认预设创建、随后才发生 agent-preset/selected 切换到本
  // 预设，所以两个事件都要接；每遇一个导师 Agent 只限权一次。
  const root = ctx[Symbol.for('cordis.root')] ?? ctx;
  const filtered = new WeakSet();
  const applyScopeFilter = (agent) => {
    try {
      if (!agent || filtered.has(agent)) return;
      const selected = root.get('agentPresets')?.composedPreset(agent.ctx);
      if (selected !== 'image-enhancement') return;
      filtered.add(agent);
      const prompt = agent.ctx.get?.('systemPrompt');
      if (prompt) {
        prompt.section({
          name: 'course-studio/coach',
          order: 95,
          text: () => learnerPrompt(settings),
          replacement: '学习模式的导师提示词与讲授偏好已更新。',
          retirement: '学习模式的导师补充提示词已停用。',
        });
        // 其它插件的动态上下文（长期记忆、PTC 说明等）默认不进学习模式：
        // 在该 Agent 的作用域里注册同名空上下文，按「越近作用域遮蔽全局」
        // 的规则把原始内容盖掉，插件本身仍然照常运行。
        const injections = settings.get().injections || {};
        for (const [name, enabled] of Object.entries(injections)) {
          if (enabled) continue;
          let order = 0;
          try { order = prompt.getContextOrder(name) ?? 0; } catch (error) { order = 0; }
          prompt.context({ name, order, text: ' ' });
        }
      }
      const allow = Array.isArray(config?.allowedTools) ? config.allowedTools : TUTOR_TOOL_ALLOWLIST;
      // 可选全局插件可能被用户停用：只把此刻确实可继承的工具交给 restrict，
      // 避免某个可选依赖缺席导致整个导师会话无法创建。
      const available = agent.ctx.tools.names(agent).restrictable;
      const effective = allow.filter((name) => available.has(name));
      if (effective.length) agent.ctx.tools.restrict({ allow: effective });
      // 桌面操作 provider 会绕过继承白名单，往每个 Agent 自己的作用域注入
      // cua_run_code。它不能靠 restrict 隐藏，故在该导师 Agent 上硬拒绝调用。
      agent.ctx.tools.guard((exec) => exec.name === 'cua_run_code'
        ? '学习模式使用只读讲义与课程记忆，不操作桌面；请使用 course_tutor。'
        : undefined);
    } catch (error) {
      throw error;
    }
  };
  ctx.effect(() => {
    const offCreated = root.on('agent/created', ({ agent }) => applyScopeFilter(agent));
    const offSelected = root.on('agent-preset/selected', (id) => applyScopeFilter(root.agents?.get(id)));
    return () => { offCreated(); offSelected(); };
  });
}

export { TutorError, TutorService };
