# 写文章

在 `src/content/posts/` 新建 Markdown 文件。文件名用小写英文字母、数字和连字符。`my-new-post.md` 的发布地址为 `https://blog.realimote.top/blog/my-new-post/`。

## 文章模板

```markdown
---
title: '文章标题'
description: '一句话摘要。'
pubDate: 2026-11-30
category: 开发
tags: [Astro, CSS]
issue: '003'
reading: 5
draft: false
---

这里写正文。

## 第一节

用 Markdown 写作。
```

| 字段 | 用法 |
| --- | --- |
| `title`、`description` | 必填。首页、文章列表、文章页和 RSS 订阅源均使用标题与摘要。 |
| `pubDate` | 必填。发布日期决定文章顺序，首页展示最近五篇。 |
| `category` | 必填。可填 `开发` 或 `Linux`，用于首页分类计数和文章列表筛选。 |
| `issue` | 必填。接续已发布文章的编号，用字符串保留前导零，如 `'003'`。首页卷次取最近一篇的编号。 |
| `reading` | 必填。手动填写预计阅读分钟数。 |
| `tags` | 可省略。填写文字列表，用于首页标签入口、文章末尾和文章列表筛选。 |
| `updatedDate` | 可省略。用于站点地图的最后更新日期。与发布日期不同时，文章页也会显示更新日期。 |
| `draft` | 可省略，默认 `false`。设为 `true` 后进入草稿状态。 |

## 正文与标签

- 用 `##` 分节。至少两个二级标题时，文章页会生成可折叠的目录，默认收起。代码块注明语言，页面会显示语言标签与复制按钮。
- `**强调**` 用朱砂色标记，`*强调*` 显示着重号。普通链接、引用和表格均使用正文样式。
- 正文使用标准 Markdown。配图可放到 `public/images/`，用 `![说明](/images/example.png)` 引用。需要图注时可用 `figure`、`img` 和 `figcaption`。
- 点击文章页的分类或文末标签，会打开带筛选条件的文章列表。关键词结果按相关度排序，并显示高亮片段。可结合分类和标签筛选，或分享浏览器地址栏里的结果链接。[搜索说明](search.md)

## 本地发布页

先配置对生产分支有写权限的 Git 远端，并准备下面两套完整 TTF。连接 Cloudflare Pages 后，推送生产分支会触发部署。[部署指南](deploy.md)

```bash
npm run publish
```

打开 `http://127.0.0.1:4322/`，拖入或选择一篇按模板写好的 `.md` 文件。核对预览，按行编辑标签，点击「推送」。同名文件会被拒绝。文章处于草稿状态时，将 `draft` 改为 `false` 后再选文件。配图等资源按正常 Git 流程提交。

工具在临时检出中准备依赖、重建字体、运行检查与构建，通过后将文章与字体一并推送。到了「已推送」阶段，可以从 Pages 看部署进度。配置了部署状态回读时，发布页会区分推送和实际部署结果。

| 启动环境变量 | 用途 |
| --- | --- |
| `PUBLISH_REMOTE`、`PUBLISH_BRANCH` | 指定 Git 远端和生产分支，默认为 `origin`、`main`。 |
| `PUBLISH_PORT` | 本地发布页端口，默认 `4322`。 |
| `SITE_URL` | 默认使用 `https://blog.realimote.top` 生成文章链接。如需覆盖，请与博客 Pages 项目的生产配置保持一致。 |
| `CLOUDFLARE_ACCOUNT_ID`、`CLOUDFLARE_PAGES_PROJECT`、`CLOUDFLARE_API_TOKEN` | 三项一起设置可回读部署。令牌使用 `Pages Read` 权限，放在本机启动环境中。 |

创建只读令牌的步骤见 [Cloudflare Pages API 文档](https://developers.cloudflare.com/pages/configuration/api/)。

## 手动发布与字体

新增或修改文章后都要重建字体子集。默认使用本机安装的完整字体，也可以传入 TTF 文件的路径。[霞鹜文楷 Screen 发布页](https://github.com/lxgw/LxgwWenKai-Screen/releases) · [JetBrains Maple Mono 发布页](https://github.com/SpaceTimee/Fusion-JetBrainsMapleMono/releases)

```bash
WENKAI_TTF=/path/to/LXGWWenKaiGBScreen.ttf \
MAPLE_TTF=/path/to/JetBrainsMapleMono-Regular.ttf \
npm run fonts
```

本机字体已处于脚本默认位置时，直接运行 `npm run fonts` 即可。之后用 `npm run dev` 预览，运行 `npm run check` 和 `npm run build`，提交文章及更新后的 `public/fonts/*.woff2`，再推送生产分支。

## 下线与删除

- 临时下线时设置 `draft: true`。下次部署会从首页、文章列表、文章路由、搜索、RSS 订阅源和站点地图移除该文章。改回 `false` 后可恢复。
- 删除文章前先检查站内引用，修正引用后删除 Markdown 文件并重新部署。已分享的地址会返回 404。
- 修改文章文件名会改变 URL。若只需要修改显示篇名，编辑 `title` 即可。
