#!/usr/bin/env node
/**
 * 构建聊天内嵌讲解卡：React 仍由 DSH 客户端模块加载器提供；
 * KaTeX 及其字体样式在构建时打进 client.js，离线可用且无需页面额外的 CDN。
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
const body = await fs.readFile(path.join(root, 'src', 'client-body.js'), 'utf8');
if (!body.includes('function createPlugin(')) throw new Error('src/client-body.js must define createPlugin()');

const katexCss = await fs.readFile(path.join(root, 'node_modules', 'katex', 'dist', 'katex.min.css'), 'utf8');
// 字体走本插件带认证的同源静态路由（见 runtime-v32.js / runtime.js）。
const scopedCss = katexCss.replace(/url\(fonts\/([^)]+)\)/g, 'url("/course-studio/api/katex/fonts/$1")');
const banner = `/* DSH Course Studio v${pkg.version} · guided enhance-lesson fences with KaTeX. */`;
const entry = [
  "import KATEX from 'katex';",
  "import 'katex/contrib/mhchem';",
  "import {studioKit,normalizeStudio} from './src/studio/index.js';",
  "import { parseNumericAnswer } from './lib/numeric-answer.js';",
  "import { createExperimentKit, normalizeExperiment, experimentTypes } from './src/experiments.js';",
  'const PKG_VERSION = ' + JSON.stringify(pkg.version) + ';',
  'const KATEX_CSS = ' + JSON.stringify(scopedCss) + ';',
  'window.__ModuleLoader__.load({',
  '  id: "dsh-course-studio",',
  '  factory: function (require) {',
  body,
  '    return createPlugin(require);',
  '  },',
  '});',
  '',
].join('\n');

let bundled;
try {
  bundled = await build({
    stdin: { contents: entry, resolveDir: root, sourcefile: 'dsh-course-studio-client-entry.js', loader: 'js' },
    bundle: true, write: false, format: 'iife', platform: 'browser', target: ['es2020'],
    minify: true, charset: 'utf8', legalComments: 'none', logLevel: 'silent',
    banner: { js: banner }, define: { 'process.env.NODE_ENV': '"production"' },
  });
} catch (error) {
  console.error(error.errors ? error.errors.map(e => e.text + ' @ ' + (e.location?.file || '') + ':' + (e.location?.line || '')).join('\n') : (error.stack || String(error)));
  process.exit(1);
}
const output = bundled.outputFiles[0].text;
const outFile = path.join(root, 'client.js');
await fs.writeFile(outFile, output, 'utf8');
const checked = spawnSync(process.execPath, ['--check', outFile], { encoding: 'utf8' });
if (checked.status !== 0) {
  console.error(checked.stderr || checked.stdout);
  process.exit(checked.status ?? 1);
}
console.log(`✓ client.js ${(Buffer.byteLength(output) / 1024).toFixed(2)} KB · v${pkg.version} · KaTeX 公式/配图/语义渲染 · 语法检查通过`);
