// Runs the finished app like a person would, and checks that an entry outlives a crash and cleared web data.
// Usage: node smoke.mjs <path to the app's program> [screenshot folder]
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const [program, shots] = process.argv.slice(2);
const PORT = 9333;
const settings = {
  win32: process.env.APPDATA,
  darwin: join(homedir(), 'Library', 'Application Support'),
  linux: process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config'),
}[process.platform];
const file = join(settings, 'Trend Tracker', 'trends.db');
assert(!existsSync(file), `${file} already exists. This test only runs where nobody has entries.`);

async function open() {
  const args = [`--remote-debugging-port=${PORT}`];
  if (process.platform === 'linux' && process.getuid() === 0) args.push('--no-sandbox');
  const child = spawn(program, args, { stdio: 'inherit' });
  const ended = new Promise((resolve) => child.once('exit', resolve));
  for (let tries = 0; ; tries++) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    try {
      const browser = await chromium.connectOverCDP(`http://127.0.0.1:${PORT}`, { timeout: 5000 });
      const page = browser.contexts()[0].pages()[0];
      if (!page) throw new Error('no window yet');
      page.setDefaultTimeout(20_000);
      return { page, browser, ended, kill: () => (child.kill('SIGKILL'), ended) };
    } catch (e) {
      if (tries > 80 || child.exitCode !== null) throw e;
    }
  }
}

const shot = (page, name) => shots && page.screenshot({ path: join(shots, `${process.platform}-${name}.png`) });
// Screens stay in the page underneath the one on top.
const press = (page, name) => page.getByRole('button', { name, exact: true }).filter({ visible: true }).last().click();

let app = await open();
await press(app.page, 'Add your first field');
await app.page.getByLabel('Name', { exact: true }).fill('Glasses of water');
await press(app.page, 'Save field');
await app.page.getByText('Glasses of water').filter({ visible: true }).first().waitFor();
await app.page.getByRole('button', { name: /^(Log|Add).*Glasses of water/ }).first().click();
await app.page.getByLabel(/^Value/).fill('7.25');
await press(app.page, 'Save');
await app.page.getByText('7.25').filter({ visible: true }).first().waitFor();
await app.kill(); // no chance to tidy up, as in a power cut
assert(existsSync(file));
console.log('Entry saved in', file);

app = await open();
await app.page.getByText('7.25').filter({ visible: true }).first().waitFor();
console.log('Entry is there after a crash');
const outside = await app.page.evaluate(() => fetch('https://example.com').then(() => 'reached', () => 'blocked'));
assert.equal(outside, 'blocked');
const attached = await app.page.evaluate(() => trendDesktop.exec("ATTACH 'other.db' AS other").then(() => 'allowed', () => 'refused'));
assert.equal(attached, 'refused');
const devtools = await app.browser.contexts()[0].newCDPSession(app.page);
await devtools.send('Storage.clearDataForOrigin', { origin: '*', storageTypes: 'all' });
await app.kill();

app = await open();
await app.page.getByText('7.25').filter({ visible: true }).first().waitFor();
await shot(app.page, 'today');
console.log('Entry is there after all web data was cleared');
await app.page.getByRole('tab', { name: 'Settings' }).or(app.page.getByRole('link', { name: 'Settings' })).first().click();
await press(app.page, 'Add sample data');
await app.page.getByText('Remove sample data').waitFor();
await shot(app.page, 'settings');
await press(app.page, 'Erase everything');
await app.page.getByText(/^Erase \d+ fields/).click();
await app.page.getByText('Saves all 0 entries', { exact: false }).waitFor();
console.log('Erase everything works');
const bye = await app.browser.newBrowserCDPSession();
await bye.send('Browser.close').catch(() => {}); // the connection drops as the app closes
await app.ended;
console.log('Passed');
