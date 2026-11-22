# 知遥 / REALIMOTE

> 一个个人开发者的案头。纸墨做底，玻璃做器。

知遥（Realimote）的个人博客与样式 Demo。用中国传统的纸、墨、朱砂、青瓷建立配色，用现代玻璃控件承担交互，用册页与目次组织排版。

## 状态

**六路由完成。** 首页、目次、文章、案头、自述与 404 都已换成「纸墨 + 玻璃」系统；旧 React / Tailwind 实现与旧资源已清理。

## 设计宪法

只有三处允许出现中国风：**配色、排版结构、一枚印章**。其余组件一律现代。

- **配色**：三套同骨架色板——宣纸（默认）、青瓷、玄墨。只换光线与饱和度，不改色相顺序。
- **排版**：扉页、目次、天头地脚、页边批注、竖排题签（全站仅一处）、留白。
- **组件**：现代玻璃控件，不仿古。按钮不是砚台，导航不是卷轴。
- **字体**：全站霞鹜文楷 GB Screen（单一字重，无粗体）；代码用 JetBrains Maple Mono。
- **玻璃**：只做浮动仪器，两档模糊，一屏不超过两块。
- **禁止**：云纹、回纹、山水、毛笔字、渐变光晕、颗粒动画、滚动入场、跑马灯、酸性绿、斜体衬线、全大写等宽标签。

完整规则见 [AGENTS.md](AGENTS.md)。

## 页面

| 路由 | 内容 |
| --- | --- |
| `/` | 扉页与目次：站点标记、一句题记、最近日志 |
| `/blog/` | 目次表：编号、篇名、日期、分类 |
| `/blog/[slug]/` | 册页：单栏长文、页边批注、代码块 |
| `/rice/` | 案头：桌面配置清单 |
| `/about/` | 自述 |
| `/404` | 一句题跋，回到目次 |

路由保持 ASCII，中文只做显示名。

## 技术

- Astro 7，静态输出；无追踪、无外部字体 CDN。
- 手写 CSS tokens + 原生脚本；无 React / Tailwind。
- 字体自托管：霞鹜文楷 GB Screen 按站内用字子集为单个 woff2（约 230KB），`npm run fonts` 重新生成（需完整 TTF，可用 `WENKAI_TTF=/path/to/LXGWWenKaiGBScreen.ttf` 指定）。代码字体同样按代码用字子集为 43KB（`MAPLE_TTF=...`）。
- 路线取舍与分阶段路线图见 [docs/tech-route.md](docs/tech-route.md)（含与 XinBlog 的逐维对比）。

## 开发

需要 Node.js ≥ 22.23。

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # 静态输出到 dist/
npm run preview
npm run check
```

截图验收（零依赖，走本机 Chrome 的 CDP；输出到 `.preview/`，已被 git 忽略）：

```bash
node scripts/screenshot.mjs http://localhost:4321/ .preview/home.png 1440 900
```

## 上线

推送即部署：代码在 GitHub，Cloudflare Pages 自动构建，构建命令 `npm run build`，输出 `dist/`。纯静态，不需要 adapter，也不需要服务器。完整步骤见 [docs/deploy.md](docs/deploy.md)。

默认站点地址是 `https://realimote.com`，构建时用 `SITE_URL` 覆盖（`.dev`、`pages.dev`、`github.io` 同理）：

```bash
SITE_URL=https://realimote.dev npm run build
```

## 写文章

文章在 `src/content/posts/`，文件名就是 URL（用 ASCII）。新增或修改文章后要重跑 `npm run fonts`——文楷是按站内用字裁剪的子集，新字不会自动进字体。完整流程见 [docs/writing.md](docs/writing.md)。

## 目录

```text
src/
├── components/        # Nav、EntryList
├── content/posts/     # Markdown 长文（6 篇，作排版样本）
├── data/              # site.ts、shiki-themes.mjs
├── layouts/Site.astro
├── pages/             # 首页、目次、文章、案头、自述、404 + RSS/sitemap/robots
├── styles/            # tokens / base / glass / fonts / prose
└── lib/zh.ts
scripts/               # 字体子集生成 + 截图脚本
docs/                  # 写作、上线、技术路线；research/ 外部项目调研
public/fonts/          # 文楷 + Maple Mono 子集
```

## 验收

三个词：**清、润、静**。遮住 logo 截六张图盲测；首屏不得出现旧站元素（酸性绿、斜体衬线、全大写 mono 标签、跑马灯、颗粒层、终端 hero、滚动入场）。

## 许可

待定，开源前确定。

## 致谢

- [霞鹜文楷 LXGW WenKai](https://github.com/lxgw/LxgwWenKai-Screen)（OFL）
- [JetBrains Maple Mono](https://github.com/SpaceTimee/Fusion-JetBrainsMapleMono)（OFL，基于 JetBrains Mono 与 Maple Mono）
- [Astro](https://astro.build/)（MIT）
