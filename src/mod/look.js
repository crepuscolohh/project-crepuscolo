// How it looks: themes, only the chat, the message box's buttons and its moving letters.
(function (share) {
  'use strict';

  const { node, plugin, two, app } = share;

  // Themes. Crepuscolo's red is laid over Discord's dark theme; the others are Discord's own.
  share.THEMES = [['crepuscolo', 'Crepuscolo', 'Crepuscolo', 'darker', '#cc2f3d'], ['dark', 'Ash', 'Cenere', 'dark', '#323339'], ['darker', 'Dark', 'Scuro', 'darker', '#1a1a1e'],
    ['midnight', 'Onyx', 'Onice', 'midnight', '#000000'], ['light', 'Light', 'Chiaro', 'light', '#f3f3f4']];
  const discordTheme = name => { if (share.store('ThemeStore')?.theme !== name) share.piece('appearance')?.updateTheme(name); };
  share.themeNow = () => {
    const gradient = share.get('gradient');
    if (gradient >= 0) return `g${gradient}`;
    const theirs = share.store('ThemeStore')?.theme;
    return share.get('theme') && theirs !== 'light' ? 'crepuscolo' : theirs ?? '';
  };
  share.wear = name => {
    if (/^g\d+$/.test(name)) {
      const gradient = Number(name.slice(1));
      share.set({ gradient });
      discordTheme(share.facts.gradients[gradient].light ? 'light' : 'darker');
      return;
    }
    share.set({ gradient: -1, theme: name === 'crepuscolo' });
    discordTheme(share.THEMES.find(([id]) => id === name)[3]);
  };

  // Only the chat.
  let focused = false;
  share.focused = () => focused;
  share.focus = (on = !focused) => {
    if (on && !plugin('FocusMode')) return;
    focused = on;
    document.documentElement.toggleAttribute('data-crepuscolo-focus', on);
    if (on) share.toast(two('Only the chat. F9 brings everything back.', 'Solo la chat. F9 rimette tutto com’era.'), { ms: 3000 });
    share.changed?.();
  };
  share.live(() => { if (focused && !plugin('FocusMode')) share.focus(false); });
  addEventListener('keydown', event => {
    if (event.repeat || !(event.key === 'F9' || (event.ctrlKey && event.shiftKey && !event.altKey && event.code === 'KeyF')) || !plugin('FocusMode') || !app.dispatcher) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    share.focus();
  }, true);
  share.whenStores(['NotificationSettingsStore'], store => share.patch(store, 'isSoundDisabled', was => function (sound) { return (focused && plugin('FocusMode')?.muteCues) || was.call(this, sound); }));

  // The message box's buttons. Discord gives each a key.
  const BUTTONS = { gift: 'showGift', gif: 'showGif', sticker: 'showSticker', emoji: null, appLauncher: 'showApps' };
  const keyOf = element => {
    for (const k in element) {
      if (!k.startsWith('__reactFiber$')) continue;
      for (let f = element[k], up = 0; f && up < 14; f = f.return, up++) if (f.key in BUTTONS) return f.key;
    }
    return element.classList.contains('app-launcher-entrypoint') ? 'appLauncher' : null;
  };
  share.watch('[class*="channelTextArea_"] [class*="buttons_"] > *', element => {
    const key = keyOf(element);
    if (key === null || BUTTONS[key] === null) return;
    const p = share.get('plugins').ComposerButtons;
    element.toggleAttribute('data-crepuscolo-off', !(p.on && p[BUTTONS[key]]));
  });

  share.style('look', `
    [data-crepuscolo-off] { display: none !important; }
    [data-crepuscolo-focus] [class*="base_"] > [class*="content_"] > [class*="sidebar_"],
    [data-crepuscolo-focus] [class*="chat_"] :is([class*="membersWrap_"], [class*="container_"]:has(> [class*="membersWrap_"])) { display: none !important; }
    [data-crepuscolo-focus] [class*="base_"] > [class*="content_"] > [class*="page_"] { width: 100% !important; margin: 0 !important; border-radius: 0 !important; }
    /* Offers of the app you are already in. */
    [class*="listItem_"]:has([data-list-item-id="guildsnav___app-download-button"]), [class*="notice_"][class*="colorDefault_"]:has([class*="platformIcon"]) { display: none !important; }`);
  // The green banner that offers Discord's app.
  share.whenStores(['NoticeStore'], notices => {
    share.patch(notices, 'getNotice', was => function (...a) { const n = was.apply(this, a); return n?.type === 'DOWNLOAD_NAG' ? null : n; });
    notices.emitChange?.();
  });

  // Letters that move. The box's own text is made invisible and drawn again above it.
  const { Letters, moving, place, colour } = share.typing;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = node('canvas', { className: 'crepuscolo-letters', 'aria-hidden': 'true' });
  const pen = canvas.getContext('2d');
  let box = null, letters = new Letters(), glyphs = [], channel = null, drawn = false, frame = 0;
  const on = () => { const s = share.get('typing'); return s.move !== 0 || s.colour !== 0; };
  const HIDDEN = 'data-crepuscolo-letters';

  function measure() {
    glyphs = [];
    const edge = box.getBoundingClientRect(), range = document.createRange();
    const scroller = box.closest('[class*="scrollableContainer_"]')?.getBoundingClientRect() ?? edge;
    let i = 0;
    for (const string of box.querySelectorAll('[data-slate-string]')) {
      const text = string.firstChild;
      if (text?.nodeType !== 3) continue;
      const css = getComputedStyle(string);
      const font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
      let at = 0;
      for (const letter of text.data) {
        range.setStart(text, at); range.setEnd(text, at += letter.length);
        const r = range.getBoundingClientRect();
        const index = i++;
        if (r.width === 0 || r.bottom < scroller.top - 20 || r.top > scroller.bottom + 20) continue;
        glyphs.push({ letter, index, x: r.left - edge.left, y: r.top - edge.top, w: r.width, h: r.height, font, colour: css.color, line: css.textDecorationLine });
      }
    }
    const scale = devicePixelRatio;
    const w = Math.ceil(edge.width) + 24, h = Math.ceil(edge.height) + 40;
    if (canvas.width !== w * scale || canvas.height !== h * scale) { canvas.width = w * scale; canvas.height = h * scale; canvas.style.width = `${w}px`; canvas.style.height = `${h}px`; }
    canvas.style.left = `${box.offsetLeft - 12}px`;
    canvas.style.top = `${box.offsetTop - 20}px`;
  }
  function draw() {
    const now = performance.now() / 1000, style = share.get('typing');
    const quiet = still.matches || !document.hasFocus();
    const alive = !quiet && moving(style, letters, now);
    const scale = devicePixelRatio;
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.textBaseline = 'alphabetic';
    let font = null, rise = 0;
    for (const g of glyphs) {
      if (g.font !== font) { pen.font = font = g.font; const m = pen.measureText('x'); rise = (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2; }
      const p = alive ? place(style, letters, g.index, now) : { x: 0, y: 0, scale: 1, alpha: 1 };
      const x = 12 + g.x, foot = 20 + g.y + g.h / 2 + rise;
      pen.globalAlpha = p.alpha;
      pen.fillStyle = colour(style, g.x, quiet ? 0 : now) ?? g.colour;
      if (p.scale === 1) pen.fillText(g.letter, x + p.x, foot + p.y);
      else { pen.save(); pen.translate(x + g.w / 2, foot); pen.scale(p.scale, p.scale); pen.fillText(g.letter, -g.w / 2, 0); pen.restore(); }
      if (g.line.includes('underline')) pen.fillRect(x + p.x, foot + p.y + 2, g.w, 1);
      if (g.line.includes('line-through')) pen.fillRect(x + p.x, foot + p.y - 5, g.w, 1);
    }
    pen.globalAlpha = 1;
    return alive || (!quiet && style.colour === 3 && glyphs.length > 0);
  }
  function lift() { drawn = false; box?.removeAttribute(HIDDEN); canvas.remove(); }
  function step() {
    frame = 0;
    if (!on() || !box?.isConnected || glyphs.length === 0) return lift();
    if (!canvas.isConnected) box.parentElement.append(canvas);
    const more = draw();
    // Without colours of its own the text goes back to being Discord's once it's at rest.
    if (!more && share.get('typing').colour === 0) return lift();
    if (!drawn) { drawn = true; box.setAttribute(HIDDEN, ''); }
    if (more) frame = requestAnimationFrame(step);
  }
  const go = () => { frame ||= requestAnimationFrame(step); };
  function typed() {
    if (!on() || !share.mainBox) return;
    const now = share.mainBox();
    if (now === null) return lift();
    if (now !== box || share.here() !== channel) { lift(); box = now; channel = share.here(); letters = new Letters(); }
    let text = '';
    for (const s of box.querySelectorAll('[data-slate-string]')) if (s.firstChild?.nodeType === 3) text += s.firstChild.data;
    const at = performance.now() / 1000;
    if (!letters.update(text, at) && share.get('typing').colour === 0 && !moving(share.get('typing'), letters, at)) return;
    measure();
    go();
  }
  const soon = () => { if (on()) queueMicrotask(typed); };
  share.whenApp(() => {
    new MutationObserver(changes => { if (on() && changes.some(c => ![...c.addedNodes, ...c.removedNodes].includes(canvas) && (c.target.nodeType === 3 ? c.target.parentElement : c.target)?.closest?.('[data-slate-editor], [class*="slateContainer_"]'))) typed(); })
      .observe(document.body, { subtree: true, childList: true, characterData: true });
    for (const e of ['resize', 'focus', 'blur']) addEventListener(e, soon);
    document.addEventListener('scroll', event => { if (on() && event.target.contains?.(box)) typed(); }, true);
    let was = '';
    share.live(() => { const now = JSON.stringify(share.get('typing')); if (now === was) return; was = now; if (on()) typed(); else lift(); });
  });
  share.style('letters', `
    .crepuscolo-letters { position: absolute; pointer-events: none; }
    [${HIDDEN}] [data-slate-string] { -webkit-text-fill-color: transparent; }`);
})(globalThis.crepuscolo ??= {});
