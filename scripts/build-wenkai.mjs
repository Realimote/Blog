/**
 * 生成霞鹜文楷 GB Screen 的子集。
 *
 * 全量 TTF 约 24MB，按 unicode-range 分片的包首屏会拉 2MB 以上。
 * 这里按站内实际用字生成一个 woff2，当前约 230KB / 947 字。
 *
 * 需要完整 TTF：
 *   https://github.com/lxgw/LxgwWenKai-Screen/releases
 * 运行：
 *   WENKAI_TTF=/path/to/LXGWWenKaiGBScreen.ttf npm run fonts
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';

const ttfPath = process.env.WENKAI_TTF ?? '/usr/share/fonts/TTF/LXGWWenKaiGBScreen.ttf';

const sources = [
  'src/pages/index.astro',
  'src/pages/blog/[slug].astro',
  'src/pages/blog/index.astro',
  'src/pages/404.astro',
  'src/pages/about.astro',
  'src/pages/rice.astro',
  'src/layouts/Site.astro',
  'src/components/Nav.astro',
  'src/components/EntryList.astro',
  'src/data/site.ts',
  'src/lib/zh.ts',
  ...readdirSync('src/content/posts').map((file) => join('src/content/posts', file)),
];

const chars = new Set();

// ASCII 可打印字符
for (let code = 32; code <= 126; code += 1) chars.add(String.fromCharCode(code));

// 中文标点
for (const char of '，。、：；！？「」『』（）《》〈〉—…·“”‘’　・／×÷°') chars.add(char);

for (const file of sources) {
  for (const char of readFileSync(file, 'utf8')) chars.add(char);
}

const text = [...chars].join('');
const font = readFileSync(ttfPath);
const subset = await subsetFont(font, text, { targetFormat: 'woff2' });

writeFileSync('public/fonts/wenkai.woff2', subset);
console.log(`wenkai.woff2: ${(subset.length / 1024).toFixed(0)}KB / ${chars.size} 字`);
