/**
 * 零依赖的 PPTX 文字提取器。
 *
 * PPTX 是 OOXML（一个 ZIP 容器）。这里用 Node 内置 zlib 读取中央目录并解压
 * presentation/slide/notes 的 XML，再提取段落文字，转换为便于检索和阅读的
 * Markdown。它不是 PowerPoint 渲染器：版式、动画、图片与多数富文本样式不会
 * 被复制到 Markdown 中。
 */
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { supplementSlides } from './ocr.js';
import { chartLines, tableLines, withMath } from './slide-evidence.js';
import zlib from 'node:zlib';

export class PptxConvertError extends Error {
  constructor(message, code = 'PPTX_CONVERT_FAILED') {
    super(message);
    this.name = 'PptxConvertError';
    this.code = code;
  }
}

function u16(buf, offset) {
  return offset >= 0 && offset + 2 <= buf.length ? buf.readUInt16LE(offset) : -1;
}

function u32(buf, offset) {
  return offset >= 0 && offset + 4 <= buf.length ? buf.readUInt32LE(offset) : -1;
}

/**
 * 打开 ZIP 的中央目录。只保存条目元数据；read(name) 时才解压目标条目，
 * 因此体积很大的内嵌图片不会被载入内存。
 */
export function openZip(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 22) {
    throw new PptxConvertError('文件为空或不是有效的 PPTX（ZIP）文件。', 'NOT_ZIP');
  }
  let eocd = -1;
  const lower = Math.max(0, buffer.length - 22 - 0xffff);
  for (let i = buffer.length - 22; i >= lower; i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) {
    throw new PptxConvertError('找不到 ZIP 中央目录：文件可能损坏，或仍是旧版 .ppt 格式。', 'NOT_ZIP');
  }
  const disk = buffer.readUInt16LE(eocd + 4);
  const cdDisk = buffer.readUInt16LE(eocd + 6);
  const count = buffer.readUInt16LE(eocd + 10);
  const cdSize = buffer.readUInt32LE(eocd + 12);
  const cdOffset = buffer.readUInt32LE(eocd + 16);
  if (disk !== 0 || cdDisk !== 0 || count === 0xffff || cdOffset === 0xffffffff || cdSize === 0xffffffff) {
    throw new PptxConvertError('暂不支持 ZIP64 或分卷压缩的 PPTX。', 'UNSUPPORTED_ZIP');
  }
  if (cdOffset + cdSize > buffer.length) {
    throw new PptxConvertError('ZIP 中央目录越界：文件可能不完整。', 'CORRUPT_ZIP');
  }

  const entries = new Map();
  let p = cdOffset;
  for (let n = 0; n < count; n++) {
    if (u32(buffer, p) !== 0x02014b50) {
      throw new PptxConvertError('ZIP 条目签名无效：文件可能损坏。', 'CORRUPT_ZIP');
    }
    const flags = u16(buffer, p + 8);
    const method = u16(buffer, p + 10);
    const compressedSize = buffer.readUInt32LE(p + 20);
    const uncompressedSize = buffer.readUInt32LE(p + 24);
    const nameLen = u16(buffer, p + 28);
    const extraLen = u16(buffer, p + 30);
    const commentLen = u16(buffer, p + 32);
    const localOffset = buffer.readUInt32LE(p + 42);
    const name = buffer.subarray(p + 46, p + 46 + nameLen).toString((flags & 0x800) ? 'utf8' : 'latin1').replaceAll('\\', '/');
    if (compressedSize === 0xffffffff || uncompressedSize === 0xffffffff || localOffset === 0xffffffff) {
      throw new PptxConvertError('暂不支持 ZIP64 条目。', 'UNSUPPORTED_ZIP');
    }
    if (!name.endsWith('/')) {
      entries.set(name, {
        name, flags, method, compressedSize, uncompressedSize, localOffset,
      });
    }
    p += 46 + nameLen + extraLen + commentLen;
  }

  const cache = new Map();
  function read(name, encoding = undefined) {
    const key = name.replaceAll('\\', '/');
    if (cache.has(key)) {
      const hit = cache.get(key);
      return encoding ? hit.toString(encoding) : hit;
    }
    const entry = entries.get(key);
    if (!entry) return undefined;
    if ((entry.flags & 1) !== 0) {
      throw new PptxConvertError('PPTX 已加密，无法读取。请先取消密码保护再导入。', 'ENCRYPTED');
    }
    if (entry.uncompressedSize > 128 * 1024 * 1024) {
      throw new PptxConvertError(`条目 ${key} 解压后过大，已拒绝读取。`, 'ENTRY_TOO_LARGE');
    }
    const at = entry.localOffset;
    if (u32(buffer, at) !== 0x04034b50) {
      throw new PptxConvertError('ZIP 本地文件头损坏。', 'CORRUPT_ZIP');
    }
    const localNameLen = u16(buffer, at + 26);
    const localExtraLen = u16(buffer, at + 28);
    const start = at + 30 + localNameLen + localExtraLen;
    const end = start + entry.compressedSize;
    if (start < 0 || end > buffer.length) {
      throw new PptxConvertError('ZIP 条目数据越界。', 'CORRUPT_ZIP');
    }
    const compressed = buffer.subarray(start, end);
    let output;
    if (entry.method === 0) output = Buffer.from(compressed);
    else if (entry.method === 8) {
      try {
        output = zlib.inflateRawSync(compressed, { maxOutputLength: 128 * 1024 * 1024 });
      } catch (error) {
        throw new PptxConvertError(`解压 ${key} 失败：${error.message}`, 'INFLATE_FAILED');
      }
    } else {
      throw new PptxConvertError(`不支持的 ZIP 压缩方式 ${entry.method}（${key}）。`, 'UNSUPPORTED_ZIP');
    }
    if (cache.size < 40) cache.set(key, output);
    return encoding ? output.toString(encoding) : output;
  }
  return { entries, read, has: name => entries.has(name) };
}

export function decodeXml(value = '') {
  return String(value)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&(?:#x([0-9a-f]+)|#(\d+)|(lt|gt|amp|quot|apos));/gi, (whole, hex, dec, named) => {
      if (hex) return String.fromCodePoint(parseInt(hex, 16));
      if (dec) return String.fromCodePoint(Number(dec));
      const map = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
      return map[String(named).toLowerCase()] ?? whole;
    });
}

function attributes(fragment) {
  const out = {};
  for (const match of String(fragment).matchAll(/([\w:.-]+)\s*=\s*"([^"]*)"/g)) {
    out[match[1]] = decodeXml(match[2]);
  }
  return out;
}

function parseRelationships(xml = '') {
  const map = new Map();
  for (const match of xml.matchAll(/<Relationship\b([^>]*?)\/?\s*>/g)) {
    const attrs = attributes(match[1]);
    if (attrs.Id) map.set(attrs.Id, { type: attrs.Type ?? '', target: attrs.Target ?? '', mode: attrs.TargetMode ?? '' });
  }
  return map;
}

function resolveTarget(baseDir, target) {
  if (!target) return '';
  if (target.startsWith('/')) return path.posix.normalize(target.slice(1));
  return path.posix.normalize(path.posix.join(baseDir, target)).replace(/^\.\//, '');
}

function stripNonContentShapes(xml) {
  return xml.replace(/<p:sp(?:\s[^>]*)?>[\s\S]*?<\/p:sp>/g, block => {
    if (/<p:ph\b[^>]*\btype\s*=\s*"(?:sldNum|ftr|dt|hdr)"/.test(block)) return '';
    return block;
  });
}

export function extractParagraphs(xml = '') {
  xml = withMath(xml,decodeXml);
  const result = [];
  for (const match of xml.matchAll(/<a:p(?:\s[^>]*)?>([\s\S]*?)<\/a:p>/g)) {
    const inner = match[1]
      .replace(/<a:br\b[^>]*\/?>/g, '\n')
      .replace(/<a:tab\b[^>]*\/?>/g, '\t');
    const pieces = [];
    for (const run of inner.matchAll(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g)) pieces.push(decodeXml(run[1]));
    const text = pieces.join('').replace(/\u000b/g, '\n').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
    if (text) result.push(text);
  }
  return result;
}

function detectTitleShape(slideXml) {
  for (const match of slideXml.matchAll(/<p:sp(?:\s[^>]*)?>([\s\S]*?)<\/p:sp>/g)) {
    if (!/<p:ph\b[^>]*\btype\s*=\s*"(?:title|ctrTitle)"/.test(match[1])) continue;
    const paragraphs = extractParagraphs(match[1]);
    if (paragraphs.length) return paragraphs[0].replace(/\s+/g, ' ').trim();
  }
  return '';
}

function resolveNotes(zip, slideName, slideXml) {
  const relName = path.posix.join(path.posix.dirname(slideName), '_rels', `${path.posix.basename(slideName)}.rels`);
  const relXml = zip.read(relName, 'utf8');
  if (!relXml) return [];
  for (const rel of parseRelationships(relXml).values()) {
    if (!/\/notesSlide$/i.test(rel.type) && !/notesSlide\d*\.xml$/i.test(rel.target)) continue;
    const notesName = resolveTarget(path.posix.dirname(slideName), rel.target);
    const notesXml = zip.read(notesName, 'utf8');
    if (!notesXml) continue;
    return extractParagraphs(stripNonContentShapes(notesXml))
      .map(line => line.replace(/\s+/g, ' ').trim())
      .filter(line => line && !/^\d+$/.test(line));
  }
  return [];
}

function orderedSlideNames(zip) {
  if (!zip.has('ppt/presentation.xml')) {
    throw new PptxConvertError('ZIP 中缺少 ppt/presentation.xml：这不是 PowerPoint .pptx 文件（或内容已损坏）。', 'NOT_PPTX');
  }
  const presentation = zip.read('ppt/presentation.xml', 'utf8');
  const presRels = parseRelationships(zip.read('ppt/_rels/presentation.xml.rels', 'utf8') ?? '');
  const ordered = [];
  const seen = new Set();
  for (const match of presentation.matchAll(/<p:sldId\b([^>]*?)\/?\s*>/g)) {
    const attrs = attributes(match[1]);
    const id = attrs['r:id'];
    const rel = id ? presRels.get(id) : undefined;
    if (!rel || !/\/slide$/i.test(rel.type)) continue;
    const name = resolveTarget('ppt', rel.target);
    if (zip.has(name) && !seen.has(name)) {
      ordered.push(name);
      seen.add(name);
    }
  }
  if (ordered.length === 0) {
    const fallback = [...zip.entries.keys()]
      .filter(name => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
      .sort((a, b) => Number(a.match(/slide(\d+)\.xml$/i)?.[1] ?? 0) - Number(b.match(/slide(\d+)\.xml$/i)?.[1] ?? 0));
    ordered.push(...fallback);
  }
  if (ordered.length === 0) {
    throw new PptxConvertError('演示文稿中没有任何幻灯片。', 'NO_SLIDES');
  }
  return ordered;
}

/**
 * 提取每张幻灯片关联的原始嵌入位图（PNG/JPEG/GIF/WebP），保留页号与原始媒体路径。
 * 只解包原件，不渲染、不改写，也不把 EMF/WMF/SVG 等不可直接查看的格式伪装成图片。
 */
export function extractPptxImages(buffer) {
  const zip = openZip(buffer);
  const ordered = orderedSlideNames(zip);
  const images = [];
  const skipped = [];
  const viewable = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp']);
  for (let i = 0; i < ordered.length; i++) {
    const slideName = ordered[i];
    const relName = path.posix.join(path.posix.dirname(slideName), '_rels', `${path.posix.basename(slideName)}.rels`);
    const rels = parseRelationships(zip.read(relName, 'utf8') ?? '');
    const seen = new Set();
    for (const rel of rels.values()) {
      if (String(rel.mode).toLowerCase() === 'external') continue;
      if (!/\/image$/i.test(rel.type)) continue;
      const target = resolveTarget(path.posix.dirname(slideName), rel.target);
      if (!target || seen.has(target) || !zip.has(target)) continue;
      seen.add(target);
      const ext = path.posix.extname(target).toLowerCase();
      if (!viewable.has(ext)) {
        skipped.push({ slide: i + 1, target, reason: `原始媒体格式 ${ext || '未知'} 不能直接由 read_image 查看` });
        continue;
      }
      const data = zip.read(target);
      if (!Buffer.isBuffer(data) || !data.length) continue;
      images.push({ slide: i + 1, target, ext, name: path.posix.basename(target), data: Buffer.from(data) });
    }
  }
  return { images, skipped };
}

/**
 * 解析 PPTX 字节，返回按放映顺序排列的结构化讲义。
 */
export function parsePptx(buffer) {
  const zip = openZip(buffer);
  const ordered = orderedSlideNames(zip);
  const slides = [];
  for (let i = 0; i < ordered.length; i++) {
    const slideName = ordered[i];
    const rawXml = zip.read(slideName, 'utf8') ?? '';
    const xml = stripNonContentShapes(rawXml);
    const native = tableLines(xml,extractParagraphs);
    const body = xml.replace(/<a:tbl(?:\s[^>]*)?>[\s\S]*?<\/a:tbl>/g,'');
    const paragraphs = extractParagraphs(body);
    const relName = path.posix.join(path.posix.dirname(slideName),'_rels',path.posix.basename(slideName)+'.rels');
    const rels = parseRelationships(zip.read(relName,'utf8'));
    let chartNumber=0;
    for (const [,id] of xml.matchAll(/<c:chart\b[^>]*\br:id="([^"]+)"/g)) {
      const rel=rels.get(id);
      const local=rel && /\/chart$/i.test(rel.type) && !/^external$/i.test(rel.mode);
      const target=local && resolveTarget(path.posix.dirname(slideName),rel.target);
      const chart=target && /^ppt\/charts\/[^/]+\.xml$/i.test(target) ? zip.read(target,'utf8') : '';
      native.push(...chartLines(chart||'',decodeXml,++chartNumber));
    }
    let title = detectTitleShape(body);
    if (!title) title = paragraphs.find(p => p.length <= 80) ?? paragraphs[0] ?? '';
    title = title.replace(/\s+/g, ' ').trim();
    const images = (rawXml.match(/<p:pic(?:\s|>)/g) ?? []).length;
    const notes = resolveNotes(zip, slideName, rawXml);
    slides.push({
      index: i + 1,
      native,
      title,
      paragraphs,
      notes,
      images,
    });
  }
  return { slides };
}

function escapeMarkdown(value) {
  return String(value).replace(/([\\`*_{}\[\]<>#+\-!|])/g, '\\$1');
}

function inlineText(value) {
  return String(value).replace(/\s+/g, ' ').trim();
}

/**
 * 生成自包含的 Markdown：front matter、页目录、逐页文字稿与演讲者备注。
 */
export function buildMarkdown({ title, slides, sourceName, generatedAt = new Date().toISOString() }) {
  const safeTitle = inlineText(title) || '未命名讲义';
  const lines = [
    '---',
    `title: ${JSON.stringify(safeTitle)}`,
    `source: ${JSON.stringify(sourceName)}`,
    `generated_at: ${JSON.stringify(generatedAt)}`,
    `slide_count: ${slides.length}`,
    'converter: dsh-course-studio',
    '---',
    '',
    `# ${escapeMarkdown(safeTitle)}`,
    '',
    `> 由 DSH 课程工坊从 \`${sourceName}\` 提取的文字稿。原版式、动画与图片请以原 PPT 为准；Markdown 便于全文检索、做笔记与建立索引。`,
    '',
    '## 目录',
    '',
  ];
  slides.forEach((slide, i) => {
    const label = slide.title ? ` · ${escapeMarkdown(slide.title)}` : '';
    lines.push(`- [第 ${i + 1} 页${label}](#slide-${i + 1})`);
  });
  lines.push('');
  slides.forEach((slide, i) => {
    lines.push('<a id="slide-' + (i + 1) + '"></a>', '', `## 第 ${i + 1} 页${slide.title ? ' · ' + escapeMarkdown(slide.title) : ''}`, '');
    let body = slide.paragraphs;
    if (body.length && slide.title && body[0] === slide.title && !/【公式|[\^_]\(/.test(slide.title)) body = body.slice(1);
    if (body.length) {
      for (const paragraph of body) {
        const pieces = paragraph.split('\n').map(inlineText).filter(Boolean);
        if (pieces.length === 1) lines.push(`- ${escapeMarkdown(pieces[0])}`);
        else if (pieces.length > 1) {
          lines.push(`- ${escapeMarkdown(pieces[0])}`);
          for (const extra of pieces.slice(1)) lines.push(`  ${escapeMarkdown(extra)}`);
        }
      }
      lines.push('');
    } else if (!slide.title && !slide.notes.length && !slide.images && !slide.ocr?.length && !slide.native?.length) {
      lines.push('*本页没有可提取的文字。*', '');
    }
    for (const line of slide.native || []) lines.push('> '+escapeMarkdown(line), '');
    if (slide.ocr?.length) {
      for (const text of slide.ocr) lines.push('> OCR 待核对 · ' + escapeMarkdown(text), '');
    }
    if (slide.images > 0) {
      lines.push(`> 图示：本页含 ${slide.images} 张图片（文字稿不嵌入原图）。`, '');
    }
    if (slide.notes.length) {
      lines.push('**演讲者备注**', '');
      for (const note of slide.notes) lines.push(`> ${escapeMarkdown(note)}`, '>');
      lines.pop();
      lines.push('');
    }
    lines.push('---', '');
  });
  return lines.join('\n').replace(/\n{3,}$/g, '\n');
}

export function countText(slides) {
  let textChars = 0;
  let notesChars = 0;
  let imageCount = 0;
  let notesCount = 0;
  for (const slide of slides) {
    imageCount += slide.images ?? 0;
    for (const p of [...(slide.paragraphs ?? []),...(slide.native ?? []),...(slide.ocr ?? [])]) textChars += p.replace(/\s/g, '').length;
    if (slide.notes?.length) {
      notesCount++;
      for (const n of slide.notes) notesChars += n.replace(/\s/g, '').length;
    }
  }
  return { textChars, notesChars, imageCount, notesCount };
}

function safeFileName(value) {
  return String(value)
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
    .slice(0, 72) || 'slides';
}

function friendlyStem(stem) {
  return stem.replace(/^~\$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim() || '未命名讲义';
}

async function writeFileAtomic(target, text) {
  await fs.mkdir(path.dirname(target), { recursive: true });
  const temp = `${target}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(temp, text, 'utf8');
  await fs.rename(temp, target);
}

export async function readLibraryIndex(indexFile) {
  try {
    const parsed = JSON.parse(await fs.readFile(indexFile, 'utf8'));
    return Array.isArray(parsed?.entries) ? parsed.entries : [];
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

export function renderIndexMarkdown(entries, generatedAt = new Date().toISOString()) {
  const slides = entries.reduce((sum, entry) => sum + (entry.slideCount ?? 0), 0);
  const chars = entries.reduce((sum, entry) => sum + (entry.textChars ?? 0), 0);
  const lines = [
    '# 课程资料索引',
    '',
    `> 自动生成于 ${generatedAt} · 共 ${entries.length} 份讲义 / ${slides} 页 / ${chars.toLocaleString('en-US')} 个正文字符`,
    '',
    '本目录由 **DSH 课程工坊** 的 PPTX → Markdown 转换器维护。点击讲义标题可打开对应的 Markdown 文字稿；索引源文件是同目录的 `index.json`。',
    '',
  ];
  const groups = new Map();
  for (const entry of entries) {
    const subject = entry.subject || '未分类';
    if (!groups.has(subject)) groups.set(subject, []);
    groups.get(subject).push(entry);
  }
  for (const [subject, items] of [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0], 'zh-CN'))) {
    lines.push(`## ${subject}`, '', '| 讲义 | 原文件 | 页数 | 正文字符 | 图片 | 备注页 |', '| --- | --- | ---: | ---: | ---: | ---: |');
    for (const item of items.sort((a, b) => a.title.localeCompare(b.title, 'zh-CN'))) {
      const title = String(item.title).replace(/\|/g, '\\|').replace(/\[/g, '\\[').replace(/\]/g, '\\]');
      const source = String(item.sourceFile).replace(/\|/g, '\\|').replace(/([\\*_`\[\]<])/g, '\\$1');
      lines.push(`| [${title}](${encodeURI(item.markdown)}) | ${source} | ${item.slideCount} | ${item.textChars ?? 0} | ${item.imageCount ?? 0} | ${item.notesCount ?? 0} |`);
    }
    lines.push('');
  }
  if (entries.length === 0) lines.push('_资料库还是空的。在「课程工坊 → 导入 PPT」粘贴 .pptx 路径即可开始。_', '');
  return lines.join('\n');
}

/**
 * 将单个 .pptx 转换并写入资料库；覆盖同一路径之前生成的条目。
 * 原始 PPT 只读，不会被修改。
 */
export async function importPptxFile({ filePath, libraryDir, indexFile, subject: subjectOverride = '', ocr = 'auto' }) {
  const absolute = path.resolve(String(filePath).trim().replace(/^"|"$/g, ''));
  const ext = path.extname(absolute).toLowerCase();
  if (ext === '.ppt') {
    throw new PptxConvertError('暂不支持旧版二进制 .ppt。请在 PowerPoint 中「另存为 → PowerPoint 演示文稿 (.pptx)」后再导入。', 'LEGACY_PPT');
  }
  if (ext !== '.pptx') {
    throw new PptxConvertError(`仅支持 .pptx 文件，收到：${path.basename(absolute)}`, 'UNSUPPORTED_EXTENSION');
  }
  let stat;
  try { stat = await fs.stat(absolute); } catch { throw new PptxConvertError(`找不到文件：${absolute}`, 'FILE_NOT_FOUND'); }
  if (!stat.isFile()) throw new PptxConvertError(`不是文件：${absolute}`, 'NOT_A_FILE');
  if (stat.size === 0) throw new PptxConvertError(`文件为空：${path.basename(absolute)}`, 'EMPTY_FILE');
  if (stat.size > 256 * 1024 * 1024) throw new PptxConvertError(`文件超过 256 MB：${path.basename(absolute)}`, 'FILE_TOO_LARGE');
  const buffer = await fs.readFile(absolute);
  const { slides } = parsePptx(buffer);
  const stem = path.basename(absolute, ext);
  const displayStem = friendlyStem(stem);
  const firstTitle = slides[0]?.title?.trim();
  const genericStem = /^(?:linux|ppt|slide|demo|presentation|课件)[\s_-]*\d*$/i.test(displayStem);
  const title = genericStem && firstTitle && firstTitle.length >= 2 ? firstTitle : displayStem;
  const stats = countText(slides);
  const generatedAt = new Date().toISOString();
  const id = 'deck-' + createHash('sha1').update(absolute.toLowerCase()).digest('hex').slice(0, 12);
  const subject = String(subjectOverride || path.basename(path.dirname(absolute)) || '未分类').trim() || '未分类';
  const entries = await readLibraryIndex(indexFile);
  const existing = entries.find(entry => entry.id === id);
  let markdown = existing?.markdown;
  if (!markdown) {
    let base = `${safeFileName(title)}.md`;
    if (entries.some(entry => entry.markdown === `ppt/${base}` && entry.id !== id)) base = `${safeFileName(title)}-${id.slice(-4)}.md`;
    markdown = `ppt/${base}`;
  }
  const markdownAbsolute = path.join(libraryDir, ...markdown.split('/'));
  const ocrStats = await supplementSlides(slides, ocr === 'off' ? [] : extractPptxImages(buffer).images, ocr);
  const md = buildMarkdown({ title, slides, sourceName: path.basename(absolute), generatedAt });
  await writeFileAtomic(markdownAbsolute, md);
  await writeFileAtomic(path.join(libraryDir, 'decks', `${id}.json`), JSON.stringify({
    id, title, subject, sourceFile: path.basename(absolute), markdown, generatedAt, slides,
  }, null, 2));
  const entry = {
    id, title, subject, sourceFile: path.basename(absolute), markdown,
    ocr:ocrStats, slideCount: slides.length, textChars: stats.textChars, notesChars: stats.notesChars,
    notesCount: stats.notesCount, imageCount: stats.imageCount, generatedAt,
  };
  const next = entries.filter(item => item.id !== id).concat(entry)
    .sort((a, b) => a.subject.localeCompare(b.subject, 'zh-CN') || a.title.localeCompare(b.title, 'zh-CN'));
  await writeFileAtomic(indexFile, JSON.stringify({ version: 1, generatedAt, entries: next }, null, 2));
  await writeFileAtomic(path.join(libraryDir, 'INDEX.md'), renderIndexMarkdown(next, generatedAt));
  return entry;
}

export async function loadDeck({ entry, libraryDir }) {
  const structured = JSON.parse(await fs.readFile(path.join(libraryDir, 'decks', `${entry.id}.json`), 'utf8'));
  // `entry.markdown` is the relative path in the library index. Keep the
  // rendered body separate so callers can never mistake a 15k-character deck
  // for a filesystem path (the copy-path action used to do exactly that).
  let markdownContent = '';
  try { markdownContent = await fs.readFile(path.join(libraryDir, ...entry.markdown.split('/')), 'utf8'); } catch {}
  return {
    ...entry,
    markdownPath: entry.markdown,
    slides: structured.slides ?? [],
    markdownContent,
  };
}
