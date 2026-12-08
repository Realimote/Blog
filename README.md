# 知遥 / REALIMOTE

> 一个个人开发者的案头。纸墨做底，玻璃做器。

知遥的个人博客与样式演示。Astro 将 Markdown 生成静态页面。宣纸、青瓷、玄墨三套配色共用册页排版，浮动导航使用玻璃材质。[工程与设计约束](AGENTS.md)

导航和设置浮层在 Chromium 中使用透光玻璃与 SVG 边缘折射，在 Firefox 和 Safari 中使用整块均匀磨砂。[液态玻璃实现](docs/tech-route.md#液态玻璃)

点击或轻触页面留白可触发鲸鱼彩蛋。首次是点阵，之后与代码文字交替。开启系统的「减少动态效果」时禁用。[彩蛋实现与调试](docs/tech-route.md#鲸鱼彩蛋)

## 本地开发

需要 Node.js 22.23.4 或更高版本。`.nvmrc` 记录了项目使用的版本。

```bash
npm ci
npm run dev
```

打开 `http://localhost:4321/`。提交前运行 `npm run check` 和 `npm run build`，再用 `npm run preview` 查看 `dist/` 中的静态产物。

| 页面 | 内容 |
| --- | --- |
| `/` | 扉页与最近日志 |
| `/blog/` | 全部日志、关键词搜索与标签筛选 |
| `/blog/<slug>/` | 文章、篇内目次和标签 |
| `/rice/` | 案头与桌面配置 |
| `/about/` | 自述与联系 |
| 无效地址 | 404 与返回目次入口 |

构建同时生成 `/sitemap.xml` 和 `/robots.txt`。

## 写作与上线

- 文章写在 `src/content/posts/`。新增或修改文章后，运行 `npm run fonts` 并提交更新后的字体子集。[写作指南](docs/writing.md)
- 运行 `npm run publish`，在 `http://127.0.0.1:4322/` 上传单篇 Markdown、编辑标签并推送到生产分支。[本地发布页](docs/writing.md#本地发布页)
- 将生产分支接入 Cloudflare Pages，推送会触发静态构建和部署。[部署指南](docs/deploy.md)

## 项目目录

```text
src/
├── components/      导航与文章列表
├── content/posts/   Markdown 文章
├── data/            站点信息与代码配色
├── layouts/         公共页面布局
├── lib/             文章字段、查询与日期格式
├── pages/           页面、搜索索引与站点地图
├── scripts/         鲸鱼彩蛋适配与上游资源
└── styles/          配色、字体、玻璃与正文样式
scripts/
├── fonts/           字体子集生成
├── publish/         本地发布工具与网页资源
└── screenshot.mjs   Chrome 截图工具
public/              静态资源、字体与部署响应头
docs/                写作、部署与技术路线
```

## 截图验收

启动预览服务后，可用本机的 `google-chrome-stable` 截图。检查六类页面、手机宽度、三套配色和减少动态效果设置。遮住标识后，中文博客的排版仍应成立。

```bash
mkdir -p .preview
node scripts/screenshot.mjs http://localhost:4321/blog/ .preview/blog.png 1440 900
```

## 许可

项目代码许可待定。自托管字体、液态玻璃移植代码和 DeepSeek Harness 鲸鱼彩蛋各自沿用上游许可。站点由 Astro 构建。[字体声明](public/fonts/NOTICE.md) · [液态玻璃 MIT 许可证](public/licenses/shuding-liquid-glass.txt) · [鲸鱼彩蛋 MIT 许可证](public/licenses/deepseek-home-whale.txt) · [Astro](https://astro.build/)
