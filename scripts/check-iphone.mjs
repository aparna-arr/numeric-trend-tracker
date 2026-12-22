// Opens the built web app in Safari on an iPhone simulator, uses it, closes Safari and checks the entries
// are still there. Runs on a Mac: npm run build:web && node scripts/check-iphone.mjs <simulator id>
import { execFile } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import { promisify } from 'node:util';

// Not the synchronous form, which would stop the server below from answering Safari.
const run = promisify(execFile);
async function simctl(...args) {
  // A freshly started simulator often times out on its first commands.
  for (let attempt = 1; ; attempt++) {
    try {
      return await run('xcrun', ['simctl', ...args]);
    } catch (e) {
      if (attempt === 5) throw e;
      console.log(`simctl ${args[0]} failed, trying again`);
      await pause(15_000);
    }
  }
}
const device = process.argv[2];
const base = JSON.parse(readFileSync('app.json', 'utf8')).expo.experiments.baseUrl;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.png': 'image/png', '.ttf': 'font/ttf', '.webmanifest': 'application/manifest+json' };

function insideTheApp(base) {
  const report = (text) => fetch(`${base}/report`, { method: 'POST', body: text });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const see = async (...texts) => {
    for (let i = 0; i < 240; i++) {
      if (texts.some((t) => document.body.innerText.includes(t))) return;
      await wait(250);
    }
    throw new Error(`"${texts.join('" or "')}" never appeared. On screen: ${document.body.innerText.slice(0, 300)}`);
  };
  const tap = async (match) => {
    const button = [...document.querySelectorAll('[role=button]')].reverse().find(match);
    if (!button) throw new Error(`no button for ${match}`);
    button.click();
    await wait(800);
  };
  addEventListener('securitypolicyviolation', (e) => report(`blocked by policy: ${e.violatedDirective} ${e.blockedURI}`));
  addEventListener('load', async () => {
    try {
      // The tab bar can appear before the screen above it, so wait for the screen itself, empty or filled.
      await see('Look around', 'Weight');
      if (document.body.innerText.includes('Look around')) {
        await tap((b) => b.innerText.includes('Look around'));
        await see('Weight');
        await report('first launch: entries written');
      } else {
        await see('Weight');
        await report('second launch: entries kept');
      }
      await tap((b) => b.getAttribute('aria-label')?.startsWith('Water,'));
      await see('Over time');
      await report(`charts drawn: ${document.querySelectorAll('svg path').length} shapes`);
      await tap((b) => b.getAttribute('aria-label') === 'Zoom in');
      await tap((b) => b.innerText === 'Year');
      await see('Heatmap');
      if (!document.querySelector('[aria-label^="Heatmap of"]')) throw new Error('the year heatmap did not open');
      await report('zoom and year heatmap work');
      await navigator.serviceWorker.ready;
      await report('PASS');
    } catch (e) {
      await report(`FAIL ${e.message}`);
    }
  });
}

let finished;
createServer((request, response) => {
  const path = decodeURIComponent(request.url.split('?')[0]).slice(base.length) || '/';
  if (path === '/report') {
    let text = '';
    request.on('data', (chunk) => (text += chunk)).on('end', () => {
      console.log(text);
      response.end();
      if (/^(PASS|FAIL)/.test(text)) finished(text);
    });
    return;
  }
  // Pretends to be the home screen app, because the app refuses to run in a Safari tab.
  if (path === '/check.js') {
    response.writeHead(200, { 'Content-Type': 'text/javascript' });
    response.end(`Object.defineProperty(navigator, 'standalone', { value: true });(${insideTheApp})(${JSON.stringify(base)});`);
    return;
  }
  const file = join('dist', path === '/' ? 'index.html' : path);
  if (!existsSync(file)) return response.writeHead(404).end();
  let body = readFileSync(file);
  if (path === '/') body = body.toString().replace('</title>', `</title><script src="${base}/check.js"></script>`);
  response.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' }).end(body);
}).listen(8200);

for (let launch = 1; launch <= 2; launch++) {
  const result = new Promise((resolve) => (finished = resolve));
  await simctl('openurl', device, `http://localhost:8200${base}/`);
  const outcome = await Promise.race([result, pause(150_000, 'FAIL nothing was reported in time')]);
  await simctl('io', device, 'screenshot', `iphone-${launch}.png`);
  await run('sips', ['-Z', '1000', '-s', 'format', 'jpeg', '-s', 'formatOptions', '40', `iphone-${launch}.png`, '--out', `iphone-${launch}.jpg`]);
  // Also printed, so the picture can be read from the log alone.
  console.log(`screenshot ${launch}: ${readFileSync(`iphone-${launch}.jpg`).toString('base64')}`);
  if (!outcome.startsWith('PASS')) {
    console.error(outcome);
    process.exit(1);
  }
  await simctl('terminate', device, 'com.apple.mobilesafari');
}
console.log('Works in iPhone Safari, and entries survive closing it.');
process.exit(0);
