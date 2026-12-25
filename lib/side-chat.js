// 侧边伴学追问引擎：精简主对话上下文、继承导师性格与风格、支持可视化工具调用与流式输出，并严格控制 Token 消耗。
import { createHash } from 'node:crypto';
import { estimateTokens } from './context-providers.js';
import { assembleTutorPrompt, resolveCompanionPersona, resolvePersona } from './persona.js';
import { classify } from './study-policy.js';
import { recallCard } from './study-runtime.js';

export const SIDE_BUDGET_TOKENS = Object.freeze({
  economy: 1000,
  balanced: 1800,
  detailed: 3200,
});

const MAX_TOOL_STEPS = 3;
const MAX_VISUAL_BYTES = 24_576;
const SIDE_TIMEOUT_MS = 90_000;
const SIDE_REQUEST_SOURCE_KIND = 'plugin:dsh-course-studio:side-chat';

const ALLOWED_VISUAL_TYPES = new Set([
  'studio', 'experiment', 'simulation', 'state', 'scheduler', 'paging',
  'timeline', 'flow', 'compare', 'lanes', 'lab', 'matrix', 'plot',
  'memory', 'tree', 'sequence', 'code', 'image', 'custom', 'html',
]);

const ALLOWED_ACCENTS = new Set(['teal', 'violet', 'amber', 'rose']);

let dshLlmModPromise = null;
async function loadDshLlm() {
  if (!dshLlmModPromise) {
    dshLlmModPromise = import('@deepseek-ai/dsh-llm').catch(() => null);
  }
  return dshLlmModPromise;
}

function textOfMessage(msg) {
  if (!msg) return '';
  if (typeof msg === 'string') return msg;
  if (typeof msg.text === 'string') return msg.text;
  if (typeof msg.content === 'string') return msg.content;
  if (!Array.isArray(msg.content)) return '';
  return msg.content
    .filter((b) => b && b.type === 'text' && typeof b.text === 'string')
    .map((b) => b.text)
    .join('\n');
}

function trimToChars(text, maxChars) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  return s.length <= maxChars ? s : s.slice(0, Math.max(1, maxChars - 1)) + '…';
}

function cardIdOf(sessionId, seq, index, raw) {
  return `${seq}-${index}-${createHash('sha256')
    .update(JSON.stringify([sessionId || '', seq, index, raw]))
    .digest('hex')
    .slice(0, 16)}`;
}

function parseJsonLoose(raw) {
  const src = String(raw || '').trim();
  if (!src) return null;
  try { return JSON.parse(src); } catch { /* ignore */ }
  try { return JSON.parse(src.replace(/,\s*([}\]])/g, '$1')); } catch { /* ignore */ }
  return null;
}

/**
 * 将主对话中的 enhance-lesson JSON 卡片精炼成高信息密度的纯文本提纲，
 * 剔除冗长的绘图采样点、SVG/布局细节与样式字段，大幅节省侧边对话 Token。
 */
export function distillLessonCard(raw, cardId = '') {
  const data = typeof raw === 'string' ? parseJsonLoose(raw) : raw;
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return trimToChars(String(raw || ''), 280);
  }
  const lines = [];
  const head = [
    cardId ? `[讲义卡:${cardId}]` : '[讲义卡]',
    data.title ? `《${trimToChars(data.title, 60)}》` : '',
    data.subtitle ? `（${trimToChars(data.subtitle, 60)}）` : '',
  ].filter(Boolean).join(' ');
  lines.push(head);

  if (data.thesis) {
    const t = typeof data.thesis === 'string' ? data.thesis : data.thesis.text;
    if (t) lines.push(`核心要义：${trimToChars(t, 140)}`);
  }
  if (data.formula && typeof data.formula === 'object') {
    const expr = trimToChars(data.formula.expr || '', 120);
    const note = trimToChars(data.formula.note || '', 100);
    if (expr || note) lines.push(`核心公式：${expr}${note ? '；' + note : ''}`);
  }
  if (Array.isArray(data.points) && data.points.length) {
    const pts = data.points.slice(0, 6).map((p, idx) => {
      if (!p || typeof p !== 'object') return '';
      const title = trimToChars(p.title || `要点${idx + 1}`, 42);
      const body = trimToChars(p.conclusion || p.text || '', 110);
      const vis = p.visual
        ? (typeof p.visual === 'string' ? `[图:${p.visual}]` : `[图:${p.visual.type || 'studio'}${p.visual.topic ? ':' + p.visual.topic : ''}]`)
        : '';
      return `${idx + 1}. ${title}${vis ? ' ' + vis : ''}${body ? '：' + body : ''}`;
    }).filter(Boolean);
    if (pts.length) lines.push('讲解小节：\n' + pts.join('\n'));
  }
  if (data.trap && (data.trap.title || data.trap.text)) {
    lines.push(`易错点：${trimToChars(data.trap.title || '', 30)} ${trimToChars(data.trap.text || '', 100)}`.trim());
  }
  if (data.grading && typeof data.grading === 'object') {
    lines.push(`批改总览：正确 ${data.grading.correct ?? '?'}/${data.grading.total ?? '?'}（${data.grading.percent ?? '?'}%）${data.grading.summary ? '，' + trimToChars(data.grading.summary, 80) : ''}`);
  }
  if (Array.isArray(data.mistakes) && data.mistakes.length) {
    const ms = data.mistakes.slice(0, 4).map((m) => {
      const no = m.no || m.questionNo || '';
      const q = trimToChars(m.prompt || m.heading || '', 55);
      const pit = trimToChars(m.pitfall || m.causeLabel || '', 50);
      return `${no ? no + ' ' : ''}${q}${pit ? '（易错：' + pit + '）' : ''}`;
    }).filter(Boolean);
    if (ms.length) lines.push('错题要点：' + ms.join('；'));
  }
  return lines.join('\n');
}

export function distillAssistantText(text, { sessionId = '', seq = 0 } = {}) {
  const src = String(text || '');
  if (!src) return { text: '', cardIds: [] };
  const cardIds = [];
  let idx = 0;
  const replaced = src.replace(/^```enhance-lesson[ \t]*\r?\n([\s\S]*?)^```[ \t]*\r?$/gm, (_m, body) => {
    const cid = seq > 0 ? cardIdOf(sessionId, seq, idx, body) : `c${idx}`;
    idx += 1;
    cardIds.push(cid);
    return distillLessonCard(body, cid);
  });
  return { text: replaced.trim(), cardIds };
}

/**
 * 读取主会话事件日志（优先活跃内存会话，其次只读持久化句柄）。
 */
export async function readMainSessionEvents(rootCtx, sessionId) {
  if (!rootCtx || !sessionId) return { events: [], liveSession: null };
  try {
    const sessions = rootCtx.get?.('sessions');
    const live = sessions?.get?.(sessionId);
    if (live) {
      if (typeof live.snapshotEvents === 'function') {
        const events = live.snapshotEvents() || [];
        return { events, liveSession: live };
      }
      if (live.surface?.nodes && typeof live.eventAt === 'function') {
        const events = live.surface.nodes.map((seq) => live.eventAt(seq)).filter(Boolean);
        return { events, liveSession: live };
      }
    }
  } catch { /* fallback to persistence */ }

  try {
    const persistence = rootCtx.get?.('sessionPersistence');
    if (persistence && typeof persistence.open === 'function') {
      const handle = await persistence.open(sessionId, 'read');
      try {
        const res = await handle.read();
        return { events: Array.isArray(res?.events) ? res.events : [], liveSession: null };
      } finally {
        await handle.close();
      }
    }
  } catch { /* cold session unreadable */ }

  return { events: [], liveSession: null };
}

/**
 * 格式化前端传来的精确阅读锚点（用户点击的小节/公式/错题或划选文字）。
 */
export function formatAnchorContext(anchor) {
  if (!anchor || typeof anchor !== 'object') return '';
  const parts = [];
  if (anchor.cardTitle) parts.push(`当前讲义：《${trimToChars(anchor.cardTitle, 80)}》`);
  if (anchor.sectionTitle) {
    const kindLabel = anchor.sectionType === 'formula' ? '公式'
      : anchor.sectionType === 'trap' ? '易错辨析'
      : anchor.sectionType === 'mistake' ? '错题'
      : anchor.sectionType === 'selection' ? '划选片段'
      : '小节';
    parts.push(`聚焦${kindLabel}：${trimToChars(anchor.sectionTitle, 80)}`);
  }
  if (anchor.selectedText) parts.push(`学生划选原文：「${trimToChars(anchor.selectedText, 360)}」`);
  if (anchor.formula) parts.push(`相关公式：${trimToChars(anchor.formula, 200)}`);
  if (anchor.excerpt) parts.push(`本节内容摘录：${trimToChars(anchor.excerpt, 620)}`);
  if (anchor.conclusion) parts.push(`本节结论：${trimToChars(anchor.conclusion, 200)}`);
  if (anchor.visualSummary) parts.push(`配套图解：${trimToChars(anchor.visualSummary, 160)}`);
  return parts.join('\n');
}

/**
 * 提取主对话的必要学习上下文，严格受 Token 预算约束（默认均衡 ~1800 tok）。
 */
export async function extractMainContext({
  rootCtx = null,
  sessionId = '',
  tutor = null,
  anchor = null,
  budgetMode = 'balanced',
  contextMode = 'focused',
} = {}) {
  const maxTokens = SIDE_BUDGET_TOKENS[budgetMode] || SIDE_BUDGET_TOKENS.balanced;
  const sections = [];
  let usedTokens = 0;

  let courseId = '';
  let courseTitle = '';
  let chapterId = '';
  let chapterTitle = '';

  // 1. 当前课程与章节轻量状态（~60-100 tokens）
  if (tutor && typeof tutor.status === 'function') {
    try {
      const st = await tutor.status();
      if (st && !st.empty) {
        courseId = st.course?.id || '';
        courseTitle = st.course?.title || '';
        chapterId = st.currentId || '';
        const curCh = Array.isArray(st.chapters) ? st.chapters.find((c) => c.id === chapterId) : null;
        chapterTitle = curCh?.title || '';
        const headLine = [
          courseTitle ? `课程：${courseTitle}` : '',
          chapterTitle ? `当前章：${chapterId} ${chapterTitle}` : '',
          st.priorityNote ? `备注：${trimToChars(st.priorityNote, 90)}` : '',
        ].filter(Boolean).join(' ｜ ');
        if (headLine) {
          sections.push(`[学习进度概览]\n${headLine}`);
          usedTokens += estimateTokens(headLine) + 12;
        }
      }
    } catch { /* ignore status errors */ }
  }

  // 2. 精确阅读锚点（最高优先级，绝不丢弃）
  const anchorText = formatAnchorContext(anchor);
  if (anchorText) {
    sections.push(`[学生正在查看的位置]\n${anchorText}`);
    usedTokens += estimateTokens(anchorText) + 14;
  }

  // 3. 主对话近期必要轮次（仅在 focused 模式下读取，按预算倒序挑选最近轮次）
  let cardCount = 0;
  let turnCount = 0;
  let liveSession = null;
  let events = [];
  if (sessionId) {
    const loaded = await readMainSessionEvents(rootCtx, sessionId);
    events = loaded.events;
    liveSession = loaded.liveSession;
  }

  if (contextMode !== 'anchor_only' && events.length && usedTokens < maxTokens - 120) {
    const rawItems = [];
    for (const ev of events) {
      if (!ev || typeof ev !== 'object') continue;
      if (ev.type === 'user/message') {
        const msg = ev.data?.message;
        // 跳过第三方注入或内部系统消息
        if (msg?.source?.kind && msg.source.kind !== 'user') continue;
        const txt = trimToChars(textOfMessage(msg), 280);
        if (txt) rawItems.push({ role: '学生', text: txt, seq: ev.seq || 0 });
      } else if (ev.type === 'assistant/message') {
        const msg = ev.data?.message;
        const full = textOfMessage(msg);
        if (!full.trim()) continue;
        const { text: distilled, cardIds } = distillAssistantText(full, { sessionId, seq: ev.seq || 0 });
        cardCount += cardIds.length;
        const compact = distilled.length > 900 ? distilled.slice(0, 899) + '…' : distilled;
        if (compact) rawItems.push({ role: '导师', text: compact, seq: ev.seq || 0 });
      } else if (ev.type === 'compaction/summary' || ev.type === 'session/compaction') {
        const summary = trimToChars(ev.data?.summary || textOfMessage(ev.data?.message), 420);
        if (summary) rawItems.push({ role: '历史摘要', text: summary, seq: ev.seq || 0 });
      }
    }

    const picked = [];
    const remaining = Math.max(200, maxTokens - usedTokens - 20);
    let histTokens = 0;
    // 倒序保留最近的对话要点，最多取最近 8 条消息（约 4 轮）
    for (let i = rawItems.length - 1; i >= 0 && picked.length < 8; i -= 1) {
      const item = rawItems[i];
      const line = `${item.role}：${item.text}`;
      const tok = estimateTokens(line) + 6;
      if (histTokens + tok > remaining) {
        if (picked.length === 0) {
          // 至少保底保留最新一条的一部分
          const charAllowance = Math.max(120, Math.floor(remaining * 1.4));
          picked.unshift(`${item.role}：${trimToChars(item.text, charAllowance)}`);
          histTokens += remaining;
        }
        break;
      }
      picked.unshift(line);
      histTokens += tok;
      if (item.role === '导师') turnCount += 1;
    }

    if (picked.length) {
      sections.push(`[主对话近期精简上下文（仅保留核心讲义要点，原卡可用 course_lookup(action="card") 按需查原文）]\n${picked.join('\n\n')}`);
      usedTokens += histTokens + 20;
    }
  }

  const digest = sections.join('\n\n');
  return {
    digest,
    estimatedTokens: estimateTokens(digest),
    maxTokens,
    courseId,
    courseTitle,
    chapterId,
    chapterTitle,
    cardCount,
    turnCount,
    events,
    liveSession,
  };
}

/**
 * 从主会话日志解析当前正在使用的 provider / model / reasoningEffort（镜像 DSH 核心投影规则）。
 */
export function resolveSessionModelFromEvents(events) {
  let pending;
  let lastUsed;
  const loose = (d) => {
    if (!d || typeof d !== 'object') return undefined;
    if (typeof d.provider !== 'string' || !d.provider || typeof d.model !== 'string' || !d.model) return undefined;
    return {
      provider: d.provider,
      model: d.model,
      ...(typeof d.reasoningEffort === 'string' && d.reasoningEffort ? { reasoningEffort: d.reasoningEffort } : {}),
    };
  };
  for (const ev of events || []) {
    if (!ev || typeof ev !== 'object') continue;
    if (ev.type === 'model/selection') {
      const sel = loose(ev.data);
      if (sel) pending = sel;
      continue;
    }
    if (ev.type !== 'request/header') continue;
    const header = ev.data?.header;
    const sel = loose(header?.config);
    if (!sel) continue;
    const isDefaultEffort = header?.adapterDefaults?.reasoningEffort === true;
    lastUsed = {
      provider: sel.provider,
      model: sel.model,
      ...(!isDefaultEffort && sel.reasoningEffort ? { reasoningEffort: sel.reasoningEffort } : {}),
    };
    if (pending && pending.provider === lastUsed.provider && pending.model === lastUsed.model && pending.reasoningEffort === lastUsed.reasoningEffort) {
      pending = undefined;
    }
  }
  return pending || lastUsed;
}

export async function resolveSideModelRoute(rootCtx, sessionId, events = []) {
  const fromEvents = resolveSessionModelFromEvents(events);
  if (fromEvents) return fromEvents;

  try {
    const agent = rootCtx?.get?.('agents')?.get?.(sessionId);
    const opts = agent?.options;
    if (opts && typeof opts.provider === 'string' && opts.provider && typeof opts.model === 'string' && opts.model) {
      return { provider: opts.provider, model: opts.model };
    }
  } catch { /* ignore */ }

  try {
    const def = rootCtx?.get?.('agentDefaultModel')?.currentSelection?.();
    if (def && typeof def.provider === 'string' && def.provider && typeof def.model === 'string' && def.model) {
      return { provider: def.provider, model: def.model };
    }
  } catch { /* ignore */ }

  return null;
}

/**
 * 为侧边追问安全选择推理强度（不向非推理模型传非法 effort；默认轻量档省 Token 与延迟）。
 */
export async function resolveSideEffort(llm, route, { question = '', reasoningMode = 'auto', signal } = {}) {
  if (!llm || !route) return undefined;
  let info = null;
  if (typeof llm.resolveModelInfo === 'function') {
    try {
      info = await llm.resolveModelInfo(route.provider, route.model, signal);
    } catch { info = null; }
  }
  const efforts = info?.reasoning?.efforts;
  if (!Array.isArray(efforts) || !efforts.length) return undefined;

  const findEffort = (wanted) => {
    if (!wanted) return undefined;
    return efforts.find((e) => (typeof e === 'string' ? e : e?.id) === wanted);
  };
  const idOf = (e) => (typeof e === 'string' ? e : e?.id);

  if (reasoningMode === 'follow') {
    const matched = findEffort(route.reasoningEffort);
    return matched ? idOf(matched) : undefined;
  }

  let wanted = reasoningMode;
  if (reasoningMode === 'auto') {
    const task = classify(String(question || ''), undefined);
    if (task === 'proof' || task === 'code' || task === 'synthesis') wanted = 'medium';
    else wanted = 'low';
  }

  const nonThinking = new Set(['off', 'none', 'disabled', '0']);
  const thinkingIds = efforts
    .map(idOf)
    .filter((id) => typeof id === 'string' && id && !nonThinking.has(id.toLowerCase()));
  if (!thinkingIds.length) return undefined;
  if (thinkingIds.includes(wanted)) return wanted;
  // 若模型没有 low，退回最低一档开启思考的档位（绝不切到 off/none 以保护缓存）
  if (wanted === 'low') return thinkingIds[0];
  return undefined;
}

/**
 * 组装侧边追问专用系统提示词：
 * 精简核心职责 + 完整继承导师人设、11 维风格、教学策略、长期偏好与手写补充。
 */
export function buildSideSystemPrompt(settings, { courseId = null, allowVisualTools = true } = {}) {
  const base = [
    '# 学习模式 · 侧边伴学追问',
    '你是正在主对话授课的同一位中文课程导师。学生在阅读主讲解卡时遇到不明白的地方，在右侧边栏向你随时追问，目的是不打断其阅读位置。',
    '',
    '## 回答原则',
    '- **直接解答卡壳点**：紧扣「学生正在查看的位置」与主对话上下文，直接讲清为什么、怎么用或换一个更直观的例子/反例，不要重放整章讲义。',
    '- **诚实有据**：只依据当前主对话上下文和课程资料作答；若上下文缺少原文细节或精确数字，先调用 `course_lookup` 核对，绝不编造出处或公式。',
    '- **精炼省流**：侧边栏宽度较窄，段落短、层次清晰；行内公式用 `$...$`，独立公式用 `$$...$$`。',
    '- **只读边界**：侧边追问只做答疑与图示辅助，不负责测验交卷、判分或推进章节；若学生要交卷或切章，提醒回到主对话操作。',
  ];

  if (allowVisualTools) {
    base.push(
      '',
      '## 可视化工具调用（按需使用）',
      '- 当概念用交互图解、对照表、时间轴、流程图、分层图、函数曲线、物理/化学/数学/信号模拟能一眼看懂，或学生明确要求「画图/演示/可视化」时，调用 `side_visualize` 工具直接在侧边栏渲染可缩放交互图解卡。',
      '- `side_visualize` 的 `visual` 字段支持：`{"type":"studio","topic":"..."}`（跨学科模型如函数/微积分/概率/电路/力学/化学实验等）、`{"type":"compare","columns":[...],"rows":[...]}`、`{"type":"flow","nodes":[...],"edges":[...]}`、`{"type":"timeline",...}`、`{"type":"lanes",...}`、`{"type":"state",...}`、`{"type":"scheduler",...}`、`{"type":"paging",...}`、`{"type":"matrix",...}`、`{"type":"plot",...}`、`{"type":"tree",...}`、`{"type":"sequence",...}`、`{"type":"code",...}`、`{"type":"experiment",...}`、`{"type":"custom",...}`。',
      '- 调用 `side_visualize` 成功后，图解已展示给学生，后续回复只需简短说明观察重点与结论，切勿重复输出 JSON。',
      '- 简单的一句话解释不必硬画图，以免浪费 Token。',
    );
  }

  const sidePersona = resolveCompanionPersona(settings?.sideChatConfig);
  const inherited = assembleTutorPrompt(settings || {}, { courseId, isSide: true });
  if (sidePersona.independent) {
    base[1] = `你是伴读「${sidePersona.name}」。主对话的讲义与测验是由主讲导师写的，不是你说的；请用你自己的伴读性格与语气在右侧边栏 1 对 1 答疑，不要模仿主讲导师的正式口吻。`;
    const roleLines = [
      `伴读人设（${sidePersona.name}）：${sidePersona.prompt}`,
      ...(sidePersona.voiceAnchor ? [`语气参考锚点：${sidePersona.voiceAnchor}`] : []),
    ];
    base.push('', '## 独立伴读人设（防出戏边界：不要滑回主讲导师口吻）', roleLines.join('\n'));
    if (inherited) base.push('', '## 学员长期偏好与补充要求', inherited);
  } else if (inherited) {
    base.push('', '## 继承的导师性格、风格与长期偏好（必须保持与主对话一致）', inherited);
  }
  return base.join('\n');
}

/**
 * 侧边追问专用轻量工具集（仅 2 个高价值工具，保持极小 schema Token 占用）。
 */
export function buildSideTools({ allowVisualTools = true } = {}) {
  const tools = [];
  if (allowVisualTools) {
    tools.push({
      name: 'side_visualize',
      description: '在侧边对话中直接渲染一张可缩放的交互可视化讲解卡（支持 studio/compare/flow/timeline/lanes/state/scheduler/paging/matrix/plot/tree/sequence/code/experiment/custom 等全部图解类型）。',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: '图解卡片标题（概念全称，简洁明了）。' },
          subtitle: { type: 'string', description: '可选一句直击疑问的副标题。' },
          accent: { type: 'string', enum: ['teal', 'violet', 'amber', 'rose'], description: '配色主题，默认 teal。' },
          thesis: { type: 'string', description: '可选一句话核心结论。' },
          formula: {
            type: 'object',
            description: '可选核心公式块。',
            properties: {
              label: { type: 'string' },
              expr: { type: 'string', description: 'TeX 公式源码' },
              note: { type: 'string' },
              legend: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: { symbol: { type: 'string' }, text: { type: 'string' } },
                  required: ['symbol', 'text'],
                },
              },
            },
            required: ['expr'],
          },
          visual: {
            anyOf: [
              { type: 'string' },
              { type: 'object', additionalProperties: true },
            ],
            description: '可视化定义对象（如 {"type":"compare","columns":[...],"rows":[...]} 或 {"type":"studio","topic":"正态分布"}）或 "auto"。',
          },
          steps: {
            type: 'array',
            description: '可选推导或观察步骤（字符串或 {text, math}）。',
            items: {
              anyOf: [
                { type: 'string' },
                { type: 'object', properties: { text: { type: 'string' }, math: { type: 'string' } } },
              ],
            },
          },
          conclusion: { type: 'string', description: '可选图解下方的一句话关键结论或边界提示。' },
        },
        required: ['title', 'visual'],
        additionalProperties: false,
      },
    });
  }

  tools.push({
    name: 'course_lookup',
    description: '只读查阅当前课程资料、目录或主会话原始讲义卡（不可修改学习进度）。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['search', 'catalog', 'status', 'card'], description: 'search 检索课件原文，catalog 查目录，status 查当前章节进度，card 按 cardId 查主会话原卡。' },
        query: { type: 'string', description: 'search 关键词或问题。' },
        chapterId: { type: 'string', description: '可选限定章节 ID。' },
        sourceId: { type: 'string', description: '可选限定资料 ID。' },
        page: { type: 'integer', minimum: 1, description: '可选原课件页码。' },
        cardId: { type: 'string', description: '仅 card：摘要中标注的原卡编号。' },
        limit: { type: 'integer', minimum: 1, maximum: 4, description: '最多返回条数，默认 2。' },
      },
      required: ['action'],
      additionalProperties: false,
    },
  });

  return tools;
}

/**
 * 将 side_visualize 工具入参规范化为客户端 LessonCard 可直接渲染的 enhance-lesson v2 对象。
 */
export function normalizeSideVisualCard(args) {
  if (!args || typeof args !== 'object' || Array.isArray(args)) {
    return { error: 'side_visualize 参数必须是对象。' };
  }
  const title = trimToChars(args.title || '', 80);
  if (!title) return { error: 'side_visualize 缺少 title。' };
  const visual = args.visual;
  if (visual == null) return { error: 'side_visualize 缺少 visual 定义。' };
  if (typeof visual === 'object') {
    const t = String(visual.type || '').trim();
    if (!t || !ALLOWED_VISUAL_TYPES.has(t)) {
      return { error: `不支持的 visual.type="${t}"。` };
    }
  } else if (typeof visual !== 'string' || !visual.trim()) {
    return { error: 'visual 必须是非空字符串（如 "auto"）或合法图解对象。' };
  }

  const card = {
    version: 2,
    eyebrow: '侧边图解',
    accent: ALLOWED_ACCENTS.has(args.accent) ? args.accent : 'teal',
    title,
    ...(args.subtitle ? { subtitle: trimToChars(args.subtitle, 140) } : {}),
    ...(args.thesis ? { thesis: trimToChars(args.thesis, 240) } : {}),
    ...(args.formula && typeof args.formula === 'object' && args.formula.expr ? { formula: args.formula } : {}),
    points: [{
      title: args.subtitle ? title : '交互图解演示',
      visual,
      ...(Array.isArray(args.steps) && args.steps.length ? { steps: args.steps.slice(0, 8) } : {}),
      ...(args.conclusion ? { conclusion: trimToChars(args.conclusion, 280) } : {}),
    }],
  };

  const serialized = JSON.stringify(card);
  if (Buffer.byteLength(serialized, 'utf8') > MAX_VISUAL_BYTES) {
    return { error: '图解数据体积超过 24KB 上限，请精简数据点或改用参数表达式。' };
  }
  const visualType = typeof visual === 'string' ? visual : String(visual.type || 'studio');
  return { ok: true, card, visualType };
}

export async function executeSideTool(name, rawArgs, { tutor = null, liveSession = null, allowVisualTools = true } = {}) {
  const args = typeof rawArgs === 'string' ? (parseJsonLoose(rawArgs) || {}) : (rawArgs || {});

  if (name === 'side_visualize') {
    if (!allowVisualTools) {
      return { ok: false, result: { error: '用户已在设置中关闭侧边可视化工具调用，请改用文字与公式解释。' } };
    }
    const built = normalizeSideVisualCard(args);
    if (!built.ok) {
      return { ok: false, result: { error: built.error } };
    }
    return {
      ok: true,
      visualCard: built.card,
      summary: `已渲染交互图解「${built.card.title}」（${built.visualType}）`,
      result: {
        ok: true,
        displayed: true,
        title: built.card.title,
        visualType: built.visualType,
        note: '图解已直接呈现在侧边对话中，请简明说明观察重点，勿重复输出 JSON。',
      },
    };
  }

  if (name === 'course_lookup') {
    const action = String(args.action || '').trim();
    if (!['search', 'catalog', 'status', 'card'].includes(action)) {
      return { ok: false, result: { error: '侧边对话仅允许只读操作（search / catalog / status / card）。' } };
    }
    if (action === 'card') {
      const recalled = recallCard(liveSession, args.cardId);
      if (recalled.error) return { ok: false, result: recalled };
      return {
        ok: true,
        summary: `已回读原卡 ${args.cardId}`,
        result: { cardId: recalled.cardId, raw: trimToChars(recalled.raw, 4000) },
      };
    }
    if (!tutor) {
      return { ok: false, result: { error: '当前未加载课程知识库。' } };
    }
    try {
      if (action === 'status') {
        const s = await tutor.status();
        const brief = {
          empty: s.empty,
          course: s.course,
          currentId: s.currentId,
          chapters: (s.chapters || []).map(({ id, title, status }) => ({ id, title, status })),
        };
        return { ok: true, summary: `已查阅课程进度（${s.course?.title || '未建课'}）`, result: brief };
      }
      if (action === 'catalog') {
        const res = await tutor.lookup({
          action: 'catalog',
          chapterId: args.chapterId,
          sourceId: args.sourceId,
          limit: Math.min(Number(args.limit) || 6, 8),
        });
        return { ok: true, summary: '已查阅课程目录', result: res };
      }
      const res = await tutor.lookup({
        action: 'search',
        query: args.query,
        chapterId: args.chapterId,
        sourceId: args.sourceId,
        page: args.page,
        limit: Math.min(Number(args.limit) || 2, 4),
        budget: 520,
      });
      return {
        ok: true,
        summary: `检索「${trimToChars(args.query || args.sourceId || '课件', 24)}」命中 ${res?.hits?.length ?? 0} 条`,
        result: res,
      };
    } catch (error) {
      return { ok: false, result: { error: String(error?.message || error) } };
    }
  }

  return { ok: false, result: { error: `侧边对话不支持调用工具 "${name}"。` } };
}

/**
 * 压缩历史消息中的冗长内容并保持首条主对话快照前缀稳定（提升 Prompt Cache 命中率）。
 */
export function prepareSideMessages({
  history = [],
  question = '',
  pinnedContext = '',
  freshContext = '',
  anchorDelta = '',
  maxHistoryTurns = 6,
  dshLlm = null,
} = {}) {
  const mkUser = (text) => {
    if (dshLlm && typeof dshLlm.createUserMessage === 'function') {
      return dshLlm.createUserMessage({
        content: [{ type: 'text', text }],
        source: { kind: SIDE_REQUEST_SOURCE_KIND, form: 'catalog' },
      });
    }
    return {
      role: 'user',
      content: [{ type: 'text', text }],
      source: { kind: SIDE_REQUEST_SOURCE_KIND, form: 'catalog' },
    };
  };
  const mkAssistant = (text) => ({
    role: 'assistant',
    content: [{ type: 'text', text }],
  });

  const cleanHistory = Array.isArray(history)
    ? history.filter((m) => m && (m.role === 'user' || m.role === 'assistant') && (typeof m.text === 'string' || Array.isArray(m.visualCards)))
    : [];

  // 滑动窗口：最多保留最近 maxHistoryTurns * 2 条消息，较旧的图解折叠为 1 行标记
  const maxEntries = Math.max(2, Math.min(24, maxHistoryTurns * 2));
  const sliced = cleanHistory.length > maxEntries ? cleanHistory.slice(-maxEntries) : cleanHistory;

  const messages = [];
  // 将主对话精简上下文固定在前缀第一条，多轮追问时稳定命中前缀缓存
  const baseContext = pinnedContext || freshContext;
  if (baseContext) {
    messages.push(mkUser(`<main_lesson_context>\n${baseContext}\n</main_lesson_context>\n以上是主对话的精简学习上下文，请基于此回答我接下来的侧边追问。`));
    messages.push(mkAssistant('好的，我已了解你当前正在看的讲解内容。请直接说出哪里卡住了。'));
  }

  for (let i = 0; i < sliced.length; i += 1) {
    const item = sliced[i];
    const isOlder = i < sliced.length - 4;
    if (item.role === 'user') {
      const t = trimToChars(item.text || '', isOlder ? 240 : 800);
      if (t) messages.push(mkUser(t));
    } else {
      let body = String(item.text || '');
      // 剔除历史中的 enhance-lesson 大 JSON，避免多轮雪球式消耗 Token
      body = body.replace(/```enhance-lesson[\s\S]*?```/g, '[已展示交互图解]').trim();
      const visNotes = Array.isArray(item.visualCards) && item.visualCards.length
        ? item.visualCards.map((c) => `[已展示图解：${c?.title || '图解'}]`).join(' ')
        : '';
      const combined = [body, visNotes].filter(Boolean).join('\n');
      const compact = trimToChars(combined, isOlder ? 260 : 1200);
      if (compact) messages.push(mkAssistant(compact));
    }
  }

  const currentUserParts = [];
  if (anchorDelta) {
    currentUserParts.push(`<reading_focus_update>\n${anchorDelta}\n</reading_focus_update>`);
  }
  currentUserParts.push(String(question || '').trim());
  messages.push(mkUser(currentUserParts.join('\n\n')));

  return {
    messages,
    contextSnapshot: baseContext,
    trimmedCount: Math.max(0, cleanHistory.length - sliced.length),
  };
}

/**
 * 兼容 DSH 原生 BlockAssembler 与通用流式 chunk 的轻量组装器。
 */
function createStreamAssembler(dshLlm) {
  const native = dshLlm && typeof dshLlm.BlockAssembler === 'function' ? new dshLlm.BlockAssembler() : null;
  let text = '';
  const toolMap = new Map();
  const toolOrder = [];
  let finish = { kind: 'stop' };
  const usage = { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 };

  function recordUsage(u) {
    if (!u || typeof u !== 'object') return;
    const inp = u.inputTokens ?? u.promptTokens ?? u.prompt_tokens ?? ((u.uncachedInputTokens ?? 0) + (u.cacheReadTokens ?? 0) + (u.cacheWriteTokens ?? 0));
    const out = u.outputTokens ?? u.completionTokens ?? u.completion_tokens ?? 0;
    const cr = u.cacheReadTokens ?? u.cachedInputTokens ?? u.cache_read_input_tokens ?? 0;
    const cw = u.cacheWriteTokens ?? u.cache_creation_input_tokens ?? 0;
    if (Number.isFinite(inp) && inp > 0) usage.inputTokens = inp;
    if (Number.isFinite(out) && out > 0) usage.outputTokens = out;
    if (Number.isFinite(cr) && cr > 0) usage.cacheReadTokens = cr;
    if (Number.isFinite(cw) && cw > 0) usage.cacheWriteTokens = cw;
  }

  function push(chunk) {
    if (native) {
      try { native.push(chunk); } catch { /* fallback still records */ }
    }
    if (!chunk || typeof chunk !== 'object') return '';
    if (chunk.usage) recordUsage(chunk.usage);
    if (chunk.type === 'usage') recordUsage(chunk);

    let deltaText = '';
    if (chunk.type === 'text-delta' || chunk.type === 'text_delta') {
      deltaText = String(chunk.delta ?? chunk.text ?? '');
      text += deltaText;
    } else if (chunk.type === 'text' && typeof chunk.text === 'string') {
      deltaText = chunk.text;
      text += deltaText;
    } else if (chunk.type === 'tool-call-start' || chunk.type === 'tool_call_start') {
      const id = String(chunk.id || chunk.callId || `call_${toolOrder.length + 1}`);
      if (!toolMap.has(id)) {
        toolOrder.push(id);
        toolMap.set(id, { id, name: String(chunk.name || chunk.toolName || ''), argsText: '', argsObj: null });
      }
    } else if (chunk.type === 'tool-call-delta' || chunk.type === 'tool_call_delta') {
      const id = String(chunk.id || chunk.callId || toolOrder[toolOrder.length - 1] || '');
      const entry = toolMap.get(id);
      if (entry) entry.argsText += String(chunk.delta ?? chunk.argumentsDelta ?? '');
    } else if (chunk.type === 'tool-call-end' || chunk.type === 'tool_call_end') {
      const id = String(chunk.id || chunk.callId || toolOrder[toolOrder.length - 1] || '');
      const entry = toolMap.get(id);
      if (entry && chunk.arguments !== undefined) {
        if (typeof chunk.arguments === 'string') entry.argsText = chunk.arguments;
        else entry.argsObj = chunk.arguments;
      }
    } else if (chunk.type === 'tool-call' || chunk.type === 'tool_use') {
      const id = String(chunk.id || chunk.callId || `call_${toolOrder.length + 1}`);
      if (!toolMap.has(id)) toolOrder.push(id);
      toolMap.set(id, {
        id,
        name: String(chunk.name || chunk.toolName || ''),
        argsText: typeof chunk.arguments === 'string' ? chunk.arguments : '',
        argsObj: typeof chunk.arguments === 'object' && chunk.arguments !== null ? chunk.arguments : (chunk.input ?? null),
      });
    } else if (chunk.type === 'finish' || chunk.type === 'done') {
      if (chunk.finish) finish = chunk.finish;
      else if (chunk.reason) finish = { kind: chunk.reason };
    } else if (chunk.type === 'error') {
      finish = { kind: 'error', failure: { message: String(chunk.error?.message || chunk.message || '模型返回错误') } };
    }
    return deltaText;
  }

  function finalize() {
    if (native) {
      const blocks = native.blocks?.() || [];
      const nativeFinish = native.finish;
      const nativeUsage = native.usage;
      if (nativeUsage) recordUsage(nativeUsage);
      const toolCalls = blocks
        .filter((b) => b && (b.type === 'tool-call' || b.type === 'tool_use'))
        .map((b) => ({
          id: String(b.id || b.callId || ''),
          name: String(b.name || ''),
          arguments: b.arguments ?? b.input ?? {},
        }));
      const nativeText = blocks.filter((b) => b && b.type === 'text').map((b) => b.text || '').join('');
      return {
        blocks,
        text: nativeText || text,
        toolCalls,
        finish: nativeFinish || finish,
        usage,
      };
    }

    const blocks = [];
    if (text) blocks.push({ type: 'text', text });
    const toolCalls = [];
    for (const id of toolOrder) {
      const entry = toolMap.get(id);
      if (!entry || !entry.name) continue;
      const parsedArgs = entry.argsObj ?? (entry.argsText ? (parseJsonLoose(entry.argsText) || {}) : {});
      const tc = { type: 'tool-call', id: entry.id, name: entry.name, arguments: parsedArgs };
      blocks.push(tc);
      toolCalls.push({ id: entry.id, name: entry.name, arguments: parsedArgs });
    }
    return { blocks, text, toolCalls, finish, usage };
  }

  return { push, finalize };
}

function buildToolResultMessage(dshLlm, { toolCallId, toolName, contentText, isError = false }) {
  if (dshLlm && typeof dshLlm.createToolResultMessage === 'function') {
    return dshLlm.createToolResultMessage({
      toolCallId,
      toolName,
      content: [{ type: 'text', text: contentText }],
      isError,
    });
  }
  return {
    role: 'tool',
    toolCallId,
    toolName,
    content: [{ type: 'text', text: contentText }],
    isError,
  };
}

/**
 * 执行一轮侧边伴学追问（流式回调 + 最多 3 步只读/可视化工具循环）。
 */
export async function runSideChatTurn({
  rootCtx,
  settingsStore,
  tutor = null,
  sessionId = '',
  question = '',
  history = [],
  anchor = null,
  pinnedContext = '',
  anchorDelta = '',
  contextMode = 'focused',
  signal,
  emit = () => {},
}) {
  const cleanQuestion = String(question || '').trim();
  if (!cleanQuestion) {
    throw Object.assign(new Error('请输入你想追问的问题。'), { statusCode: 400, code: 'EMPTY_QUESTION' });
  }
  if (cleanQuestion.length > 8000) {
    throw Object.assign(new Error('单次追问内容过长，请精简至 8000 字以内。'), { statusCode: 400, code: 'QUESTION_TOO_LONG' });
  }

  const llm = rootCtx?.get?.('llm');
  if (!llm || typeof llm.stream !== 'function') {
    throw Object.assign(new Error('当前宿主未提供 LLM 流式服务，暂时无法发起侧边追问。'), { statusCode: 503, code: 'LLM_UNAVAILABLE' });
  }

  const settings = settingsStore.get();
  const sideCfg = settings.sideChatConfig || {};
  const allowVisualTools = sideCfg.allowVisualTools !== false;
  const budgetMode = sideCfg.contextBudget || 'balanced';
  const reasoningMode = sideCfg.reasoningMode || 'auto';
  const maxHistoryTurns = sideCfg.maxHistoryTurns || 6;

  // 1. 提取主对话必要上下文（精简、限预算）
  const mainCtx = await extractMainContext({
    rootCtx,
    sessionId,
    tutor,
    anchor,
    budgetMode,
    contextMode,
  });

  // 2. 解析当前会话使用的模型路由与安全推理档位
  const route = await resolveSideModelRoute(rootCtx, sessionId, mainCtx.events);
  if (!route) {
    throw Object.assign(new Error('尚未检测到当前会话的模型配置，请先在主对话发送一条消息或选择默认模型。'), { statusCode: 503, code: 'MODEL_UNAVAILABLE' });
  }
  const reasoningEffort = await resolveSideEffort(llm, route, {
    question: cleanQuestion,
    reasoningMode,
    signal,
  });

  const dshLlm = await loadDshLlm();
  const system = buildSideSystemPrompt(settings, {
    courseId: mainCtx.courseId || null,
    allowVisualTools,
  });
  const tools = buildSideTools({ allowVisualTools });
  const persona = resolvePersona(settings.personaId, settings.customPersonas);

  const prepared = prepareSideMessages({
    history,
    question: cleanQuestion,
    pinnedContext,
    freshContext: mainCtx.digest,
    anchorDelta,
    maxHistoryTurns,
    dshLlm,
  });

  const estimatedPromptTokens = estimateTokens(system)
    + prepared.messages.reduce((sum, m) => sum + estimateTokens(textOfMessage(m)) + 8, 0);

  emit('meta', {
    provider: route.provider,
    model: route.model,
    reasoningEffort: reasoningEffort || null,
    personaName: persona?.name || '默认导师',
    courseTitle: mainCtx.courseTitle,
    chapterTitle: mainCtx.chapterTitle,
    contextSnapshot: prepared.contextSnapshot,
    estimatedContextTokens: mainCtx.estimatedTokens,
    estimatedPromptTokens,
    trimmedCount: prepared.trimmedCount,
  });

  const loopMessages = [...prepared.messages];
  const visualCards = [];
  const toolEvents = [];
  let accumulatedText = '';
  const totalUsage = { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 };

  const timeout = AbortSignal.timeout(SIDE_TIMEOUT_MS);
  const callSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;

  for (let step = 0; step < MAX_TOOL_STEPS; step += 1) {
    if (callSignal.aborted) {
      throw Object.assign(new Error(signal?.aborted ? '已停止本次回答' : '模型响应超时，请稍后重试'), {
        statusCode: signal?.aborted ? 499 : 504,
        code: signal?.aborted ? 'ABORTED' : 'TIMEOUT',
      });
    }

    const assembler = createStreamAssembler(dshLlm);
    const requestOptions = {
      provider: route.provider,
      model: route.model,
      ...(sessionId ? { sessionId } : {}),
      messages: loopMessages,
      system,
      tools,
      maxTokens: 2048,
      signal: callSignal,
      ...(reasoningEffort ? { reasoningEffort } : {}),
    };

    for await (const chunk of llm.stream(requestOptions)) {
      const delta = assembler.push(chunk);
      if (delta) {
        accumulatedText += delta;
        emit('delta', { text: delta });
      }
    }

    const stepResult = assembler.finalize();
    totalUsage.inputTokens += stepResult.usage.inputTokens || 0;
    totalUsage.outputTokens += stepResult.usage.outputTokens || 0;
    totalUsage.cacheReadTokens += stepResult.usage.cacheReadTokens || 0;
    totalUsage.cacheWriteTokens += stepResult.usage.cacheWriteTokens || 0;

    if (stepResult.finish?.kind === 'error') {
      throw Object.assign(
        new Error(stepResult.finish.failure?.message || '模型调用失败'),
        { statusCode: 502, code: 'LLM_ERROR' },
      );
    }

    // 没有工具调用 -> 结束循环
    if (!stepResult.toolCalls.length) {
      if (!accumulatedText && stepResult.text) {
        accumulatedText = stepResult.text;
        emit('delta', { text: stepResult.text });
      }
      break;
    }

    // 有工具调用 -> 执行并把结果喂回下一轮
    loopMessages.push({
      role: 'assistant',
      content: stepResult.blocks.length
        ? stepResult.blocks
        : [
            ...(stepResult.text ? [{ type: 'text', text: stepResult.text }] : []),
            ...stepResult.toolCalls.map((tc) => ({ type: 'tool-call', id: tc.id, name: tc.name, arguments: tc.arguments })),
          ],
    });

    for (const tc of stepResult.toolCalls) {
      const label = tc.name === 'side_visualize'
        ? `正在生成交互图解：${trimToChars(tc.arguments?.title || '示意图', 32)}`
        : tc.name === 'course_lookup'
          ? `正在查阅课程资料（${tc.arguments?.action || 'search'}）`
          : `正在调用 ${tc.name}`;
      emit('tool_start', { id: tc.id, name: tc.name, label });

      const exec = await executeSideTool(tc.name, tc.arguments, {
        tutor,
        liveSession: mainCtx.liveSession,
        allowVisualTools,
      });

      if (exec.visualCard) visualCards.push(exec.visualCard);
      const evRecord = {
        id: tc.id,
        name: tc.name,
        ok: Boolean(exec.ok),
        summary: exec.summary || (exec.ok ? '已完成' : exec.result?.error || '调用失败'),
        ...(exec.visualCard ? { visualCard: exec.visualCard } : {}),
      };
      toolEvents.push(evRecord);
      emit('tool_result', evRecord);

      loopMessages.push(buildToolResultMessage(dshLlm, {
        toolCallId: tc.id,
        toolName: tc.name,
        contentText: JSON.stringify(exec.result),
        isError: !exec.ok,
      }));
    }

    // 若多步工具调用后仍有正文输出，在两段文字间补换行
    if (accumulatedText && !accumulatedText.endsWith('\n')) {
      accumulatedText += '\n\n';
      emit('delta', { text: '\n\n' });
    }
  }

  // 若模型未回报精确 usage，用本地估算补齐，让用户始终能看到透明的 Token 消耗
  const finalUsage = {
    inputTokens: totalUsage.inputTokens || estimatedPromptTokens,
    outputTokens: totalUsage.outputTokens || estimateTokens(accumulatedText),
    cacheReadTokens: totalUsage.cacheReadTokens || 0,
    cacheWriteTokens: totalUsage.cacheWriteTokens || 0,
    estimated: totalUsage.inputTokens === 0,
    estimatedContextTokens: mainCtx.estimatedTokens,
  };
  finalUsage.totalTokens = finalUsage.inputTokens + finalUsage.outputTokens;

  emit('usage', finalUsage);
  const donePayload = {
    text: accumulatedText.trim(),
    visualCards,
    toolEvents,
    usage: finalUsage,
    provider: route.provider,
    model: route.model,
    reasoningEffort: reasoningEffort || null,
    contextSnapshot: prepared.contextSnapshot,
  };
  emit('done', donePayload);
  return donePayload;
}

/**
 * 为 index.js 创建侧边追问 HTTP 路由集合：
 * - POST /course-studio/api/side-chat/context（预览精简上下文与 Token 估算）
 * - POST /course-studio/api/side-chat/stream（SSE 流式追问 + 可视化工具调用）
 * - POST /course-studio/api/side-chat/note（零 Token 一键记入提问本）
 */
export function createSideChatHandlers({ rootCtx, settingsStore, tutor }) {
  async function readBody(req, maxBytes = 262_144) {
    let raw = '';
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > maxBytes) throw Object.assign(new Error('请求体过大'), { statusCode: 413 });
    }
    return raw ? JSON.parse(raw) : {};
  }

  function sendJson(res, status, body) {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(body));
  }

  return {
    async contextHandler(req, res) {
      if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return sendJson(res, 405, { error: 'Method Not Allowed' });
      }
      try {
        const body = await readBody(req);
        const settings = settingsStore.get();
        const sideCfg = settings.sideChatConfig || {};
        const ctxData = await extractMainContext({
          rootCtx,
          sessionId: String(body.sessionId || ''),
          tutor,
          anchor: body.anchor || null,
          budgetMode: body.budgetMode || sideCfg.contextBudget || 'balanced',
          contextMode: body.contextMode || 'focused',
        });
        const persona = resolvePersona(settings.personaId, settings.customPersonas);
        const route = await resolveSideModelRoute(rootCtx, String(body.sessionId || ''), ctxData.events);
        return sendJson(res, 200, {
          ok: true,
          estimatedTokens: ctxData.estimatedTokens,
          maxTokens: ctxData.maxTokens,
          courseTitle: ctxData.courseTitle,
          chapterId: ctxData.chapterId,
          chapterTitle: ctxData.chapterTitle,
          cardCount: ctxData.cardCount,
          turnCount: ctxData.turnCount,
          personaName: persona?.name || '默认导师',
          model: route?.model || '',
          provider: route?.provider || '',
          sideChatConfig: sideCfg,
        });
      } catch (error) {
        return sendJson(res, error?.statusCode || 500, { ok: false, error: String(error?.message || error) });
      }
    },

    async streamHandler(req, res) {
      if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return sendJson(res, 405, { error: 'Method Not Allowed' });
      }
      let body;
      try {
        body = await readBody(req);
      } catch (error) {
        return sendJson(res, error?.statusCode || 400, { ok: false, error: String(error?.message || error) });
      }

      const controller = new AbortController();
      const onClose = () => { if (!res.writableEnded) controller.abort(); };
      req.once?.('close', onClose);
      res.once?.('close', onClose);

      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();

      const writeEvent = (event, data) => {
        if (res.writableEnded || res.destroyed) return;
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      };

      try {
        await runSideChatTurn({
          rootCtx,
          settingsStore,
          tutor,
          sessionId: String(body.sessionId || ''),
          question: body.question || '',
          history: Array.isArray(body.history) ? body.history : [],
          anchor: body.anchor || null,
          pinnedContext: typeof body.pinnedContext === 'string' ? body.pinnedContext : '',
          anchorDelta: typeof body.anchorDelta === 'string' ? body.anchorDelta : '',
          contextMode: body.contextMode === 'anchor_only' ? 'anchor_only' : 'focused',
          signal: controller.signal,
          emit: writeEvent,
        });
      } catch (error) {
        writeEvent('error', {
          message: String(error?.message || error),
          code: error?.code || 'SIDE_CHAT_ERROR',
        });
      } finally {
        req.off?.('close', onClose);
        res.off?.('close', onClose);
        if (!res.writableEnded) res.end();
      }
    },

    async noteHandler(req, res) {
      if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return sendJson(res, 405, { error: 'Method Not Allowed' });
      }
      try {
        const body = await readBody(req);
        if (!tutor || typeof tutor.note !== 'function') {
          return sendJson(res, 503, { ok: false, error: '当前未加载课程记忆服务。' });
        }
        const content = String(body.content || '').trim();
        if (!content) return sendJson(res, 400, { ok: false, error: '记录内容不能为空。' });
        const result = await tutor.note({
          kind: body.kind === 'teaching' ? 'teaching' : 'question',
          content: content.slice(0, 2000),
          chapterId: body.chapterId || undefined,
          status: body.status === 'open' ? 'open' : 'resolved',
        });
        return sendJson(res, 200, { ok: true, result });
      } catch (error) {
        return sendJson(res, error?.statusCode || 500, { ok: false, error: String(error?.message || error) });
      }
    },

    async renameHandler(req, res) {
      if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return sendJson(res, 405, { error: 'Method Not Allowed' });
      }
      try {
        const body = await readBody(req);
        const sessionId = String(body.sessionId || '').trim();
        const title = String(body.title || '伴读').trim().slice(0, 40) || '伴读';
        if (!sessionId) return sendJson(res, 400, { ok: false, error: '缺少 sessionId。' });
        const session = rootCtx?.get?.('sessions')?.get?.(sessionId);
        const titleSvc = rootCtx?.get?.('sessionTitle');
        if (session && titleSvc && typeof titleSvc.rename === 'function') {
          const renamed = titleSvc.rename(session, title);
          return sendJson(res, 200, { ok: true, title: renamed?.title || title });
        }
        return sendJson(res, 200, { ok: false, skipped: true });
      } catch (error) {
        return sendJson(res, error?.statusCode || 500, { ok: false, error: String(error?.message || error) });
      }
    },
  };
}
