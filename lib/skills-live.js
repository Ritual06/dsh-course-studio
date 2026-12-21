// 学习模式技能开关。
// 关：预设的 skill-filesystem 只扫插件自带的 skills/ 目录，不碰项目与用户技能。
// 开：把 ~/.dsh/skills 与 ~/.agents/skills 里的技能以链接（Windows 用 junction）
// 挂进 ~/.dsh-course-studio/skills-live，skill-filesystem 监视这个目录，改动即时生效。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const LIVE_SKILLS_DIR = path.join(os.homedir(), '.dsh-course-studio', 'skills-live');

export function liveSkillSources(home = os.homedir()) {
  return [path.join(home, '.dsh', 'skills'), path.join(home, '.agents', 'skills')];
}

function listEntries(dir) {
  try {
    return fs.readdirSync(dir, { withFileTypes: true });
  } catch (error) {
    return [];
  }
}

function removeLink(link) {
  try {
    fs.unlinkSync(link);
  } catch (error) {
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
  } catch (error) {
    // 没有创建符号链接权限时退回复制，技能正文仍可读。
    fs.copyFileSync(target, link);
  }
}

/**
 * 按设置重建受控技能目录。enabled=false 时清空目录，让技能目录只留空根。
 * 返回实际挂上的技能名，测试与设置页提示都用它。
 */
export function syncLiveSkills(enabled, options = {}) {
  const home = options.home || os.homedir();
  const liveDir = options.liveDir || LIVE_SKILLS_DIR;
  fs.mkdirSync(liveDir, { recursive: true });
  for (const child of listEntries(liveDir)) removeLink(path.join(liveDir, child.name));
  if (!enabled) return { enabled: false, linked: [] };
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
      } catch (error) {
        // 单个技能挂不上不影响其它技能。
      }
    }
  }
  linked.sort();
  return { enabled: true, linked };
}
