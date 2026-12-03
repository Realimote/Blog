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
   | `SITE_URL` | 实际使用的公开地址，如 `https://realimote.com` |

4. 如需自定义域名，在 Pages 项目中添加域名并完成验证，然后将生产环境的 `SITE_URL` 更新为该地址并重新部署。默认地址定义在 `src/data/site.ts`，`SITE_URL` 会覆盖它，并用于 canonical 和站点地图。

Cloudflare Pages 可从 `.nvmrc` 读取 Node 版本。如果构建日志显示了其他版本，核对 `NODE_VERSION` 是否覆盖了版本文件，必要时将它设为 `22.23.4`。[Cloudflare 构建环境](https://developers.cloudflare.com/pages/configuration/build-image/)

## 日常发布

可手动提交，也可以用 `npm run publish` 上传文章。发布工具默认向 `origin` 的 `main` 推送。生产分支不同或线上域名与默认值不同时，让本地发布工具使用相同设置。开启部署状态回读后，发布页会在 Pages 确认对应提交成功部署时显示「已上线」。[本地发布配置](writing.md#本地发布页)

## 验收与排查

- 打开首页、目次、任一文章、案头、自述和一个无效地址。检查目次的关键字搜索、标签筛选、站点地图，以及字体请求。
- 部署失败时，先在 Pages 项目查看对应提交的构建日志。核对 Node 版本、`package-lock.json`、构建命令和 `dist` 输出目录。
- 线上地址错误时，检查生产环境的 `SITE_URL` 和最近一次成功部署。字体回退时，重新生成子集并确认产物随文章提交。浏览器或边缘缓存也可能继续提供旧字体。
- 需要恢复到上一个线上版本时，在 Pages 的部署列表中选择此前成功的生产部署并回滚。Git 仓库中的错误改动也应单独修正，以便下一次部署。
