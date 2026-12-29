// Crepuscolo's part of the page. It shares the document with Discord's app but not
// its scripts: only the sound mixer runs among those.
(function (share) {
  'use strict';

  const { contextBridge, ipcRenderer, webFrame } = require('electron');
  const begun = ipcRenderer.sendSync('start');
  if (begun === null) return; // one of Discord's small windows

  let settings = begun.settings;
  const onDiscord = location.protocol === 'https:';
  const say = () => share.t(document.documentElement.lang || navigator.language);
  const whenReady = then => (document.readyState === 'loading' ? addEventListener('DOMContentLoaded', then, { once: true }) : then());

  // Colours.
  let sheet = null;
  function dye() {
    if (settings.theme && sheet === null) sheet = webFrame.insertCSS(begun.theme);
    else if (!settings.theme && sheet !== null) { webFrame.removeInsertedCSS(sheet); sheet = null; }
  }

  // Focus mode: only the chat.
  const focus = {
    on: () => document.documentElement.hasAttribute('data-crepuscolo-focus'),
    set: on => document.documentElement.toggleAttribute('data-crepuscolo-focus', on),
  };

  async function set(change) {
    settings = await ipcRenderer.invoke('settings', change);
    dye();
    timer();
  }

  /** The box you write a message in, if `target` is inside one. */
  const writing = target => target?.closest?.('[role="textbox"][contenteditable="true"]') ?? null;

  // Pasted text goes back in as another paste, which Discord handles as it does any.
  const ours = new WeakSet();
  function paste(box, text) {
    const data = new DataTransfer();
    data.setData('text/plain', text);
    const event = new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true, composed: true });
    ours.add(event);
    box.dispatchEvent(event);
  }

  function onPaste(event) {
    if (!settings.cleanLinks || ours.has(event) || event.clipboardData.files.length > 0) return;
    const box = writing(event.target);
    const text = event.clipboardData.getData('text/plain');
    const clean = box && share.cleanText(text);
    if (!box || clean === text) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    paste(box, clean);
  }

  function onKey(event) {
    if (event.key === 'F9' && !event.repeat && !(event.ctrlKey || event.altKey || event.metaKey || event.shiftKey)) {
      event.preventDefault();
      focus.set(!focus.on());
      return;
    }
    if (event.key !== ' ' || event.isComposing || event.ctrlKey || event.altKey || event.metaKey || settings.snippets.length === 0) return;
    const box = writing(event.target);
    const at = box && getSelection();
    if (!at?.isCollapsed || at.anchorNode?.nodeType !== Node.TEXT_NODE) return;
    const found = share.expand(at.anchorNode.data.slice(0, at.anchorOffset), settings.snippets);
    if (found === null) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    for (let i = 0; i < found.erase; i++) {
      box.dispatchEvent(new InputEvent('beforeinput', { inputType: 'deleteContentBackward', bubbles: true, cancelable: true, composed: true }));
    }
    paste(box, found.text);
  }

  // How long the call has lasted, under Discord's "Voice Connected".
  let since = null;
  let clock = null;
  let ticking = null;
  function timer() {
    const wanted = settings.callTimer && onDiscord;
    if (wanted && ticking === null) ticking = setInterval(tick, 500);
    else if (!wanted && ticking !== null) { clearInterval(ticking); ticking = null; clock?.remove(); }
  }
  function tick() {
    const status = document.querySelector('[class^="panels_"] [class*="rtcConnectionStatus_"]');
    if (status === null) { since = null; clock?.remove(); return; }
    since ??= Date.now();
    clock ??= Object.assign(document.createElement('span'), { className: 'crepuscolo-clock' });
    const s = Math.floor((Date.now() - since) / 1000);
    const two = n => String(n).padStart(2, '0');
    const text = `${s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}` : Math.floor(s / 60)}:${two(s % 60)}`;
    if (clock.textContent !== text) clock.textContent = text;
    if (clock.parentNode !== status) status.append(clock);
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

  let panel = null;
  if (onDiscord) {
    // Sounds in your voice.
    const mixer = contextBridge.executeInMainWorld({ func: share.installMixer });
    ipcRenderer.on('sound', async (_, { ticket, bytes }) => {
      let done = false;
      try { done = bytes ? await mixer.play(bytes) : mixer.ready(); } catch { /* Discord's own way, then */ }
      ipcRenderer.send('sound', ticket, done);
    });
    webFrame.insertCSS(begun.extras);
    dye();
    timer();
    panel = share.panel({ say, get: () => settings, set, focus, version: begun.version, canAutostart: begun.autostart });
    addEventListener('paste', onPaste, true);
    addEventListener('keydown', onKey, true);
  }

  whenReady(() => {
    const bar = share.bar({ say, maximized: begun.maximized, own: onDiscord, act: name => (name === 'own' ? panel.open() : ipcRenderer.send('window', name)) });
    ipcRenderer.on('maximized', (_, now) => bar.setMaximized(now));
    ipcRenderer.on('panel', () => panel?.open());
    // Discord sets its language once it has started.
    new MutationObserver(bar.name).observe(document.documentElement, { attributeFilter: ['lang'] });
    if (!onDiscord) offline();
  });
})(globalThis.crepuscolo ??= {});
