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

function answers({ window, themes, talk, settings, tell }) {
  let onTop = false;
  const failed = e => ({ error: e.message });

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
