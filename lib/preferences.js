// 学员长期教学偏好管理（支持全局偏好与课程偏好、冲突检测、新增/查询/修改/删除）。
// 独立于第三方长期记忆插件，直接随 settings.json 持久化；绝不覆盖用户的手写 coachAppend。
import { randomUUID } from 'node:crypto';

export const PREFERENCE_CATEGORIES = Object.freeze([
  'formula',    // 公式与符号说明
  'visual',     // 图解与交互动画
  'feedback',   // 鼓励/批评/纠错风格
  'quiz',       // 出题与给答案时机
  'pacing',     // 节奏与详略
  'example',    // 例子与类比
  'tone',       // 语气风格
  'general',    // 其它教学偏好
]);

// 同类互斥/冲突模式对：检测到新旧偏好处于同一互斥对时，新要求自动替换旧要求。
const CONFLICT_PAIRS = [
  { category: 'formula', a: /少用公式|别用公式|不要公式|减少公式|少写公式/, b: /多用公式|多写公式|优先.*公式|大量.*公式/ },
  { category: 'feedback', a: /不要夸|别夸|不喜欢.*夸|少夸|直接指出.*错|直接批评|严厉|严格/, b: /多夸|多鼓励|温柔|温和鼓励|先肯定/ },
  { category: 'quiz', a: /先不要.*答案|别直接给答案|不要先给答案|别剧透|先让我算|先让我自己/, b: /直接给答案|附带答案|直接告诉我答案/ },
  { category: 'visual', a: /少用图|不用图|不要动画|少画图|纯文字/, b: /多.*图|多.*动画|多.*交互|拖动.*动画|可视化/ },
  { category: 'pacing', a: /简洁|精炼|简短|少废话|直说重点/, b: /详细|展开讲|讲细一点|每步都写|完整过程/ },
];

export function inferPreferenceCategory(rule) {
  const text = String(rule || '');
  if (/公式|符号|变量|推导|定理|证明|方程/.test(text)) return 'formula';
  if (/动画|交互|图解|图表|拖动|时间轴|可视化|画图/.test(text)) return 'visual';
  if (/夸|表扬|鼓励|指出.*错|批评|严厉|温柔|语气/.test(text)) return 'feedback';
  if (/出题|计算题|答案|提示|交卷|测验|练习/.test(text)) return 'quiz';
  if (/简洁|详细|简短|展开|篇幅|节奏|零基础|前置/.test(text)) return 'pacing';
  if (/例子|举例|比喻|类比|反例|场景/.test(text)) return 'example';
  return 'general';
}

function normalizeRuleText(rule) {
  return String(rule || '').replace(/\s+/g, ' ').trim().slice(0, 400);
}

function sameScope(a, b) {
  if ((a.scope || 'global') !== (b.scope || 'global')) return false;
  if (a.scope === 'course') {
    return String(a.courseId || '').toLowerCase() === String(b.courseId || '').toLowerCase()
      && String(a.courseName || '').toLowerCase() === String(b.courseName || '').toLowerCase();
  }
  return true;
}

function tokenize(text) {
  const clean = String(text || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const cjk = [...clean.replace(/\s+/g, '')].filter((ch) => /[\p{Script=Han}]/u.test(ch));
  const words = clean.split(/\s+/).filter((w) => w.length >= 2);
  const bigrams = [];
  for (let i = 0; i < cjk.length - 1; i++) bigrams.push(cjk[i] + cjk[i + 1]);
  return new Set([...words, ...bigrams]);
}

function overlapScore(a, b) {
  const sa = tokenize(a);
  const sb = tokenize(b);
  if (!sa.size || !sb.size) return 0;
  let common = 0;
  for (const t of sa) if (sb.has(t)) common++;
  return common / Math.min(sa.size, sb.size);
}

export function normalizePreferences(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  const seen = new Set();
  for (const item of list.slice(0, 60)) {
    if (!item || typeof item !== 'object') continue;
    const rule = normalizeRuleText(item.rule);
    if (!rule) continue;
    const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 40) : `pref-${out.length + 1}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const scope = item.scope === 'course' ? 'course' : 'global';
    const category = PREFERENCE_CATEGORIES.includes(item.category) ? item.category : inferPreferenceCategory(rule);
    out.push({
      id,
      scope,
      courseId: scope === 'course' ? String(item.courseId || '').trim().slice(0, 64) : '',
      courseName: scope === 'course' ? String(item.courseName || '').trim().slice(0, 64) : '',
      category,
      rule,
      source: item.source === 'settings' ? 'settings' : 'chat',
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : null,
      updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : null,
    });
  }
  return out;
}

/**
 * 检测新规则与已有同作用域偏好是否存在语义冲突或高度重复。
 */
export function findConflictingPreferences(existing, candidate) {
  const rule = normalizeRuleText(candidate.rule);
  const category = candidate.category || inferPreferenceCategory(rule);
  const matches = [];
  for (const item of existing) {
    if (!sameScope(item, candidate)) continue;
    if (item.rule === rule) {
      matches.push({ item, reason: 'duplicate' });
      continue;
    }
    let conflicted = false;
    for (const pair of CONFLICT_PAIRS) {
      const hitA1 = pair.a.test(item.rule);
      const hitB1 = pair.b.test(item.rule);
      const hitA2 = pair.a.test(rule);
      const hitB2 = pair.b.test(rule);
      if ((hitA1 && hitB2) || (hitB1 && hitA2)) {
        matches.push({ item, reason: 'conflict' });
        conflicted = true;
        break;
      }
    }
    if (!conflicted && item.category === category && overlapScore(item.rule, rule) >= 0.72) {
      matches.push({ item, reason: 'supersede' });
    }
  }
  return matches;
}

export function addOrUpdatePreference(existingList, input, now = new Date().toISOString()) {
  const existing = normalizePreferences(existingList);
  const rule = normalizeRuleText(input?.rule);
  if (!rule) throw new Error('偏好内容不能为空。');
  const scope = input?.scope === 'course' ? 'course' : 'global';
  const courseId = scope === 'course' ? String(input?.courseId || '').trim().slice(0, 64) : '';
  const courseName = scope === 'course' ? String(input?.courseName || '').trim().slice(0, 64) : '';
  const category = PREFERENCE_CATEGORIES.includes(input?.category) ? input.category : inferPreferenceCategory(rule);

  // 如果指定了 id，执行原地更新
  if (input?.id) {
    const idx = existing.findIndex((p) => p.id === input.id);
    if (idx < 0) throw new Error(`未找到偏好条目 ${input.id}。`);
    const updated = {
      ...existing[idx],
      scope,
      courseId,
      courseName,
      category,
      rule,
      updatedAt: now,
    };
    const next = existing.map((p, i) => (i === idx ? updated : p));
    return { list: next, saved: updated, replaced: [] };
  }

  const candidate = { scope, courseId, courseName, category, rule };
  const conflicts = findConflictingPreferences(existing, candidate);
  const removeIds = new Set(conflicts.map((c) => c.item.id));
  const kept = existing.filter((p) => !removeIds.has(p.id));
  const entry = {
    id: 'pref-' + randomUUID().slice(0, 8),
    scope,
    courseId,
    courseName,
    category,
    rule,
    source: input?.source === 'settings' ? 'settings' : 'chat',
    createdAt: now,
    updatedAt: now,
  };
  kept.push(entry);
  return {
    list: kept,
    saved: entry,
    replaced: conflicts.map((c) => ({ id: c.item.id, rule: c.item.rule, reason: c.reason })),
  };
}

export function removePreferences(existingList, { id, query, scope, courseId } = {}) {
  const existing = normalizePreferences(existingList);
  if (id) {
    const target = existing.find((p) => p.id === id);
    if (!target) return { list: existing, removed: [] };
    return { list: existing.filter((p) => p.id !== id), removed: [target] };
  }
  const q = normalizeRuleText(query);
  if (!q) return { list: existing, removed: [] };
  const removed = [];
  const kept = [];
  for (const item of existing) {
    if (scope && item.scope !== scope) { kept.push(item); continue; }
    if (courseId && item.scope === 'course' && item.courseId && item.courseId !== courseId) { kept.push(item); continue; }
    const direct = item.rule.toLowerCase().includes(q.toLowerCase()) || q.toLowerCase().includes(item.rule.toLowerCase());
    const sim = overlapScore(item.rule, q);
    if (direct || sim >= 0.45) removed.push(item);
    else kept.push(item);
  }
  return { list: kept, removed };
}
