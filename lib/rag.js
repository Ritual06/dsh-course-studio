// Only configuration in the local user's profile may select a Python executable.
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';

const script = fileURLToPath(new URL('../scripts/rag-worker.py', import.meta.url));
let current, idle, retryAfter = 0, queue = Promise.resolve();

function launch(python, root) {
  const child = spawn(python, ['-I', '-u', script, root], {
    windowsHide:true, stdio:['pipe','pipe','ignore']
  });
  const worker = {child, root, python};
  const fail = () => {
    if (current === worker) current = null;
    worker.finish?.(null);
    child.kill();
  };
  child.once('error', fail);
  child.once('exit', fail);
  child.stdin.on('error', fail);
  const lines = createInterface({input:child.stdout});
  lines.on('line', line => {
    try { worker.finish?.(JSON.parse(line)); } catch { fail(); }
  });
  lines.on('error', fail);
  worker.request = payload => new Promise(resolve => {
    const timer = setTimeout(fail, 90000);
    worker.finish = reply => {
      worker.finish = null;
      clearTimeout(timer);
      resolve(reply);
    };
    child.stdin.ref();
    child.stdout.ref();
    child.stdin.write(JSON.stringify(payload)+'\n');
  });
  child.unref();
  return worker;
}

async function run(payload) {
  const root = path.resolve(process.env.COURSE_STUDIO_RAG_DIR ||
    path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), '.local','share'), 'CourseStudio','rag'));
  if (Date.now() < retryAfter) return {error:'retry-later'};
  let config;
  try { config = JSON.parse((await readFile(path.join(root,'config.json'),'utf8')).replace(/^\uFEFF/,'')); }
  catch (err) { return {error:err.code === 'ENOENT' ? 'unconfigured' : 'configuration'}; }
  if (typeof config?.python !== 'string' || !path.isAbsolute(config.python)) return {error:'configuration'};
  clearTimeout(idle);
  if (!current || current.root !== root || current.python !== config.python) {
    current?.child.kill();
    current = launch(config.python, root);
  }
  const worker = current;
  const reply = await worker.request(worker.corpus === payload.corpus ?
    {...payload, texts:undefined} : payload);
  worker.child.stdin.unref();
  worker.child.stdout.unref();
  if (!Array.isArray(reply?.ranked)) {
    worker.child.kill();
    current = null;
    retryAfter = Date.now()+60000;
    return {error:reply?.error || 'worker'};
  }
  worker.corpus = payload.corpus;
  idle = setTimeout(() => {
    if (current === worker) current = null;
    worker.child.kill();
  }, 120000).unref();
  return reply;
}

export function retrieve(payload) {
  if (process.env.COURSE_STUDIO_RAG === 'off') return Promise.resolve({error:'disabled'});
  queue = queue.then(() => run(payload)).catch(() => ({error:'worker'}));
  return queue;
}
