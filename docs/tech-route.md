# 技术路线

**结论先行**：维持「Astro 静态 + Git 内容管线 + Cloudflare Pages」，不转向 XinBlog 式的动态全栈；它的功能点子按静态兼容的方式选择性吸收。对比事实见 [research/xinblog.md](research/xinblog.md)（2026-11 快照，2026-11-22 复核）。

## 本站现状

- Astro 7 静态输出，六路由；运行时依赖只有 `astro` 与 `@astrojs/rss`。
- 内容 = `src/content/posts/` 的 Markdown（content collections + schema 校验），文件名即 URL，随 Git 版本化；RSS / sitemap / robots / 上一篇下一篇 / 篇内目次全部构建期生成。
- 样式 = 手写 CSS tokens（宣纸 / 青瓷 / 玄墨三套同骨架色板）+ 组件 `<style>`；交互 = 原生脚本；JS 预算 < 30KB。
- 字体自托管子集：文楷约 230KB + Maple Mono 约 43KB，`npm run fonts` 按站内用字重建。
- 部署 = push → GitHub → Cloudflare Pages 构建 `dist/`；无服务器、无数据库、无 adapter、无追踪。
- 硬约束见 [AGENTS.md](../AGENTS.md)：不新增依赖；中国风只做配色 / 排版 / 印章；玻璃只做浮动仪器；动效 120–200ms。

## XinBlog 的路线（事实摘要）

React 19 + Vite 的 CSR 单页应用：MUI + emotion 样式，正文存 Cloudflare D1（`posts.content` Markdown 字符串、封面 base64 入库），运行时 `react-markdown` 渲染；356KB 单文件 Worker + 4 个 D1 库 + 20 余个后台页；Live2D、点击粒子、场景特效、10 套主题预设。无 RSS、无归档路由、文章页无独立 title/canonical；声明的 Inter/Fira Code 从未加载，实际回退系统字体；聊天 WebSocket 服务未开源，clone 后不能完整自托管。MIT。

## 逐维对比

| 维度 | 知遥（本仓库） | XinBlog | 判定 |
| --- | --- | --- | --- |
| 内容管线 | Git + Markdown 文件，可 diff、可离线、可迁移 | D1 数据库 + 后台，导出成本高 | 静态胜：博客的核心资产是内容 |
| SEO / 分享 | 构建期每页 meta / canonical / RSS / sitemap | CSR，`document.title` 恒为站名，无文章级 meta | 静态胜 |
| 中文排版 | 18px/2.0、32–34 字行宽、自托管文楷、着重号与页边批注 | ≈16.8px/1.8、系统字体、1200px 容器无行宽约束 | 本站胜，且是核心卖点 |
| 首屏体量 | 产物约 680KB，首屏字体 ≤ 400KB，JS < 30KB | MUI + recharts + katex + Live2D 404KB + logo 510KB + Worker 356KB，首屏依赖 API 往返 | 静态胜 |
| 功能密度 | 六路由 + 三配色 + RSS/sitemap | 搜索 / 评论 / 音乐 / 友链 / 留言墙 / 聊天 / AI / 统计 / 后台 | XinBlog 胜，但多数与「内容为主的博客」无关 |
| 维护成本 | 无后端、无数据库、无鉴权面 | D1 schema + Worker + 三级权限，快速迭代期接口易变 | 静态胜 |
| 自托管完整性 | clone 即完整 | 聊天服务未开源、建表需手工 | 静态胜 |
| 视觉定制 | 设计宪法约束下的三套色板 | 10 预设 + 渐变卡片 + 特效 | 定位不同：本站的克制是刻意的 |

## 取舍决策

**维持静态路线。** 理由：

1. 目标是「可直接开源的个人博客样式 Demo」+ 内容为主。内容管线倒置（进数据库）会丢掉 Git 版本化与离线写作，得不偿失。
2. XinBlog 的功能密度以 SEO、中文排版、首屏体量、维护成本为代价——这四项恰是本站的卖点与 AGENTS.md 硬约束。
3. 「零服务器成本」两者都做到，静态更彻底：连数据库和 Worker 都不需要。

**吸收（静态兼容形式）**：

- 站内搜索：构建期生成索引 JSON + 原生 JS 过滤。XinBlog 是拉全量文章再前端过滤；静态站可以做得更小更快。→ P1。
- 友链：静态页 + 数据文件即可，不需要数据库。→ P2 可选。
- 主题参数化的思路已有对应物（三套色板）；不扩成 10 套预设，设计宪法不允许渐变卡片路线。

**不吸收（及原因）**：

- D1 存正文 / 后台管理：内容管线倒置，丢版本化。
- React / MUI / CSR：SEO 与体量劣势，违反「不新增依赖」。
- Live2D、点击粒子、场景特效、渐变卡片：AGENTS.md 禁止环境装饰与渐变光晕。
- 封面 base64 入库：图片走 `public/images/`，仓库即资产。
- 音乐播放器 / 聊天 / 留言墙 / AI 写作：与内容为主的定位无关（播放器虽在玻璃允许清单里，现阶段不做）。
- PWA：XinBlog 自身是半成品（manifest 404）；静态站离线价值低。

**真实差距只有一处：评论。** 选项 a) 不做评论，页脚留邮箱（默认，符合「静」的定位与无追踪承诺）；b) giscus（GitHub Discussions 承载，引入外部脚本与第三方隐私面，需要单独拍板）。→ 决策点。

## 路线图

### P0 开源准备

1. `LICENSE` 定稿（建议 MIT，与 Astro MIT、字体 OFL 相容；README 目前「待定」）。**待拍板**。
2. CI 守门：`.github/workflows/ci.yml` 跑 `npm ci && npm run check && npm run build`（deploy.md 已列为可选，开源前转必做）。
3. 用 `scripts/screenshot.mjs` 重拍六路由截图（旧 `.preview/` 截图已清理），做「遮住 logo」盲测；README 可放 1–2 张。
4. 域名对齐：确定 `realimote.com` / `realimote.dev` / `*.pages.dev`，设 `SITE_URL`，按 [deploy.md](deploy.md) 推 GitHub 建 Pages 项目。**待拍板**。

### P1 内容与搜索

5. 写第一批真实文章（现有 6 篇是排版样本，正文不改）；每次内容变更后 `npm run fonts`。
6. 站内搜索：构建期 `index.json`（标题 / 摘要 / 标签 / 正文关键词）+ 原生 JS，新增 JS ≤ 10KB，零依赖。
7. 字体子集覆盖核对：`scripts/build-wenkai.mjs` 的 sources 必须覆盖所有含站内用字的源文件（审计若发现缺字即修）。

### P2 可选交互（逐项拍板，不得破坏约束）

8. 评论：无（邮箱）vs giscus。
9. 友链页。
10. Cloudflare Web Analytics（无 cookie）：与「无追踪」表述的一致性先想清楚。

### 持续护栏

- JS < 30KB、首屏字体 ≤ 400KB；`check` + `build` 全绿；六路由验收。
- 内容变更必跑 `npm run fonts` 并连同 woff2 提交。
- Astro 7.x 补丁随升；大版本升级单独评估，不顺手升。

## 决策点（待作者拍板）

| 事项 | 选项 | 建议 |
| --- | --- | --- |
| LICENSE | MIT / 其他 / 暂不开源 | MIT |
| 最终域名 | realimote.com / realimote.dev / pages.dev | 已有域名则对齐之 |
| 评论 | 无（邮箱）/ giscus | 先无，保持「静」 |
| 统计 | 无 / Cloudflare Web Analytics | 先无 |
