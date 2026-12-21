# 本地检索与 PPTX 图片文字

## 两种检索路径

装好插件即可按原词、短语、章节和页码检索。默认使用本地倒排表、BM25 词频与长度归一化、标题加权和原词优先。只索引课程清单登记的正文和旧版资料库登记的转写稿。题库、成绩、学习记录不参与向量化。原文仍可能含例题和答案。

配置模型后，自然语言查询和多页歧义缩写可调用多语言 E5。插件先限定来源和页码，再将 BM25 和向量结果按倒数排名融合（RRF），取前 24 项并保留各路领先候选，最后用 BGE 对问题与片段配对打分。短词过滤更严格。原词直查通常无需加载模型。相似度不代表事实可信度，需对照来源和页码。

片段最长 720 字符，优先在段落、公式块附近或句尾切分。超长连续公式和代码仍可能截断。模型输入上限 512 个子词。默认搜索最多三条，短词约 370、长问题约 900 token 的软预算按字符估计。显式 limit 取代默认预算，仍可用 budget 单独指定。第一条始终完整保留，more 为真时按已读条数增加 offset。

## 在另一台电脑启用语义检索

先在独立 Python 环境准备与显卡兼容的 PyTorch。运行 python -I -c "import torch; print(torch.__version__, torch.cuda.is_available())" 确认实际设备。缺少 CUDA 时进程尝试 CPU。然后用该环境安装依赖。

~~~shell
python -m pip install transformers==4.57.6 tokenizers==0.22.2 huggingface-hub==0.36.2 safetensors sentencepiece
~~~

下面的 Python 代码下载约 1.6 GB 的模型并生成配置，可保存为 setup.py 后用同一解释器运行。离线部署时也可直接放置两个模型目录和 config.json。python 字段必须指向可信解释器的绝对路径。

~~~python
import json, os, sys
from pathlib import Path
from huggingface_hub import snapshot_download
root = Path(os.environ.get("LOCALAPPDATA", Path.home()/".local"/"share")) / "CourseStudio" / "rag"
root.mkdir(parents=True, exist_ok=True)
for name, rev in [
    ("intfloat/multilingual-e5-small", "614241f622f53c4eeff9890bdc4f31cfecc418b3"),
    ("BAAI/bge-reranker-base", "2cfc18c9415c912f9d8155881c133215df768a70"),
]:
    snapshot_download(name, revision=rev, local_dir=root / name.split("/")[-1],
                      allow_patterns=["config.json", "tokenizer*.json", "special_tokens_map.json",
                                      "sentencepiece.bpe.model", "model.safetensors"])
(root / "config.json").write_text(json.dumps({"python":sys.executable}), encoding="utf8")
~~~

- 启动 DSH 前可用 COURSE_STUDIO_RAG_DIR 覆盖路径，或用 COURSE_STUDIO_RAG=off 关闭语义检索。
- 进程通过本地管道通信，只加载本地 safetensors 权重。未配置、进程失败、超时或范围超过一万片段时退回 BM25。大课可指定 chapterId 或 sourceId。
- 首次语义查询包含加载模型和建立向量的时间。空闲两分钟后进程退出。最近一次查询范围保留在内存，相同正文按内容摘要复用向量。模型文件大小或修改时间变化会更新缓存标识。
- 根目录的 vectors.sqlite 存放向量与摘要。删除资料不会自动清理旧向量。退出 DSH 后可删除该文件重建，按私有数据保护。课程 memory/knowledge-index.json 含教材原文。工具返回的片段仍会进入导师上下文。
- 源码目录运行 node tests/run-tests.mjs 做功能回归。node tests/benchmark.mjs --require-gpu 用临时跨学科样本检查设备、首条与前三命中、缓存增量、范围隔离和耗时。无 GPU 时去掉参数即可查看实际路径。

## OCR 补识别

ingest 默认 ocr=auto。Windows 在原生正文不足 60 个非空白字符时尝试识别嵌入位图。ocr=all 也处理文字充足的页，ocr=off 只转写原生内容。旧稿不会自动重写。重新 ingest 会生成新资料，请注意重复来源。

使用 Windows PowerShell 5.1 与本机 OCR 语言包。默认使用用户语言，可在启动前设置 COURSE_STUDIO_OCR_LANG，例如 zh-Hans-CN 或 en-US。无引擎、超时或图片解码失败时仍保留原生内容。每份最多处理 80 张，单图 256 字节至 16 MiB，上限 1600 万像素，并受系统最大边长限制。导入结果 ocr 字段给出尝试数、新增行数、跳过和失败数。

识别针对嵌入图片原件，可能包含幻灯片裁剪区外文字。不会渲染整页，也不解析矢量图中的文字。OCR 行会去重并标注“待核对”。数字、英文易混字母、公式上下标、表格列和图示箭头要查原图。
