import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/ocr-windows.ps1',import.meta.url));

function recognize(files) {
  return new Promise((resolve,reject)=>{
    const child = spawn('powershell.exe',['-NoProfile','-NonInteractive','-File',script],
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
  if (process.platform !== 'win32') return {...stats,unavailable:true};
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
    const {items,lang} = await recognize(files);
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
