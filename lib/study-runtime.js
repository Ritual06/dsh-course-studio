import { createHash } from 'node:crypto';
import { classify, effort, limits, safeRange, studyPolicy } from './study-policy.js';

export const isSideCompanionSession = (session) => Boolean(
  session && typeof session === 'object' && (session.origin === 'side' || session.header?.origin === 'side'),
);

export function stripMainCardMandate(system) {
  if (typeof system !== 'string' || !system.includes('## 教学与批改输出')) return system;
  return system.replace(/\r?\n## 教学与批改输出[\s\S]*?跳章后可能要回补，所有章当前通过才结课。/u, '');
}

const NON_THINKING_EFFORTS = new Set(['off', 'none', 'disabled', '0']);

function sideCompanionEffort(sideCfg, text, action, info) {
  const efforts = info?.reasoning?.efforts;
  if (!Array.isArray(efforts) || !efforts.length) return;
  const mode = sideCfg?.reasoningMode || 'auto';
  if (mode === 'follow') return;
  let wanted = mode;
  if (mode === 'auto') {
    const task = classify(text || '', action);
    wanted = (task === 'proof' || task === 'code' || task === 'synthesis') ? 'medium' : 'low';
  }
  const ids = efforts
    .map((x) => (typeof x === 'string' ? x : x?.id))
    .filter((id) => typeof id === 'string' && id && !NON_THINKING_EFFORTS.has(id.toLowerCase()));
  if (!ids.length) return;
  if (ids.includes(wanted)) return wanted;
  if (wanted === 'low') return ids[0];
}

const textOf = msg => (msg?.content ?? []).filter(b=>b.type === 'text').map(b=>b.text).join('\n');
const fences = msg => [...textOf(msg).matchAll(/^```enhance-lesson[ \t]*\r?\n([\s\S]*?)^```[ \t]*\r?$/gm)].map(m=>m[1]);
const cardId = (session, seq, index, raw) => seq+'-'+index+'-'+createHash('sha256')
  .update(JSON.stringify([session.id,seq,index,raw])).digest('hex').slice(0,16);

export function recallCard(session,id) {
  const m = /^(\d{1,10})-(\d{1,4})-[a-f0-9]{16}$/.exec(String(id));
  if (m && session && Number(m[1]) < session.seq) {
    const seq = Number(m[1]), index = Number(m[2]);
    const event = session.eventAt(seq);
    if (event?.type === 'assistant/message') {
      const raw = fences(event.data.message)[index];
      if (raw && cardId(session,seq,index,raw) === id) return {cardId:id,raw};
    }
  }
  return {error:'当前会话找不到此卡片，请核对摘要里的原卡编号。'};
}

function summaryGuide(session,range,spec,p) {
  const lines = [
    '学习交接摘要目标约 '+spec.summary+' tokens。保留章节、知识点、公式条件和关键数字、来源、学生纠正与偏好、开放问题、推导断点和后续计划。',
    '保留未提交题目及已填答案、判分和待订正状态，不能将未完成视为通过。已有摘要中的原卡编号须保留。',
  ];
  if (p.cards) {
    lines.push('历史教学卡只总结语义、关键数据、图形关系、例子与出处，不重复布局代码。保留下列原卡编号，后续可用 course_tutor(action=card,cardId=编号) 查原文。');
    const nodes = session.surface.nodes;
    for (const seq of nodes.slice(nodes.indexOf(range.start),nodes.indexOf(range.end)+1)) {
      const e = session.eventAt(seq);
      if (e.type !== 'assistant/message') continue;
      for (const [index,raw] of fences(e.data.message).entries()) {
        let title;
        try { title = JSON.parse(raw)?.title; } catch { /* still recoverable */ }
        lines.push(cardId(session,seq,index,raw)+' '+JSON.stringify(String(title||'讲义').slice(0,60)));
      }
    }
  }
  return lines.join('\n');
}

function lastAction(session,turn) {
  const nodes = session.surface.nodes;
  for (let i=nodes.length-1;i>=0;--i) {
    const e = session.eventAt(nodes[i]);
    if (e.type !== 'assistant/message') continue;
    if (e.data.turn !== turn) break;
    const call = e.data.message.content.findLast(b=>b.type==='tool-call' && b.name==='course_tutor');
    if (call) {
      try { return (typeof call.arguments==='string' ? JSON.parse(call.arguments) : call.arguments)?.action; }
      catch { return; }
    }
  }
}

// Scope both hooks to the exact turn signal. A shared provider, another session,
// a title generator and manual /compact must never inherit a learning decision.
export function createStudyRuntime(settings) {
  const turns = new WeakMap(), forwarded = new WeakSet(), cooldown = new WeakMap(), pendingBySession = new Map();
  const clearPending = (sessionId, entry) => {
    if (pendingBySession.get(sessionId) === entry) pendingBySession.delete(sessionId);
  };
  async function before({agent,turn,step,signal,modelSelection,messages}) {
    if (!signal || signal.aborted || !agent?.session || !modelSelection) return;
    const session = agent.session, {provider,model} = modelSelection;
    const llm = agent.ctx.get('llm');
    if (!llm?.resolveModelInfo || !llm.stream) return;
    const rawSettings = settings.get();
    const p = studyPolicy(rawSettings.study);
    const sideSession = isSideCompanionSession(session);
    const previous = turns.get(signal);
    const user = (messages??[]).filter(m=>m.role==='user' && m.source?.kind==='user').map(textOf).join('\n');
    const state = {session,llm,provider,model,sideSession,text:user || previous?.text || ''};
    turns.set(signal,state);
    pendingBySession.delete(session.id);
    if (!p.dynamic && !sideSession && (p.mode==='host' || step!==1)) return;
    const sameRoute = previous?.provider===provider && previous.model===model;
    const info = sameRoute && previous.info ? previous.info : await llm.resolveModelInfo(provider,model,signal);
    state.info = info;
    if (signal.aborted) return;
    if (sideSession) {
      state.effort = sideCompanionEffort(rawSettings.sideChatConfig, state.text, step===1 ? undefined : lastAction(session,turn), info);
    } else if (p.dynamic) {
      state.effort = effort(p,state.text,step===1 ? undefined : lastAction(session,turn),info);
    }
    if (state.effort || state.sideSession) {
      const entry = { state, signal, consumed: false };
      pendingBySession.set(session.id, entry);
      if (typeof signal.addEventListener === 'function') {
        signal.addEventListener('abort', () => clearPending(session.id, entry), { once: true });
      }
    }
    if (step!==1 || p.mode==='host' || !user || (cooldown.get(session)??0)>=turn) return;
    const header = session.requestHeader();
    if (header?.config.provider!==provider || header.config.model!==model) return;
    const spec = limits(p,info.context?.contextWindow,header.config.maxTokens ?? info.defaultMaxTokens);
    const engine = agent.ctx.get('compaction'), meter = agent.ctx.get('tokenMeter');
    if (!spec || !engine?.compactRegion || !meter?.measure) return;
    const measure = meter.measure(session);
    // Leave pressure/overflow handling to the host near its own safety limit.
    if (measure.totalTokens >= info.context.contextWindow*.8) return;
    const range = safeRange(session,measure,spec);
    if (!range || /答题卡|正在作答|交卷|提交答案|补测|订正|接着推导|继续推导|判分/.test(user)) return;
    const boundary = session.surface.nodes.indexOf(range.end);
    // Never discard the start of a still-open quiz or a pending correction.
    const nodes = session.surface.nodes;
    let open = false;
    for (let i=nodes.indexOf(range.start);i<nodes.length;++i) {
      const e = session.eventAt(nodes[i]);
      if (e.type==='assistant/message' && i<=boundary &&
          /enhance-quiz|["'](?:quiz|questions|remedial)["']\s*:|请.{0,8}作答/.test(textOf(e.data.message))) open=true;
      if (e.type==='tool/result' && open) {
        try {
          const result=JSON.parse(textOf(e.data.message));
          if (result.chapterId && result.chapterCompleted===true) open=false;
        } catch { /* unrelated tool */ }
      }
    }
    if (open) return;
    cooldown.set(session,turn+2);
    state.guide = summaryGuide(session,range,spec,p);
    try {
      await engine.compactRegion(range.start,range.end,agent,signal);
      cooldown.set(session,turn);
    } finally { delete state.guide; }
  }

  function stream(options,next) {
    if (!options || options.signal?.aborted || forwarded.has(options)) return next();
    let state = options.signal ? turns.get(options.signal) : undefined;
    if (state) {
      if (options.purpose == null) {
        const pending = pendingBySession.get(state.session.id);
        if (pending && pending.state === state) pending.consumed = true;
      }
    } else if (options.purpose == null && options.sessionId && options.tools?.some(t=>t.name==='course_tutor')) {
      const pending = pendingBySession.get(options.sessionId);
      if (pending && !pending.consumed && !pending.signal?.aborted &&
          pending.state.provider === options.provider && pending.state.model === options.model) {
        pending.consumed = true;
        state = pending.state;
      }
    }
    if (!state || options.sessionId!==state.session.id ||
        options.provider!==state.provider || options.model!==state.model) return next();
    let request;
    if (options.purpose==='compaction' && state.guide) {
      const last = options.messages.at(-1);
      if (last?.role!=='user' || last.content.at(-1)?.text===state.guide) return next();
      request = {...options,messages:[...options.messages.slice(0,-1),
        {...last,content:[...last.content,{type:'text',text:state.guide}]}]};
    } else if (options.purpose==null && options.tools?.some(t=>t.name==='course_tutor')) {
      const nextSystem = state.sideSession ? stripMainCardMandate(options.system) : options.system;
      const changeEffort = Boolean(state.effort && state.effort!==options.reasoningEffort);
      const changeSystem = nextSystem !== options.system;
      if (!changeEffort && !changeSystem) return next();
      request = {...options,...(changeEffort?{reasoningEffort:state.effort}:{}),...(changeSystem?{system:nextSystem}:{})};
    } else return next();



    // A prepared call locks the original selection. Dispatch its replacement
    // once through the public runtime, without invoking the original stream.
    forwarded.add(request);
    return state.llm.stream(request);
  }
  return {before,stream};
}


// Refer only to exact, still-visible search hits produced by this tool.
// The user can always request the full material, including after compaction.
export function reuseEvidence(result,session) {
  if (!session?.surface?.nodes || !result?.hits?.length) return result;
  const calls = new Set(), prior = new Map();
  for (const seq of session.surface.nodes.slice(-24)) {
    const e = session.eventAt(seq);
    if (e.type==='assistant/message') {
      for (const part of e.data.message.content) {
        if (part.type==='tool-call' && part.name==='course_tutor' && part.id) calls.add(part.id);
      }
    }
    if (e.type!=='tool/result' || !calls.has(e.data.message.toolCallId) || e.data.message.isError) continue;
    const content = textOf(e.data.message);
    if (!content.startsWith('{"hits":')) continue;
    try {
      const {hits} = JSON.parse(content);
      if (Array.isArray(hits)) for (const hit of hits) if (hit.text) prior.set(JSON.stringify(hit),seq);
    } catch { /* truncated tool result */ }
  }
  let reused = false;
  const hits = result.hits.map(hit=>{
    const seq = prior.get(JSON.stringify(hit));
    if (seq==null || hit.text.length < 240) return hit;
    reused = true;
    const {text,...ref}=hit;
    return {...ref,previousResult:seq};
  });
  return reused ? {...result,hits,reuse:'同来源、页码及分段的原文仍在近期工具结果中。需要重读时传 fullEvidence:true。'} : result;
}

export function mergeOverlap(result) {
  if (!result?.hits?.length) return result;
  const hits=[];
  for (const h of result.hits) {
    const prev = hits.at(-1);
    if (prev && h.sourceId===prev.sourceId && h.page===prev.page && h.deck===prev.deck &&
        h.heading===prev.heading && Number.isInteger(h.part) && h.part===(prev.lastPart??prev.part)+1 &&
        JSON.stringify(h.images)===JSON.stringify(prev.images) && JSON.stringify(h.evidence)===JSON.stringify(prev.evidence)) {
      let n=Math.min(prev.text.length,h.text.length,1024);
      while (n>=48 && !prev.text.endsWith(h.text.slice(0,n))) --n;
      if (n>=48) {
        hits[hits.length-1]={...prev,lastPart:h.part,text:prev.text+h.text.slice(n)};
        continue;
      }
    }
    hits.push(h);
  }
  return hits.length === result.hits.length ? result : {...result,hits,consumed:result.hits.length};
}
