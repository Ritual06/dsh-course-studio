// Read only the text and cached values in Office XML. Never follow workbook links.
const compact = s => s.replace(/\s+/g,' ').trim();
const block = (xml, tag) => xml.match(new RegExp('<'+tag+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+tag+'>'))?.[1] || '';

function linearMath(xml, decode) {
  // OMML is nested (including fractions inside fractions). Preserve grouping.
  const stack = [{name:'root',children:[]}];
  let incomplete = /<m:type\b[^>]*m:val="noBar"/.test(xml);
  for (const match of xml.matchAll(/<(\/?)m:(\w+)\b([^>]*)>|([^<]+)/g)) {
    const [,closing,name,attrs,text] = match;
    const parent = stack.at(-1);
    if (text) {
      if (parent.name==='t') parent.value+=decode(text);
    } else if (closing) {
      if (stack.length===1 || parent.name!==name) { incomplete=true; break; }
      stack.pop();
    } else {
      const child = {name,children:[],value:''};
      parent.children.push(child);
      if (!attrs.endsWith('/')) stack.push(child);
      if (stack.length>64) return '【公式待核对】';
    }
  }
  function render(node) {
    const {name,children}=node;
    const part = tag => {
      const child=children.find(c=>c.name===tag);
      const value=child && render(child);
      if (!value) incomplete=true;
      return value || '?';
    };
    if (name==='t') return node.value;
    if (/Pr$/.test(name) || name==='ctrlPr') return '';
    if (name==='f') return '('+part('num')+')/('+part('den')+')';
    if (name==='sSup') return '('+part('e')+')^('+part('sup')+')';
    if (name==='sSub') return '('+part('e')+')_('+part('sub')+')';
    if (name==='sSubSup') return '('+part('e')+')_('+part('sub')+')^('+part('sup')+')';
    if (name==='rad') {
      const deg=children.find(c=>c.name==='deg');
      const order=deg && render(deg);
      return (order ? 'root['+order+']' : 'sqrt')+'('+part('e')+')';
    }
    if (!['root','oMath','r','num','den','deg','e','sup','sub'].includes(name)) incomplete=true;
    return children.map(render).join('');
  }
  const value=compact(render(stack[0]));
  return incomplete || stack.length!==1 || !value ? '【公式待核对】' : '【公式 '+value+'】';
}

export function withMath(xml,decode) {
  return xml.replace(/<m:oMath(?:\s[^>]*)?>[\s\S]*?<\/m:oMath>/g, fragment=>{
    const value=linearMath(fragment,decode).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    return '<a:t>'+value+'</a:t>';
  }).replace(/<a:r(?:\s[^>]*)?>([\s\S]*?)<\/a:r>/g,(all,run)=>{
    const baseline = Number(run.match(/<a:rPr\b[^>]*\bbaseline="(-?\d+)"/)?.[1]);
    if (!baseline) return all;
    return all.replace(/<a:t>([\s\S]*?)<\/a:t>/g,(_,v)=>'<a:t>'+(baseline>0?'^':'_')+'('+v+')</a:t>');
  });
}

export function tableLines(xml,readParagraphs) {
  const lines=[];
  let n=0;
  for (const [table] of xml.matchAll(/<a:tbl(?:\s[^>]*)?>[\s\S]*?<\/a:tbl>/g)) {
    n++;
    const merged=/\b(?:hMerge|vMerge|rowSpan|gridSpan)=/.test(table);
    let row=0;
    for (const [tr] of table.matchAll(/<a:tr(?:\s[^>]*)?>[\s\S]*?<\/a:tr>/g)) {
      const cells=[...tr.matchAll(/<a:tc\b[^>]*\/>|<a:tc\b[^>]*>[\s\S]*?<\/a:tc>/g)];
      const values=cells.map(([cell],i)=>'列'+(i+1)+' '+(readParagraphs(cell).join(' / ')||'〔空〕'));
      lines.push('表格 '+n+' 行'+(++row)+(merged?'（合并单元格待核对）':'')+' · '+values.join(' ｜ '));
    }
  }
  return lines;
}

const charts={bar:'条柱图',line:'折线图',pie:'饼图',scatter:'散点图',area:'面积图',
  radar:'雷达图',doughnut:'圆环图',bubble:'气泡图'};

export function chartLines(xml,decode,number) {
  const text = fragment => compact([...fragment.matchAll(/<(a:t|c:v)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/g)]
    .map(m=>decode(m[2])).join(''));
  function points(fragment) {
    const out=new Map();
    for (const [,index,point] of fragment.matchAll(/<c:pt\b[^>]*\bidx="(\d+)"[^>]*>([\s\S]*?)<\/c:pt>/g)) {
      out.set(Number(index),text(point));
    }
    return out;
  }
  const lines=[];
  const plot=block(xml,'c:plotArea');
  const title=text(block(xml.split('<c:plotArea')[0],'c:title'));
  const axes=[...plot.matchAll(/<c:(catAx|valAx|dateAx)\b[^>]*>([\s\S]*?)<\/c:\1>/g)]
    .map(([,type,axis])=>text(block(axis,'c:title'))).filter(Boolean);
  for (const [,kind,body] of plot.matchAll(/<c:(\w+)Chart\b[^>]*>([\s\S]*?)<\/c:\1Chart>/g)) {
    const label='图表 '+number+' '+(charts[kind] || kind)+' '+title+(axes.length?' · 轴 '+axes.join(' / '):'');
    let series=0;
    for (const [ser] of body.matchAll(/<c:ser\b[^>]*>[\s\S]*?<\/c:ser>/g)) {
      series++;
      const name=text(block(ser,'c:tx')) || '系列'+series;
      const x=points(block(ser,'c:cat') || block(ser,'c:xVal'));
      const y=points(block(ser,'c:val') || block(ser,'c:yVal'));
      const indices=[...new Set([...x.keys(),...y.keys()])].sort((a,b)=>a-b);
      const prefix=label+' · '+name+'（缓存原值）';
      if (!y.size || /<c:multiLvlStrRef\b/.test(ser)) {
        lines.push(prefix+' · 数据或层级标签待核对');
        continue;
      }
      for (let i=0;i<indices.length;i+=10) {
        const pairs=indices.slice(i,i+10).map(j=>(x.get(j)||'〔序号'+(j+1)+'〕')+' = '+(y.get(j)||'〔缺值〕'));
        lines.push(prefix+' · '+pairs.join('，'));
      }
      if (kind==='bubble') lines.push(label+' · 气泡大小待核对');
    }
  }
  return lines.length ? lines : ['图表 '+number+' · 未找到可读缓存，待核对'];
}
