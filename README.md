# 学习模式 · DSH 预设插件

给 DeepSeek Harness（DSH）加一位**读你的课件、按章讲课、当堂测验的课程导师**。讲解以聊天里的教学卡呈现：标题、要点、对比表、时间轴、参数实验和折叠推导都在原位渲染；讲完一章出题，整章答案一次提交，只订正错题，全对并同意后才进入下一章。

当前版本 **3.25.0**。

## v3.25.0 更新亮点

- **解除填空题/打字题输入限制**：移除前端「仅限纯数字」拦截与禁用交卷逻辑；计算题支持自由输入常见单位（如 `10ms`、`4 ms`、`10 毫秒`、`80%`、`1,200 KB`、`1/2`）或「不会」，并正式新增 `text` 填空/简答题型，自由输入文字、公式或推导均可以直接交卷。
- **ChatGPT 级可视化批改与讲题卡**：测验批改不再输出纯文字流水账，改为完整的 `enhance-lesson` 可视化批改卡——顶部环形正确率打分仪表盘 + 逐题对错清单；每道错题先完整重现**原题题干、全部选项（自动标注正确/错选/多选/漏选）与答案对比**，再给出**红色高亮易错点**、**原生交互图解/示意图（`visual`/`figure`）**与分步公式推导。
- **按错因严重程度智能补测与完整补测闭环**：区分轻微失误（单次计算错误、打字误触、笔误 → `minor`，默认**免补测**）与核心薄弱（概念不会、相似概念混淆、公式不会/用错 → `severe`，在同张批改卡下方附新参数变式补测题）；答完补测后同样先可视化打分，仍有错题则重复原题重现、讲解、图解、易错点分析并出全新变式题（不重复一模一样的题）；**补测通过即视为该章过关，无需重做原卷错题**。
- **结章可视化学习进度仪表盘 + 一键「继续学习」按钮**：正确率统计与章节学习进度仅在本章无未解决错题、全部过关（首次全对或补测全部通过）正式结章后展示（前端与后端双重兜底，未结章不提前展示），基于真实交卷与补测记录呈现累计正确率、首次答卷正确率、**近期测验正确率变化 SVG 折线图**、章节环形进度与全课程进度条，底部附带一键 **「继续学习 →」** 按钮直发当前导师会话无缝衔接下一章。
- **插件新版本自动检测与提醒开关**：新增 `lib/update-checker.js` 与 `/course-studio/api/update-check` 接口（兼容 GitHub Releases 与 `master/package.json`，带 6 小时缓存与离线静默降级）；在 **设置 → 学习模式 → 高级设置** 中可开关「自动检测新版本并提醒」（**默认开启**）或点击「立即检查更新」，发现新版本时在讲义卡与设置页顶部温和提醒，支持忽略当前版本或一键关闭提醒。

## v3.24.0 更新亮点

- **全新 7 分区「学习模式」设置页**：按「导师个性化」「教学与讲义偏好」「技能管理」「记忆与上下文管理」「OCR 识别配置」「知识库与检索」「高级设置」分组重构，采用左标签+右控件的现代排版，适配 DSH 深色/浅色/透明主题与 Windows 125%–175% 缩放，无横向溢出，支持恢复默认、取消修改并提示生效时机，旧版 `settings.json` 自动迁移。
- **精细技能管理**：自动发现插件内置、`~/.dsh/skills` 与 `~/.agents/skills` 中的可用技能，支持搜索、筛选、刷新、查看详情与批量启停；精确控制挂载哪几个技能，并将「技能加载」与「技能目录注入」清晰分离。
- **精细记忆与上下文隔离**：实时探测 DSH 宿主注册的第三方记忆与上下文插件（如 MemOS、`dsh-context`、`dsh-free-search` 等），按插件单独启停并在 `agent/pre-step` 与 `systemPrompt` 层双向隔离；明确区分学习模式自身 4 类内置记忆与第三方/其它会话记忆，关闭第三方插件绝不影响错题本与课程进度；高级设置提供上下文预览与预估 Token 消耗。
- **导师人设、11 维风格调节与聊天内记偏好**：内置 9 种导师人设预设并支持自定义人设增删改；11 项独立风格微调与教学策略真正参与提示词组装且默认零额外 Token；支持在聊天中直接说「记住，以后…」「忘掉之前…」调用 `course_tutor(action="preference")` 持久化全局/课程偏好并自动替换冲突旧规则，绝不覆盖手写提示词补充。
- **智能错因分析与知识点诊断**：覆盖 13 类错因分类，保持客观题确定性判分，对互补量混淆（如 20% vs 80%）、单位换算偏差等给出非武断初步推断与追问建议，通过 `course_tutor(action="diagnose")` 跨会话持久化错因、依据、置信度、学员确认状态、补救建议与后续复习结果，不将单次粗心误判为长期知识薄弱。
- **独立 OCR 引擎配置**：分离触发策略（含可调少字页阈值）与引擎选择（自动 / RapidOCR / Windows 系统 OCR / PaddleOCR），实时探测 GPU/显存与各引擎安装/可用/语言/模型路径状态，支持一键测试识别与安装 RapidOCR，显式指定引擎绝不静默替换，默认严格本地离线。
- **连续平滑时间轴与视觉美化**：移除拖动时的离散四舍五入吸附，滑块与白色游标可停留在任意连续浮点位置；改用整组统一覆盖层绘制贯穿多行的 1.75px 红色虚线标记与白色游标，窄段智能短标签彻底告别 `CPU ...` 截断。
- **先思考、再展开完整例题**：新增 `points[].challenge` 协议，将背景、已知条件表格、约束和问题列表直接展示在折叠区外，分级提示、详细过程与最终答案逐级折叠；安全兼容旧版 `expand + steps` 讲义。
- **一键发送答案 + 手写答案图片直接交卷**：接入 DSH 原生会话与图片上传接口（`ctx.sessions` / `ctx.fileUpload`），不碰剪贴板、不覆盖草稿框、精准发送到当前讲义所在会话；答题卡支持点击/拖拽/粘贴上传多张手写解答图、放大预览、指定题号、文字补充，支持纯文字、纯图片及混合交卷。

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

**设置 → 学习模式** 采用 7 个功能分区管理全部配置，保存在数据根目录 `settings.json`（旧版配置自动迁移，保存后明确提示哪些立即生效、哪些下一轮或新建会话生效）：

| 分区 | 核心配置 |
|---|---|
| 导师个性化 | 9 种内置人设预设、自定义人设增删改、11 项独立风格微调（减少/默认/增强）、聊天记住的长期偏好管理、手写提示词补充 |
| 教学与讲义偏好 | 讲授顺序、交互演示/公式推导偏好、自适应难度、先思考折叠题、红蓝术语标记、追问句副标题 |
| 技能管理 | 自动发现内置及 `~/.dsh/skills` / `~/.agents/skills` 技能，搜索/筛选/详情/精确单选挂载，与 `skill-catalog` 目录注入分离 |
| 记忆与上下文管理 | 区分学习模式自身 4 类记忆（课程进度/错题本/掌握度/教学偏好）与真实检测到的第三方记忆/动态上下文插件，按插件独立隔离 |
| OCR 识别配置 | 触发策略（自动/全部/关闭）与少字页阈值、引擎选择（自动/RapidOCR/Windows/PaddleOCR）、GPU/CPU 偏好、环境检测、测试识别与安装组件 |
| 知识库与检索 | 默认检索条数（1–6）、片段 Token 上限（0 为自动）、默认严格过滤弱证据 |
| 高级设置 | 实时上下文注入预览与预估 Token 消耗明细、配置文件路径与一键恢复默认 |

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
├─ lib/settings.js               # 设置、旧版迁移与 HTTP 接口
├─ lib/persona.js                # 9 种人设、11 维风格、教学策略与无冲突提示词组装
├─ lib/preferences.js            # 聊天内长期偏好增删改、作用域与冲突检测
├─ lib/diagnosis.js              # 13 类错因分类、非武断预诊断与补救策略
├─ lib/context-providers.js      # 宿主动态上下文真实探测与 Token 预估
├─ lib/skills-live.js            # 技能发现与按 ID 精确挂载
├─ lib/numeric-answer.js
├─ scripts/setup.mjs / provision.mjs # 配置器与下载器
├─ scripts/ocr-local.py / ocr-paddle.py / ocr-windows.ps1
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
