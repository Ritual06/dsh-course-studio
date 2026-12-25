// 导师人设预设、独立风格调节、教学策略及无冲突提示词组装。
// 原则：默认档不注入废话以节省 token；显式风格覆盖人设基线；
// 聊天记忆偏好与手写提示词补充拥有最高优先级。

export const BUILTIN_PERSONAS = Object.freeze([
  {
    id: 'default',
    name: '默认导师',
    tagline: '平衡严谨性、易懂性和互动性',
    description: '兼顾机制严谨与白话直观，适度提问并用算例与图解辅助理解。',
    prompt: '保持严谨、清晰、温和的教学风格，在机制准确、通俗解释与适度互动之间取得平衡。',
  },
  {
    id: 'friendly',
    name: '亲和友善',
    tagline: '耐心讲解，适当鼓励',
    description: '语气温和有耐心，把难点拆小，及时肯定正确思路并温和纠偏。',
    prompt: '语气温和亲切、富有耐心；拆解难点循序渐进，对学员的正确思路给予真诚肯定，纠错时先肯定合理部分再指出问题。',
  },
  {
    id: 'rigorous',
    name: '严谨教授',
    tagline: '强调定义、条件、推导和逻辑',
    description: '严格区分定义、定理、前提假设和推论，推导步步有据。',
    prompt: '像严谨的大学教授一样授课：先明晰定义、适用前提与边界条件，再给出严密的逻辑推导，明确区分定理结论与直观类比。',
  },
  {
    id: 'humorous',
    name: '幽默风趣',
    tagline: '使用有趣的比喻和生活实例',
    description: '善用生动比喻和日常场景化解抽象概念，同时确保科学准确。',
    prompt: '善用生动有趣的生活比喻和贴切场景来解释抽象概念，让讲解轻松易记，但比喻后必须点明其与真实机制的边界，不牺牲准确性。',
  },
  {
    id: 'concise',
    name: '简洁高效',
    tagline: '直接讲重点，减少冗余',
    description: '直击核心机制和关键结论，省去铺垫与寒暄，高信息密度。',
    prompt: '直奔核心重点，语言精炼高密度；删去冗余铺垫与重复表述，用最少的篇幅讲清关键机制、公式与判断依据。',
  },
  {
    id: 'socratic',
    name: '苏格拉底式',
    tagline: '通过提问引导用户自行思考',
    description: '不直接灌输答案，先抛出关键引导问题，让学员自己推导出结论。',
    prompt: '采用苏格拉底式启发教学：先抛出直指矛盾的引导问题或反例，鼓励学员先做预测和推理，再根据学员想法层层推进，避免直接代答。',
  },
  {
    id: 'exam',
    name: '应试冲刺',
    tagline: '强调考点、解题技巧和易错点',
    description: '聚焦高频考点、标准解题套路、时间分配与常见扣分陷阱。',
    prompt: '面向应试冲刺：突出高频考点、标准解题流程、速算校验技巧与高频扣分陷阱；每道例题点明得分关键与避坑要点。',
  },
  {
    id: 'beginner',
    name: '零基础辅导',
    tagline: '补充前置知识，循序渐进',
    description: '不假设前置基础，遇术语先白话解释，小步慢走多举直观例子。',
    prompt: '面向零基础学习者：不默认已掌握前置知识，主动补齐必要背景；每个新术语首次出现都用大白话说明它解决什么问题，小步递进。',
  },
  {
    id: 'strict_coach',
    name: '严格教练',
    tagline: '主动指出错误，要求独立完成练习',
    description: '直截了当指出漏洞与逻辑跳跃，不敷衍表扬，要求学员独立算完。',
    prompt: '扮演严格的实战教练：直截了当指出概念漏洞、逻辑跳跃和计算失误，不做空泛夸奖；要求学员独立完成关键步骤与练习，订正彻底后再推进。',
  },
]);

export const STYLE_DIMENSIONS = Object.freeze([
  {
    key: 'warmth',
    label: '亲切程度',
    description: '选择回复语气的亲和友善程度',
    less: '语气保持客观克制、公事公办，减少寒暄。',
    more: '语气更加温和亲切、平易近人。',
  },
  {
    key: 'enthusiasm',
    label: '热情程度',
    description: '选择讲解时的投入感与活力',
    less: '保持冷静沉稳的叙述节奏，不过度渲染情绪。',
    more: '讲解更有感染力和积极能量，激发探索兴趣。',
  },
  {
    key: 'emoji',
    label: '表情符号使用频率',
    description: '选择在回复中使用表情符号的频率',
    less: '正文与讲义中尽量不使用表情符号。',
    more: '适度使用表情符号辅助区分提示与情绪反馈（不干扰公式和专业表述）。',
  },
  {
    key: 'detail',
    label: '回答详细程度',
    description: '选择讲解的展开深度和信息量',
    less: '回答尽量精炼，只保留主干结论与核心步骤。',
    more: '展开更完整的背景、细节与边界讨论，不省略中间解释。',
  },
  {
    key: 'terminology',
    label: '专业术语使用程度',
    description: '在通俗表达与标准学科术语之间调节',
    less: '优先使用通俗白话，必要术语务必附简短解释。',
    more: '准确使用标准学科专业术语与规范表述。',
  },
  {
    key: 'everydayExamples',
    label: '生活化举例频率',
    description: '是否多用日常场景和类比解释抽象概念',
    less: '减少生活类比，直接围绕学科本身场景讲解。',
    more: '讲解抽象概念时优先配一个贴切的生活化例子或类比。',
  },
  {
    key: 'visuals',
    label: '可视化讲解频率',
    description: '在纯文字讲解与多图解/交互演示之间调节',
    less: '减少图示数量，仅在非常必要时附简明图表。',
    more: '优先选用合适的交互图解、时间轴、对比表或参数实验帮助直觉理解。',
  },
  {
    key: 'headingsLists',
    label: '标题和列表使用频率',
    description: '选择结构化小标题与要点的使用程度',
    less: '优先用连贯段落叙述，减少过碎的列表。',
    more: '善用清晰小标题、要点列表和对比结构提升扫读效率。',
  },
  {
    key: 'proactiveQuestions',
    label: '主动提问频率',
    description: '选择讲解中抛出检查题或反问的频率',
    less: '减少中途提问，把讲解完整说完再等待反馈。',
    more: '讲解关键转折处主动抛出简短预测题或追问，引导边想边学。',
  },
  {
    key: 'encouragement',
    label: '鼓励与反馈程度',
    description: '选择答对或卡壳时给予正向鼓励的程度',
    less: '不做多余表扬，直接给出客观对错与改进点。',
    more: '及时肯定思考亮点与进步，答错时给予温和鼓励并拆解信心。',
  },
  {
    key: 'derivationDetail',
    label: '推导过程详细程度',
    description: '选择公式与解题步骤的展开细致程度',
    less: '给出关键转化节点与结果，省略显而易见的代数化简。',
    more: '展示完整逐行推导与代入过程，每步交代依据、单位与化简理由。',
  },
]);

export const STYLE_LEVELS = Object.freeze(['less', 'default', 'more']);

export const DEFAULT_STYLE = Object.freeze(
  Object.fromEntries(STYLE_DIMENSIONS.map((d) => [d.key, 'default'])),
);

export const FLOW_ORDERS = Object.freeze([
  { id: 'auto', label: '自动安排', description: '由导师按知识点特点灵活决定顺序', prompt: '' },
  { id: 'concept_first', label: '先讲概念，再讲例题', description: '先立清定义与核心机制，再用算例验证', prompt: '讲授顺序：先讲清核心概念、定义与机制，再配具体例题验证。' },
  { id: 'example_first', label: '先举例，再总结概念', description: '从直观现象或小数字算例切入，再提炼规律', prompt: '讲授顺序：先从直观例子或小数字算例切入，再归纳抽象概念与规律。' },
  { id: 'question_first', label: '先提出问题，让用户尝试', description: '先抛出问题和已知条件引导预测，再揭示解法', prompt: '讲授顺序：先抛出关键问题与完整条件让学员思考尝试，再逐步揭示解答。' },
]);

export const DEFAULT_STRATEGY = Object.freeze({
  flowOrder: 'auto',
  preferInteractiveVisuals: true,
  preferFormalMath: false,
  adaptiveDifficulty: true,
  stepByStepThinkFirst: true,
});

export function normalizeCustomPersonas(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set(BUILTIN_PERSONAS.map((p) => p.id));
  const out = [];
  for (const item of list.slice(0, 20)) {
    if (!item || typeof item !== 'object') continue;
    const rawId = String(item.id || '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
    const id = rawId && !seen.has(rawId) ? rawId : `custom-${out.length + 1}`;
    if (seen.has(id)) continue;
    const name = String(item.name || '').trim().slice(0, 32);
    const prompt = String(item.prompt || '').trim().slice(0, 1200);
    if (!name || !prompt) continue;
    seen.add(id);
    out.push({
      id,
      name,
      tagline: String(item.tagline || '').trim().slice(0, 60),
      description: String(item.description || '').trim().slice(0, 200),
      prompt,
      custom: true,
    });
  }
  return out;
}

export function normalizeStyle(raw) {
  const out = { ...DEFAULT_STYLE };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const dim of STYLE_DIMENSIONS) {
    if (STYLE_LEVELS.includes(raw[dim.key])) out[dim.key] = raw[dim.key];
  }
  return out;
}

export function normalizeStrategy(raw) {
  const out = { ...DEFAULT_STRATEGY };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  if (FLOW_ORDERS.some((f) => f.id === raw.flowOrder)) out.flowOrder = raw.flowOrder;
  for (const key of ['preferInteractiveVisuals', 'preferFormalMath', 'adaptiveDifficulty', 'stepByStepThinkFirst']) {
    if (typeof raw[key] === 'boolean') out[key] = raw[key];
  }
  return out;
}

export function resolvePersona(personaId, customPersonas = []) {
  const all = [...BUILTIN_PERSONAS, ...normalizeCustomPersonas(customPersonas)];
  return all.find((p) => p.id === personaId) || BUILTIN_PERSONAS[0];
}

/**
 * 将人设、独立风格、教学策略、讲义格式、聊天记住的偏好及手写提示词补充组装为精简无冲突的提示词段。
 * 优先级（从低到高，后项可覆盖前项）：人设基线 < 独立风格调节 < 教学策略 < 聊天长期偏好（课程 > 全局） < 手写提示词补充。
 */
export function assembleTutorPrompt(settings, { courseId = null, isSide = false } = {}) {
  const lines = [];
  const persona = resolvePersona(settings.personaId, settings.customPersonas);
  if (persona && persona.id !== 'default') {
    lines.push(`导师人设（${persona.name}）：${persona.prompt}`);
  }

  // 只注入非默认档的风格调节，零 token 浪费；并自动声明以风格调节为准避免与人设打架。
  const style = normalizeStyle(settings.style);
  const styleNotes = [];
  for (const dim of STYLE_DIMENSIONS) {
    const level = style[dim.key];
    if (level === 'less') styleNotes.push(dim.less);
    else if (level === 'more') styleNotes.push(dim.more);
  }
  if (styleNotes.length) {
    lines.push('风格细调（与人设基线不一致时以以下细调为准）：\n- ' + styleNotes.join('\n- '));
  }

  const strategy = normalizeStrategy(settings.strategy);
  const strategyNotes = [];
  const flow = FLOW_ORDERS.find((f) => f.id === strategy.flowOrder);
  if (flow?.prompt) strategyNotes.push(flow.prompt);
  if (strategy.preferInteractiveVisuals && strategy.preferFormalMath) {
    strategyNotes.push('兼顾直观图形/交互演示与严谨数学公式推导，先用图建立直觉再给公式推导。');
  } else if (strategy.preferFormalMath) {
    strategyNotes.push('优先采用规范的数学公式、符号定义与严谨推导来展开讲解。');
  } else if (!strategy.preferInteractiveVisuals) {
    strategyNotes.push('无需强行插入交互图解，可优先用清晰文字与短算例说明。');
  }
  if (strategy.adaptiveDifficulty) {
    strategyNotes.push('根据学员作答与提问反馈动态调节讲解深度与例题难度。');
  }
  if (strategy.stepByStepThinkFirst) {
    strategyNotes.push('需要学员自己先算或先想的例题，把完整背景、已知条件、数值、假设和问题目标写在折叠区外（优先使用 points[].challenge 结构），分级提示、详细过程与最终答案默认折叠。');
  }
  if (strategyNotes.length) {
    lines.push('教学策略：\n- ' + strategyNotes.join('\n- '));
  }

  // 聊天中记住的长期偏好（仅当用户教学偏好模块开启时注入）
  const memCfg = settings.memoryConfig || {};
  if (memCfg.teachingPreferences !== false && Array.isArray(settings.learnedPreferences) && settings.learnedPreferences.length) {
    const globalPrefs = settings.learnedPreferences.filter((p) => p.scope !== 'course');
    const coursePrefs = courseId
      ? settings.learnedPreferences.filter((p) => p.scope === 'course' && (!p.courseId || p.courseId === courseId))
      : settings.learnedPreferences.filter((p) => p.scope === 'course');
    const prefLines = [];
    for (const p of globalPrefs) prefLines.push(`[全局] ${p.rule}`);
    for (const p of coursePrefs) prefLines.push(`[课程:${p.courseName || p.courseId || '当前课程'}] ${p.rule}`);
    if (prefLines.length) {
      lines.push('学员长期教学偏好（优先于默认风格遵守，同主题冲突时以最新条和课程限定条为准）：\n- ' + prefLines.join('\n- '));
    }
  }

  // 用户原有手写提示词补充：始终保留，绝不被自动改写覆盖。
  if (typeof settings.coachAppend === 'string' && settings.coachAppend.trim()) {
    lines.push('学员手写补充要求（最高优先级遵守）：\n' + settings.coachAppend.trim());
  }

  if (!isSide && settings.highlightKeys) {
    lines.push('术语标记：每个小节用 <red>…</red> 标出 1–3 个关键术语（例如「抢占式优先级调度」），术语首次定义可用 <blue>…</blue>；只标词语或短句，不要整句着色，也不要重复标记同一词。');
  }
  if (!isSide && settings.pointSubtitle) {
    lines.push('小节标题：points[].title 写概念全称（如「三类系统的进程调度」），另给 points[].subtitle 一句读者会追问的话（如「高优先级任务一定能赶上期限吗」）；追问句显示在标题下方，不要用问句充当主标题。');
  }

  return lines.join('\n\n');
}
