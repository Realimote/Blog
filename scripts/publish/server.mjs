import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { site } from '../../src/data/site.ts';
import { readArticle } from './article.mjs';
import { observeDeployment } from './deployment.mjs';
import { pushArticle } from './repository.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const host = '127.0.0.1';
const port = Number(process.env.PUBLISH_PORT || 4322);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PUBLISH_PORT 必须是有效端口。');

const origin = `http://${host}:${port}`;
const siteUrl = new URL(process.env.SITE_URL || site.url);
if (!['http:', 'https:'].includes(siteUrl.protocol)) throw new Error('SITE_URL 必须是网站的 HTTP 地址。');

const assets = new Map([
  ['/', ['scripts/publish/web/index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['scripts/publish/web/app.js', 'text/javascript; charset=utf-8']],
  ['/style.css', ['scripts/publish/web/style.css', 'text/css; charset=utf-8']],
  ['/tokens.css', ['src/styles/tokens.css', 'text/css; charset=utf-8']],
  ['/base.css', ['src/styles/base.css', 'text/css; charset=utf-8']],
  ['/fonts.css', ['src/styles/fonts.css', 'text/css; charset=utf-8']],
  ['/fonts/wenkai.woff2', ['public/fonts/wenkai.woff2', 'font/woff2']],
  ['/fonts/jetbrains-maple-mono.woff2', ['public/fonts/jetbrains-maple-mono.woff2', 'font/woff2']],
]);

const maxBody = 4 * 1024 * 1024;
let currentJob = null;

function json(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(data));
}

async function receive(request) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    bytes += chunk.length;
    if (bytes > maxBody) {
      request.resume();
      return undefined;
    }
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

async function publishArticle(input, job) {
  const update = (state, message) => Object.assign(job, { state, message });
  try {
    job.commit = await pushArticle(root, input, update);
    await observeDeployment(job.commit, update);
  } catch (error) {
    update('failed', error.message);
    if (typeof error.cause === 'string') job.detail = error.cause;
  } finally {
    job.running = false;
  }
}

async function handle(request, response) {
  const { method, url, headers } = request;
  if (headers.host !== `${host}:${port}`) return json(response, 403, { error: '请从本机发布页访问。' });

  if (method === 'GET') {
    if (url === '/api/status') return json(response, 200, currentJob);
    const asset = assets.get(url);
    if (asset) {
      const [path, type] = asset;
      const data = await readFile(join(root, path));
      response.writeHead(200, { 'Content-Type': type });
      return response.end(data);
    }
  }

  if (method !== 'POST' || !['/api/inspect', '/api/publish'].includes(url)) {
    return json(response, 404, { error: '找不到此页面。' });
  }
  if (headers.origin !== origin || headers['content-type']?.split(';')[0] !== 'application/json') {
    return json(response, 403, { error: '请从本机发布页提交。' });
  }

  let input;
  try {
    const payload = await receive(request);
    if (payload === undefined) return json(response, 413, { error: '上传文件太大。' });
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return json(response, 400, { error: '请选择一篇 Markdown。' });
    }
    input = readArticle(payload);
  } catch (error) {
    return json(response, 400, { error: error.message });
  }

  const articleUrl = new URL(`/blog/${input.article.slug}/`, siteUrl).href;
  if (url === '/api/inspect') return json(response, 200, { ...input.article, articleUrl });
  if (input.article.draft) return json(response, 400, { error: '请先将文章的 draft 改为 false。' });
  if (currentJob?.running) return json(response, 409, { error: '另一篇文章正在推送，请稍候。' });

  currentJob = {
    slug: input.article.slug,
    articleUrl,
    running: true,
    state: 'preparing',
    message: '正在检出生产分支。',
  };
  json(response, 202, currentJob);
  void publishArticle(input, currentJob);
}

createServer((request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'; base-uri 'none'");
  response.setHeader('X-Content-Type-Options', 'nosniff');
  handle(request, response).catch((error) => {
    console.error(error.message);
    if (!response.headersSent) json(response, 500, { error: '发布工具发生错误，请查看终端。' });
    else response.end();
  });
}).listen(port, host, () => console.log(`文章发布页 ${origin}/`));
