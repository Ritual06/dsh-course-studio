// Pure classroom models. Inputs come from lesson JSON, never executable code.
const integer = (n,lo,hi) => Number.isInteger(n) && n >= lo && n <= hi;
const text = (v,n=64) => String(v??'').trim().slice(0,n);
const list = v => Array.isArray(v) ? v : [];
const unique = xs => new Set(xs).size === xs.length;
export const experimentTypes = ['experiment','simulation','state','scheduler','paging'];

export function normalizeExperiment(raw) {
  const {type} = raw;
  const base = {type,title:text(raw.title,100)||'交互推演',lead:text(raw.lead,240)};
  const invalid = lead => ({type:'invalid',title:base.title,lead});
  if(type==='scheduler') {
    const jobs = list(raw.processes).map(p=>({id:text(p?.id,12),arrival:p?.arrival,burst:p?.burst}));
    if(!jobs.length || jobs.length>8 || !unique(jobs.map(j=>j.id)) ||
       jobs.some(j=>!j.id || !integer(j.arrival,0,99) || !integer(j.burst,1,40)) ||
       !['RR','FCFS','SJF'].includes(raw.algorithm) || !integer(raw.quantum??2,1,40))
      return invalid('请检查调度算法、任务编号、到达时间与运行时长。');
    return {...base, jobs, algorithm:raw.algorithm, quantum:raw.quantum??2};
  }
  if(type==='paging') {
    const refs=list(raw.refs);
    if(!refs.length || refs.length>40 || !refs.every(n=>integer(n,0,999)) ||
      !integer(raw.frames,1,8) || !['FIFO','LRU','OPT'].includes(raw.algorithm))
      return invalid('请检查访问序列、页框数和置换算法。');
    return {...base,refs,frames:raw.frames,algorithm:raw.algorithm};
  }
  if(type==='experiment') {
    const controls=list(raw.controls).map(c=>({id:text(c?.id,12), label:text(c?.label,30)||text(c?.id),unit:text(c?.unit,12),
      min:c?.min,max:c?.max,value:c?.value,step:c?.step??1}));
    const outputs=list(raw.outputs).map(o=>({label:text(o?.label,40),unit:text(o?.unit,16),expr:text(o?.expr,161)}));
    if(!integer(controls.length,1,5)||!integer(outputs.length,1,5)|| !unique(controls.map(c=>c.id)) ||
       controls.some(c=>!/^[a-z]$/.test(c.id)||c.id==='e'|| ![c.min,c.max,c.value,c.step].every(Number.isFinite) ||
        c.value<c.min || c.value>c.max || !(c.max>c.min) || !(c.step>0 && c.step<=c.max-c.min) ||
        Math.abs((c.value-c.min)/c.step-Math.round((c.value-c.min)/c.step))>1e-6) ||
       outputs.some(o=>!o.label || !o.expr || o.expr.length>160))
      return invalid('请检查参数范围、变量名与计算式。');
    return {...base,controls,outputs};
  }
  const nodes=list(raw.nodes).map(n=>text(n,32));
  if(type==='state') {
    const transitions=list(raw.transitions).map(t=>({from:t?.from,to:t?.to,event:text(t?.event,42),why:text(t?.why,240)}));
    const valid=n=>integer(n,0,nodes.length-1);
    if(!integer(nodes.length,2,12)|| !nodes.every(Boolean)|| !unique(nodes)|| !valid(raw.start??0)||
       !integer(transitions.length,1,36)||transitions.some(t=>!valid(t.from)||!valid(t.to)||!t.event))
      return invalid('请检查状态和事件的起点、终点。');
    return {...base,nodes,transitions,start:raw.start??0};
  }
  const steps=list(raw.steps).map(s=>({label:text(s?.label,48),why:text(s?.why,300),math:text(s?.math,240),
    cells:list(s?.cells).map(v=>text(v,40)),active:list(s?.active),question:text(s?.question,120)}));
  if(!integer(steps.length,2,40)||steps.some(s=>!s.label || s.cells.length>20||s.active.some(i=>!integer(i,0,s.cells.length-1))))
    return invalid('逐步推演需要 2–40 个步骤，高亮下标必须对应当前格子。');
  return {...base,steps};
}

// Single CPU, no I/O or context-switch overhead. Stable ties by arrival and input order.
export function schedule(processes, algorithm, quantum) {
  if(!integer(quantum,1,40)) throw new Error('时间片无效');
  const jobs=processes.map(j=>({...j,left:j.burst})).sort((a,b)=>a.arrival-b.arrival);
  const ready=[],events=[],metrics=[];
  let clock=0,i=0;
  const enqueue=()=>{while(i<jobs.length && jobs[i].arrival<=clock) ready.push(jobs[i++]);};
  while(i<jobs.length || ready.length) {
    if(!ready.length) clock=Math.max(clock,jobs[i].arrival);
    enqueue();
    if(algorithm==='SJF') ready.sort((a,b)=>a.left-b.left || a.arrival-b.arrival);
    const queue=ready.map(j=>j.id);
    const j=ready.shift(), from=clock;
    const duration=algorithm==='RR'?Math.min(quantum,j.left):j.left;
    clock+=duration; j.left-=duration; enqueue();
    if(j.left) ready.push(j);
    else metrics.push({id:j.id,finish:clock,turn:clock-j.arrival,wait:clock-j.arrival-j.burst});
    events.push({from,to:clock,id:j.id,left:j.left,queue,next:ready.map(j=>j.id),completed:metrics.length});
  }
  return {events,metrics};
}

export function pageTrace(refs, algorithm, count) {
  if(!integer(count,1,8)) throw new Error('页框数无效');
  const cells=Array(count).fill(null),used=[],loaded=[];
  let faults=0;
  return refs.map((ref,i)=>{
    let slot=cells.indexOf(ref), victim=null;
    const hit=slot!==-1;
    if(!hit) {
      faults++;
      slot=cells.indexOf(null);
      if(slot===-1) {
        const ranks=cells.map((p,j)=>{
          if(algorithm==='FIFO') return loaded[j];
          if(algorithm==='LRU') return used[j];
          const next=refs.indexOf(p,i+1);
          return next===-1 ? -Infinity : -next;
        });
        slot=ranks.indexOf(Math.min(...ranks));
        victim=cells[slot];
      }
      cells[slot]=ref; loaded[slot]=i;
    }
    used[slot]=i;
    return {hit,ref,slot,victim,faults,cells:[...cells]};
  });
}

// React is provided by the DSH host. Shared player for derivations and computed traces.
export function createExperimentKit(React,{compile,rich,math,header}) {
  const {createElement:h,useState,useEffect,useMemo}=React;
  const button=(label,onClick,disabled=false,extra={})=>h('button',{type:'button',onClick,disabled,...extra},label);
  const select=(label,value,options,change)=>h('label',null,label,' ',h('select',{'aria-label':label,value,onChange:e=>change(e.target.value)},
    options.map(v=>h('option',{key:v,value:v},v))));
  const fmt=n=>Number.isFinite(n)?String(Number(n.toPrecision(7))):'无有效值';
  const cells=(items,active=[])=>h('div',{className:'csl-cells'},items.map((item,i)=>
    h('span',{key:i,className:active.includes(i)?'is-current':'','aria-current':active.includes(i)?'step':undefined},item??'—')));

  function Player({steps,draw,summary}) {
    const [at,setAt]=useState(0), [delay,setDelay]=useState('1×'), [play,setPlay]=useState(false);
    const [predict,setPredict]=useState(false), [open,reveal]=useState(false);
    const last=at===steps.length-1, step=steps[at];
    const hidden=predict&&!open;
    function jump(n){setPlay(false);reveal(false);setAt(n);}
    useEffect(()=>{
      if(!play || last || predict) return;
      const timer=setTimeout(()=>{if(at+2===steps.length)setPlay(false);setAt(at+1);},1800/parseFloat(delay));
      return ()=>clearTimeout(timer);
    },[at,play,delay,predict,last,steps.length]);
    return h('div',{className:'csl-player'},
      h('div',{className:'csl-exp-line'},
        h('strong',null,'第 '+(at+1)+' / '+steps.length+' 步'),
        h('label',null,h('input',{type:'checkbox',checked:predict,onChange:e=>{setPredict(e.target.checked);setPlay(false);reveal(false);}}),' 先预测')),
      h('progress',{value:at+1,max:steps.length,'aria-label':'推演进度'}),
      hidden ? h('div',{className:'csl-exp-answer'},
        h('p',null,step.question||'先想一想，这一步会发生什么变化？'),
        at>0 && steps[at-1].cells?.length ? cells(steps[at-1].cells):null,
        button('揭晓这一步',()=>reveal(true))) :
        h('div',{className:'csl-exp-answer','aria-live':'polite'},
          draw?.(at),
          step.cells?.length ? cells(step.cells,step.active):null,
          h('strong',null,step.label),
          step.math?h(math,{source:step.math,className:'csl-step-math'}):null,
          step.why?h('p',null,rich(step.why,'why')):null,
          last?summary:null),
      h('div',{className:'csl-exp-actions'},
        button('复位',()=>jump(0),at===0&&!play&&!open),
        button('上一步',()=>jump(at-1),at===0),
        button(play?'暂停':'播放',()=>setPlay(!play),last||predict),
        button('下一步',()=>jump(at+1),last||hidden),
        select('速度',delay,['0.5×','1×','2×'],setDelay)));
  }

  function StateDiagram({v}) {
    const [history,setHistory]=useState([]);
    const prev=history.at(-1), at=prev?.to??v.start;
    const events=v.transitions.filter(t=>t.from===at);
    return h('div',null,
      cells(v.nodes,[at]),
      h('div',{className:'csl-exp-answer','aria-live':'polite'},
        h('strong',null,prev?v.nodes[prev.from]+' → '+prev.event+' → '+v.nodes[at]:'初始状态 · '+v.nodes[at]),
        prev?.why?h('p',null,rich(prev.why,'reason')):null,
        events.length?h('div',{className:'csl-exp-actions'},events.map((t,i)=>button(t.event,()=>setHistory([...history.slice(-99),t]),false,{key:i,title:'转到'+v.nodes[t.to]}))):h('p',null,'该状态没有后续事件。')),
      h('div',{className:'csl-exp-actions'},button('撤回',()=>setHistory(history.slice(0,-1)),!prev),button('复位',()=>setHistory([]),!prev)),
      h('details',{className:'csl-more'},h('summary',null,'查看全部转换'),
        v.transitions.map((t,i)=>h('div',{key:i,className:'csl-state-line'+(t.from===at?' is-current':'')},
          h('b',null,v.nodes[t.from]),h('span',null,'─ '+t.event+' →'),h('b',null,v.nodes[t.to])))));
  }

  function Experiment({v}) {
    const initial=Object.fromEntries(v.controls.map(c=>[c.id,c.value]));
    const [values,setValues]=useState(initial);
    const fns=useMemo(()=>v.outputs.map(o=>compile(o.expr,v.controls.map(c=>c.id))),[v]);
    const [focus,setFocus]=useState('');
    return h('div',null,
      v.controls.map(c=>h('label',{className:'csl-exp-control',key:c.id,
        onMouseEnter:()=>setFocus(c.id),onMouseLeave:()=>setFocus('')},
        h('span',null,c.label+' · '+c.id,h('b',null,fmt(values[c.id])+' '+c.unit)),
        h('input',{type:'range','aria-label':c.label,min:c.min,max:c.max,step:c.step,value:values[c.id],
          onFocus:()=>setFocus(c.id),onBlur:()=>setFocus(''),onChange:e=>setValues({...values,[c.id]:Number(e.target.value)})}))),
      h('div',{className:'csl-exp-outputs','aria-live':'polite'},v.outputs.map((o,i)=>{
        const n=fns[i]?.(values.x,values);
        return h('div',{key:i,className:focus&&o.expr.split(/[^a-z]+/).includes(focus)?'is-current':''},
          h('span',null,o.label),h('b',null,fns[i]?fmt(n)+(Number.isFinite(n)?' '+o.unit:''):'请核对表达式'),
          h('code',null,o.expr.split(/([a-z]+)/g).map((s,j)=>s===focus&&s?h('mark',{key:j},s):s)));
      })),button('恢复初值',()=>setValues(initial)));
  }

  function Paging({v}) {
    const [algorithm,setAlgorithm]=useState(v.algorithm), [count,setCount]=useState(v.frames);
    const [input,setInput]=useState(v.refs.join(' '));
    const refs=input.trim()?input.trim().split(/[\s,，]+/).map(s=>/^\d+$/.test(s)?Number(s):NaN):[];
    const ok=integer(refs.length,1,40)&&refs.every(n=>integer(n,0,999));
    const reason={FIFO:'最早装入',LRU:'最久未用',OPT:'以后最晚使用或不再使用'}[algorithm];
    const steps=ok?pageTrace(refs,algorithm,count).map((e,i)=>({
      label:'访问 '+e.ref+' · '+(e.hit?'命中':'缺页')+' · 累计 '+e.faults+' / '+(i+1),
      question:'访问 '+e.ref+'，会命中吗？如需置换，会换掉哪一页？',
      cells:e.cells,active:[e.slot],
      why:(e.hit?'已驻留，保留原页。':e.victim===null?'装入空闲页框。':reason+'，换出 '+e.victim+'。')+' 缺页率 '+(100*e.faults/(i+1)).toFixed(1)+'%。'
    })):[];
    return h('div',null,h('div',{className:'csl-exp-actions'},
      select('策略',algorithm,['FIFO','LRU','OPT'],setAlgorithm),
      select('页框',count,[1,2,3,4,5,6,7,8],n=>setCount(Number(n)))),
      h('label',{className:'csl-exp-line'},'访问序列',h('input',{value:input,maxLength:180,onChange:e=>setInput(e.target.value)})),
      ok?h(Player,{key:[algorithm,count,input].join('/'),steps,draw:i=>h('div',null,h('small',null,'访问顺序'),cells(refs,[i]),h('small',null,'当前页框'))}):h('p',null,'请输入 1–40 个页号，每个为 0–999 的整数。'));
  }

  function Gantt({events,at,jobs}) {
    const ref=React.useRef(null);
    useEffect(()=>{
      const rail=ref.current;
      if(rail) rail.scrollLeft=rail.scrollWidth;
    },[at]);
    return h('div',{className:'csl-gantt',ref},events.slice(0,at+1).map((e,j)=>h('span',{key:j,
      style:{gridColumn:(1+e.from)+' / '+(1+e.to),'--id':jobs.findIndex(x=>x.id===e.id)},
      className:j===at?'is-current':'',title:e.id+' '+e.from+'–'+e.to},e.id,
      h('small',null,e.from+'–'+e.to))));
  }

  function Scheduler({v}) {
    const [algorithm,setAlgorithm]=useState(v.algorithm), [q,setQ]=useState(v.quantum);
    const [jobs,setJobs]=useState(v.jobs);
    const ok=jobs.every(j=>integer(j.arrival,0,99)&&integer(j.burst,1,40));
    const {events,metrics}=ok?schedule(jobs,algorithm,q):{events:[],metrics:[]};
    const rule={RR:'到达者先入队，时间片用完的任务再排到队尾',SJF:'就绪任务中运行时间最短者先执行，不抢占',FCFS:'先到者先执行，不抢占'}[algorithm];
    const steps=events.map(e=>({
      question:'时刻 '+e.from+'，就绪任务 '+e.queue.join('、')+'。谁运行，运行多久？',
      label:e.from+'–'+e.to+' · '+e.id+(e.left?' 还需 '+e.left:' 已完成'),
      why:'调度前 '+e.queue.join(' → ')+'。本段结束后就绪队列：'+(e.next.join(' → ')||'空')+'。'
    }));
    function edit(i,key,value){setJobs(jobs.map((j,k)=>k===i?{...j,[key]:value===''?'':Number(value)}:j));}
    const mean=key=>fmt(metrics.reduce((s,m)=>s+m[key],0)/metrics.length);
    return h('div',null,
      h('div',{className:'csl-exp-actions'},select('算法',algorithm,['FCFS','SJF','RR'],setAlgorithm),
        algorithm==='RR'?select('时间片',q,Array.from({length:40},(_,i)=>i+1),n=>setQ(Number(n))):null),
      h('p',null,'单核，忽略切换开销。'+rule+'；同时到达且同优先顺序时按输入顺序。'),
      h('details',{className:'csl-more'},h('summary',null,'调整到达与运行时间'),
        jobs.map((j,i)=>h('div',{key:i,className:'csl-exp-actions'},h('b',null,j.id),
          ...['arrival','burst'].map((key,k)=>h('label',{key},k?'运行 ':'到达 ',
            h('input',{'aria-label':j.id+(k?' 运行':' 到达'),type:'number',min:k,max:k?40:99,value:j[key],onChange:e=>edit(i,key,e.target.value)})))))),
      ok?h(Player,{key:JSON.stringify([jobs,q,algorithm]),steps,
        draw:i=>h(Gantt,{events,at:i,jobs}),
        summary:h('div',null,metrics.map(m=>h('div',{key:m.id},m.id+' · 完成 '+m.finish+' · 周转 '+m.turn+' · 等待 '+m.wait)),
          h('strong',null,'平均周转 '+mean('turn')+' · 平均等待 '+mean('wait')))}):h('p',null,'到达取 0–99，运行取 1–40，均为整数。'));
  }

  function Interactive({visual:v}) {
    const component={state:StateDiagram,scheduler:Scheduler,paging:Paging,experiment:Experiment,simulation:Player}[v.type];
    return h('section',{className:'csl-visual csl-interactive','data-visual':v.type},h(header,{visual:v}),
      h(component,{key:JSON.stringify(v),v,steps:v.steps}));
  }
  return Interactive;
}
