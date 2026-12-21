// 学习模式的可调参数与导师提示词补充：单一 settings.json，缺省即合并默认值。
// 只做最小校验，坏字段按默认值处理，不因为一个手写错误让整页打不开。
import fs from 'node:fs';
import path from 'node:path';

export const DEFAULTS = {
  // 追加到导师系统提示词末尾；空字符串表示不追加。
  coachAppend: '',
  // 讲义里用 <red>/<blue> 标出关键术语（写入提示词规则）。
  highlightKeys: true,
  // 小节出现「追问句」副标题时显示成浅蓝小字。
  pointSubtitle: true,
  // course_tutor search 未显式传参时的默认值。
  searchLimit: 3,
  strict: false,
  // 0 表示按查询长度自动（短词 370、长提问 900 token）。
  budget: 0,
  // ingest 未显式传参时的默认 OCR 模式。
  ocr: 'auto',
  // 是否把 ~/.dsh/skills 与 ~/.agents/skills 里的技能挂进学习模式。
  // 默认关闭：学习模式只带插件自带的讲义规范技能，避免无关技能占上下文。
  skills: false,
  // 其它插件的上下文注入开关。默认只保留技能目录；长期记忆与 PTC 说明
  // 对学习模式没有用处，关掉可以省 token，也避免旧记忆串进讲解。
  // 关闭的实现是给同名上下文注册一层空的预设作用域影子（DSH 的
  // 「越近作用域遮蔽」规则），不会卸载插件本身。
  injections: {
    'skill-catalog': true,
    'memos-local-memory': false,
    'ptc-mode': false,
  },
};

export const INJECTION_KEYS = Object.freeze(['skill-catalog', 'memos-local-memory', 'ptc-mode']);

const LIMITS = { coachAppend: 8000 };

function clampInt(value, min, max, fallback) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function normalizeOcr(value) {
  return value === 'all' || value === 'off' || value === 'auto' ? value : DEFAULTS.ocr;
}

function clean(source) {
  const raw = source && typeof source === 'object' && !Array.isArray(source) ? source : {};
  const next = Object.assign({}, DEFAULTS);
  if (typeof raw.coachAppend === 'string') next.coachAppend = raw.coachAppend.slice(0, LIMITS.coachAppend);
  if (typeof raw.highlightKeys === 'boolean') next.highlightKeys = raw.highlightKeys;
  if (typeof raw.pointSubtitle === 'boolean') next.pointSubtitle = raw.pointSubtitle;
  next.searchLimit = clampInt(raw.searchLimit, 1, 6, DEFAULTS.searchLimit);
  if (typeof raw.strict === 'boolean') next.strict = raw.strict;
  next.budget = clampInt(raw.budget, 0, 4096, DEFAULTS.budget);
  next.ocr = normalizeOcr(raw.ocr);
  if (typeof raw.skills === 'boolean') next.skills = raw.skills;
  if (raw.injections && typeof raw.injections === 'object' && !Array.isArray(raw.injections)) {
    for (const key of INJECTION_KEYS) {
      if (typeof raw.injections[key] === 'boolean') next.injections[key] = raw.injections[key];
    }
  }
  return next;
}

export function createSettingsStore(file) {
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
    } catch (error) {
      // 读不到、解析失败都退回默认值；写回时再覆盖损坏文件。
      if (cache && stamp === 'missing') return cache;
    }
    cache = clean(parsed);
    cacheStamp = stamp;
    return cache;
  }

  function save(next) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(next, null, 2) + '\n', 'utf8');
    fs.renameSync(tmp, file);
    cache = next;
    try { cacheStamp = fs.statSync(file).mtimeMs + ':' + fs.statSync(file).size; } catch (error) { cacheStamp = ''; }
  }

  return {
    file,
    get() { return Object.assign({}, load()); },
    update(patch) {
      const merged = Object.assign(load(), patch && typeof patch === 'object' ? patch : {});
      const next = clean(merged);
      save(next);
      return Object.assign({}, next);
    },
    promptText() {
      const text = load().coachAppend.trim();
      return text || '';
    },
  };
}

/**
 * GET 读取、POST 局部更新；同源 JSON，要求登录。与讲义资源路由同一套认证。
 */
export function createSettingsHandler(store, hooks = {}) {
  return async function settingsHandler(req, res) {
    const reply = (statusCode, body) => {
      res.statusCode = statusCode;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify(body));
    };
    if (req.method === 'GET' || req.method === 'HEAD') {
      return reply(200, { values: store.get(), defaults: DEFAULTS });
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
    } catch (error) {
      return reply(400, { error: 'JSON 解析失败' });
    }
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
      return reply(400, { error: '需要对象形式的设置补丁' });
    }
    try {
      const values = store.update(patch);
      if (typeof hooks.afterSave === 'function') {
        try { hooks.afterSave(values); } catch (error) { /* 技能同步失败不影响设置保存 */ }
      }
      return reply(200, { values, defaults: DEFAULTS });
    } catch (error) {
      return reply(500, { error: '保存设置失败' });
    }
  };
}
