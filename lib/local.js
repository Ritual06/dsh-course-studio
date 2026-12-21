import {readFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export const localRoot = () => path.resolve(process.env.COURSE_STUDIO_RAG_DIR ||
  path.join(process.env.LOCALAPPDATA || path.join(os.homedir(),'.local','share'),'CourseStudio','rag'));

export const managedDir = root => path.join(root,'studio-runtime');
export const interpreter = (dir,platform=process.platform) =>
  path.join(dir,...(platform==='win32'?['Scripts','python.exe']:['bin','python']));

async function settings(file) {
  try { return JSON.parse((await readFile(file,'utf8')).replace(/^\uFEFF/,'')) || {}; }
  catch (err) { if (err.code==='ENOENT') return {}; throw err; }
}

// Managed upgrades never rewrite a manually configured interpreter or its packages.
export async function localConfig(root=localRoot()) {
  const dir=managedDir(root);
  const current=await settings(path.join(dir,'settings.json'));
  const legacy=current.rag ? {} : await settings(path.join(root,'config.json'));
  const env=name=>typeof name==='string' && /^(rag|ocr)-[a-z0-9-]+$/.test(name) ?
    interpreter(path.join(dir,name)) : undefined;
  return {
    root, current, python:env(current.rag) || legacy.python,
    models:current.models==='managed' ? path.join(dir,'models') : root,
    device:current.device==='cpu' ? 'cpu' : 'auto',
    ocr:env(current.ocr), portable:current.portable===true
  };
}

export function workerArgs(script,config) {
  return ['-I','-X','utf8','-u',script,config.root,config.models,config.device,
    config.current.rag ? 'managed' : 'legacy'];
}
