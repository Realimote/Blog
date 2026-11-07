---
title: '让博客自己验收自己：用 Playwright 测试 Astro'
description: '静态站点也需要测试。用 Playwright 为路由、RSS、交互和响应式布局建立一层轻量的安全网，再交给 GitHub Actions 运行。'
pubDate: 2026-08-24
category: 开发
tags:
  - Astro
  - Playwright
  - Testing
  - CI
issue: '002'
reading: 7
draft: false
---

个人博客最危险的阶段不是写代码的时候，而是几个月后重新打开它的时候。

你改了一个组件，构建通过，页面也打开了，但某个文章的目录失效了、RSS 返回了 404、分类筛选在移动端溢出。静态站点没有运行时监控，也没有用户帮你点遍每个角落。

所以我给这个 Astro 博客加了一层很薄的 Playwright 测试。它不追求覆盖率，只验证那些「坏了会很尴尬」的东西。

## 测试什么

先列清单，避免把测试写成第二份实现：

- 所有核心路由返回 200，并且有正确的 `h1`；
- 首页 → 文章 → 关于的导航可以走通；
- RSS 和 sitemap 返回正确的内容和 XML 标记；
- 分类筛选会出现正确数量的文章；
- 页面在 390px 宽度下没有横向溢出；
- 文章页的目录链接能够滚动到对应标题。

这些都不是视觉细节。它们代表站点的基本承诺：**内容可以到达，链接不会断。**

## 安装与配置

```bash
npm install -D @playwright/test
npx playwright install --with-deps chromium
```

`playwright.config.ts` 中让测试自己启动预览服务器。本地开发时复用已经运行的 `astro dev`，CI 里则使用构建后的静态输出。

```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4321',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'npm run preview',
    port: 4321,
    reuseExistingServer: !process.env.CI,
  },
});
```

关键点：本地测试复用 `preview`，不要再重复启动一个构建服务；CI 环境不复用，确保每次都从干净的构建开始。

## 第一组测试：路由与语义

```ts
import { test, expect } from '@playwright/test';

const routes = [
  { path: '/', heading: 'Notes from the shell.' },
  { path: '/blog/', heading: 'All notes' },
  { path: '/rice/', heading: '也是代码' },
  { path: '/about/', heading: '写软件' },
  { path: '/blog/arch-niri-shorin-desktop/', heading: 'Arch Linux + Shorin-Niri' },
];

for (const route of routes) {
  test(`${route.path} renders its heading`, async ({ page }) => {
    const response = await page.goto(route.path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText(route.heading);
  });
}
```

用页面上的可见标题作为断言，而不是 `data-testid`。个人站点的结构可以改，但每个页面都必须有一个能说明自己身份的主标题。

## 第二组测试：订阅源

RSS 和 sitemap 是很容易被忽视的接口。浏览器里看不见，但它们同样是站点的一部分。

```ts
test('feeds expose the expected XML content', async ({ request }) => {
  const rss = await request.get('/rss.xml');
  expect(rss.status()).toBe(200);
  expect(rss.headers()['content-type']).toContain('xml');
  const rssText = await rss.text();
  expect(rssText).toContain('<rss');
  expect(rssText).toContain('<item>');

  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  const urls = await sitemap.text();
  expect(urls).toContain('/blog/');
  expect(urls).toContain('/about/');
});
```

把内容类型也纳入断言，能避免路由不小心返回 HTML 错误页却仍然拿到 200。

## 第三组测试：交互与布局

用于分类筛选的标签是客户端交互。测试它时，不要依赖具体的 CSS 类名；使用可访问的名称。

```ts
test('category filter updates the cards', async ({ page }) => {
  await page.goto('/blog/');
  const cards = page.locator('.archive-card');
  await expect(cards).toHaveCount(6);

  await page.getByRole('tab', { name: /Linux/ }).click();
  await expect(cards).toHaveCount(3);
  await expect(page.getByRole('tab', { name: /Linux/ })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});
```

横向溢出在小屏幕上很难靠肉眼发现。用一行脚本检查：

```ts
test('no horizontal overflow on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/about/');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflow).toBe(false);
});
```

## 第四组测试：文章目录

目录的链接不应该只是装饰。点击后，标题需要进入视口。

```ts
test('table of contents jumps to a heading', async ({ page }) => {
  await page.goto('/blog/arch-niri-shorin-desktop/');
  const link = page.locator('[data-toc-link]').nth(1);
  const href = await link.getAttribute('href');
  await link.click();
  await expect(page.locator(href!)).toBeInViewport();
});
```

这里也可以顺手检查每个 `href="#..."` 是否对应一个存在的 `id`。这是静态博客最容易积累的无声坏链。

## 交给 CI

最后，把这些测试放进 GitHub Actions。构建、安装浏览器和运行测试都应该显式写出来，不要依赖某个神秘的缓存插件。

```yaml
name: test
on:
  push:
  pull_request:

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npm run build
      - run: npx playwright test
```

构建步骤要放在测试前面，因为 `webServer` 启动的是 `preview`。这意味着测试验证的就是将要部署的产物，而不是开发服务器上的另一种现实。

## 测试的边界

这套测试只覆盖了十来个场景，不会告诉你字体是否好看，也不会告诉你文章是否值得读。它只负责保证：当你写下新内容的时候，访问它的人不需要运气。

对个人项目来说，这已经足够了。真正的覆盖率不是数字，而是你对哪些事情值得放心的共识。
