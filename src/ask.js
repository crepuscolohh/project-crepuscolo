// The few things the page can't do by itself, one function each. What reads or writes
// a file always goes through a window where the person chooses it.
'use strict';

const { app, desktopCapturer, dialog, net, powerMonitor, screen, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const LARGEST = 64 * 1024 * 1024;

/** The account the admin console is for, put in when the package is made; nobody in the public ones. */
function admin() {
  try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'admin.json'), 'utf8')).id ?? null; } catch { return null; }
}

/** Where people's files are kept: the only places files may be fetched from. */
const FILES = new Set(['cdn.discordapp.com', 'media.discordapp.net']);
const PICTURE = 25 * 1024 * 1024;
const named = name => path.basename(String(name)).replace(/[\u0000-\u001f<>:"/\\|?*]/g, '_').replace(/^\.+/, '_').slice(-120) || 'file';

/** `folder/name`, or `folder/name (2)` when there is one already. */
function unused(folder, name) {
  const { name: stem, ext } = path.parse(name);
  let file = path.join(folder, name);
  for (let n = 2; fs.existsSync(file); n++) file = path.join(folder, `${stem} (${n})${ext}`);
  return file;
}

function answers({ window, themes, talk, settings, tell, show }) {
  let onTop = false;
  const failed = e => ({ error: e.message });
  const PLACE = { file: path.join(app.getPath('userData'), 'background'), about: path.join(app.getPath('userData'), 'background.json') };
  const background = () => { try { return { file: PLACE.file, link: JSON.parse(fs.readFileSync(PLACE.about, 'utf8')).link }; } catch { return null; } };
  function keep(link, bytes) {
    if (bytes.length > PICTURE) throw new Error('too large');
    fs.writeFileSync(PLACE.file, bytes);
    fs.writeFileSync(PLACE.about, JSON.stringify({ link }));
    return new Uint8Array(bytes);
  }

  const can = {
    /** {name, text or bytes} → whether it was saved */
    async save({ name, text, bytes }) {
      const data = typeof text === 'string' ? Buffer.from(text, 'utf8') : Buffer.from(bytes ?? []);
      if (data.length > LARGEST) return { error: 'too large' };
      const clean = path.basename(String(name)).replace(/[\u0000-\u001f<>:"/\\|?*]/g, '_').slice(0, 120) || 'crepuscolo';
      const { canceled, filePath } = await dialog.showSaveDialog(window(), { defaultPath: path.join(app.getPath('downloads'), clean) });
      if (canceled) return { saved: false };
      try { fs.writeFileSync(filePath, data); return { saved: true, file: path.basename(filePath) }; } catch (e) { return failed(e); }
    },

    /** Files of Discord's, [{url, name}], in a folder the person chooses. */
    async saveAll(files) {
      const all = (Array.isArray(files) ? files : []).slice(0, 100).filter(f => { try { const u = new URL(f.url); return u.protocol === 'https:' && FILES.has(u.hostname); } catch { return false; } });
      if (all.length === 0) return { error: 'no files' };
      const { canceled, filePaths } = await dialog.showOpenDialog(window(), { defaultPath: app.getPath('downloads'), properties: ['openDirectory', 'createDirectory'] });
      if (canceled) return { saved: false };
      let count = 0;
      for (const f of all) {
        try {
          const answer = await net.fetch(f.url, { credentials: 'omit' });
          if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
          fs.writeFileSync(unused(filePaths[0], named(f.name)), Buffer.from(await answer.arrayBuffer()), { flag: 'wx' });
          count++;
        } catch { /* counted below */ }
      }
      return { count, failed: all.length - count, folder: path.basename(filePaths[0]) };
    },

    /** The picture behind everything, kept here once it was fetched. */
    async picture(link) {
      try {
        const kept = background();
        if (kept?.link === link) return { bytes: new Uint8Array(fs.readFileSync(kept.file)) };
        if (!/^https:\/\//.test(link)) return { error: 'https' };
        const answer = await net.fetch(link, { credentials: 'omit', signal: AbortSignal.timeout(30000) });
        if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
        if (!/^image\//.test(answer.headers.get('content-type') ?? '')) throw new Error(String(answer.headers.get('content-type')));
        return { bytes: keep(link, Buffer.from(await answer.arrayBuffer())) };
      } catch (e) { return failed(e); }
    },
    async pictureFile() {
      const { canceled, filePaths } = await dialog.showOpenDialog(window(), { defaultPath: app.getPath('pictures'), properties: ['openFile'], filters: [{ name: 'PNG, JPEG, WebP, GIF, AVIF', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'avif'] }] });
      if (canceled) return null;
      try {
        if (fs.statSync(filePaths[0]).size > PICTURE) throw new Error('too large');
        const link = `file: ${path.basename(filePaths[0])}`.slice(0, 300);
        keep(link, fs.readFileSync(filePaths[0]));
        return { link };
      } catch (e) { return failed(e); }
    },

    show: () => show(),

    /** The main screen as a PNG, at most `width` wide. */
    async screenshot(width) {
      const display = screen.getPrimaryDisplay();
      const real = { width: Math.round(display.size.width * display.scaleFactor), height: Math.round(display.size.height * display.scaleFactor) };
      const by = Math.min(1, Math.min(3840, Math.max(640, Number(width) || 1920)) / real.width);
      const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: Math.round(real.width * by), height: Math.round(real.height * by) } });
      const source = sources.find(s => s.display_id === String(display.id)) ?? sources[0];
      return !source || source.thumbnail.isEmpty() ? null : new Uint8Array(source.thumbnail.toPNG());
    },

    top(on) {
      if (typeof on === 'boolean') { onTop = on; window()?.setAlwaysOnTop(on); }
      return onTop;
    },

    async theme(link) {
      try {
        if (link === null) { themes.clear(); return { name: '' }; }
        if (typeof link === 'string') { await themes.fromLink(link.trim()); return { name: link.trim().slice(0, 300) }; }
        const { canceled, filePaths } = await dialog.showOpenDialog(window(), { properties: ['openFile'], filters: [{ name: 'CSS', extensions: ['css'] }] });
        if (canceled) return null;
        await themes.fromFile(filePaths[0]);
        return { name: path.basename(filePaths[0]).slice(0, 300) };
      } catch (e) { return failed(e); }
    },

    /** Crepuscolo's own programs, with what they use. */
    programs: () => app.getAppMetrics().map(p => ({ pid: p.pid, type: p.type, name: p.name ?? p.serviceName ?? '', cpu: p.cpu.percentCPUUsage, memory: (p.memory.privateBytes ?? p.memory.workingSetSize) * 1024, since: p.creationTime })),

    talk(key) {
      const done = talk.use(typeof key === 'string' ? key : '');
      if (done) tell('settings', settings.set({ talkKey: talk.key }));
      else talk.use(settings.get('talkKey'));
      return done;
    },

    news: () => { try { return fs.readFileSync(path.join(__dirname, '..', 'CHANGELOG.md'), 'utf8'); } catch { return ''; } },

    /** News kept at an address the admin console was given. */
    async feed(link) {
      try {
        const url = new URL(link);
        const here = ['127.0.0.1', 'localhost'].includes(url.hostname);
        if ((url.protocol !== 'https:' && !(here && url.protocol === 'http:')) || url.username || url.password) throw new Error('https');
        const answer = await net.fetch(url.href, { credentials: 'omit', signal: AbortSignal.timeout(20000) });
        if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
        const text = await answer.text();
        if (text.length > 2 * 1024 * 1024) throw new Error('too large');
        return { feed: JSON.parse(text) };
      } catch (e) { return failed(e); }
    },

    /** Seconds without mouse or keyboard, anywhere. */
    idle: () => powerMonitor.getSystemIdleTime(),

    /** Give back the memory and the room taken by pictures already seen: MB of memory. */
    async free() {
      const used = () => app.getAppMetrics().reduce((sum, p) => sum + (p.memory.privateBytes ?? p.memory.workingSetSize), 0) / 1024;
      const before = used();
      window()?.webContents.send('free');
      await window()?.webContents.session.clearCache();
      await new Promise(done => setTimeout(done, 1200));
      return Math.max(0, Math.round(before - used()));
    },

    folder: () => shell.openPath(app.getPath('userData')),

    restart: () => { app.relaunch(); app.quit(); },
  };

  return { can, admin: admin(), onTop: () => onTop };
}

module.exports = { answers };
