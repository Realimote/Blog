/**
 * 网页截图（headless Chrome + CDP）。
 * 用法：node scripts/screenshot.mjs <url> <out.png> [w] [h] [scroll选择器] [hover选择器] [js表达式]
 * 默认加 --use-angle=swiftshader（玻璃 backdrop-filter 需要 GL）；设 SHOT_DISABLE_GPU=1 时改用 --disable-gpu。
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const [url, out, w = '1440', h = '900', scroll = '', hover = '', js = ''] = process.argv.slice(2);
const width = Number(w);
const height = Number(h);
const port = 9224;
const glFlag = process.env.SHOT_DISABLE_GPU === '1' ? '--disable-gpu' : '--use-angle=swiftshader';

const chrome = spawn(
  'google-chrome-stable',
  [
    '--headless=new',
    glFlag,
    '--no-sandbox',
    '--hide-scrollbars',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=/tmp/cdp-realimote-${process.pid}`,
    `--window-size=${width},${height}`,
    'about:blank',
  ],
  { stdio: 'ignore' },
);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function target() {
  for (let i = 0; i < 80; i += 1) {
    try {
      const list = await fetch(`http://127.0.0.1:${port}/json/list`).then((response) => response.json());
      const page = list.find((item) => item.type === 'page');
      if (page) return page;
    } catch {
      /* chrome 还没起来 */
    }
    await sleep(200);
  }
  throw new Error('no devtools target');
}

const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener('open', resolve);
  ws.addEventListener('error', reject);
});

let id = 0;
const pending = new Map();

ws.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message);
    pending.delete(message.id);
  }
});

const send = (method, params = {}) =>
  new Promise((resolve) => {
    const current = ++id;
    pending.set(current, resolve);
    ws.send(JSON.stringify({ id: current, method, params }));
  });

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', {
  width,
  height,
  deviceScaleFactor: 1,
  mobile: false,
});
await send('Page.navigate', { url });
await sleep(2800);

if (js) {
  const result = await send('Runtime.evaluate', { expression: js, returnByValue: true });
  await sleep(600);
  console.log('js', JSON.stringify(result.result.result.value));
}

if (scroll) {
  await send('Runtime.evaluate', {
    expression: `document.querySelector(${JSON.stringify(scroll)}).scrollIntoView({ block: 'start', behavior: 'instant' })`,
  });
  await sleep(800);
}

if (hover) {
  const box = await send('Runtime.evaluate', {
    expression: `(() => {
      const rect = document.querySelector(${JSON.stringify(hover)}).getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })()`,
    returnByValue: true,
  });
  const point = box.result.result.value;
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: point.x, y: point.y });
  await sleep(500);
}

const fonts = await send('Runtime.evaluate', {
  expression: `(() => {
    const rows = performance.getEntriesByType('resource').filter((entry) => entry.name.includes('.woff2'));
    return {
      files: rows.length,
      kb: Math.round(rows.reduce((sum, entry) => sum + (entry.transferSize || entry.encodedBodySize || 0), 0) / 1024),
    };
  })()`,
  returnByValue: true,
});
console.log('fonts', JSON.stringify(fonts.result.result.value));

const shot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
writeFileSync(out, Buffer.from(shot.result.data, 'base64'));

ws.close();
chrome.kill('SIGKILL');
console.log(`saved ${out}`);
