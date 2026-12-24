// DSH 宿主动态上下文提供者与第三方记忆插件的真实发现、分类与 Token 预估。
// 严禁伪造插件列表：只返回学习模式内置记忆模块 + 宿主实际注册或本机 DSH profile 实际安装的插件/上下文。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { assembleTutorPrompt } from './persona.js';
import { discoverSkills } from './skills-live.js';

// 学习模式自身内置的四类记忆（关闭任何第三方插件都不得影响它们）
export const BUILTIN_MEMORY_MODULES = Object.freeze([
  {
    id: 'courseProgress',
    name: '课程进度记录',
    source: '学习模式内置 (memory/progress.md)',
    description: '记录当前学习章节、已通过章节与历次交卷时间线。',
    category: 'builtin',
    defaultEnabled: true,
  },
  {
    id: 'mistakeBook',
    name: '错题本与错因诊断',
    source: '学习模式内置 (memory/mistakes.md)',
    description: '保存待订正错题、错因推断、判断依据与后续复习记录。',
    category: 'builtin',
    defaultEnabled: true,
  },
  {
    id: 'knowledgeMastery',
    name: '知识点掌握度',
    source: '学习模式内置 (memory/mastery.md)',
    description: '按章节与知识点统计首次正确率、当前掌握度与薄弱项置信度。',
    category: 'builtin',
    defaultEnabled: true,
  },
  {
    id: 'teachingPreferences',
    name: '学员教学偏好',
    source: '学习模式内置 (settings.json)',
    description: '保存你在聊天中明确要求记住的长期讲法偏好（支持全局与课程作用域）。',
    category: 'builtin',
    defaultEnabled: true,
  },
]);

// 已知 DSH 宿主/常见扩展上下文提供者的可读元信息（仅作为识别增强，真实可用性由宿主扫描决定）
const KNOWN_PROVIDERS = {
  'skill-catalog': {
    name: '技能目录注入',
    source: '@deepseek-ai/dsh-tool-skill',
    description: '向导师提供已启用技能的名称与简介；关闭后仍可在提示词中直接点名技能。',
    kind: 'context',
    category: 'skills',
    defaultEnabled: true,
    alwaysPresentInPreset: true,
  },
  'memos-local-memory': {
    name: 'MemOS 长期记忆召回',
    source: '@memtensor/memos-local-plugin',
    description: '在每轮对话前召回其它会话的第三方长期记忆（<memos_context>）；默认关闭，防止其它会话旧事干扰学习。',
    kind: 'pre-step',
    category: 'third_party_memory',
    packageNames: ['@memtensor/memos-local-plugin'],
    sectionNames: ['tool:memos-local-memory'],
    defaultEnabled: false,
  },
  'ptc-mode': {
    name: 'PTC 代码执行说明',
    source: 'DSH PTC 扩展',
    description: '代码执行模式的动态使用说明；学习模式工具白名单不含代码执行，默认关闭以节省上下文。',
    kind: 'context',
    category: 'other_context',
    defaultEnabled: false,
  },
  'dsh-context:prompt-prefix': {
    name: 'DSH Context 提示前缀',
    source: 'dsh-context',
    description: 'dsh-context 插件注入的全局提示前缀；默认在学习模式中隔离。',
    kind: 'section',
    category: 'other_context',
    packageNames: ['dsh-context'],
    defaultEnabled: false,
  },
  'free-search:engines': {
    name: 'Free Search 引擎说明',
    source: 'dsh-free-search',
    description: '联网搜索插件的系统提示词段落；学习模式默认不开放外部搜索工具，默认隔离。',
    kind: 'section',
    category: 'other_context',
    packageNames: ['dsh-free-search'],
    defaultEnabled: false,
  },
};

const CORE_IGNORED_SECTIONS = new Set([
  'harness:identity',
  'harness:source',
  'deployment:persona:prefix',
  'deployment:persona:suffix',
  'course-studio/coach',
  'persona',
  'sandbox:policy',
  'approval:policy',
  'working-directory:current',
  'app:web-surface',
  'subagent:identity',
  'tool:subagent:depth',
  'tool:subagent_fork:depth',
  'ui:deliverable-file-references',
  'team:policy',
]);

function readProfileDependencies(home = os.homedir()) {
  const deps = new Set();
  const bundles = new Set();
  const profilePkg = path.join(home, '.dsh', 'profiles', 'desktop', 'package.json');
  try {
    const parsed = JSON.parse(fs.readFileSync(profilePkg, 'utf8'));
    for (const k of Object.keys(parsed?.dependencies || {})) deps.add(k);
    for (const b of parsed?.dsh?.profile?.bundles || []) bundles.add(b);
  } catch { /* 非桌面 profile 或无权限时静默跳过 */ }
  return { deps, bundles };
}

/**
 * 检查真实运行的 DSH systemPrompt 与本机 profile，返回所有可控制的上下文提供者与插件状态。
 */
export function discoverContextProviders({ rootCtx = null, settings = {}, home = os.homedir() } = {}) {
  const { deps, bundles } = readProfileDependencies(home);
  const injections = settings.injections || {};
  const liveContexts = new Map();
  const liveSections = new Map();

  // 1. 直接读取真实宿主 systemPrompt.layers（若存在）
  const sp = rootCtx?.get?.('systemPrompt');
  try {
    if (sp?.layers?.global?.contexts?.entries) {
      for (const [key, entry] of sp.layers.global.contexts.entries()) {
        liveContexts.set(key, entry);
      }
    }
    if (sp?.layers?.global?.sections instanceof Map) {
      for (const [key, regs] of sp.layers.global.sections.entries()) {
        if (Array.isArray(regs) && regs.length > 0) liveSections.set(key, regs);
      }
    }
    if (sp?.layers?.scoped instanceof Map) {
      for (const layer of sp.layers.scoped.values()) {
        if (layer?.contexts?.entries) {
          for (const [key, entry] of layer.contexts.entries()) {
            if (!liveContexts.has(key)) liveContexts.set(key, entry);
          }
        }
      }
    }
  } catch { /* 宿主版本不支持直接读取 layers 时安全退回静态探测 */ }

  const providers = [];
  const seen = new Set();

  // 2. 先列出已知重点提供者，并标注真实安装/运行状态
  for (const [id, meta] of Object.entries(KNOWN_PROVIDERS)) {
    seen.add(id);
    const pkgInstalled = Array.isArray(meta.packageNames)
      ? meta.packageNames.some((p) => deps.has(p) || bundles.has(p))
      : false;
    const sectionLive = (meta.sectionNames || [id]).some((s) => liveSections.has(s));
    const contextLive = liveContexts.has(id);
    const detectedLive = Boolean(meta.alwaysPresentInPreset || contextLive || sectionLive);
    const installed = detectedLive || pkgInstalled;
    const enabled = typeof injections[id] === 'boolean' ? injections[id] : meta.defaultEnabled;

    let status = 'not_installed';
    let statusLabel = '未安装';
    if (detectedLive) {
      status = enabled ? 'active' : 'isolated';
      statusLabel = enabled ? '已启用' : '已在学习模式隔离';
    } else if (installed) {
      status = enabled ? 'installed_enabled' : 'isolated';
      statusLabel = enabled ? '已安装（启用）' : '已安装（学习模式隔离）';
    }

    providers.push({
      id,
      name: meta.name,
      source: meta.source,
      description: meta.description,
      kind: meta.kind,
      category: meta.category,
      installed,
      available: installed,
      liveDetected: detectedLive,
      enabled,
      status,
      statusLabel,
      sectionNames: meta.sectionNames || (meta.kind === 'section' ? [id] : []),
    });
  }

  // 3. 动态追加宿主中实际存在、但未在已知列表里的其它 context / section 提供者
  for (const [id] of liveContexts.entries()) {
    if (seen.has(id) || CORE_IGNORED_SECTIONS.has(id) || id.startsWith('course-studio') || id.startsWith('harness:') || id.startsWith('deployment:')) continue;
    seen.add(id);
    const enabled = typeof injections[id] === 'boolean' ? injections[id] : false;
    providers.push({
      id,
      name: id,
      source: 'DSH 运行时动态上下文',
      description: '由宿主或已安装插件动态注册的上下文提供者。',
      kind: 'context',
      category: 'other_context',
      installed: true,
      available: true,
      liveDetected: true,
      enabled,
      status: enabled ? 'active' : 'isolated',
      statusLabel: enabled ? '已启用' : '已在学习模式隔离',
      sectionNames: [],
    });
  }

  for (const [id] of liveSections.entries()) {
    if (seen.has(id) || CORE_IGNORED_SECTIONS.has(id) || id.startsWith('course-studio') || id.startsWith('harness:') || id.startsWith('deployment:')) continue;
    // 若已归属某个已知提供者的 sectionNames（例如 tool:memos-local-memory），不重复展示
    if (providers.some((p) => Array.isArray(p.sectionNames) && p.sectionNames.includes(id))) continue;
    seen.add(id);
    const enabled = typeof injections[id] === 'boolean' ? injections[id] : false;
    providers.push({
      id,
      name: id,
      source: 'DSH 插件系统提示段',
      description: '由其它插件向全局 systemPrompt 注册的提示词段；默认在学习模式中隔离。',
      kind: 'section',
      category: 'other_context',
      installed: true,
      available: true,
      liveDetected: true,
      enabled,
      status: enabled ? 'active' : 'isolated',
      statusLabel: enabled ? '已启用' : '已在学习模式隔离',
      sectionNames: [id],
    });
  }

  return {
    builtinModules: BUILTIN_MEMORY_MODULES.map((m) => ({
      ...m,
      enabled: settings.memoryConfig?.[m.id] !== false,
      status: settings.memoryConfig?.[m.id] !== false ? 'active' : 'disabled',
      statusLabel: settings.memoryConfig?.[m.id] !== false ? '已启用（独立于第三方插件）' : '已暂停注入',
    })),
    providers,
    canInspectLiveHost: Boolean(sp?.layers),
  };
}

export function estimateTokens(text) {
  const s = String(text || '');
  if (!s) return 0;
  let cjk = 0;
  let other = 0;
  for (const ch of s) {
    if (/[\p{Script=Han}\u3000-\u303f\uff00-\uffef]/u.test(ch)) cjk++;
    else other++;
  }
  return Math.ceil(cjk * 0.65 + other / 3.8);
}

/**
 * 预览当前配置下学习模式每轮将注入的上下文与预估 Token 消耗。
 */
export function buildContextPreview({ settings, pkgDir, home = os.homedir(), rootCtx = null, courseId = null } = {}) {
  const items = [];
  let baseCoach = '';
  try {
    baseCoach = fs.readFileSync(path.join(pkgDir, 'prompts', 'coach.md'), 'utf8').trim();
  } catch { /* ignore */ }
  items.push({
    id: 'base-coach',
    label: '导师基础系统提示词',
    enabled: true,
    tokens: estimateTokens(baseCoach),
    chars: baseCoach.length,
    preview: baseCoach.slice(0, 260) + (baseCoach.length > 260 ? '…' : ''),
  });

  const dynamicCoach = assembleTutorPrompt(settings, { courseId });
  items.push({
    id: 'course-studio-coach',
    label: '人设、风格、策略与长期偏好',
    enabled: Boolean(dynamicCoach),
    tokens: estimateTokens(dynamicCoach),
    chars: dynamicCoach.length,
    preview: dynamicCoach || '（当前全部为默认档，零额外 token 开销）',
  });

  const catalogEnabled = settings.injections?.['skill-catalog'] !== false && settings.skillsConfig?.injectCatalog !== false;
  const allSkills = discoverSkills({ home, pkgDir });
  const enabledSet = new Set(settings.skillsConfig?.enabledSkills || ['image-enhancement-tutor']);
  const enabledSkills = allSkills.filter((s) => enabledSet.has(s.id));
  const catalogText = catalogEnabled
    ? enabledSkills.map((s) => `- ${s.name}: ${s.description || '（无简介）'}`).join('\n')
    : '';
  items.push({
    id: 'skill-catalog',
    label: `技能目录摘要（${enabledSkills.length} 个已启用技能）`,
    enabled: catalogEnabled && enabledSkills.length > 0,
    tokens: estimateTokens(catalogText),
    chars: catalogText.length,
    preview: catalogText || '（已关闭技能目录注入或无启用技能）',
  });

  const { providers } = discoverContextProviders({ rootCtx, settings, home });
  for (const p of providers) {
    if (p.id === 'skill-catalog') continue;
    const est = p.enabled && p.installed ? (p.id === 'memos-local-memory' ? 450 : 180) : 0;
    items.push({
      id: p.id,
      label: p.name,
      enabled: Boolean(p.enabled && p.installed),
      tokens: est,
      chars: est * 2,
      preview: p.enabled && p.installed ? `${p.statusLabel} · 预估按需注入` : p.statusLabel,
    });
  }

  const totalTokens = items.reduce((sum, item) => sum + item.tokens, 0);
  return { totalTokens, items };
}
