# 上线

站点是**纯静态输出**：`npm run build` 生成 `dist/`，没有 SSR、没有数据库、不需要 `@astrojs/cloudflare` adapter。上线链路只有一段：

```text
本地 git push → GitHub 仓库 → Cloudflare Pages 构建 → 全球边缘节点
```

Cloudflare 每次推送到生产分支都会重新构建；推送到其他分支会得到一个预览 URL，不影响线上。

## 上线前

```bash
npm run check    # 0 errors
npm run build    # 产出 dist/，含 404.html、rss.xml、sitemap.xml
```

- Node 版本由 `.nvmrc` 固定在 22.23.4；如果 Cloudflare 构建日志里的 Node 不对，在 Pages 环境变量里加 `NODE_VERSION=22.23.4`。
- `public/fonts/` 里的两个 woff2 必须提交进仓库——构建时不会现生成。
- 新增或修改文章后先跑 `npm run fonts`，见 [writing.md](writing.md)。
- 本地能 `npm run build` 通过，线上基本不会失败；依赖安装走 `npm ci`，所以 `package-lock.json` 要和 `package.json` 同步。

## 1. 推到 GitHub

仓库名决定 Cloudflare 的默认域名：叫 `realimote`，站点就是 `https://realimote.pages.dev`。公开或私有都行，Cloudflare 两种都能构建。

仓库已经初始化过，先提交当前改动，再加远端：

```bash
git add -A
git commit -m "chore: 站点更名为知遥"
git remote add origin git@github.com:Realimote/realimote.git
git push -u origin main
```

从零开始时：

```bash
git init -b main
git add -A
git commit -m "chore: 初始化站点"
git remote add origin git@github.com:Realimote/realimote.git
git push -u origin main
```

`node_modules/`、`dist/`、`.astro/`、`.preview/` 已在 `.gitignore` 里。

## 2. 在 Cloudflare 建 Pages 项目

1. 打开 [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages**。
2. **Create application** → **Pages** 标签 → **Import an existing Git repository**。
3. 授权 Cloudflare GitHub App（私有仓库要单独勾选授权范围），选中刚推的仓库 → **Begin setup**。
4. 按下表填写，其余留空：

| 配置项 | 值 |
| --- | --- |
| Project name | `realimote`（决定 `*.pages.dev`，可另取） |
| Production branch | `main` |
| Framework preset | `Astro` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | 留空 |
| Environment variables | `SITE_URL=https://realimote.com`（或最终域名，见下） |

5. **Save and Deploy**。一两分钟后拿到 `https://<project>.pages.dev`。

之后每次 `git push` 到 `main` 自动构建部署；其他分支和 PR 会生成预览地址。

`SITE_URL` 决定 canonical、RSS、sitemap 里的绝对地址；不设时默认是 `https://realimote.com`。**上线前一定和最终域名对齐**，否则搜索引擎拿到的规范地址是错的。

## 3. 绑定域名

`https://realimote.com` 是默认目标；`realimote.dev` 同样可以，只需把 `SITE_URL` 换成它：

```bash
SITE_URL=https://realimote.dev npm run build
```

Cloudflare Pages 的构建环境变量里也改成同一个值。`.dev` 是 HSTS 预加载 TLD，只能走 HTTPS；Cloudflare 会自动签发证书。

Pages 项目 → **Custom domains** → **Set up a custom domain** → 填 `realimote.com`（或 `.dev`）：

- **域名已托管在 Cloudflare**：确认后自动写入 DNS 记录（apex 走 CNAME flattening），等证书签发，通常几分钟。`www.realimote.com` 需要单独再加一条，或加一条 Redirect Rule 301 到主域。
- **域名不在 Cloudflare**：子域可以在原服务商加 CNAME 指向 `<project>.pages.dev`；apex 域名建议直接把 NS 迁到 Cloudflare，否则 CNAME 和证书校验都会别扭。

SSL/TLS 模式用 **Full (strict)**；Universal SSL 会自动签发证书。绑定完成后在 **Caching → Configuration** 里 Purge 一次，避免旧缓存。

### 暂时没有域名

三条路，按省事程度排：

1. **先用 `*.pages.dev`**：Cloudflare 已经给了免费域名。把 `SITE_URL` 设成 `https://realimote.pages.dev`（或你的项目名），canonical 会对齐；以后绑自定义域名再改一次环境变量、重新部署。
2. **GitHub Pages 用户站点**：`https://<user>.github.io`。仓库名必须是 `<user>.github.io`（例如 `Realimote.github.io`），`SITE_URL` 设为该地址；在仓库 **Settings → Pages → Source** 选 GitHub Actions，用下面的 workflow 构建 `dist`。公开仓库免费；私有仓库需要付费计划。
3. **GitHub Pages 项目站点**：`https://<user>.github.io/<repo>/`。要额外在 `astro.config.mjs` 加 `base: '/<repo>/'`，并把 `/fonts`、`/seal.svg` 等绝对路径改成带 base 的写法；不推荐，优先用前两种。

GitHub Pages 用户站点的 `.github/workflows/pages.yml`：

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npm run build
        env:
          SITE_URL: https://${{ github.repository_owner }}.github.io
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

## 4. 验收

```bash
curl -sI https://realimote.com/fonts/wenkai.woff2 | grep -i cache-control
curl -sI https://realimote.com/_astro/$(ls dist/_astro | grep css | head -1) | grep -i cache-control
curl -sI https://realimote.com | grep -iE 'x-content-type|x-frame|permissions-policy'
curl -s https://realimote.com/robots.txt
```

- 六路由：`/`、`/blog/`、`/blog/<slug>/`、`/rice/`、`/about/`、任意错误地址 → 404 页。
- `/rss.xml`、`/sitemap.xml` 里的域名是 `SITE_URL` 设置的值。
- 浏览器 Network 面板里两个 woff2 都是同域 200，没有回退到系统字体。
- 三套配色切换、移动端、`prefers-reduced-motion` 正常。
- 分享卡片标题是「知遥」相关，不再出现旧站名。

## 5. 日常

```bash
# 写文章
vim src/content/posts/new-post.md
npm run fonts        # 新字必须进子集
npm run build
git add -A && git commit -m "post: ..." && git push
```

- 回到旧版本：Pages 项目 → **Deployments** → 目标版本右侧菜单 → **Rollback to this deployment**。
- 预览：推一个非 `main` 分支，或开 PR，构建完会给出独立 URL。
- 想手动发一次（不走 Git）：`npx wrangler pages deploy dist --project-name realimote`。

## 6. 故障排查

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 构建失败，提示 Node 版本 | 构建镜像版本被改过 | 环境变量加 `NODE_VERSION=22.23.4` |
| 构建失败，`npm ci` 报锁文件不同步 | `package.json` 改了没重装 | 本地 `npm install` 后把 `package-lock.json` 一起提交 |
| 字体是系统字体 | 忘了 `npm run fonts`，或 woff2 没提交 | 重跑、重新提交；必要时 Purge 缓存 |
| 新文章的字缺字形 | 同上，子集没含新字 | `npm run fonts` 后再推 |
| 404 页不生效 | `dist/404.html` 缺失 | 检查构建产物 |
| `pages.dev` 和自定义域名重复收录 | 两个域名都能访问 | 把 `SITE_URL` 对齐主域；再在 Cloudflare 加一条 301 规则统一 |
| canonical / RSS 里还是旧域名 | `SITE_URL` 没设或没重新构建 | 改环境变量后触发一次新部署 |
| 修改后线上还是旧内容 | 浏览器或边缘缓存 | 强制刷新；Pages 的 HTML 默认不缓存，多半是浏览器缓存 |

免费计划的硬限制够用：每月 500 次构建、单次部署 20,000 个文件、单文件 25 MiB。当前产物约 680 KB。

## 7. 可选

- **CI 守门**：GitHub Actions 跑 `npm run check && npm run build`，在 Cloudflare 构建前拦下类型错误。
- **访问统计**：Cloudflare Web Analytics，无 cookie，加一段 script 即可——注意与「无追踪」的定位是否一致。
- **邮箱**：Cloudflare Email Routing 可以把 `hi@realimote.com` 转投到现有邮箱，站内 `site.ts` 和 `about.astro` 用的是这个地址；如果只拿到 `.dev`，两处一起改成 `hi@realimote.dev`。
- **开源前**：补代码的 `LICENSE`（README 里还是「待定」）；字体许可已经在 `public/fonts/NOTICE.md` 和 `OFL-1.1.txt`。
