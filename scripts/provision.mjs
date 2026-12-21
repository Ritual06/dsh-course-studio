import {spawn} from 'node:child_process';
import {createHash,randomUUID} from 'node:crypto';
import {createReadStream,createWriteStream,promises as fs,readFileSync} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import path from 'node:path';
import {openZip} from '../lib/pptx.js';
import {interpreter} from '../lib/local.js';

export const assets=JSON.parse(readFileSync(new URL('./assets.json',import.meta.url),'utf8'));
export const exists=async file=>fs.access(file).then(()=>true,()=>false);

export function run(file,args,{input='',env=process.env,timeout=120000,progress=false}={}) {
  return new Promise((resolve,reject)=>{
    const child=spawn(file,args,{env,windowsHide:true,timeout,stdio:'pipe'});
    let output='',error='';
    child.on('error',reject);
    child.stdin.on('error',()=>{});
    child.stdin.end(input);
    child.stdout.setEncoding('utf8').on('data',s=>{output=(output+s).slice(-16000);});
    child.stderr.setEncoding('utf8').on('data',s=>{
      error=(error+s).slice(-4000);
      if (progress) for (const line of s.split(/\r?\n/)) {
        if (/^\s*(Downloading|Downloaded|Installed|Resolved|Prepared|Creating|Using) /.test(line)) console.log('  '+line.trim());
      }
    });
    child.on('close',(code,signal)=>{
      if (code===0) return resolve(output.trim());
      const detail=error.trim().slice(-750).replace(/https?:\/\/\S+/gi,'[URL]');
      reject(new Error(path.basename(file)+' '+(signal || code)+' '+detail));
    });
  });
}

export async function valid(file,size,sha) {
  const stat=await fs.lstat(file).catch(()=>null);
  if (!stat?.isFile() || stat.size!==size) return false;
  const hash=createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex')===sha;
}

export async function atomic(file,data,mode=0o600) {
  const tmp=file+'.'+randomUUID()+'.tmp';
  try {
    await fs.writeFile(tmp,data,{flag:'wx',mode});
    await fs.rename(tmp,file);
  } finally { await fs.rm(tmp,{force:true}); }
}

async function transfer(url,tmp,offset,size) {
  try {
    await run(process.platform==='win32'?'curl.exe':'curl',
      ['-q','--proto','=https','--proto-redir','=https','-fsSL','--connect-timeout','18',
       '--speed-time','45','--speed-limit','1024','--max-filesize',String(size),
       ...(offset?['-C','-']:[]),'-o',tmp,url],{timeout:3600000});
  } catch (e) {
    if (e.code!=='ENOENT') throw e;
    const response=await fetch(url,{headers:offset?{Range:'bytes='+offset+'-'}:{},signal:AbortSignal.timeout(3600000)});
    if (!response.ok || !response.url.startsWith('https:')) throw new Error('HTTP '+response.status);
    await pipeline(response.body,createWriteStream(tmp,{flags:response.status===206?'a':'w'}));
  }
}

// The same digest is required for a fresh download, resumed file and mirror.
export async function download(file,size,sha,urls,get=transfer) {
  if (await valid(file,size,sha)) return;
  await fs.mkdir(path.dirname(file),{recursive:true});
  const tmp=file+'.part';
  let last;
  console.log('  ↓ '+path.basename(path.dirname(file))+'/'+path.basename(file)+'  '+(size/1048576).toFixed(1)+' MiB');
  for (const url of urls) {
    for (let attempt=0;attempt<2;attempt++) {
      const stat=await fs.lstat(tmp).catch(()=>null);
      if (stat && !stat.isFile()) throw new Error('无效的下载临时文件');
      if (stat && stat.size>=size && !await valid(tmp,size,sha)) await fs.unlink(tmp);
      const offset=(await fs.stat(tmp).catch(()=>null))?.size || 0;
      try {
        if (offset<size) await get(url,tmp,offset,size);
        if (!await valid(tmp,size,sha)) {
          await fs.rm(tmp,{force:true});
          throw new Error('大小或 SHA-256 不匹配');
        }
        await fs.rename(tmp,file);
        return;
      } catch (e) {
        last=e;
        if (offset && /curl(?:\.exe)? 33 /.test(e.message)) await fs.rm(tmp,{force:true});
      }
    }
  }
  throw new Error(path.basename(file)+' 下载失败，重新运行可续传。'+last.message);
}

export async function modelsReady(dir) {
  for (const [id,model] of Object.entries(assets.models)) {
    for (const [name,[size,sha]] of Object.entries(model.files)) {
      if (!await valid(path.join(dir,id.split('/')[1],name),size,sha)) return false;
    }
  }
  return true;
}

export async function fetchModels(dir) {
  for (const [id,model] of Object.entries(assets.models)) {
    for (const [name,[size,sha]] of Object.entries(model.files)) {
      const remote=id+'/resolve/'+model.revision+'/'+name;
      const sources=['https://huggingface.co/'+remote,'https://www.modelscope.cn/models/'+id+'/resolve/master/'+name];
      if (process.env.COURSE_STUDIO_MIRROR==='modelscope') sources.reverse();
      await download(path.join(dir,id.split('/')[1],name),size,sha,sources);
    }
  }
}

export async function prepareUV(dir) {
  const wheel=assets.wheels[process.platform+'-'+process.arch];
  if (!wheel) throw new Error('此系统架构暂不支持自动配置，请按文档手动配置。');
  const file=path.join(dir,'uv-0.9.18.whl');
  await download(file,wheel.size,wheel.sha,[wheel.url]);
  const zip=openZip(await fs.readFile(file));
  const name=process.platform==='win32'?'uv.exe':'uv';
  const entry=[...zip.entries.keys()].find(key=>key.endsWith('/scripts/'+name));
  if (!entry) throw new Error('uv 安装包中缺少程序');
  const executable=path.join(dir,name);
  await atomic(executable,zip.read(entry),0o700);
  return executable;
}

export function backend({platform,arch,nvidia,rocm},cpu=false) {
  if (cpu) return 'cpu';
  if (platform==='darwin') return arch==='arm64'?'mps':'cpu';
  if (nvidia && arch==='x64') return 'auto';
  if (platform==='linux' && arch==='x64' && rocm) return 'rocm6.4';
  return 'cpu';
}

export async function environment(dir,uv,kind,target) {
  const intelMac=process.platform==='darwin' && process.arch==='x64';
  const windowsArm=process.platform==='win32' && process.arch==='arm64';
  const folder=kind+'-'+randomUUID();
  const dest=path.join(dir,folder), python=interpreter(dest);
  const env={...process.env,UV_CACHE_DIR:path.join(dir,'cache'),UV_PYTHON_INSTALL_DIR:path.join(dir,'python'),
    UV_HTTP_TIMEOUT:'180',UV_LOG:'error',RUST_LOG:'error',UV_NO_PROGRESS:'1'};
  const execute=args=>run(uv,['--no-config',...args],{timeout:3600000,env,progress:true});
  const version=intelMac?'3.11':'3.12';
  try {
    await execute(['venv','--managed-python','--python',version,dest]);
  } catch (err) {
    console.warn('  独立 Python 下载失败，尝试已有兼容解释器创建隔离环境。');
    await execute(['venv','--no-python-downloads','--python',intelMac?'3.11':'>=3.11,<3.14',dest]);
  }
  const pip=(...args)=>execute(['pip','install','--python',python,'--only-binary',':all:',...args]);
  if (kind==='ocr') {
    await pip('opencv-python-headless==4.11.0.86',windowsArm?'numpy>=2':'numpy==1.26.4',
      'pyclipper','six','shapely','pyyaml','pillow>=10.1','tqdm',intelMac?'onnxruntime==1.19.2':'onnxruntime==1.22.1');
    await pip('--no-deps','rapidocr-onnxruntime==1.4.4');
  } else {
    const flags=process.platform==='darwin'||windowsArm ? [] : ['--torch-backend',target];
    await pip(...flags,intelMac?'torch==2.2.2':'torch==2.9.1','transformers==4.57.6','tokenizers==0.22.2',
      'huggingface-hub==0.36.2','safetensors','sentencepiece',intelMac?'numpy<2':'numpy<2.3');
  }
  return {python,folder};
}
