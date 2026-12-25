// 学习模式的可调参数、人设风格、技能精确列表、记忆隔离与 OCR 配置：
// 单一 settings.json，自动迁移 v3.23.0 旧版配置，缺省即合并默认值，局部保存不丢失其它配置。
import { studyPolicy } from './study-policy.js';
import fs from 'node:fs';
import path from 'node:path';
import {
  BUILTIN_COMPANION_PERSONAS,
  BUILTIN_PERSONAS,
  DEFAULT_STRATEGY,
  DEFAULT_STYLE,
  normalizeCustomPersonas,
  normalizeStrategy,
  normalizeStyle,
} from './persona.js';
import { normalizePreferences } from './preferences.js';
import { DEFAULT_BUILTIN_SKILLS } from './skills-live.js';

export const SETTINGS_VERSION = 2;

export const INJECTION_KEYS = Object.freeze([
  'skill-catalog',
  'memos-local-memory',
  'ptc-mode',
  'dsh-context:prompt-prefix',
  'free-search:engines',
]);

export const DEFAULT_MEMORY_CONFIG = Object.freeze({
  courseProgress: true,
  mistakeBook: true,
  knowledgeMastery: true,
  teachingPreferences: true,
  thirdPartyMemory: false,
  otherSessionMemory: false,
});

export const DEFAULT_OCR_CONFIG = Object.freeze({
  strategy: 'auto',      // auto | all | off
  sparseThreshold: 60,   // 少字页判定字符阈值
  engine: 'auto',        // auto | windows | rapidocr | paddleocr
  device: 'auto',        // auto | gpu | cpu
  allowCloudOcr: false,  // 默认纯本地识别
});

export const DEFAULT_SKILLS_CONFIG = Object.freeze({
  enabledSkills: [...DEFAULT_BUILTIN_SKILLS],
  injectCatalog: true,
});

export const DEFAULT_UPDATE_CONFIG = Object.freeze({
  notifyOnNewVersion: true,
  dismissedVersion: '',
});

export const DEFAULT_APPEARANCE_CONFIG = Object.freeze({
  themeMode: 'sync',      // sync (同步 DSH 外观) | light (浅色) | dark (深色)
  transparentBg: true,    // 默认透明背景，无缝兼容 DSH 原生主题与壁纸/美化插件
});

export const DEFAULT_SIDE_CHAT_CONFIG = Object.freeze({
  enabled: true,            // 开启讲义侧边伴学追问
  contextBudget: 'balanced',// economy (~1K) | balanced (~1.8K) | detailed (~3.2K)
  reasoningMode: 'auto',    // auto (轻量优先) | low | medium | follow
  allowVisualTools: true,   // 支持在侧边对话中调用交互图解工具
  maxHistoryTurns: 6,       // 侧边线程最多保留近期完整轮数
  onboardingSeen: false,    // 是否已完成首次使用指引
  personaId: 'follow',      // follow (跟随主对话导师) | senior | deskmate | sharp_ta | tldr | socratic_pal | exam_ta | custom
  customPersonaName: '',    // 自定义伴读称呼
  customPersonaPrompt: '',  // 自定义伴读性格与语气要求
  customGreeting: '',       // 自定义伴读首次打开欢迎语
});

export const DEFAULTS = Object.freeze({
  version: SETTINGS_VERSION,
  // 导师人设与独立风格
  personaId: 'default',
  customPersonas: [],
  style: { ...DEFAULT_STYLE },
  strategy: { ...DEFAULT_STRATEGY },
  // 聊天中保存的结构化长期偏好（与手写 coachAppend 分开存储）
  learnedPreferences: [],
  // 追加到导师系统提示词末尾的手写文本；绝不被自动改写覆盖。
  coachAppend: '',
  // 讲义展示偏好
  highlightKeys: true,
  pointSubtitle: true,
  collapseChallengeSteps: true,
  // 知识库与检索默认值
  searchLimit: 3,
  strict: false,
  budget: 0,
  // OCR 配置（保留顶层 ocr 字段向后兼容）
  ocr: 'auto',
  ocrConfig: { ...DEFAULT_OCR_CONFIG },
  // 技能配置（保留顶层 skills 布尔字段向后兼容）
  skills: false,
  skillsConfig: {
    enabledSkills: [...DEFAULT_BUILTIN_SKILLS],
    injectCatalog: true,
  },
  // 记忆分类隔离
  memoryConfig: { ...DEFAULT_MEMORY_CONFIG },
  // 版本更新检测提醒（默认开启）
  updateConfig: { ...DEFAULT_UPDATE_CONFIG },
  study: studyPolicy(),
  // 讲义外观与主题同步（默认同步 DSH 外观 + 背景透明兼容美化插件）
  appearanceConfig: { ...DEFAULT_APPEARANCE_CONFIG },
  // 侧边伴学追问配置（默认开启、均衡省流预算、支持图解工具、首次展示指引）
  sideChatConfig: { ...DEFAULT_SIDE_CHAT_CONFIG },
  // 宿主与第三方插件上下文注入开关（默认仅保留技能目录，隔离其它会话与无关插件）
  injections: {
    'skill-catalog': true,
    'memos-local-memory': false,
    'ptc-mode': false,
    'dsh-context:prompt-prefix': false,
    'free-search:engines': false,
  },
});

const LIMITS = { coachAppend: 8000 };
const OCR_ENGINES = new Set(['auto', 'windows', 'rapidocr', 'paddleocr']);
const OCR_DEVICES = new Set(['auto', 'gpu', 'cpu']);
const THEME_MODES = new Set(['sync', 'light', 'dark']);
const SIDE_BUDGETS = new Set(['economy', 'balanced', 'detailed']);
const SIDE_REASONING = new Set(['auto', 'low', 'medium', 'follow']);
const SIDE_PERSONAS = new Set([...BUILTIN_COMPANION_PERSONAS.map((p) => p.id), 'custom']);

function clampInt(value, min, max, fallback) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function normalizeOcrMode(value) {
  return value === 'all' || value === 'off' || value === 'auto' ? value : DEFAULTS.ocr;
}

function cloneDefaults() {
  return {
    version: SETTINGS_VERSION,
    personaId: DEFAULTS.personaId,
    customPersonas: [],
    style: { ...DEFAULT_STYLE },
    strategy: { ...DEFAULT_STRATEGY },
    learnedPreferences: [],
    coachAppend: DEFAULTS.coachAppend,
    highlightKeys: DEFAULTS.highlightKeys,
    pointSubtitle: DEFAULTS.pointSubtitle,
    collapseChallengeSteps: DEFAULTS.collapseChallengeSteps,
    searchLimit: DEFAULTS.searchLimit,
    strict: DEFAULTS.strict,
    budget: DEFAULTS.budget,
    ocr: DEFAULTS.ocr,
    ocrConfig: { ...DEFAULT_OCR_CONFIG },
    skills: DEFAULTS.skills,
    skillsConfig: {
      enabledSkills: [...DEFAULT_BUILTIN_SKILLS],
      injectCatalog: true,
    },
    memoryConfig: { ...DEFAULT_MEMORY_CONFIG },
    updateConfig: { ...DEFAULT_UPDATE_CONFIG },
    study: studyPolicy(),
    appearanceConfig: { ...DEFAULT_APPEARANCE_CONFIG },
    sideChatConfig: { ...DEFAULT_SIDE_CHAT_CONFIG },
    injections: { ...DEFAULTS.injections },
  };
}

function normalizeInjections(raw, allowedExtraKeys = []) {
  const next = { ...DEFAULTS.injections };
  const allowed = new Set([...INJECTION_KEYS, ...(Array.isArray(allowedExtraKeys) ? allowedExtraKeys : [])]);
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [key, val] of Object.entries(raw)) {
      if (typeof val !== 'boolean') continue;
      if (allowed.has(key) || /^[a-z0-9][a-z0-9:_-]{1,63}$/i.test(key) && (key.includes(':') || key.includes('-'))) {
        // 允许已知键和合法的插件动态上下文命名空间键（例如 plugin:section），拒绝无意义单字 bogus 键
        if (allowed.has(key) || key.includes(':')) next[key] = val;
      }
    }
  }
  return next;
}

/**
 * 清洗并迁移旧版（v3.23.0 及更早）与新版设置对象。
 */
export function cleanSettings(source, options = {}) {
  const raw = source && typeof source === 'object' && !Array.isArray(source) ? source : {};
  const next = cloneDefaults();

  next.study = studyPolicy(raw.study);
  // 基础字段
  if (typeof raw.coachAppend === 'string') next.coachAppend = raw.coachAppend.slice(0, LIMITS.coachAppend);
  if (typeof raw.highlightKeys === 'boolean') next.highlightKeys = raw.highlightKeys;
  if (typeof raw.pointSubtitle === 'boolean') next.pointSubtitle = raw.pointSubtitle;
  if (typeof raw.collapseChallengeSteps === 'boolean') next.collapseChallengeSteps = raw.collapseChallengeSteps;
  next.searchLimit = clampInt(raw.searchLimit, 1, 6, DEFAULTS.searchLimit);
  if (typeof raw.strict === 'boolean') next.strict = raw.strict;
  next.budget = clampInt(raw.budget, 0, 4096, DEFAULTS.budget);

  // 人设、风格、策略与聊天偏好
  next.customPersonas = normalizeCustomPersonas(raw.customPersonas);
  const validPersonaIds = new Set([...BUILTIN_PERSONAS.map((p) => p.id), ...next.customPersonas.map((p) => p.id)]);
  if (typeof raw.personaId === 'string' && validPersonaIds.has(raw.personaId)) next.personaId = raw.personaId;
  next.style = normalizeStyle(raw.style);
  next.strategy = normalizeStrategy(raw.strategy);
  next.learnedPreferences = normalizePreferences(raw.learnedPreferences);

  // OCR 配置（同步顶层 ocr 与 ocrConfig.strategy）
  const rawOcrCfg = raw.ocrConfig && typeof raw.ocrConfig === 'object' && !Array.isArray(raw.ocrConfig) ? raw.ocrConfig : {};
  const resolvedOcrMode = rawOcrCfg.strategy !== undefined
    ? normalizeOcrMode(rawOcrCfg.strategy)
    : normalizeOcrMode(raw.ocr);
  next.ocr = resolvedOcrMode;
  next.ocrConfig = {
    strategy: resolvedOcrMode,
    sparseThreshold: clampInt(rawOcrCfg.sparseThreshold, 10, 500, DEFAULT_OCR_CONFIG.sparseThreshold),
    engine: OCR_ENGINES.has(rawOcrCfg.engine) ? rawOcrCfg.engine : DEFAULT_OCR_CONFIG.engine,
    device: OCR_DEVICES.has(rawOcrCfg.device) ? rawOcrCfg.device : DEFAULT_OCR_CONFIG.device,
    allowCloudOcr: rawOcrCfg.allowCloudOcr === true,
  };

  // 注入与记忆分类
  next.injections = normalizeInjections(raw.injections, options.allowedInjectionKeys);
  const rawMem = raw.memoryConfig && typeof raw.memoryConfig === 'object' && !Array.isArray(raw.memoryConfig) ? raw.memoryConfig : {};
  next.memoryConfig = {
    courseProgress: typeof rawMem.courseProgress === 'boolean' ? rawMem.courseProgress : true,
    mistakeBook: typeof rawMem.mistakeBook === 'boolean' ? rawMem.mistakeBook : true,
    knowledgeMastery: typeof rawMem.knowledgeMastery === 'boolean' ? rawMem.knowledgeMastery : true,
    teachingPreferences: typeof rawMem.teachingPreferences === 'boolean' ? rawMem.teachingPreferences : true,
    thirdPartyMemory: typeof rawMem.thirdPartyMemory === 'boolean'
      ? rawMem.thirdPartyMemory
      : Boolean(next.injections['memos-local-memory']),
    otherSessionMemory: typeof rawMem.otherSessionMemory === 'boolean' ? rawMem.otherSessionMemory : false,
  };

  // 更新检测提醒配置（默认开启）
  const rawUpdate = raw.updateConfig && typeof raw.updateConfig === 'object' && !Array.isArray(raw.updateConfig) ? raw.updateConfig : {};
  next.updateConfig = {
    notifyOnNewVersion: typeof rawUpdate.notifyOnNewVersion === 'boolean' ? rawUpdate.notifyOnNewVersion : DEFAULT_UPDATE_CONFIG.notifyOnNewVersion,
    dismissedVersion: typeof rawUpdate.dismissedVersion === 'string' ? rawUpdate.dismissedVersion.trim().slice(0, 32) : '',
  };

  // 外观与主题配置（默认跟随 DSH 外观 + 透明背景兼容美化插件）
  const rawApp = raw.appearanceConfig && typeof raw.appearanceConfig === 'object' && !Array.isArray(raw.appearanceConfig) ? raw.appearanceConfig : {};
  next.appearanceConfig = {
    themeMode: THEME_MODES.has(rawApp.themeMode) ? rawApp.themeMode : DEFAULT_APPEARANCE_CONFIG.themeMode,
    transparentBg: typeof rawApp.transparentBg === 'boolean' ? rawApp.transparentBg : DEFAULT_APPEARANCE_CONFIG.transparentBg,
  };

  // 侧边伴学追问配置
  const rawSide = raw.sideChatConfig && typeof raw.sideChatConfig === 'object' && !Array.isArray(raw.sideChatConfig) ? raw.sideChatConfig : {};
  next.sideChatConfig = {
    enabled: typeof rawSide.enabled === 'boolean' ? rawSide.enabled : DEFAULT_SIDE_CHAT_CONFIG.enabled,
    contextBudget: SIDE_BUDGETS.has(rawSide.contextBudget) ? rawSide.contextBudget : DEFAULT_SIDE_CHAT_CONFIG.contextBudget,
    reasoningMode: SIDE_REASONING.has(rawSide.reasoningMode) ? rawSide.reasoningMode : DEFAULT_SIDE_CHAT_CONFIG.reasoningMode,
    allowVisualTools: typeof rawSide.allowVisualTools === 'boolean' ? rawSide.allowVisualTools : DEFAULT_SIDE_CHAT_CONFIG.allowVisualTools,
    maxHistoryTurns: clampInt(rawSide.maxHistoryTurns, 2, 12, DEFAULT_SIDE_CHAT_CONFIG.maxHistoryTurns),
    onboardingSeen: typeof rawSide.onboardingSeen === 'boolean' ? rawSide.onboardingSeen : DEFAULT_SIDE_CHAT_CONFIG.onboardingSeen,
    personaId: typeof rawSide.personaId === 'string' && SIDE_PERSONAS.has(rawSide.personaId) ? rawSide.personaId : DEFAULT_SIDE_CHAT_CONFIG.personaId,
    customPersonaName: typeof rawSide.customPersonaName === 'string' ? rawSide.customPersonaName.trim().slice(0, 32) : '',
    customPersonaPrompt: typeof rawSide.customPersonaPrompt === 'string' ? rawSide.customPersonaPrompt.trim().slice(0, 1200) : '',
    customGreeting: typeof rawSide.customGreeting === 'string' ? rawSide.customGreeting.trim().slice(0, 160) : '',
  };

  // 技能配置 + 旧版布尔 skills 迁移
  const rawSkillsCfg = raw.skillsConfig && typeof raw.skillsConfig === 'object' && !Array.isArray(raw.skillsConfig) ? raw.skillsConfig : null;
  if (rawSkillsCfg && Array.isArray(rawSkillsCfg.enabledSkills)) {
    const cleaned = [...new Set(rawSkillsCfg.enabledSkills.map((s) => String(s || '').trim()).filter(Boolean))].slice(0, 100);
    next.skillsConfig = {
      enabledSkills: cleaned,
      injectCatalog: typeof rawSkillsCfg.injectCatalog === 'boolean'
        ? rawSkillsCfg.injectCatalog
        : next.injections['skill-catalog'] !== false,
    };
    next.injections['skill-catalog'] = next.skillsConfig.injectCatalog;
    next.skills = cleaned.some((id) => !DEFAULT_BUILTIN_SKILLS.includes(id));
  } else {
    // 旧版迁移：仅存在布尔 skills 时，保持兼容语义
    const legacySkills = typeof raw.skills === 'boolean' ? raw.skills : false;
    next.skills = legacySkills;
    next.skillsConfig = {
      enabledSkills: [...DEFAULT_BUILTIN_SKILLS],
      injectCatalog: next.injections['skill-catalog'] !== false,
    };
  }

  return next;
}

function deepMergePatch(base, patch) {
  const merged = { ...base };
  for (const [key, val] of Object.entries(patch || {})) {
    if (val === undefined) continue;
    if (key === 'style' && val && typeof val === 'object' && !Array.isArray(val)) {
      merged.style = { ...base.style, ...val };
    } else if (key === 'strategy' && val && typeof val === 'object' && !Array.isArray(val)) {
      merged.strategy = { ...base.strategy, ...val };
    } else if (key === 'ocrConfig' && val && typeof val === 'object' && !Array.isArray(val)) {
      merged.ocrConfig = { ...base.ocrConfig, ...val };
      if (val.strategy !== undefined) merged.ocr = val.strategy;
    } else if (key === 'ocr') {
      merged.ocr = val;
      merged.ocrConfig = { ...base.ocrConfig, strategy: val };
    } else if (key === 'skillsConfig' && val && typeof val === 'object' && !Array.isArray(val)) {
      merged.skillsConfig = { ...base.skillsConfig, ...val };
      if (typeof val.injectCatalog === 'boolean') {
        merged.injections = { ...base.injections, 'skill-catalog': val.injectCatalog };
      }
    } else if (key === 'memoryConfig' && val && typeof val === 'object' && !Array.isArray(val)) {
      merged.memoryConfig = { ...base.memoryConfig, ...val };
      if (typeof val.thirdPartyMemory === 'boolean' && !(patch.injections && 'memos-local-memory' in patch.injections)) {
        merged.injections = { ...base.injections, 'memos-local-memory': val.thirdPartyMemory };
      }
    } else if (key === 'updateConfig' && val && typeof val === 'object' && !Array.isArray(val)) {
      merged.updateConfig = { ...base.updateConfig, ...val };
    } else if (key === 'study' && val && typeof val === 'object' && !Array.isArray(val)) {
      merged.study = { ...base.study, ...val };
    } else if (key === 'appearanceConfig' && val && typeof val === 'object' && !Array.isArray(val)) {
      merged.appearanceConfig = { ...base.appearanceConfig, ...val };
    } else if (key === 'sideChatConfig' && val && typeof val === 'object' && !Array.isArray(val)) {
      merged.sideChatConfig = { ...base.sideChatConfig, ...val };
    } else if (key === 'injections' && val && typeof val === 'object' && !Array.isArray(val)) {
      merged.injections = { ...base.injections, ...val };
      if (typeof val['skill-catalog'] === 'boolean') {
        merged.skillsConfig = { ...base.skillsConfig, injectCatalog: val['skill-catalog'] };
      }
      if (typeof val['memos-local-memory'] === 'boolean' && !(patch.memoryConfig && 'thirdPartyMemory' in patch.memoryConfig)) {
        merged.memoryConfig = { ...base.memoryConfig, thirdPartyMemory: val['memos-local-memory'] };
      }
    } else {
      merged[key] = val;
    }
  }
  return merged;
}

export function createSettingsStore(file, options = {}) {
  let cache = null;
  let cacheStamp = '';

  function load() {
    let stamp = 'missing';
    let parsed = null;
    try {
      const st = fs.statSync(file);
      stamp = st.mtimeMs + ':' + st.size;
      if (cache && stamp === cacheStamp) return cache;
      parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
      if (cache && stamp === 'missing') return cache;
    }
    cache = cleanSettings(parsed, options);
    cacheStamp = stamp;
    return cache;
  }

  function save(next) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(next, null, 2) + '\n', 'utf8');
    fs.renameSync(tmp, file);
    cache = next;
    try { cacheStamp = fs.statSync(file).mtimeMs + ':' + fs.statSync(file).size; } catch { cacheStamp = ''; }
  }

  return {
    file,
    get() { return structuredClone(load()); },
    update(patch) {
      const current = load();
      const merged = deepMergePatch(current, patch && typeof patch === 'object' ? patch : {});
      const next = cleanSettings(merged, options);
      save(next);
      return structuredClone(next);
    },
    reset() {
      const next = cloneDefaults();
      save(next);
      return structuredClone(next);
    },
    promptText() {
      const text = load().coachAppend.trim();
      return text || '';
    },
  };
}

/**
 * GET 读取、POST 局部更新（或 { reset: true } 恢复默认）；同源 JSON，要求登录。
 */
export function createSettingsHandler(store, hooks = {}) {
  return async function settingsHandler(req, res) {
    const reply = (statusCode, body) => {
      res.statusCode = statusCode;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify(body));
    };
    const meta = typeof hooks.getMeta === 'function' ? hooks.getMeta() : undefined;
    if (req.method === 'GET' || req.method === 'HEAD') {
      return reply(200, { values: store.get(), defaults: cloneDefaults(), ...(meta ? { meta } : {}) });
    }
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, HEAD, POST');
      return reply(405, { error: 'Method Not Allowed' });
    }
    let raw = '';
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 65536) return reply(413, { error: '请求体过大' });
    }
    let patch;
    try {
      patch = JSON.parse(raw || '{}');
    } catch {
      return reply(400, { error: 'JSON 解析失败' });
    }
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
      return reply(400, { error: '需要对象形式的设置补丁' });
    }
    try {
      const prev = store.get();
      const values = patch.reset === true ? store.reset() : store.update(patch);
      let syncResult = null;
      if (typeof hooks.afterSave === 'function') {
        try { syncResult = hooks.afterSave(values, prev); } catch { /* 技能同步失败不影响设置保存 */ }
      }
      const effectHints = {
        immediate: [],
        nextTurn: [],
        newSession: [],
      };
      if (JSON.stringify(prev.skillsConfig?.enabledSkills) !== JSON.stringify(values.skillsConfig?.enabledSkills)) {
        effectHints.immediate.push('已启用技能挂载列表');
      }
      if (JSON.stringify(prev.updateConfig) !== JSON.stringify(values.updateConfig)) {
        effectHints.immediate.push('新版本更新提醒配置');
      }
      if (JSON.stringify(prev.study) !== JSON.stringify(values.study)) {
        effectHints.nextTurn.push('学习上下文与动态思考强度');
      }
      if (JSON.stringify(prev.appearanceConfig) !== JSON.stringify(values.appearanceConfig)) {
        effectHints.immediate.push('讲义外观主题与透明背景设置');
      }
      if (JSON.stringify(prev.sideChatConfig) !== JSON.stringify(values.sideChatConfig)) {
        effectHints.immediate.push('侧边伴学追问配置');
      }
      if (
        prev.personaId !== values.personaId
        || JSON.stringify(prev.style) !== JSON.stringify(values.style)
        || JSON.stringify(prev.strategy) !== JSON.stringify(values.strategy)
        || prev.coachAppend !== values.coachAppend
        || JSON.stringify(prev.learnedPreferences) !== JSON.stringify(values.learnedPreferences)
        || prev.highlightKeys !== values.highlightKeys
        || prev.pointSubtitle !== values.pointSubtitle
      ) {
        effectHints.nextTurn.push('导师人设、风格、教学策略与偏好');
      }
      if (prev.searchLimit !== values.searchLimit || prev.budget !== values.budget || prev.strict !== values.strict || JSON.stringify(prev.ocrConfig) !== JSON.stringify(values.ocrConfig)) {
        effectHints.nextTurn.push('检索默认值与 OCR 识别配置');
      }
      if (JSON.stringify(prev.injections) !== JSON.stringify(values.injections) || JSON.stringify(prev.memoryConfig) !== JSON.stringify(values.memoryConfig)) {
        effectHints.nextTurn.push('第三方记忆召回隔离');
        effectHints.newSession.push('宿主系统上下文遮蔽（建议新建学习会话确保生效）');
      }
      const nextMeta = typeof hooks.getMeta === 'function' ? hooks.getMeta() : meta;
      return reply(200, {
        values,
        defaults: cloneDefaults(),
        effectHints,
        ...(syncResult ? { syncResult } : {}),
        ...(nextMeta ? { meta: nextMeta } : {}),
      });
    } catch {
      return reply(500, { error: '保存设置失败' });
    }
  };
}
