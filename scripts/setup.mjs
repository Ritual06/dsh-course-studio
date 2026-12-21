import os from 'node:os';
import path from 'node:path';
import {promises as fs} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {localConfig,localRoot,managedDir,workerArgs} from '../lib/local.js';
import {recognize} from '../lib/ocr.js';
import {atomic,backend,environment,exists,fetchModels,modelsReady,prepareUV,run} from './provision.mjs';

const root=localRoot(), dir=managedDir(root);
const marker=path.join(dir,'.course-studio');
const settings=path.join(dir,'settings.json');
const flags=new Set(process.argv.slice(2));
const check=flags.has('--check'),repair=flags.has('--repair'),cpu=flags.has('--cpu');
const portable=flags.has('--portable-ocr');
const script=name=>fileURLToPath(new URL(name,import.meta.url));
const message=e=>String(e.message).replace(/\s+/g,' ').slice(-550);
const print=(name,state)=>console.log('  '+name+'    '+state);
let uv;
const getUV=async()=>uv ??= await prepareUV(dir);

async function hardware() {
  const {platform,arch}=process;
  let nvidia='';
  try {
    nvidia=await run('nvidia-smi',['--query-gpu=name,memory.total,driver_version','--format=csv,noheader'],{timeout:6000});
  } catch { /* Other GPU or no NVIDIA driver */ }
  const rocm=platform==='linux' && await exists('/dev/kfd') && await exists('/dev/dri');
  const target=backend({platform,arch,nvidia,rocm},cpu);
  print('系统',platform+' / '+arch+' · Node '+process.versions.node);
  print('处理器', (os.cpus()[0]?.model || arch)+' · '+(os.totalmem()/2**30).toFixed(1)+' GiB RAM');
  print('显卡',nvidia || (rocm?'AMD / ROCm 候选':platform==='darwin' && arch==='arm64'?'Apple Silicon':'未检测到受支持的独立加速设备'));
  print('安装策略',target==='auto'?'NVIDIA 驱动自动选版':target);
  print('基础功能','可用 · PPTX / 公式与图表 / BM25 / 跨章关联');
  const space=await fs.statfs(await exists(root)?root:os.homedir());
  print('可用磁盘',(space.bavail*space.bsize/2**30).toFixed(1)+' GiB');
  return target;
}

async function testRag(config) {
  if (!config.python || !path.isAbsolute(config.python)) throw new Error('缺少解释器');
  const probe={corpus:'self-test',query:'水循环中的降雨',texts:['降雨是水循环的一部分。','弦乐四重奏'],lexical:[0]};
  const output=await run(config.python,[...workerArgs(script('rag-worker.py'),config),'--probe'],
    {input:JSON.stringify(probe)+'\n',timeout:180000});
  const {ranked,stats,error}=JSON.parse(output);
  const devices=stats?.devices;
  if (ranked?.[0]?.[0]!==0 || !devices?.embedding || !devices.reranker)
    throw new Error('向量检索或精排测试失败 '+(error || ''));
  const device=devices.embedding[0];
  for (const name of ['embedding','reranker']) {
    if (devices[name].length!==3 || !devices[name].every(d=>d===device)) throw new Error('模型与数据设备不一致');
  }
  if (config.device==='cpu' && device!=='cpu') throw new Error('CPU 选择未生效');
  print('向量与精排',device+' · '+(stats.gpu || 'CPU')+' · 两模型输入、输出和排序已验证');
  return device;
}

async function testOCR(python) {
  const reply=await run(python,['-I','-X','utf8',script('ocr-local.py'),'--check']);
  if (JSON.parse(reply).engine!=='RapidOCR') throw new Error('OCR 识别测试失败');
}

async function setupOCR(config,next) {
  let win;
  if (process.platform==='win32') {
    try { win=(await recognize([])).lang; } catch { /* Install the portable engine. */ }
  }
  if (win) print('系统 OCR','Windows · '+win);
  const required=portable || config.portable || !win;
  let ready=false;
  if (config.ocr) {
    try { await testOCR(config.ocr); ready=true; }
    catch (e) { print('RapidOCR',message(e)); }
  }
  if (required && (!ready || repair) && !check) {
    console.log('\n安装本地中英文 OCR 到独立环境…');
    const env=await environment(dir,await getUV(),'ocr','cpu');
    await testOCR(env.python);
    next.ocr=env.folder;
    ready=true;
  }
  if (ready) {
    print('RapidOCR','本地识字测试通过');
    next.portable=portable || config.portable;
  }
  if (!ready && required) throw new Error('未检测到可用的本地 OCR');
}

async function setupRag(config,next,target) {
  console.log('\n检查语义模型与运行设备…');
  const device=cpu?'cpu':check ? config.device : 'auto';
  let models=config.models;
  let verified=await modelsReady(models);
  if (!verified && models!==root && await modelsReady(root)) { models=root; verified=true; }
  if (!verified) {
    if (check) throw new Error('模型未安装或文件校验失败');
    console.log('下载多语言 E5 与 BGE 精排模型，约 1.6 GB。');
    models=path.join(dir,'models');
    await fetchModels(models);
  }
  print('模型文件','SHA-256 校验通过');
  const candidate={...config,models,device};
  let existing;
  if (config.python && (!repair || check)) {
    try { existing=await testRag(candidate); }
    catch (e) { print('原环境',message(e)); }
  }
  let installed;
  if (!existing || (existing==='cpu' && target!=='cpu' && !check)) {
    if (check) throw new Error('检索环境不可用');
    for (const variant of target==='cpu'?[target]:[target,'cpu']) {
      try {
        if (variant==='cpu' && existing==='cpu') break;
        console.log('\n配置独立 Python 与 PyTorch · '+variant+'，首次下载可能需要几分钟…');
        const env=await environment(dir,await getUV(),'rag',variant);
        const choice=variant==='cpu'?'cpu':'auto';
        const actual=await testRag({...candidate,python:env.python,current:{rag:env.folder},device:choice});
        installed={folder:env.folder,device:choice};
        existing=actual;
        break;
      } catch (e) {
        if (variant==='cpu') throw e;
        print('加速环境未通过，尝试 CPU',message(e));
      }
    }
  }
  if (!existing) throw new Error('未找到可用的检索设备');
  if (existing==='cpu' && target!=='cpu') print('提示','当前使用 CPU，请检查驱动和显存后重试');
  if (installed) next.rag=installed.folder;
  if (models===root) delete next.models;
  else next.models='managed';
  next.device=installed?.device || device;
}

async function managed(create) {
  if (!await exists(dir)) {
    if (!create) return false;
    await fs.mkdir(dir,{mode:0o700});
    await atomic(marker,'course-studio-v1\n');
  }
  const stat=await fs.lstat(dir);
  if (!stat.isDirectory() || stat.isSymbolicLink() || (await fs.readFile(marker,'utf8').catch(()=>''))!=='course-studio-v1\n')
    throw new Error('组件目录未通过归属检查，未修改。'+dir);
  return true;
}

async function configure() {
  const remove=flags.has('--uninstall'), clear=flags.has('--clear-cache');
  if (remove || clear) {
    if (await managed(false)) {
      const dest=clear?path.join(dir,'cache'):dir;
      if (await exists(dest)) {
        if (await fs.realpath(dest)!==path.join(await fs.realpath(root),'studio-runtime',...(clear?['cache']:[])))
          throw new Error('组件路径异常，停止清理。');
        await fs.rm(dest,{recursive:true,force:true});
      }
    }
    console.log(clear?'已清理安装下载缓存。':'已卸载托管组件，手动配置与课程数据保留。');
    return;
  }
  console.log('\nCourse Studio  3.20   ·   本地配置\n');
  const target=await hardware();
  if (!check) await managed(true);
  const config=await localConfig(root);
  const next={...config.current};
  const errors=[];
  for (const [name,task] of [['OCR',setupOCR],['语义检索',setupRag]]) {
    try { await task(config,next,target); }
    catch (e) { errors.push(name); print(name+' 未就绪',message(e)); }
  }
  if (!check && JSON.stringify(next)!==JSON.stringify(config.current)) {
    await atomic(settings,JSON.stringify(next,null,2)+'\n');
  }
  if (process.env.COURSE_STUDIO_RAG==='off') {
    console.warn('  当前环境变量 COURSE_STUDIO_RAG=off，DSH 将只用关键词检索。');
  }
  if (errors.length) {
    process.exitCode=1;
    console.log('\n基础功能可用。'+errors.join('、')+' 尚未配齐。请检查网络及磁盘，再运行配置。');
  } else console.log(check?'\n本地组件自检通过。':'\n配置完成。请完全重启 DSH，打开「学习模式」。');
}

async function main() {
  const options=['--cpu','--portable-ocr','--repair','--check','--clear-cache','--uninstall','--help'];
  if (flags.has('--help')) return console.log('node scripts/setup.mjs ['+options.join(' | ')+']');
  if ([...flags].some(flag=>!options.includes(flag)) ||
    (flags.size>1 && ['--uninstall','--clear-cache','--check'].some(x=>flags.has(x)))) throw new Error('参数不兼容，使用 --help 查看可用选项');
  if (check) return configure();
  await fs.mkdir(root,{recursive:true,mode:0o700});
  const lock=path.join(root,'.setup.lock');
  if (await exists(lock)) {
    const pid=Number(await fs.readFile(lock,'utf8'));
    try { process.kill(pid,0); throw new Error('已有配置程序正在运行。'); }
    catch (err) { if (err.code!=='ESRCH') throw err; }
    await fs.unlink(lock);
  }
  await fs.writeFile(lock,String(process.pid),{flag:'wx',mode:0o600});
  try { await configure(); } finally { await fs.rm(lock,{force:true}); }
}

main().catch(err=>{ console.error('配置未完成 · '+message(err)); process.exitCode=1; });
