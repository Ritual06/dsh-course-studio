// Run from a checkout with node tests/benchmark.mjs. No installed courses are opened.
import {mkdtemp, mkdir, writeFile, rm} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import {KnowledgeBase} from '../lib/knowledge.js';
import {cases, absent} from './retrieval-cases.mjs';

const root = await mkdtemp(path.join(os.tmpdir(),'course-benchmark-'));
try {
  const dir = path.join(root,'content');
  await mkdir(dir);
  const manifest = {id:'bench',chapters:[{id:'test',file:'m.md',title:'跨学科'}]};
  const file = path.join(dir,'m.md');
  const body = 'source: "跨科.pptx"\n'+cases.map(([h,t],i)=>
    '## 第 '+(i+1)+' 页 · '+h+'\n'+t).join('\n');
  await writeFile(file,body);
  const kb = new KnowledgeBase(dir,path.join(root,'memory'));
  const ask = query=>kb.lookup(manifest,{action:'search',query});
  await kb.lookup(manifest,{action:'catalog'});
  const start = performance.now();
  await ask(cases[0][2]);
  console.log('First semantic request (ms)', Math.round(performance.now()-start),kb.lastStats);
  const hybrid = kb.lastStats.mode==='hybrid';
  if (process.argv.includes('--require-gpu')) {
    assert.ok(hybrid && kb.lastStats.gpu, 'GPU worker unavailable');
    for (const name of ['embedding','reranker']) {
      assert.ok(kb.lastStats.devices[name].every(device=>device.startsWith('cuda:')));
    }
  }
  for (const [type,questions] of [
    ['term',cases.map(([h],i)=>[h,i+1])],
    ['paraphrase',cases.map(([, ,q],i)=>[q,i+1])],
    ['absent',absent.map(q=>[q,null])]
  ]) {
    const times = [];
    let top1=0,top3=0,empty=0;
    for (const [q,page] of questions) {
      const begin=performance.now();
      const {hits}=await ask(q);
      times.push(performance.now()-begin);
      if (hybrid && type==='paraphrase') assert.equal(kb.lastStats.mode,'hybrid');
      if (!hits.length) empty++;
      if (page && hits[0]?.page===page) top1++;
      if (page && hits.some(h=>h.page===page)) top3++;
    }
    times.sort((a,b)=>a-b);
    const percentile=p=>times[Math.ceil(times.length*p)-1].toFixed(1);
    console.log(type,{n:questions.length,top1,top3,empty,p50:percentile(0.5),p95:percentile(0.95)});
  }
  if (hybrid) {
    await ask(cases[0][2]);
    assert.equal(kb.lastStats.new,0);
    await writeFile(file,body+'\n'+path.basename(root));
    await ask(cases[0][2]);
    assert.equal(kb.lastStats.new,1);
    const scoped=await kb.lookup(manifest,{action:'search',sourceId:'test',page:1,query:cases[0][2]});
    assert.equal(kb.lastStats.passages,1);
    assert.ok(scoped.hits.every(h=>h.page===1));
    await ask(cases[0][2]);
    assert.equal(kb.lastStats.passages,cases.length);
    assert.equal(kb.lastStats.new,0);
    console.log('Incremental encoding and scope isolation passed');
  }
} finally {
  await rm(root,{recursive:true,force:true});
}
