# 与 DSH Go 对接（操作与验证）

面向使用者/维护者：如何把「稿件审阅」插件（bundle `@local/just-edit-review`）在 **DSH Go**（[ccch1mneyyy/dsh-go](https://github.com/ccch1mneyyy/dsh-go)）里用起来。结论先说：**插件不需要为 DSH Go 写任何适配代码**，要满足的只是"宿主版本 + 装对 profile + 用官方 Web UI 视图"三件事。

## 1. DSH Go 的运行模型（为什么不需要适配）

DSH Go 是 Flutter 桌面/移动客户端，它**不内置 DSH**，而是**拉起并监管你自己安装的 `dsh`**，再把官方 Web GUI 嵌进 WebView：

- 启动命令：`dsh web --patch <自己的 hive.yml> --host 127.0.0.1 --port 0 --no-open`，**不带 `--profile`** ⇒ 使用 DSH 的默认 profile（Windows/Linux 上 `dsh web` 即 `~/.dsh/profiles/web`）。
  证据：`~/.dsh-go/host/versions/<hash>/lib/dsh.js:517-522`；`dsh` 的可执行文件由 `findDsh` 在 PATH 与 npm/pnpm/volta/scoop/winget/mise/bun 等常见目录里解析（同文件 `:46-107`、`:126-136`）。
- 它自己也往 DSH 里插一个 Host 插件（`dsh-go-hive` → `web-hive-plugin.js`），对 DSH Desktop 则直接改 `~/.dsh/profiles/desktop/cordis.patch.yml`（`lib/desktop-hive.js:48-52`）。可见它完全走 DSH 标准扩展面——我们走的是同一个面。
- WebView 里跑的就是**官方 Web 前端**：它自带的只是 DOM 垫片（`data/flutter_assets/assets/web/dsh_web_*.js`，选择器是官方的 `[data-slot="main"]`、`[data-slot="rightbar"] button[data-sidebar-right-toggle]`）⇒ `window.__ModuleLoader__` + `/plugins/<包名>/client.js` + slots 体系照常工作，本插件的右侧栏面板、聊天卡片、内联芯片、右键菜单项都能渲染。

## 2. 安装（三选一）

前提：DSH Go 会解析到的那份 `dsh` 版本必须落在插件声明的 `engines.dsh`（当前 `^0.4.0-rc.2`）里。检查：

```powershell
dsh --version                      # DSH Go 会用的那一个（PATH/常见安装目录里第一个命中的）
Get-Content "$HOME\.dsh-go\agents\dsh\web.log"   # 它托管的实例与 URL（含一次性 token）
```

1. **本仓库开发循环（已验证）**：`node build.mjs && node sync.mjs`（把产物写进 `~/.dsh/profiles/web/node_modules/@local/just-edit-review`），再用插件管理重组（`set_plugin include:just-edit-review false→true`），浏览器 Ctrl+R。DSH Go 拉起的 `dsh web` 用同一个 profile ⇒ 自动带上插件。
2. **插件页安装（给最终用户）**：DSH Go 的"官方 Web UI"视图 → 设置/插件 → 已安装 → 添加插件 → 指定本仓库的 tarball：`package/local-just-edit-review-<version>.tgz`（打包：在 `package/` 下 `npm pack`）。
3. **让 agent 装**：对 DSH 会话里的 agent 说"安装 `file:<绝对路径>/local-just-edit-review-<ver>.tgz` 这个插件包"（它用 `plugin_manager.install_bundle`，与本仓库流程一致）。

> 如果 DSH Go 是通过网关/SSH 连到**另一台机器上的 DSH Host**，插件要装到**那台机器**上该 Host 使用的 profile；DSH Go 本机不需要装任何东西。

## 3. 实机验证清单（在 DSH Go 的官方 Web UI 视图里）

| # | 检查 | 期望 |
|---|---|---|
| 1 | 右侧栏标签 | 出现「稿件审阅」，标签标题 `just-edit`；按文件链接进入时标题是文件名 |
| 2 | 列表 | 递归列出会话工作目录的 `.md/.markdown/.txt`，搜索计数正常 |
| 3 | 打开/渲染 | 正文渲染、本地图片内联；面包屑显示工作区相对路径 |
| 4 | 实时跟随 | 外部改文件 → 自动重渲染 + 变化块闪烁 + 「已更新」提示 |
| 5 | 选中→动作 | 拖选/键盘选区都浮出动作条；自定义动作可用；发送后 agent 改稿 |
| 6 | `review_request` 卡片 | agent 调用后聊天流里出现审阅卡片；点击进面板并定位行 |
| 7 | 内联芯片 | 面板发出的那条【稿件审阅…】消息标题行可点，同样跳转 |
| 8 | 右键菜单 | 文件链接/文件树上右键出现「用审阅面板打开」（与开关无关） |
| 9 | Shift 点击 | `.md/.txt` 按住 Shift 点击 → 进面板（默认关时也生效） |
| 10 | 接管开关 | 插件详情页「设置」与面板 ⚙ 都有同一开关，任一处改另一处跟随；开启后普通左键 `.md/.txt` 也进面板 |
| 11 | 稿件内链接 | 相对链接可点（文档目录/仓库根解析）；`#锚点` 滚动并闪烁；非文本文件走内置预览 |
| 12 | 远程执行主机（若有） | 会话工具调用在远程主机时，列表/读取都来自该主机（`workingDirectoryHost`） |

当前状态（按项）：

- **已在真实 GUI 里人工确认**（官方 `dsh web` 宿主，非 DSH Go 内）：1、2、3、6、7、8、9、10，以及 11 的相对链接与 `shot.png → 内置预览`。
- **仅自动化覆盖（62 个测试），尚未在 GUI 里人工确认**：4（实时跟随，早前确认过、0.4.0 迁移后未复看）、5（选中→发送主循环，早前确认）、11 的 `#锚点` 与重复标题/容错匹配。
- **待在 DSH Go 内复测**：以上全部（尤其 WebView/手机版面下的 1、10、12）——机制上应当一致，但"同构"应实测为准，别把推断当结论。
- **需要环境才能测**：12（启用 `@deepseek-ai/dsh-client-ui-exec-host` + 真实执行主机）。

## 4. 边界与降级

- **原生 UI 视图**不渲染本面板（它是官方 Web 壳的右侧栏标签）。但 `review_request` 写的「【稿件审阅 · 动作】」块与调用卡片在任何客户端都可见，人类可直接在对话里回复 ⇒ 审阅闭环不依赖面板。
- **DSH Go 外接的非 DSH agent**（codex/qwen 等 ACP agent，`lib/agents/hub.js`）没有 DSH 会话与面板概念，插件不参与，也不应期待工具注册。
- **令牌生命周期**：`dsh web` 每次启动打印一次性 launch token（写进 `~/.dsh-go/agents/dsh/web.log`），DSH Go 用它换 `dsh-auth-*` cookie；**Host 进程重启即失效**（重连需重新生成，官方 Web 里是「设置 → 远程连接」）。
- **手机版面**：DSH Go 的手机布局垫片会折叠右侧栏；面板入口在右侧栏开关里，功能不裁剪。
- 插件对宿主能力全部**防御式读取**（`try/catch` + 能力探测）：缺 `sidebarRight` / `contextMenus` 等面时只是少一个入口，不会整体失效。

## 5. 分发形式

| 形式 | 做法 | 代价 |
|---|---|---|
| **tarball（当前）** | 仓库内 `package/local-just-edit-review-<ver>.tgz`，插件页或 `install_bundle` 按 `file:` 安装 | 无外部依赖；升级要手动换 tarball；`@local` scope 不会被 registry 解析 |
| npm 发布 | 改包名为公开 scope（如 `just-edit-review` 或 `@you/just-edit-review`）、去掉 `private: true`、`npm publish` | 需要改若干处标识：`package.json` 的 `name`、`index.ts` 的 `REVIEW_ID`（也是 `plugins.row.config` 的 key `@local/just-edit-review#just-edit-review`）、`fs.ts` 的 `FILE_RESOURCE_PREFIX` 无关但 profile 路径与文档要跟着改；发布后 `install_bundle` 可直接按 spec 装 |
| 插件索引（实验性） | 启用 `@deepseek-ai/dsh-experimental-plugin-market-bundle`，把 bundle 索引进 Discover 页 | 依赖实验性 bundle；索引需自建 |

建议：日常自用维持 tarball（已够，且 DSH Go 走同一条 profile 路径）；要给他人用时再改 scope 发布 npm——改动点见上表，我可以一次做完并跑回归。
