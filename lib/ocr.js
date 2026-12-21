import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import {localConfig} from './local.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/ocr-windows.ps1',import.meta.url));

const portable = fileURLToPath(new URL('../scripts/ocr-local.py',import.meta.url));

export function recognize(files,python) {
  return new Promise((resolve,reject)=>{
    const child = spawn(python || 'powershell.exe',python ? ['-I','-X','utf8',portable] :
      ['-NoProfile','-NonInteractive','-File',script],
      {windowsHide:true, timeout:60000, stdio:['pipe','pipe','ignore']});
    let output = '';
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', part=>{
      output += part;
      if (output.length > 2_000_000) child.kill();
    });
    child.once('error',reject);
    child.stdin.on('error',reject);
    child.once('close',code=>{
      try {
        if (code) throw new Error('OCR unavailable');
        resolve(JSON.parse(output));
      } catch (err) { reject(err); }
    });
    child.stdin.end(JSON.stringify(files));
  });
}

const key = s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,'');

export function addLines(slide, lines) {
  let seen = key([...slide.paragraphs,...slide.notes,...(slide.native || []),...(slide.ocr || [])].join('\n'));
  let added = 0;
  for (const raw of lines) {
    const text = raw.trim().replace(/([\p{Script=Han}，。！？；：])\s+(?=[\p{Script=Han}，。！？；：])/gu,'$1');
    const normalized = key(text);
    if (normalized.length < 2 || seen.includes(normalized)) continue;
    (slide.ocr ??= []).push(text);
    seen += normalized;
    added++;
  }
  return added;
}

// Only process embedded bitmaps, never slide links or paths supplied in the deck.
export async function supplementSlides(slides, images, mode = 'auto') {
  const stats = {mode, attempted:0, lines:0, failed:0, skipped:images.length};
  if (mode === 'off' || !images.length) return stats;
  const config=await localConfig().catch(()=>({}));
  const native=process.platform==='win32';
  if (!native && !config.ocr) return {...stats,unavailable:true};
  const batch = images.filter(img=>{
    const slide = slides[img.slide-1];
    return slide && img.data.length >= 256 && img.data.length <= 16*1024*1024 &&
      (mode === 'all' || key(slide.paragraphs.join('')).length < 60);
  }).slice(0,80);
  if (!batch.length) return stats;
  let dir;
  try {
    dir = await fs.mkdtemp(path.join(os.tmpdir(),'course-ocr-'));
    const files = [];
    for (const img of batch) {
      const file = path.join(dir,String(files.length)+img.ext);
      await fs.writeFile(file,img.data);
      files.push(file);
    }
    stats.attempted = files.length;
    stats.skipped -= files.length;
    const engines=native ? [undefined] : [];
    if (config.ocr) {
      if (config.portable) engines.unshift(config.ocr);
      else engines.push(config.ocr);
    }
    let response;
    for (const python of engines) {
      try {
        response=await recognize(files,python);
        if (response.items.some(item=>!item.failed)) break;
      } catch { /* Fall through to the next installed engine. */ }
    }
    if (!response) throw new Error('OCR unavailable');
    const {items,lang}=response;
    stats.engine=response.engine || 'Windows';
    stats.language = lang;
    batch.forEach((img,i)=>{
      if (items[i]?.lines) stats.lines += addLines(slides[img.slide-1],items[i].lines);
      else stats.failed++;
    });
  } catch {
    stats.unavailable = true;
    stats.failed = stats.attempted;
  } finally {
    if (dir) await fs.rm(dir,{recursive:true,force:true}).catch(()=>{});
  }
  return stats;
}
