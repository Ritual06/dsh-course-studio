// Only configuration in the local user's profile may select a Python executable.
import { spawn } from 'node:child_process';
import { localConfig, workerArgs } from './local.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';

const script = fileURLToPath(new URL('../scripts/rag-worker.py', import.meta.url));
let current, idle, retryAfter = 0, queue = Promise.resolve();

function launch(config, key) {
  const child = spawn(config.python, workerArgs(script,config), {
    windowsHide:true, stdio:['pipe','pipe','ignore']
  });
  const worker = {child, key};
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
  let config;
  try { config=await localConfig(); } catch { return {error:'configuration'}; }
  if (!config.python) return {error:'unconfigured'};
  if (typeof config.python!=='string' || !path.isAbsolute(config.python)) return {error:'configuration'};
  if (Date.now() < retryAfter) return {error:'retry-later'};
  clearTimeout(idle);
  const key=JSON.stringify([config.python,...workerArgs(script,config)]);
  if (!current || current.key !== key) {
    current?.child.kill();
    current = launch(config, key);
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
