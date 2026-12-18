# 学习模式 · DSH Agent 预设插件

把真实课程资料做成 DeepSeek Harness（DSH）里一位**有教材、有记忆、能真正阅卷的聊天导师**：按章先读 Markdown 讲义，用完整机制、反例、数值算例、对比边界和考试落点讲透一个考点群；先讲后测，整章答案一次提交；答错写入错题本，订正到当前全对后才放行下一章。讲解留在对话里，以聊天内嵌教学卡呈现。

当前包版本 `3.13.0`。核心特性是**「图解优先、短句讲透」**：讲解先抓矛盾、再放可操作的原生图，最后用短步骤/算式收束，不用大段文字复述机制。讲解级原生 `visual` 有四种：可拖时间轴 `timeline`、可点步骤流程图 `flow`、真实语义表格 `compare`、可拖动参数的实时像素实验 `lab`（滑块调 σ，画面里高斯/双边/中值滤波实时重算，可附权重柱状图），由统一标注层处理时间点对齐、避让与多轨去重。

## 前置条件

- 已安装并运行的 **DeepSeek Harness**（桌面版或 Web 版均可）。
- Node.js ≥ 20。
- 本仓库自带 KaTeX 公式渲染所需字体（`vendor/katex-fonts/`），无需联网下载。

## 安装

1. 克隆本仓库到本地任意目录：

```bash
git clone https://github.com/Ritual06/dsh-course-studio.git
```

2. 打开 DSH 的「插件」管理界面（或对话中让 Agent 使用 `plugin_manager` 工具），安装本地 bundle：

```text
plugin_manager action=install_bundle target=<克隆目录绝对路径>
```

   例如 Windows：`target=C:/tools/dsh-course-studio`。安装会写 profile 配置，属于正常行为。

3. 安装完成后**完全退出并重新启动 DSH**（热重载对本包的运行时入口不可靠，必须重启进程才会加载新版本代码）。

4. 新建会话，在模式 / Agent 预设下拉中选择 **「学习模式」**。已有会话保留启动时的插件版本，不能代替新会话验证。

## 首次使用：准备你自己的课程

仓库不带课程内容，开箱即冷启动。第一次对导师说「开始学」，它会告诉你把课件发给它：

1. 把你的 PPTX / Markdown / TXT（或截图）发给导师，说「把这些资料入库」。`ingest` 动作会把 PPTX 解析成 Markdown、按页保存可查看的嵌入位图，并生成资料索引。
2. 导师读完资料后与你商定章节划分，用 `save_chapter` 建立第一章（讲义 + 可判分题库），随后正式开始。之后随时可以继续 `ingest` 新资料或让导师重写某一章。
3. 想手工管理也可以：课程数据默认保存在 `~/.dsh-course-studio/content/`（Windows 为 `C:\Users\<你>\.dsh-course-studio\content\`），`course.json` 是章节索引（每章含 title、importance、weightHint、examFocus、objectives、file、questionFile），`chapters/*.md` 是讲义正文，`questions/*.json` 是题库（单选、多选、数值三类，支持容差）。可用插件配置 `rootDir` 或环境变量 `COURSE_STUDIO_DIR` 改位置；学习记忆在旁边的 `memory/` 目录。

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
- **13 类原生图解**：`timeline`、`flow`、`compare`、`lanes`（共享区 + 每单元私有块，如进程/线程资源）、`lab`、`matrix`、`plot`、`memory`、`tree`、`sequence`、`code`、`image`、`custom`。`lab` 是可拖滑块的参数实验台（高斯/双边/中值/均值/锐化，实时重算画布）；`image` 支持 PPT 原图热点标注与前后对比；`plot` 画曲线并带滑动读数；预置都装不下时，模型可按规范用 `custom` 自创方块/箭头示意图；`html` 仅作沙箱降级，不参与主题与响应式。
- **真实门禁**：通过以后若重做答错，立即撤销当前通过状态。
- **六份自动维护的记忆**：`memory/overview.md`、`progress.md`、`mastery.md`、`mistakes.md` 由真实作答与读取事件生成；`questions.md`（提问本）与 `teaching.md`（有效讲法）由模型调用 `note` 归档。
- **后续资料入库**：`ingest` 支持 Markdown / TXT / PPTX；PPTX 按页另存原始嵌入位图（PNG/JPEG/GIF/WebP），EMF/WMF 等如实记录为未解包。
- **持续维护教材**：`save_chapter` 支持整章写入/更新，可保留旧题库与通过记录。

## 包结构

```text
dsh-course-studio/
├─ package.json               # 3.12.0；导出导师运行时与聊天内嵌客户端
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
├─ vendor/katex-fonts/        # KaTeX 离线字体
└─ scripts/build-client.mjs   # 客户端重建脚本（esbuild）
```

维护约定：修改 `runtime.js` / `lib/tutor-runtime.js` 后，把改动同步到 `runtime-v32.js` 并重新协调补丁；`index.js` / `lib/tutor.js` 只作兼容导出。修改前端后运行 `node scripts/build-client.mjs` 重建 `client.js`。

## 开发

```powershell
npm install          # 仅 devDependency：esbuild（公式字体已内置）
node scripts/build-client.mjs   # 重建聊天内嵌客户端
node tests/run-tests.mjs        # 回归测试（不依赖 DSH 主进程）
```

## 数据与隐私

- 课程资料、讲义、题库、学习进度、错题、提问本全部写在用户目录的 `~/.dsh-course-studio/`（可用 `rootDir` / `COURSE_STUDIO_DIR` 改位置），不上传任何外部服务。
- 仓库本身不含任何课程内容；`ingest` 导入的资料只保存在你本机。
- 如需清空学习记录，删除其中的 `memory/` 目录即可。

## 许可

MIT（见 LICENSE）。KaTeX 字体版权归 KaTeX 项目（MIT）。
