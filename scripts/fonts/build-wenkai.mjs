import { globSync, readFileSync, writeFileSync } from 'node:fs';
import subsetFont from 'subset-font';

const ttfPath = process.env.WENKAI_TTF ?? '/usr/share/fonts/TTF/LXGWWenKaiGBScreen.ttf';

const sources = globSync([
  'src/**/*.{astro,css,js,md,mjs,ts}',
  'scripts/publish/**/*.{html,js,mjs}',
]).sort();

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
