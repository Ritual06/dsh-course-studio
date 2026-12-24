// 学习模式技能发现与受控挂载。
// 仅扫描 DSH 宿主实际支持的技能来源：插件内置 skills/、~/.dsh/skills（排除 .system）与 ~/.agents/skills。
// 支持精确按技能 ID 列表挂载，关闭的技能不会被链接进 skills-live，也不会进入 skill-catalog。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const LIVE_SKILLS_DIR = path.join(os.homedir(), '.dsh-course-studio', 'skills-live');
export const DEFAULT_BUILTIN_SKILLS = Object.freeze(['image-enhancement-tutor']);

const PKG_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function liveSkillSources(home = os.homedir()) {
  return [path.join(home, '.dsh', 'skills'), path.join(home, '.agents', 'skills')];
}

export function allSkillSources({ home = os.homedir(), pkgDir = PKG_DIR, extraDirs = [] } = {}) {
  const list = [
    { source: 'builtin', label: '插件内置', dir: path.join(pkgDir, 'skills'), builtin: true },
    { source: 'user-dsh', label: '~/.dsh/skills', dir: path.join(home, '.dsh', 'skills'), builtin: false, skipSystem: true },
    { source: 'user-agents', label: '~/.agents/skills', dir: path.join(home, '.agents', 'skills'), builtin: false },
  ];
  for (const dir of extraDirs || []) {
    if (typeof dir === 'string' && dir.trim()) {
      list.push({ source: 'custom', label: dir, dir: path.resolve(dir), builtin: false });
    }
  }
  return list;
}

function listEntries(dir) {
  try {
    return fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
}

function parseFrontmatter(content, fallbackName) {
  const text = String(content || '');
  let name = fallbackName;
  let description = '';
  let body = text;
  const fm = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (fm) {
    body = fm[2] || '';
    const lines = fm[1].split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const m = /^([a-zA-Z0-9_-]+)\s*:\s*(.*)$/.exec(lines[i]);
      if (!m) continue;
      const key = m[1].toLowerCase();
      let val = m[2].trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key === 'name' && val) name = val;
      if (key === 'description' && val) description = val;
    }
  }
  if (!description) {
    const firstPara = body.split(/\r?\n/).map((l) => l.trim()).find((l) => l && !l.startsWith('#'));
    if (firstPara) description = firstPara.slice(0, 180);
  }
  return { name: name || fallbackName, description, body: body.trim() };
}

/**
 * 发现插件内置及本机真实可用的全部技能。
 */
export function discoverSkills(options = {}) {
  const sources = allSkillSources(options);
  const skills = [];
  const seen = new Set();
  for (const src of sources) {
    for (const item of listEntries(src.dir)) {
      if (item.name.startsWith('.')) continue;
      if (src.skipSystem && item.name === '.system') continue;
      const target = path.join(src.dir, item.name);
      const isDir = item.isDirectory();
      const isFlat = item.isFile() && item.name.endsWith('.md');
      if (!isDir && !isFlat) continue;
      const skillFile = isDir ? path.join(target, 'SKILL.md') : target;
      if (!fs.existsSync(skillFile)) continue;
      const id = isFlat ? item.name.replace(/\.md$/i, '') : item.name;
      if (seen.has(id)) continue;
      seen.add(id);
      let raw = '';
      try { raw = fs.readFileSync(skillFile, 'utf8'); } catch { continue; }
      const meta = parseFrontmatter(raw, id);
      skills.push({
        id,
        name: meta.name,
        description: meta.description,
        source: src.source,
        sourceLabel: src.label,
        builtin: Boolean(src.builtin),
        entryName: item.name,
        targetPath: target,
        skillFile,
        size: raw.length,
        preview: meta.body.slice(0, 2400),
      });
    }
  }
  skills.sort((a, b) => (a.builtin === b.builtin ? a.name.localeCompare(b.name, 'zh-CN') : a.builtin ? -1 : 1));
  return skills;
}

function removeLink(link) {
  try {
    fs.unlinkSync(link);
  } catch {
    fs.rmSync(link, { recursive: true, force: true });
  }
}

function linkInto(target, link) {
  const stat = fs.statSync(target);
  if (stat.isDirectory()) {
    fs.symlinkSync(target, link, process.platform === 'win32' ? 'junction' : 'dir');
    return;
  }
  try {
    fs.symlinkSync(target, link, 'file');
  } catch {
    fs.copyFileSync(target, link);
  }
}

/**
 * 按设置重建受控技能目录 ~/.dsh-course-studio/skills-live。
 * 兼容两种调用形式：
 *   1. 旧版布尔：syncLiveSkills(false | true, options) -> 清空或挂载全部本机技能（保持旧单测兼容）。
 *   2. v3.24 精确选择：syncLiveSkills({ enabledSkills: [...], includeBuiltin: true }, options) -> 只挂指定技能。
 */
export function syncLiveSkills(selection, options = {}) {
  const home = options.home || os.homedir();
  const pkgDir = options.pkgDir || PKG_DIR;
  const liveDir = options.liveDir || LIVE_SKILLS_DIR;
  fs.mkdirSync(liveDir, { recursive: true });
  for (const child of listEntries(liveDir)) removeLink(path.join(liveDir, child.name));

  // 兼容旧版 boolean 签名
  if (typeof selection === 'boolean') {
    if (!selection) return { enabled: false, linked: [] };
    const linked = [];
    const seen = new Set();
    for (const root of liveSkillSources(home)) {
      for (const item of listEntries(root)) {
        if (item.name.startsWith('.') || seen.has(item.name)) continue;
        const target = path.join(root, item.name);
        const isDir = item.isDirectory();
        const isFlat = item.isFile() && item.name.endsWith('.md');
        if (!isDir && !isFlat) continue;
        if (isDir && !fs.existsSync(path.join(target, 'SKILL.md'))) continue;
        try {
          linkInto(target, path.join(liveDir, item.name));
          seen.add(item.name);
          linked.push(item.name);
        } catch { /* 单个技能挂不上不影响其它技能 */ }
      }
    }
    linked.sort();
    return { enabled: true, linked };
  }

  // 新版精确列表模式
  const cfg = selection && typeof selection === 'object' ? selection : {};
  const enabledList = Array.isArray(cfg.enabledSkills) ? cfg.enabledSkills : DEFAULT_BUILTIN_SKILLS;
  const includeBuiltin = cfg.includeBuiltin !== false;
  const wanted = new Set(enabledList.map((id) => String(id || '').trim()).filter(Boolean));
  const discovered = discoverSkills({ home, pkgDir, extraDirs: options.extraDirs });
  const linked = [];
  for (const skill of discovered) {
    if (!includeBuiltin && skill.builtin) continue;
    if (!wanted.has(skill.id) && !wanted.has(skill.entryName)) continue;
    try {
      linkInto(skill.targetPath, path.join(liveDir, skill.entryName));
      linked.push(skill.id);
    } catch { /* 单个技能挂不上不影响其它技能 */ }
  }
  linked.sort();
  return { enabled: linked.length > 0, linked, discoveredCount: discovered.length };
}
