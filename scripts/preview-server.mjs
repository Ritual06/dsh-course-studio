#!/usr/bin/env node
/**
 * 离屏预览：用 profile 里的 React UMD 直接渲染 LessonCard，验证图解在真实浏览器里的样子。
 * 只读仓库文件，不触碰插件数据；端口默认 5189。
 */
import { createServer } from 'node:http';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const profile = process.env.DSH_PROFILE_DIR || 'C:/Users/27237/.dsh/profiles/desktop';
const port = Number(process.env.PREVIEW_PORT || 5189);
const umdDir = process.argv[2] || process.env.REACT_UMD_DIR || null;
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.json': 'application/json; charset=utf-8',
};

async function send(res, status, file, type) {
  try {
    const body = await fs.readFile(file);
    res.writeHead(status, { 'content-type': type || types[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch (error) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('not found: ' + path.basename(file));
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === '/') pathname = '/preview.html';
  if (pathname === '/preview.html') return send(res, 200, path.join(root, 'scripts', 'preview.html'));
  if (/^\/scripts\/[a-z0-9._-]+$/i.test(pathname)) return send(res, 200, path.join(root, pathname.replace(/^\//, '')));
  if (pathname === '/client.js') return send(res, 200, path.join(root, 'client.js'));
  if (pathname === '/react.js') return send(res, 200, path.join(umdDir || path.join(profile, 'node_modules'), 'react', 'umd', 'react.production.min.js'));
  if (pathname === '/react-dom.js') return send(res, 200, path.join(umdDir || path.join(profile, 'node_modules'), 'react-dom', 'umd', 'react-dom.production.min.js'));
  if (pathname.startsWith('/course-studio/api/content/')) {
    const rel = pathname.slice('/course-studio/api/content/'.length);
    const target = path.resolve(root, 'content', rel);
    if (!target.startsWith(path.resolve(root, 'content'))) { res.writeHead(403); res.end('forbidden'); return; }
    return send(res, 200, target);
  }
  return send(res, 404, path.join(root, 'scripts', 'missing'));
});

server.listen(port, '127.0.0.1', () => {
  console.log('preview http://127.0.0.1:' + port + '/preview.html');
});
