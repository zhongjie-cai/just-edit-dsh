# 设计文档：just-edit 审阅体验 → DSH 插件

> 对应需求：[REQUIREMENTS.md](./REQUIREMENTS.md) · 目标宿主：DSH Web GUI `0.4.0-rc.2` · 兼容目标：DSH Go（[ccch1mneyyy/dsh-go](https://github.com/ccch1mneyyy/dsh-go)，见 §9 与 [DSH-GO.md](./DSH-GO.md)）

## 1. 总体架构

一个 **bundle 包**（`@zhongjie-cai/just-edit-review`），内含两半：

```
┌─────────────────────────────── 浏览器（DSH Web GUI）───────────────────────────────┐
│  Client 模块（本插件的全部业务逻辑，打包为单个 client.js）                            │
│                                                                                   │
│   ┌ 右侧栏 tab「稿件审阅」(React) ────────────────────────────┐                     │
│   │  文件列表 │ 渲染正文 + 选区动作条 + 描述对话框 │ 状态条      │                     │
│   └────┬──────────────┬──────────────────┬──────────────────┘                     │
│        │ 列举/读取/watch               prompt(消息)          running/排队数          │
│   ctx.remote.workspaceFiles.*    ctx.sessions → ISession          (同一门面)        │
│        │ (wire)                       │ (wire)                                     │
└────────┼──────────────────────────────┼─────────────────────────────────────────────┘
         ▼                              ▼
   Host: workspaceFiles Service    Host: sessionController Service（会话/agent 循环）
```

**Host 侧只有一个占位插件行**（`index.js` 导出空 `apply()`）：用于让 Loader 装载这个 bundle 并把 `dsh.client` 模块登记进 Client 模块表。Host 内**没有业务逻辑、没有 HTTP 服务、没有文件遍历**。

```
┌─ 为什么 Client-first ────────────────────────────────────────────────────────────┐
│ 1. 任何保持 Web 壳与 Remote wire 契约的宿主（含 DSH Go 及其连接的远端）插件皆可复用；│
│ 2. 不新增任何 Host 扩展面 → 升级与跨实现风险最小；                                │
│ 3. 需求闭环（列举/读取/观察/prompt/状态）在现有 wire 契约上全部可达（已核实）。    │
└──────────────────────────────────────────────────────────────────────────────────┘
```

## 2. 已核实的宿主接口（DSH 0.3.0-rc.4）

Client 模块可注入的服务/方法（来自对已安装包的源码阅读，实现时再以 `cordis_inspect` 复核签名为准）：

| 能力 | 入口 | 说明 |
|---|---|---|
| 文件列举 | `ctx.remote.workspaceFiles.list(sessionId, path, signal)` | 单层目录；递归由插件遍历 |
| 文本读取(分页) | `ctx.remote.workspaceFiles.read(sessionId, path, { offset }, signal)` | 宿主文档预览同款分页读取 |
| 字节读取 | `ctx.remote.workspaceFiles.readBytes(sessionId, path, opts, signal)` | 图片渲染用 |
| 变更观察(流) | `ctx.remote.workspaceFiles.changes(sessionId, path, signal)` | 文件与目录的 watch 帧；宿主 `dsh-api-workspace-files/client` 的 ChangeFeed 即基于它 |
| 发送消息 | `ctx.sessions` → `ISession.prompt(content, 'queue'\|'steer', signal?)` | content = `[{type:'text',text}]`；与输入框同一通路，消息进入会话日志并在对话流可见 |
| 会话状态 | `ISession` 快照（`running`、排队提交等）与 `api-session/status` 事件（Client 会话层已折叠） | 面板订阅快照渲染状态条 |
| UI 挂载 | `ctx.slots.inject('sidebar.right.pane.tab', …)` + `'sidebar.right.pane.tab.title'`；`ctx.sidebarRightTabs.register(definition)` | 与内置 Files/终端/计划等右侧栏 tab 同一模式；tab 体可声明 children 子槽 |
| 文案 | `ctx.locale.register(ns, { zh, en, … })` | 宿主 i18n |

宿主内置参考实现（可对照源码抄样式与行为，但**不 import**其内部模块）：

- `dsh-client-ui-sidebar-documentpreview`（文件预览 tab 与 MarkdownBody 的排版类名、frontmatter 处理）
- `dsh-client-ui-sidebar-files`（文件树 + changes 订阅）
- `dsh-client-ui-plan` / `dsh-client-ui-schedule`（右侧栏 tab 的最小注册样板）

## 3. 包结构与构建

```
just-edit-dsh/
├── README.md
├── docs/REQUIREMENTS.md | DESIGN.md | PLAN.md
├── package/                     # 可安装 bundle（本地安装 = 链接此目录）
│   ├── package.json             # dsh.bundle.patch + dsh.client + engines.dsh
│   ├── cordis.patch.yml         # 插一行 just-edit-review（含 client 登记）
│   ├── index.js                 # 宿主占位：export function apply() {}
│   ├── client.js                # ★ esbuild 产物（提交入库，安装无需构建）
│   ├── icon.svg
│   ├── locale/en.json zh.json   # meta.title/description/detail
│   ├── docs/DETAIL.md
│   └── src/client/…             # TypeScript 源码（见 §4）+ 单测
├── build.mjs                    # esbuild 构建：src → client.js（含 __ModuleLoader__ 包装）
└── package.json                 # 仓库级 devDependencies（esbuild、vitest、typescript）
```

`client.js` 输出格式（浏览器模块加载器契约）：

```js
window.__ModuleLoader__.load({
  id: '@zhongjie-cai/just-edit-review',
  factory(require) { /* esbuild 打包体；require('react') 来自宿主模块表 */
    return { inject: [ … ], apply(ctx) { … } };
  },
});
```

`package.json` 关键字段：

```json
{
  "name": "@zhongjie-cai/just-edit-review",
  "engines": { "dsh": "^0.3.0-rc.4" },
  "exports": { ".": "./index.js", "./client": "./client.js", "./locale/*.json": "./locale/*.json", "./icon": "./icon.svg" },
  "dsh": {
    "bundle": { "patch": "./cordis.patch.yml" },
    "client": { "platform": "web", "immediately": false }
  }
}
```

## 4. Client 模块内部结构（src/client/）

```
index.ts        apply(ctx)：注册 tab/文案/服务装配；inject 声明
store.ts        面板状态机（单 store，useSyncExternalStore 订阅）：
                会话绑定 → 文件列表 → 当前文档(文本+元数据) → 选区 → 对话框 → 状态
fs.ts           列举(递归遍历+忽略规则+变更刷新) / 读取(分页聚合+大小上限) / 看门狗(逐文件 changes)
markdown/       子集 Markdown 解析器（块级，带源行区间）+ React 渲染组件 + 净化规则
selection.ts    DOM Selection → { text, 起止块, 近似行区间 }；动作条定位（跟随选区矩形）
prompt.ts       请求组装（模板见 §6）与 ISession.prompt 发送、失败处理
session.ts      ctx.sessions 会话保留/订阅：running、排队数、错误
dialog.tsx      描述对话框（自绘 Modal：焦点圈定、Escape、Ctrl+Enter）
locales.ts      zh/en 文案键
```

**状态流**：所有异步 IO（列举/读取/watch/prompt）都在 store 的 action 里发生，React 组件只读快照。文档文本、列表、状态各自是不可变快照引用，视图按引用变化重渲染。

## 5. 关键设计决策

**D1 面板挂载 = 右侧栏 tab（`sidebar.right.pane.tab`）**
与 Files/终端/预览同一体系；tab 的注入回调拿到当前 `sessionId`，天然实现"面板跟随当前会话"。用户可左侧对话、右侧稿件并排——直接满足"agent 执行期间继续审阅"。开放问题 Q2 若选独立整页，可平移为 `main` + `sidebar.panellist` 注册（Forge Review 模式），其余设计不变。

**D2 列举 = `workspaceFiles.list` 递归 + 目录 watch**
按会话 cwd 根递归（深度上限 12、条目上限 5000、跳过 `.` 开头）。对"列表新鲜度"：对根目录挂一条 `changes` 流，收到目录帧后 800ms 防抖重扫（不用 search 契约，避免依赖 ripgrep 语义、利于 dsh-go 兼容）。
契约注意：根目录的 `list`/`changes` 路径**必须传 `.`**，不能传空串——`dsh-api-workspace-files` 的 `inspect` 对空路径抛 `gateway/bad-request: path is required`（见其源码 index.ts:487）。内部仍用空串作"根"哨兵以便子路径干净拼接，只在调用 remote 时把空串映射为 `.`。

**D3 文档读取 = `read` 分页聚合，上限 1 MiB**
循环 `read(offset)` 到 EOF；> 1 MiB 截断渲染并提示。文本以 LF 规范化持有（渲染与行区间计算的基础）。

**D4 跟进 = 逐打开文件一条 `changes` 流**
打开稿件即订阅；切换/关闭即释放（AbortController）。收到 `updated` 帧 → 重新分页读取 → 与旧文本做行级 diff（简单 LCS，上限 8k 行，超限则整体重渲不标记）→ 新文本 + "变化块集合"一次性换引用；被标记的块加 `je-flash` 类闪烁 ~1.6s。`deleted` 帧 → 文件不存在态（保留对话框草稿）。外部编辑器改动同样触发（watch 无差别）。

**D5 Markdown 子集自研（不用第三方、不 import 宿主 primitives）**
理由：宿主规范禁止插件运行时 import `dsh-client-ui-primitives`；just-edit 前端本来也是零依赖子集渲染器，语义（含链接分类）可复用其设计。块级解析器输出携带**源行区间**（`startLine/endLine`）的块数组；支持：ATX 标题、段落、`**`/`*`/`` ` ``/`~~`、围栏代码块（不做强高亮，v2 可加）、引用（可嵌套）、有序/无序/任务列表、表格、`---`、frontmatter（折叠框）、图片与链接（URL 分类：外链/稿件内链/不可预览，仅显示）。**不解析原始 HTML**（转义为文本）→ 无 XSS 面。

**D6 选区映射**
每个渲染块元素带 `data-je-start/end`（1-based 行）。`selectionchange`/`mouseup` 后取锚点最近块 → 近似行区间 + 选中纯文本。**选中原文是权威定位依据**，行区间只是提示，允许 ±1 误差。选区动作条绝对定位在选区矩形上方（下方兜底），与 just-edit 同交互（选区丢失不影响已读到的数据）。

**D7 发送 = `ISession.prompt([{type:'text',text}], 'queue')`**
空闲时 queue 与直发等价；运行中 queue 保证不打断当前轮（Q4 推荐）。发送前面板乐观显示"已排队"，宿主接受后消失（复用 ISession 的 pendingSubmissions 视图）。对话框留空描述 = "（无补充描述，按该动作的通常含义处理）"。

**D8 状态条 = ISession 快照订阅**
`空闲 / 运行中(计时) / 错误(一行)`；由本面板发出且仍在排队的请求数以徽标显示。不做 per-tool 活动流（P2：可从会话事件折叠，成本高）。

## 6. 请求消息模板（发给 agent 的用户消息）

```
【稿件审阅 · {动作}】文件：{path}（约第 {a}–{b} 行）

请对下面选中的原文执行「{动作}」：

<<<选中原文开始
{selection}
选中原文结束>>>

补充描述：{description 或（无补充描述，按该动作的通常含义处理）}

{动作补充句}
{范围限定句}
```

**引文取法（0.8.6）**：引文＝用户**实际选中**的范围，不是所在的块。单一块内的选区经 `markdown/quote.ts` 把渲染文本对齐回源码（跳过渲染不显示的记号/空白，或整段无文本的平衡组如链接目标），仅当**选区自身映射连续**（空隙只有 `*_~` \` 或空白）时采用源码切片，否则引渲染文字。整块被选中时引**源码行**（`startLine–endLine`）。`SelectionBounds` 因此带 `blockText/startInBlock/endInBlock/coversBlock`（只在选区落在单一块内时给出）。

**收尾两行（0.8.8 拆分）**：过去"改到多远"被焊在动作措辞里（`prompt.constraint.*` 一句话既说怎么改又说改哪里），用户无法按请求调整。现在拆成两行：

1. **动作补充句**（`action.note.*`，说"怎么改"）：
   - 修改：按描述改写这段，保持叙事声音与上下文衔接；
   - 增加：补写的内容与上下文语气/称谓/信息密度一致，不改写或删除既有内容；
   - 删除：删除该段，必要时合并相邻句子；
   - 自定义动作 → 回退 `action.note.default`（动作自带 instruction 行）。
2. **范围限定句**（`scope.line.*`，说"改到哪为止"），由对话框里的**改动范围**四档选择决定：`paragraph`（默认）／`document`／`directory`／`workspace`；档位存 `just-edit-review:scope`，`DEFAULT_SCOPE = 'paragraph'`。每个按钮的 `title` 就是将要发送的原句，发送前可核对。

动作语义：
- 修改：按描述改写该段；无描述时由 agent 判断如何改进；
- 增加：在所选位置补写新内容（不改写、不删去其它段落）。原「调整」与「修改」语义重叠，0.8.5 起替换为「增加」；
- 删除：移除该段（若需上下文衔接，可合并相邻句），无描述时直接删。

消息是**普通用户消息**，因此天然支持：fork/resume 重放、对话流可见、其他插件（状态/审批）无感兼容。

## 7. UI 布局与交互

```
右侧栏 tab「稿件审阅」
┌───────────────────────────────────────────────┐
│ [空闲 ●]  novel/ch01.md    ⌄(切换文件)  [↻][⇲] │ ← 状态条 + 文件选择 + 刷新/宽模式
├───────────────────────────────────────────────┤
│ (折叠) 文件列表 / 下拉选择：                    │
│   novel/index.md                              │
│ ▸ novel/ch01.md              12.4 KB · 340 行  │
│   novel/notes/todo.md                         │
├───────────────────────────────────────────────┤
│                                               │
│   # 第一章 …（类 Word 排版正文）                │
│   ┌ 修改  增加  删除 ┐   ← 选区动作条（选区下方）  │
│                                               │
├───────────────────────────────────────────────┤
│ 队列中 2 条本面板请求         [已更新 · 刚刚]    │ ← 跟进提示（浮层）
└───────────────────────────────────────────────┘

描述对话框（面板内居中 Modal）：
┌ 对选中内容执行「修改」 ──────────────┐
│ ch01.md · 约 12–15 行               │
│ 选区预览（只读, 最多 600 字）         │
│ ┌ 详细描述（可留空）───────────────┐ │
│ │                                  │ │
│ └──────────────────────────────────┘ │
│ 取消            发送 (Ctrl+Enter)     │
└──────────────────────────────────────┘
```

主题：全部颜色取宿主 `--dsw-alias-*` token；类名前缀 `je-`。文案走 locale 命名空间 `justEditReview`。

## 8. 错误与边界

| 情形 | 表现 |
|---|---|
| 文件被外部删除 | 正文区"稿件已不存在"，可回列表；watch 自动释放 |
| 会话切换 | 面板按新 sessionId 重新绑定（列表/cwd/状态全部换绑，旧 watch 释放） |
| agent 无会话/未创建 | 动作条可点，对话框发送时给"当前会话不可用"错误条 |
| 发送失败（Remote 错误） | 对话框保持打开 + 可重试；错误一行 |
| 大文件 | 读取截断提示；diff 超限退化为整体重渲 |
| 渲染中的选区 | 重渲染会清 DOM 选区：发起对话框后选区数据已快照，无影响 |
| watch 流断开 | 退避重订阅；期间显示"跟进暂停"（P1） |

## 9. DSH Go 兼容矩阵

**已确认（本机实测 + 仓库调研，2025-12-31）**：dsh-go = **[ccch1mneyyy/dsh-Go](https://github.com/ccch1mneyyy/dsh-Go)（DSH Go，注意大小写）**——Flutter 桌面/移动社区客户端（`dsh_go.exe` + `data/app.so`，自带 `data/node/node.exe`；名字里的 "Go" 与 Go 语言无关）。它**不是单一形态**，引擎分两类，版本门槛完全不同：

| 引擎 | DSH 来源 | 版本 | 对本插件的含义 |
|---|---|---|---|
| **移动端本机引擎**（Android/iOS/HarmonyOS） | 随 App 打包：`runtime/build-runtime.sh` 按 `runtime/locks/dsh-0.3.0-rc.2/package.json` 装官方 `@deepseek-ai/dsh`、打 160 行 `runtime/patches/*.diff`，产物按 sha256 进 assets（`tooling/check_runtime_bundle.py`） | **钉在 0.3.0-rc.2**（`runtime/locks/` 无 0.4.x；其示例插件一律 `engines.dsh: <0.4.0-0`） | 我们的 `^0.4.0-rc.2` 会被官方安装检查**拒绝**；且 0.4 的绝对 `WorkspaceLocation` 契约在 0.3 上不成立 ⇒ 要支持须分支或双支持（见 [DSH-GO.md](./DSH-GO.md)） |
| **桌面 "This computer" / SSH 宿主** | 解析或安装**用户自己的** DSH：`findDsh`（PATH/npm/pnpm/volta/scoop…）或 `npm i -g @deepseek-ai/dsh@latest`；SSH 的 "Existing DSH" 连远端已装版本 | 跟随用户安装（本机即 0.4.0-rc.2） | 按普通 profile bundle 安装即可工作，无需适配（下述证据即此路径） |

桌面侧的本机证据：

- 启动命令：`dsh web --patch <hive.yml> --host 127.0.0.1 --port 0 --no-open`（`~/.dsh-go/host/versions/<hash>/lib/dsh.js:517-522`），`dsh` 由 `findDsh` 在 PATH 与 npm/pnpm/volta/scoop/winget/mise/bun 等常见安装位置里解析（同文件 `:46-107`、`:126-136`），Windows 的 npm `.cmd` 垫片走 shell。**没有 `--profile`** → 用 DSH 的默认 profile（本机即 `~/.dsh/profiles/web`）。
- 它注入自己的 Host 插件：`~/.dsh-go/agents/dsh/hive.yml` → `insert: [{ id: dsh-go-hive, name: <agent-host>/lib/web-hive-plugin.js }]`；对 DSH Desktop 则直接往 `~/.dsh/profiles/desktop/cordis.patch.yml` 写同一条目（`lib/desktop-hive.js:48-52`）。
- 启动令牌写在该日志里（`dsh.js:507-511`，实测 `agents/dsh/web.log` 首行 `dsh web: http://127.0.0.1:<随机端口>/?token=…`），再由 `lib/remote/host-tunnel.js:98` 换成回环 `dsh-auth-*` 会话 cookie ⇒ **令牌随 Host 进程重启失效**。
- 它的"Web 视图"就是**官方 Web GUI**：自带的只是几个 DOM 垫片（`data/flutter_assets/assets/web/dsh_web_*.js`），选择器全是官方壳的 `[data-slot="main"]`、`[data-slot="rightbar"] button[data-sidebar-right-toggle]` 等 ⇒ `window.__ModuleLoader__` + `/plugins/<pkg>/client.js` 这套插件机制在它里面照常工作。
- 本机旁证：当前 `:3080` 的宿主是用户 npm 安装的 `@deepseek-ai/dsh`（`C:\Users\zhong\node_modules\.bin\..\@deepseek-ai\dsh\lib\bin.js web`），而 `~/.dsh-go/agents/dsh/` **无 `web.pid`** ⇒ 该实例不是 DSH Go 管理的；DSH Go 会把它识别为"外部实例"（`dsh.js:476-479` `externalInstances`/`dualInstance`）。

⇒ **对接结论：插件无需为 DSH Go 做任何适配**，只要满足：① DSH Go 解析到的那份 `dsh` 版本落在 `engines.dsh`（现 `^0.4.0-rc.2`）内；② 插件装进该 Host 实际使用的 profile（本机是 `web`）；③ 审阅面板出现在"官方 Web UI"视图（原生 UI 视图不渲染）。操作与验证清单见 [DSH-GO.md](./DSH-GO.md)。

| 层 | 依赖 | DSH Go 侧 |
|---|---|---|
| 必须 | Remote 方法：`session.prompt/list/state/observeState/control`（经 ISession 门面）、`workspaceFiles.list/read/changes/stat/search` | 官方 DSH Host 自带（DSH Go 拉起的正是它）；网关/SSH 连到别的机器时，那台机器上的 DSH 也要满足版本与 profile 安装 |
| 必须 | Web 壳的模块表（`window.__ModuleLoader__`）与 slots（`sidebar.right.pane.tab`、`plugins.row.config`、`conversation.user.text.node`、`contextMenus`） | 复用官方 Web 前端 ⇒ 全部可用；其原生 UI 视图不渲染本面板（`review_request` 块仍可见） |
| 降级 | Host 侧 JS（`index.js` 注册 `review_request`） | 官方 DSH Host 会执行 ⇒ 工具注册。非 DSH 会话（DSH Go 外接的 codex/qwen 等 ACP agent，`lib/agents/hub.js`）里没有 DSH 会话/面板概念，不适用 |

保证措施：Client 代码**只**用上述 Remote 方法与 slots/locale/sessions 契约；不 import `@deepseek-ai/dsh-*` 运行时模块（types-only import 允许）；不依赖任何 Host 侧 JS 插件；不触碰 DSH Go 自有扩展面（hive、`~/.dsh-go`）。版本注意：DSH Go 跟随用户安装的 `dsh`，移动端可能自带较旧版本；不满足时安装被阻断属预期保护，应随宿主升级对齐（不要索取版本豁免）。

## 10. 测试与验证

- **单测（Node，vitest）**：markdown 子集解析（块边界、行区间、frontmatter、HTML 转义）、diff 标记、消息模板、选区→行区间映射（纯函数部分）。
- **页面验证**：安装 bundle 后在本 Web GUI 逐条走 FR 验收（见 PLAN 各里程碑验收），并截图确认 tab、动作条、对话框、跟进高亮。
- **工具路径对照**（user-actions 规范）：v1 不新增 agent 工具；面板动作=普通消息，agent 用既有 fs 工具完成，无需双路实现。v1.1 新增宿主 `review_request` 是**反方向**通道（agent→人 的审阅请求），与面板的 人→agent 消息互不重叠，无共享写路径。

## 11. 未来方向（非 v1）

- 「询问」动作与标注持久化（把 DSH 面板变成 just-edit 式审阅存储：`.just-edit/` JSON 可由 agent 工具读写）；
- 稿件间相对链接跳转、上一个/下一个稿件；
- per-tool 活动流与文件级 diff 查看（复用 `workspaceChanges`）；
- 变更逐行 diff 标记、宽模式全屏排版；
- 与 just-edit 服务端格式互操作（导出审阅记录）。

## 12. v1.1 增量（已实现）

| 决策 | 内容 | 关键契约/理由 |
|---|---|---|
| D16 steer 开关 | 对话框「发送方式：排队/打断」；`session.prompt(items, 'queue' \| 'steer')` | 官方 client 放置规则（`client/sessions/session.ts:246`）：空闲时 steer 退回普通发送 → 面板在 `running=false` 时禁用打断按钮并在发送时强制 queue；选择持久化于 localStorage（全局，不分会话） |
| D17 `.txt` | 列举扩展名加 `txt`；渲染用 `plainTextBlocks`（每非空行一个 paragraph 块） | 行锚点 `data-je-s` 与源行一一对应，引区精确；不做 Markdown 块语法解析 |
| D18 列表搜索 | 客户端过滤（`path` 小写子串），列表头输入框 + `命中/总数` | 走查已缓存全列表，无需 search 契约 |
| D19 自定义动作 | 面板「⚙」编辑器，`{id,label,instruction}` 存 localStorage；动作条在内置三项后追加；instruction 替换消息模板中的 instruction 行，约束回退 `default` | 原计划的 Host Config 路线放弃：`Config` 无公开的 client 读面（`dsh-config-editor` 直接写 profile YAML、`settings` remote 是 settings 域），桥接需要自建 Remote 服务，收益不匹配成本 |
| D20 键盘可达 | `selectionchange`（150ms 防抖）也驱动动作条；dismissal 记录选区指纹防重开；对话框焦点陷阱（Tab 循环 + 关闭后焦点归还） | 无需鼠标即可 选区→动作条→对话框→发送 |
| D21 `review_request` 工具 | 宿主半区注册零依赖纯对象 `ToolDefinition`（`parameters`/`output.schema` 直接写 JSON Schema）；输出即面板同款结构块文本；不写文件、不加自定义会话事件 | `ctx.tools.register(assertToolDefinition)` 只要求 `output:{schema,render}`（`dsh-tools/src/entries.ts:40`）；不 import `dsh-tools`/`schemastery` 是因 junction 安装形态下 Node resolution 在链接处失败（rc.5 桌面 profile 实测 -4094）；dsh-go 无宿主 JS 时优雅降级（仅工具不注册） |
| 聊天流卡片（已做） | Client 半区注册 `tool.call.toolview` keyed slot（`key: 'review_request'`），把该工具调用渲染为专属审阅卡片（动作徽标 + 文件链接 + note/quote），点击文件链接经 `openTab` 跳转审阅面板并定位行（无面板能力时回退 `openFile`），args 流式缺字段独立降级；未加载本 Client 的界面回退到 Host `presentCall` 的 generic 卡片 + render 文本 | 官方 `dsh-client-ui-tool` 同款机制（`ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({key:'todo_write'…}))`），`block.args.text/number` 读流式参数。**面板内的独立卡片仍未做**：那需要把请求 fold 成会话 projection（`sessionProjections.register` 要求真 Zod schema），与 Host 半区"零 import"约束冲突（伪造 Zod 会危及会话持久化/回放，风险不对称）；列为未来项 |
| 卡片→面板跳转（已做） | 卡片文件链接调 `ctx.sidebarRight.openTab('just-edit-review', { params:{file,line} })`；面板经 `useTabInfo().tab.navigation.params` 收到，`revision` 变化即 `store.open(file)` 并滚动到 `line` 行块 + 琥珀闪烁。`sidebarRight` 已加入 `inject`（与 `sidebarRightTabs` 同源成对提供，不增约束），读取仍 try/catch 防御：cordis 对未注入服务的读取会抛 AccessError（曾因此静默中断整个 apply） | `dsh-client-ui-sidebar-right`：`openTab` 页面 kind 单例复用、params 运行时不校验、经 `navigation.params` 送达 |
| 发出消息内联跳转（已做） | Client 注册 `ctx.uiConversation.userText.register({id:'just-edit-review', match})`：把面板发出消息的**标题行**解析成一个 keyed 节点（`{file,line,end}`），再用 `conversation.user.text.node` keyed 组件渲染为可点击芯片 → 同一 `openTab` 跳转。规则以已配置 `prompt.tag` 锚定、从 `：`/`（）`/数字提取路径与行号 | 用户文本按规则切成 keyed 节点（内置 `text`/`session`），节点 `id` 即 slot `entryKey`；`uiConversation.userText.register` 公开（`dsh-client-ui-conversation/src/client/contract/user-text.ts`） |
| 全局 `.md/.txt`→面板（已做，默认关） | 审阅 tab 类型加 `patterns:['dsh-resource://file/[\\s\\S]+']`（`extension` 档，最高），`canOpen` 仅对 manuscript 生效且受**接管开关（localStorage `just-edit-review:replace`，默认关）或 Shift 点击**门控；面板 ⚙ 提供开关。Shift 判定：document 捕获阶段记 `lastShiftClickAt`，claim 在同一点击内同步读 `shiftClickActive()`（无需 DOM 反解路径）。`title(address)` 对文件地址取 basename、页地址取 `just-edit`；面板 nav effect 兼读 `params.file`（页/卡片）与 `parseFileResource(nav.address).path`（资源）+ `params.line`。纯字符串解析地址，不引外部 util | 内置 `dsh-client-ui-sidebar-documentpreview` 的 file 类型是 `priority:'fallback'`（`definition.ts:51`，注释"any more specific type … should beat"），claim 按 band 排序 → `extension` 胜出；`canOpen` 返回 false 时我们从候选退场、fallback 预览接管。引导页 `openTab(kind)`→`placeTab` 不查 `canOpen`（`service.ts:508`），页地址 `sidebar://kind` 不受影响。0.4.0 起文件 RPC 一律收**绝对** `WorkspaceLocation`（v0.4.0-alpha.2），面板因此把稿件身份保持为**相对**（列表/面包屑/恢复），只在调用点用 `absoluteUnder(root, rel)` 拼绝对；chat 链接地址里的绝对路径先 `relativizePath` 还原相对身份。根目录取自 `binding(sessionId).session.workingDirectory()`（v0.3.0-rc.4 移除 `/client/directories` 后的官方读法），取不到则原样透传 |
| 右键菜单进面板（已做） | Client 注册 `ctx.contextMenus.register({ id:'just-edit-review', target:'file', order:60, resolve })`：非 manuscript 返回 `[]`，否则给一条 `MenuAction`（label `menu.open`，`run` 用 `relativizePath(root, target.path)` + `target.line` 走 `openTab(kind,{params})`）。`inject` 增 `contextMenus`（`package.json` 的 client.inject 增 `@deepseek-ai/dsh-client-ui-context-menu`），读取仍 try/catch + 能力探测 | `Context.contextMenus: ContextMenus`（`dsh-client-ui-context-menu/src/client/index.d.ts:11-15`）；`MenuContribution<K>`/`MenuAction.run` 与 `ContextMenuTargetMap.file = { sessionId, path, hostId?, line?, paneId? }`（同包 `types.d.ts:28-34,104-128`）；该包随 `dsh-web-app`（row `ui-context-menu`）装载 |
| 远程执行主机（已做） | `sessionWorkspace()`：先 `binding(sessionId).session.projections.faceOf('workingDirectoryHost').getSnapshot()`，只接受 `{ id: 非空字符串, cwd: 字符串 }` → 工作区根取 `cwd`、每次文件调用带 `hostId`；否则回落 `session.workingDirectory()`（不带 hostId）。`locationOf({root,hostId}, rel, hostOverride)` 统一构造 location；地址 `?host=`（`parseFileResource` 剥查询并取 `host`）与菜单 `target.hostId` 作为**单次**覆盖，主机不同则不 relativize（保留绝对路径）。store 通过 `workspace: () => …` 每次调用重解析 | 投影读写法照抄安装内 `dsh-api-session-controller/lib/types/client/sessions/directories.js:11-27`（`isWorkingDirectoryHost` 的判定与其一致）；`WorkingDirectoryHost = { id, cwd }` 见 `dsh-working-directory/lib/types/types.d.ts:6-11`；`?host=` 编码与六 RPC 的 `WorkspaceLocation` 见升级指南 `v0.4.0-alpha.2/explicit-hostid-workspace-files`（"从已打开的 Session 绑定读取 `workingDirectoryHost`，列表行不提供该投影"） |
| 稿件内链接可跳转（已做） | 渲染器 `MdRenderOptions.resolveLink(url) → { title, open }`：非外链经 `resolveDocLink(doc.absolutePath, url, root)` 解析成绝对目标（相对=文档目录、`/`=工作区根、`.`/`..` 折叠、剥 `#`/`?`、解码 `%xx`），有结果就渲染成 `<a class="je-a je-a-file" title data-je-href onClick>`（**不设 href**，避免 SPA 被浏览器导航接管）；`open()`：manuscript → `store.open(rel, { hostId })`（rel 由 `relativizePath(root, target)`），其它 → `deps.openResource(fileAddress(sessionId, target, hostId))`（我们自造与产品同形的地址，claim 档次决定由谁打开）。`#锚点`：标题渲染带 `id` + `data-je-slug`（`headingSlug` 保留字母/数字/`-`/`_` 与任意文字脚本，重复标题加 `-1` 后缀），点击 `revealSlug` 滚动到该标题并复用闪烁 | 与内置预览同址：`dsh-resource://file/session/<id>/<绝对路径>`（绝对路径首段为空 → 双斜杠，`parseFileResource` 原样读回，见 core 往返单测）；document-preview 也是按该地址的 `parseFileAddress` 取路径（`dsh-client-ui-sidebar-documentpreview/.../SourceBody.tsx`）；`openResource` 与 `openTab` 同一 face，读取仍 try/catch |
| 插件详情页「设置」（已做） | Client 注册 keyed slot `plugins.row.config`（key `@zhongjie-cai/just-edit-review#just-edit-review`，即 `<包名>#<patch 行 id>`），组件按 `view: 'summary' \| 'page'` 渲染一行摘要或开关+说明；状态源仍是我们的 `settings.ts`（localStorage + 订阅），面板 ⚙ 与插件页因此互通。**不**用 slot 提供的 `props.form`：它要求宿主为该 entry 注册 settings 命名空间（`ConfigFormSnapshot.status` 才不是 `unavailable`），而声明 `export const Config` 需 import `@deepseek-ai/schemastery`——目录链接安装形态下 Node 解析不到（宿主半区刻意零依赖），且 profile 级取值会与按浏览器的面板设置分叉 | slot 与 key 规则见 `dsh-client-ui-plugin-manager/src/client/slot-contract.ts:379-383`（"the row on the bundle's page gains a configure control"）与其 `config-ledger.ts`（哪些插件带配置 = 跟随 slot 账本）；`PluginConfigViewProps`/`ConfigPageForm` 同文件 415-423；`ConfigForm` 命名空间语义 `dsh-client-ui-settings/src/client/config-form.d.ts:10-19,92-95`；schemastery 依赖风险见本包 `index.js` 顶部说明 |
