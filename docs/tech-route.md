# 技术路线

公开博客由 Astro 在构建时生成静态页面，Markdown 和图片随 Git 版本化，Cloudflare Pages 承接部署。本地发布工具使用 Node.js，负责把写作成品接入同一条构建和部署流程。

## 内容与搜索

- `src/content/posts/` 保存文章。文件名决定 URL，`src/lib/post-schema.ts` 定义文章字段，正文、日期与标签均来自 Markdown。
- `src/lib/posts.ts` 统一读取已发布文章并按发布日期倒序排列。首页、目次、文章路由、站点地图和搜索索引共用这套查询。
- `/blog/search-index.json` 在构建时生成。读者聚焦关键词框或打开带关键词的地址时，浏览器读取索引，按字段匹配和排序。标签筛选直接使用目次行的数据，`q` 和 `tag` 参数记录筛选状态。[搜索实现](search.md)

## 本地发布

`scripts/publish/` 提供只在本机回环地址监听的页面。上传时借用 Astro 的文章头解析器和公共字段校验。点击推送后，从远端生产分支创建临时检出，生成字体、检查并构建，通过后提交文章和字体。配置 Pages 只读凭据后，可回读生产部署状态。[本地发布配置](writing.md#本地发布页)

构建产物直接部署到静态托管服务。发布页、构建工具和部署凭据均在作者的本机环境使用。[部署指南](deploy.md)

## 液态玻璃

- 导航及配色、位置浮层在 `Nav.astro` 共用玻璃样式。整块玻璃透光，位移向边缘渐强。按钮悬停时只改变文字颜色，选中或展开时以文字颜色和下划线标示状态，键盘焦点保留轮廓。指针高光沿玻璃外缘移动。[导航组件](../src/components/Nav.astro)
- `glass-refraction.ts` 从 Shu Ding 的实现移植了圆角距离场和位移贴图生成逻辑。组件尺寸变化时，Canvas 生成位移图，SVG `feDisplacementMap` 通过 `backdrop-filter` 折射控件后的内容。[本站实现](../src/lib/glass-refraction.ts) · [上游仓库](https://github.com/shuding/liquid-glass) · [MIT 许可证](../public/licenses/shuding-liquid-glass.txt)
- Chromium 启用 SVG 折射。Firefox 和 Safari 使用整块均匀磨砂，导航为 12px，设置浮层为 24px。减少透明度、高对比度和强制颜色模式使用实色底。减少动态效果时关闭随指针移动的高光和浮层进场动画。

## 鲸鱼彩蛋

- 共享布局在页面内容下方挂载透明画布。留白处的点击或轻触触发播放，连点、控件操作、滑动和取消文字选区均会被忽略。可给特定区域加上 `data-whale-ignore`。切出标签页时清空画布，开启减少动态效果时禁用。[画布组件](../src/components/HomeWhale.astro) · [交互适配](../src/scripts/home-whale.ts)
- `src/scripts/vendor/deepseek-whale/` 收录 DeepSeek Harness 候选版 `0.2.2-rc.5` 的 Canvas 绘制器、填充代码和原版 WebP 帧图。帧图包含 137 帧，每帧为 192 × 108 格。首次有效点击时下载一次，单次播放约 5.7 秒，点阵与代码文字逐次交替。博客提供主题色、常规字重的等宽字体和窄屏尺寸上限，构建不需要安装上游包。[上游仓库](https://github.com/deepseek-ai/deepseek-harness) · [MIT 许可证](../public/licenses/deepseek-home-whale.txt)
- 调试时在页面地址加上 `?whale=pixels` 或 `?whale=code`，再点击留白。可在浏览器的网络面板确认首次点击才请求帧图，并检查触屏、换色和减少动态效果。

## 样式与维护

- 设计令牌在 `src/styles/tokens.css`。三个主题使用同一套配色角色，页面沿用纸面、玻璃导航和册页结构。[工程与设计约束](../AGENTS.md)
- 字体生成脚本在 `scripts/fonts/`。文楷扫描站点与发布页文本，Maple Mono 扫描文章代码。新增或修改文章后运行 `npm run fonts`，刷新 Git 中的子集。
- 验收运行 `npm run check` 和 `npm run build`，检查六类公开页面、手机布局、字体与减少动态效果设置。公开页面 JavaScript 预算小于 30 KB，首屏字体预算不超过 400 KB。

开源前仍需确认代码许可与正式域名。早期对其他博客架构的调研记录可在 Git 提交 `ec3cd05` 中查阅。
