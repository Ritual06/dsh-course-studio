// 根入口随 bundle 加载：挂载客户端，并托管「学习模式」设置页的读写接口。
// 课程工具、导师提示词、技能与判分仍在专属预设内加载，这里不注册全局工具。
import path from 'node:path';
import os from 'node:os';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createSettingsHandler, createSettingsStore } from './lib/settings.js';
import { syncLiveSkills } from './lib/skills-live.js';

export const name = 'dsh-course-studio-visual-host';
export const inject = ['webServer'];

// 与 runtime-v32 的默认数据目录保持一致：优先沿用已有本地课程，否则用 ~/.dsh-course-studio。
function studioRoot(config) {
  if (config?.rootDir) return config.rootDir;
  if (process.env.COURSE_STUDIO_DIR) return process.env.COURSE_STUDIO_DIR;
  const pkg = path.dirname(fileURLToPath(import.meta.url));
  const user = path.join(os.homedir(), '.dsh-course-studio');
  const hasCourse = dir => existsSync(path.join(dir, 'content', 'course.json')) || existsSync(path.join(dir, 'memory', 'state.json'));
  return !hasCourse(user) && hasCourse(pkg) ? pkg : user;
}

export function apply(ctx, config = {}) {
  const store = createSettingsStore(path.join(studioRoot(config), 'settings.json'));
  try { syncLiveSkills(store.get().skills); } catch (error) { /* 挂技能失败不阻塞插件加载 */ }
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/course-studio/api/settings',
    auth: 'required',
    handler: createSettingsHandler(store, {
      afterSave(values) {
        try { syncLiveSkills(values.skills); } catch (error) { /* 同上 */ }
      },
    }),
  }));
}
