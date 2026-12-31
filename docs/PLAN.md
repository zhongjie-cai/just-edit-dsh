# 开发计划与里程碑

> 交付顺序按"先能看见、再能用、后好用"。每个里程碑结束时插件都处于**可安装可用**状态。
> 工作目录：`D:\Code\just-edit-dsh`；安装方式：`plugin_manager install_bundle` → `package/` 目录（本地安装为链接，改动源码后 `set_plugin` 重组即可）。

## 里程碑总览（M0–M5）

| 里程碑 | 内容 | 验收 | 预估 |
|---|---|---|---|
| M0 | 骨架：bundle 包 + 空 tab 安装可见 | Plugins 页出现「稿件审阅」，右侧栏出现 tab，主题/文案正确 | 0.5 天 |
| M1 | 列举 + 渲染：文件列表、稿件读取与 Markdown 渲染 | US-1、US-2 | 1–1.5 天 |
| M2 | 选区交互：动作条 + 描述对话框 + 消息发送 | US-3、US-4 | 1 天 |
| M3 | 跟进与状态：watch 重渲染 + 会话状态条 + 排队数 | US-5、US-6 | 1 天 |
| M4 | 打磨：变更块高亮、状态持久、错误边界、i18n 校对、单测 | FR-08/11 全部 P0/P1 项 | 1 天 |
| M5 | 文档与交付：DETAIL.md、图标、README、dsh-go 兼容说明、最终验证 | 页面走查通过 + 需求 §3 全部故事复核 | 0.5 天 |

合计约 5 个工作日（不含开放问题的等待时间）。

## M0 骨架

1. 仓库级 `package.json`（devDeps：esbuild、typescript、vitest）+ `build.mjs`（esbuild → `package/client.js`，注入 `__ModuleLoader__` 包装）。
2. `package/`：`package.json`（`engines.dsh: ^0.3.0-rc.4`、`dsh.bundle.patch`、`dsh.client`）、`cordis.patch.yml`、`index.js`（空 apply）、`locale/{en,zh}.json`、`icon.svg`（原创：文档+光标段+光标）、`docs/DETAIL.md` 占位。
3. Client 模块最小体：注册 `sidebarRightTabs` 定义 + `sidebar.right.pane.tab` / `.title`，tab 体渲染"加载中"占位；`ctx.locale.register('justEditReview', …)`。
4. `install_bundle` 安装 → `set_plugin` 确认 applied → 页面确认 tab 出现（截图）。

**风险**：client 模块未被装载（`dsh.client` 扫描语义）；slot key 与 0.3.0-rc.4 不符 → 先 `cordis_inspect` Client 面或对照已安装包源码。

## M1 列举 + 渲染

1. `fs.ts`：递归 list（忽略 `.`*、深度 12、上限 5000）、`read` 分页聚合（1 MiB 截断）。
2. `markdown/`：块级子集解析器（含源行区间）+ React 组件 + CSS 模块（`je-` 前缀、宿主 token）。
3. 列表 UI（折叠面板 + 当前文件行）与正文区；空态/错误态。
4. 单测：解析器边界（嵌套列表、表格、代码块内 `#`、frontmatter、HTML 转义）。

**验收**：在含多目录 MD 的会话工作区里浏览、切换即时；渲染对照 just-edit 的 Markdown 子集样例。

## M2 选区交互

1. `selection.ts`：选区监听（面板根内）、近似行区间、动作条定位与收起。
2. `dialog.tsx`：自绘 Modal（焦点圈定、Escape、Ctrl+Enter、600 字选区预览）。
3. `prompt.ts`：§6 模板组装 + `ISession.prompt(...,'queue')` + 失败重试条。
4. jsdom/纯函数单测：模板、行区间；页面手工走查：三种动作各发一条，观察 agent 响应。

**验收**：对一段文字点「修改」并留空描述 → 会话出现消息 → agent 开始改稿。

## M3 跟进与状态

1. `fs.ts` 增加 `watchFile()`：`changes` 帧 → 防抖 300ms → 重读 → 换引用；`deleted/created` 语义；流断退避重订阅。
2. `store.ts`：会话快照订阅（running、pending 队列数、error）；"已更新 · 刚刚"浮层提示；滚动位置尽量保持。
3. 目录级 watch → 列表自动刷新（agent 新建稿件可见）。

**验收**：发起请求后切到另一稿件审阅；agent 保存第一稿件时，回到该稿件可见新内容 + 高亮；状态条全程正确。

## M4 打磨

1. 行级 diff（LCS 上限 8k 行）→ 变化块 `je-flash`；
2. `localStorage` 记住每会话最后打开文件与滚动位置；
3. 边界矩阵（设计 §8）逐条走查；
4. i18n 校对（zh/en）、宽模式（面板加宽）、刷新按钮；
5. 单测补齐（diff、映射）；`tsc --noEmit` 干净。

## M5 文档与交付

1. `package/docs/DETAIL.md`（功能/用法/限制，zh+en 视宿主策略）与 `locale` 完善；预览图可选。
2. 根 README：安装（Plugins > Add plugin / `install_bundle`）、开发（`node build.mjs --watch`）、DSH Go 兼容矩阵落地情况（Q1 已确认：DSH Go 内置官方 DSH 运行时，兼容已核实）。
3. 最终页面走查 + 截图存档 `docs/screenshots/`；git 提交。

## 依赖与前置

- 开放问题 Q1–Q6 的回答（见需求 §7）；开发按推荐默认先行，返工面已收敛在 store/常量层。
- Client inspect（`Slots.listSubTree`）需连接的页面；不可用时以已安装包源码为准（当前即此策略）。

## 风险清单

| 风险 | 影响 | 缓解 |
|---|---|---|
| slot/tab 契约在 rc 版本间漂移 | M0 受阻 | 对照 0.3.0-rc.4 已安装源码；`engines.dsh` 锁下界 |
| `workspaceFiles.changes` 语义差异（帧类型） | M3 | 实现前读 `dsh-api-workspace-files` types；降级：轮询 `stat` |
| 大 Markdown 渲染卡顿 | 性能 | 1 MiB 上限 + 截断提示；虚拟滚动为 v2 |
| 纯 wire 宿主（非官方运行时）不支持 Client 模块装载 | FR-10 | §9 降级路径：纯 client.js 注入说明；已确认 DSH Go 桌面内置官方运行时，此风险仅对未来第三方 wire 宿主成立 |
