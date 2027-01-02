// Crepuscolo's part of the page. The window's bar and the colours are here, apart from
// Discord's scripts; what has to work with Discord's app runs among them (src/mod) and
// reaches the program only through the few things handed over below.
(function (share) {
  'use strict';

  const { contextBridge, ipcRenderer, webFrame } = require('electron');
  const begun = ipcRenderer.sendSync('start');
  if (begun === null) return; // one of Discord's small windows

  const onDiscord = location.protocol === 'https:';
  const say = () => share.t(document.documentElement.lang || navigator.language);
  const whenReady = then => (document.readyState === 'loading' ? addEventListener('DOMContentLoaded', then, { once: true }) : then());

  // Colours: Crepuscolo's, then a gradient, a theme somebody made and the person's own rules.
  const sheets = {};
  function dress({ base, gradient, theme, own }) {
    for (const [name, css] of Object.entries({ base, gradient, theme, own })) {
      if (sheets[name]?.css === css) continue;
      const old = sheets[name]?.key;
      sheets[name] = { css, key: css ? webFrame.insertCSS(css) : null };
      if (old) webFrame.removeInsertedCSS(old);
    }
  }

  // Discord couldn't be reached (ui/offline.html).
  function offline() {
    const words = share.t(navigator.language);
    const again = () => ipcRenderer.send('window', 'home');
    document.querySelector('h1').textContent = words.offline;
    document.querySelector('p').textContent = words.offlineAbout;
    const button = document.querySelector('button');
    button.textContent = words.again;
    button.addEventListener('click', again);
    addEventListener('online', again);
    setTimeout(again, 15000);
  }

  let mod = null;
  if (onDiscord) {
    // Sounds in your voice.
    const mixer = contextBridge.executeInMainWorld({ func: share.installMixer });
    ipcRenderer.on('sound', async (_, { ticket, bytes }) => {
      let done = false;
      try { done = bytes ? await mixer.play(bytes) : mixer.ready(); } catch { /* Discord's own way, then */ }
      ipcRenderer.send('sound', ticket, done);
    });
    webFrame.insertCSS(begun.extras);
    dress(begun.dress);
    ipcRenderer.on('dress', (_, now) => dress(now));
    ipcRenderer.on('free', () => webFrame.clearCache());
    const bridge = {
      settings: begun.settings, version: begun.version, platform: begun.platform, facts: begun.facts,
      set: change => ipcRenderer.invoke('settings', change),
      ask: (name, data) => ipcRenderer.invoke('ask', name, data),
      volume: mixer.volume,
      sounds: { strength: mixer.strength, hush: mixer.hush, listen: mixer.listen },
    };
    mod = contextBridge.executeInMainWorld({ func: (0, eval)(begun.mod), args: [bridge] });
    ipcRenderer.on('tell', (_, name, data) => mod.heard(name, data));
  }

  whenReady(() => {
    const bar = share.bar({ say, maximized: begun.maximized, own: onDiscord, act: (name, at) => (name === 'own' ? mod.button(at) : ipcRenderer.send('window', name)) });
    ipcRenderer.on('maximized', (_, now) => bar.setMaximized(now));
    ipcRenderer.on('panel', () => mod?.heard('panel'));
    // Discord sets its language once it has started.
    new MutationObserver(bar.name).observe(document.documentElement, { attributeFilter: ['lang'] });
    if (!onDiscord) offline();
  });
})(globalThis.crepuscolo ??= {});
