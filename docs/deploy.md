# 部署到 Cloudflare Pages

博客构建为 `dist/` 内的静态文件。生产分支推送到 GitHub 后，由 Cloudflare Pages 构建并部署。配置了预览分支时，也可以通过预览地址检查改动。[Cloudflare Git 集成文档](https://developers.cloudflare.com/pages/configuration/git-integration/)

## 首次部署

1. 在本地运行 `npm ci`、`npm run check` 和 `npm run build`。文章有改动时先运行 `npm run fonts`，将 `public/fonts/` 的字体子集随文章提交，Pages 构建直接使用仓库里的子集。
2. 创建 GitHub 仓库，将待部署的提交推到对应生产分支。用 `git remote -v` 确认写入地址。如果本地还没有 `origin`，用下面的命令添加并推送，替换示例仓库地址。

   ```bash
   git remote add origin git@github.com:OWNER/REPOSITORY.git
   git push -u origin main
   ```

3. 在 Cloudflare Pages 创建 Git 集成项目，授权并选择博客仓库。按下表配置构建。[Cloudflare Astro 部署文档](https://developers.cloudflare.com/pages/framework-guides/deploy-an-astro-site/)

   | 设置 | 值 |
   | --- | --- |
   | 生产分支 | `main`，或实际使用的分支 |
   | 项目根目录 | 仓库根目录 |
   | 构建命令 | `npm run build` |
   | 输出目录 | `dist` |
   | `SITE_URL` | 默认使用 `https://blog.realimote.top`，通常无需设置 |

4. 先通过 Pages 分配的 `pages.dev` 地址检查部署结果，再按下文绑定正式域名。构建环境中非空的 `SITE_URL` 会覆盖 `src/data/site.ts` 的默认值。若生产环境仍指向根域名，请移除旧变量或改成 `https://blog.realimote.top`。修改环境变量后重新部署，检查 canonical、站点地图、robots.txt 和 RSS 原文链接。

Cloudflare Pages 可从 `.nvmrc` 读取 Node 版本。如果构建日志显示了其他版本，核对 `NODE_VERSION` 是否覆盖了版本文件，必要时将它设为 `22.23.4`。[Cloudflare 构建环境](https://developers.cloudflare.com/pages/configuration/build-image/)

## 绑定 blog.realimote.top

博客使用 `Realimote/Blog` 的独立 Pages 项目，首页位于子域名根路径，`/blog/` 是文章列表。通信工程 Wiki 由另一个项目发布到 `wiki.realimote.top`。两个项目分别绑定自己的子域名，无需更换 `realimote.top` 的名称服务器。

1. 在博客 Pages 项目的 **Custom domains** 中添加 `blog.realimote.top`，查看该项目实际分配的 `*.pages.dev` 主机名。
2. 如果 DNS 由阿里云托管，在 `realimote.top` 的解析设置中添加 CNAME，主机记录填 `blog`，记录值填博客项目的 Pages 主机名，不含协议和路径。如果 DNS 已由 Cloudflare 托管，在绑定流程中确认自动生成的记录即可。
3. 等待域名和证书生效，检查[博客首页](https://blog.realimote.top/)、[文章列表](https://blog.realimote.top/blog/)和一篇文章。确认页面的 canonical、`og:url`、站点地图、爬虫规则和 RSS 链接都使用博客子域名。

域名必须在 Pages 项目中完成关联。操作细节见 [Cloudflare 自定义域名指南](https://developers.cloudflare.com/pages/configuration/custom-domains/)。

## 手动推送到 GitHub

页面、组件、头像和文档改动可从仓库根目录直接提交。以下示例假设当前分支为 `main`，且 `origin` 已指向目标 GitHub 仓库。

先查看分支、远端和待提交的文件。若改动涉及文章或新增界面用字，先运行 `npm run fonts`，将更新的字体子集一并提交。

```bash
git status -sb
git remote -v
npm run check && npm run build && npm run check:search
```

检查通过后，按本次改动选择要暂存的路径。以下示例包含博客源码、头像、字体和文档。核对暂存列表，确认新文件已列出，并排除无关改动。

```bash
git add -- README.md docs src public/avatar.webp public/fonts
git diff --cached --stat
git diff --cached --check
```

确认后，按实际内容填写提交说明，再推送到 GitHub。

```bash
git commit -m "feat: 重构博客排版并为液态玻璃导航添加收放动画"
git push origin main
```

如果推送因远端有新提交而被拒绝，先用 `git fetch origin` 和 `git log --oneline --left-right main...origin/main` 查看差异。合并远端改动并重新检查后再推送，避免强制覆盖远端提交。

## 发布单篇文章

可手动提交，也可以用 `npm run publish` 上传文章。发布工具默认向 `origin` 的 `main` 推送。生产分支不同或线上域名与默认值不同时，让本地发布工具使用相同设置。开启部署状态回读后，发布页会在 Pages 确认对应提交成功部署时显示「已上线」。[本地发布配置](writing.md#本地发布页)

## 验收与排查

- 打开首页、文章列表、任一文章、桌面、关于和一个无效地址。检查头像、字体、关键词搜索、分类与标签组合筛选，以及 `/sitemap.xml` 和 `/rss.xml` 中的链接。
- 滚过文章页头，再悬停或轻触标识。检查顶部和底部导航横向收放、两侧导航纵向收放，并确认开启「减少动态效果」后立即切换。
- 部署失败时，先在 Pages 项目查看对应提交的构建日志。核对 Node 版本、`package-lock.json`、构建命令和 `dist` 输出目录。
- 线上地址错误时，检查生产环境的 `SITE_URL` 和最近一次成功部署。字体回退时，重新生成子集并确认产物随文章提交。浏览器或边缘缓存也可能继续提供旧字体。
- 需要恢复到上一个线上版本时，在 Pages 的部署列表中选择此前成功的生产部署并回滚。Git 仓库中的错误改动也应单独修正，以便下一次部署。
