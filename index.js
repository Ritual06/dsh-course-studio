// 根入口随 bundle 加载：挂载客户端，并托管「学习模式」设置页及技能/上下文/OCR 诊断接口。
// 课程工具、导师提示词、技能与判分仍在专属预设内加载，这里不注册全局工具。
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildContextPreview, discoverContextProviders } from './lib/context-providers.js';
import { inspectOcrEnvironment, testOcrEngine } from './lib/ocr.js';
import { BUILTIN_COMPANION_PERSONAS, BUILTIN_PERSONAS, FLOW_ORDERS, STYLE_DIMENSIONS } from './lib/persona.js';
import { createSettingsHandler, createSettingsStore } from './lib/settings.js';
import { createSideChatHandlers } from './lib/side-chat.js';
import { discoverSkills, syncLiveSkills } from './lib/skills-live.js';
import { TutorService } from './lib/tutor-runtime.js';
import { checkForUpdates, DEFAULT_REPO_URL } from './lib/update-checker.js';

export const name = 'dsh-course-studio-visual-host';
export const inject = ['webServer'];

const PKG_DIR = path.dirname(fileURLToPath(import.meta.url));
const CURRENT_VERSION = (() => {
  try {
    return JSON.parse(readFileSync(path.join(PKG_DIR, 'package.json'), 'utf8')).version || '0.0.0';
  } catch {
    return '0.0.0';
  }
})();
let ocrInstallRunning = false;

// 与 runtime-v32 的默认数据目录保持一致：优先沿用已有本地课程，否则用 ~/.dsh-course-studio。
function studioRoot(config) {
  if (config?.rootDir) return config.rootDir;
  if (process.env.COURSE_STUDIO_DIR) return process.env.COURSE_STUDIO_DIR;
  const user = path.join(os.homedir(), '.dsh-course-studio');
  const hasCourse = (dir) => existsSync(path.join(dir, 'content', 'course.json')) || existsSync(path.join(dir, 'memory', 'state.json'));
  return !hasCourse(user) && hasCourse(PKG_DIR) ? PKG_DIR : user;
}

function sendJson(res, statusCode, body) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

async function readJsonBody(req, maxBytes = 65536) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > maxBytes) throw Object.assign(new Error('请求体过大'), { statusCode: 413 });
  }
  return raw ? JSON.parse(raw) : {};
}

function syncFromSettings(values) {
  const enabledSkills = values?.skillsConfig?.enabledSkills;
  if (Array.isArray(enabledSkills)) {
    return syncLiveSkills({ enabledSkills, includeBuiltin: true }, { pkgDir: PKG_DIR });
  }
  return syncLiveSkills(Boolean(values?.skills), { pkgDir: PKG_DIR });
}

export function apply(ctx, config = {}) {
  const rootDir = studioRoot(config);
  const store = createSettingsStore(path.join(rootDir, 'settings.json'));
  const tutor = new TutorService({
    contentDir: config?.contentDir || path.join(rootDir, 'content'),
    memoryDir: config?.memoryDir || path.join(rootDir, 'memory'),
  });
  const rootCtx = ctx[Symbol.for('cordis.root')] ?? ctx;
  const sideChat = createSideChatHandlers({ rootCtx, settingsStore: store, tutor });
  try { syncFromSettings(store.get()); } catch { /* 挂技能失败不阻塞插件加载 */ }

  const getMeta = () => ({
    version: CURRENT_VERSION,
    repoUrl: DEFAULT_REPO_URL,
    personas: BUILTIN_PERSONAS,
    companionPersonas: BUILTIN_COMPANION_PERSONAS,
    styleDimensions: STYLE_DIMENSIONS,
    flowOrders: FLOW_ORDERS,
    settingsFile: store.file,
    rootDir,
  });

  ctx.effect(() => {
    const offs = [];
    offs.push(ctx.webServer.register({
      kind: 'exact',
      path: '/course-studio/api/settings',
      auth: 'required',
      handler: createSettingsHandler(store, {
        getMeta,
        afterSave(values) {
          try { return syncFromSettings(values); } catch { return null; }
        },
      }),
    }));

    offs.push(ctx.webServer.register({
      kind: 'exact',
      path: '/course-studio/api/skills',
      auth: 'required',
      handler: async (req, res) => {
        if (req.method !== 'GET' && req.method !== 'POST') {
          res.setHeader('Allow', 'GET, POST');
          return sendJson(res, 405, { error: 'Method Not Allowed' });
        }
        try {
          const values = store.get();
          if (req.method === 'POST') syncFromSettings(values);
          const enabledSet = new Set(values.skillsConfig?.enabledSkills || ['image-enhancement-tutor']);
          const skills = discoverSkills({ pkgDir: PKG_DIR }).map((s) => ({
            ...s,
            enabled: enabledSet.has(s.id) || enabledSet.has(s.entryName),
          }));
          return sendJson(res, 200, {
            skills,
            injectCatalog: values.skillsConfig?.injectCatalog !== false && values.injections?.['skill-catalog'] !== false,
          });
        } catch (error) {
          return sendJson(res, 500, { error: String(error?.message || error) });
        }
      },
    }));

    offs.push(ctx.webServer.register({
      kind: 'exact',
      path: '/course-studio/api/context-providers',
      auth: 'required',
      handler: async (req, res) => {
        if (req.method !== 'GET') {
          res.setHeader('Allow', 'GET');
          return sendJson(res, 405, { error: 'Method Not Allowed' });
        }
        try {
          const data = discoverContextProviders({ rootCtx, settings: store.get() });
          return sendJson(res, 200, data);
        } catch (error) {
          return sendJson(res, 500, { error: String(error?.message || error) });
        }
      },
    }));

    offs.push(ctx.webServer.register({
      kind: 'exact',
      path: '/course-studio/api/context-preview',
      auth: 'required',
      handler: async (req, res) => {
        if (req.method !== 'GET' && req.method !== 'POST') {
          res.setHeader('Allow', 'GET, POST');
          return sendJson(res, 405, { error: 'Method Not Allowed' });
        }
        try {
          let previewSettings = store.get();
          if (req.method === 'POST') {
            const body = await readJsonBody(req);
            if (body && typeof body === 'object' && !Array.isArray(body)) {
              previewSettings = { ...previewSettings, ...body };
            }
          }
          const preview = buildContextPreview({ settings: previewSettings, pkgDir: PKG_DIR, rootCtx });
          return sendJson(res, 200, preview);
        } catch (error) {
          return sendJson(res, error?.statusCode || 500, { error: String(error?.message || error) });
        }
      },
    }));

    offs.push(ctx.webServer.register({
      kind: 'exact',
      path: '/course-studio/api/ocr/status',
      auth: 'required',
      handler: async (req, res) => {
        if (req.method !== 'GET') {
          res.setHeader('Allow', 'GET');
          return sendJson(res, 405, { error: 'Method Not Allowed' });
        }
        try {
          const cfg = store.get().ocrConfig || {};
          const status = await inspectOcrEnvironment({ device: cfg.device || 'auto' });
          return sendJson(res, 200, { ...status, installing: ocrInstallRunning });
        } catch (error) {
          return sendJson(res, 500, { error: String(error?.message || error) });
        }
      },
    }));

    offs.push(ctx.webServer.register({
      kind: 'exact',
      path: '/course-studio/api/ocr/test',
      auth: 'required',
      handler: async (req, res) => {
        if (req.method !== 'POST') {
          res.setHeader('Allow', 'POST');
          return sendJson(res, 405, { error: 'Method Not Allowed' });
        }
        try {
          const body = await readJsonBody(req);
          const cfg = store.get().ocrConfig || {};
          const result = await testOcrEngine({
            engine: body.engine || cfg.engine || 'auto',
            device: body.device || cfg.device || 'auto',
          });
          return sendJson(res, 200, result);
        } catch (error) {
          return sendJson(res, error?.statusCode || 500, { ok: false, error: String(error?.message || error) });
        }
      },
    }));

    offs.push(ctx.webServer.register({
      kind: 'exact',
      path: '/course-studio/api/ocr/install',
      auth: 'required',
      handler: async (req, res) => {
        if (req.method !== 'POST') {
          res.setHeader('Allow', 'POST');
          return sendJson(res, 405, { error: 'Method Not Allowed' });
        }
        if (ocrInstallRunning) return sendJson(res, 409, { ok: false, error: 'OCR 组件安装已在运行中，请稍候。' });
        ocrInstallRunning = true;
        try {
          const setupScript = path.join(PKG_DIR, 'scripts', 'setup.mjs');
          const out = await new Promise((resolve, reject) => {
            const child = spawn(process.execPath, [setupScript, '--portable-ocr'], {
              windowsHide: true,
              timeout: 300000,
              stdio: ['ignore', 'pipe', 'pipe'],
            });
            let log = '';
            child.stdout.setEncoding('utf8');
            child.stderr.setEncoding('utf8');
            child.stdout.on('data', (d) => { log += d; });
            child.stderr.on('data', (d) => { log += d; });
            child.once('error', reject);
            child.once('close', (code) => resolve({ code, log: log.slice(-4000) }));
          });
          const status = await inspectOcrEnvironment({ device: store.get().ocrConfig?.device || 'auto' });
          return sendJson(res, 200, { ok: out.code === 0, log: out.log, status });
        } catch (error) {
          return sendJson(res, 500, { ok: false, error: String(error?.message || error) });
        } finally {
          ocrInstallRunning = false;
        }
      },
    }));

    offs.push(ctx.webServer.register({
      kind: 'exact',
      path: '/course-studio/api/update-check',
      auth: 'required',
      handler: async (req, res) => {
        if (req.method !== 'GET') {
          res.setHeader('Allow', 'GET');
          return sendJson(res, 405, { error: 'Method Not Allowed' });
        }
        try {
          const url = new URL(req.url || '/course-studio/api/update-check', 'http://course-studio.local');
          const force = url.searchParams.get('force') === '1' || url.searchParams.get('force') === 'true';
          const values = store.get();
          const updateCfg = values.updateConfig || { notifyOnNewVersion: true, dismissedVersion: '' };
          const notifyEnabled = updateCfg.notifyOnNewVersion !== false;
          if (!force && !notifyEnabled) {
            return sendJson(res, 200, {
              ok: true,
              enabled: false,
              skipped: true,
              currentVersion: CURRENT_VERSION,
              latestVersion: null,
              hasUpdate: false,
              shouldNotify: false,
              dismissed: false,
              repoUrl: DEFAULT_REPO_URL,
              releaseUrl: DEFAULT_REPO_URL,
              error: null,
            });
          }
          const result = await checkForUpdates({ currentVersion: CURRENT_VERSION, force });
          const dismissed = Boolean(result.latestVersion && updateCfg.dismissedVersion && result.latestVersion === updateCfg.dismissedVersion);
          return sendJson(res, 200, {
            ...result,
            enabled: notifyEnabled,
            skipped: false,
            dismissed,
            shouldNotify: Boolean(notifyEnabled && result.hasUpdate && !dismissed),
          });
        } catch (error) {
          return sendJson(res, 500, { ok: false, currentVersion: CURRENT_VERSION, error: String(error?.message || error) });
        }
      },
    }));

    offs.push(ctx.webServer.register({
      kind: 'exact',
      path: '/course-studio/api/side-chat/context',
      auth: 'required',
      handler: sideChat.contextHandler,
    }));

    offs.push(ctx.webServer.register({
      kind: 'exact',
      path: '/course-studio/api/side-chat/stream',
      auth: 'required',
      handler: sideChat.streamHandler,
    }));

    offs.push(ctx.webServer.register({
      kind: 'exact',
      path: '/course-studio/api/side-chat/note',
      auth: 'required',
      handler: sideChat.noteHandler,
    }));

    offs.push(ctx.webServer.register({
      kind: 'exact',
      path: '/course-studio/api/side-chat/rename',
      auth: 'required',
      handler: sideChat.renameHandler,
    }));

    return () => {
      for (const off of offs.reverse()) off?.();
    };
  });
}
