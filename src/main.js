// Crepuscolo for the desktop: Discord's own app, in a window of ours.
'use strict';

const { app, BrowserWindow, Menu, dialog, globalShortcut, ipcMain, session, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { HOME, isApp, isDiscord, isPopout, mayOpenOutside } = require('./links');
const { Settings } = require('./settings');
const { unread } = require('./unread');
const { allowScreenShare } = require('./share');
const { contextMenu } = require('./menu');
const own = require('./own');
const { Place } = require('./place');
const theme = require('./theme');
const { Tray } = require('./tray');
const { watchRequests } = require('./requests');
const autostart = require('./autostart');
const { bundle } = require('./mod');
const { Themes } = require('./themes');
const { Games } = require('./games');
const { Talk } = require('./talk');
const { Keys } = require('./keys');
const { TURNS } = require('./mod/dye');
const { answers } = require('./ask');

const ICON = path.join(__dirname, '..', 'assets', process.platform === 'win32' ? 'icon.ico' : 'icon.png');
const PAGE = path.join(__dirname, 'page');
// In this order, before anything of Discord's.
const PAGE_SCRIPTS = ['strings.js', 'mixer.js', 'bar.js', 'start.js'];
const BACKGROUND = '#100b0c';

app.setName('Crepuscolo');
// A folder of its own: the native Crepuscolo keeps its settings and login in ~/.config/crepuscolo.
if (!app.commandLine.hasSwitch('user-data-dir')) app.setPath('userData', path.join(app.getPath('appData'), 'crepuscolo-desktop'));
if (process.platform === 'win32') app.setAppUserModelId('io.github.crepuscolohh.crepuscolo-desktop');
if (process.platform === 'linux') {
  app.setDesktopName('crepuscolo-desktop.desktop');
  app.commandLine.appendSwitch('enable-features', 'WebRTCPipeWireCapturer,GlobalShortcutsPortal');
}
// Discord turns calls off for browsers it doesn't know, and "Electron" is one, so its
// name gives way to the browser inside it. Ours stays: Discord can see what this is.
const CHROME = process.versions.chrome.split('.')[0];
app.userAgentFallback = `Mozilla/5.0 (${process.platform === 'win32' ? 'Windows NT 10.0; Win64; x64' : 'X11; Linux x86_64'}) `
  + `AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${CHROME}.0.0.0 Safari/537.36 Crepuscolo/${app.getVersion()}`;
// Calls ring and voices play without a click first, as in Discord's own app.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

own.declare();

const settings = new Settings(path.join(app.getPath('userData'), 'crepuscolo.json'));

// The round mark that scrolls the page when the wheel is pressed: Windows has it by itself.
if (settings.get('autoscroll')) app.commandLine.appendSwitch('enable-blink-features', 'MiddleClickAutoscroll');

let win = null;
let tray = null;
let place = null;
let themes = null;
let games = null;
let talk = null;
let ask = null;
let keys = null;
let quitting = false;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => show());
  app.on('activate', () => show());
  app.on('before-quit', () => { quitting = true; });
  app.on('window-all-closed', () => app.quit());
  app.on('will-quit', () => globalShortcut.unregisterAll());
  app.whenReady().then(start);
}

function start() {
  place = new Place(path.join(app.getPath('userData'), 'window.json'));
  themes = new Themes(path.join(app.getPath('userData'), 'theme.css'));
  games = new Games(said => tell('game', said));
  talk = new Talk(globalShortcut, on => tell('talk', on));
  keys = new Keys(globalShortcut, what => tell('key', what), taken => tell('keys-taken', taken));
  ask = answers({ window: () => win, themes, talk, settings, tell, show });
  Menu.setApplicationMenu(null);

  const s = session.defaultSession;
  own.serve(s);
  permissions(s);
  allowScreenShare(s, () => win);
  watchRequests(s, {
    typingHidden: channel => { const p = settings.plugin('SilentTyping'); return p !== null && !p.ignoreChannels.split(/[\s,]+/).includes(channel); },
    playIn: () => (settings.plugin('SoundsInVoice') ? win : null),
    themed: () => settings.get('themeName') !== '' || settings.get('quickCss') !== '',
  });
  for (const file of PAGE_SCRIPTS) s.registerPreloadScript({ type: 'frame', id: file, filePath: path.join(PAGE, file) });

  // `npm run demo`: Discord's app on made-up servers, for trying Crepuscolo without an account.
  if (!app.isPackaged && process.env.CREPUSCOLO_DEMO) require('../tools/demo').install(s);

  if (settings.get('games')) games.start();
  if (settings.get('talkKey')) talk.use(settings.get('talkKey'));
  keys.use(settings.plugin('GlobalKeys'));
  tray = new Tray({ icon: ICON, show, toggle, key, panel: openPanel, quit: () => app.quit() });
  open();
}

function open() {
  win = new BrowserWindow({
    ...place.bounds(),
    minWidth: 940,
    minHeight: 500,
    title: 'Crepuscolo',
    icon: ICON,
    frame: false,
    show: false,
    backgroundColor: BACKGROUND,
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: true,
      // A call goes on, and messages arrive, while the window is hidden.
      backgroundThrottling: false,
    },
  });
  place.follow(win);

  const page = win.webContents;
  const hidden = process.argv.includes('--hidden') || settings.get('startHidden');
  win.once('ready-to-show', () => { if (!(hidden && tray.works)) show(); });
  win.on('close', e => {
    if (quitting || !settings.get('closeToTray') || !tray.works) return;
    e.preventDefault();
    win.hide();
  });
  win.on('closed', () => { win = null; app.quit(); });
  for (const e of ['maximize', 'unmaximize']) win.on(e, () => page.send('maximized', win.isMaximized()));
  win.on('focus', () => win.flashFrame(false));
  win.on('leave-full-screen', () => win.setAlwaysOnTop(ask.onTop()));

  win.on('page-title-updated', (e, title) => {
    e.preventDefault();
    const state = unread(title);
    win.setTitle(state.mentions ? `(${state.mentions}) Crepuscolo` : 'Crepuscolo');
    tray.unread(state);
    app.setBadgeCount(state.mentions);
  });

  guard(page);
  contextMenu(page);
  page.on('did-create-window', child => {
    child.setMenu(null);
    guard(child.webContents);
    // Discord writes these windows itself, so the colours have to be brought in.
    for (const css of Object.values(dress())) if (css) child.webContents.insertCSS(css).catch(() => {});
  });

  // No connection: say so, and try again by itself.
  page.on('did-fail-load', (_, code, why, url, main) => {
    if (main && code !== -3 && !own.isOwn(url)) win?.loadURL(own.page('offline.html'));
  });
  page.on('render-process-gone', (_, { reason }) => {
    if (reason !== 'clean-exit') setTimeout(() => win?.loadURL(HOME), 1000);
  });

  win.loadURL(HOME);
}

/** Keep `page` on Discord: every other address goes to the browser. */
function guard(page) {
  page.setWindowOpenHandler(({ url, frameName }) => {
    if (isPopout(url, frameName)) {
      return { action: 'allow', overrideBrowserWindowOptions: { frame: true, icon: ICON, backgroundColor: BACKGROUND, title: 'Crepuscolo' } };
    }
    if (isApp(url) && win) win.loadURL(url);
    else outside(url);
    return { action: 'deny' };
  });
  page.on('will-navigate', e => {
    if (isApp(e.url)) return;
    e.preventDefault();
    // Discord's own address without a path, or after a log-out.
    if (isDiscord(e.url) && new URL(e.url).pathname === '/') page.loadURL(HOME);
    else outside(e.url);
  });
  page.on('will-redirect', e => {
    if (e.isMainFrame && !isDiscord(e.url)) { e.preventDefault(); outside(e.url); }
  });
  page.on('will-attach-webview', e => e.preventDefault());
}

function outside(url) {
  if (mayOpenOutside(url)) shell.openExternal(url).catch(() => {});
}

function permissions(s) {
  const allowed = new Set(['media', 'display-capture', 'notifications', 'fullscreen', 'clipboard-read',
    'clipboard-sanitized-write', 'speaker-selection', 'pointerLock', 'persistent-storage']);
  const may = (permission, origin) => allowed.has(permission) && isDiscord(origin);
  s.setPermissionRequestHandler((page, permission, answer, details) => answer(may(permission, details.requestingUrl || page.getURL())));
  s.setPermissionCheckHandler((_, permission, origin) => may(permission, origin));
}

function show() {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

function toggle() {
  if (win?.isVisible() && !win.isMinimized()) win.hide();
  else show();
}

/** Press one of Discord's own shortcuts, such as Ctrl+Shift+M to mute. */
function key(keyCode) {
  if (!win) return;
  const press = { keyCode, modifiers: ['control', 'shift'] };
  win.webContents.sendInputEvent({ type: 'keyDown', ...press });
  win.webContents.sendInputEvent({ type: 'keyUp', ...press });
}

function openPanel() {
  show();
  win?.webContents.send('panel');
}

// What Crepuscolo's part of the page may ask. Only the main window's own Discord page is heard.
function heard(event) {
  return win !== null && event.sender === win.webContents && event.senderFrame === win.webContents.mainFrame
    && (isDiscord(event.senderFrame.url) || own.isOwn(event.senderFrame.url));
}

const extras = fs.readFileSync(path.join(PAGE, 'extras.css'), 'utf8');

/** Everything that gives the page its colours, in the order it's laid on. */
function dress() {
  const gradient = settings.get('gradient');
  return {
    base: settings.get('theme') ? theme.css(TURNS[settings.plugin('AccentColour')?.colour]) : '',
    gradient: gradient >= 0 ? theme.gradient(gradient) : '',
    theme: settings.get('themeName') ? themes.css() : '',
    own: settings.get('quickCss'),
  };
}
const redress = () => { win?.webContents.send('dress', dress()); };
const tell = (name, data) => { win?.webContents.send('tell', name, data); };

ipcMain.on('start', event => {
  event.returnValue = heard(event)
    ? {
      settings: settings.values, dress: dress(), extras, mod: bundle(), maximized: win.isMaximized(), version: app.getVersion(), platform: process.platform,
      facts: { autostart: autostart.possible(), gradients: theme.GRADIENTS, veiled: theme.VEILED, admin: ask.admin, versions: { electron: process.versions.electron, chrome: process.versions.chrome }, x11: process.platform !== 'linux' || process.env.XDG_SESSION_TYPE !== 'wayland' },
    }
    : null;
});

ipcMain.handle('ask', (event, name, data) => (heard(event) && Object.hasOwn(ask.can, name) ? ask.can[name](data) : null));

ipcMain.on('window', (event, what) => {
  if (!heard(event)) return;
  if (what === 'minimize') win.minimize();
  else if (what === 'maximize') win.isMaximized() ? win.unmaximize() : win.maximize();
  else if (what === 'close') win.close();
  else if (what === 'home') win.loadURL(HOME);
});

ipcMain.handle('settings', (event, change) => {
  if (!heard(event)) return null;
  const before = settings.values;
  try {
    const now = settings.set(change);
    if (now.autostart !== before.autostart) autostart.set(now.autostart);
    if (now.games !== before.games) now.games ? games.start() : games.stop();
    const accent = at => JSON.stringify(at.plugins.AccentColour);
    if (['theme', 'gradient', 'themeName', 'quickCss'].some(key => now[key] !== before[key]) || accent(now) !== accent(before)) redress();
    if (now.plugins !== before.plugins) keys.use(settings.plugin('GlobalKeys'));
    return now;
  } catch (e) {
    dialog.showErrorBox('Crepuscolo', `${e.message}`);
    return settings.values;
  }
});
