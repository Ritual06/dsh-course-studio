import { chromium } from 'playwright-core';
import { build } from 'esbuild';

const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents:
      "import {models} from './src/studio/index.js';import {pen} from './src/studio/core.js';window.models=models;window.pen=pen;import React from 'react';import{createRoot}from'react-dom/client';window.React=React;window.root=createRoot(document.querySelector('#root'));window.__ModuleLoader__={load:m=>window.api=m.factory(()=>React).testApi}",
  },
  bundle: true,
  write: false,
  define: { 'process.env.NODE_ENV': '"production"' },
});
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
});
try {
  const page = await browser.newPage();
  await page.setContent('<div id="root"></div>');
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  await page.addScriptTag({ path: 'client.js' });
  const result = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 360;
    const c = canvas.getContext('2d'),
      base = pen(c, '#000');
    const results = {};
    for (const [id, expr, p] of [
      ['convolution', ['exp(-x^2)', 'sin(3*x)']],
      ['convolution', ['exp(-x^2)', 'sin(3*x+t)']],
      ['implicit', ['x^2+y^2-4']],
      ['implicit', ['x^2+y^2-4*t']],
      ['sample', [], [100, 2]],
      ['fft', ['sin(2*pi*12*x)'], [6, 17, 0.5, 8]],
      ['surface', ['sin(x)*cos(y)']],
    ]) {
      const m = models.get(id);
      if (!m) throw new Error(id);
      const params = p || m.params.map((v) => v.value),
        cache = {},
        times = [],
        reads = [];
      const compiled = expr.map((e) => api.compilePlotExpr(e, ['x', 'y', 'a', 'b', 'c', 't']));
      let calls = 0;
      for (let i = -4; i < 35; i++) {
        const t = (i + 5) / 40;
        const inputs = {
          ...base,
          cache,
          rot: [0, 0],
          expr,
          t,
          rows: [],
          f: (k, x, y = 0) => {
            calls++;
            return compiled[k](x, { x, y, t, a: params[0], b: params[1], c: params[2] });
          },
        };
        c.clearRect(0, 0, 640, 360);
        const start = performance.now();
        const r = m.draw(inputs, params);
        if (i >= 0) {
          times.push(performance.now() - start);
          reads.push(r);
        }
        c.getImageData(0, 0, 1, 1);
      }
      times.sort((a, b) => a - b);
      results[id + ':' + expr.join(',')] = {
        median: +times[17].toFixed(2),
        avg: +(times.reduce((x, y) => x + y) / 35).toFixed(2),
        calls,
        reads,
      };
    }
    return results;
  });
  if (process.argv.includes('--json')) console.log(JSON.stringify(result));
  else
    console.table(
      Object.entries(result).map(([scene, { median, avg, calls }]) => ({
        scene,
        medianMs: median,
        meanMs: avg,
        callsIncludingWarmup: calls,
      })),
    );
} finally {
  await browser.close();
}
