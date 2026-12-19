// Local course index. Only registered teaching text is eligible, never banks or learner records.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

const VERSION = 5;
const segmenter = new Intl.Segmenter('zh', { granularity: 'word' });
const norm = text => String(text).normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
const stop = new Set('什么 如何 为什么 怎么 一下 哪些 这个 那个 我们 说明 举例 解释 之间 讲解 内容 以及 可以 需要 其中 一个 关于 相关 或者 问题 通过 目录 课件 学习 the is of in an and are for to how what why 图片 文字 嵌入 原图 图示 本页 文字稿 课程 知识点'.split(' '));

function words(text) {
  const set = new Set();
  for (const {segment, isWordLike} of segmenter.segment(norm(text))) {
    if (isWordLike && !stop.has(segment) && segment.length > 1 && !/^\d+$/.test(segment)) set.add(segment);
  }
  return [...set];
}
function grams(text) {
  const set = new Set();
  for (const [run] of text.matchAll(/\p{Script=Han}{2,}/gu)) {
    for (let i = 1; i < run.length; i++) {
      const key = run.slice(i-1, i+1);
      if (!stop.has(key)) set.add(key);
    }
  }
  return [...set];
}
function excerpt(text, n) {
  return text.length > n ? text.slice(0, n-1) + '…' : text;
}
function chunks(source, fallback) {
  const entries = [];
  let deck = fallback, heading = '', page = null, skip = false, lines = [];
  function flush() {
    if (!skip && (lines.length || page)) {
      let body = lines.join('\n').trim();
      do {
        let end = body.length;
        if (end > 720) {
          const cut = Math.max(...['\n','。','；','. '].map(s => body.lastIndexOf(s, 719)));
          end = cut > 350 ? cut+1 : 720;
        }
        const text = body.slice(0, end);
        entries.push({ deck, page, heading: heading || deck, text, part: entries.length+1 });
        body = body.slice(end).trim();
      } while (body);
    }
    lines = [];
  }
  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || /^---$|^<a id="slide-|^- \[第 .+\]\(#slide-|^> 由 DSH 课程|^(title|generated_at|slide_count|converter): /.test(line)) continue;
    const name = line.match(/^source:\s*"(.+?\.pptx?)"$/i);
    if (name) {
      flush(); deck = path.basename(name[1]); heading = ''; page = null; skip = false; continue;
    }
    const h = line.match(/^#{1,6}\s+(.+)/);
    if (h) {
      flush();
      const slide = h[1].match(/^第\s*(\d+)\s*页(?:\s*[·:：]\s*(.*))?$/);
      page = slide ? Number(slide[1]) : null;
      heading = excerpt(slide ? slide[2] || '课件页' : h[1], 96);
      skip = /^(?:目录$|原始嵌入图像索引|授课教师|联系方式)|本章自测题|参考答案|答案解析/.test(heading);
      continue;
    }
    if (skip || /^(?:手机|办公室电话|QQ|E-?mail)[：:]/i.test(line)) continue;
    if (/^> 图示：本页含|^> 来源：/.test(line)) continue;
    lines.push(line.replace(/^-\s+/, '').replace(/\\([_*#])/g, '$1'));
  }
  flush();
  return entries;
}

// Slide decks often repeat the same heading. Retain useful phrases verbatim.
function keyPhrases(item) {
  const unique = new Set();
  const lines = item.text.split('\n').map(s=>s.replace(/\*\*/g,'').trim());
  for (const line of lines) {
    const short = line.split(/[：:，。；]/)[0].trim();
    if (short.length<2 || short.length>26 || short===item.heading || /^(?:例|例如|其中|解|说明|结果|问题|解决方法|定义|内容|\d+)$/.test(short)) continue;
    if (line===lines[0] || /[（(][A-Za-z]|[：:]/.test(line) || (line.length<=12 && !/[。？！=]/.test(line))) unique.add(short);
    if (unique.size===3) break;
  }
  if (!unique.size) for (const term of words(item.text).slice(0,3)) unique.add(term);
  return [...unique];
}

function summarizeSource(doc) {
  const counts = new Map();
  for (const item of doc.items) {
    for (const term of words(item.heading + ' ' + item.text)) {
      const bonus = norm(item.heading).includes(term) ? 2 : 0;
      counts.set(term, (counts.get(term) || 0) + 1 + bonus);
    }
  }
  return [...counts].sort((a,b) => b[1]-a[1]).slice(0,8).map(([term]) => term);
}

function compile(docs) {
  const postings = new Map(), rows = [];
  for (const doc of docs) for (const item of doc.items) {
    const heading = norm(item.heading);
    const full = norm(item.heading + '\n' + item.text);
    const id = rows.push({ doc, item, heading, full })-1;
    const terms = new Set([...words(full), ...grams(full), ...(full.match(/[a-z0-9_]+/g) || [])]);
    for (const term of terms) {
      if (!postings.has(term)) postings.set(term, []);
      postings.get(term).push(id);
    }
  }
  return { rows, postings };
}
function rank(index, query, scope, page) {
  const raw = norm(query);
  const terms = new Set(words(raw));
  const coverage = new Map();
  const tokens = new Set([...grams(raw), ...(raw.match(/[a-z0-9_]+/g)||[])].filter(k=>!stop.has(k)));
  const scores = new Map();
  for (const term of new Set([...terms, ...tokens])) {
    if (stop.has(term)) continue;
    const hits = index.postings.get(term) || [];
    const weight = (terms.has(term) ? 2 : 1) * Math.log1p(index.rows.length / (1+hits.length));
    for (const id of hits) {
      const r = index.rows[id];
      if ((scope && r.doc.id !== scope) || (page != null && page !== r.item.page)) continue;
      if (tokens.has(term)) coverage.set(id, (coverage.get(id)||0)+1);
      scores.set(id, (scores.get(id) || 0) + weight * (r.heading.includes(term) ? 1.5 : 1));
    }
  }
  const exact = raw.replace(/^(请|帮我|解释|什么是|如何|为什么|简述|讲解|一下|介绍|举例|\s)+|[？?。]+$/g,'');
  const direct = new Map();
  // An exact match must contain every bigram. Use the rarest posting list
  // as a shortlist, including for queries spanning Chinese word boundaries.
  const anchors = [...grams(exact)].map(term=>index.postings.get(term) || []).sort((a,b)=>a.length-b.length);
  const candidates = anchors[0] ?? index.rows.keys();
  if (exact) for (const id of candidates) {
    const r = index.rows[id];
    if ((scope && r.doc.id !== scope) || (page != null && page !== r.item.page)) continue;
    if (!r.full.includes(exact)) continue;
    if (/^[a-z0-9_]+$/.test(exact) && !r.full.split(/[^a-z0-9_]/).includes(exact)) continue;
    const count = Math.min(5,r.full.split(exact).length-1);
    const bonus = r.item.phrases.some(k=>norm(k).startsWith(exact)) ? 7 : 0;
    const penalty = /学习地图|活学活用|自测|练习|^[一二三四五六七八九十]、/.test(r.heading) || /(?:A|B)[.、] /.test(r.item.text) ? 12 : 0;
    direct.set(id,(scores.get(id)||0)+count*4+bonus-penalty);
  }
  if (direct.size) return [...direct].sort((a,b)=>b[1]-a[1]).map(([id])=>index.rows[id]);
  for (const id of scores.keys()) {
    if ((coverage.get(id)||0) < Math.ceil(tokens.size*0.48)) scores.delete(id);
  }
  return [...scores].sort((a,b)=> b[1]-a[1] || a[0]-b[0]).map(([id])=>index.rows[id]);
}

async function readOptional(file) {
  try { return JSON.parse(await fs.readFile(file, 'utf8')); }
  catch (err) { if (err.code === 'ENOENT' || err instanceof SyntaxError) return null; throw err; }
}

export class KnowledgeBase {
  constructor(contentDir, memoryDir) {
    this.content = contentDir;
    this.library = path.join(path.dirname(contentDir), 'library');
    this.file = path.join(memoryDir, 'knowledge-index.json');
  }

  async refresh(manifest) {
    const sources = manifest.chapters.map(ch => ({
      id: ch.id, title: ch.title, kind: 'chapter', file: ch.file,
      overview: (ch.objectives?.length ? ch.objectives : ch.examFocus || []).slice(0,4),
    }));
    for (const m of manifest.materials || []) {
      if (m.kind !== 'image') sources.push({id:m.id, title:m.title, kind:'material', file:m.file});
    }
    const legacy = await readOptional(path.join(this.library, 'index.json'));
    for (const deck of Array.isArray(legacy?.entries) ? legacy.entries : []) {
      if (deck.markdown?.startsWith('ppt/')) sources.push({id:deck.id, title:deck.title, kind:'deck', file:deck.markdown});
    }
    const old = this.snapshot ?? await readOptional(this.file);
    const valid = old?.version === VERSION && old.course === manifest.id && Array.isArray(old.docs);
    const cache = new Map(valid ? old.docs.filter(d=>d && Array.isArray(d.items) && (this.snapshot ||
      d.items.every(t=>t && typeof t.heading==='string' && typeof t.text==='string' && Array.isArray(t.phrases))))
      .map(d=>[d.id,d]) : []);
    const docs = [], unavailable = [], roots = new Map();
    let changed = !valid;
    for (const meta of sources) {
      const dir = meta.kind === 'deck' ? this.library : this.content;
      if (!/\.(?:md|markdown|txt)$/i.test(meta.file)) continue;
      try {
        const file = await fs.realpath(path.resolve(dir,meta.file));
        if (!roots.has(dir)) roots.set(dir, await fs.realpath(dir));
        const relative = path.relative(roots.get(dir),file);
        if (relative.startsWith('..') || path.isAbsolute(relative) || /^(?:questions|memory)(?:[\\/]|$)/i.test(relative)) {
          unavailable.push(meta.id); continue;
        }
        const stat = await fs.stat(file,{bigint:true});
        const fingerprint = JSON.stringify(meta) + ':' + stat.ino + ':' + stat.size + ':' + stat.mtimeNs + ':' + stat.ctimeNs;
        const prev = cache.get(meta.id);
        if (prev?.fingerprint === fingerprint) { docs.push(prev); continue; }
        const doc = { ...meta, fingerprint, items: chunks(await fs.readFile(file,'utf8'),meta.title) };
        for (const item of doc.items) item.phrases = keyPhrases(item);
        doc.keywords = summarizeSource(doc);
        docs.push(doc);
        changed = true;
      } catch (err) {
        if (!['ENOENT','EACCES','EPERM'].includes(err.code)) throw err;
        unavailable.push(meta.id);
      }
    }
    changed ||= docs.length !== cache.size || docs.some((d,i)=>d.id !== old?.docs?.[i]?.id);
    if (changed) {
      const snapshot = { version:VERSION, course:manifest.id, docs };
      const temp = this.file + '.' + randomUUID() + '.tmp';
      await fs.mkdir(path.dirname(this.file), {recursive:true});
      try {
        await fs.writeFile(temp,JSON.stringify(snapshot));
        await fs.rename(temp,this.file);
      } catch (err) {
        await fs.rm(temp,{force:true}).catch(()=>{});
        throw err;
      }
      this.snapshot = snapshot;
      this.index = null;
    } else this.snapshot = old;
    this.index ??= compile(docs);
    return { docs, unavailable };
  }

  async lookup(manifest, {action, chapterId, sourceId, query = '', offset = 0, limit, page} = {}) {
    const { docs, unavailable } = await this.refresh(manifest);
    const scope = sourceId || chapterId;
    const doc = docs.find(d=>d.id === scope);
    if (scope && !doc) return {unavailable, error:'没有找到指定章节或资料，请查 catalog。'};
    const start = Number.isInteger(offset) && offset >= 0 ? offset : 0;
    const size = Math.min(action === 'catalog' ? 24 : 6, Math.max(1, Number.isInteger(limit) ? limit : action === 'catalog' ? 12 : 3));
    if (action === 'catalog') {
      if (!doc) return {unavailable, total:docs.length, sources:docs.slice(start,start+size).map(d=>({
        id:d.id, kind:d.kind, title:d.title, sections:d.items.length,
        overview:d.overview?.length ? excerpt(d.overview.join('；'),140) : d.keywords.join('、')
      }))};
      const topics = doc.items.map(item=>({
        heading:item.heading, deck:item.deck, page:item.page, part:item.part, keywords:item.phrases
      }));
      return {id:doc.id,title:doc.title,keywords:doc.keywords,total:topics.length,topics:topics.slice(start,start+size)};
    }
    if (!String(query).trim() && !scope) return {error:'请输入知识点 query 或指定 sourceId。'};
    const ranked = String(query).trim() ? rank(this.index,String(query).slice(0,180),scope,page) : this.index.rows.filter(r=>r.doc.id === scope);
    const unique = new Set(), matches = [];
    for (const {doc:d,item} of ranked) {
      if (page != null && page !== item.page) continue;
      const key = item.deck + ':' + item.page + ':' + item.heading + ':' + item.text;
      if (query && unique.has(key)) continue;
      unique.add(key);
      const hit = {sourceId:d.id,deck:item.deck,page:item.page,part:item.part,heading:item.heading,text:item.text};
      const material = manifest.materials?.find(m=>m.id===d.id);
      const refs = material?.images?.filter(img=>img.slide===item.page).slice(0,4).map(img=>img.file);
      if (refs?.length) hit.images = refs;
      matches.push(hit);
      if (matches.length > start + size) break;
    }
    return {hits:matches.slice(start,start+size),more:matches.length>start+size,
      ...(unavailable.length ? {unavailable}:{}), ...(!matches.length ? {hint:'未命中。尝试课件原词、缩写或查 catalog，不据此推断教材结论。'}:{})};
  }
}
