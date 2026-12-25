import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { models } from '../src/studio/index.js';
const output = process.argv[2] || 'studio-preview.html';
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents:
      "import React from 'react';import{createRoot}from'react-dom/client';window.React=React;window.root=createRoot(document.querySelector('#root'));window.__ModuleLoader__={load:m=>window.api=m.factory(()=>React).testApi}",
  },
  bundle: true,
  minify: true,
  write: false,
  define: { 'process.env.NODE_ENV': '"production"' },
});
const client = await readFile('client.js', 'utf8');
const credits = await Promise.all(
  [
    'LICENSE',
    'node_modules/react/LICENSE',
    'node_modules/react-dom/LICENSE',
    'node_modules/scheduler/LICENSE',
    'node_modules/katex/LICENSE',
    'vendor/world-atlas-LICENSE',
  ].map((p) => readFile(p, 'utf8')),
);
function preview(entries) {
  const samples = {
    read: [
      ['When the rain stopped', '时间状语从句', '雨停的时候，说明主句动作发生的时间。'],
      ['we', '主语', '我们'],
      ['opened', '谓语', '一般过去时'],
      ['the window.', '宾语', '窗户'],
    ],
    network: [
      ['林黛玉', '表兄妹', '贾宝玉', '《红楼梦》人物关系示例'],
      ['贾母', '祖母', '贾宝玉'],
      ['贾母', '外祖母', '林黛玉'],
    ],
    history: [
      ['造纸技术改进', 105, '技术史', '蔡伦改进造纸术'],
      ['赤壁之战', 208, '政治史', '三国鼎立的基础'],
      ['西晋统一', 280, '政治史', '西晋灭吴'],
    ],
    map: [
      ['西安', 108.94, 34.34],
      ['敦煌', 94.66, 40.14],
      ['喀什', 75.99, 39.47],
    ],
    listen: [
      [0, 2, 'Listen carefully.'],
      [2, 5, 'Try again.'],
    ],
    customLab: [
      ['试管', '观察初始溶液', '澄清', '蓝', '无', 35],
      ['试管', '滴入试剂', '液面升高', '蓝', '滴加', 50],
      ['试管', '静置观察', '底部出现沉淀', '蓝', '沉淀', 55],
    ],
    molecular: [
      ['O', 0, 0, 0, '2 3'],
      ['H', 1.4, 1.08, 0],
      ['H', -1.4, 1.08, 0],
    ],
    scene: [
      ['point', 'A', '15+70*t', '80-220*t*(1-t)'],
      ['arrow', 'v', '15+70*t', '80-220*t*(1-t)', '24+70*t', '80-220*t*(1-t)+28*(2*t-1)'],
      ['line', '地面', 8, 83, 94, 83],
    ],
  };
  const get = (id) => document.getElementById(id);
  const style = document.createElement('style');
  style.textContent = window.api.studioStyles;
  document.head.append(style);
  function openDemo(id) {
    const raw = { type: 'studio', mode: id, rows: samples[id], p: id === 'map' ? [95, 38, 5, 2] : undefined };
    const visual = window.api.normalizeVisual(raw);
    window.root.render(React.createElement(window.api.VisualBlock, { visual }));
    get('mode').value = id;
    get('code').textContent = JSON.stringify(raw, null, 1);
    get('root').dataset.cslTheme = get('theme').checked ? 'light' : 'dark';
  }
  for (const [id, name] of entries) {
    get('mode').add(new Option(name + ' · ' + id, id));
    if (
      ['lab1', 'lab3', 'molecule', 'convolution', 'quantum', 'orbit', 'surface', 'read', 'art'].includes(id)
    ) {
      const b = document.createElement('button');
      b.textContent = name;
      b.onclick = () => openDemo(id);
      get('links').append(b);
    }
  }
  get('mode').onchange = (e) => openDemo(e.target.value);
  get('theme').onchange = () => openDemo(get('mode').value);
  openDemo('lab1');
}
const script =
  outputFiles[0].text +
  '\n' +
  client +
  '\n;(' +
  preview.toString() +
  ')(' +
  JSON.stringify([...models.values()].map((m) => [m.id, m.name])) +
  ')';
const html = String.raw`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DSH Course Studio · 学科实验室</title>
<style>body{margin:0;background:#101619;color:#eff6f8;font:16px/1.6 system-ui,sans-serif}main{max-width:805px;margin:auto;padding:28px 16px}h1{margin:4px 0 12px;font-size:clamp(23px,4vw,34px)}small{letter-spacing:2px;color:#76dcd1}nav{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:14px 0}nav button,#mode{border:1px solid #46555a;background:#1e2b32;color:white;padding:8px 12px;border-radius:9px;cursor:pointer}#mode{max-width:100%}nav button:hover{border-color:#76dcd1}details{margin:16px 0;color:#abbdc8}pre{white-space:pre-wrap;overflow-wrap:anywhere}#root>div>label{display:none!important}#root{border-radius:16px}#root[data-csl-theme=light]{background:white;color:#182a36}</style>
<main><small>DSH COURSE STUDIO　/　4.0</small><h1>学科实验室</h1>
<nav><select id="mode" aria-label="全部演示"></select><label><input type="checkbox" id="theme"> 浅色</label></nav>
<nav id="links"></nav><div id="root" class="csl-root"></div>
<details><summary>查看讲义中的 visual 数据</summary><pre id="code"></pre></details>
<p>本地预览 · 示例数据用于演示组件，录音与图片请使用自己的材料。预览不连接导师或学习记录。</p>
<details><summary>许可与第三方声明</summary><pre>@@LICENSE@@</pre></details></main>
<script>@@SCRIPT@@</script></html>`;
await writeFile(
  output,
  html
    .replace('@@LICENSE@@', () => credits.join('\n\n').replaceAll('&', '&amp;').replaceAll('<', '&lt;'))
    .replace('@@SCRIPT@@', () => script.replace(/<\/script/gi, '<\\/script')),
);
