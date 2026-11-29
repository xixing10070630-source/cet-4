# 四级高频700词 · 考前冲刺背词网站

离线可用的大学英语四级（CET-4）高频词背词与拼写默写静态应用，基于 React + TypeScript + 原生 CSS 构建，内置 692 条完整词库（美式音标与 `en-US` 美音朗读），所有学习进度保存在浏览器 `localStorage`，刷新不丢失、断网可用。

## 本地开发与构建

```bash
npm install
npm run dev      # 启动本地开发服务器（默认端口 3000）
npm run build    # 生成静态发布产物到 dist/
npm run lint     # TypeScript 类型检查
```

## 部署到 Cloudflare Pages

1. 将本项目源码推送到 Git 仓库（或通过 AI Studio 右上角导出完整源码包后直接上传/连接仓库）。
2. 在 Cloudflare Pages 创建项目并设置构建配置：
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
3. 单页路由重定向：`public/_redirects` 已内置 `/* /index.html 200`，执行 `npm run build` 后会自动输出到 `dist/_redirects`，Cloudflare Pages 会自动识别并启用单页应用路由回退。
