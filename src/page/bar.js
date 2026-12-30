// The top of the window: Crepuscolo's button and the window's own, in line with
// Discord's bar. The system draws no frame.
(function (share) {
  'use strict';

  const SHEET = `
    :host { position: fixed; top: 0; right: 0; z-index: 2147483000; display: flex; height: var(--crepuscolo-bar, 32px); -webkit-app-region: no-drag; color: var(--interactive-icon-default, #c9babc); }
    :host([hidden]) { display: none; }
    button { display: grid; place-items: center; width: 44px; height: 100%; padding: 0; border: 0; background: none; color: inherit; cursor: default; transition: background-color .12s, color .12s; }
    button:hover { background: rgb(255 235 235 / .1); color: #fff; }
    button:active { background: rgb(255 235 235 / .16); }
    button.close:hover { background: #cc2f3d; }
    button.close:active { background: #a92531; }
    button:focus-visible { outline: 2px solid #ff7a6b; outline-offset: -3px; border-radius: 6px; }
    button.own { width: 36px; margin-right: 6px; }
    button.own svg { width: 18px; height: 18px; stroke-width: 1.8; }
    button.own:hover { background: none; }
    svg { width: 12px; height: 12px; fill: none; stroke: currentcolor; stroke-width: 1.1; stroke-linecap: round; }
    @media (prefers-reduced-motion: reduce) { * { transition: none !important; } }`;
  // What Discord's own bar has to leave free, and what stands in where it has none.
  const PAGE = `
    [data-crepuscolo-bar] { padding-inline-end: calc(182px + var(--crepuscolo-pins, 0px)) !important; }
    crepuscolo-grip { position: fixed; inset: 0 calc(182px + var(--crepuscolo-pins, 0px)) auto 0; height: 32px; -webkit-app-region: drag; }
    [data-crepuscolo-top="ours"] #app-mount { position: absolute; inset: 32px 0 0; height: auto; }`;
  const ICONS = {
    own: '<svg viewBox="0 0 24 24"><path d="M4 7h9m5 0h2M4 12h2m5 0h9M4 17h9m5 0h2"/><circle cx="15.5" cy="7" r="2.2"/><circle cx="8.5" cy="12" r="2.2"/><circle cx="15.5" cy="17" r="2.2"/></svg>',
    minimize: '<svg viewBox="0 0 12 12"><path d="M1 6h10"/></svg>',
    maximize: '<svg viewBox="0 0 12 12"><rect x="1.5" y="1.5" width="9" height="9" rx="1"/></svg>',
    restore: '<svg viewBox="0 0 12 12"><rect x="1.5" y="3.5" width="7" height="7" rx="1"/><path d="M4 1.5h5.5a1 1 0 0 1 1 1V8"/></svg>',
    close: '<svg viewBox="0 0 12 12"><path d="m1.5 1.5 9 9m0-9-9 9"/></svg>',
  };

  share.bar = ({ say, act, maximized, own }) => {
    const sheet = document.createElement('style');
    sheet.textContent = PAGE;
    const host = document.createElement('crepuscolo-bar');
    const root = host.attachShadow({ mode: 'closed' });
    root.innerHTML = `<style>${SHEET}</style>`;
    const buttons = {};
    for (const name of [...(own ? ['own'] : []), 'minimize', 'maximize', 'close']) {
      const b = buttons[name] = document.createElement('button');
      b.className = name;
      b.type = 'button';
      b.innerHTML = ICONS[name];
      // Clicking here leaves the caret in the chat.
      b.addEventListener('mousedown', e => e.preventDefault());
      b.addEventListener('click', () => { const r = b.getBoundingClientRect(); act(name, { right: r.right, bottom: r.bottom }); });
      root.append(b);
    }
    const grip = document.createElement('crepuscolo-grip');

    const name = () => {
      const words = say();
      const label = (b, text) => { if (b) { b.title = text; b.setAttribute('aria-label', text); } };
      label(buttons.own, words.settings);
      label(buttons.minimize, words.minimize);
      label(buttons.maximize, maximized ? words.restore : words.maximize);
      label(buttons.close, words.close);
    };
    const setMaximized = now => {
      maximized = now;
      buttons.maximize.innerHTML = ICONS[now ? 'restore' : 'maximize'];
      name();
    };

    /** Discord's own bar: across the top, and made to be dragged. */
    function discords() {
      for (const e of document.querySelectorAll('#app-mount [class^="bar_"]')) {
        const r = e.getBoundingClientRect();
        if (r.top < 2 && r.width >= innerWidth - 2 && r.height > 20 && r.height < 60 && getComputedStyle(e).webkitAppRegion === 'drag') return e;
      }
      return null;
    }

    let marked = null;
    let missing = 0;
    function settle() {
      if (!document.body) return;
      if (!sheet.isConnected) document.head.append(sheet);
      if (!host.isConnected) document.body.append(host);
      const full = document.fullscreenElement !== null;
      host.hidden = full;
      if (marked?.isConnected) return;
      marked = discords();
      if (marked) {
        missing = 0;
        marked.setAttribute('data-crepuscolo-bar', '');
        host.style.setProperty('--crepuscolo-bar', `${marked.offsetHeight}px`);
        grip.remove();
        delete document.documentElement.dataset.crepuscoloTop;
        return;
      }
      host.style.removeProperty('--crepuscolo-bar');
      if (!full && !grip.isConnected) document.body.append(grip);
      // The app is open but its bar isn't there (Discord changed it): make room above it.
      const app = /^\/(channels|app)/.test(location.pathname) && document.querySelector('#app-mount nav') !== null;
      missing = app ? missing + 1 : 0;
      if (missing > 6) document.documentElement.dataset.crepuscoloTop = 'ours';
    }

    name();
    settle();
    setInterval(settle, 500);
    document.addEventListener('fullscreenchange', settle);
    return { setMaximized, name };
  };
})(globalThis.crepuscolo ??= {});
