# 学习模式 · DSH Agent 预设插件

把真实课程资料做成 DeepSeek Harness（DSH）里一位**有教材、有记忆、能真正阅卷的聊天导师**：按章先读 Markdown 讲义，用完整机制、反例、数值算例、对比边界和考试落点讲透一个考点群；先讲后测，整章答案一次提交；答错写入错题本，订正到当前全对后才放行下一章。讲解留在对话里，以聊天内嵌教学卡呈现。

当前包版本 **3.19.0**。支持 18 类原生图解。测验卡列出漏答题号，支持复制部分答案，数值格式有误时先提示修改。复制只生成草稿，发送给导师并交卷后才判分。

跳章学习时，当前章通过后会优先推荐后续未通过的章节，再回到前面补漏。全部章节当前都通过才能结课。提问本中同一章的待回看问题用原文和 `status=resolved` 关闭。

## 跨章查找与证据判断

问“这章的能量守恒和后面光学实验有什么关系”时，先查本章原文，再按需查看相关章节。

~~~json
{"action":"search","chapterId":"ch01","query":"能量守恒","related":true,"limit":1}
~~~

主结果 hits 仍然限定在 ch01。可选的 related 只提供其他已建章节的索引，每章最多一条，总计最多两条。相关章节按共同术语和词的稀有程度排序，过滤重复正文和待核对的片段。shared 给出关联线索，不能据此断言依赖、因果或先修关系。省略 related 时不附加索引。指定 budget 时索引与正文共用预算，优先保留正文。

例如 related 中 sourceId 为 ch04、part 为 7，使用下面的调用核对。part 是来源中从 1 起计的片段序号，读取时不要再加 page 或类型过滤。

~~~json
{"action":"search","sourceId":"ch04","offset":6,"limit":1}
~~~

有 query 时，match 仅说明当前返回列表的首条匹配强度。它无法保证答案正确，也不代表后面的片段。

| match | 如何使用 |
|---|---|
| exact | 原词出现在标题或正文。需检查上下文，特别是缩写和同名概念。 |
| likely | 精排和向量检索均支持。核对限定条件、数据和页码。 |
| weak | 只作查找线索。OCR 文字、待核对结构也归入此类。优先看原图或换用教材术语。 |
| none | 本次没有返回证据。可能未命中、过滤后为空或翻页到末尾。 |

strict 为 true 时对每条候选单独筛选，只保留 exact 或 likely。该模式减少误引，也可能漏掉正确的口语改述。没有语义模型时严格模式只保留符合条件的原词命中。顺序阅读和目录不受影响。

## PPTX 图表和公式

新导入的 PPTX 保留原生表格行列、图表缓存中的系列与数据点、常见 Office 分式、根式和上下标。search 返回片段类型 evidence。传 evidenceType 可只查公式、图表缓存、表格或 OCR，省略 query 可逐段查阅。公式采用带括号的线性表达，复杂结构会提示核对。图表缓存原值可能与幻灯片显示格式不同，缺值不会补零。仅使用包内缓存，不连接外部工作簿。图片文字继续使用可选的本地 OCR。旧转写稿不会自动覆盖。

## 跨学科知识库

用户可直接问“这门课有哪些章节”“第三章有哪些知识点”“时间片轮转在哪一页”。支持 PPTX 提取的文字与备注、Markdown、TXT 和已有 library/index.json 登记的课件转写稿。老式 .ppt 需先转换为 .pptx。Windows 可在导入时为少字页补做本地 OCR，识别内容标为待核对。复杂公式和图表应查原图。题库文件与学生记忆不进入检索范围，课件正文仍可能包含教师给出的例题与答案。

- catalog 列出来源 id、标题与概览。指定 sourceId 或 chapterId 后列出分节、关键词、课件名和页码。长节合并显示 part 至 endPart。关键词从原文提取，可能需要用原词或同义词复查。
- search 用 query 查原词或自然语言问题，可用 budget 调整返回量，默认返回最多 3 段，每段正文至多 720 个字符。limit 最大 6。offset 跳过已读结果。指定 sourceId 并省略 query 可顺序取片段，part 从 1 开始，对应 offset 为 part 减一。page 按源课件从 1 开始，合订本需同时核对 deck。带图的 PPTX 材料可返回对应原图引用。
- 初次查询、保存章节和导入资料时维护 memory/knowledge-index.json。按文件时间、大小和清单元数据复用未变正文，进程内缓存倒排表。查询不会切换章节、计入阅读或改变成绩。故障时先恢复课件与清单，缓存可由原文重新生成。
- 索引含教材原文，按课程数据保护。使用同步盘时注意同步范围。默认 BM25 原词检索，可选本机 GPU 向量召回与精排。详见[本地模型安装、性能测试和 OCR 设置](docs/local-retrieval.md)。发送给导师的检索片段仍计入上下文。

## 读图与分步讲解

新增跨学科参数实验、带预测的分步推演和状态转换。处理机调度与页面置换使用本地计算。可在图解右上角放大，按 Esc 还原。具体字段、边界和示例见 docs/presentation-spec.md。


- 讲解先给问题、机制与结论。展开推导时，在 points 项指定 expand 作为展开标题，或提供三条及以上 steps。核心结论放在 conclusion。
- 时间轴可用方向键、标注、上一个或下一个事件及复位按钮。时间段左闭右开，同一行重叠时提示核对。未标注的空档不推断为空闲。
- 曲线随容器宽度重排。移动鼠标或使用滑块读数，离散折线在相邻点间线性插值，超出定义域显示横线。函数图使用有限采样，间断点附近请结合定义域核对。
- course_tutor 的 status 和 lesson 可传 brief:true，保留学习进度或讲义正文与完整题面，省略冗余路径和图片清单。核对 PPT 原图时省略 brief。工具返回不变更判分规则。

## 前置条件

- 已安装并运行的 **DeepSeek Harness**（桌面版或 Web 版均可）。
- Node.js ≥ 20。
- KaTeX 字体优先使用 vendor/katex-fonts，缺少时使用本地 katex 依赖。

## 安装

1. 克隆本仓库到本地任意目录：

```bash
git clone https://github.com/Ritual06/dsh-course-studio.git
cd dsh-course-studio
npm ci
```

2. 打开 DSH 的「插件」管理界面（或对话中让 Agent 使用 `plugin_manager` 工具），安装本地 bundle：

```text
plugin_manager action=install_bundle target=<克隆目录绝对路径>
```

   例如 Windows：`target=C:/tools/dsh-course-studio`。安装会写 profile 配置，属于正常行为。

3. 安装完成后**完全退出并重新启动 DSH**（热重载对本包的运行时入口不可靠，必须重启进程才会加载新版本代码）。

4. 新建会话，在模式 / Agent 预设下拉中选择 **「学习模式」**。已有会话保留启动时的插件版本，不能代替新会话验证。

## 首次使用：准备你自己的课程

已有课程可直接继续学习。若目录中没有课程，第一次说「开始学」时导师会请你提供课件。

1. 把你的 PPTX / Markdown / TXT（或截图）发给导师，说「把这些资料入库」。`ingest` 动作会把 PPTX 解析成 Markdown、按页保存可查看的嵌入位图，并生成资料索引。
2. 导师读完资料后与你商定章节划分，用 `save_chapter` 建立第一章（讲义 + 可判分题库），随后正式开始。之后随时可以继续 `ingest` 新资料或让导师重写某一章。
3. 数据目录按优先级选用配置 rootDir、环境变量 COURSE_STUDIO_DIR、用户目录 ~/.dsh-course-studio。若用户目录尚无课程和记录，且插件目录里已有课程或记录，则继续使用插件目录。课程清单位于 `content/course.json`，讲义在 `content/chapters/`，题库在 `content/questions/`，学习档案在 `memory/`。每题使用全课唯一题号，建章时省略题号可自动生成。切换数据目录前先备份，插件不会自动迁移原课程。

## 使用

1. 新建会话选择「学习模式」，第一次说「开始学」，导师查询真实状态后给出简短路线；想跳章直接说「先学处理机调度」。
2. 每轮先读当前章，再把一个考点群讲透：机制、白话/反例、数字算例、对比边界、考试落点；题面来自讲义，做完按提示提交字母或数字（可以一次答多题）。
3. 未全对时只订正错题；当前题全部答对并同意后，才进入下一章。全部章节通过才结课。

## 主要能力

- **专属人格**：`prompts/coach.md` 作为完整系统提示（`complete: true`），强制先取资料、不背题、不直接倾倒底稿，也不伪造学习进度。
- **只给必要工具**：进入预设后最终只下发少量工具名（`read`、`read_image`、`skill`、上下文压缩类、`course_tutor` 等），`tool-fs` 仅开放读取文本和图片，禁止在会话中直接改教材或记忆。
- **按章取资料，Markdown 优先**：`lesson` 只返回当前章讲义、公开题面和实际存在的配图路径；答案解析只在服务端 `submit` 后返回，`status` 不泄漏。
- **冷启动友好**：没有课程时 `status` 返回 `empty:true` 与建课指引，导师会先要资料再开讲，绝不凭空编课。
- **可判分的聊天测验**：单选、多选、数字题；缺题、重复题号、错格式不会落成绩。
- **原有 13 类原生图解**：`timeline`、`flow`、`compare`、`lanes`（共享区 + 每单元私有块，如进程/线程资源）、`lab`、`matrix`、`plot`、`memory`、`tree`、`sequence`、`code`、`image`、`custom`。`lab` 是可拖滑块的参数实验台（高斯/双边/中值/均值/锐化，实时重算画布）；`image` 支持 PPT 原图热点标注与前后对比；`plot` 画曲线并带滑动读数；预置都装不下时，模型可按规范用 `custom` 自创方块/箭头示意图；`html` 仅作沙箱降级，不参与主题与响应式。
- **真实门禁**：通过以后若重做答错，立即撤销当前通过状态。
- **六份自动维护的记忆**：`memory/overview.md`、`progress.md`、`mastery.md`、`mistakes.md` 由真实作答与读取事件生成；`questions.md`（提问本）与 `teaching.md`（有效讲法）由模型调用 `note` 归档。
- **后续资料入库**：`ingest` 支持 Markdown / TXT / PPTX；PPTX 按页另存原始嵌入位图（PNG/JPEG/GIF/WebP），EMF/WMF 等如实记录为未解包。
- **持续维护教材**：`save_chapter` 支持整章写入/更新，可保留旧题库与通过记录。

## 包结构

```text
dsh-course-studio/
├─ package.json               # 导出导师运行时与聊天内嵌客户端
├─ cordis.patch.yml           # 声明 preset-image-enhancement（@deepseek-ai/dsh-agent-preset）
├─ runtime.js                 # course_tutor 工具实现（canonical）：status/lesson/submit/next/ingest/save_chapter/note
├─ runtime-v32.js             # 与 runtime.js 同内容的版本化入口，供预设补丁与真实重载使用
├─ client.js / src/client-body.js  # enhance-lesson 聊天内嵌教学卡（构建产物与源码）
├─ client-host.js             # 教学卡客户端宿主入口
├─ index.js                   # 桌面 Host 入口：注册教学卡客户端与运行时
├─ lib/tutor-runtime.js       # 纯 Node 服务：状态、判分、记忆、资料入库
├─ lib/tutor.js               # 兼容入口，re-export tutor-runtime.js
├─ prompts/coach.md           # 完整导师人格
├─ skills/image-enhancement-tutor/SKILL.md  # 按需加载的教学法
├─ docs/presentation-spec.md  # 教学卡的标注与图形规范
├─ tests/run-tests.mjs        # 主流程回归（内容契约、图解归一化、PPTX、入库、交卷）
├─ scripts/preview.html       # 图解静态预览（静态渲染，看排版）
├─ scripts/lab-live.html      # 实验图解真实 React 预览（需要浏览器渲染画布）
├─ lib/numeric-answer.js      # 测验卡与判分端共享的数值解析器
└─ scripts/build-client.mjs   # 客户端重建脚本（esbuild）
```

维护约定：修改 `runtime.js` / `lib/tutor-runtime.js` 后，把改动同步到 `runtime-v32.js` 并重新协调补丁；`index.js` / `lib/tutor.js` 只作兼容导出。修改前端后运行 `node scripts/build-client.mjs` 重建 `client.js`。

## 开发

```powershell
npm ci                          # 安装 esbuild 和 KaTeX
node scripts/build-client.mjs   # 重建聊天内嵌客户端
node tests/run-tests.mjs        # 回归测试（不依赖 DSH 主进程）
```

## 数据与隐私

- 课程和学习记录保存在数据根目录。若插件目录位于 OneDrive 等同步目录，文件可能会随该目录同步。分发插件前检查打包清单，避免包含个人教材和题库。
- DSH 调用模型时会按会话配置处理对话和工具返回的资料。插件的本地存储不代表模型调用离线。
- 更新插件或重置学习档案前，先备份 `content/` 和 `memory/`。同一进程内的预设实例按档案目录串行写入，多个独立进程应避免同时修改同一份数据。

## 许可

MIT（见 LICENSE）。KaTeX 字体版权归 KaTeX 项目（MIT）。
