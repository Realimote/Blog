# XinBlog（xiao-xin8/XinBlog）事实报告

> 快照：v0.7.1（commit `1536d42`，2026-11-13 推送）。2026-11-22 复核：main 已至 v0.7.2，技术栈不变（仅新增 `remark-breaks` 与 eslint 工具链），本报告结论仍有效。
> 本站的取舍决策与路线图见 [tech-route.md](../tech-route.md)。

**结论先行**：它不是 Astro 静态站，而是 **React 19 + Vite 的 CSR 单页应用 + Cloudflare D1/Worker 全栈博客系统**。与「静态博客」是两条路线，对比时应按「动态全栈」维度衡量。

**来源约定**：`API`=`https://api.github.com/repos/xiao-xin8/XinBlog`，`RAW`=`https://raw.githubusercontent.com/xiao-xin8/XinBlog/main/<path>`。

## 1. 仓库元信息（API 返回 200）
| 项 | 值 |
|---|---|
| 默认分支 | `main` |
| Star / Fork | 25 / 12（watchers 25，open issues 1） |
| 创建 / 最近推送 | 2026-07-23T15:49:23Z / 2026-11-13T16:18:03Z |
| 最新提交 | `1536d42` "V0.7.1 版本号升级" 2026-11-13T16:12:06Z |
| License | MIT（`LICENSE`：Copyright (c) 2026 XinBlog） |
| 描述 | "零服务器成本…可运行在 Cloudflare 免费套餐" 的现代个人博客系统 |
| Homepage | `https://xinblog.zhyhome.top/` |
| 语言 / 体积 | TypeScript / 3793 KB，topics 为空 |

【事实】homepage 指向**产品落地页**而非实例：实测 title 为「XinBlog - 零成本现代个人博客系统 | Cloudflare 一键部署」，其 sitemap.xml 列出 `/features.html`。

## 2. 技术栈（`RAW/package.json`，v0.7.1）
- 运行时：`react` 19.2.7、`react-dom` 19.2.7、`react-router-dom` 7.18.1、`zustand` 5.0.14
- UI：`@mui/material` 6.5.0、`@mui/icons-material` 6.5.0、`@emotion/react` 11.14.0、`@emotion/styled` 11.14.1、`notistack` 3.0.2
- Markdown：`react-markdown` 10.1.0 + `remark-gfm` 4.0.1 + `remark-math` 6.0.0 + `rehype-katex` 7.0.1 + `rehype-highlight` 7.0.2 + `rehype-sanitize` 6.0.0 + `katex` 0.18.4
- 其他：`recharts` 3.10.1（后台图表）、`dayjs` 1.11.21、`@emoji-mart/data` 1.2.1
- 构建：`tsc -b && vite build`；`vite` 8.1.1、`typescript` ~6.0.2。`vite.config.ts` 的 `build.outDir` 为 **`../deploy`（仓库外目录）**
- **无** Tailwind / PostCSS 配置文件；样式全部走 MUI `sx` + emotion
- **无** `.github/`（无 CI）、`vercel.json`、`netlify.toml`、`wrangler.toml`
- 部署：Cloudflare Pages —— `public/_routes.json`（`include:["/*"]` + 静态资源 exclude）+ `public/_worker.js`（**356,624 B / 8,502 行单文件 Worker**）+ 4 个 D1 库（`db/*.sql`，需手动执行初始化）

## 3. 结构与内容组织
`git/trees/main?recursive=1`：341 条目、未截断；`src` 245 文件、**53,069 行**。`components` 93 文件/612KB，`pages` 70 文件/871KB（`admin/Posts.tsx` 76KB、`admin/Ai.tsx` 56KB、`admin/Friends.tsx` 50KB）。

【事实】**没有 content collections、没有 Markdown 文章文件**。正文是 D1 `posts.content`（TEXT，Markdown 字符串），封面 `cover_base64` 也入库（`db/posts.sql`），运行时 `react-markdown` 渲染。

路由（`src/router/index.tsx`）：`/`、`/post/:slug`、`/tag/:slug`、`/about`、`/friends`、`/profile`、`/music`、`/message-wall`、`/chat`、`/chat/:roomKey`、`/agent`、`/agreement`、`/privacy`、`/404`；后台 `/admin/{posts,tags,media,appearance,live2d,music,comments,friends,ai,themes,users…}`。**无 `/archive`、无 `/rss.xml`、无独立搜索页**（`?q=` 复用首页）。

## 4. 视觉与设计（具体证据）
- 默认配色（`db/config.sql`）：主色 `#5b7cfa`、次色 `#ff8fb1`、`borderRadius: 16`
- 10 套预设（`src/types/theme.ts`）：极光 `#14b8a6/#06b6d4`、落日 `#f97316/#ec4899`、海洋 `#06b6d4/#3b82f6`、樱雾 `#f472b6/#c084fc`、翡翠 `#10b981/#14b8a6`、墨夜 `#1f2937`、暖砂 `#b08968`、黛蓝 `#475569`、玫瑰金 `#bd8063`、森野 `#4d7c5f`
- 明暗基底（`src/theme/index.ts`）：亮 `#f5f7ff`/paper `#ffffff`/正文 `#1a1d2e`/次要 `#5d6273`；暗 `#0f111a`/`#1a1d2e`/`#e8eaf6`/`#9fa3b5`
- 标志性渐变：`linear-gradient(135deg, primary, secondary)`；卡片 `hover: translateY(-4px)` + 阴影；`solid` 预设关掉渐变
- 字体：`"Inter", "PingFang SC", "Microsoft YaHei", sans-serif`；代码 `"Fira Code"` / `"JetBrains Mono"`
  【事实】**全仓无 `@font-face`、无 .woff/woff2、index.html 无字体外链** → Inter/Fira Code 从未加载，实际全量回退系统字体
- 正文排版（`src/components/Post/PostContent.tsx`）：`lineHeight: 1.8`、`fontSize: 1rem / md 1.05rem`（≈16.8px）、h1 700 且 `-0.02em`；容器 `Container maxWidth="lg"`（1200px），**正文无独立 measure 上限**
- 组件形态：MUI `Card/Chip/AppBar/Drawer` 重样式化；导航 `backdrop-filter: blur(12–16px)` 液态玻璃（`Frame/NavBar.tsx`）；4 套文章卡主题包（边框画报/玻璃画报/3D翻书/粗框信纸，`src/themes/builtin.ts`）；Live2D 看板娘；点击粒子 7 种；场景特效樱花/雪/萤火/海洋

## 5. 功能清单
| 能力 | 状态 | 实现 |
|---|---|---|
| 搜索 | ✅ | 纯前端 `searchPosts`，标题 100/80/50 + 摘要 20 + 标签 30；搜索时 `fetchAllPosts()` 拉全量再过滤（`src/utils/search.tsx`、`Home.tsx:97`） |
| 评论 | ✅ | 嵌套 `parentId`、后台审核（`src/api/comments.ts`） |
| 暗色 | ✅ | zustand persist，`localStorage['theme-mode']` + `prefers-color-scheme` |
| RSS | ❌ | 无生成逻辑（Worker 里的 "RSS" 仅用于 AI 搜 Bing） |
| SEO | ⚠️ 站点级 | `siteStore.applySiteMeta` 写 title/description/og:*/twitter:card，但 `document.title` 恒为站名，文章页无独立 title/canonical，CSR 无 SSR |
| 统计 | ✅ | `posts.views` + 后台 recharts 折线（`admin/Dashboard.tsx`） |
| 音乐 | ✅ | 网易云歌单/163cn.tv 短链解析 + 全局播放器 |
| 友链/标签/留言墙/聊天/AI | ✅ | `/friends`、`/tag/:slug`、弹幕/翻牌/时空隧道、WebSocket 聊天+音视频、AI 写作与 Agent（`public/skills` 10 个） |
| 归档 | ❌ | 无路由无组件 |
| PWA | ⚠️ 半成品 | `sw.js` 已注册，但 `public/manifest.json` 缺失，线上 `/manifest.json` 实测 **404** |

## 6. 优点 / 明显短板
**优点**：功能密度罕见（20+ 后台页）；主题以 `ThemePackage` + schema 参数化下发，后台可视化调参；Cloudflare 免费栈零服务器成本；MIT；全 TS；三级权限（guest/admin/super_admin）。

**短板（针对「个人博客 + 内容为主 + 中文排版」）**：
1. **内容管线倒置**：文章在 D1 而非 Git，无 Markdown 文件、无版本化、无离线写作；导出/迁移成本高；封面 base64 存库。
2. **SEO 结构性劣势**：CSR 单页 + 无文章级 meta + 无 sitemap/RSS 源码，分享卡片与收录均吃亏。
3. **中文排版基本缺位**：16–16.8px/1.8、系统字体、无中西文混排/标点挤压/首行缩进、1200px 容器内长行无 measure 约束。
4. **体积与首屏**：MUI + recharts + katex + highlight.js；`public/live2d` ≈404KB、`logo.png` 510KB、Worker 356KB；首屏内容依赖 API 往返。
5. **仓库卫生**：构建输出到仓库外 `../deploy`；根目录残留调试脚本 `t-verify.cjs`；无 CI；无 `wrangler.toml`（建表需手工）；README 自认**聊天 WebSocket 服务未开源**，故 clone 后不能完整自托管。

## 7. 存在性
`GET /repos/xiao-xin8/XinBlog` → **HTTP 200**，仓库公开非空（341 条目、非 archived），不存在"空仓库/404"情形。【事实】

【推测】基于 `pushed_at` 集中在 2026-11 与 v0.7.x 版本号，项目仍处快速迭代期，接口与主题 schema 可能变动，二次开发需锁定 commit。
