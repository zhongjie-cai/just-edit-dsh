# just-edit-dsh

把 [just-edit](https://github.com/zhongjie-cai/just-edit) 的「浏览稿件 → 选中文字 → 让 AI 改 → 实时跟进」核心体验做成 **DeepSeek Harness（DSH）插件**：一个 profile bundle，内含**浏览器 Client**（面板、卡片、菜单、设置）与一个**零依赖宿主半区**（`review_request` 工具）。用户向文档见 [`package/README.md`](package/README.md)。

## 功能一览

- 右侧栏「稿件审阅」面板：递归列举并渲染会话工作目录下的 `.md/.markdown/.txt`（跳过 `node_modules`/`dist` 等重目录、列举边扫边出并可停止、搜索、本地图片内联、`.txt` 按行分段）。
- 选中正文 → 动作条（修改/调整/删除 + **自定义动作**）→ 描述对话框 → 结构化用户消息发送；可选**排队**或**打断（steer）**。
- **实时跟进**：外部改动自动重读重渲染、变化块闪烁、一键跳变化处；滚动记忆、会话状态与排队计数。
- **`review_request` 工具**：任何客户端都能收到结构化审阅请求；Web 流里渲染为**审阅卡片**，面板发出的消息带**内联跳转芯片**。
- **进面板**：引导页 / 卡片 / 芯片 / **右键菜单「用审阅面板打开」** / **Shift+点击** `.md/.txt`。
- **接管开关（默认关）**：开启后全产品 `.md/.txt` 链接都进面板（取代内置预览）；插件详情页「设置」与面板 ⚙ 同一开关。
- **稿件内链接**：相对链接按文档目录解析、可点击；`#锚点` 滚动+闪烁（中文标题、重复标题 `-1`、`-` 不敏感容错）。
- **远程执行主机**会话：按 `workingDirectoryHost` 取根目录并在每次文件调用带 `hostId`。

## 宿主与版本要求

| 宿主 | 结论 |
|---|---|
| DSH Web GUI（`dsh web`）、DSH Desktop | 需要 DSH **`^0.4.0-rc.2`**（0.4 起 Workspace Files 用绝对 `WorkspaceLocation`） |
| DSH Go | **两类引擎**：移动端本机引擎把官方 DSH 钉在 `0.3.0-rc.2` ⇒ 装不上；桌面 "This computer" / SSH 用**用户自己安装的 DSH**，满足版本即可加载（其原生聊天视图不渲染 Web 插件）。详见 [`docs/DSH-GO.md`](docs/DSH-GO.md) |
| TUI / 无头 / 其他原生客户端 | 面板不渲染；`review_request` 的请求块可见，可直接在对话回复 |

## 安装

```bash
cd package && npm pack     # → zhongjie-cai-just-edit-review-<ver>.tgz
```

然后在 DSH 插件管理里按 `file:<绝对路径>` 安装（或让会话里的 agent 装；或 `dsh plugin --profile web add <目录/包名>`）。**Windows 注意**：对联接点（junction/symlink）有重解析信任限制时，目录形式会失败，用 tgz。

## 开发

```bash
npm install
npm test          # esbuild 生成 package/client.js + vitest（62 项：core/panel-mount/host-tool/apply-smoke）
npm run watch     # 开发期监听
node sync.mjs     # 把产物刷进 %USERPROFILE%\.dsh\profiles\web\node_modules\@zhongjie-cai\just-edit-review
```

回路：改 `package/src` → `npm test` → `node sync.mjs` → 插件管理 `set_plugin include:just-edit-review false→true`（改了 inject/宿主半区才需要）→ 浏览器 Ctrl+R。身份（包名/module id/安装目录/slot key）全部来自 `package/package.json` 的 `name`，换 scope 只改这一行。

## 文档

- [`package/README.md`](package/README.md) — 用户向：功能、安装、限制
- [`CHANGELOG.md`](CHANGELOG.md) — 版本记录
- [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md) · [`docs/DESIGN.md`](docs/DESIGN.md)（架构与宿主契约、DSH Go 兼容矩阵）· [`docs/PLAN.md`](docs/PLAN.md)
- [`docs/DSH-GO.md`](docs/DSH-GO.md) — 跨客户端对接、12 项验证清单、分发方式
- [`package/docs/DETAIL.md`](package/docs/DETAIL.md) — 随 bundle 分发的当前行为细节（插件详情页展示）

## 状态

全部里程碑完成并在真实 GUI 里验证（列表/阅读/选区发送/实时跟进/卡片/芯片/菜单/Shift/接管开关/稿件内链接）；远程执行主机与 DSH Go 的 WebView 视图尚待有环境时端到端复测。许可：MIT。
