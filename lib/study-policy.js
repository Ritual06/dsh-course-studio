// No model calls in classification. The adapter's reported effort IDs are authoritative.
export const TASKS = Object.freeze({
  simple:'low', lesson:'medium', summary:'medium', quiz:'medium',
  challenge:'high', proof:'high', code:'high', grading:'high', synthesis:'high',
});
export const PRESETS = Object.freeze({
  economy:[32,8,2], balanced:[64,16,4], fidelity:[128,32,8],
});
const integer = (v, fallback, min, max) => Number.isInteger(v) ? Math.min(max, Math.max(min,v)) : fallback;
export function studyPolicy(raw) {
  const p = raw && typeof raw === 'object' ? raw : {};
  const threshold = integer(p.threshold,64,8,2048);
  const retain = integer(p.retain,16,2,threshold-4);
  const out = {
    mode: ['host','custom',...Object.keys(PRESETS)].includes(p.mode) ? p.mode : 'balanced',
    threshold, retain, summaryK:integer(p.summaryK,4,1,Math.min(32,threshold-retain-2)),
    dynamic:p.dynamic !== false, archive:p.archive !== false, cards:p.cards !== false,
  };
  for (const [task,fallback] of Object.entries(TASKS)) {
    out[task] = ['follow','low','medium','high'].includes(p[task]) ? p[task] : fallback;
  }
  return out;
}

export function limits(p, window, reserved = 0) {
  if (p.mode === 'host' || !Number.isSafeInteger(window) || window < 8192) return null;
  const [t,r,s] = PRESETS[p.mode] ?? [p.threshold,p.retain,p.summaryK];
  const budget = window - Math.max(reserved || 0, Math.ceil(window * .12));
  const threshold = Math.floor(Math.min(t*1024,window*.72,budget*.82));
  if (threshold < 4096) return null;
  return {threshold, retain:Math.floor(Math.min(r*1024,threshold*.65)),
    summary:Math.floor(Math.min(s*1024,threshold*.25))};
}

export function classify(text, action) {
  if (['submit','remedial_submit','diagnose'].includes(action) || /判分|判卷|批改|答题卡|错因|订正|交卷|提交答案|补测答案/.test(text)) return 'grading';
  if (/出题|出.{0,6}题|生成.{0,6}题|设计.{0,6}题|练习题|测验|命题/.test(text))
    return /综合|难|复杂|进阶|压轴|跨章|算法|推导|代码|证明/.test(text) ? 'challenge' : 'quiz';
  if (/跨章|综合分析|联系.{0,10}章节|综合比较/.test(text)) return 'synthesis';
  if (/代码|程序|算法|复杂度|调试|编程|debug|python|c\+\+|代码块|~~~|```/i.test(text)) return 'code';
  if (/推导|证明|求解|计算|微分|积分|公式|推理|验算/.test(text)) return 'proof';
  if (/总结|概括|归纳|整理|提纲|摘要/.test(text)) return 'summary';
  if (action === 'lesson' || /讲解|讲讲|解释|原理|为什么|学习.{1,20}章/.test(text)) return 'lesson';
  if (['status','catalog','next','environment','preference'].includes(action) ||
      /^(好[的吧]?|确认|明白了?|是的?|开始(学习)?|继续(学习)?|下一[章节步]|收到|谢谢|可以|进度|查看进度)[。！!？?\s]*$/.test(text.trim())) return 'simple';
  return 'follow';
}

export function effort(p, text, action, info) {
  if (!p.dynamic) return;
  const explicit = text.match(/(?:使用|用|切换到|思考强度[为设为：: ]*)\s*(high|medium|low|高|中|低)(?:强度)?(?:思考|推理|档|模式|[，。 ,]|$)/i);
  const value = explicit?.[1]?.toLowerCase();
  const wanted = value ? ({高:'high',中:'medium',低:'low'}[value] ?? value) : p[classify(text,action)];
  if (!wanted || wanted === 'follow' || /跟随(模型|宿主)|保持当前思考/.test(text)) return;
  return info?.reasoning?.efforts?.find(x => x.id === wanted)?.id;
}

// Only compact a prefix ending at a complete turn. Leave the newest turn intact.
export function safeRange(session, measure, spec) {
  if (!spec || measure.totalTokens < spec.threshold) return;
  const { nodes } = measure;
  if (!nodes.length || nodes.length !== session.surface.nodes.length ||
      nodes.some((n,i)=>session.surface.nodes[i] !== n.seq)) return;
  const events = nodes.map(n=>session.eventAt(n.seq));
  const start = events[0].type === 'system/message' ? 1 : 0;
  let kept = 0;
  for (let i = nodes.length-1; i > start; --i) {
    kept += nodes[i].tokens;
    if (kept < spec.retain || events[i-1].type !== 'assistant/message') continue;
    if (events[i-1].data.message.content.some(b=>b.type==='tool-call')) continue;
    const turn = events[i-1].data.turn;
    if (turn == null || !['system/message','user/message'].includes(events[i].type)) continue;
    // A tool step can also be followed by a reminder in the same turn.
    const next = events.slice(i).find(e=>e.type === 'assistant/message');
    if (!next || next.data.turn === turn) continue;
    const removed = nodes.slice(start,i).reduce((n,x)=>n+x.tokens,0);
    if (removed < spec.summary*1.5) return;
    return {start:nodes[start].seq,end:nodes[i-1].seq};
  }
}

const NON_THINKING_EFFORTS = new Set(['off', 'none', 'disabled', '0']);

export function sideCompanionEffort(sideCfg, text, action, info) {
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
  if (wanted === 'low') return ['minimal', 'medium', 'high', 'xhigh'].find(id => ids.includes(id));
}
