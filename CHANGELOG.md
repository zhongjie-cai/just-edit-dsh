# Changelog

本插件的版本记录。格式参考 Keep a Changelog；版本号即 `package/package.json` 的 `version`，也是 bundle 安装身份的一部分。

## 0.8.11 — 2027-01-02
- **☰ 与 ⚙ 改成真正的开关**（用户反馈：☰ 只能打开列表，再点不会关）：真正的原因是面板在"还没有打开任何文档"时会**自动展开列表**，所以第一次点 ☰ 看起来毫无反应（只是把已经打开的东西再设一次"打开"），要收起来只能去找列表里的 ✕。现在：面板不再自动弹列表（未选稿件时的空状态里本来就有「稿件列表」按钮，入口仍然一步直达）；☰／⚙ 再点一次即收起，并带 `aria-expanded` 与按下态底色（`.je-btn-on`），点起来有"它正开着东西"的反馈；两者互斥（开一个会关另一个）的行为保持。
- 测试 103 项：新增开关往返测试（开→关→再开、`aria-expanded` 与按下态、两个浮层互不叠加）。

## 0.8.10 — 2027-01-01
针对"agent 改稿后内容区偶尔变成空白页，点重载才恢复（但回到页首）"与"发送超时报 `session/prompt failed: Failed to fetch (gateway/internal)`"：

- **后台刷新不再覆盖好内容**（这就是空白页的直接机制）：由 `changes` 帧触发的静默重读，如果**读失败**（外网/隧道丢一次请求）或**读到空内容**（很多写法是先把文件清空再写入，正好被读到），以前都会把当前渲染换成错误/空状态；现在**保留屏上内容与阅读位置**，只在正文上方显示一行提示（「自动刷新失败（连接可能断了），已保留当前内容。」／「读到空内容（文件可能正在被写入），已保留当前内容。」）并附「重新读取」。只有**显式打开**文档时才允许进入错误态。
- **⟳ 保留阅读位置**：手动重载以前相当于从头打开（`restoreTop` 为空 → 滚动归零），现在传回记住的滚动偏移，恢复内容不再以跳到页首为代价。
- **发送重试之间加退避**：`gateway/internal / Failed to fetch` 这类传输失败会在 400ms、1500ms 后再试（立刻重发往往撞上同一条已死的 keep-alive 连接）；退避后再检查一次"是否已被接手"，已接手就收尾且不重发。
- **错误文案可行动**：传输错误不再直接抛 `Failed to fetch`，而是说明"这条请求可能已送达也可能没有、文本已保留、确认后可再点发送（Host 按请求身份去重不会重复入队）"，原始信息附在后面。
- 测试 102 项：新增"监听触发的重读失败 → 内容仍在 + 提示出现 + reload 恢复且保留 scrollTop 320"、"读到空 → 不覆盖 + 提示"、"退避间隔确实存在"。

## 0.8.9 — 2027-01-01
针对"外网经 frp 隧道登录：列表/文档第一次卡住，关掉插件 tab 重开就很快；发送请求第一次一定卡在『发送中』，取消后重发就秒发，而 agent 那边其实收到了"：

- **依据（读官方包文档核实，不是猜）**：
  - `@deepseek-ai/dsh-api-session-controller`：「Acceptance acknowledges insertion, **not execution or completion**」⇒ `session.prompt` 正常应在**入队时**就回执；卡住说明**响应在路上丢了**，而不是 agent 慢。同段：「Prompt retries use the request identity… concurrent retries accept one input」⇒ **重发同一请求不会重复入队**，因此自动重试是安全的。
  - `@deepseek-ai/dsh-api-gateway`：所有 Remote 流共用一条 `/api/remote.mux` WebSocket；写队列超过 `streamOutboxBytes` 时「**every stream on the connection pauses reading its source**」⇒ 隧道拥塞时几条长流会互相拖累；而 unary 调用走 HTTP，与流分开。
- **发送不再死等回执**（`submit.ts`）：每次尝试 8 秒截止；**期间持续观察会话**（我们的请求文本出现在 `pendingSubmissions`，或会话由空闲转运行）——一旦观察到"已被接手"就立即收尾，不等那个可能永远不会来的回执；观察不到则**重发同一条请求**（Host 按请求身份去重）最多 3 次；仍无回执且无观察 → 明确报错「请先确认会话里是否已出现这条请求，再决定是否重发」，并**不再把对话框卡在『发送中』**。判定为已送达时面板顶部显示一行提示：「没收到回执，但会话已接手这条请求（没有重复发送）」。
- **文件调用**：`callWithin` 增加**一次透明重试**（仅针对 `client/timeout`）——半开连接下第一次请求往往有去无回，重一次即可恢复，读操作幂等所以安全。
- **⚙ 新增「实时监听文件变化」开关**（默认开）：关掉即不再保持任何 `changes` 流（面板头部指示灯变 ◌），改稿后用 ⟳ 手动刷新；用于拥塞隧道换取响应速度。开关存浏览器 `just-edit-review:watch`。
- **根目录监听流断线后会自动重开**（退避 1s→15s，收到过帧则重置）：以前流一断，列表新鲜度就永久失效而用户只感觉"它不更新了"。
- 测试 99 项：`callWithin` 重试/不重试真错误、`submitWithRecovery` 四路（回执胜出／观察到送达即收尾且不重发／无观察时重发同一请求后成功／最终失败时报错），挂载测试：回执丢失场景下对话框关闭 + 提示出现 + **没有重复发送**；监听开关关闭后不再开新流、表头指示灯变 off、重新打开会重新挂上流。

## 0.8.8 — 2027-01-01
- **「改到多远」变成对话框里的选择**：原来这句话焊在每个动作的收束句里（「要求：只改动该处及保持上下文通顺所需的最小范围，不改文件其余部分…」），用户没法按请求放宽。现在对话框有**改动范围**四档：**当前段落（默认）／当前文档／当前目录／当前工作区**，消息末尾的限定句按所选自动生成；每个按钮的悬停提示就是将要发送的原句，发送前能核对。选择记在浏览器（`just-edit-review:scope`），首次默认「当前段落」。
  - 段落＝只改这一段及衔接所需最小范围；文档＝本文件内可自由重排（含前后段落、小标题、结构），不碰其它文件；目录＝可在本文件与同目录稿件间搬动/合并/重命名该目录内文件，不越目录；工作区＝整个工作区在范围内（可新增/改名/删除文件），要求先说明打算改哪些、完成后列出实际改动。
- **消息收尾拆成两行**：`action.note.*`（动作说"怎么改"，自定义动作回退 default）＋ `scope.line.*`（范围说"改到哪为止"），不再一行混两件事。
- 测试 91 项：`buildReviewMessage` 逐档断言（只带所选那一档、不带别的档；未知档位退回段落），挂载测试断言四档按钮、默认段落、切换后消息内容替换、偏好写入 localStorage、同一面板下一次请求沿用上次的档位。

## 0.8.7 — 2027-01-01
- **远端不再"卡住不动"**（用户报告：手机上打开面板常卡在加载页，关掉整个 tab 重开才好）：
  - 每个一次性 wire 调用现在有 **12 秒截止**（`callWithin`）：半开的连接（手机网络、宿主不再应答）不再让面板无限转圈，而是变成可见错误（列在"N 处目录读取失败"的提示里，可重试）。
  - 整棵树的爬取再加 **60 秒墙钟预算**（`MAX_WALK_MS`），到点停手并保留已发现条目。
  - **列表缓存 + 边缓存边刷新**：上一次成功的列表按会话存进 localStorage（最多 600 项），面板打开时**立刻**显示它，同时后台重扫；重扫期间显示进度条与"先显示上次结果，正在刷新…"。
  - 打开列表（☰）**不再顺带重扫**（远端每个目录一次往返）；列表头部新增 **⟳ 重新扫描** 按钮按需刷新。
  - 目录变化触发的自动重扫**节流到最少 5 秒一次**（agent 写文件、git、构建都会连续推 change 帧；旧代码每帧重爬一遍树，远端上会把面板饿死）。
- **列表扫描进度条**：扫描中显示真实进度条（按已扫目录数 / 240 上限），`role="progressbar"` + `aria-valuenow`，并有轻微流动纹理表示"在干活"；`prefers-reduced-motion` 下关闭动画。
- **打开列表时跳到正在看的稿件**：长列表里"下一文档"就在当前项附近，不必从顶上找（`data-je-file` 行属性 + `scrollIntoView({block:'center'})`）。
- **列表过滤**：类型下拉（全部 / 只显示 MD / 只显示 TXT）；**包含 / 排除**各一个输入框，回车变成一个可点击删除的 label（排除类 label 虚线边框区分）；输入项**能编译成正则就按正则**（忽略大小写），不能编译（半截输入）退回子串匹配，绝不抛错。筛选条件存进浏览器（`just-edit-review:filters`），可一键"清除筛选"。
- 测试 89 项：新增列表筛选单测（类型分组、正则/坏正则回退、include 取交集、exclude 取反）、`callWithin` 截止与中止单测、挂载测试（缓存列表在卡死的 wire 上立即出图 + 进度条 + 停止扫描保留条目、类型下拉、label 增删、跳到当前稿件）。测试脚手架的 `useTabInfo`/`useSession` 改为**订阅驱动**（navigation 自己触发重渲染，不再靠点无关按钮）。

## 0.8.6 — 2027-01-01
- **引文精确到实际选中的字符**：之前"段落里选几个字、点修改后整段被当作引文"——因为引文取的是**所在块的源码行**。现在面板把 DOM 选区映射回源码：新增 `markdown/quote.ts`（渲染文本 → 源码位置的**回溯对齐**：只跨过渲染时不显示的记号/空白，或整段无文本的平衡组如链接目标；取最左一致解），只有当选中片段自身的映射**连续**（空隙仅为 `**`、`_`、空白这类）才采用源码切片，否则退回引你看到的文字——不猜、不扩大。整块被选中（整段、整条列表项）时仍走源码行（保留 `#`、列表记号）。对话框标题现在标明是哪种：「引用为 Markdown 源码」／「引用为你选中的文字」。
- 测试 81 项：新增 6 条对齐单测（段中选字、跨越 `**`、链接标签 vs 跨越链接构造、软换行、不可对齐、越界）+ 1 条端到端（jsdom 里段中选「缓缓站」→ 对话框预览与发出的消息都只有这三个字）。

## 0.8.5 — 2026-12-31
- **内置动作集改为「修改 / 增加 / 删除」**：原「调整」与「修改」语义重复。「增加」= 在所选位置**补写**新内容（不改写、不删去其它段落），收尾约束换成 `prompt.constraint.insert`；自定义动作的约束回退键由 `adjust` 改名 `default`（与具体动作解耦）。历史消息不受影响：内联跳转芯片只认 `【稿件审阅 · …】` 表头，自定义动作存于 localStorage 也不涉及内置 id。
- **CI 与发布流水线**：新增 `.github/workflows/ci.yml`（每次 push / PR：`npm ci` → `npm test`，并断言仓库内 `package/client.js` 与源码同步）与 `.github/workflows/release.yml`（手动触发，选 patch/minor/major：写版本号 → **要求 CHANGELOG 已有该节** → 重新构建产物 → 跑测试 → `npm publish` → 提交并打 `v<版本>` 标签 → 建 GitHub Release 并附 tgz）。门槛脚本 `tooling/changelog.mjs`；`package.json` 加 `publishConfig.access: "public"`（scoped 包发布不再需要 `--access public`）。
- **修掉 CI 首跑报的「产物与源码不一致」**：`build.mjs` 的 css-text 插件拿**绝对路径**当模块 key，esbuild 会把它打印成 `// css-text:D:\Code\…` 头注释写进 `client.js` ⇒ Linux runner 上重建成 `// css-text:/home/runner/…`，字节必然不同（本地永远测不出来）。现在 key 是**仓库相对、正斜杠**路径（`css-text:package/src/client/panel.module.css`），产物跨机器可复现；另加防回归测试（扫描产物里全部模块头，禁盘符/反斜杠/绝对路径），并让该 CI 步骤失败时打印前 60 行 diff。

## 0.8.4 — 2026-12-31
- **面板 ⚙ 显示插件版本**：设置视图底部新增「插件版本 v<x.y.z>」一行，反映**当前浏览器已加载**的那一份；版本号在构建时由 `package/package.json` 经 esbuild `define` 打进 `client.js`（与模块 id 同一真源，见 `src/client/version.ts`），并加了构建断言（包名与版本号都在产物里、无残留 define 占位符）。
- **选区动作条改到所选文字下方**：原先默认浮在选区上方，与浏览器/手机自带的选区菜单（iOS 气泡、Android 操作条、Chrome 弹窗）撞位；现在默认在下（间距 8px），只有下方放不下时才翻到上方，两侧都放不下时贴着面板底部。位置计算抽成纯函数 `selbarPlacement`（4 个单测），并用实测宽高二次校正（本地化后按钮变长也不会溢出）。

## 0.8.3 — 2026-12-31
- **修复慢 wire 下列表"卡在正在列举稿件"**：列举改为**边爬边出结果**（每个目录返回即更新列表，显示"已扫描 N 个目录…"），并新增**「停止扫描」**（保留已发现条目）。
- **剪掉重目录**：`node_modules`、`dist`、`build`、`out`、`target`、`coverage`、`vendor`、`__pycache__`、`.venv`/`venv`、`.next`/`.nuxt`/`.cache`/`.turbo`/`.pnpm-store`/`.gradle`/`.m2`/`.parcel-cache` 等不再进入队列（远程客户端每个目录都是一次往返，手机浏览器上这正是分钟级卡顿的主因）。
- **列举调用封顶** `MAX_WALK_CALLS = 240`：到量即停并标记"列表已被截断"，不会无限爬。

## 0.8.2 — 2026-12-31
- **DSH Go 手机适配兼容**：行内跳转芯片声明 `data-dsh-adapt="off"`，退出 DSH Go 在 `pointer: coarse` 下对 main 内控件强制的 44×44 触点（会破坏它在文字行里的排版）；审阅卡片的按钮保留适配。文档记录抽屉布局下右侧栏改走 drawer 开关。
- 文档补充运行时实证：宿主 `Config.listConfigs` 有条目、客户端 `plugins.row.config` 插槽 occupant `active: true`、DSH Go 复用外部 `dsh web` 实例、令牌只随 launch URL 分发（本机无 `~/.dsh/web.token`）。

## 0.8.1 — 2026-12-31
- 许可定为 **MIT**（`package/LICENSE`），补 `package/README.md`（npm/插件页向）与仓库 `README.md` 重写。
- 文档：DSH Go 引擎模型更正为**两类**——移动端本机引擎把官方 DSH 钉在 `0.3.0-rc.2`（`runtime/locks/` + sha256），桌面 "This computer" / SSH 用用户自己安装的 DSH。新增版本门槛的三条路线（当前选 A：只保证 0.4.x）。

## 0.8.0 — 2026-12-31
- **包名改为可发布的 `@zhongjie-cai/just-edit-review`**（原 `@local/just-edit-review`），去掉 `private`，补 `repository`/`bugs`/`homepage`/`keywords`。
- 身份单一真源：`package/package.json` 的 `name` 驱动 `build.mjs` 的 module id、`sync.mjs` 的安装目录、`index.ts` 的 `PACKAGE_ID`/`ROW_ID`（含 `plugins.row.config` 的 key）与 `cordis.patch.yml` 的 `name`。换 scope 只改一行。
- profile 里卸载旧 `@local` bundle，避免面板被装两份。

## 0.7.3 — 2026-12-31
- 新增 `docs/DSH-GO.md`：安装路径（tarball / 插件市场 / `dsh plugin add`）、12 项验证清单（并标注每项当前验证状态）、降级矩阵、分发方式；DESIGN §9 按本机证据重写。

## 0.7.2 — 2026-12-31
- 锚点精确到第 N 个同名标题（`headingAnchors` 与渲染器同一遍历与去重，按序号揭示）；`-` 不敏感容错匹配（`#ab` 命中 `A.B`）；找不到目标不再给可点条目。
- **修复潜在崩溃**：`renderList` 引用了未传入的 `seen`（列表项内出现标题/嵌套块时会 `ReferenceError`）。

## 0.7.1 — 2026-12-31
- **文档内 `#锚点` 跳转**：标题渲染带 `id`/`data-je-slug`（保留中文与任意文字脚本，重复标题加 `-1`），点击滚动到该标题并闪烁。

## 0.7.0 — 2026-12-31
- **稿件内链接可跳转**：`resolveDocLink` 按所在文档目录解析相对链接（`/` 开头按工作区根，`.`/`..` 折叠，剥 `#`/`?`，解码 `%xx`）；目标为稿件 → 面板内打开（保持工作区相对身份），其它类型 → 交给右侧栏（内置预览或开启接管后的本面板）。悬停显示解析后的目标。

## 0.6.1 — 2026-12-31
- 内联图片的 `readBytes` 也带上执行主机 `hostId`（相对 location 仍按绝对 `baseFile` 解析）。

## 0.6.0 — 2026-12-31
- **远程执行主机会话支持**：`sessionWorkspace` 读 `workingDirectoryHost` 投影（`{ id, cwd }`）→ 根目录取 `cwd` 并在每次文件调用带 `hostId`；解析地址里的 `?host=`；右键菜单 `target.hostId` 作为单次覆盖；跨主机时保留绝对路径。store 每次调用惰性重解析（会话中途换主机立即生效）。

## 0.5.0 — 2026-12-31
- **插件详情页「设置」**：注册 keyed slot `plugins.row.config`（key `<包名>#just-edit-review`），提供 `summary`（一行摘要）与 `page`（开关+说明）两种视图；与面板 ⚙ 的开关同一状态源、互相订阅。

## 0.4.0 — 2026-12-31
- **右键菜单「用审阅面板打开」**：`contextMenus.register({ target: 'file' })`，只对 `.md/.markdown/.txt` 出项，与接管开关、Shift 无关；菜单 target 的绝对路径按会话根还原、保留行号。`inject` 增加 `contextMenus`。
- 面板 ⚙ 弹层更名为「审阅面板设置」，接管开关置于首行（原先被"自定义动作"标题掩盖）。

## 0.3.0 — 2026-12-31
- **适配 DSH 0.4.0-rc.2**：Workspace Files 六个 RPC 改收绝对 `WorkspaceLocation`（`{ path, hostId? }`）→ 面板保持工作区相对身份，调用点用 `absoluteUnder` 拼接；Session Controller 移除 `/client/directories` → 根目录改读 `session.workingDirectory()`。`engines.dsh` 升到 `^0.4.0-rc.2`。
- 全局接管 `.md/.txt`：tab 类型在 `extension` 档 claim `dsh-resource://file/...`（内置预览在 `fallback` 档被胜过），`canOpen` 受**接管开关（默认关）**与 **Shift+点击**（document 捕获阶段记时间戳，claim 同步读取）门控；面板可按 `navigation.address` 打开稿件。
- 修复：`params.line` 在文件树 `openResource`（无 params）时读 `undefined.line` 崩溃；`scrollIntoView` 缺失环境下的防护；chat 地址绝对路径的相对化。
- 测试侧：Node 26 的实验性 `localStorage` 会遮蔽 jsdom 实现，`tests/panel-mount.test.ts` 加内存 Storage 兜底。

## 0.2.0 — 2026-12-30（v1.1 批量）
- 发送方式**排队 / 打断（steer）**；`.txt` 稿件与列表搜索；**自定义动作**（名称+指令，随浏览器保存）与消息模板；键盘选区与焦点陷阱。
- 宿主侧 **`review_request` 工具**（零依赖纯 JS，任何客户端可见）；聊天流里的**专属审阅卡片**（`tool.call.toolview` keyed slot）；卡片点击 → 在面板中打开并定位闪烁；面板发出消息的**内联跳转芯片**（`userText` 规则 + `conversation.user.text.node`）。
- 修复：未声明 `sidebarRight` 时 Cordis `AccessError` 令整个激活中止（卡片与标签消失）；tab 标题空白（标题 seat 覆盖假设注入了 `t`）。

## 0.1.0 — 初版（M0–M4）
- 右侧栏「稿件审阅」面板：递归列举与渲染稿件、选区 → 动作 → 描述对话框 → 结构化消息发送；实时跟进重渲染与变化闪烁、跳变化处；滚动记忆、会话状态与排队数显示；本地图片内联；列表错误可见与重试；面板错误边界。
