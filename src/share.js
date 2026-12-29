// Sharing the screen: choosing what to show.
'use strict';

const { BrowserWindow, desktopCapturer, ipcMain } = require('electron');
const path = require('node:path');
const { t } = require('./page/strings');
const { isDiscord } = require('./links');
const own = require('./own');

const WAYLAND = process.platform === 'linux' && (process.env.XDG_SESSION_TYPE === 'wayland' || !!process.env.WAYLAND_DISPLAY);

function allowScreenShare(session, main) {
  session.setDisplayMediaRequestHandler(async (request, answer) => {
    // An empty answer is a "no" to the page.
    const no = () => { try { answer({}); } catch { /* the page is gone */ } };
    try {
      if (!isDiscord(request.securityOrigin)) return no();
      const sources = await desktopCapturer.getSources({
        types: ['screen', 'window'],
        thumbnailSize: { width: 320, height: 180 },
        fetchWindowIcons: true,
      });
      // On Wayland the system has just asked by itself.
      const chosen = WAYLAND ? { source: sources[0], sound: false } : await choose(main(), sources, request.audioRequested);
      if (!chosen?.source) return no();
      // Only Windows can hand over the computer's sound.
      answer({ video: chosen.source, ...(chosen.sound && { audio: 'loopback' }) });
    } catch {
      no();
    }
  });
}

function choose(parent, sources, audioRequested) {
  return new Promise(done => {
    const picker = new BrowserWindow({
      parent, modal: true, width: 760, height: 560, resizable: false, minimizable: false, maximizable: false,
      frame: false, show: false, backgroundColor: '#1d1517', title: 'Crepuscolo',
      webPreferences: { preload: path.join(__dirname, 'ui', 'picker-preload.js'), contextIsolation: true, sandbox: true },
    });
    const page = picker.webContents;
    let answer = null;
    const onChosen = (event, id, sound) => {
      if (event.sender !== page) return;
      const source = sources.find(s => s.id === id);
      answer = source ? { source, sound: sound === true && process.platform === 'win32' } : null;
      picker.close();
    };
    ipcMain.on('picker', onChosen);
    picker.on('closed', () => { ipcMain.off('picker', onChosen); done(answer); });
    page.on('will-navigate', e => e.preventDefault());
    page.setWindowOpenHandler(() => ({ action: 'deny' }));
    page.once('did-finish-load', () => {
      const say = t(require('electron').app.getLocale());
      page.send('sources', {
        say: { title: say.share, screens: say.screens, windows: say.windows, sound: say.shareSound, cancel: say.cancel, share: say.shareButton },
        sound: audioRequested && process.platform === 'win32',
        sources: sources.map(s => ({
          id: s.id, name: s.name, screen: s.id.startsWith('screen:'), picture: s.thumbnail.isEmpty() ? null : s.thumbnail.toDataURL(),
        })),
      });
      picker.show();
    });
    picker.loadURL(own.page('picker.html')).catch(() => picker.destroy());
  });
}

module.exports = { allowScreenShare };
