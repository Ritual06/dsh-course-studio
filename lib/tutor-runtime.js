/**
 * 学习模式的运行时服务。
 *
 * - 课程无关的内置正文：只读取当前章的 Markdown 与题库；
 * - 学习状态与六份 Markdown 记忆（含提问本、教学笔记）保存在 memoryDir（默认是插件的 memory/）；
 * - 不依赖 DSH / Cordis，可直接在 Node 中单测。
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { supplementSlides } from './ocr.js';
import { KnowledgeBase } from './knowledge.js';
import { randomUUID } from 'node:crypto';
import { isExplicitUnknownAnswer, parseNumericAnswer } from './numeric-answer.js';
import { fileURLToPath } from 'node:url';
import { buildMarkdown, extractPptxImages, parsePptx } from './pptx.js';
import { causeInfo, ERROR_CAUSE_IDS, ERROR_SEVERITIES, evaluateRemedialNeed, inferPreliminaryDiagnosis, normalizeDiagnosisRecord } from './diagnosis.js';

// 同一 DSH 进程中的预设实例共享档案写入队列。
const queues = new Map();
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DEFAULT_CONTENT_DIR = path.join(ROOT, 'content');
export const DEFAULT_MEMORY_DIR = path.join(ROOT, 'memory');
const MEMORY_FILES = ['overview.md', 'progress.md', 'mastery.md', 'mistakes.md', 'questions.md', 'teaching.md'];
const MATERIAL_KINDS = { '.md': 'markdown', '.markdown': 'markdown', '.txt': 'text', '.pptx': 'pptx', '.png': 'image', '.jpg': 'image', '.jpeg': 'image', '.webp': 'image', '.gif': 'image' };

export class TutorError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'TutorError';
    this.code = code;
  }
}

export function defaultTutorState(courseId = 'image-enhancement') {
  return { version: 2, courseId, currentId: null, createdAt: null, updatedAt: null, chapters: {}, questions: {}, diagnoses: {}, knowledgePoints: {}, learnerQuestions: [], teachingNotes: [] };
}

function normalizeState(raw, manifest) {
  const base = defaultTutorState(manifest.id);
  if (!raw || typeof raw !== 'object' || raw.courseId !== manifest.id) return base;
  base.createdAt = typeof raw.createdAt === 'string' ? raw.createdAt : null;
  base.updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : null;
  const ids = new Set(manifest.chapters.map(ch => ch.id));
  base.currentId = ids.has(raw.currentId) ? raw.currentId : manifest.chapters[0]?.id ?? null;
  if (raw.chapters && typeof raw.chapters === 'object') {
    for (const id of ids) {
      const saved = raw.chapters[id];
      if (!saved || typeof saved !== 'object') continue;
      base.chapters[id] = {
        ...(saved.archive?.courseId === manifest.id && saved.archive?.chapterId === id ? {archive:saved.archive} : {}),
        firstStartedAt: typeof saved.firstStartedAt === 'string' ? saved.firstStartedAt : null,
        lastStudiedAt: typeof saved.lastStudiedAt === 'string' ? saved.lastStudiedAt : null,
        lessonReads: Number.isInteger(saved.lessonReads) && saved.lessonReads > 0 ? saved.lessonReads : 0,
        passedAt: typeof saved.passedAt === 'string' ? saved.passedAt : null,
        attempts: Array.isArray(saved.attempts) ? saved.attempts.filter(a => a && typeof a === 'object').map(a => ({
          at: String(a.at ?? ''), correct: Number(a.correct) || 0, total: Number(a.total) || 0, passed: a.passed === true,
        })) : [],
        remedialAttempts: Array.isArray(saved.remedialAttempts) ? saved.remedialAttempts.filter(a => a && typeof a === 'object').map((a, idx) => ({
          at: String(a.at ?? ''),
          round: Number.isInteger(a.round) && a.round > 0 ? a.round : idx + 1,
          correct: Number(a.correct) || 0,
          total: Number(a.total) || 0,
          passed: a.passed === true,
          chapterCompleted: a.chapterCompleted === true,
          waivedQuestionIds: Array.isArray(a.waivedQuestionIds) ? a.waivedQuestionIds.map(String).filter(Boolean) : [],
          items: Array.isArray(a.items) ? a.items.filter(it => it && typeof it === 'object').map(it => ({
            id: String(it.id ?? ''),
            prompt: String(it.prompt ?? ''),
            targetQuestionIds: Array.isArray(it.targetQuestionIds) ? it.targetQuestionIds.map(String).filter(Boolean) : [],
            correct: it.correct === true,
            yourAnswer: it.yourAnswer ?? null,
            correctAnswer: it.correctAnswer ?? null,
            cause: typeof it.cause === 'string' ? it.cause : null,
            severity: ERROR_SEVERITIES.includes(it.severity) ? it.severity : null,
            needsRemedial: it.needsRemedial === true,
          })) : [],
        })) : [],
      };
    }
  }
  if (raw.questions && typeof raw.questions === 'object') {
    for (const [qid, saved] of Object.entries(raw.questions)) {
      if (!saved || typeof saved !== 'object' || !Number.isFinite(saved.attempts) || saved.attempts <= 0) continue;
      base.questions[qid] = {
        attempts: saved.attempts,
        firstCorrect: saved.firstCorrect === true,
        lastCorrect: saved.lastCorrect === true,
        correctCount: Number(saved.correctCount) || 0,
        wrongCount: Number(saved.wrongCount) || 0,
        lastAt: typeof saved.lastAt === 'string' ? saved.lastAt : null,
        lastWrongAnswer: saved.lastWrongAnswer ?? null,
        lastWrongAt: typeof saved.lastWrongAt === 'string' ? saved.lastWrongAt : null,
        clearedBy: ['retry', 'remedial', 'waived_minor'].includes(saved.clearedBy) ? saved.clearedBy : null,
        clearedAt: typeof saved.clearedAt === 'string' ? saved.clearedAt : null,
      };
    }
  }
  if (Array.isArray(raw.learnerQuestions)) {
    base.learnerQuestions = raw.learnerQuestions.filter(q => q && typeof q === 'object' && typeof q.content === 'string' && q.content.trim()).map((q, i) => ({
      id: /^q-\d+$/.test(String(q.id ?? '')) ? q.id : `q-${String(i + 1).padStart(3, '0')}`,
      chapterId: ids.has(q.chapterId) ? q.chapterId : null,
      content: String(q.content).trim().slice(0, 6000),
      status: q.status === 'open' ? 'open' : 'resolved',
      createdAt: typeof q.createdAt === 'string' ? q.createdAt : null,
      resolvedAt: typeof q.resolvedAt === 'string' ? q.resolvedAt : null,
    }));
  }
  if (Array.isArray(raw.teachingNotes)) {
    base.teachingNotes = raw.teachingNotes.filter(n => n && typeof n === 'object' && typeof n.content === 'string' && n.content.trim()).map((n, i) => ({
      id: /^t-\d+$/.test(String(n.id ?? '')) ? n.id : `t-${String(i + 1).padStart(3, '0')}`,
      chapterId: ids.has(n.chapterId) ? n.chapterId : null,
      content: String(n.content).trim().slice(0, 6000),
      createdAt: typeof n.createdAt === 'string' ? n.createdAt : null,
    }));
  }
  if (raw.diagnoses && typeof raw.diagnoses === 'object' && !Array.isArray(raw.diagnoses)) {
    for (const [qid, saved] of Object.entries(raw.diagnoses)) {
      const rec = normalizeDiagnosisRecord({ ...saved, questionId: saved?.questionId || qid });
      if (rec) base.diagnoses[rec.questionId] = rec;
    }
  }
  if (raw.knowledgePoints && typeof raw.knowledgePoints === 'object' && !Array.isArray(raw.knowledgePoints)) {
    for (const [kp, saved] of Object.entries(raw.knowledgePoints)) {
      if (!saved || typeof saved !== 'object') continue;
      base.knowledgePoints[kp] = {
        name: String(saved.name || kp).slice(0, 64),
        correctCount: Number(saved.correctCount) || 0,
        wrongCount: Number(saved.wrongCount) || 0,
        repeatedErrorCount: Number(saved.repeatedErrorCount) || 0,
        lastCause: typeof saved.lastCause === 'string' ? saved.lastCause : null,
        status: ['mastered', 'improving', 'weak', 'uncertain'].includes(saved.status) ? saved.status : 'uncertain',
        confidence: ['low', 'medium', 'high'].includes(saved.confidence) ? saved.confidence : 'low',
        updatedAt: typeof saved.updatedAt === 'string' ? saved.updatedAt : null,
      };
    }
  }
  return base;
}

function letterIndex(letter) {
  return String(letter).toUpperCase().charCodeAt(0) - 65;
}

/** 将聊天中的答案规范化为可比较、可持久化的值。 */
export function normalizeAnswer(question, raw) {
  if (isExplicitUnknownAnswer(raw)) return '__UNKNOWN__';
  if (question.type === 'single') {
    if (typeof raw === 'string') {
      const text = raw.normalize('NFKC').trim().toUpperCase();
      if (text.length === 1 && text >= 'A' && text < String.fromCharCode(65 + question.options.length)) return text;
    }
    if (Number.isInteger(raw) && raw >= 0 && raw < question.options.length) return String.fromCharCode(65 + raw);
    throw new TutorError('INVALID_ANSWER', `题目 ${question.id} 是单选题，请提交一个选项字母，如 "B"。`);
  }
  if (question.type === 'multiple') {
    let items = raw;
    if (typeof raw === 'string') {
      const text = raw.normalize('NFKC').trim();
      items = /^[A-Za-z]+$/.test(text) ? text.split('') : text.split(/[,、\s]+/).filter(Boolean);
    }
    if (!Array.isArray(items)) throw new TutorError('INVALID_ANSWER', `题目 ${question.id} 是多选题，请提交选项字母数组，如 ["A","C"]。`);
    const letters = items.map(item => normalizeAnswer({ ...question, type: 'single' }, item));
    const unique = [...new Set(letters)].sort();
    if (!unique.length) throw new TutorError('INVALID_ANSWER', `题目 ${question.id} 至少选择一个选项。`);
    return unique;
  }
  if (question.type === 'number') {
    const number = parseNumericAnswer(raw);
    if (number == null) throw new TutorError('INVALID_ANSWER', '题目 ' + question.id + ' 请提交一个有限数字（可带常见单位），如 "70"、"4 ms" 或 "7.32"。');
    return number;
  }
  if (question.type === 'text') {
    const text = String(raw ?? '').normalize('NFKC').trim();
    if (!text) throw new TutorError('INVALID_ANSWER', `题目 ${question.id} 是填空/简答题，请提交非空回答。`);
    return text.slice(0, 1000);
  }
  throw new TutorError('INVALID_ANSWER', `题目 ${question.id} 的类型暂不支持。`);
}

function canonicalTextAnswer(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[。，、；：！？.,;:!?]+$/g, '');
}

function isCorrect(question, normalized) {
  if (normalized === '__UNKNOWN__') return false;
  if (question.type === 'number') return Math.abs(normalized - question.answer) <= (question.tolerance ?? 0.0001);
  if (question.type === 'multiple') return normalized.length === question.answer.length && normalized.every((item, index) => item === question.answer[index]);
  if (question.type === 'text') {
    const candidates = Array.isArray(question.answer) ? question.answer : [question.answer];
    const target = canonicalTextAnswer(normalized);
    return candidates.some((ans) => canonicalTextAnswer(ans) === target);
  }
  return normalized === question.answer;
}

function choiceText(question, letter) {
  return question.options?.[letterIndex(letter)] ?? '';
}

export function describeAnswer(question, value) {
  if (value == null) return null;
  if (value === '__UNKNOWN__') return '不会 / 跳过';
  if (question.type === 'number') return String(value);
  if (question.type === 'text') return Array.isArray(value) ? value.join(' / ') : String(value);
  if (question.type === 'single') return `${value}. ${choiceText(question, value)}`;
  if (question.type === 'multiple') return value.map(letter => `${letter}. ${choiceText(question, letter)}`).join('；');
  return String(value);
}

function publicQuestion(question) {
  return { id: question.id, type: question.type, prompt: question.prompt, options: question.options ?? null, tolerance: question.tolerance ?? null };
}

function chapterMeta(ch) {
  return {
    id: ch.id, number: ch.number, title: ch.title, importance: ch.importance,
    weightHint: ch.weightHint, minutes: ch.minutes, examFocus: ch.examFocus ?? [], objectives: ch.objectives ?? [],
  };
}

function safeName(value) {
  return String(value ?? '').replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^[-.]+|[-.]+$/g, '').slice(0, 64) || 'material';
}

function inside(base, relative) {
  const target = path.resolve(base, relative);
  if (target !== path.resolve(base) && !target.startsWith(path.resolve(base) + path.sep)) throw new TutorError('UNSAFE_PATH', `不允许访问目录之外的路径：${relative}`);
  return target;
}

async function writeText(file, text) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temp = file + '.' + randomUUID() + '.tmp';
  try {
    await fs.writeFile(temp, text, 'utf8');
    await fs.rename(temp, file);
  } catch (error) {
    await fs.rm(temp, { force: true }).catch(() => {});
    throw error;
  }
}

function percent(part, total) {
  return total > 0 ? Math.round((part / total) * 1000) / 10 : null;
}

function fmtRate(rate) {
  return rate == null ? '—' : `${rate.toFixed(1)}%`;
}

function emptyStats() {
  return { totalQuestions: 0, answered: 0, unanswered: 0, firstCorrect: 0, currentlyCorrect: 0, corrected: 0, unresolved: 0, firstCorrectRate: null, masteryRate: null, totalAttempts: 0 };
}

function canonicalPromptKey(prompt) {
  return String(prompt ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s`'"“”‘’.,;:!?。，、；：！？()（）[\]【】\-—_]+/g, '');
}

function buildCompletionStats(manifest, state, summary, currentChapterId, { roundNewMistakes = 0, calcStats = null } = {}) {
  let formalCorrect = 0;
  let formalAttempts = 0;
  for (const qs of Object.values(state.questions)) {
    formalCorrect += Number(qs.correctCount) || 0;
    formalAttempts += Number(qs.attempts) || 0;
  }
  let remedialCorrect = 0;
  let remedialTotal = 0;
  const allAttempts = [];
  for (const itemCh of manifest.chapters) {
    for (const att of state.chapters[itemCh.id]?.attempts ?? []) {
      allAttempts.push({
        label: `第${itemCh.number}章`,
        kind: 'quiz',
        chapterId: itemCh.id,
        chapterTitle: itemCh.title,
        correct: att.correct,
        total: att.total,
        percent: att.total > 0 ? Math.round((att.correct / att.total) * 1000) / 10 : 0,
        at: att.at,
      });
    }
    const rems = state.chapters[itemCh.id]?.remedialAttempts ?? [];
    let scoredRound = 0;
    for (const rem of rems) {
      if (!(rem.total > 0)) continue;
      scoredRound += 1;
      remedialCorrect += Number(rem.correct) || 0;
      remedialTotal += Number(rem.total) || 0;
      allAttempts.push({
        label: scoredRound > 1 ? `第${itemCh.number}章·补测${scoredRound}` : `第${itemCh.number}章·补测`,
        kind: 'remedial',
        chapterId: itemCh.id,
        chapterTitle: itemCh.title,
        correct: rem.correct,
        total: rem.total,
        percent: Math.round((rem.correct / rem.total) * 1000) / 10,
        at: rem.at,
      });
    }
  }
  allAttempts.sort((a, b) => String(a.at).localeCompare(String(b.at)));
  const totalCorrectSubs = formalCorrect + remedialCorrect;
  const totalQuestionSubs = formalAttempts + remedialTotal;
  const weakKnowledgePoints = Object.values(state.knowledgePoints || {}).filter(kp => kp.status === 'weak' || kp.status === 'uncertain').length;
  return {
    cumulativeStats: {
      cumulativeAccuracy: percent(totalCorrectSubs, totalQuestionSubs),
      totalCorrectSubmissions: totalCorrectSubs,
      totalQuestionSubmissions: totalQuestionSubs,
      formalCorrectSubmissions: formalCorrect,
      formalQuestionSubmissions: formalAttempts,
      remedialCorrectSubmissions: remedialCorrect,
      remedialQuestionSubmissions: remedialTotal,
      firstCorrectRate: summary.totals.firstCorrectRate,
      firstCorrect: summary.totals.firstCorrect,
      totalAnswered: summary.totals.answered,
      totalQuestions: summary.totals.totalQuestions,
      masteryRate: summary.totals.masteryRate,
      roundNewMistakes,
      weakKnowledgePoints,
      unresolvedMistakes: summary.totals.unresolved,
      correctedCount: summary.totals.corrected,
      calcStats,
      recentTrend: allAttempts.slice(-8),
    },
    chaptersProgress: summary.chapters.map(c => ({
      id: c.id, number: c.number, title: c.title, status: c.status,
      currentlyCorrect: c.currentlyCorrect, questionCount: c.questionCount,
      masteryPercent: c.masteryPercent, attempts: c.attempts, isCurrent: c.id === currentChapterId,
    })),
  };
}

/** 从清单与状态计算统计，不读取章节正文。 */
export function summarize(manifest, state) {
  const chapters = [];
  const activeMistakes = [];
  const corrected = [];
  const totals = emptyStats();
  const answeredSeconds = [];
  for (const ch of manifest.chapters) {
    let questions = [];
    // 题库只在需要时由调用方加载；此处的章节统计依赖 manifest 中的题型摘要。
    questions = Array.isArray(ch.questionSummaries) ? ch.questionSummaries : [];
    const saved = state.chapters[ch.id] ?? { lessonReads: 0, attempts: [] };
    const c = { id: ch.id, number: ch.number, title: ch.title, importance: ch.importance, weightHint: ch.weightHint, minutes: ch.minutes,
      status: 'not_started',
      lessonReads: saved.lessonReads ?? 0, attempts: saved.attempts?.length ?? 0, passedAt: saved.passedAt ?? null,
      lastStudiedAt: saved.lastStudiedAt ?? null, questionCount: questions.length, answered: 0, firstCorrect: 0, currentlyCorrect: 0, masteryPercent: null };
    for (const q of questions) {
      const qs = state.questions[q.id];
      totals.totalQuestions++;
      if (!qs) continue;
      c.answered++;
      if (qs.firstCorrect) c.firstCorrect++;
      if (qs.lastCorrect) c.currentlyCorrect++;
      totals.answered++;
      totals.totalAttempts += qs.attempts;
      if (qs.firstCorrect) totals.firstCorrect++;
      if (qs.lastCorrect) totals.currentlyCorrect++;
      if (qs.wrongCount > 0 && qs.lastCorrect) totals.corrected++;
      if (!qs.lastCorrect) {
        totals.unresolved++;
        activeMistakes.push({ chapterId: ch.id, chapterTitle: ch.title, questionId: q.id, prompt: q.prompt, questionType: q.type,
          options: q.options, yourLastWrong: qs.lastWrongAnswer, lastWrongAt: qs.lastWrongAt, correctAnswer: q.answer,
          correctAnswerText: describeAnswer(q, q.answer), explanation: q.explanation, attempts: qs.attempts, lastAt: qs.lastAt });
      } else if (qs.wrongCount > 0 && qs.lastCorrect) {
        corrected.push({ chapterId: ch.id, questionId: q.id, prompt: q.prompt, yourLastWrong: qs.lastWrongAnswer, correctedAt: qs.clearedAt ?? qs.lastAt, clearedBy: qs.clearedBy ?? 'retry' });
      }
      // 为逐题掌握表保留扁平数据。
      answeredSeconds.push({ chapterId: ch.id, chapterTitle: ch.title, questionId: q.id, prompt: q.prompt, type: q.type, attempts: qs.attempts,
        firstCorrect: qs.firstCorrect, lastCorrect: qs.lastCorrect, correctCount: qs.correctCount, wrongCount: qs.wrongCount, lastAt: qs.lastAt });
    }
    c.masteryPercent = percent(c.currentlyCorrect, c.questionCount);
    // “已通过”以当前是否全部答对为准；历史 passedAt 只作记录，不能掩盖后来暴露的薄弱题。
    c.status = c.questionCount > 0 && c.currentlyCorrect === c.questionCount
      ? 'passed'
      : (saved.passedAt || saved.firstStartedAt || saved.attempts?.length ? 'in_progress' : 'not_started');
    chapters.push(c);
  }
  totals.firstCorrectRate = percent(totals.firstCorrect, totals.answered);
  totals.masteryRate = percent(totals.currentlyCorrect, totals.totalQuestions);
  totals.unanswered = totals.totalQuestions - totals.answered;
  const currentId = state.currentId && manifest.chapters.some(c => c.id === state.currentId) ? state.currentId : manifest.chapters[0]?.id ?? null;
  return { currentId, chapters, totals, activeMistakes, corrected, answeredSeconds,
    dueReview: [...new Set(activeMistakes.map(m => m.chapterId))],
    unmasteredChapters: chapters.filter(c => c.questionCount > 0 && c.currentlyCorrect < c.questionCount).map(c => c.id) };
}

// 跳章学习时先向后找未通过的章节，再回到前面补漏。
function nextUnfinished(manifest, summary) {
  const pending = new Set(summary.unmasteredChapters);
  const index = manifest.chapters.findIndex(ch => ch.id === summary.currentId);
  return manifest.chapters.find((ch, i) => i > index && pending.has(ch.id))
    ?? manifest.chapters.find(ch => pending.has(ch.id));
}

function chapterLines(manifest, state, summary) {
  return summary.chapters.map(c => {
    const label = c.status === 'passed' ? '已通过' : c.status === 'in_progress' ? '学习中' : '未开始';
    const attempts = state.chapters[c.id]?.attempts ?? [];
    const last = attempts.at(-1);
    const score = last ? ` · 最近 ${last.correct}/${last.total}` : '';
    return `- ${c.id} 第 ${c.number} 章《${c.title}》｜${label}｜掌握 ${c.currentlyCorrect}/${c.questionCount}（${fmtRate(c.masteryPercent)}）${score}${c.id === summary.currentId ? ' ← 当前' : ''}`;
  });
}

/** 渲染六份可读记忆。所有数字均来自 state；没有作答时明确写“尚无作答记录”。 */
export function renderMemory(manifest, state, now = new Date().toISOString()) {
  const s = summarize(manifest, state);
  const current = manifest.chapters.find(c => c.id === s.currentId);
  const stats = s.totals;
  const learnerQuestions = state.learnerQuestions ?? [];
  const teachingNotes = state.teachingNotes ?? [];
  const openQuestions = learnerQuestions.filter(q => q.status === 'open');
  const chapterName = id => manifest.chapters.find(c => c.id === id)?.title ?? '未指定章节';
  const overview = [
    `# ${manifest.title} · 学习档案`, '',
    '> 由 `course_tutor` 自动维护；统计来自真实答题记录，未作答的章节不会被算作已掌握。', '',
    `- 最近更新：${now}`, `- 当前章节：${current ? `第 ${current.number} 章 · ${current.title}` : '—'}`,
    `- 课程进度：已通过 ${s.chapters.filter(c => c.status === 'passed').length} / ${s.chapters.length} 章`,
    `- 已作答题目：${stats.answered} / ${stats.totalQuestions} · 累计作答 ${stats.totalAttempts} 次`,
    `- 首次正确率：${fmtRate(stats.firstCorrectRate)}（${stats.firstCorrect}/${stats.answered}）`,
    `- 当前掌握度（最近一次答对）：${fmtRate(stats.masteryRate)}（${stats.currentlyCorrect}/${stats.totalQuestions}）`,
    `- 待解决错题：${stats.unresolved} · 已订正：${stats.corrected}`,
    `- 提问本：${learnerQuestions.length} 条（待回看 ${openQuestions.length}） · 教学笔记：${teachingNotes.length} 条`, '',
    '> 回看时机：做错题或准备新章时先读 `questions.md` 与 `teaching.md`，延续用户原来的困惑和此前有效的讲法，不要机械重复整段教学。', '',
    '## 课程进度', '', ...chapterLines(manifest, state, s), '',
    '## 下次学习建议', '',
  ];
  if (stats.unresolved) overview.push(`- 先订正 ${stats.unresolved} 道待解决错题，详见 mistakes.md。`);
  const next = nextUnfinished(manifest, s);
  const currentStat = s.chapters.find(c => c.id === s.currentId);
  if (currentStat?.status === 'passed') overview.push(next ? `- 当前章已通过，可进入第 ${next.number} 章《${next.title}》。` : '- 所有章节均已通过；可按需复习历史错题。');
  else if (current) overview.push(`- 当前在第 ${current.number} 章《${current.title}》；尚未通过时只继续当前章。`);
  if (manifest.materials?.length) overview.push('', `## 已吸收资料（${manifest.materials.length}）`, '', ...manifest.materials.map(m => `- ${m.title} — ${m.file}`));
  if (manifest.priorityNote) overview.push('', `> ${manifest.priorityNote}`);

  const progress = [`# 学习进度与作答记录`, '', `更新：${now}`, '', '## 各章进度', '', ...chapterLines(manifest, state, s), '',
    '## 最近交卷记录', ''];
  const attempts = [];
  for (const ch of manifest.chapters) {
    for (const a of state.chapters[ch.id]?.attempts ?? []) attempts.push({ ...a, ch, kind: 'quiz' });
    for (const r of state.chapters[ch.id]?.remedialAttempts ?? []) attempts.push({ ...r, ch, kind: 'remedial' });
  }
  attempts.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  if (!attempts.length) progress.push('尚无交卷记录。');
  else {
    progress.push('| 时间 | 章节 | 得分 | 结果 |', '|---|---|---|---|');
    for (const a of attempts.slice(0, 20)) {
      if (a.kind === 'remedial') {
        const scoreText = a.total > 0 ? `${a.correct}/${a.total}（补测）` : '轻微失误免补测';
        const outcome = a.chapterCompleted ? '补测通过 · 结章' : a.passed ? '补测通过' : '补测待巩固';
        progress.push(`| ${a.at} | 第 ${a.ch.number} 章 | ${scoreText} | ${outcome} |`);
      } else {
        progress.push(`| ${a.at} | 第 ${a.ch.number} 章 | ${a.correct}/${a.total} | ${a.passed ? '通过' : '待补测'} |`);
      }
    }
  }
  progress.push('', '## 作答时间线', '');
  for (const ch of manifest.chapters) {
    const saved = state.chapters[ch.id];
    if (saved) progress.push(`- ${ch.id}：首次学习 ${saved.firstStartedAt ?? '—'}；最近学习 ${saved.lastStudiedAt ?? '—'}；读取讲解 ${saved.lessonReads} 次；${saved.passedAt ? `通过于 ${saved.passedAt}` : '尚未通过'}。`);
  }

  const mastery = [`# 掌握度`, '', '> 掌握度 = 最近一次作答正确的题数 ÷ 当前题库总题数；它是复习提示，不是考试分数。', '', '## 章节掌握度', '',
    '| 章节 | 最近正确 | 题数 | 掌握度 | 首次正确 | 累计作答 | 状态 |', '|---|---:|---:|---:|---:|---:|---|'];
  for (const c of s.chapters) mastery.push(`| ${c.id} · ${c.title} | ${c.currentlyCorrect} | ${c.questionCount} | ${fmtRate(c.masteryPercent)} | ${c.firstCorrect}/${c.questionCount} | ${state.chapters[c.id]?.attempts?.length ?? 0} 次 | ${c.status === 'passed' ? '已通过' : c.status === 'in_progress' ? '学习中' : '未开始'} |`);
  mastery.push('', '## 逐题状态', '', '| 题号 | 首次 | 最近 | 累计对/错 | 最近作答 |', '|---|---|---|---|---|');
  if (!s.answeredSeconds.length) mastery.push('| — | — | — | — | 尚无作答记录 |');
  for (const q of s.answeredSeconds) mastery.push(`| ${q.questionId} | ${q.firstCorrect ? '✅' : '❌'} | ${q.lastCorrect ? '✅' : '❌'} | ${q.correctCount}/${q.wrongCount} | ${q.lastAt ?? '—'} |`);
  mastery.push('', '## 知识点诊断与薄弱项', '');
  const kpEntries = Object.values(state.knowledgePoints || {});
  if (!kpEntries.length) {
    mastery.push('尚无独立知识点诊断记录。');
  } else {
    mastery.push('| 知识点 | 掌握状态 | 置信度 | 对/错 | 最近错因 | 更新时间 |', '|---|---|---|---:|---|---|');
    const stLabel = { mastered: '已掌握', improving: '巩固中', weak: '需加强', uncertain: '待确认' };
    const cfLabel = { high: '高', medium: '中', low: '低' };
    for (const kp of kpEntries) {
      mastery.push(`| ${kp.name} | ${stLabel[kp.status] || kp.status} | ${cfLabel[kp.confidence] || kp.confidence} | ${kp.correctCount}/${kp.wrongCount} | ${kp.lastCause ? causeInfo(kp.lastCause).label : '—'} | ${kp.updatedAt ?? '—'} |`);
    }
  }
  mastery.push('', '## 待复习建议', '');
  if (s.dueReview.length) mastery.push(...s.dueReview.map(id => `- 先回看 ${id} 的错题：见 mistakes.md。`));
  if (s.unmasteredChapters.length) mastery.push(`- 尚未完全掌握：${s.unmasteredChapters.join('、')}。`);
  if (stats.answered === 0) mastery.push('- 尚无作答；先从当前章学起并完成一次自测。');

  const mistakes = [`# 错题本`, '', `更新：${now}`, '', `## 待解决错题（${s.activeMistakes.length}）`, ''];
  if (!s.activeMistakes.length) mistakes.push('当前没有待解决错题。');
  for (const m of s.activeMistakes) {
    const type = m.questionType === 'multiple' ? '多选' : m.questionType === 'number' ? '计算' : m.questionType === 'text' ? '填空/简答' : '单选';
    const diag = state.diagnoses?.[m.questionId];
    mistakes.push(`### ${m.questionId} · ${m.chapterTitle} · ${type}`, '', `**题目**：${m.prompt}`, '');
    if (m.options) m.options.forEach((opt, i) => mistakes.push(`- ${String.fromCharCode(65 + i)}. ${opt}`));
    mistakes.push(`**你上次的错误答案**：${describeAnswer({ type: m.questionType, options: m.options ?? [] }, m.yourLastWrong) ?? '（旧作答记录未保存选项文本）'}`, '',
      `**正确答案**：${m.correctAnswerText}`, '', `**解析**：${m.explanation}`, '');
    if (diag) {
      const cfLabel = { high: '高', medium: '中', low: '低' }[diag.confidence] || diag.confidence;
      const certLabel = diag.certainty === 'confirmed' ? '已确认结论' : '初步推测';
      if (diag.knowledgePoints?.length) mistakes.push(`**关联知识点**：${diag.knowledgePoints.join('、')}`, '');
      mistakes.push(`**错因分析**：${diag.causeLabel}（${certLabel} · 置信度 ${cfLabel}${diag.userConfirmed ? ' · 学员已确认' : ' · 待确认'}）`, '');
      if (diag.evidence) mistakes.push(`**判断依据**：${diag.evidence}`, '');
      if (diag.remediation) mistakes.push(`**补救建议**：${diag.remediation}`, '');
      if (diag.reviewHistory?.length) {
        const recent = diag.reviewHistory.slice(-3).map((r) => `${r.at}: ${r.correct ? '答对' : '仍错'}${r.note ? `（${r.note}）` : ''}`).join('；');
        mistakes.push(`**后续复习**：${recent}`, '');
      }
    }
    mistakes.push(`作答 ${m.attempts} 次，最近一次答错于 ${m.lastWrongAt ?? m.lastAt ?? '—'}。`, '');
  }
  mistakes.push(`## 已订正（${s.corrected.length}）`, '');
  if (!s.corrected.length) mistakes.push('暂无。');
  for (const c of s.corrected) {
    const how = c.clearedBy === 'remedial' ? '补测通过于' : c.clearedBy === 'waived_minor' ? '轻微失误免补测于' : '最近答对于';
    mistakes.push(`- ${c.questionId}：${c.prompt}（${how} ${c.correctedAt ?? '—'}）`);
  }
  const questions = [`# 提问本`, '', `更新：${now}`, '', `## 待回看的问题（${openQuestions.length}）`, ''];
  if (!openQuestions.length) questions.push('暂无待回看的问题。');
  for (const q of openQuestions) questions.push(`- **${q.id}｜${chapterName(q.chapterId)}**｜${q.createdAt ?? '—'}`, '', `  > ${q.content.replace(/\n+/g, ' ')}`, '');
  const resolved = learnerQuestions.filter(q => q.status === 'resolved');
  questions.push(`## 已解决或已记录（${resolved.length}）`, '');
  if (!resolved.length) questions.push('尚无。');
  for (const q of resolved) questions.push(`- ${q.id}｜${chapterName(q.chapterId)}｜${q.createdAt ?? '—'}｜${q.resolvedAt ? `已解决于 ${q.resolvedAt}` : '已记录'}：${q.content.replace(/\n+/g, ' ')}`);
  const teaching = [`# 教学记忆`, '', '> 这里保存真正有效的讲解、例子、类比和用户偏好；不是聊天原文，也不替代课程讲义。', '', `更新：${now}`, ''];
  if (!teachingNotes.length) teaching.push('尚无教学笔记。');
  for (const n of teachingNotes) teaching.push(`## ${n.id} · ${chapterName(n.chapterId)} · ${n.createdAt ?? '—'}`, '', n.content, '');
  return Object.fromEntries([['overview.md', overview.join('\n') + '\n'], ['progress.md', progress.join('\n') + '\n'], ['mastery.md', mastery.join('\n') + '\n'], ['mistakes.md', mistakes.join('\n') + '\n'], ['questions.md', questions.join('\n') + '\n'], ['teaching.md', teaching.join('\n') + '\n']]);
}

export class TutorService {
  constructor({ contentDir = DEFAULT_CONTENT_DIR, memoryDir = DEFAULT_MEMORY_DIR, now = () => new Date().toISOString() } = {}) {
    this.contentDir = path.resolve(contentDir);
    this.memoryDir = path.resolve(memoryDir);
    this.now = now;
    this.knowledge = new KnowledgeBase(this.contentDir, this.memoryDir);
    this.queueKey = process.platform === 'win32' ? this.memoryDir.toLowerCase() : this.memoryDir;
  }

  async manifest({ allowEmpty = false } = {}) {
    let parsed;
    try {
      parsed = JSON.parse(await fs.readFile(path.join(this.contentDir, 'course.json'), 'utf8'));
    } catch (error) {
      if (error.code !== 'ENOENT') throw new TutorError('COURSE_UNAVAILABLE', '无法读取课程清单：' + error.message);
      // 缺失清单时不能让新课覆盖遗留的学习档案。
      const hasState = await fs.stat(path.join(this.memoryDir, 'state.json')).catch(err => {
        if (err.code !== 'ENOENT') throw err;
        return null;
      });
      if (hasState) throw new TutorError('COURSE_UNAVAILABLE', '课程清单缺失，但已有学习记录。请先恢复原 course.json。');
      parsed = { version: 2, id: 'my-course', title: '我的课程', chapters: [], materials: [] };
    }
    if (!parsed || !Array.isArray(parsed.chapters) || !parsed.id) throw new TutorError('COURSE_UNAVAILABLE', '课程清单需要 id 和 chapters 数组。');
    if (!allowEmpty && !parsed.chapters.length) throw new TutorError('COURSE_EMPTY', '还没有章节，请先入库资料并用 save_chapter 建立第一章。');
    return parsed;
  }

  async loadQuestions(chapter) {
    let parsed;
    try {
      parsed = JSON.parse(await fs.readFile(inside(this.contentDir, chapter.questionFile), 'utf8'));
    } catch (error) {
      throw new TutorError('QUESTIONS_UNAVAILABLE', `无法读取 ${chapter.id} 的题库：${error.message}`);
    }
    if (!Array.isArray(parsed.questions) || !parsed.questions.length) throw new TutorError('QUESTIONS_UNAVAILABLE', `${chapter.id} 的题库为空。`);
    return parsed;
  }

  async loadState(manifest) {
    let raw = null;
    try {
      raw = JSON.parse(await fs.readFile(path.join(this.memoryDir, 'state.json'), 'utf8'));
      if (!raw || raw.courseId !== manifest.id) throw new Error('课程 ID 与学习记录不一致，请检查数据目录。');
    } catch (error) {
      if (error.code !== 'ENOENT') throw new TutorError('MEMORY_UNREADABLE', `记忆状态文件无法读取：${error.message}`);
    }
    return normalizeState(raw, manifest);
  }

  async serialize(task) {
    const previous = queues.get(this.queueKey) ?? Promise.resolve();
    const next = previous.then(task, task);
    queues.set(this.queueKey, next);
    try {
      return await next;
    } finally {
      if (queues.get(this.queueKey) === next) queues.delete(this.queueKey);
    }
  }

  async save(manifest, state, now) {
    // 记忆里的题数、掌握度必须基于当前题库摘要；不能在写盘时把“未加载摘要”的清单当成 0 题。
    const fullManifest = manifest.chapters.every(ch => Array.isArray(ch.questionSummaries)) ? manifest : await this.withSummaries(manifest);
    const docs = renderMemory(fullManifest, state, now);
    state.updatedAt = now;
    await fs.mkdir(this.memoryDir, { recursive: true });
    await writeText(path.join(this.memoryDir, 'state.json'), JSON.stringify(state, null, 2) + '\n');
    for (const name of MEMORY_FILES) await writeText(path.join(this.memoryDir, name), docs[name]);
  }

  memoryMeta() {
    return { dir: this.memoryDir, files: MEMORY_FILES.map(name => path.join(this.memoryDir, name)) };
  }

  /** 首次查询也落盘一份“尚无学习记录”的真实记忆，方便模型每次先 read。 */
  async ensureMemory(manifest, state, now) {
    const files = new Set(await fs.readdir(this.memoryDir).catch(error => {
      if (error.code !== 'ENOENT') throw error;
      return [];
    }));
    if (MEMORY_FILES.every(name => files.has(name))) return;
    await fs.mkdir(this.memoryDir, { recursive: true });
    const docs = renderMemory(manifest, state, now);
    for (const name of MEMORY_FILES) await writeText(path.join(this.memoryDir, name), docs[name]);
  }

  async withSummaries(manifest, loaded = new Map()) {
    // 错题本需要标答和解析。完整题目仅在本次操作内部使用，公开响应单独挑选字段。
    const seen = new Set();
    const chapters = [];
    for (const ch of manifest.chapters) {
      if (typeof ch.id !== 'string' || ch.id in Object.prototype) throw new TutorError('INVALID_CHAPTER', '无效章节编号。');
      const bank = loaded.get(ch.id) ?? await this.loadQuestions(ch);
      for (const q of bank.questions) {
        if (typeof q.id !== 'string' || !q.id.trim() || q.id in Object.prototype || seen.has(q.id)) {
          throw new TutorError('INVALID_QUESTION', '题号 ' + q.id + ' 无效或重复，请使用全课唯一题号，如 ' + ch.id + '-q1。');
        }
        seen.add(q.id);
      }
      chapters.push({ ...ch, questionSummaries: bank.questions });
    }
    return { ...manifest, chapters };
  }

  async lookup(args) {
    return this.serialize(async () => this.knowledge.lookup(await this.manifest({allowEmpty:true}), args));
  }

  async indexUpdate(manifest) {
    try {
      const { docs, unavailable } = await this.knowledge.refresh(manifest);
      return { sources:docs.length, unavailable };
    } catch (error) {
      // Material and progress have already been saved. A later search can rebuild the index.
      return { warning:'资料已保存，索引更新失败，下次检索会重试。' + error.message };
    }
  }

  async status() {
    return this.serialize(() => this.readStatus());
  }

  async readStatus() {
    const manifest = await this.withSummaries(await this.manifest({ allowEmpty: true }));
    const empty = manifest.chapters.length === 0;
    const state = await this.loadState(manifest);
    if (!empty) await this.ensureMemory(manifest, state, this.now());
    const s = summarize(manifest, state);
    const current = manifest.chapters.find(c => c.id === s.currentId);
    return {
      empty, course: { id: manifest.id, title: manifest.title, subtitle: manifest.subtitle, chapterCount: manifest.chapters.length },
      generatedAt: this.now(), currentId: s.currentId, currentChapter: current ? chapterMeta(current) : null,
      progress: { passedChapters: s.chapters.filter(c => c.status === 'passed').length, chapterCount: manifest.chapters.length,
        ...s.totals, dueReview: s.dueReview, unmasteredChapters: s.unmasteredChapters },
      // 只给摘要：逐题题面留给 lesson，逐题作答细节、错因与答案从 memory/*.md 读取。
      chapters: s.chapters,
      archives: Object.values(state.chapters).filter(c=>c.archive).map(({archive:a})=>({chapterId:a.chapterId,at:a.at,nextId:a.nextId})),
      materials: (manifest.materials ?? []).map(m => ({ id: m.id, title: m.title, kind: m.kind, file: inside(this.contentDir, m.file), chars: m.chars ?? null, images: (m.images ?? []).map(img => inside(this.contentDir, img.file)) })),
      learnerRecords: {
        questions: state.learnerQuestions.length, openQuestions: state.learnerQuestions.filter(q => q.status === 'open').length,
        teachingNotes: state.teachingNotes.length,
      },
      memory: this.memoryMeta(), priorityNote: manifest.priorityNote ?? '',
      hasRecordedProgress: s.totals.answered > 0,
      nextStep: empty ? (manifest.materials?.length ? '读取已入库资料，与用户商定章节并用 save_chapter 建立第一章。' : '请用户提供课件，用 ingest 入库后再建章。')
        : s.totals.answered > 0 ? '先用 read 读取 memory/overview.md，再按需读取 progress.md / mastery.md / mistakes.md / questions.md / teaching.md，据此决定先复习还是继续当前章。' : '尚无作答记录；读取 memory/overview.md 后从当前章开始，只取当前章 lesson，不要一次讲完全部章节；有新问题或有效讲法时用 note 记录。',
    };
  }

  async lesson({ chapterId } = {}) {
    return this.serialize(async () => {
      const manifest = await this.manifest();
      const state = await this.loadState(manifest);
      const ch = chapterId ? manifest.chapters.find(c => c.id === chapterId) : manifest.chapters.find(c => c.id === state.currentId) ?? manifest.chapters[0];
      if (!ch) throw new TutorError('UNKNOWN_CHAPTER', `没有找到章节 ${chapterId ?? ''}；可用：${manifest.chapters.map(c => c.id).join('、')}。`);
      let body, bank;
      try {
        body = await fs.readFile(inside(this.contentDir, ch.file), 'utf8');
      } catch (error) {
        throw new TutorError('CHAPTER_UNAVAILABLE', `本章文件读不到（${ch.file}）：${error.message}`);
      }
      bank = await this.loadQuestions(ch);
      const now = this.now();
      const saved = state.chapters[ch.id] ?? (state.chapters[ch.id] = { firstStartedAt: now, lastStudiedAt: now, lessonReads: 0, passedAt: null, attempts: [] });
      saved.lessonReads++;
      saved.firstStartedAt ??= now;
      saved.lastStudiedAt = now;
      state.currentId = ch.id;
      state.createdAt ??= now;
      const full = await this.withSummaries(manifest, new Map([[ch.id, bank]]));
      await this.save(full, state, now);
      const c = summarize(full, state).chapters.find(x => x.id === ch.id);
      return { chapter: { ...chapterMeta(ch), status: c?.status ?? 'in_progress', lessonReads: saved.lessonReads, passedAt: saved.passedAt },
        body, hint: bank.hint ?? '', questions: bank.questions.map(publicQuestion),
        figures: (ch.figures ?? []).map(f => ({
          path: inside(this.contentDir, f.file),
          ref: f.file,
          url: '/course-studio/api/content/' + f.file.split('/').map(encodeURIComponent).join('/'),
          caption: f.caption,
        })),
        // PPTX 里原样解包的位图也能直接进讲解图，不必先挂到章节 figures。
        images: (manifest.materials ?? []).filter(m => m.kind === 'pptx' && Array.isArray(m.images) && m.images.length).flatMap(m => m.images.map(img => ({
          path: inside(this.contentDir, img.file),
          ref: img.file,
          url: '/course-studio/api/content/' + img.file.split('/').map(encodeURIComponent).join('/'),
          slide: img.slide,
          material: m.title,
        }))).slice(0, 80),
        memoryUpdated: this.memoryMeta().files, nextStep: '先用自己的话复述核心点；确认理解后按 1..N 逐题作答，最后一次性调用 submit。' };
    });
  }

  /** 把用户真正提出的问题与验证有效的教学讲法分开归档；不替用户编造问题，不把笔记算作答对。 */
  async note({ kind, content, chapterId, status } = {}) {
    if (!['question', 'teaching'].includes(kind)) throw new TutorError('INVALID_NOTE', 'note.kind 只能是 question（用户提问）或 teaching（有效教学笔记）。');
    const text = String(content ?? '').trim();
    if (!text) throw new TutorError('INVALID_NOTE', 'note.content 不能为空；请记录用户的原问题或一条具体、可复用的讲法。');
    if (text.length > 6000) throw new TutorError('INVALID_NOTE', '单条笔记不能超过 6000 字符；请提炼核心困惑与讲法。');
    if (kind === 'teaching' && /^#{1,6}\s/m.test(text) && text.length > 4000) throw new TutorError('INVALID_NOTE', '教学笔记会作为 Markdown 小节正文写入，不要传整篇带标题的讲义；提炼本轮的讲法即可。');
    if (status !== undefined && !['open', 'resolved'].includes(status)) throw new TutorError('INVALID_NOTE', 'status 只能是 open 或 resolved。');
    if (kind === 'teaching' && status === 'open') throw new TutorError('INVALID_NOTE', 'teaching 笔记没有 open/resolved 状态，省略 status 即可。');
    return this.serialize(async () => {
      const manifest = await this.manifest();
      const state = await this.loadState(manifest);
      if (chapterId) {
        if (!manifest.chapters.some(c => c.id === chapterId)) throw new TutorError('UNKNOWN_CHAPTER', `没有找到章节 ${chapterId}；可用：${manifest.chapters.map(c => c.id).join('、')}。`);
      }
      const ch = chapterId ?? (manifest.chapters.some(c => c.id === state.currentId) ? state.currentId : manifest.chapters[0]?.id ?? null);
      if (!ch) throw new TutorError('UNKNOWN_CHAPTER', '当前没有可关联的章节。');
      const now = this.now();
      if (kind === 'question') {
        const finalStatus = status ?? 'resolved';
        const open = state.learnerQuestions.find(q => q.chapterId === ch && q.status === 'open' && q.content === text);
        if (open) {
          if (finalStatus === 'resolved') {
            open.status = 'resolved';
            open.resolvedAt = now;
            await this.save(manifest, state, now);
          }
          return { saved: true, kind, entry: open, memoryUpdated: this.memoryMeta().files, note: open.resolvedAt ? '已从待回看移到已解决。' : '问题已在待回看列表。' };
        }
        const maxId = state.learnerQuestions.reduce((max, q) => Math.max(max, Number(String(q.id).replace(/^q-/, '')) || 0), 0);
        const entry = { id: `q-${String(maxId + 1).padStart(3, '0')}`, chapterId: ch, content: text, status: finalStatus, createdAt: now, resolvedAt: finalStatus === 'resolved' ? now : null };
        state.learnerQuestions.push(entry);
        await this.save(manifest, state, now);
        return { saved: true, kind, entry, memoryUpdated: this.memoryMeta().files, note: '问题已写入 memory/questions.md。下次先回看未解决问题；若之后确定已解决，请在同一章使用原问题全文并设 status=resolved。' };
      }
      const maxId = state.teachingNotes.reduce((max, n) => Math.max(max, Number(String(n.id).replace(/^t-/, '')) || 0), 0);
      const entry = { id: `t-${String(maxId + 1).padStart(3, '0')}`, chapterId: ch, content: text, createdAt: now };
      state.teachingNotes.push(entry);
      await this.save(manifest, state, now);
      return { saved: true, kind, entry, memoryUpdated: this.memoryMeta().files, note: '教学笔记已写入 memory/teaching.md；只记录真正帮助用户理解的讲法或偏好。' };
    });
  }

  async submit({ chapterId, answers } = {}) {
    return this.serialize(async () => {
      const manifest = await this.manifest();
      const state = await this.loadState(manifest);
      const ch = chapterId ? manifest.chapters.find(c => c.id === chapterId) : manifest.chapters.find(c => c.id === state.currentId) ?? manifest.chapters[0];
      if (!ch) throw new TutorError('UNKNOWN_CHAPTER', `没有找到章节 ${chapterId ?? ''}。`);
      if (!answers || typeof answers !== 'object' || Array.isArray(answers)) throw new TutorError('INVALID_ANSWERS', 'answers 必须是题号到答案的对象。');
      const bank = await this.loadQuestions(ch);
      const missing = bank.questions.filter(q => !Object.prototype.hasOwnProperty.call(answers, q.id));
      if (missing.length) throw new TutorError('INCOMPLETE_ANSWERS', `还有 ${missing.length} 题未作答：${missing.map(q => q.id).join('、')}。请收齐后再统一交卷，不要先交一部分。`);
      const ids = new Set(bank.questions.map(q => q.id));
      const extra = Object.keys(answers).filter(id => !ids.has(id));
      if (extra.length) throw new TutorError('INVALID_ANSWERS', '本章没有这些题号：' + extra.join('、'));
      const full = await this.withSummaries(manifest, new Map([[ch.id, bank]]));
      const graded = [];
      const errors = [];
      for (const q of bank.questions) {
        try {
          const normalized = normalizeAnswer(q, answers[q.id]);
          graded.push({ q, normalized, ok: isCorrect(q, normalized) });
        } catch (error) { errors.push(error.message); }
      }
      if (errors.length) throw new TutorError('INVALID_ANSWER', errors.join(' '));
      const now = this.now();
      const saved = state.chapters[ch.id] ?? (state.chapters[ch.id] = { firstStartedAt: now, lastStudiedAt: now, lessonReads: 0, passedAt: null, attempts: [], remedialAttempts: [] });
      saved.remedialAttempts ??= [];
      saved.firstStartedAt ??= now;
      saved.lastStudiedAt = now;
      const results = [];
      for (const { q, normalized, ok } of graded) {
        const previous = state.questions[q.id];
        const entry = previous ?? { attempts: 0, firstCorrect: null, lastCorrect: null, correctCount: 0, wrongCount: 0, lastAt: null, lastWrongAnswer: null, lastWrongAt: null, clearedBy: null, clearedAt: null };
        entry.attempts++;
        if (entry.attempts === 1) entry.firstCorrect = ok;
        entry.lastCorrect = ok;
        entry[ok ? 'correctCount' : 'wrongCount']++;
        entry.lastAt = now;
        if (!ok) {
          entry.lastWrongAnswer = normalized;
          entry.lastWrongAt = now;
          entry.clearedBy = null;
          entry.clearedAt = null;
        } else if (entry.wrongCount > 0) {
          entry.clearedBy = 'retry';
          entry.clearedAt = now;
        }
        state.questions[q.id] = entry;
        let diagnosis = null;
        if (!ok) {
          const pre = inferPreliminaryDiagnosis(q, normalized, previous);
          const existingDiag = state.diagnoses[q.id];
          const nextDiag = normalizeDiagnosisRecord({
            ...(existingDiag || {}),
            questionId: q.id,
            chapterId: ch.id,
            knowledgePoints: existingDiag?.knowledgePoints?.length ? existingDiag.knowledgePoints : [ch.title],
            userAnswer: describeAnswer(q, normalized),
            correctAnswer: describeAnswer(q, q.answer),
            cause: pre.cause,
            severity: pre.severity,
            needsRemedial: pre.needsRemedial,
            evidence: pre.evidence,
            confidence: pre.confidence,
            certainty: pre.certainty,
            userConfirmed: false,
            remediation: pre.remediation,
            reviewHistory: [...(existingDiag?.reviewHistory || []), { at: now, correct: false, note: `作答 ${describeAnswer(q, normalized)}` }],
            updatedAt: now,
          }, now);
          state.diagnoses[q.id] = nextDiag;
          diagnosis = { ...nextDiag, severityLabel: pre.severityLabel, followUpQuestion: pre.followUpQuestion };
        } else if (state.diagnoses[q.id]) {
          // 后续答对时动态更新复习记录与关联知识点掌握度
          const existingDiag = state.diagnoses[q.id];
          existingDiag.reviewHistory = [...(existingDiag.reviewHistory || []), { at: now, correct: true, note: '订正答对' }].slice(-20);
          existingDiag.updatedAt = now;
          for (const kpName of existingDiag.knowledgePoints || []) {
            const kp = state.knowledgePoints[kpName];
            if (kp) {
              kp.correctCount = (kp.correctCount || 0) + 1;
              kp.status = kp.correctCount >= Math.max(1, kp.wrongCount) ? 'mastered' : 'improving';
              kp.updatedAt = now;
            }
          }
        }
        results.push({ questionId: q.id, type: q.type, prompt: q.prompt, options: q.options ?? null,
          yourAnswer: describeAnswer(q, normalized), normalizedAnswer: normalized,
          correct: ok, correctAnswer: q.answer, correctAnswerText: describeAnswer(q, q.answer), explanation: q.explanation,
          attempts: entry.attempts, firstCorrect: entry.firstCorrect, ...(diagnosis ? { diagnosis } : {}) });
      }
      const correct = graded.filter(g => g.ok).length;
      const passed = correct === graded.length;
      if (passed) saved.passedAt ??= now;
      saved.attempts.push({ at: now, correct, total: graded.length, passed });
      state.currentId = ch.id;
      state.createdAt ??= now;
      await this.save(full, state, now);
      const summary = summarize(full, state);
      const next = passed ? nextUnfinished(manifest, summary) : null;

      const calcItems = graded.filter(g => g.q.type === 'number');
      const calcCorrect = calcItems.filter(g => g.ok).length;
      const calcStats = calcItems.length ? { correct: calcCorrect, total: calcItems.length, percent: percent(calcCorrect, calcItems.length) } : null;
      const wrongResults = results.filter(r => !r.correct);
      const requiredRemedialIds = wrongResults.filter(r => r.diagnosis?.needsRemedial).map(r => r.questionId);
      const optionalRemedialIds = wrongResults.filter(r => !r.diagnosis?.needsRemedial).map(r => r.questionId);
      const chapterCompleted = passed;
      const completionPayload = chapterCompleted
        ? buildCompletionStats(manifest, state, summary, ch.id, { roundNewMistakes: 0, calcStats })
        : null;

      return { chapterId: ch.id, chapterTitle: ch.title, score: { correct, total: graded.length, percent: Math.round((correct / graded.length) * 1000) / 10 },
        passed, chapterCompleted, showStatsAndProgress: chapterCompleted,
        ...(chapterCompleted ? {} : { statsDeferred: true, statsDeferredReason: '本章仍有错题未解决，章节学习尚未结束；此时禁止显示累计正确率统计（stats）与章节学习进度（progress），请留到补测全部通过、无新错题后再统计展示。' }),
        results, memoryUpdated: this.memoryMeta().files,
        ...(chapterCompleted ? {
          progress: { ...summary.totals, passedChapters: summary.chapters.filter(c => c.status === 'passed').length, chapterCount: manifest.chapters.length },
          cumulativeStats: completionPayload.cumulativeStats,
          chaptersProgress: completionPayload.chaptersProgress,
        } : {}),
        remedialSummary: {
          requiredQuestionIds: requiredRemedialIds,
          optionalQuestionIds: optionalRemedialIds,
          guidance: wrongResults.length === 0
            ? '本轮全部答对，无错题，章节学习已结束！请输出 enhance-lesson 可视化批改卡：展示 grading、stats（累计学习成绩）、progress（章节与全课程学习进度）及一键 continueAction（继续下一章）。'
            : '请结合每道错题的严重程度决定是否补测：1) 若仅是单次计算错误、打字误触或笔误，设 severity:"minor", needsRemedial:false 免补测；若全部错题均免补测且无概念/公式问题，先调用 course_tutor(action="remedial_submit", waivedQuestionIds=[...]) 结束本章，再展示 stats、progress 与 continueAction。2) 若有概念不会、相似概念混淆或公式不会，设 severity:"severe", needsRemedial:true，在本卡下方 quiz 中出新题补测；此时章节尚未结束，严禁输出 stats、progress 与 continueAction，也不要让学员重做原卷错题。',
        },
        next: chapterCompleted
          ? (next ? { chapter: chapterMeta(next), action: '先调用 next 推进，再用 lesson 获取新章节' } : { chapter: null, action: '全课程已通过，可按掌握度与错题本复习' })
          : { chapter: null, action: '请用可视化 enhance-lesson 批改卡输出：1) grading 打分总览；2) mistakes[] 错题原题重现、讲解、必要 visual 图解、易错点 pitfall 与严重程度分级；3) 针对核心概念/公式错题在 quiz 中出新题补测（严禁此时输出 stats、progress 与 continueAction）。学员答完补测后调用 remedial_submit。' },
        memoryUpdatedNote: '真实作答已写入 memory/state.json 与六份 Markdown；下次回复前遵守提示词，不要手改掌握度。' };
    });
  }

  /**
   * 记录补测（或轻微笔误免补测结章）结果：
   * - 补测答对的对应原题直接记为通过（补测过了就算过了，不再要求学员重做原卷错题）；
   * - 补测仍错时按严重程度决定是否继续出新题补测（计算/打字误触/笔误免继续补测；概念/公式不会须出新题，绝不复用原题或上一轮一模一样的题）；
   * - 仅当本章再无待解决错题且无需继续补测（chapterCompleted === true）时，才标记章节通过并返回 cumulativeStats 与 chaptersProgress。
   */
  async submitRemedial({ chapterId, items = [], waivedQuestionIds = [] } = {}) {
    return this.serialize(async () => {
      const manifest = await this.manifest();
      const state = await this.loadState(manifest);
      const ch = chapterId ? manifest.chapters.find(c => c.id === chapterId) : manifest.chapters.find(c => c.id === state.currentId) ?? manifest.chapters[0];
      if (!ch) throw new TutorError('UNKNOWN_CHAPTER', `没有找到章节 ${chapterId ?? ''}。`);
      if (!Array.isArray(items)) throw new TutorError('INVALID_REMEDIAL', 'items 必须是补测题结果数组。');
      if (!Array.isArray(waivedQuestionIds)) throw new TutorError('INVALID_REMEDIAL', 'waivedQuestionIds 必须是题号数组。');
      if (!items.length && !waivedQuestionIds.length) {
        throw new TutorError('INVALID_REMEDIAL', '请至少提供 items（补测题作答与判分结果）或 waivedQuestionIds（确认为轻微笔误/计算失误免补测的原题号）。');
      }

      const bank = await this.loadQuestions(ch);
      const bankIds = new Set(bank.questions.map(q => q.id));
      const full = await this.withSummaries(manifest, new Map([[ch.id, bank]]));
      const now = this.now();
      const saved = state.chapters[ch.id] ?? (state.chapters[ch.id] = { firstStartedAt: now, lastStudiedAt: now, lessonReads: 0, passedAt: null, attempts: [], remedialAttempts: [] });
      saved.remedialAttempts ??= [];
      saved.firstStartedAt ??= now;
      saved.lastStudiedAt = now;

      // 收集本章已出过的题干（原题库 + 历史补测题），用于检测是否重复出了一模一样的题。
      const priorPromptMap = new Map();
      for (const q of bank.questions) {
        const key = canonicalPromptKey(q.prompt);
        if (key) priorPromptMap.set(key, q.prompt);
      }
      for (const prevRem of saved.remedialAttempts) {
        for (const prevItem of prevRem.items || []) {
          const key = canonicalPromptKey(prevItem.prompt);
          if (key) priorPromptMap.set(key, prevItem.prompt);
        }
      }

      const round = saved.remedialAttempts.length + 1;
      const normalizedWaived = [...new Set(waivedQuestionIds.map(id => String(id ?? '').trim()).filter(Boolean))];
      const invalidWaived = normalizedWaived.filter(id => !bankIds.has(id));
      if (invalidWaived.length) {
        throw new TutorError('INVALID_REMEDIAL', `本章没有这些题号：${invalidWaived.join('、')}`);
      }

      const normalizedItems = [];
      const repeatedPrompts = [];
      for (let i = 0; i < items.length; i++) {
        const raw = items[i];
        if (!raw || typeof raw !== 'object') throw new TutorError('INVALID_REMEDIAL', `items[${i}] 必须是对象。`);
        if (typeof raw.correct !== 'boolean') throw new TutorError('INVALID_REMEDIAL', `items[${i}].correct 必须是布尔值。`);
        const prompt = String(raw.prompt ?? '').trim();
        if (!prompt) throw new TutorError('INVALID_REMEDIAL', `items[${i}].prompt 不能为空。`);
        const id = String(raw.id || `${ch.id}-remedial-r${round}-q${i + 1}`).trim();
        const targetQuestionIds = Array.isArray(raw.targetQuestionIds)
          ? [...new Set(raw.targetQuestionIds.map(x => String(x ?? '').trim()).filter(Boolean))]
          : [];
        const invalidTargets = targetQuestionIds.filter(tid => !bankIds.has(tid));
        if (invalidTargets.length) {
          throw new TutorError('INVALID_REMEDIAL', `items[${i}].targetQuestionIds 包含不属于本章的题号：${invalidTargets.join('、')}`);
        }
        const promptKey = canonicalPromptKey(prompt);
        if (promptKey && priorPromptMap.has(promptKey)) {
          repeatedPrompts.push({ id, prompt, matchedPreviousPrompt: priorPromptMap.get(promptKey) });
        }
        if (promptKey) priorPromptMap.set(promptKey, prompt);

        let cause = null;
        let causeLabel = null;
        let severity = null;
        let severityLabel = null;
        let needsRemedial = false;
        let remediation = '';
        if (!raw.correct) {
          cause = raw.cause && ERROR_CAUSE_IDS.includes(raw.cause) ? raw.cause : 'concept_gap';
          const info = causeInfo(cause);
          causeLabel = info.label;
          if (typeof raw.needsRemedial === 'boolean') {
            needsRemedial = raw.needsRemedial;
            severity = ERROR_SEVERITIES.includes(raw.severity) ? raw.severity : (needsRemedial ? 'severe' : 'minor');
          } else if (ERROR_SEVERITIES.includes(raw.severity)) {
            severity = raw.severity;
            needsRemedial = severity === 'severe';
          } else {
            const evalRes = evaluateRemedialNeed(cause, { repeated: false, wrongCount: 1 });
            severity = evalRes.severity;
            needsRemedial = evalRes.needsRemedial;
          }
          severityLabel = severity === 'severe'
            ? '核心薄弱 · 需新题补测'
            : severity === 'minor'
              ? '轻微失误 · 免继续补测'
              : (needsRemedial ? '反复出错 · 需新题补测' : '审题/边界 · 巩固');
          remediation = String(raw.remediation || info.remediation).trim().slice(0, 800);
        }

        normalizedItems.push({
          id,
          prompt,
          targetQuestionIds,
          correct: raw.correct,
          yourAnswer: raw.yourAnswer ?? null,
          correctAnswer: raw.correctAnswer ?? null,
          cause,
          causeLabel,
          severity,
          severityLabel,
          needsRemedial,
          remediation,
          knowledgePoints: Array.isArray(raw.knowledgePoints) ? raw.knowledgePoints.map(k => String(k || '').trim()).filter(Boolean).slice(0, 8) : [],
          evidence: String(raw.evidence || '').trim().slice(0, 800),
        });
      }

      const clearedQuestionIds = new Set();
      const stillFailingTargetIds = new Set();
      for (const item of normalizedItems) {
        if (!item.correct && item.needsRemedial) {
          for (const tid of item.targetQuestionIds) stillFailingTargetIds.add(tid);
        }
      }

      const markCleared = (qid, clearedBy, note) => {
        const entry = state.questions[qid];
        if (!entry) return;
        if (!entry.lastCorrect) {
          entry.lastCorrect = true;
          entry.clearedBy = clearedBy;
          entry.clearedAt = now;
          entry.lastAt = now;
          clearedQuestionIds.add(qid);
        }
        const diag = state.diagnoses[qid];
        if (diag) {
          diag.reviewHistory = [...(diag.reviewHistory || []), { at: now, correct: clearedBy === 'remedial', note }].slice(-20);
          if (clearedBy === 'waived_minor') {
            diag.severity = 'minor';
            diag.needsRemedial = false;
          }
          diag.updatedAt = now;
          for (const kpName of diag.knowledgePoints || []) {
            const kp = state.knowledgePoints[kpName];
            if (kp) {
              if (clearedBy === 'remedial') {
                kp.correctCount = (kp.correctCount || 0) + 1;
                kp.status = kp.correctCount >= Math.max(1, kp.wrongCount) ? 'mastered' : 'improving';
              } else if (kp.status === 'uncertain') {
                kp.status = 'mastered';
              }
              kp.updatedAt = now;
            }
          }
        }
      };

      // 1. 显式免补测的轻微笔误/计算失误原题
      for (const qid of normalizedWaived) {
        if (!stillFailingTargetIds.has(qid)) {
          markCleared(qid, 'waived_minor', '轻微计算/打字/笔误，免补测通过');
        }
      }

      // 2. 处理每道补测题对原题掌握与错因记录的更新
      for (const item of normalizedItems) {
        if (item.correct) {
          for (const tid of item.targetQuestionIds) {
            if (!stillFailingTargetIds.has(tid)) {
              markCleared(tid, 'remedial', `补测（第 ${round} 轮）答对通过`);
            }
          }
        } else if (!item.needsRemedial) {
          // 补测中的轻微计算/打字/笔误：概念已掌握，免继续补测
          for (const tid of item.targetQuestionIds) {
            if (!stillFailingTargetIds.has(tid)) {
              markCleared(tid, 'waived_minor', `补测（第 ${round} 轮）仅轻微计算/笔误，免继续补测`);
            }
          }
        } else {
          // 补测仍存在概念/公式薄弱：保持未通过并更新诊断与知识点状态
          for (const tid of item.targetQuestionIds) {
            const existingDiag = state.diagnoses[tid];
            const kps = item.knowledgePoints.length
              ? item.knowledgePoints
              : (existingDiag?.knowledgePoints?.length ? existingDiag.knowledgePoints : [ch.title]);
            const nextDiag = normalizeDiagnosisRecord({
              ...(existingDiag || {}),
              questionId: tid,
              chapterId: ch.id,
              knowledgePoints: kps,
              cause: item.cause,
              severity: item.severity,
              needsRemedial: true,
              evidence: item.evidence || existingDiag?.evidence || `补测第 ${round} 轮仍出错`,
              confidence: 'high',
              certainty: 'confirmed',
              remediation: item.remediation || existingDiag?.remediation,
              reviewHistory: [...(existingDiag?.reviewHistory || []), { at: now, correct: false, note: `补测第 ${round} 轮仍错：${item.causeLabel}` }],
              updatedAt: now,
            }, now);
            state.diagnoses[tid] = nextDiag;
            for (const kpName of nextDiag.knowledgePoints) {
              const prevKp = state.knowledgePoints[kpName] || {
                name: kpName, correctCount: 0, wrongCount: 0, repeatedErrorCount: 0,
                lastCause: null, status: 'weak', confidence: 'high', updatedAt: null,
              };
              prevKp.wrongCount += 1;
              prevKp.repeatedErrorCount += 1;
              prevKp.lastCause = item.cause;
              prevKp.status = 'weak';
              prevKp.confidence = 'high';
              prevKp.updatedAt = now;
              state.knowledgePoints[kpName] = prevKp;
            }
          }
        }
      }

      const stillNeedsRemedialItems = normalizedItems.filter(it => !it.correct && it.needsRemedial);

      // 3. 若本轮补测全部通过（或剩余均为免补测轻微笔误）且本轮包含补测题，
      // 自动清零本章剩余待补测原题（即使调用方未逐一列全 targetQuestionIds），确保「补测过了就算过了」。
      if (stillNeedsRemedialItems.length === 0 && normalizedItems.length > 0) {
        const allItemsCorrect = normalizedItems.every(it => it.correct);
        for (const q of bank.questions) {
          const entry = state.questions[q.id];
          if (entry && !entry.lastCorrect) {
            markCleared(
              q.id,
              allItemsCorrect ? 'remedial' : 'waived_minor',
              allItemsCorrect ? `补测（第 ${round} 轮）全部通过，本章错题已清零` : `补测（第 ${round} 轮）无核心概念问题，本章错题已清零`,
            );
          }
        }
      }

      const correct = normalizedItems.filter(it => it.correct).length;
      const total = normalizedItems.length;
      const roundPassed = stillNeedsRemedialItems.length === 0;
      const preSummary = summarize(full, state);
      const chStat = preSummary.chapters.find(c => c.id === ch.id);
      const chapterCompleted = roundPassed && chStat?.status === 'passed';

      if (chapterCompleted) saved.passedAt ??= now;
      saved.remedialAttempts.push({
        at: now,
        round,
        correct,
        total,
        passed: roundPassed,
        chapterCompleted,
        waivedQuestionIds: normalizedWaived,
        items: normalizedItems.map(({ id, prompt, targetQuestionIds, correct: ok, yourAnswer, correctAnswer, cause, severity, needsRemedial }) => ({
          id, prompt, targetQuestionIds, correct: ok, yourAnswer, correctAnswer, cause, severity, needsRemedial,
        })),
      });
      state.currentId = ch.id;
      state.createdAt ??= now;
      await this.save(full, state, now);

      const summary = summarize(full, state);
      const next = chapterCompleted ? nextUnfinished(manifest, summary) : null;
      const remainingWrongQuestionIds = bank.questions
        .filter(q => state.questions[q.id] && !state.questions[q.id].lastCorrect)
        .map(q => q.id);

      const completionPayload = chapterCompleted
        ? buildCompletionStats(manifest, state, summary, ch.id, { roundNewMistakes: total - correct })
        : null;

      return {
        chapterId: ch.id,
        chapterTitle: ch.title,
        round,
        score: total > 0 ? { correct, total, percent: Math.round((correct / total) * 1000) / 10 } : null,
        passed: roundPassed,
        chapterCompleted,
        showStatsAndProgress: chapterCompleted,
        ...(chapterCompleted ? {} : { statsDeferred: true, statsDeferredReason: '本次补测仍有未解决的核心错题，章节尚未结束；此时禁止输出累计正确率统计（stats）与章节学习进度（progress），请讲完后出全新变式题继续补测。' }),
        items: normalizedItems,
        clearedQuestionIds: [...clearedQuestionIds],
        remainingWrongQuestionIds,
        needsNewRemedial: stillNeedsRemedialItems.length > 0,
        ...(repeatedPrompts.length ? { repeatedPrompts, repeatedPromptsWarning: '检测到补测题与原题库或历史补测题完全一致；下次补测必须出全新的变式题，禁止复用一模一样的题目。' } : {}),
        ...(stillNeedsRemedialItems.length > 0 ? { doNotRepeatPrompts: [...priorPromptMap.values()].slice(-20) } : {}),
        memoryUpdated: this.memoryMeta().files,
        ...(chapterCompleted ? {
          progress: { ...summary.totals, passedChapters: summary.chapters.filter(c => c.status === 'passed').length, chapterCount: manifest.chapters.length },
          cumulativeStats: completionPayload.cumulativeStats,
          chaptersProgress: completionPayload.chaptersProgress,
        } : {}),
        next: chapterCompleted
          ? (next
            ? { chapter: chapterMeta(next), action: '本章补测已全部通过、无新问题，章节学习正式结束！严禁再让学员重做原卷错题。请输出 enhance-lesson 可视化批改卡：先用 grading（isRemedial:true）给本次补测可视化打分，再展示 stats（累计学习成绩）、progress（章节与全课程学习进度）和一键 continueAction（进入下一章）。' }
            : { chapter: null, action: '本章补测通过且全课程均已掌握！严禁再让学员重做原卷错题。请输出 enhance-lesson 可视化批改卡：展示 grading、stats、progress 及结课/复习建议。' })
          : { chapter: null, action: '本次补测仍有核心错题需要继续巩固，章节尚未结束。请输出 enhance-lesson 可视化批改卡：1) 先用 grading（isRemedial:true）可视化打分；2) 用 mistakes[] 完整重现错题原题、讲解、配图能更好理解时必须使用 visual 图解、分析易错点 pitfall，并标明严重程度；3) 在 quiz 中出全新的变式补测题（绝不使用与原题或上一轮一模一样的题目）；4) 严禁此时输出 stats、progress 与 continueAction。' },
      };
    });
  }

  async next({archive=true} = {}) {
    return this.serialize(async () => {
      const manifest = await this.manifest();
      const state = await this.loadState(manifest);
      const current = state.currentId ?? manifest.chapters[0].id;
      const idx = manifest.chapters.findIndex(c => c.id === current);
      if (idx < 0) throw new TutorError('UNKNOWN_CHAPTER', `当前章节 ${current} 已不在课程清单中。`);
      const full = await this.withSummaries(manifest);
      const summary = summarize(full, state);
      const progress = summary.chapters.find(c => c.id === current);
      if (progress?.status !== 'passed') throw new TutorError('CHAPTER_NOT_PASSED', `第 ${manifest.chapters[idx].number} 章当前还没有全部答对，先完成本章订正与重测。`);
      const nextChapter = nextUnfinished(manifest, summary);
      if (!nextChapter) return { done: true, message: '整个课程已通过；可以按错题本与掌握度复习。', currentId: current };
      const now = this.now();
      if (archive && state.chapters[current]) {
        // Store references to the existing records in the same atomic state write.
        const chapter = full.chapters[idx];
        state.chapters[current].archive = {
          courseId:manifest.id, chapterId:current, title:chapter.title, at:now,
          nextId:nextChapter.id, mastery:progress.masteryPercent,
          completed:summary.chapters.filter(c=>c.status==='passed').map(c=>c.id),
          questionIds:chapter.questionSummaries.map(q=>q.id),
          objectives:chapter.objectives ?? [],
          review:Object.values(state.diagnoses).filter(d=>d.chapterId===current).map(d=>({
            questionId:d.questionId, cause:d.cause, knowledgePoints:d.knowledgePoints,
          })),
          corrected:summary.corrected.filter(q=>q.chapterId===current).map(q=>q.questionId),
          openQuestions:state.learnerQuestions.filter(q=>q.chapterId===current && q.status==='open').map(q=>q.id),
          notes:state.teachingNotes.filter(n=>n.chapterId===current).map(n=>n.id),
          sources:[chapter.file,chapter.questionFile].filter(Boolean),
        };
      }
      state.currentId = nextChapter.id;
      await this.save(full, state, now);
      return { done: false, previousId: current, currentId: nextChapter.id, chapter: chapterMeta(nextChapter), nextStep: '调用 lesson 获取当前新章；不要擅自跳到后面的章节。', memoryUpdated: this.memoryMeta().files };
    });
  }

  /** 保存或更新错因诊断与知识点掌握度（支持学员确认或纠正导师推断；单次粗心不直接标记为长期知识薄弱）。 */
  async diagnose({ questionId, chapterId, knowledgePoints, cause, severity, needsRemedial, evidence, confidence, certainty, userConfirmed, remediation, reviewNote, reviewCorrect } = {}) {
    const qid = String(questionId ?? '').trim();
    if (!qid) throw new TutorError('INVALID_DIAGNOSIS', '请指定 questionId。');
    if (cause && !ERROR_CAUSE_IDS.includes(cause)) {
      throw new TutorError('INVALID_DIAGNOSIS', `未知错因类型 ${cause}；允许值：${ERROR_CAUSE_IDS.join('、')}。`);
    }
    if (severity && !ERROR_SEVERITIES.includes(severity)) {
      throw new TutorError('INVALID_DIAGNOSIS', `未知严重程度 ${severity}；允许值：${ERROR_SEVERITIES.join('、')}。`);
    }
    return this.serialize(async () => {
      const manifest = await this.manifest();
      const full = await this.withSummaries(manifest);
      const state = await this.loadState(manifest);
      const now = this.now();
      let foundChapter = null;
      let foundQuestion = null;
      for (const ch of full.chapters) {
        const hit = (ch.questionSummaries || []).find((q) => q.id === qid);
        if (hit) { foundChapter = ch; foundQuestion = hit; break; }
      }
      if (!foundQuestion) throw new TutorError('UNKNOWN_QUESTION', `课程题库中未找到题目 ${qid}。`);
      const existing = state.diagnoses[qid] || null;
      const qState = state.questions[qid] || null;
      const nextReview = [...(existing?.reviewHistory || [])];
      if (typeof reviewCorrect === 'boolean' || (typeof reviewNote === 'string' && reviewNote.trim())) {
        nextReview.push({ at: now, correct: reviewCorrect === true, note: String(reviewNote || '').trim().slice(0, 300) });
      }
      const kps = Array.isArray(knowledgePoints) && knowledgePoints.length
        ? knowledgePoints
        : (existing?.knowledgePoints?.length ? existing.knowledgePoints : [foundChapter.title]);
      const resolvedCause = cause || existing?.cause || 'insufficient_evidence';
      const record = normalizeDiagnosisRecord({
        questionId: qid,
        chapterId: chapterId || foundChapter.id,
        knowledgePoints: kps,
        userAnswer: existing?.userAnswer ?? (qState?.lastWrongAnswer != null ? describeAnswer(foundQuestion, qState.lastWrongAnswer) : null),
        correctAnswer: describeAnswer(foundQuestion, foundQuestion.answer),
        cause: resolvedCause,
        severity: severity ?? existing?.severity,
        needsRemedial: typeof needsRemedial === 'boolean' ? needsRemedial : existing?.needsRemedial,
        evidence: evidence !== undefined ? evidence : (existing?.evidence || ''),
        confidence: confidence || existing?.confidence || (userConfirmed ? 'high' : 'low'),
        certainty: certainty || (userConfirmed ? 'confirmed' : (existing?.certainty || 'hypothesis')),
        userConfirmed: typeof userConfirmed === 'boolean' ? userConfirmed : (existing?.userConfirmed || false),
        remediation: remediation !== undefined ? remediation : (existing?.remediation || causeInfo(resolvedCause).remediation),
        reviewHistory: nextReview,
        updatedAt: now,
      }, now);
      state.diagnoses[qid] = record;

      // 更新知识点掌握度：单次粗心/输入笔误不直接记为长期知识薄弱；同知识点多次犯相似错则提高薄弱置信度。
      const carelessOnly = resolvedCause === 'calculation_error' || resolvedCause === 'typo_or_input_error';
      for (const kpName of record.knowledgePoints) {
        const prevKp = state.knowledgePoints[kpName] || {
          name: kpName, correctCount: 0, wrongCount: 0, repeatedErrorCount: 0,
          lastCause: null, status: 'uncertain', confidence: 'low', updatedAt: null,
        };
        if (reviewCorrect === true) {
          prevKp.correctCount += 1;
          prevKp.status = prevKp.correctCount >= Math.max(1, prevKp.wrongCount) ? 'mastered' : 'improving';
          prevKp.confidence = prevKp.correctCount >= 2 ? 'high' : 'medium';
        } else {
          if (!existing) prevKp.wrongCount += 1;
          if (prevKp.lastCause === resolvedCause || prevKp.wrongCount >= 2) prevKp.repeatedErrorCount += 1;
          prevKp.lastCause = resolvedCause;
          if (carelessOnly && prevKp.wrongCount <= 1) {
            prevKp.status = 'uncertain';
            prevKp.confidence = 'low';
          } else if (prevKp.repeatedErrorCount >= 1 || (record.userConfirmed && !carelessOnly)) {
            prevKp.status = 'weak';
            prevKp.confidence = prevKp.repeatedErrorCount >= 2 || record.userConfirmed ? 'high' : 'medium';
          } else {
            prevKp.status = 'uncertain';
            prevKp.confidence = record.confidence;
          }
        }
        prevKp.updatedAt = now;
        state.knowledgePoints[kpName] = prevKp;
      }

      await this.save(full, state, now);
      return {
        saved: true,
        diagnosis: record,
        knowledgePoints: record.knowledgePoints.map((k) => state.knowledgePoints[k]),
        memoryUpdated: this.memoryMeta().files,
      };
    });
  }

  async ingestMaterials({ paths, ocr = 'auto', ocrConfig = null } = {}) {
    if (!Array.isArray(paths) || !paths.length) throw new TutorError('INVALID_MATERIALS', 'paths 必须是非空文件路径数组。');
    return this.serialize(async () => {
      const manifest = await this.manifest({ allowEmpty: true });
      const state = await this.loadState(manifest);
      manifest.materials ??= [];
      const full = await this.withSummaries(manifest);
      const now = this.now();
      const added = [];
      const rejected = [];
      await fs.mkdir(path.join(this.contentDir, 'materials'), { recursive: true });
      for (let i = 0; i < paths.length; i++) {
        const input = paths[i];
        const ext = path.extname(String(input)).toLowerCase();
        const kind = MATERIAL_KINDS[ext];
        if (!kind) { rejected.push({ path: input, reason: `暂不支持 ${ext || '无扩展名'}；支持 Markdown、TXT、PPTX 与 PNG/JPG/WebP/GIF。` }); continue; }
        try {
          const stat = await fs.stat(input);
          if (!stat.isFile()) throw new Error('不是普通文件');
          const assetId = `mat-${Date.now()}-${i + 1}`;
          const sourceName = path.basename(input);
          const stem = path.basename(input, path.extname(input));
          let ocrStats, title = stem, markdown = null, targetRel, chars = null, originalImages = [], skippedImages = [];
          if (kind === 'image') {
            targetRel = `materials/${assetId}-${safeName(stem)}${ext}`;
            await fs.copyFile(input, inside(this.contentDir, targetRel));
          } else if (kind === 'pptx') {
            const buffer = await fs.readFile(input);
            const { slides } = parsePptx(buffer);
            const extracted = extractPptxImages(buffer);
            const effectiveOcr = ocrConfig && typeof ocrConfig === 'object'
              ? { ...ocrConfig, strategy: ocr || ocrConfig.strategy || 'auto' }
              : ocr;
            ocrStats = await supplementSlides(slides, extracted.images, effectiveOcr);
            markdown = buildMarkdown({ title: stem, slides, sourceName, generatedAt: now });
            skippedImages = extracted.skipped;
            if (extracted.images.length) {
              const dirRel = `materials/${assetId}-${safeName(stem)}-images`;
              await fs.mkdir(inside(this.contentDir, dirRel), { recursive: true });
              for (let j = 0; j < extracted.images.length; j++) {
                const img = extracted.images[j];
                const name = `slide-${String(img.slide).padStart(2, '0')}-${String(j + 1).padStart(2, '0')}-${safeName(img.name)}`;
                const rel = `${dirRel}/${name}`;
                await fs.writeFile(inside(this.contentDir, rel), img.data);
                originalImages.push({ slide: img.slide, file: rel, name: img.name, bytes: img.data.length });
              }
              const imageLines = ['', '', '## 原始嵌入图像索引', '', '以下是从本 PPTX 原样解包的位图（不是渲染截图）；按页与讲义对应。默认先读上述 Markdown 转换稿，只有内容不够详实或图片/图表描述不清晰时，才按需用 `read_image` 查看对应原图。', ''];
              for (const img of originalImages) imageLines.push(`- 第 ${img.slide} 页 · ${img.file.split('/').at(-1)}（${img.bytes} 字节）`);
              if (skippedImages.length) imageLines.push('', `另有 ${skippedImages.length} 个非 PNG/JPEG/GIF/WebP 图像关系未解包（例如 EMF/WMF/SVG）。`);
              imageLines.push('');
              markdown += imageLines.join('\n');
            }
            chars = markdown.replace(/\s/g, '').length;
            targetRel = `materials/${assetId}-${safeName(stem)}.md`;
            await writeText(inside(this.contentDir, targetRel), markdown);
          } else {
            const raw = await fs.readFile(input, 'utf8');
            markdown = kind === 'markdown' ? raw : `# ${stem}\n\n${raw}\n`;
            chars = markdown.replace(/\s/g, '').length;
            targetRel = `materials/${assetId}-${safeName(stem)}.md`;
            await writeText(inside(this.contentDir, targetRel), markdown);
          }
          const entry = { id: assetId, title, kind, sourceName, sourcePath: path.resolve(input), file: targetRel, chars, ingestedAt: now };
          if (kind === 'pptx') { entry.ocr = ocrStats; entry.images = originalImages; entry.skippedImages = skippedImages; }
          manifest.materials.push(entry);
          added.push({ ...entry, file: inside(this.contentDir, targetRel), images: originalImages.map(img => ({ ...img, file: inside(this.contentDir, img.file) })),
            nextStep: kind === 'image' ? '用 read_image 查看这张图，再向用户解释；需要长期纳入课程时，用 save_chapter 把原图路径挂到对应章节 figures。'
              : kind === 'pptx' ? (originalImages.length ? '按要求先用 read 读取并基于返回的 Markdown 转换稿讲解；只有转换稿不够详实、图片/图表描述不清晰，或用户明确要求核对原图时，才按页对 images 中对应的原始图片调用 read_image，不要跳过 Markdown 或一次读完所有图片。' : '用 read 读取返回的 Markdown 全文并基于文字稿讲解；此 PPTX 未含可直接查看的原始位图，若描述不清晰要如实告知用户。')
                : '用 read 读取返回的 Markdown 全文并提炼要点；若要长期纳入课程，再用 save_chapter 生成讲义与题目。' });
        } catch (error) {
          rejected.push({ path: input, reason: error.message });
        }
      }
      if (added.length) {
        await writeText(path.join(this.contentDir, 'course.json'), JSON.stringify(manifest, null, 2) + '\n');
        const index = ['# 补充资料索引', '', `更新：${now}`, '', '| 标题 | 类型 | 文件 | 字数 | 来源 |', '|---|---|---|---:|---|',
          ...(manifest.materials ?? []).map(m => `| ${m.title} | ${m.kind} | ${m.file} | ${m.chars ?? '—'} | ${m.sourceName} |`), ''];
        await writeText(path.join(this.contentDir, 'materials', 'INDEX.md'), index.join('\n'));
        await writeText(path.join(this.memoryDir, 'materials.md'), ['# 已吸收资料', '', ...(manifest.materials ?? []).map(m => `- ${m.ingestedAt}｜${m.title}｜${m.kind}｜${inside(this.contentDir, m.file)}`)].join('\n') + '\n');
        await this.save(full, state, now);
      }
      return { ...(added.length ? { knowledge: await this.indexUpdate(manifest) } : {}), added, rejected, count: manifest.materials.length, index: path.join(this.contentDir, 'materials', 'INDEX.md'), memoryUpdated: this.memoryMeta().files };
    });
  }

  async saveChapter({ chapter, questions } = {}) {
    if (!chapter || typeof chapter !== 'object') throw new TutorError('INVALID_CHAPTER', 'chapter 对象不能为空。');
    const id = String(chapter.id ?? '').trim();
    if (id in Object.prototype || !/^[a-z0-9][a-z0-9_-]{1,31}$/.test(id)) throw new TutorError('INVALID_CHAPTER', 'chapter.id 必须是 2–32 位小写字母、数字、- 或 _。');
    const title = String(chapter.title ?? '').trim();
    const body = String(chapter.body ?? '').trim();
    if (!title || !body) throw new TutorError('INVALID_CHAPTER', 'chapter.title 与 chapter.body（完整 Markdown 讲义）必填。');
    return this.serialize(async () => {
      const manifest = await this.manifest({ allowEmpty: true });
      const existing = manifest.chapters.find(c => c.id === id);
      const existingBank = existing ? await this.loadQuestions(existing) : null;
      const replacingQuestions = questions !== undefined && questions !== null && !(Array.isArray(questions) && questions.length === 0);
      let normalized;
      if (!replacingQuestions && existing) {
        // 只更新讲义正文时沿用原题库与解析；需要改题时再显式提供完整 questions。
        normalized = existingBank.questions;
      } else {
        if (!Array.isArray(questions) || !questions.length) throw new TutorError('INVALID_CHAPTER', '新章节至少提供一道题；更新已有章节时若省略 questions 会保留原题库。每题含 id、type、prompt、answer、explanation。');
        normalized = questions.map((q, i) => {
          if (!q || typeof q !== 'object') throw new TutorError('INVALID_QUESTION', `第 ${i + 1} 题不是对象。`);
          const qid = String(q.id || `${id}-q${i + 1}`).trim();
          if (!['single', 'multiple', 'number', 'text'].includes(q.type)) throw new TutorError('INVALID_QUESTION', `${qid} 的 type 只能是 single、multiple、number 或 text。`);
          if (!String(q.prompt ?? '').trim() || !String(q.explanation ?? '').trim()) throw new TutorError('INVALID_QUESTION', `${qid} 缺少 prompt 或 explanation。`);
          const item = { id: qid, type: q.type, prompt: String(q.prompt).trim(), explanation: String(q.explanation).trim() };
          if (q.type === 'single' || q.type === 'multiple') {
            if (!Array.isArray(q.options) || q.options.length < 2 || q.options.some(o => !String(o ?? '').trim())) throw new TutorError('INVALID_QUESTION', `${qid} 至少需要两个非空 options。`);
            item.options = q.options.map(o => String(o).trim());
          }
          if (q.type === 'text') {
            const rawAnswers = Array.isArray(q.answer) ? q.answer : [q.answer];
            const cleanedAnswers = rawAnswers.map(a => String(a ?? '').trim()).filter(Boolean);
            if (!cleanedAnswers.length) throw new TutorError('INVALID_QUESTION', `${qid} 的 answer 必须是非空文本或文本数组。`);
            item.answer = Array.isArray(q.answer) ? cleanedAnswers : cleanedAnswers[0];
          } else {
            try {
              item.answer = normalizeAnswer({ ...item, options: item.options ?? [] }, q.answer);
              // 数字题保留原答案精度，便于理解；同时验证标答自身合法。
            } catch (error) { throw new TutorError('INVALID_QUESTION', `${qid} 的 answer 无效：${error.message}`); }
            if (q.type === 'number') {
              if (typeof q.answer !== 'number' || !Number.isFinite(q.answer)) throw new TutorError('INVALID_QUESTION', `${qid} 的 answer 必须是有限数字。`);
              item.answer = q.answer;
              const tol = Number(q.tolerance ?? 0.0001);
              if (!Number.isFinite(tol) || tol < 0) throw new TutorError('INVALID_QUESTION', `${qid} 的 tolerance 必须是非负有限数字。`);
              item.tolerance = tol;
            }
          }
          return item;
        });
        if (new Set(normalized.map(q => q.id)).size !== normalized.length) throw new TutorError('INVALID_QUESTION', '同一章的题号不能重复。');
      }
      const n = existing?.number ?? manifest.chapters.length + 1;
      const chapterFile = existing?.file ?? `chapters/${id}.md`;
      const questionFile = existing?.questionFile ?? `questions/${id}.json`;
      const fullBody = /^#\s/.test(body) ? `${body}\n` : `# 第 ${n} 章 · ${title}\n\n${body}\n`;
      const hint = chapter.hint !== undefined ? String(chapter.hint ?? '') : existingBank?.hint ?? '';
      let figures = existing?.figures ?? [];
      if (chapter.figures !== undefined) {
        if (!Array.isArray(chapter.figures)) throw new TutorError('INVALID_FIGURE', 'chapter.figures 必须是数组；每项为相对 content 目录的图片路径，或 { file, caption }。');
        figures = [];
        const allowed = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp']);
        for (let i = 0; i < chapter.figures.length; i++) {
          const raw = chapter.figures[i];
          const requested = typeof raw === 'string' ? raw : raw?.file;
          const rel = String(requested ?? '').trim();
          if (!rel) throw new TutorError('INVALID_FIGURE', `chapter.figures[${i}] 缺少图片路径。`);
          const absolute = inside(this.contentDir, rel);
          if (!allowed.has(path.extname(absolute).toLowerCase())) throw new TutorError('INVALID_FIGURE', `chapter.figures[${i}] 只能是 PNG、JPEG、GIF 或 WebP 图片；read_image 不能直接查看 ${path.extname(absolute) || '无扩展名'}。`);
          try {
            const stat = await fs.stat(absolute);
            if (!stat.isFile()) throw new Error('不是普通文件');
          } catch (error) { throw new TutorError('FIGURE_UNAVAILABLE', `chapter.figures[${i}] 图片读不到（${rel}）：${error.message}`); }
          figures.push({ file: path.relative(this.contentDir, absolute).split(path.sep).join('/'), caption: typeof raw === 'object' ? String(raw?.caption ?? '') : '' });
        }
      }
      const entry = { id, number: n, title, importance: String(chapter.importance ?? existing?.importance ?? '补充'),
        weightHint: Number.isFinite(chapter.weightHint) ? chapter.weightHint : existing?.weightHint ?? 5,
        minutes: Number.isFinite(chapter.minutes) ? chapter.minutes : existing?.minutes ?? 8,
        examFocus: Array.isArray(chapter.examFocus) ? chapter.examFocus.map(String) : existing?.examFocus ?? [],
        objectives: Array.isArray(chapter.objectives) ? chapter.objectives.map(String) : existing?.objectives ?? [],
        file: chapterFile, questionFile, figures };
      if (existing) Object.assign(existing, entry); else manifest.chapters.push(entry);
      // 校验全课题号和旧档案后再写入。
      const bank = { chapterId: id, hint, questions: normalized };
      const full = await this.withSummaries(manifest, new Map([[id, bank]]));
      const state = await this.loadState(manifest);
      await writeText(inside(this.contentDir, chapterFile), fullBody);
      await writeText(inside(this.contentDir, questionFile), JSON.stringify(bank, null, 2) + '\n');
      await writeText(path.join(this.contentDir, 'course.json'), JSON.stringify(manifest, null, 2) + '\n');
      let resetProgress = false;
      if (existing && replacingQuestions) {
        // 题目变了，旧的逐题正确率不再代表对新题目的掌握；保留学习时间与阅读次数。
        for (const q of normalized) delete state.questions[q.id];
        for (const q of existingBank?.questions ?? []) delete state.questions[q.id];
        if (state.chapters[id]) { state.chapters[id].passedAt = null; state.chapters[id].attempts = []; state.chapters[id].remedialAttempts = []; }
        resetProgress = true;
      }
      if (!state.currentId) state.currentId = manifest.chapters[0].id;
      await this.save(full, state, this.now());
      return { saved: true, knowledge: await this.indexUpdate(manifest), updated: Boolean(existing), resetProgress, chapter: { ...chapterMeta(entry), questionCount: normalized.length, figures: figures.map(f => ({ path: inside(this.contentDir, f.file), ref: f.file, url: '/course-studio/api/content/' + f.file.split('/').map(encodeURIComponent).join('/'), caption: f.caption })) }, questionsFile: inside(this.contentDir, questionFile), memoryUpdated: this.memoryMeta().files };
    });
  }
}
