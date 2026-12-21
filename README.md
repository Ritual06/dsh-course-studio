# 学习模式 · DSH 预设插件

给 DeepSeek Harness（DSH）加一位**读你的课件、按章讲课、当堂测验的课程导师**。讲解以聊天里的教学卡呈现：标题、要点、对比表、时间轴、参数实验和折叠推导都在原位渲染；讲完一章出题，整章答案一次提交，只订正错题，全对并同意后才进入下一章。

当前版本 **3.23.0**。

## 能力

- **教材留在本地**：PPTX、Markdown、TXT 入库后按页切分、建章节索引；回答带页码，能回查原图和原句。
- **讲机制，不背题**：每个考点有白话解释、反例或数字算例、适用边界和考试落点；复杂推导默认折叠。
- **真判分**：单选、多选、数值题统一交卷；漏答、格式错、重复题号都不记成绩；通过后重做答错会撤销通过。
- **讲义可读**：标题给概念，副标题写读者会追问的那句话，关键术语红蓝标出；同类概念先给对比表再逐条展开。
- **学习档案**：`progress.md`、`mastery.md`、`mistakes.md` 由真实作答生成，`questions.md` 与 `teaching.md` 按需归档。
- **检索可离线**：默认 BM25；配好本地模型后启用向量召回与精排，CPU 与 NVIDIA GPU 自动选设备。

## 快速开始

```text
1. 装 bundle，完全重启 DSH
2. 可选：运行 Setup.cmd / Setup.command 准备本地语义模型与 OCR
3. 新建会话选「学习模式」，说「开始学」
```

第 2 步跳过也能用：PPTX 解析、公式图表、BM25 和基础 OCR 都可用，只是没有语义召回。

## 设置

**设置 → 学习模式** 有一页参数，改完下一轮对话生效，无需重启；保存在数据根目录 `settings.json`。

| 设置项 | 默认 | 作用 |
|---|---|---|
| 导师提示词补充 | 空 | 追加在 `prompts/coach.md` 之后，如「多用对比表」 |
| 讲义标记关键术语 | 开 | 用 `<red>…</red>`、`<blue>…</blue>` 标 1–3 个会考的术语 |
| 小节显示追问句副标题 | 开 | 主标题写概念全称，副标题写追问，显示为浅蓝小字 |
| 加载本机其它技能 | 关 | 打开才挂载 `~/.dsh/skills`、`~/.agents/skills`；默认隔离，只带讲义规范技能 |
| 上下文注入 | 只留技能目录 | 长期记忆、PTC 说明等其它插件的动态注入默认不进学习模式；需要时逐项打开 |
| 默认检索条数 | 3 | `search` 未指定 `limit` 时使用，1–6 |
| 片段估算上限 | 0（自动） | 0 表示按查询长度自动（短词 370、长提问 900 token），或设 128–4096 |
| 导入课件默认 OCR | 自动 | 只识别少字页；可改全部页或关闭 |
| 默认严格过滤弱证据 | 关 | 只保留 `exact` / `likely` 命中 |

## 讲义卡

- `title` 写概念名，`subtitle` 写一句追问；`thesis` 写本章要义，算例前提放正文或推导里。
- 关键术语红色、首次定义蓝色；分类概念先用 `compare` 表给目标、分配方式、典型算法、代价。
- 支持 18 种原生图解：`timeline`、`flow`、`compare`、`lanes`、`lab`、`matrix`、`plot`、`memory`、`tree`、`sequence`、`code`、`image`、`custom`、`experiment`、`simulation`、`state`、`scheduler`、`paging`；图解可放大，时间轴可用方向键逐事件查看。

## 搜索证据

`match` 只描述本次首条命中强度：

| match | 含义 |
|---|---|
| `exact` | 原词在标题或正文，仍需读上下文 |
| `likely` | 语义与精排支持，核对限定条件与页码 |
| `weak` | 只能当线索，优先核对原图或换术语 |
| `none` | 本次无证据，不代表课件没提 |

`strict:true` 只留 `exact` / `likely`；`related:true` 给出其他章节索引线索，共词不等于因果或先修。

## 课件与数据

- 支持 PPTX（表格、图表缓存、Office 公式）、Markdown、TXT 和已登记转写稿；老 `.ppt` 先转 `.pptx`。
- 数据根目录：配置 `rootDir` → `COURSE_STUDIO_DIR` → `~/.dsh-course-studio`。用户目录无课程而插件目录有时，继续用插件目录。
- 课程清单 `content/course.json`，讲义 `content/chapters/`，题库 `content/questions/`，记忆 `memory/`。
- 更新或重置前先备份 `content/` 与 `memory/`；同一数据目录不要被多个进程同时改。

## 安装

前置：已安装并能运行 DSH（桌面版或 Web 版），Node.js ≥ 20。

```bash
git clone https://github.com/Ritual06/dsh-course-studio.git
cd dsh-course-studio
npm ci
```

在插件管理里安装本地 bundle，或在对话里让 Agent 执行：

```text
plugin_manager action=install_bundle target=<克隆目录绝对路径>
```

装完**完全退出并重启 DSH**：已有会话保留启动时的旧版本，需要新开会话验证。

## 配置器（可选）

运行 `Setup.cmd`（Windows）或 `Setup.command`（macOS / Linux）：

1. 检测平台、架构、NVIDIA 驱动和磁盘；
2. 有可用 GPU 装 CUDA 版 PyTorch，否则装 CPU 版；
3. 下载 `multilingual-e5-small` 与 `bge-reranker-base`（约 1.6 GB），逐个校验 SHA-256；
4. 安装本地中英文 OCR（RapidOCR，Windows 另有系统 OCR 可选）；
5. 写 `config.json`，自检两个模型的输入输出与排序，提示重启 DSH。

组件装在插件目录 `studio-runtime/` 或用户目录，不覆盖已有 Python 解释器；卸载只删带归属标记的目录，全部在本机运行。

| 选项 | 作用 |
|---|---|
| `--cpu` | 强制 CPU 版 PyTorch |
| `--portable-ocr` | OCR 装进独立环境 |
| `--check` | 只做环境检查 |
| `--repair` | 修复缺失或损坏的组件 |
| `--clear-cache` | 清空下载缓存 |
| `--uninstall` | 删除插件安装的运行时与模型 |
| `--help` | 查看说明 |

失败或无可用 GPU 时基础功能照常，`environment` 会说明设备与降级原因。

## 包结构

```text
dsh-course-studio/
├─ package.json
├─ cordis.patch.yml              # 「学习模式」预设声明
├─ index.js                      # Host 入口：设置读写接口
├─ runtime.js / runtime-v32.js   # course_tutor 工具（两份保持同步）
├─ client.js / src/client-body.js # 讲义卡与设置页（构建产物与源码）
├─ client-host.js
├─ lib/tutor-runtime.js          # 学习状态、判分、记忆、入库
├─ lib/knowledge.js              # 课件解析、索引、检索、证据分级
├─ lib/rag.js / lib/ocr.js
├─ lib/settings.js               # 设置与提示词补充
├─ lib/skills-live.js            # 技能开关：把本机技能挂进受控目录
├─ lib/numeric-answer.js
├─ scripts/setup.mjs / provision.mjs # 配置器与下载器
├─ prompts/coach.md              # 导师人格与讲义规范
├─ skills/image-enhancement-tutor/SKILL.md
├─ docs/presentation-spec.md / local-retrieval.md
└─ tests/run-tests.mjs
```

改 `runtime.js` 后同步 `runtime-v32.js`；改前端后运行 `node scripts/build-client.mjs`。

## 开发

```powershell
npm ci
node scripts/build-client.mjs
node tests/run-tests.mjs
```

## 隐私

课程与学习记录在本机数据目录；调用模型时按会话配置处理对话与工具片段。配置器只从官方源下载组件并校验哈希。

## 许可

Course Studio Non-Commercial License（英文规范文本 [LICENSE](LICENSE)，中文参考译文 [LICENSE.zh-CN.md](LICENSE.zh-CN.md)，冲突以英文为准）：

- **允许**个人学习、教学、科研与非营利组织内部使用；可修改、分发，须保留作者署名（Ritual06 / dsh-course-studio）与许可证。
- **禁止商业或盈利用途**：销售、付费分发、付费服务、商业产品集成，以及任何以盈利为目的的部署。
- **禁止 Claude**：不得用于训练、微调或评测 Anthropic Claude 系列模型，也不得与 Claude Code、Claude API 及基于 Claude 的代理、插件集成或再分发。

KaTeX 字体版权归 KaTeX 项目（MIT），依赖按其各自许可证执行。
