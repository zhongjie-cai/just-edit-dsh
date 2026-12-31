# just-edit-dsh

把 [just-edit](https://github.com/zhongjie-cai/just-edit) 的「浏览稿件 → 选中文字 → 让 AI 改 → 实时跟进」核心体验做成 **DeepSeek Harness（DSH）插件**，同时兼容 [DSH Go](https://github.com/ccch1mneyyy/dsh-go)（社区 Flutter 客户端，桌面端内置官方 DSH 运行时）。架构为 **Client-first**：全部业务逻辑在浏览器 Client 模块，宿主侧零 JS 逻辑，只依赖标准 Remote wire 契约。

## 它做什么

1. 在 DSH Web GUI 右侧栏提供「稿件审阅」面板，递归列举并渲染当前会话工作目录下的 Markdown 稿件；
2. 选中正文文字 → 浮出「修改 / 调整 / 删除」动作 → 描述对话框（可留空）→ 组装成一条普通用户消息发给 agent；
3. agent 改稿时面板实时重渲染（变化块闪烁），并展示会话执行状态（空闲/运行中/排队请求数）；
4. 执行期间你可以继续在同一面板审阅其他稿件、继续排队新请求。

## 在哪打开

面板只出现在 **DSH 官方 Web UI**：刷新页面 → 打开工作目录含 `.md` 的会话 → 展开右侧栏 → 引导页（"开始"）点「稿件审阅」卡片。
DSH Go 的原生聊天视图不渲染 Web 插件（其插件页会标注为"网页版"）；要在 DSH Go 里用，把会话切到官方 Web UI 视图（手机使用需先扫码配对连上 PC 网关；提示"没有连上这台PC"是该连接未建立，与插件无关）。

## 文档

- [需求文档](docs/REQUIREMENTS.md)（含开放问题）
- [设计文档](docs/DESIGN.md)（架构、宿主接口、消息模板、dsh-go 兼容矩阵）
- [开发计划与里程碑](docs/PLAN.md)

## 安装

官方路径：DSH 插件管理中安装本目录（或 npm 包）。**Windows 注意**：本机若对联接点（junction/symlink）有重解析点信任限制，`install_bundle` 直接指向目录会失败；此时用 tgz 方式：

```bash
cd package && npm pack          # 生成 local-just-edit-review-<ver>.tgz
```

然后把该 tgz 交给插件管理 `install_bundle`（或 Plugins → Add plugin）。安装启用后（Client HMR 或刷新页面），右侧栏引导页出现「稿件审阅」卡片。

## 开发

```bash
npm install         # esbuild / typescript / vitest
npm run build       # src → package/client.js（提交入库，安装无需构建）
npm run watch       # 开发期监听
npm test            # 渲染器/diff/模板单测
```

改动 `package/src` 后的完整回路（tgz 安装形态下）：

```bash
node build.mjs      # 或 npm run build
node sync.mjs       # 把运行时文件刷进 %USERPROFILE%\.dsh\profiles\web\node_modules\@local\just-edit-review
```

再在插件管理中对该插件 `set_plugin enabled:false` → `enabled:true`（触发重组），Client 模块经 HMR 到达打开的页面；未打开页面则下次加载生效。

## 状态

M0–M4 已实现（列举/渲染/选区动作/发送/实时跟进/闪烁/i18n，20 项单测）；M5 文档与页面走查进行中。
