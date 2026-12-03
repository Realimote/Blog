import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { buildExcerpt, buildFragment } from '../src/lib/search/fragment.ts';
import { toPlainText } from '../src/lib/search/plain.ts';
import { indexDocs, scoreDoc } from '../src/lib/search/score.ts';
import { findMatches, parseQuery } from '../src/lib/search/text.ts';
import { SEARCH_INDEX_VERSION } from '../src/lib/search/types.ts';

const dist = new URL('../dist/', import.meta.url);
const raw = readFileSync(new URL('blog/search-index.json', dist));
const { version, docs } = JSON.parse(raw.toString('utf8'));
assert.equal(version, SEARCH_INDEX_VERSION);
assert(Array.isArray(docs), '索引缺少 docs 数组');

const ids = new Set();
for (const [order, doc] of docs.entries()) {
  assert(typeof doc.id === 'string' && doc.id.length && !ids.has(doc.id), '文章编号缺失或重复');
  ids.add(doc.id);
  assert.equal(doc.url, `/blog/${doc.id}/`);
  for (const field of ['title', 'summary', 'category', 'body']) assert.equal(typeof doc[field], 'string', field);
  for (const field of ['tags', 'headings']) {
    assert(Array.isArray(doc[field]) && doc[field].every((value) => typeof value === 'string'), field);
  }
  assert.match(doc.date, /^\d{4}-\d{2}-\d{2}$/);
  if (order > 0) assert(docs[order - 1].date >= doc.date, '索引应按发布日期倒序');
  assert(readFileSync(new URL(`${doc.url.slice(1)}index.html`, dist)).length > 0, `缺少文章页 ${doc.id}`);
}

const markdown = '## **C#** ###\n<!-- 隐藏 -->\n[正文](https://example.test/path(a))\n![图注](./pic.png)\n'
  + '~~~ini\n## code_only\nbackground_opacity = 1\n~~~\n| 名字 | 数据 |\n| --- | :---: |\n| 甲 | 乙 |';
assert.deepEqual(toPlainText(markdown), {
  headings: ['C#'],
  body: 'C# 正文 图注 ## code_only background_opacity = 1 名字 数据 甲 乙',
});
assert.deepEqual(parseQuery('ＮＩＲＩ niri —— 配置'), ['niri', '配置']);
assert.deepEqual(findMatches('start article', 'art'), [{ start: 6, end: 9 }]);
assert.equal(findMatches('背景模糊', '模糊').length, 1);
assert.deepEqual(buildFragment('ＮＩＲＩ与ﬃ', ['niri', 'ffi']).marks, [{ start: 0, end: 4 }, { start: 5, end: 6 }]);

const excerpt = buildExcerpt(`${'😀'.repeat(35)}ＮＩＲＩ${'😀'.repeat(80)}`, ['niri']);
assert(excerpt.text.startsWith('…😀') && excerpt.text.endsWith('😀…'));
assert.equal(excerpt.text.slice(excerpt.marks[0].start, excerpt.marks[0].end), 'ＮＩＲＩ');

const fields = { id: 'sample', url: '/blog/sample/', tags: [], date: '2026-12-02', category: '开发', summary: '', headings: [] };
const [titleHit, bodyHit] = indexDocs([
  { ...fields, title: 'Niri 桌面', body: '配置' },
  { ...fields, title: '桌面', body: '配置 Niri Niri Niri' },
]);
const terms = ['niri', '配置'];
assert(scoreDoc(titleHit, terms).score > scoreDoc(bodyHit, terms).score);
assert.equal(scoreDoc(titleHit, [...terms, 'waybar']), null);

const archive = readFileSync(new URL('blog/index.html', dist), 'utf8');
const scripts = [...archive.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].map(([, attributes, text]) => {
  const asset = /\bsrc="\/(_astro\/[^\"]+)"/.exec(attributes)?.[1];
  return asset ? readFileSync(new URL(asset, dist), 'utf8') : text;
});
const client = scripts.find((script) => script.includes('/blog/search-index.json'));
assert(client, '未找到目次搜索脚本');
const indexGzip = gzipSync(raw).length;
const clientBytes = Buffer.byteLength(client);
const clientGzip = gzipSync(client).length;
const kib = (bytes) => `${(bytes / 1024).toFixed(2)} KiB`;
console.log(`文章 ${docs.length} 篇 · 索引 ${kib(raw.length)} / gzip ${kib(indexGzip)} · 搜索脚本 ${kib(clientBytes)} / gzip ${kib(clientGzip)}`);
if (indexGzip > 50 * 1024) console.warn('搜索索引 gzip 超过 50 KiB，请复查首次搜索的下载量。');
assert(clientBytes <= 8 * 1024 && clientGzip <= 3 * 1024, '搜索脚本超出体积预算');
