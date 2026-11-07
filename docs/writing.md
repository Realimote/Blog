# 写文章

文章是 `src/content/posts/` 下的 Markdown。**文件名就是 URL**：`my-new-post.md` → `/blog/my-new-post/`。文件名用 ASCII，标题可以用中文。

首页目次、`/blog/`、文章页、RSS、sitemap、上一篇/下一篇、篇内目次都由内容集合自动生成，不需要手动登记。

## 最短流程

1. 在 `src/content/posts/` 新建 `your-slug.md`（或复制一篇旧文）。
2. 填 frontmatter。
3. 写正文，用 `##` 分节。
4. 运行 **`npm run fonts`**（重要，见下文「字体子集」）。
5. `npm run dev` 预览；完成后 `npm run build`。

## Frontmatter

```yaml
---
title: '文章标题'
description: '一句话摘要。会出现在文章开头、页面描述和 RSS。'
pubDate: 2026-11-10
# updatedDate: 2026-11-12   # 可选，只影响 sitemap 的 lastmod
category: 开发              # 只能是「开发」或「Linux」
tags: [Astro, CSS]
issue: '007'                # 三位数字：首页卷次、文章「第〇〇七记」
reading: 8                  # 预计阅读分钟数
draft: false                # true 时不出现在任何列表、RSS、sitemap
---
```

| 字段 | 必填 | 作用 |
| --- | --- | --- |
| `title` | 是 | 文章 h1、目次、`<title>`、分享标题 |
| `description` | 是 | 文章开头 deck、meta description、RSS 摘要 |
| `pubDate` | 是 | 排序（新→旧）、中文日期、RSS 时间 |
| `updatedDate` | 否 | sitemap 的 lastmod；页面暂不显示 |
| `category` | 是 | 目次里的分类；只允许「开发 / Linux」 |
| `tags` | 否 | 卷末标签、RSS categories |
| `issue` | 是 | 首页「第〇〇六卷」与文章「第〇〇六记」 |
| `reading` | 是 | 文章头部的「N 分钟」 |
| `draft` | 否 | 草稿，默认 `false` |

`issue` 取最新一篇的编号作为首页卷次，所以新文章用递增编号（`007`、`008`）即可。

## 正文写法

- **`##` 分节**：自动生成「本篇目次」（≥2 个 `##` 时显示）和宽屏左页边的章节号（一、二、三）。`###` 不进目次，只做层级。
- **`**强调**`**：渲染成朱批红，不是加粗。一篇文章里不要用太多。
- **`*强调*`**：渲染成中文着重号（字下小点）。
- **引用 `>`**：左侧朱砂竖线。
- **列表**：符号是朱砂色。
- **代码**：用 ` ```语言 ` 围栏；代码块自动带语言标签和「复制」按钮，语法色随三套配色切换。行内代码用单个反引号。
- **图片**：放进 `public/images/`，正文用 `![说明](/images/foo.png)`；需要图注时写原生 HTML：
  ```html
  <figure>
    <img src="/images/foo.png" alt="说明" />
    <figcaption>图注</figcaption>
  </figure>
  ```
- **链接**：普通 Markdown 链接，自动下划线，悬停变朱砂。
- **表格**：Markdown 管道表格目前**不会渲染**（当前 Markdown 管道不启用 GFM）。需要表格时写原生 `<table>`，纸面样式已经备好。
- **不需要写**：目录、阅读时间、上一篇/下一篇、卷末印章，都是自动的。

## 字体子集（最容易忘的一步）

文楷是按站内实际用字裁剪的子集：`public/fonts/wenkai.woff2`（约 230KB / 949 字）。新文章出现新字时，**必须重新生成**：

```bash
npm run fonts
```

它会同时重建文楷和 Maple Mono 的代码子集（约 2 秒）：

- `public/fonts/wenkai.woff2`
- `public/fonts/jetbrains-maple-mono.woff2`

不跑的话，新字会回退到系统里的其他字体，和正文不是同一套字形。

- 默认读取本机安装的完整 TTF；换机器时用 `WENKAI_TTF=/path/to/LXGWWenKaiGBScreen.ttf MAPLE_TTF=/path/to/JetBrainsMapleMono-Regular.ttf npm run fonts`。
- 生成后把两个 `.woff2` 一起提交。
- 草稿文章也会被收进子集，所以可以在发布前先跑。
- 只改标点或已有字可以不跑，但建议每次改完内容都跑一次。

## 修改、下线与删除

- **改标题 / 摘要 / 日期**：首页目次、`/blog/`、RSS、页面 `<title>` 会自动更新。
- **改文件名**：URL 会变，旧链接会 404；发布后尽量不要改名。
- **改 `pubDate`**：排序会变；首页卷次取最新一篇的 `issue`。
- **临时下线**：`draft: true`。
- **删除文章**：删掉 md 即可，列表、RSS、sitemap 会自动少一篇。

## 新增分类

`category` 目前只允许「开发」「Linux」。要加分类，改 `src/content.config.ts`：

```ts
category: z.enum(['开发', 'Linux', '随笔']),
```

目次和文章会自动显示新分类，不需要改页面。

## 检查清单

- [ ] 文件名是 ASCII，标题 / 摘要 / 日期 / 分类 / issue / reading 都填了
- [ ] 用 `##` 分节，代码块写了语言
- [ ] 跑了 `npm run fonts`
- [ ] `npm run dev` 看过文章页、首页目次、`/blog/`
- [ ] `npm run build` 通过
