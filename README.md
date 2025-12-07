项目目标：实现一个方便生成 .ics 日历文件的工具。用户在网页中选择事件信息，即可下载并分享给他人添加到日历。已切换为纯前端实现，适合 GitHub Pages 托管。

使用方式
- 客户端生成：一次性填写信息并下载 .ics
- 构建模式（纯前端）：分步填写（草稿存 localStorage），预览后下载 .ics

技术栈
- 前端：React（Vite + TypeScript）
- 样式：自定义深色样式（可替换为 shadcn/ui）

目录结构
- app/ 前端单页应用（Vite）
- .github/workflows/deploy.yml GitHub Pages 部署工作流

本地运行
1) 前端
   cd app
   npm install
   npm run dev
   打开终端提示的本地地址（一般为 http://localhost:5173）。

构建与部署（GitHub Pages）
- 推送到 main/master 分支后，Actions 自动构建 `app/dist` 并部署到 Pages
- `app/vite.config.ts` 已设置 `base: './'`，适配项目页路径

功能说明
- 字段：标题、开始/结束时间（支持“全天”）、地点、描述、提前提醒（分钟）、组织者、参与者列表
- 构建模式支持保存/清除草稿（localStorage）
- 预览 ICS 原文并下载 .ics

演示脚本（本地）
- node scripts/build-ics-demo.js
  - 生成示例 ICS 文件 `frontend-only-demo.ics`

后续工作
- 升级 UI 为 shadcn/ui 组件
- 扩展字段（RRULE 重复规则、时区等）
