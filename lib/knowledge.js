// Local course index. Only registered teaching text is eligible, never banks or learner records.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { retrieve } from './rag.js';

const VERSION = 7;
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
  let fence = null;
  function flush() {
    if (!skip && (lines.length || page)) {
      let body = lines.join('\n').trim();
      do {
        let end = body.length;
        if (end > 720) {
          // Keep a paragraph, display equation or fenced example together if it fits.
          const prefix = body.slice(0,720);
          const boundary = Math.max(prefix.lastIndexOf('\n\n'), prefix.lastIndexOf('\n$$\n'), prefix.lastIndexOf('\n~~~'), prefix.lastIndexOf('\n```'));
          const cut = boundary > 350 ? boundary : Math.max(...['\n','。','；','. ','！','？'].map(s => prefix.lastIndexOf(s)));
          end = cut > 350 ? cut+1 : 720;
        }
        const text = body.slice(0, end).trimEnd();
        entries.push({ deck, page, heading: heading || deck, text, part: entries.length+1 });
        body = body.slice(end).trim();
      } while (body);
    }
    lines = [];
  }
  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trim();
    const marker = line.match(/^(`{3,}|~{3,})/)?.[1];
    if (fence || marker) {
      if (!skip) lines.push(raw);
      if (!fence) fence = marker;
      else if (marker?.startsWith(fence)) fence = null;
      continue;
    }
    if (!line) {
      if (lines.at(-1)) lines.push('');
      continue;
    }
    if (/^---$|^<a id="slide-|^- \[第 .+\]\(#slide-|^> 由 DSH 课程|^(title|generated_at|slide_count|converter): /.test(line)) continue;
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
    lines.push(line.replace(/^-\s+/, '').replace(/\\([_*#{}[\]<>+!\-|])/g, '$1'));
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

function typesOf(item) {
  const evidence = [];
  const content = item.heading+'\n'+item.text;
  if (/【公式|[\^_]\(|\$[^$\n]+\$|\$\$|\\(?:frac|sqrt)\b/.test(content)) evidence.push('公式');
  if (/^> 图表 /m.test(content)) evidence.push('图表缓存');
  if (/^> 表格 /m.test(content)) evidence.push('表格');
  if (/^> OCR /m.test(content)) evidence.push('OCR');
  return evidence;
}

function compile(docs, type) {
  const postings = new Map(), rows = [];
  let total = 0;
  for (const doc of docs) for (const item of doc.items) {
    if (type && !typesOf(item).includes(type)) continue;
    const heading = norm(item.heading);
    const full = norm(item.heading + '\n' + item.text);
    const length = full.length;
    total += length;
    const id = rows.push({ doc, item, heading, full, length })-1;
    const terms = new Set([...words(full), ...grams(full), ...(full.match(/[a-z0-9_]+/g) || [])]);
    for (const term of terms) {
      if (!postings.has(term)) postings.set(term, []);
      postings.get(term).push([id, full.split(term).length-1]);
    }
  }
  return { id:randomUUID(), rows, postings, average: total / rows.length || 1 };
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
    const idf = Math.log1p((index.rows.length - hits.length + 0.5) / (hits.length + 0.5));
    for (const [id, tf] of hits) {
      const r = index.rows[id];
      if ((scope && r.doc.id !== scope) || (page != null && page !== r.item.page)) continue;
      const weight = idf * (terms.has(term) ? 2 : 1) * tf * 2.2 /
        (tf + 1.2 * (0.25 + 0.75 * r.length / index.average));
      if (tokens.has(term)) coverage.set(id, (coverage.get(id)||0)+1);
      scores.set(id, (scores.get(id) || 0) + weight * (r.heading.includes(term) ? 1.5 : 1));
    }
  }
  const exact = raw.replace(/^(请|帮我|解释|什么是|如何|为什么|简述|讲解|一下|介绍|举例|\s)+|[？?。]+$/g,'');
  const direct = new Map();
  // An exact match must contain every bigram. Use the rarest posting list
  // as a shortlist, including for queries spanning Chinese word boundaries.
  const anchors = [...grams(exact)].map(term=>index.postings.get(term) || []).sort((a,b)=>a.length-b.length);
  const candidates = anchors[0]?.map(([id])=>id) ?? index.rows.keys();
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
  const order = map => [...map].sort((a,b)=>b[1]-a[1] || a[0]-b[0]).map(([id])=>index.rows[id]);
  const exactRows = order(direct);
  const lexical = order(scores);
  const eligible = new Set([...scores.keys()].filter(id=>(coverage.get(id)||0)>=Math.ceil(tokens.size*0.48)).map(id=>index.rows[id]));
  const fallback = exactRows.length ? exactRows : lexical.filter(row=>eligible.has(row));
  return {fallback, lexical, exactRows};
}

const keyOf = ({item}) => JSON.stringify([item.deck,item.page,item.heading,item.text]);

async function hybrid(index, query, scope, page) {
  const {fallback, lexical, exactRows} = rank(index, query, scope, page);
  const plain = reason => ({ranked:fallback, signals:{direct:exactRows.length>0}, stats:{mode:'bm25',reason}});
  // Direct terms are cheap. Disambiguate short Latin acronyms across multiple pages.
  const exact = new Set(exactRows.map(keyOf));
  if (exact.size === 1 || (exact.size && !/^[a-z]{2,8}$/i.test(query))) return plain('verbatim');
  if (process.env.COURSE_STUDIO_RAG === 'off') return plain('disabled');
  const corpus = JSON.stringify([index.id,scope || null,page ?? null]);
  if (index.active?.corpus !== corpus) {
    const rows = [], ids = new Map();
    for (const row of index.rows) {
      if ((scope && row.doc.id !== scope) || (page != null && row.item.page !== page)) continue;
      const key = keyOf(row);
      if (!ids.has(key)) ids.set(key,rows.push(row)-1);
    }
    const texts = rows.map(({item})=>item.heading+'\n'+item.text);
    index.active = {corpus, rows, ids, texts};
  }
  const {rows,ids,texts} = index.active;
  if (!rows.length || rows.length > 10000) return plain('scope-size');
  const matches = [...new Set([...exactRows,...lexical].map(r=>ids.get(keyOf(r))))];
  const result = await retrieve({query, corpus, texts, lexical:matches});
  if (result.error) return plain(result.error);
  const scores = new Map(result.ranked.map(([id,score])=>[id,score]));
  if (exact.size) {
    const chosen = [...exact].map(k=>ids.get(k)).sort((a,b)=>(scores.get(b)||0)-(scores.get(a)||0));
    return {ranked:chosen.map(id=>rows[id]), signals:{direct:true}, stats:{mode:'hybrid', ...result.stats}};
  }

  // A cross-encoder can score a paraphrase poorly when the slide is very short.
  // Require stronger evidence for short, out-of-vocabulary topic names.
  const best = result.ranked[0]?.[1] || 0;
  const dense = Math.max(...result.ranked.map(hit=>hit[2]));
  const short = query.length <= 8 && !fallback.length;
  const unsupported = !lexical.length && dense < 0.84 && best < 0.25;
  const useful = unsupported ? [] : result.ranked.filter(([,score,similarity])=>
    (score >= (short ? 0.55 : 0.08) && score >= best*0.12) ||
    (!short && dense >= 0.84 && similarity >= dense-0.012 && score >= best*0.05));
  const weight = ([,score,similarity])=>score + 4*(similarity-dense);
  useful.sort((a,b)=>weight(b)-weight(a));
  // Use the reranker and proximity to the best dense neighbor as independent signals.
  // These labels are retrieval cues, not calibrated probabilities.
  const likely=new Set(useful.filter(([,score,similarity])=>score>=0.7 && similarity>=dense-0.025)
    .map(([id])=>rows[id].doc.id+'\n'+rows[id].item.part));
  const signals={likely};
  return {ranked:useful.map(([id])=>rows[id]), signals, stats:{mode:'hybrid', ...result.stats, best}};
}

// A soft budget for complete snippets. Never truncate a unit or silently skip it in pagination.
function estimate(hit) {
  const str = JSON.stringify(hit);
  const ascii = str.match(/[\x00-\x7f]/g)?.length || 0;
  return Math.ceil(ascii / 3 + (str.length-ascii)*1.2);
}

// Suggestions are navigation pointers only. Require explicit opt-in to leave the scope.
function chapterLinks(index,anchor,query,remaining) {
  const target=norm(query).replace(/^(?:请|帮我|解释|什么是|如何|为什么|简述|讲解|一下|介绍|举例|\s)+|[？?。]+$/g,'');
  const primary=norm(anchor.heading+'\n'+anchor.text);
  const filler=new Set(['可能','其他','之后','可以','继续','它的','然后','主要','因此','不同','进行','已经','前面','一种','表示','以下','例如','结果']);
  const terms=new Set(words(primary).filter(t=>t.length<=24 && !filler.has(t)));
  const direct=target.length>=2 && target.length<=36 && primary.includes(target) && !stop.has(target);
  if (direct) terms.add(target);
  const anchorText=norm(anchor.text);
  const candidates=new Map();
  const probes=[...terms].map(term=>{
    const postings=index.postings.get(term) ??
      grams(term).map(g=>index.postings.get(g)||[]).sort((a,b)=>a.length-b.length)[0];
    const rarity=Math.log1p(index.rows.length/(1+(postings?.length||0)));
    return {term,postings,weight:rarity*(term===target?6:target.includes(term)?3:1)};
  }).filter(probe=>probe.postings).sort((a,b)=>b.weight-a.weight);
  for (const {term,postings,weight} of probes.slice(0,18)) {
    for (const [id] of postings) {
      const row=index.rows[id];
      if (row.doc.kind!=='chapter' || row.doc.id===anchor.sourceId || row.full===primary ||
          norm(row.item.text)===anchorText || /待核对|^> OCR /m.test(row.item.text) || !row.full.includes(term)) continue;
      if (/^[a-z0-9_]+$/.test(term) && !row.full.split(/[^a-z0-9_]/).includes(term)) continue;
      const entry=candidates.get(id) || {row,score:0,shared:[]};
      const exercise=/学习地图|活学活用|自测|练习/.test(row.heading);
      entry.score+=weight*(row.heading.includes(term)?1.5:1)*(exercise?0.5:1);
      entry.shared.push(term);
      candidates.set(id,entry);
    }
  }
  const results=[];
  for (const {row,shared} of [...candidates.values()].sort((a,b)=>b.score-a.score)) {
    if (!shared.includes(target) && (shared.length<2 || !shared.some(t=>target.includes(t) || t.length>=3))) continue;
    if (results.some(r=>r.sourceId===row.doc.id)) continue;
    const {deck,page,part,heading}=row.item;
    const distinct=shared.filter(t=>!shared.some(other=>t!==other && other.includes(t)));
    const link={sourceId:row.doc.id,deck,page,part,heading,shared:distinct.slice(0,3)};
    const cost=estimate(link);
    if (cost>remaining) continue;
    remaining-=cost;
    results.push(link);
    if (results.length===2) break;
  }
  return results;
}

function strength(hit,signals) {
  if (!hit) return 'none';
  if (hit.evidence?.includes('OCR') || /待核对/.test(hit.text)) return 'weak';
  if (signals.direct) return 'exact';
  return signals.likely?.has(hit.sourceId+'\n'+hit.part) ? 'likely' : 'weak';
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

  async lookup(manifest, {action, chapterId, sourceId, query = '', offset = 0, limit, page, budget, evidenceType, related=false, strict=false} = {}) {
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
      const topics = [];
      for (const {heading,deck,page,part,phrases} of doc.items) {
        const last = topics.at(-1);
        if (last && last.deck===deck && last.page===page && last.heading===heading) {
          last.endPart = part;
          last.keywords = [...new Set([...last.keywords,...phrases])].slice(0,5);
        } else topics.push({heading,deck,page,part,keywords:phrases});
      }
      return {id:doc.id,title:doc.title,keywords:doc.keywords,total:topics.length,topics:topics.slice(start,start+size)};
    }
    let index=this.index;
    if (evidenceType) {
      if (!['公式','图表缓存','表格','OCR'].includes(evidenceType)) return {error:'不支持的资料类型。'};
      index.filtered ??= new Map();
      if (!index.filtered.has(evidenceType)) index.filtered.set(evidenceType,compile(docs,evidenceType));
      index=index.filtered.get(evidenceType);
    }
    if (!String(query).trim() && !scope && !evidenceType) return {error:'请输入知识点 query 或指定 sourceId。'};
    const term = String(query).trim().slice(0,180);
    const {ranked, stats, signals} = term ? await hybrid(index,term,scope,page) :
      {ranked:index.rows.filter(r=>!scope || r.doc.id===scope), stats:{mode:'sequence'}};
    this.lastStats = stats;
    let remaining = Number.isInteger(budget) ? Math.max(128,Math.min(4096,budget)) :
      term && !limit ? (term.length <= 8 ? 370 : 900) : Infinity;
    const unique = new Set(), matches = [];
    let skipped = 0, more = false, withheld = false;
    for (const {doc:d,item} of ranked) {
      if (page != null && page !== item.page) continue;
      if (term) {
        const key = keyOf({item});
        if (unique.has(key)) continue;
        unique.add(key);
      }
      const hit = {sourceId:d.id,deck:item.deck,page:item.page,part:item.part,heading:item.heading,text:item.text};
      const evidence=typesOf(item);
      if (evidence.length) hit.evidence=evidence;
      if (term && strict===true && strength(hit,signals)==='weak') { withheld=true; continue; }
      if (skipped++ < start) continue;
      if (matches.length === size) { more = true; break; }
      const material = manifest.materials?.find(m=>m.id===d.id);
      const refs = material?.images?.filter(img=>img.slide===item.page).slice(0,4).map(img=>img.file);
      if (refs?.length) hit.images = refs;
      const cost=estimate(hit);
      if (cost > remaining && matches.length) { more = true; break; }
      remaining -= cost;
      matches.push(hit);
    }
    const result={hits:matches,more};
    if (unavailable.length) result.unavailable=unavailable;
    if (term) result.match=strength(matches[0],signals);
    if (!skipped) result.hint=withheld ? '仅有弱匹配，请核对原词或原图。' :
      '未命中。尝试课件原词、缩写或查 catalog，不据此推断教材结论。';
    if (related===true && term && matches.length && result.match!=='weak') {
      // Reserve room for two pointers by default. An explicit budget is shared.
      const room=Number.isInteger(budget) ? remaining : 320;
      result.related=chapterLinks(index,matches[0],term,room);
    }
    return result;
  }
}
