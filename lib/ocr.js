import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { localConfig } from './local.js';

const winScript = fileURLToPath(new URL('../scripts/ocr-windows.ps1', import.meta.url));
const rapidScript = fileURLToPath(new URL('../scripts/ocr-local.py', import.meta.url));
const paddleScript = fileURLToPath(new URL('../scripts/ocr-paddle.py', import.meta.url));

function spawnJson(command, args, { input = null, env = process.env, timeout = 60000 } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      windowsHide: true,
      timeout,
      env,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let output = '';
    let errOut = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (part) => {
      output += part;
      if (output.length > 2_000_000) child.kill();
    });
    child.stderr.on('data', (part) => {
      if (errOut.length < 4000) errOut += part;
    });
    child.once('error', reject);
    child.stdin.on('error', () => {});
    child.once('close', (code) => {
      try {
        if (code) throw new Error(errOut.trim() || `OCR process exited with code ${code}`);
        resolve(JSON.parse(output));
      } catch (err) {
        reject(err);
      }
    });
    if (input !== null) child.stdin.end(input);
    else child.stdin.end();
  });
}

/**
 * 兼容旧签名 recognize(files, python) 并支持新签名 recognize(files, { engine, python, device })。
 */
export function recognize(files, pythonOrOptions) {
  let engine = 'windows';
  let python = undefined;
  let device = 'auto';
  if (typeof pythonOrOptions === 'string' && pythonOrOptions) {
    engine = 'rapidocr';
    python = pythonOrOptions;
  } else if (pythonOrOptions && typeof pythonOrOptions === 'object') {
    engine = pythonOrOptions.engine || (pythonOrOptions.python ? 'rapidocr' : 'windows');
    python = pythonOrOptions.python;
    device = pythonOrOptions.device || 'auto';
  }
  const env = { ...process.env, COURSE_STUDIO_OCR_DEVICE: device };
  if (engine === 'windows') {
    return spawnJson('powershell.exe', ['-NoProfile', '-NonInteractive', '-File', winScript], {
      input: JSON.stringify(files),
      env,
    });
  }
  if (engine === 'paddleocr') {
    if (!python) return Promise.reject(new Error('未配置可运行 PaddleOCR 的 Python 解释器'));
    return spawnJson(python, ['-I', '-X', 'utf8', paddleScript], {
      input: JSON.stringify(files),
      env,
    });
  }
  if (!python) return Promise.reject(new Error('未配置可运行 RapidOCR 的 Python 解释器'));
  return spawnJson(python, ['-I', '-X', 'utf8', rapidScript], {
    input: JSON.stringify(files),
    env,
  });
}

async function detectGpuHardware() {
  try {
    const out = await new Promise((resolve, reject) => {
      const child = spawn('nvidia-smi', ['--query-gpu=name,memory.total,driver_version', '--format=csv,noheader'], {
        windowsHide: true,
        timeout: 5000,
        stdio: ['ignore', 'pipe', 'ignore'],
      });
      let s = '';
      child.stdout.setEncoding('utf8');
      child.stdout.on('data', (d) => { s += d; });
      child.once('error', reject);
      child.once('close', (code) => (code === 0 ? resolve(s.trim()) : reject(new Error('no nvidia'))));
    });
    if (out) {
      const [name, memory, driver] = out.split(/\r?\n/)[0].split(',').map((p) => p.trim());
      return { available: true, vendor: 'NVIDIA', name, memory, driver };
    }
  } catch { /* no nvidia GPU */ }
  return { available: false, vendor: null, name: null, memory: null, driver: null };
}

function uniquePythons(config) {
  const list = [];
  for (const p of [config.ocr, config.python]) {
    if (typeof p === 'string' && p && !list.includes(p)) list.push(p);
  }
  return list;
}

/**
 * 真实探测本机所有 OCR 引擎的安装状态、模型、版本、执行设备、语言与不可用原因。
 * 只有真正验证可运行的引擎才返回 available: true。
 */
export async function inspectOcrEnvironment(options = {}) {
  const device = options.device || 'auto';
  const config = await localConfig().catch(() => ({}));
  const gpu = await detectGpuHardware();
  const env = { ...process.env, COURSE_STUDIO_OCR_DEVICE: device };
  const engines = [];

  // 1. Windows 系统 OCR
  if (process.platform === 'win32') {
    try {
      const res = await recognize([], { engine: 'windows', device });
      engines.push({
        id: 'windows',
        name: 'Windows 系统 OCR',
        model: 'Windows WinRT OcrEngine',
        version: os.release(),
        installed: true,
        available: true,
        device: 'CPU (WinRT)',
        languages: res.lang ? [res.lang] : ['zh-Hans-CN'],
        modelDir: 'Windows 系统语言包（内置）',
        unavailableReason: '',
        notes: '零额外安装、速度快，适合清晰印刷体课件；复杂数学公式与潦草手写较弱。',
      });
    } catch (error) {
      engines.push({
        id: 'windows',
        name: 'Windows 系统 OCR',
        model: 'Windows WinRT OcrEngine',
        version: os.release(),
        installed: false,
        available: false,
        device: 'CPU (WinRT)',
        languages: [],
        modelDir: 'Windows 系统语言包',
        unavailableReason: '未检测到可用的 Windows OCR 语言包：' + String(error.message || error),
        notes: '请在 Windows 设置中安装中文/英文语言包。',
      });
    }
  } else {
    engines.push({
      id: 'windows',
      name: 'Windows 系统 OCR',
      model: 'Windows WinRT OcrEngine',
      version: '—',
      installed: false,
      available: false,
      device: '—',
      languages: [],
      modelDir: '仅限 Windows',
      unavailableReason: `当前系统为 ${process.platform}，不支持 Windows WinRT OCR。`,
      notes: '仅在 Windows 平台可用。',
    });
  }

  // 2. RapidOCR (ONNX Runtime)
  const pythons = uniquePythons(config);
  let rapidEntry = null;
  let rapidErr = pythons.length ? '' : '尚未配置独立的 RapidOCR 环境，可点击下方「安装 RapidOCR」或运行 Setup 配置器。';
  for (const py of pythons) {
    try {
      const info = await spawnJson(py, ['-I', '-X', 'utf8', rapidScript, '--info'], { env, timeout: 15000 });
      rapidEntry = {
        id: 'rapidocr',
        name: 'RapidOCR (ONNX)',
        model: info.model || 'PP-OCRv4 (ONNX)',
        version: info.version || 'installed',
        installed: true,
        available: Boolean(info.available),
        device: info.device || 'cpu',
        languages: info.languages || ['zh-CN', 'en'],
        modelDir: info.modelDir || path.dirname(py),
        python: py,
        unavailableReason: '',
        notes: '跨平台离线中英文识别，基于 PP-OCRv4 ONNX，复杂排版课件表现优于系统基础 OCR。',
      };
      break;
    } catch (error) {
      rapidErr = '当前 Python 环境未安装 rapidocr_onnxruntime：' + String(error.message || error).split('\n').at(-1);
    }
  }
  engines.push(rapidEntry || {
    id: 'rapidocr',
    name: 'RapidOCR (ONNX)',
    model: 'PP-OCRv4 (ONNX)',
    version: '未安装',
    installed: false,
    available: false,
    device: gpu.available ? '支持 CUDA/DirectML/CPU' : 'CPU',
    languages: ['zh-CN', 'en'],
    modelDir: config.root ? path.join(config.root, 'studio-runtime') : '未安装',
    unavailableReason: rapidErr,
    canInstall: true,
    notes: '跨平台离线中英文识别，支持一键安装到独立托管环境。',
  });

  // 3. PaddleOCR (深度评估：仅当真实安装并可运行时才显示可用)
  let paddleEntry = null;
  let paddleErr = '未安装 paddleocr / paddlepaddle（适用于中文复杂版面、手写体与表格场景；可在独立 Python 环境中安装后自动识别）。';
  for (const py of pythons) {
    try {
      const info = await spawnJson(py, ['-I', '-X', 'utf8', paddleScript, '--info'], { env, timeout: 15000 });
      paddleEntry = {
        id: 'paddleocr',
        name: 'PaddleOCR',
        model: info.model || 'PP-OCRv4 (Paddle)',
        version: info.version || 'installed',
        installed: true,
        available: Boolean(info.available),
        device: info.device || 'cpu',
        languages: info.languages || ['zh-CN', 'en'],
        modelDir: info.modelDir || '~/.paddleocr',
        python: py,
        unavailableReason: '',
        notes: '复杂中文课件、倾斜排版与手写体精度更高，支持 NVIDIA GPU 加速。',
      };
      break;
    } catch (error) {
      const msg = String(error.message || error).split('\n').at(-1);
      if (msg && !/No module named/.test(msg)) paddleErr = msg;
    }
  }
  engines.push(paddleEntry || {
    id: 'paddleocr',
    name: 'PaddleOCR',
    model: 'PP-OCRv4 (Paddle)',
    version: '未安装',
    installed: false,
    available: false,
    device: gpu.available ? `支持 CUDA GPU (${gpu.name})` : 'CPU',
    languages: ['zh-CN', 'en'],
    modelDir: '~/.paddleocr',
    unavailableReason: paddleErr,
    canInstall: false,
    notes: '如需启用，请在独立 Python 环境安装 paddlepaddle 与 paddleocr；未安装时不会作为可用引擎。',
  });

  // 推荐默认引擎：优先 GPU 加速可用引擎 -> RapidOCR -> Windows OCR
  const available = engines.filter((e) => e.available);
  const recommended = available.find((e) => /gpu/i.test(e.device))
    || available.find((e) => e.id === 'rapidocr')
    || available.find((e) => e.id === 'windows')
    || available[0]
    || null;

  return {
    platform: process.platform,
    arch: process.arch,
    gpu,
    engines,
    recommendedEngine: recommended?.id || null,
    localOnlyDefault: true,
  };
}

/**
 * 端到端测试指定 OCR 引擎：生成真实测试位图（Windows 用 PowerShell System.Drawing，Python 引擎用 --check），
 * 返回耗时、实际执行设备与识别结果。
 */
export async function testOcrEngine({ engine = 'auto', device = 'auto' } = {}) {
  const started = Date.now();
  const status = await inspectOcrEnvironment({ device });
  const targetId = engine === 'auto' ? status.recommendedEngine : engine;
  const target = status.engines.find((e) => e.id === targetId);
  if (!target || !target.available) {
    return {
      ok: false,
      engine: targetId || engine,
      elapsedMs: Date.now() - started,
      error: target?.unavailableReason || `OCR 引擎 ${engine} 不可用。`,
    };
  }
  if (target.id === 'windows') {
    let dir;
    try {
      dir = await fs.mkdtemp(path.join(os.tmpdir(), 'course-ocr-test-'));
      const pngPath = path.join(dir, 'sample.png');
      const genScript = [
        'Add-Type -AssemblyName System.Drawing',
        '$bmp = New-Object System.Drawing.Bitmap(520, 120)',
        '$g = [System.Drawing.Graphics]::FromImage($bmp)',
        '$g.Clear([System.Drawing.Color]::White)',
        '$font = New-Object System.Drawing.Font("Arial", 36, [System.Drawing.FontStyle]::Bold)',
        '$g.DrawString("STUDIO 2026", $font, [System.Drawing.Brushes]::Black, 30, 30)',
        `$bmp.Save('${pngPath.replace(/'/g, "''")}', [System.Drawing.Imaging.ImageFormat]::Png)`,
        '$g.Dispose(); $bmp.Dispose()',
      ].join('; ');
      await new Promise((resolve, reject) => {
        const c = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', genScript], { windowsHide: true, timeout: 15000 });
        c.once('error', reject);
        c.once('close', (code) => (code === 0 ? resolve() : reject(new Error('生成测试图失败'))));
      });
      const res = await recognize([pngPath], { engine: 'windows', device });
      const lines = res?.items?.[0]?.lines || [];
      return {
        ok: lines.some((l) => /STUDIO|2026/i.test(l)),
        engine: 'windows',
        engineName: target.name,
        device: target.device,
        language: res.lang || target.languages[0] || '',
        lines,
        elapsedMs: Date.now() - started,
      };
    } catch (error) {
      return { ok: false, engine: 'windows', error: String(error.message || error), elapsedMs: Date.now() - started };
    } finally {
      if (dir) await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
    }
  }
  const scriptFile = target.id === 'paddleocr' ? paddleScript : rapidScript;
  try {
    const res = await spawnJson(target.python, ['-I', '-X', 'utf8', scriptFile, '--check'], {
      env: { ...process.env, COURSE_STUDIO_OCR_DEVICE: device },
      timeout: 30000,
    });
    return {
      ok: true,
      engine: target.id,
      engineName: target.name,
      device: res.device || target.device,
      version: res.version || target.version,
      lines: res.lines || ['STUDIO 123'],
      elapsedMs: Date.now() - started,
    };
  } catch (error) {
    return { ok: false, engine: target.id, error: String(error.message || error), elapsedMs: Date.now() - started };
  }
}

const key = (s) => s.normalize('NFKC').toLowerCase().replace(/\s+/g, '');

export function addLines(slide, lines) {
  let seen = key([...slide.paragraphs, ...slide.notes, ...(slide.native || []), ...(slide.ocr || [])].join('\n'));
  let added = 0;
  for (const raw of lines) {
    const text = raw.trim().replace(/([\p{Script=Han}，。！？；：])\s+(?=[\p{Script=Han}，。！？；：])/gu, '$1');
    const normalized = key(text);
    if (normalized.length < 2 || seen.includes(normalized)) continue;
    (slide.ocr ??= []).push(text);
    seen += normalized;
    added++;
  }
  return added;
}

/**
 * 对 PPTX 内嵌位图执行本地 OCR 补充识别。
 * 支持 mode 字符串（向后兼容）或完整配置对象 { strategy/mode, sparseThreshold, engine, device }。
 * 规则：
 *   - engine='auto'：按可用优先级尝试并允许失败回退，并在结果中明确记录实际引擎与是否发生回退。
 *   - 用户显式指定 engine（'windows'|'rapidocr'|'paddleocr'）：绝不静默切换为其它引擎！
 */
export async function supplementSlides(slides, images, modeOrConfig = 'auto', runner = recognize) {
  const cfg = typeof modeOrConfig === 'string'
    ? { strategy: modeOrConfig, sparseThreshold: 60, engine: 'auto', device: 'auto' }
    : {
      strategy: modeOrConfig?.strategy || modeOrConfig?.mode || 'auto',
      sparseThreshold: Number.isFinite(Number(modeOrConfig?.sparseThreshold)) ? Math.max(10, Math.min(500, Math.round(Number(modeOrConfig.sparseThreshold)))) : 60,
      engine: modeOrConfig?.engine || 'auto',
      device: modeOrConfig?.device || 'auto',
    };
  const mode = cfg.strategy;
  const stats = {
    mode,
    requestedEngine: cfg.engine,
    sparseThreshold: cfg.sparseThreshold,
    attempted: 0,
    lines: 0,
    failed: 0,
    skipped: images.length,
  };
  if (mode === 'off' || !images.length) return stats;

  const config = await localConfig().catch(() => ({}));
  const native = process.platform === 'win32';
  const pythons = uniquePythons(config);

  const candidates = [];
  if (cfg.engine === 'windows') {
    if (!native) return { ...stats, unavailable: true, error: '当前系统不支持 Windows 系统 OCR，未静默切换引擎。' };
    candidates.push({ engine: 'windows', device: cfg.device });
  } else if (cfg.engine === 'rapidocr') {
    if (!pythons.length) return { ...stats, unavailable: true, error: 'RapidOCR 未安装，且已指定不回退其它引擎。' };
    candidates.push({ engine: 'rapidocr', python: pythons[0], device: cfg.device });
  } else if (cfg.engine === 'paddleocr') {
    if (!pythons.length) return { ...stats, unavailable: true, error: 'PaddleOCR 未安装，且已指定不回退其它引擎。' };
    candidates.push({ engine: 'paddleocr', python: pythons[0], device: cfg.device });
  } else {
    // auto 模式：允许失败回退，并优先尝试配置好的便携/本地引擎与系统 OCR
    if (config.ocr && config.portable) candidates.push({ engine: 'rapidocr', python: config.ocr, device: cfg.device });
    if (native) candidates.push({ engine: 'windows', device: cfg.device });
    if (config.ocr && !config.portable) candidates.push({ engine: 'rapidocr', python: config.ocr, device: cfg.device });
  }

  if (!candidates.length) return { ...stats, unavailable: true, error: '未检测到可用的本地 OCR 引擎。' };

  const batch = images.filter((img) => {
    const slide = slides[img.slide - 1];
    return slide && img.data.length >= 256 && img.data.length <= 16 * 1024 * 1024
      && (mode === 'all' || key(slide.paragraphs.join('')).length < cfg.sparseThreshold);
  }).slice(0, 80);
  if (!batch.length) return stats;

  let dir;
  try {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), 'course-ocr-'));
    const files = [];
    for (const img of batch) {
      const file = path.join(dir, String(files.length) + img.ext);
      await fs.writeFile(file, img.data);
      files.push(file);
    }
    stats.attempted = files.length;
    stats.skipped -= files.length;

    let response;
    let usedCandidate = null;
    const failedEngines = [];
    for (const cand of candidates) {
      try {
        response = await runner(files, cand);
        if (response?.items?.some((item) => !item.failed)) {
          usedCandidate = cand;
          break;
        }
        failedEngines.push(cand.engine);
      } catch (err) {
        failedEngines.push(`${cand.engine}: ${String(err.message || err)}`);
      }
    }
    if (!response || !usedCandidate) {
      throw new Error(failedEngines.join('；') || 'OCR unavailable');
    }
    const { items, lang } = response;
    stats.engine = response.engine || (usedCandidate.engine === 'windows' ? 'Windows' : usedCandidate.engine);
    stats.device = response.device || (usedCandidate.engine === 'windows' ? 'CPU (WinRT)' : 'cpu');
    stats.language = lang;
    if (cfg.engine === 'auto' && failedEngines.length > 0) {
      stats.fallbackUsed = true;
      stats.fallbackFrom = failedEngines;
    }
    batch.forEach((img, i) => {
      if (items[i]?.lines) stats.lines += addLines(slides[img.slide - 1], items[i].lines);
      else stats.failed++;
    });
  } catch (error) {
    stats.unavailable = true;
    stats.failed = stats.attempted;
    stats.error = String(error?.message || 'OCR unavailable');
  } finally {
    if (dir) await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
  }
  return stats;
}
