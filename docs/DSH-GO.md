# 与 DSH Go 对接（操作与验证）

面向使用者/维护者：如何把「稿件审阅」插件（bundle `@zhongjie-cai/just-edit-review`）在 **DSH Go**（[ccch1mneyyy/dsh-go](https://github.com/ccch1mneyyy/dsh-go)）里用起来。结论先说：**插件不需要为 DSH Go 写任何适配代码**，要满足的只是"宿主版本 + 装对 profile + 用官方 Web UI 视图"三件事。

## 1. DSH Go 的运行模型（为什么不需要适配）

DSH Go 是 Flutter 桌面/移动客户端（"Go" 与 Go 语言无关）。它有**两种引擎形态，版本门槛不同**：① 移动端**本机引擎**把官方 DSH 随 App 打包并**钉在 `0.3.0-rc.2`**（`runtime/locks/dsh-0.3.0-rc.2/`，按 sha256 校验；其自有 bridge 与示例插件一律 `engines.dsh: <0.4.0-0`）；② **桌面 "This computer" / SSH** 不内置 DSH，而是解析或安装**你自己装的 `dsh`** 并拉起它，再把官方 Web GUI 嵌进 WebView。下面②的证据：

- 启动命令：`dsh web --patch <自己的 hive.yml> --host 127.0.0.1 --port 0 --no-open`，**不带 `--profile`** ⇒ 使用 DSH 的默认 profile（Windows/Linux 上 `dsh web` 即 `~/.dsh/profiles/web`）。
  证据：`~/.dsh-go/host/versions/<hash>/lib/dsh.js:517-522`；`dsh` 的可执行文件由 `findDsh` 在 PATH 与 npm/pnpm/volta/scoop/winget/mise/bun 等常见目录里解析（同文件 `:46-107`、`:126-136`）。
- 桌面没装 DSH 时它会 `npm i -g @deepseek-ai/dsh@latest` 装一个（`runtime/agent-host/lib/dsh.js` 里 `PACKAGE = '@deepseek-ai/dsh'` + `installPackages(..., { global: true })`）⇒ 版本由 npm 最新决定。
- 它自己也往 DSH 里插一个 Host 插件（`dsh-go-hive` → `web-hive-plugin.js`），对 DSH Desktop 则直接改 `~/.dsh/profiles/desktop/cordis.patch.yml`（`lib/desktop-hive.js:48-52`）。可见它完全走 DSH 标准扩展面——我们走的是同一个面。
- WebView 里跑的就是**官方 Web 前端**：它自带的只是 DOM 垫片（`data/flutter_assets/assets/web/dsh_web_*.js`，选择器是官方的 `[data-slot="main"]`、`[data-slot="rightbar"] button[data-sidebar-right-toggle]`）⇒ `window.__ModuleLoader__` + `/plugins/<包名>/client.js` + slots 体系照常工作，本插件的右侧栏面板、聊天卡片、内联芯片、右键菜单项都能渲染。

## 2. 安装（三选一）

### 1b 版本门槛：要覆盖移动端得先选一条路

本插件依赖 0.4.0-alpha.2 起才有的绝对 `WorkspaceLocation` 契约（0.3 收的是裸路径字符串），同一份代码不可能在 0.3 与 0.4 上都正确：

- **A（已选定）**：只保证 0.4.x 宿主（桌面 / SSH 到装了 0.4 的机器）。移动端等 DSH Go 的引擎锁升到 0.4（`runtime/locks/` 出现 0.4.x）后自然可装；B/C 保留为将来选项。
- **B（0.3 兼容分支）**：为 0.3 出一条分支（`engines.dsh: ^0.3.0-rc.2 <0.4`）：`fs.ts` 退回裸路径、去掉 `?host=`/`hostId`（0.3 没有执行主机坐标）、避开 0.4 才有的面。代价：两套构建与测试矩阵。
- **C（运行时特性探测）**：一份代码探测契约形态（先按 `{ path }` 调一次 `stat`，遇校验类错误退回裸路径）。代价：依赖错误语义、多一次探测，且必须在真 0.3 宿主上实测过才可信。

前提（走桌面/SSH）：DSH Go 解析到的那份 `dsh` 版本必须落在插件声明的 `engines.dsh`（当前 `^0.4.0-rc.2`）里。检查：

```powershell
dsh --version                      # DSH Go 会用的那一个（PATH/常见安装目录里第一个命中的）
Get-Content "$HOME\.dsh-go\agents\dsh\web.log"   # 它托管的实例与 URL（含一次性 token）
```

1. **本仓库开发循环（已验证）**：`node build.mjs && node sync.mjs`（把产物写进 `~/.dsh/profiles/web/node_modules/@zhongjie-cai/just-edit-review`），再用插件管理重组（`set_plugin include:just-edit-review false→true`），浏览器 Ctrl+R。DSH Go 拉起的 `dsh web` 用同一个 profile ⇒ 自动带上插件。
2. **插件页安装（给最终用户）**：DSH Go 的"官方 Web UI"视图 → 设置/插件 → 已安装 → 添加插件 → 指定 tarball：`package/zhongjie-cai-just-edit-review-<version>.tgz`（打包：在 `package/` 下 `npm pack`）。移动端本机引擎同样支持 "Import from a local file"（吃 `npm pack` 的 tgz）与插件市场安装。
3. **让 agent 装**：对 DSH 会话里的 agent 说"安装 `file:<绝对路径>/zhongjie-cai-just-edit-review-<ver>.tgz` 这个插件包"（它用 `plugin_manager.install_bundle`，与本仓库流程一致）。
4. **宿主 CLI**：在宿主机器上 `dsh plugin --profile web add <目录或包名>`（目录形式是链接安装；改动后需 Restart 引擎/宿主生效）。

> 如果 DSH Go 是通过网关/SSH/DSH Remote 连到**另一台机器上的 DSH Host**，插件要装到**那台机器**上该 Host 使用的 profile；DSH Go 本机不需要装任何东西。**HarmonyOS 本机引擎**与 **DSH Remote 中继宿主**不能在 App 里安装/卸载插件，只能预装在宿主上再开关；Safe mode 启动的引擎不带插件。

> SSH 连接下 `dsh web` 重启会换 launch token：DSH Go 支持把凭据指向宿主上的 **token 文件**（`~/.dsh/web.token`，经 SFTP 每次连接重读），比手工粘 URL 稳。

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
- **运行时实证（无需驱动界面，2026-12-31）**：
  - 宿主侧条目在册：`Config.listConfigs name=@zhongjie-cai/just-edit-review` → `id: include:just-edit-review`、`patchId: just-edit-review`（`status: absent` = 未声明 Config schema，符合我们的零配置姿态）。
  - 客户端插槽在位：`Slots.listSubTree root=plugins.row.config` → occupant key `@zhongjie-cai/just-edit-review#just-edit-review`，**`active: true`** ⇒ 插件详情页「设置」入口确实存在（第 10 项的插件页那一半）。
  - DSH Go 已连上本机宿主（顶栏「已连接 · 这台电脑」）且**未另起 `dsh web`**：它把 `:3080` 识别为外部实例 ⇒ 同 profile 的插件天然被带上（第 1 项的加载路径）。
  - 令牌形态：DSH Go 托管的实例把带 token 的 launch URL 写进 `~/.dsh-go/agents/dsh/web.log`（每次启动重写）；本机用户自启的宿主目录下**没有** `~/.dsh/web.token` 文件 ⇒ 令牌只随启动分发，进程重启即换（第 5 节的 SSH token-file 方案是给远端重连用的）。
- **仅自动化覆盖（62 个测试），尚未在 GUI 里人工确认**：4（实时跟随，早前确认过、0.4.0 迁移后未复看）、5（选中→发送主循环，早前确认）、11 的 `#锚点` 与重复标题/容错匹配。
- **待在 DSH Go 的 WebView 视图内复测**：1、3、8、10（用户侧 2 分钟检查）——DSH Go 的**原生**视图已实测确认不渲染面板（Flutter，可访问性树只有 `FLUTTERVIEW`），符合降级设计；WebView 那侧机制上同源（同一个 `dsh web` 与 profile），但"同构"仍应以实测为准。
- **需要环境才能测**：12（启用 `@deepseek-ai/dsh-client-ui-exec-host` + 真实执行主机）。

## 4. 边界与降级

- **原生 UI 视图**不渲染本面板（它是官方 Web 壳的右侧栏标签）。但 `review_request` 写的「【稿件审阅 · 动作】」块与调用卡片在任何客户端都可见，人类可直接在对话里回复 ⇒ 审阅闭环不依赖面板。
- **DSH Go 外接的非 DSH agent**（codex/qwen 等 ACP agent，`lib/agents/hub.js`）没有 DSH 会话与面板概念，插件不参与，也不应期待工具注册。
- **令牌生命周期**：`dsh web` 每次启动打印一次性 launch token（写进 `~/.dsh-go/agents/dsh/web.log`），DSH Go 用它换 `dsh-auth-*` cookie；**Host 进程重启即失效**（重连需重新生成，官方 Web 里是「设置 → 远程连接」）。
- **手机版面**：DSH Go 的手机布局垫片会折叠右侧栏（`[data-slot="root"] > _frame:not([data-sidebar-drawer]) > _rightbarCol` 隐藏 ⇒ 面板改走 drawer 开关），功能不裁剪。另外 `@media (pointer: coarse)` 下它会给 main 里的 `button/[role=button]/select/input` 强制 `min-width/min-height: 44px`（官方提供 `data-dsh-adapt="off"` 退出）：**我们的行内跳转芯片已声明退出**（44px 会破坏它在文字行里的排版）；审阅卡片的按钮**不退出**，手机上的大触点更合适。桌面 WebView 无此规则（非 coarse pointer）。
- 插件对宿主能力全部**防御式读取**（`try/catch` + 能力探测）：缺 `sidebarRight` / `contextMenus` 等面时只是少一个入口，不会整体失效。

## 5. 分发形式

包名已改为可发布的 **`@zhongjie-cai/just-edit-review`**（去掉 `private`，补了 `repository`/`bugs`/`homepage`/`keywords`）。身份只剩**一处真源**：`package/package.json` 的 `name` —— `build.mjs` 的 module id、`sync.mjs` 的安装目录、`index.ts` 的 `PACKAGE_ID`/`REVIEW_ID` 与 `plugins.row.config` 的 key（`${PACKAGE_ID}#${ROW_ID}`）、`cordis.patch.yml` 的 `name` 都跟着它走；日后换 scope 只改这一行（改完 `npm test` + 重装 profile）。

| 形式 | 做法 | 状态 |
|---|---|---|
| **tarball（默认）** | 在 `package/` 下 `npm pack` → `package/zhongjie-cai-just-edit-review-<ver>.tgz`；插件页"添加插件"或 `install_bundle` 按 `file:` 安装 | 已在用；无外部依赖，升级换包。注意 `.gitignore` 排除 `*.tgz`（**仓库里没有 tarball**）：要发给别人就从 GitHub Release 的附件取，或自己 `npm pack` |
| npm 发布 | 元数据就绪（`license: MIT`、`repository`、`publishConfig.access: "public"`、`package/README.md`）；名字实测未被占用（`npm view @zhongjie-cai/just-edit-review` → 404）。发布走 GitHub Actions 的 **Release** workflow（选 patch/minor/major，CHANGELOG 必须已有该节；见仓库 README「发布」），或本地 `cd package && npm publish`。装侧：`install_bundle` 按 `@zhongjie-cai/just-edit-review@<ver>` | CI 已写好，**尚未运行**（需先配 `NPM_TOKEN` 与 npm 用户名/org） |
| 插件索引（实验性） | 启用 `@deepseek-ai/dsh-experimental-plugin-market-bundle`，把 bundle 加进自建索引 | 依赖实验性 bundle，需要发布渠道 |

改名后 profile 里是**新包名**：旧的 `@local/just-edit-review` 要卸载，避免同一面板被装两份（两套 tab 类型、两份卡片注册）。
