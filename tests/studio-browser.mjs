import { chromium } from 'playwright-core';
import { build } from 'esbuild';
import { models } from '../src/studio/index.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents:
      "import React from 'react';import{createRoot}from'react-dom/client';window.React=React;window.root=createRoot(document.querySelector('#root'));window.__ModuleLoader__={load:m=>window.api=m.factory(()=>React).testApi}",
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
  const page = await browser.newPage({ viewport: { width: 800, height: 900 } }),
    errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.setContent(
    '<style>body{font:16px system-ui;color:#173046}#root{max-width:670px;margin:auto}*{box-sizing:border-box}</style><div class="csl-root" data-csl-theme="dark" id="root"></div>',
  );

  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  await page.addScriptTag({ path: 'client.js' });
  await page.evaluate(() => {
    const style = document.createElement('style');
    style.textContent = api.studioStyles;
    document.head.appendChild(style);
    window.show = (raw, context = '') => {
      const visual = api.normalizeVisual(raw, context);
      root.render(React.createElement(api.VisualBlock, { visual }));
    };
  });
  assert.equal(
    await page.evaluate(() => api.renderKatexHtml('\\ce{2H2 + O2 -> 2H2O}', true)?.includes('katex')),
    true,
  );
  for (const [id] of models) {
    const rows = {
      customLab: [['试管', '滴加', '出现沉淀', '白', '沉淀', 50]],
      scene: [['point', 'A', '10+80*t', 50]],
      molecular: [
        ['C', 0, 0, 0, '2'],
        ['O', 1, 1, 0],
      ],
      read: [
        ['We', '主语', '我们'],
        ['learn', '谓语', '学习'],
      ],
      history: [
        ['事件甲', 1900, '甲', '背景'],
        ['事件乙', 1950, '乙', '影响'],
      ],
      network: [['甲', '支持', '乙', '示例']],
      map: [
        ['甲', 100, 30, 1800],
        ['乙', 80, 12, 1850],
      ],
      listen: [[0, 2, 'test']],
    }[id];
    await page.evaluate(({ id, rows }) => show({ type: 'studio', mode: id, rows }), { id, rows });
    const section = page.locator('[data-mode="' + id + '"]');
    await section.waitFor({ timeout: 3500 });
    if (id === 'art') {
      const png = await page.screenshot();
      await section
        .locator('input[type=file]')
        .setInputFiles({ name: 'sample.png', mimeType: 'image/png', buffer: png });
      await section.locator('select').selectOption('频谱');
      await page.waitForFunction(
        () => document.querySelector('canvas').getContext('2d').getImageData(480, 180, 1, 1).data[0] > 200,
        null,
        { timeout: 3500 },
      );
      continue;
    }
    if (id === 'listen') {
      await section.locator('audio').waitFor();
      continue;
    }
    await page.waitForFunction(
      () => document.querySelector('canvas')?.getAttribute('aria-label')?.trim().includes(' '),
      null,
      { timeout: 2500 },
    );
    const result = await section.locator('canvas').evaluate((c) => {
      const bytes = new Uint32Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer);
      return [c.getAttribute('aria-label'), bytes.some((n) => n !== 0)];
    });
    assert.ok(result[1] && !/无法绘制|NaN|undefined|表达式无效/.test(result[0]), id + ' ' + result[0]);
    const progress = section.locator('input[aria-label="演示进度"]');
    if (await progress.count()) await progress.press('End');
    if (
      process.env.STUDIO_SHOTS &&
      ['lab1', 'lab6', 'convolution', 'orbit', 'surface', 'circuit', 'molecule', 'map'].includes(id)
    )
      await section.screenshot({ path: process.env.STUDIO_SHOTS + '/' + id + '.png' });
  }
  await page.evaluate(() => document.querySelector('#root').setAttribute('data-csl-theme', 'light'));
  await page.setViewportSize({ width: 375, height: 850 });
  await page.evaluate(() => show('auto', '酸碱滴定'));
  const lab = page.locator('[data-mode=lab1]');
  await lab.getByText('4 结论').click({ timeout: 3000 });
  await lab.getByText(/持久浅粉色/).waitFor({ timeout: 2500 });
  await lab.getByText('重置').click();
  await lab.getByRole('button', { name: '播放' }).click();
  await page.waitForFunction(() => +document.querySelector('input[aria-label="演示进度"]').value > 0);
  await lab.getByText('暂停').click();
  await page.locator('select[aria-label="切换演示"]').selectOption('titration');
  await page.locator('[data-mode=titration]').waitFor({ timeout: 3000 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.evaluate(() =>
    root.render(
      React.createElement(api.LessonCard, {
        data: {
          version: 2,
          title: '科学课',
          points: [
            { title: '信号卷积', visual: 'auto' },
            { title: '三维曲面', visual: { type: 'studio', mode: 'surface', expr: ['a*sin(x)*cos(y)'] } },
          ],
        },
      }),
    ),
  );
  await page.locator('[data-mode=surface]').waitFor({ timeout: 3000 });
  assert.equal(await page.locator('canvas').count(), 2);
  assert.deepEqual(errors, []);
  console.log('Chrome OK', models.size, 'models, mhchem, stages, autoplay, mobile, lesson integration');
} finally {
  await browser.close();
}
