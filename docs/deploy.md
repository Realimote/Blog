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

- Node 版本由 `.nvmrc` 固定在 22.23.4，Cloudflare 构建镜像默认就是 22.23.4，无需额外配置。
- `public/fonts/` 里的两个 woff2 必须提交进仓库——构建时不会现生成。
- 新增或修改文章后先跑 `npm run fonts`，见 [writing.md](writing.md)。
- 本地能 `npm run build` 通过，线上基本不会失败；依赖安装走 `npm ci`，所以 `package-lock.json` 要和 `package.json` 同步。

## 1. 推到 GitHub

仓库名决定默认域名：叫 `endl-blog`，站点就是 `https://endl-blog.pages.dev`。公开或私有都行，Cloudflare 两种都能构建。

```bash
# 仓库已初始化过，只差远端
git remote add origin git@github.com:Realimote/endl-blog.git
git push -u origin main
```

从零开始时：

```bash
git init -b main
git add -A
git commit -m "chore: 初始化站点"
git remote add origin git@github.com:Realimote/endl-blog.git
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
| Project name | `endl-blog`（决定 `*.pages.dev`，可另取） |
| Production branch | `main` |
| Framework preset | `Astro` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | 留空 |
| Environment variables | 不需要 |

5. **Save and Deploy**。一两分钟后拿到 `https://<project>.pages.dev`。

之后每次 `git push` 到 `main` 自动构建部署；其他分支和 PR 会生成预览地址。

## 3. 绑定 endl.sh

`src/data/site.ts` 和 `astro.config.mjs` 里写死了 `https://endl.sh`：canonical、RSS、sitemap 都基于它。**最终域名不是它就先改这两处再推**，否则搜索引擎拿到的规范地址是错的。

Pages 项目 → **Custom domains** → **Set up a custom domain** → 填 `endl.sh`：

- **域名已托管在 Cloudflare**：确认后自动写入 DNS 记录（apex 走 CNAME flattening），等证书签发，通常几分钟。`www.endl.sh` 需要单独再加一条，或加一条 Redirect Rule 301 到主域。
- **域名不在 Cloudflare**：子域可以在原服务商加 CNAME 指向 `<project>.pages.dev`；`endl.sh` 这种 apex 域名建议直接把 NS 迁到 Cloudflare，否则 CNAME 和证书校验都会别扭。

SSL/TLS 模式用 **Full (strict)**；Universal SSL 会自动签发证书。绑定完成后在 **Caching → Configuration** 里 Purge 一次，避免旧缓存。

## 4. 验收

```bash
curl -sI https://endl.sh/fonts/wenkai.woff2 | grep -i cache-control
curl -sI https://endl.sh/_astro/$(ls dist/_astro | grep css | head -1) | grep -i cache-control
curl -sI https://endl.sh | grep -iE 'x-content-type|x-frame|permissions-policy'
curl -s https://endl.sh/robots.txt
```

- 六路由：`/`、`/blog/`、`/blog/<slug>/`、`/rice/`、`/about/`、任意错误地址 → 404 页。
- `/rss.xml`、`/sitemap.xml` 里的域名是 `https://endl.sh`。
- 浏览器 Network 面板里两个 woff2 都是同域 200，没有回退到系统字体。
- 三套配色切换、移动端、`prefers-reduced-motion` 正常。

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
- 想手动发一次（不走 Git）：`npx wrangler pages deploy dist --project-name endl-blog`。

## 6. 故障排查

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 构建失败，提示 Node 版本 | 构建镜像版本被改过 | 环境变量加 `NODE_VERSION=22.23.4` |
| 构建失败，`npm ci` 报锁文件不同步 | `package.json` 改了没重装 | 本地 `npm install` 后把 `package-lock.json` 一起提交 |
| 字体是系统字体 | 忘了 `npm run fonts`，或 woff2 没提交 | 重跑、重新提交；必要时 Purge 缓存 |
| 新文章的字缺字形 | 同上，子集没含新字 | `npm run fonts` 后再推 |
| 404 页不生效 | `dist/404.html` 缺失 | 检查构建产物 |
| `pages.dev` 和自定义域名重复收录 | 两个域名都能访问 | canonical 已指向 `endl.sh`；再在 Cloudflare 加一条 301 规则统一 |
| 修改后线上还是旧内容 | 浏览器或边缘缓存 | 强制刷新；Pages 的 HTML 默认不缓存，多半是浏览器缓存 |

免费计划的硬限制够用：每月 500 次构建、单次部署 20,000 个文件、单文件 25 MiB。当前产物是 22 个文件、约 680 KB。

## 7. 可选

- **不改 `site` 先看效果**：直接用 `*.pages.dev` 跑没问题，但 canonical 指向 `endl.sh`，绑定域名前别让搜索引擎收录。
- **CI 守门**：GitHub Actions 跑 `npm run check && npm run build`，在 Cloudflare 构建前拦下类型错误。
- **访问统计**：Cloudflare Web Analytics，无 cookie，加一段 script 即可——注意与「无追踪」的定位是否一致。
- **邮箱**：Cloudflare Email Routing 可以把 `hi@endl.sh` 转投到现有邮箱，站内 `site.ts` 已经在用这个地址。
- **开源前**：补代码的 `LICENSE`（README 里还是「待定」）；字体许可已经在 `public/fonts/NOTICE.md` 和 `OFL-1.1.txt`。
