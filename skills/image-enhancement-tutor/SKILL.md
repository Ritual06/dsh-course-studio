---
name: image-enhancement-tutor
description: 学习模式的教学方法与 enhance-lesson 图解及先思考折叠题字段规范。首次系统教学、需要选择或核对图解或设计先思考例题时使用。
---

# 让学生能独立重做

先找学生会在哪一步猜错。术语第一次出现时，紧跟一句解释它解决什么问题。用同一组小数字贯穿预测、操作和验证，最后只改一个条件问结论还成立吗。若用户说没听懂，先分清卡在概念、因果还是计算，换一种表示方式演示那个缺口。

可用同一方法讲理科和文科。例如固定路程，把速度提高两次，对比各自节省的时间。分析史料时只改一个条件，请学生找出哪条推论不再成立，明确区分原文与反事实假设。

## 先思考、再展开的例题字段（points[].challenge）

当某个小节需要让学生先动手算或先判断再看解答时，使用 `points[].challenge`，确保题目条件完整外显、提示与答案分级折叠：

- `title`：例题标题，如「动手算一算 · 抢占能让 B 提前多少？」
- `context`：题目背景、假设前提（如「假设采用单核 CPU，忽略上下文切换开销，B 的优先级高于 A。」）
- `givens`：已知条件与参数，可写表格 `{columns:["任务","到达","执行","优先级"], rows:[["A","0 ms","8 ms","低"],["B","2 ms","2 ms","高"]]}`，也可写字符串数组 `["条件 1","条件 2"]`
- `note`：额外约束或单位说明（如「B 必须在到达后的 3 ms 内完成。」）
- `questions`：要求学生回答的明确问题数组（1–5 项），展示在折叠区外
- `hints`：分级提示数组（第 1 条为思考方向，第 2 条为关键公式或关键步骤），默认折叠
- `steps`：详细解题过程数组（每项可为字符串或 `{text, math}`），默认折叠
- `answer`：最终答案与总结，默认折叠

严禁把已知参数、数值、假设或问题目标藏进折叠区里，也严禁在折叠区外泄露最终答案。

## 可视化批改讲评与按错因分级补测（grading / mistakes / stats / progress / continueAction）

无论是首次整章测验还是答完补测，都必须输出完整 `enhance-lesson` 批改卡（禁止纯文字判分）：
- `grading`：`{percent, score, maxScore, scoreUnit, correct, wrong, total, passed, isRemedial?, summary, items:[{no, label, correct, statusText}]}`；补测批改时设 `isRemedial:true`。
- `mistakes[]`（首次测验与补测错题均适用）：先原题重现（`no`, `questionNo`, `type`, `scoreText`, `prompt`, `options`, `yourAnswer`, `correctAnswer`），再讲评（`heading`, `severity`, `needsRemedial`, `causeLabel`, `pitfall` 易错点, `explanation`, 必要时嵌入 `visual` 或 `figure`, 可选 `steps`, `remediationNote`）。
- **错因分级与新题补测**：计算错/打字误触/笔误设为 `severity:"minor", needsRemedial:false`（免补测）；概念不会/混淆/公式不会设为 `severity:"severe", needsRemedial:true`，并在下方 `quiz` 出 1–2 道**全新变式补测题（绝不复用原题或上一轮一模一样的题）**。补测过了就算过了，**严禁要求学员重做原卷错题**。
- **结章才显示 `stats` 与 `progress`**：只有当本章全部答对、或补测全部通过/仅剩轻微笔误免补测而正式结章（`chapterCompleted:true`）时，才使用 `submit` / `remedial_submit` 返回的 `cumulativeStats` 与 `chaptersProgress` 输出 `stats`、`progress` 和 `continueAction`；存在未通过错题或下方附带补测 `quiz` 时严禁输出 `stats`、`progress` 与 `continueAction`。

## 选图与字段

每个 visual 含 type、title，可用 lead 提一个观察任务。标签用短语，长解释放在详情或图下。数字写数值，时间、坐标与单位统一。以下是字段速查，按实际题材选用。

- experiment 探索定量关系。controls:[{id:"v",label:"速度",min:20,max:120,step:5,value:40,unit:"km/h"}]，outputs:[{label:"120 km 用时",expr:"120/v",unit:"h"}]。变量用单个小写字母（e 保留），显式乘号。核对单位和定义域。
- simulation 用于公式、算法、历史或语法推理。steps:[{label,question,why,math,cells,active}] 至少两步，label 必填，其余可选。question 用于揭晓前预测；cells 是当前完整状态的短文字数组，active 是高亮下标数组，从 0 开始。只展示经验证的推演。
- state 演示状态与条件分支。nodes 为状态名数组，start 为初始下标，transitions:[{from,to,event,why}]，下标从 0 开始。
- scheduler 单核无切换开销，algorithm 选 FCFS、非抢占 SJF 或 RR，quantum、processes:[{id,arrival,burst}]。paging 用 algorithm:FIFO/LRU/OPT、frames 和 refs 整数数组。以上两种只填初始条件，由本地重算。
- timeline 比较时间分配。max、unit、start、step，tracks:[{name,total,rows:[{label,segments:[{from,to,label,tone}]}],markers:[{at,label}]}]。每行一个对象，左闭右开，间隙无数据，空闲请显式写 idle。tone 取 compute/io/wait/system/done/idle，表示活动类别，不要用 system 代替第二个任务的颜色。同类计算段用 series 区分任务（a、b、c），label 写清任务名（较窄时间段可用简短标签），跨轨保持一致。最多四轨，每轨四行、四个标注，每行十六段。
- flow 解释因果链。nodes:[{label,detail}]，2–6 步，每步指出输入、变化或结果。compare 做条件对照，columns 为 2–4 个列名，rows 为等长二维数组，首列放比较维度。
- sequence 看谁先通知谁。actors 为角色名数组，messages:[{from,to,label,detail,dashed}]，下标从 0 开始。lanes 区分共享和私有，shared:{label,items:[字符串]}，lanes:[{label,cells:[{label,sub}]}]。
- plot 看连续关系。x 和 y 各含 label,min,max。curves:[{label,expr}] 或 [{label,points:[[x,y],…]}]，可加 markers:[{x,y,label}]。表达式用 x、pi、e、显式乘号、^、sin、cos、exp、ln、log（常用对数）、sqrt、abs。折线按给定顺序连接，按 x 递增列点。说明定义域，避免跨断点连线。matrix 用 panels:[{label,rows:[[数值]],highlight:{row,col,h,w}}]，下标从 0 开始。
- lab 是合成像素实验。controls:[{id,label,min,max,step,value}]，panels 至少两幅，原图 {kind:"source"}，高斯 {kind:"gaussian",sigma:"控件id"}，双边用 sd、sr，中值 median 和均值 box 用固定 radius，锐化 sharpen 用 sigma、amount。不要把合成图当课件原图。
- memory 用 blocks:[{label,size,from,to,note}] 示意地址分区。tree 用 nodes:[{id,parent,label}]，根省略 parent，path 为节点 id 数组。code 用 lang、code 字符串和 steps:[{label,lines:[行号],note}]，行号从 1 开始。
- image 用 ref 和 hotspots:[{x,y,label,note}]，坐标为百分数。前后对照用 compare:{before,after} 两个真实 ref。普通配图用 point.figure:{ref,caption}。custom 用 width,height,shapes，方块 {kind:"box",x,y,w,h,label}，连线 {kind:"arrow",from:[x,y],to:[x,y]}。文字与线留间距。html 仅在原生类型无法表达时用独立静态内容，避免外部资源。

自检时用手算复核一组读数，逐行对照时间总量、单位和端点。无法确认的数值不要画成确定事实。

## v4.0 学科可视化

为每个具体知识点自主选择最合适的解释。讲义 points 和错题 mistakes 可用 "visual":"auto" 匹配中文主题或用 {"type":"studio","topic":"酸碱滴定"}。精确绘图按需读取 docs/studio.md 的对应模型，保持默认值省略，不输出逐帧数据。数据型演示只用材料中的原文、时间、来源与数值。把默认模型参数称为教学示例。化学实验演示区分器具、操作、现象与结论。
