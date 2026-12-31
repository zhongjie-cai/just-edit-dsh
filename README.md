# just-edit-dsh

把 [just-edit](https://github.com/zhongjie-cai/just-edit) 的「浏览稿件 → 选中文字 → 让 AI 改 → 实时跟进」核心体验做成 **DeepSeek Harness（DSH）插件**，并采用对 **dsh-go** 友好的架构（全部逻辑在浏览器 Client 模块，宿主零 JS 逻辑）。

## 它做什么

1. 在 DSH Web GUI 右侧栏提供「稿件审阅」面板，递归列举并渲染当前会话工作目录下的 Markdown 稿件；
2. 选中正文文字 → 浮出「修改 / 调整 / 删除」动作 → 描述对话框（可留空）→ 组装成一条普通用户消息发给 agent；
3. agent 改稿时面板实时重渲染（变化块闪烁），并展示会话执行状态（空闲/运行中/排队请求数）；
4. 执行期间你可以继续在同一面板审阅其他稿件、继续排队新请求。

## 文档

- [需求文档](docs/REQUIREMENTS.md)（含开放问题）
- [设计文档](docs/DESIGN.md)（架构、宿主接口、消息模板、dsh-go 兼容矩阵）
- [开发计划与里程碑](docs/PLAN.md)

## 安装（本地目录）

DSH 内：Plugins → Add plugin → 选择 `package/` 目录；或由 agent 执行 `install_bundle` 安装 `package/`。
安装即生效（HMR），刷新 Web GUI 后在右侧栏出现「稿件审阅」。

## 开发

```bash
npm install         # esbuild / typescript / vitest
npm run build       # src → package/client.js（提交入库，安装无需构建）
npm run watch       # 开发期监听
npm test            # 渲染器/diff/模板单测
```

改动 `package/src` 后：`npm run build`，然后在插件管理中对该行 `set_plugin enabled:true` 触发重组，Client 模块经 HMR 到达打开的页面。

## 状态

开发中：按 [PLAN.md](docs/PLAN.md) 的 M0–M5 推进。
