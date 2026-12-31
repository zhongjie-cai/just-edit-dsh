# 稿件审阅（just-edit review）

把 just-edit 的「浏览稿件 → 选中 → 让 AI 改 → 实时跟进」体验带入 DSH Web GUI。

## 功能

- 右侧栏「稿件审阅」标签：递归列举当前会话工作目录下的 `.md/.markdown/.txt` 稿件（跳过隐藏条目与 `node_modules`/`dist`/`build` 等重目录；列举**边扫边出结果**并显示"已扫描 N 个目录"，可随时**停止扫描**；单次列举最多 240 个目录，超出即标记"已截断"），列表内置**搜索框**（按路径子串过滤并显示命中计数）；点击阅读，类 Word 排版渲染（Markdown 子集，不执行原始 HTML；`.txt` 按行分段呈现）；稿件内引用的本地图片（png/jpg/gif/webp/svg…）自动内联显示。
- **稿件内链接可跳转**：正文里的相对链接不再只是外观——渲染时会把它解析成实际目标（相对路径按**所在文档的目录**解析，`../`、`./` 正常折叠；开头的 `/` 按**工作区根**解析，即仓库内常见的写法；`#fragment`/查询会被剥掉，`%20` 等编码会解码），鼠标悬停显示目标路径，点击：目标是 `.md/.markdown/.txt` 就在**本面板**打开（按工作区相对身份跟踪，列表同步高亮）；是图片/代码等其它文件则把资源地址交给右侧栏，由内置预览（或开启接管后的本面板）承接。远程执行主机会话里，解析与打开都带着该主机。**`#锚点` 也支持**：标题生成 GitHub 风格 slug（保留中文等任意文字，重复标题自动加 `-1` 后缀），点击滚动到该标题并闪烁；`#第二节-1` 精确指向第二个同名标题，`#ab` 这类少写连字符的拼法也能容错命中 `A.B`；找不到目标时**不**给出可点条目（不会留死链）。悬停 title 会显示命中的标题与其 slug。
- 在正文中选中文字（**鼠标拖选或键盘 Shift+方向键选区都会**浮出动作条；动作条停在**所选文字下方**，避开浏览器/手机自带的选区菜单，只有下方放不下时才翻到上方）→「**修改 / 增加 / 删除**」（「增加」= 在所选位置补写新内容；原「调整」与「修改」语义重叠，已替换），以及你在「⚙ 自定义动作」里添加的**自定义动作**（按钮名 + 指令，随浏览器保存）→ 描述对话框（描述可留空）→ 确认后组装成一条结构化用户消息发送到当前会话，agent 按常规方式改稿。引用的原文**精确到你实际选中的字符**：面板把选区映射回源码（跳过渲染时不显示的记号），所以一段里只选几个字就只引那几个字；若选中片段自己跨过 `**`、`_` 这类记号，引文保留源码形式；若跨越链接目标、图片这类"不属于选区"的构造，则退回引你看到的文字。完整选中一个块（整段、整条列表项）时仍引**源码行**（含 `#`、列表记号）。对话框标题会标明是哪种：「引用为 Markdown 源码」或「引用为你选中的文字」。
- 对话框内置**发送方式**开关：「排队」（追加一轮）或「打断」（steer，注入当前运行中的轮次；agent 空闲时自动退回排队）。选择随浏览器记忆。
- agent 或外部编辑器改动稿件文件时，面板自动重新读取并重渲染，并短暂高亮变化块（可在「已更新」提示处一键跳到变化处）；刷新时保持你正在阅读的段落不漂移；每个会话记住最后打开的稿件与滚动位置；面板头部显示会话状态（空闲 / 运行中）、本面板排队请求数与自动跟进指示灯。
- agent 执行期间可继续切换其他稿件、继续发起新请求（排队或打断）。
- **`review_request` 工具（宿主侧）**：agent 可在**任何界面**（Web、原生客户端、TUI、无头）发起一次结构化审阅请求——指定稿件文件、行区间、段落原文与审阅诉求；请求以「【稿件审阅 · 动作】」块写入会话记录，人类在任何客户端都能看到并回复（在面板里选中回复，或直接在对话里说）。在 Web GUI 的聊天流中，该调用渲染为**专属审阅卡片**：动作徽标、可点击的文件+行号（点它在右侧**审阅面板**中打开该稿件、滚动到目标行并高亮闪烁）、审阅诉求与段落引文。审阅请求因此不依赖网页面板存在。

## 用法

1. 在包含稿件的工作区打开一个会话；
2. 右侧栏 → 新建标签 → 稿件审阅（或经引导页卡片打开）；
3. 选择稿件（可用搜索框过滤）→ 选中文字 → 选择动作 → （可选）填描述、选「排队/打断」→ 发送；
4. 「⚙」按钮打开自定义动作编辑器：加一个按钮名（如「扩写」）和一条指令即可让 agent 按你的模板执行；
5. 对 agent 说"把第 3 章的结尾发个审阅请求"，它可调用 `review_request` 在任何界面把审阅请求送到你面前；
6. 观察状态条与文件自动跟进。

## 限制（当前版本）

- 只读面板：一切修改由 agent 完成，不支持浏览器内编辑保存、标注持久化、Git 界面（见上游 just-edit）。
- 大文件按宿主分页上限截断渲染并有提示。
- `review_request` 是"请求人审阅"，不自动改文件；在 Web GUI 的**聊天流**中它渲染为专属审阅卡片（标题 + 动作徽标 + 可点击的文件/行号 + 段落引文，点击落到右侧审阅面板并定位行）；没有加载本插件 Client 半区的界面回退为通用工具行。面板内暂无独立卡片。
- **发出消息的内联跳转**：面板发出的那条「【稿件审阅 · 动作】…」用户消息，其**标题行**在聊天流里也渲染为可点击芯片（Client 注册一条 user-text 规则 `id: just-edit-review` + `conversation.user.text.node` keyed 组件），点击同样在审阅面板中定位该段落；规则按已配置的动作标签锚定、从 `：` 与 `（）` 提取路径与行号，跨语言稳健。
- **全局文件链接接管（`.md`/`.txt`，默认关）**：审阅面板的 tab 类型在 `extension` 档声明 claim `dsh-resource://file/...` 资源地址（内置文档预览在 `fallback` 最低档，按设计被我们胜出）。是否真的接管由 `canOpen` 决定：**接管开关（面板 ⚙ 里的"接管 Markdown/文本文件"，默认关闭）** 打开后，任何指向 Markdown/文本文件的链接（agent 正文、文件树、diff）都改在审阅面板打开；关闭时，**按住 Shift 点击** `.md/.txt` 也会直接进审阅面板，其余走内置预览。Shift 判定靠 document 捕获阶段记录"最近一次 Shift 点击"时间戳，`canOpen` 在同一点击的同步 claim 里读取——无需从 DOM 反解路径。图片、代码等其余类型永不接管。引导页与卡片走页地址（`sidebar://just-edit-review`），不受 `canOpen` 约束。chat 层的 body 链接地址里是**绝对路径**（`/D:/repo/README.md`），面板按会话根目录（`sessionWorkingDirectory` 防御式取 `workingDirectory`/`cwd`）相对化后再读；页/卡片/芯片的 `params.file` 本就是相对路径。
- **右键菜单「用审阅面板打开」**：注册一条 `contextMenus` 的 `file` 目标贡献（`target:'file'`、`order:60`），只对 `.md/.markdown/.txt` 出项，**与接管开关和 Shift 都无关**——显式选择必进面板。菜单 target 携带 `sessionId/path(绝对)/hostId?/line?`；动作按会话根把绝对路径还原成面板的相对身份、保留行号，再走 `openTab(kind, { params })` 的页跳转。
- **设置入口有两处、状态互通**：插件详情页（插件管理 → 稿件审阅 → **设置**）里的「接管 Markdown / 文本文件」开关，与审阅面板 ⚙（标题「审阅面板设置」）里的同一个开关，读写同一个存储，任一处切换另一处立即跟随；行卡片上还有一行摘要（接管：开/关）。
- **面板 ⚙ 底部显示「插件版本 v<x.y.z>」**：这个号在构建时由 `package/package.json` 的 `version` 打进 `client.js`（与模块 id 同一真源），因此它反映的是**当前浏览器已加载**的那一份——升级插件后（尤其手机浏览器）刷新页面，在这里核对是否生效。
- 自定义动作与发送方式存于浏览器本地（localStorage），不跨设备同步。
- 仅 DSH Web GUI 界面（含 DSH Go 桌面端内置的官方 Web UI 视图）渲染面板；DSH Go 原生聊天界面与 TUI 不显示该面板（但 `review_request` 请求在这些界面可见）。

## 兼容

插件的审阅面板全部位于浏览器 Client 模块，只使用标准 Remote 契约（`session.prompt` 含 queue/steer、`workspaceFiles.list/read/changes/stat/search` 等）与 Web 壳 slots（右侧栏标签、`tool.call.toolview`、`conversation.user.text.node`、`contextMenus`、`plugins.row.config`）。宿主半区新增的 `review_request` 是**零依赖纯 JS**（不 import 任何包，可安全运行于目录链接安装形态）；在不执行宿主 JS 的环境上，该工具只是不注册，面板功能不受影响。

**DSH Go**（[ccch1mneyyy/dsh-go](https://github.com/ccch1mneyyy/dsh-go)，Flutter 社区客户端）经本机核查：它**不内置 DSH**，而是拉起并监管**用户自己安装的 `dsh`**（`dsh web --patch <自己的 hive.yml> --host 127.0.0.1 --port 0 --no-open`，不带 `--profile` ⇒ 默认 profile），其"官方 Web UI"视图里跑的就是官方 Web 前端（自带的只是 DOM 垫片）⇒ 本插件按普通 profile bundle 安装即可在其中加载，无需适配；原生 UI 视图不渲染本面板，但审阅请求块可见可回复。要求：那份 `dsh` 版本落在 `engines.dsh` 内、插件装进该 Host 使用的 profile。安装步骤、12 项验证清单（含各项当前验证状态）、降级矩阵与分发方式见仓库 `docs/DSH-GO.md` 与 `docs/DESIGN.md` §9。

**DSH 0.4.0（`engines.dsh: ^0.4.0-rc.2`）**：两处接口变化已适配——① v0.4.0-alpha.2 起 Workspace Files 六个 RPC 收 `WorkspaceLocation { path(绝对), hostId? }`；② v0.3.0-rc.4 起 Session Controller 移除 `/client/directories`，工作目录改读 `binding(sessionId).session.workingDirectory()`。因此面板内部仍用**工作区相对**身份（列表、面包屑、localStorage 恢复），但每个调用点经 `locationOf({ root, hostId }, rel)` 拼出绝对 location；chat 链接地址里的绝对路径先 `relativizePath(root, path)` 还原为相对身份；root 未知时原样透传。`uiConversation.userText.register` 与 `sidebarRightTabs` 的 `patterns/canOpen/title/guide` 在 0.4.0-rc.2 未变。测试侧：Node 26 自带实验性 `localStorage`（无 `--localstorage-file` 时返回 undefined）会遮蔽 jsdom 实现，`tests/panel-mount.test.ts` 顶部装有内存 Storage 兜底。

**远程执行主机（会话工具调用跑在别的机器上）**：`sessionWorkspace(sessions, sessionId)` 先读 `workingDirectoryHost` 投影（`{ id, cwd }`，按官方读法只接受 id 非空字符串且 cwd 为字符串），命中则以该 `cwd` 为工作区根、并把 `hostId` 带进**每一次**文件调用（列表、读取、监听、根监听）；没有选中远程主机时回落到本机 `workingDirectory()`，不带 hostId。资源地址里的 `?host=<hostId>` 与右键菜单 target 的 `hostId` 也会被解析：主机与本会话一致时按根相对身份跟踪，不一致时保留绝对路径并把这一次读取路由到该主机。store 每次调用都重新解析（会话中途切换执行主机会立即生效）。
