import { chromium } from 'playwright-core';
import { build } from 'esbuild';
import { models } from '../src/studio/index.js';
import assert from 'node:assert/strict';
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
  for (const [theme, width, surface] of [
    ['dark', 800, 'solid'],
    ['light', 800, 'solid'],
    ['light', 375, 'transparent'],
  ]) {
    await page.setViewportSize({ width, height: 950 });
    await page.evaluate(
      ([theme, surface]) => {
        const el = document.querySelector('#root');
        el.dataset.cslTheme = theme;
        el.dataset.cslSurface = surface;
        document.body.style.background = theme === 'light' ? '#e0ebf4' : '#101720';
      },
      [theme, surface],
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
          ['When the rain stopped,', '时间状语从句', '雨停时'],
          ['we', '主语', '我们'],
          ['noticed', '谓语', '注意到', '/ˈnəʊtɪst/'],
          ['a rainbow', '宾语', '一道彩虹'],
          ['above the hills.', '地点状语', '在山丘上方。'],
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
      await page.evaluate(
        ({ id, rows }) =>
          show({ type: 'studio', mode: id, rows, p: id === 'map' ? [0, 0, 1, 2] : undefined }),
        { id, rows },
      );
      const section = page.locator('[data-mode="' + id + '"]');
      await section.waitFor({ timeout: 3500 });
      assert.ok(
        await section.evaluate(
          (el) =>
            el.scrollWidth <= el.clientWidth + 1 &&
            document.documentElement.scrollWidth <= innerWidth &&
            [...el.querySelectorAll('input[type=range]')].every(
              (r) => getComputedStyle(r).appearance === 'none' && r.style.getPropertyValue('--fill'),
            ),
        ),
        id + ' ' + width,
      );
      const segment = section.locator('[role=group] button').last();
      if (await segment.count()) {
        await segment.click();
        assert.equal(await segment.getAttribute('aria-pressed'), 'true');
        await section.getByText('重置', { exact: true }).click();
      }
      if (id === 'chem') {
        await section.locator('select').selectOption('6');
        await section.locator('svg[aria-label="混合物过滤"]').waitFor();
        await section.getByText('重置', { exact: true }).click();
      }
      if (id === 'art') {
        const png = await page.screenshot();
        // A failed second decode must release the first bitmap without replacing the active pair.
        await page.evaluate(() => {
          window.originalClose = ImageBitmap.prototype.close;
          window.released = 0;
          ImageBitmap.prototype.close = function () {
            window.released++;
            return window.originalClose.call(this);
          };
        });
        await section.locator('input[type=file]').setInputFiles([
          { name: 'valid.png', mimeType: 'image/png', buffer: png },
          { name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('bad image') },
        ]);
        await section.getByText(/请选择每张不超过/).waitFor({timeout:3500});
        assert.equal(await page.evaluate(() => {
          ImageBitmap.prototype.close = window.originalClose;
          return window.released;
        }), 1);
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
        await section.getByText('显示原文').click();
        assert.match(await section.innerText(), /test/);
        await section.getByText('单句循环').click();
        await section.getByText('停止循环').waitFor();
        await section.locator('audio').waitFor({ state: 'attached' });
        continue;
      }
      if (id === 'read') {
        const tokens = section.locator('.csl-studio-word');
        assert.equal(await tokens.count(), rows.length);
        await tokens.nth(2).focus();
        await section.getByText('/ˈnəʊtɪst/').waitFor();
        await section.getByText('下一个').click();
        assert.equal(await tokens.nth(3).getAttribute('aria-pressed'), 'true');
        await tokens.nth(2).click();
      } else if (/^lab\d+$|^chem$|^customLab$/.test(id)) {
        const svg = section.locator('svg.csl-studio-stage');
        assert.ok(
          await svg.evaluate(
            (el) =>
              el.querySelector('defs clipPath') &&
              el.querySelectorAll('path').length > 2 &&
              el.getBBox().height > 100 &&
              !/NaN|undefined/.test(el.outerHTML),
          ),
          id,
        );
      } else {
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
      }
      const param = section.locator('.csl-studio-param input').first();
      if (await param.count()) {
        await param.press('Home');
        await section.getByText('重置', { exact: true }).click();
      }
      if (id === 'convolution' && width === 375)
        assert.ok(await section.locator('canvas').evaluate((el) => el.height >= el.width));
      const progress = section.locator('input[aria-label="演示进度"]');
      if (await progress.count()) {
        await progress.press('End');
        assert.equal(await progress.inputValue(), '1');
        const target = {
          lab1: 0.39,
          lab3: 0.65,
          lab6: 0.68,
          lab7: 0.62,
          convolution: 0.43,
          orbit: 0.31,
          circuit: 0.34,
          molecule: 0.14,
          force: 0.48,
          surface: 0.42,
        }[id];
        if (target)
          await progress.evaluate((el, v) => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v);
            el.dispatchEvent(new Event('input', { bubbles: true }));
          }, target);
      }
      assert.ok(
        await section.evaluate(
          (el) =>
            el.scrollWidth <= el.clientWidth + 1 &&
            document.documentElement.scrollWidth <= innerWidth &&
            !/无法绘制|NaN|undefined/.test(el.innerText),
        ),
        id + ' after interaction',
      );
      if (process.env.STUDIO_SHOTS) await page.evaluate(() => document.activeElement?.blur());
      if (
        process.env.STUDIO_SHOTS &&
        [
          'read',
          'lab3',
          'lab7',
          'cell',
          'anatomy',
          'logic',
          'force',
          'lens',
          'normal',
          'spring',
          'lab1',
          'lab6',
          'convolution',
          'orbit',
          'surface',
          'circuit',
          'molecule',
          'map',
        ].includes(id)
      )
        await section.screenshot({
          animations: 'disabled',
          path: process.env.STUDIO_SHOTS + '/' + id + '-' + theme + '-' + width + '.png',
        });
    }
  }
  if (process.env.STUDIO_BENCH) {
    await page.setViewportSize({ width: 800, height: 940 });
    for (const mode of ['lab1', 'lab3', 'convolution', 'surface', 'orbit', 'molecule', 'map']) {
      await page.evaluate((mode) => show({ type: 'studio', mode }), mode);
      const section = page.locator('[data-mode=' + mode + ']');
      const progress = section.locator('[aria-label=演示进度]');
      await progress.press('End');
      await section.getByText('播放', { exact: true }).click();
      const fps = await progress.evaluate(
        (input) =>
          new Promise((resolve) => {
            const fill = () => input.style.getPropertyValue('--fill');
            let last = fill(),
              n = 0,
              start = performance.now();
            function frame(now) {
              if (last !== fill()) {
                last = fill();
                n++;
              }
              if (now - start < 1600) requestAnimationFrame(frame);
              else resolve(Math.round((1000 * n) / (now - start)));
            }
            requestAnimationFrame(frame);
          }),
      );
      console.log(mode, fps, 'rAF samples with progress changes/s');
    }
    await page.setViewportSize({ width: 375, height: 850 });
  }
  await page.evaluate(() => document.querySelector('#root').setAttribute('data-csl-theme', 'light'));
  await page.setViewportSize({ width: 375, height: 850 });
  await page.evaluate(() => show('auto', '酸碱滴定'));
  const lab = page.locator('[data-mode=lab1]');
  await lab.getByText('4 结论').click({ timeout: 3000 });
  await lab.getByText(/持久浅粉色/).waitFor({ timeout: 2500 });
  assert.equal(await lab.locator('[aria-label=演示进度]').inputValue(), '1');
  await lab.locator('[aria-label=演示进度]').press('Home');
  assert.equal(await lab.getByText('1 准备').getAttribute('aria-pressed'), 'true');
  await lab.getByText('重置').click();
  await lab.getByRole('button', { name: '播放' }).click();
  await page.waitForFunction(() => +document.querySelector('input[aria-label="演示进度"]').value > 0);
  await lab.getByText('暂停').click();
  await lab.getByText('1×').click();
  await lab.getByText('2×').click();
  await lab.getByText('0.5×').click();
  await lab.getByText('重置').click();
  await lab.getByText('+', { exact: true }).click();
  assert.equal(await lab.locator('[aria-label=演示进度]').inputValue(), '0.05');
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
  await page.evaluate(() =>
    root.render(
      React.createElement(
        'div',
        null,
        ...['lab1', 'lab3'].map((mode) =>
          React.createElement(api.VisualBlock, {
            key: mode,
            visual: api.normalizeVisual({ type: 'studio', mode }),
          }),
        ),
      ),
    ),
  );
  await page.locator('[data-mode=lab3] svg').waitFor();
  assert.ok(
    await page.evaluate(() => {
      const ids = [...document.querySelectorAll('svg.csl-studio-stage defs [id]')].map((el) => el.id);
      return ids.length > 10 && new Set(ids).size === ids.length;
    }),
  );
  await page.evaluate(() =>
    show({
      type: 'studio',
      mode: 'read',
      rows: [
        ['学', '主语'],
        ['而时习之', '谓语'],
        ['，', '标点'],
        ['不亦说乎？', '反问'],
        ['A'.repeat(180), '测试'],
      ],
    }),
  );
  const sentence = page.locator('.csl-studio-sentence');
  await sentence.waitFor();
  assert.ok(
    await sentence.evaluate(
      (el) =>
        el.scrollWidth <= el.clientWidth + 1 &&
        ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent === ' '),
    ),
  );
  await page.evaluate(() => show({ type:'studio', mode:'convolution', expr:['a','1'] }));
  const convolution = page.locator('[data-mode=convolution]');
  const readout = convolution.locator('canvas');
  await readout.waitFor();
  await convolution.locator('[aria-label=演示进度]').press('End');
  assert.match(await readout.getAttribute('aria-label'), /卷积 = 24 /);
  await convolution.locator('input[type=range]').first().press('Home');
  assert.match(await readout.getAttribute('aria-label'), /卷积 = 2\.4 /);
  await convolution.getByText('重置', {exact:true}).click();
  assert.match(await readout.getAttribute('aria-label'), /卷积 = 24 /);
  await page.evaluate(() => show({ type:'studio', mode:'convolution', expr:['t','1'] }));
  await page.waitForFunction(() => document.querySelector('canvas')?.ariaLabel.includes('卷积 = 0 '));
  await convolution.locator('[aria-label=演示进度]').press('End');
  assert.match(await readout.getAttribute('aria-label'), /卷积 = 12 /);
  assert.deepEqual(errors, []);
  console.log('Chrome OK', models.size, 'models, mhchem, stages, autoplay, mobile, lesson integration');
} finally {
  await browser.close();
}
