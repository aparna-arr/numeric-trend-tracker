// Turns the exported site in dist/ into a locked-down app that installs to a home screen and works offline.
import { createHash } from 'node:crypto';
import { copyFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// The page may load and contact only its own address, so entries have nowhere to be sent.
// 'wasm-unsafe-eval' lets SQLite's WebAssembly start; it does not allow eval() of text.
// Inline styles are how react-native-web applies its styling.
const CSP = [
  "default-src 'none'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "worker-src 'self'",
  "connect-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

const base = JSON.parse(readFileSync('app.json', 'utf8')).expo.experiments.baseUrl;
const index = join('dist', 'index.html');
writeFileSync(index, readFileSync(index, 'utf8')
  .replaceAll('%BASE%', base)
  .replace('<meta charset="utf-8" />', `$&\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`));
copyFileSync(index, join('dist', '404.html')); // GitHub Pages serves this for addresses inside the app

const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && !['sw.js', '404.html', 'metadata.json'].includes(f.name))
  .map((f) => join(f.parentPath, f.name).slice('dist/'.length))
  .sort();
const hash = createHash('sha256');
for (const f of files) hash.update(f).update(readFileSync(join('dist', f)));

// The page is saved as "./" because hosts redirect /index.html, and browsers reject a redirected page.
const saved = files.map((f) => (f === 'index.html' ? './' : f));
const worker = readFileSync('scripts/sw.template.js', 'utf8')
  .replace('__VERSION__', JSON.stringify(hash.digest('hex').slice(0, 12)))
  .replace('__FILES__', JSON.stringify(saved));
writeFileSync(join('dist', 'sw.js'), worker);
console.log(`Web app ready: ${files.length} files.`);
