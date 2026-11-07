/**
 * 生成 JetBrains Maple Mono 的代码用字子集。
 *
 * 全量 Regular 约 18MB；这里只取文章代码块与行内代码实际用到的字符。
 * 需要完整 TTF：
 *   https://github.com/SpaceTimee/Fusion-JetBrainsMapleMono/releases
 * 运行：
 *   MAPLE_TTF=/path/to/JetBrainsMapleMono-Regular.ttf npm run fonts
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import subsetFont from 'subset-font';

const ttfPath =
  process.env.MAPLE_TTF ??
  '/usr/share/fonts/TTF/JetBrains-Maple-Mono-NF-XX-XX/JetBrainsMapleMono-Regular.ttf';

const chars = new Set();

for (let code = 32; code <= 126; code += 1) chars.add(String.fromCharCode(code));
for (const char of '，。、：；！？「」『』（）《》—…·“”‘’　') chars.add(char);

for (const file of readdirSync('src/content/posts')) {
  const text = readFileSync(`src/content/posts/${file}`, 'utf8');
  const fences = [...text.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map((match) => match[1]);
  const inline = [...text.matchAll(/`([^`\n]+)`/g)].map((match) => match[1]);

  for (const chunk of [...fences, ...inline]) {
    for (const char of chunk) chars.add(char);
  }
}

const text = [...chars].join('');
const font = readFileSync(ttfPath);
const subset = await subsetFont(font, text, { targetFormat: 'woff2' });

writeFileSync('public/fonts/jetbrains-maple-mono.woff2', subset);
console.log(`jetbrains-maple-mono.woff2: ${(subset.length / 1024).toFixed(0)}KB / ${chars.size} 字`);
