// The Windows and Mac app: the same screens as the web app, in a window of their own, with entries in a
// SQLite file that belongs to this app and that no browser knows about.
const { app, BrowserWindow, dialog, ipcMain, Menu, protocol, session } = require('electron');
const { readFile } = require('node:fs/promises');
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { extname, join, normalize, sep } = require('node:path');
const { openStore } = require('./store.cjs');

const ORIGIN = 'app://trends';
const isOurs = (url) => url.startsWith(`${ORIGIN}/`);
const BASE = '/numeric-trend-tracker'; // expo.experiments.baseUrl in app.json
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.ttf': 'font/ttf', '.woff2': 'font/woff2',
};
const web = app.isPackaged ? join(__dirname, 'web') : join(__dirname, '..', 'dist');

// A normal origin, so that relative addresses, storage and the page's content security policy all work.
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

// Chromium would fetch things for itself too, such as spelling dictionaries. With no working route out, it cannot.
app.commandLine.appendSwitch('proxy-server', 'http://127.0.0.1:9');
app.commandLine.appendSwitch('proxy-bypass-list', '<-loopback>');

let store;
let window;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!window) return;
    if (window.isMinimized()) window.restore();
    window.focus();
  });
  app.on('window-all-closed', () => app.quit());
  app.on('will-quit', () => store?.close());
  app.whenReady().then(start).catch((e) => {
    dialog.showErrorBox('Trend Tracker could not open', `Your entries have not been changed.\n\n${e.message}`);
    app.exit(1);
  });
}

function start() {
  const folder = app.getPath('userData');
  mkdirSync(folder, { recursive: true });
  store = openStore(join(folder, 'trends.db'));

  protocol.handle('app', serve);
  // The page has no use for the internet, so every request that would leave the app is refused.
  session.defaultSession.webRequest.onBeforeRequest((details, done) =>
    done({ cancel: !/^(app|blob|data|devtools):/.test(details.url) }));
  session.defaultSession.setSpellCheckerEnabled(false);
  session.defaultSession.setPermissionRequestHandler((_page, _permission, done) => done(false));

  ipcMain.handle('store', (event, method, ...args) => {
    if (!isOurs(event.senderFrame.url) || !Object.hasOwn(store.calls, method)) throw new Error('Not allowed');
    return store.calls[method](...args);
  });
  Menu.setApplicationMenu(menu());
  openWindow(join(folder, 'window.json'));
}

async function serve(request) {
  const path = decodeURIComponent(new URL(request.url).pathname);
  const file = normalize(join(web, path.startsWith(`${BASE}/`) ? path.slice(BASE.length) : ''));
  const inside = file.startsWith(web + sep) && extname(file) in TYPES;
  try {
    // Addresses without a file are screens, which all start from the one page.
    const found = inside ? file : join(web, 'index.html');
    return new Response(await readFile(found), { headers: { 'content-type': TYPES[extname(found)] } });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}

function openWindow(stateFile) {
  let saved = {};
  try {
    saved = JSON.parse(readFileSync(stateFile, 'utf8'));
  } catch {} // first run
  window = new BrowserWindow({
    width: saved.width ?? 1200,
    height: saved.height ?? 820,
    minWidth: 380,
    minHeight: 480,
    show: false,
    webPreferences: {
      preload: join(__dirname, 'preload.cjs'),
      sandbox: true,
      spellcheck: false,
      devTools: !app.isPackaged,
    },
  });
  if (saved.maximized) window.maximize();
  window.once('ready-to-show', () => window.show());
  window.on('close', () => {
    try {
      const { width, height } = window.getNormalBounds();
      writeFileSync(stateFile, JSON.stringify({ width, height, maximized: window.isMaximized() }));
    } catch {} // only the window size is lost
  });
  window.on('closed', () => (window = undefined));

  const page = window.webContents;
  page.setWindowOpenHandler(() => ({ action: 'deny' }));
  page.on('will-navigate', (event) => {
    if (!isOurs(event.url)) event.preventDefault();
  });
  page.on('did-start-loading', () => store.calls.abandon()); // a reloaded page cannot finish what it had begun
  page.on('render-process-gone', (_event, { reason }) => {
    if (reason === 'clean-exit') return;
    store.calls.abandon();
    page.reload();
  });
  page.on('context-menu', (_event, { isEditable, selectionText }) => {
    if (isEditable) Menu.buildFromTemplate([{ role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }]).popup();
    else if (selectionText) Menu.buildFromTemplate([{ role: 'copy' }]).popup();
  });
  void window.loadURL(`${ORIGIN}${BASE}/`);
}

function menu() {
  return Menu.buildFromTemplate([
    process.platform === 'darwin' ? { role: 'appMenu' } : { label: 'File', submenu: [{ role: 'quit' }] },
    { role: 'editMenu' },
    { label: 'View', submenu: [{ role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }] },
    { role: 'windowMenu' },
  ]);
}
