// What Crepuscolo's own windows are made of: notices, dialogs, rows with a switch. They
// live in closed shadow trees, so Discord's styles and Crepuscolo's never meet.
(function (share) {
  'use strict';

  const { node } = share;

  const SHEET = `
    :host { font: 400 15px/1.45 "gg sans", "Noto Sans", system-ui, sans-serif; color: #efe6e7; -webkit-app-region: no-drag; color-scheme: dark; }
    * { box-sizing: border-box; }
    button, input, textarea, select { font: inherit; color: inherit; }
    button { border: 0; background: none; padding: 0; cursor: pointer; }
    h1 { margin: 0; font-size: 21px; font-weight: 700; line-height: 1.2; color: #fffafa; }
    h2 { margin: 24px 0 2px; font-size: 14px; font-weight: 600; color: #ff8d85; }
    h2:first-child { margin-top: 0; }
    p { margin: 6px 0; color: #b3a3a5; font-size: 14px; text-wrap: pretty; }
    a { color: #ff8d85; }
    .row { display: flex; align-items: center; gap: 20px; padding: 11px 0; }
    label.row { cursor: pointer; }
    .words { flex: 1; min-width: 0; }
    .name { font-weight: 600; font-size: 16px; color: #fffafa; overflow-wrap: anywhere; }
    .about { color: #b3a3a5; font-size: 14px; text-wrap: pretty; overflow-wrap: anywhere; }
    input[type=checkbox] { appearance: none; flex: none; position: relative; width: 42px; height: 24px; margin: 0; border-radius: 12px; background: #4a3a3e; cursor: pointer; transition: background-color .18s; }
    input[type=checkbox]::after { content: ""; position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 9px; background: #fff; transition: transform .2s cubic-bezier(.3, 1.4, .5, 1); }
    input[type=checkbox]:checked { background: #cc2f3d; }
    input[type=checkbox]:checked::after { transform: translateX(18px); }
    input[type=checkbox]:disabled { opacity: .45; cursor: default; }
    :is(input:not([type=checkbox], [type=range], [type=color], [type=file]), textarea, select) { min-height: 40px; padding: 9px 12px; border: 1px solid rgb(255 235 235 / .1); border-radius: 8px; background: #130d0f; line-height: 20px; }
    :is(input, textarea, select):focus { outline: none; border-color: #ff7a6b; }
    ::placeholder { color: #8d7c7f; opacity: 1; }
    textarea { display: block; width: 100%; resize: vertical; field-sizing: content; min-height: 40px; max-height: 260px; }
    textarea.code { font: 13px/1.5 ui-monospace, "Noto Sans Mono", monospace; min-height: 120px; }
    input[type=range] { width: 100%; height: 20px; margin: 0; accent-color: #e0404e; cursor: pointer; }
    input[type=color] { width: 44px; height: 32px; padding: 0; border: 0; border-radius: 8px; background: none; cursor: pointer; }
    input[type=number] { width: 96px; }
    .field { display: grid; gap: 6px; padding: 9px 0; }
    .field > .name { font-size: 15px; }
    .button { height: 38px; padding: 0 16px; border-radius: 8px; background: #cc2f3d; color: #fff; font-weight: 600; white-space: nowrap; transition: background-color .12s; }
    .button:hover { background: #b52835; }
    .button.quiet { background: rgb(255 235 235 / .09); }
    .button.quiet:hover { background: rgb(255 235 235 / .16); }
    .button:disabled { opacity: .5; cursor: default; }
    .buttons { display: flex; flex-wrap: wrap; gap: 8px; padding: 8px 0; }
    .x { flex: none; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 8px; color: #c9babc; transition: background-color .12s, color .12s; }
    .x:hover { background: rgb(255 235 235 / .1); color: #fff; }
    .x[aria-pressed=true] { color: #ff8d85; }
    .x svg { width: 18px; height: 18px; }
    svg { fill: none; stroke: currentcolor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
    :focus-visible { outline: 2px solid #ff7a6b; outline-offset: 2px; }
    .scroll { overflow-y: auto; scrollbar-width: thin; scrollbar-color: #57454a transparent; }
    .list { list-style: none; margin: 4px 0 0; padding: 0; }
    .list > li { display: flex; align-items: center; gap: 12px; padding: 9px 0; }
    .grow { flex: 1; min-width: 0; }
    .cut { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .soft { color: #b3a3a5; font-size: 13px; }
    .empty { padding: 26px 0; text-align: center; color: #b3a3a5; }
    .strong { font-weight: 600; color: #fffafa; }
    pre { margin: 8px 0; padding: 12px 14px; border-radius: 8px; background: #130d0f; font: 13px/1.5 ui-monospace, "Noto Sans Mono", monospace; white-space: pre-wrap; overflow-wrap: anywhere; user-select: text; }
    .tag { padding: 1px 7px; border-radius: 6px; background: rgb(204 47 61 / .32); color: #ffc2bd; font-size: 12px; font-weight: 600; }
    @media (prefers-reduced-motion: reduce) { *, ::before, ::after { transition: none !important; animation: none !important; } }`;

  const DIALOG = `
    dialog { width: min(var(--wide, 560px), 100vw - 48px); max-height: min(var(--tall, 720px), 100vh - 80px); margin: auto; padding: 0; border: 0; border-radius: 14px; overflow: hidden; background: #1d1517; color: inherit; box-shadow: 0 0 0 1px rgb(255 235 235 / .07), 0 24px 70px rgb(0 0 0 / .55); opacity: 0; transform: translateY(10px) scale(.985); transition: opacity .16s, transform .2s cubic-bezier(.2, .8, .2, 1), overlay .2s allow-discrete, display .2s allow-discrete; }
    dialog[open] { display: flex; flex-direction: column; opacity: 1; transform: none; }
    @starting-style { dialog[open] { opacity: 0; transform: translateY(10px) scale(.985); } }
    dialog::backdrop { background: rgb(8 4 5 / 0); transition: background-color .2s, overlay .2s allow-discrete, display .2s allow-discrete; }
    dialog[open]::backdrop { background: rgb(8 4 5 / .66); }
    @starting-style { dialog[open]::backdrop { background: rgb(8 4 5 / 0); } }
    dialog:focus { outline: none; }
    header { display: flex; align-items: center; gap: 12px; padding: 20px 20px 14px 24px; }
    header h1 { flex: 1; min-width: 0; }
    .body { padding: 0 24px 22px; }
    footer { display: flex; justify-content: flex-end; gap: 8px; padding: 0 24px 20px; }`;

  const svg = (inner, box = 24) => `<svg viewBox="0 0 ${box} ${box}" aria-hidden="true">${inner}</svg>`;
  const ICONS = {
    x: svg('<path d="m6 6 12 12m0-12L6 18"/>'),
    star: svg('<path d="m12 4 2.5 5.2 5.7.8-4.1 4 1 5.6L12 17l-5.1 2.6 1-5.6-4.1-4 5.7-.8z"/>'),
    gear: svg('<path d="M4 7h9m5 0h2M4 12h2m5 0h9M4 17h9m5 0h2"/><circle cx="15.5" cy="7" r="2.2"/><circle cx="8.5" cy="12" r="2.2"/><circle cx="15.5" cy="17" r="2.2"/>'),
    trash: svg('<path d="M5 7h14M10 4h4M7 7l1 13h8l1-13M10.5 11v5m3-5v5"/>'),
    copy: svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4V6a2 2 0 0 1 2-2h9v1"/>'),
    down: svg('<path d="m7 10 5 5 5-5"/>'),
    go: svg('<path d="M5 12h13m-5-6 6 6-6 6"/>'),
    lock: svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
    up: svg('<path d="m7 14 5-5 5 5"/>'),
    window: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 12h6v4h-6z"/>'),
    bell: svg('<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4"/>'),
    bellOff: svg('<path d="M6 16v-5a6 6 0 0 1 10-4.5M18 11v5l1.5 2h-15M10 21h4M4 4l16 16"/>'),
  };

  const x = (label, click) => node('button', { className: 'x', type: 'button', title: label, 'aria-label': label, innerHTML: ICONS.x, onclick: click });
  const icon = (name, label, click, more = {}) => node('button', { className: 'x', type: 'button', title: label, 'aria-label': label, innerHTML: ICONS[name], onclick: click, ...more });
  const button = (label, click, kind = '') => node('button', { className: `button ${kind}`, type: 'button', textContent: label, onclick: click });

  // What is open over Discord and takes the keyboard, the last on top.
  const open = [];
  const OURS = new Set(['crepuscolo-tools', 'crepuscolo-float', 'crepuscolo-spotify']);
  const inside = event => OURS.has(event.target?.localName) || open.some(d => d.host === event.target);
  const TYPING = ['keydown', 'keypress', 'keyup', 'paste', 'copy', 'cut', 'beforeinput', 'input'];
  let catching = null;
  /** The next key pressed goes to `then`, whatever it is. */
  const nextKey = then => { catching = then; };
  // What's typed here is ours. Discord would take Escape, and move the caret to the chat.
  for (const e of TYPING) {
    addEventListener(e, event => {
      const mine = inside(event);
      if (open.length === 0 && !mine) return;
      if (mine && e === 'input') return; // for the field it's in; it stops at the edge of ours
      event.stopImmediatePropagation();
      if (!mine) event.preventDefault();
      if (e !== 'keydown') return;
      if (catching) { event.preventDefault(); const then = catching; catching = null; return then(event); }
      if (event.key === 'Escape') { event.preventDefault(); (open.at(-1) ?? event.target).close?.(); }
      else if (mine) (open.at(-1) ?? event.target).key?.(event);
    }, true);
  }
  /** Keep what happens on `host` from Discord's page around it. */
  const apart = host => { for (const e of ['focusin', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'wheel', 'pointerdown', 'pointerup', 'input', 'change', 'submit', 'dragstart']) host.addEventListener(e, event => event.stopPropagation()); };

  /** `fill(body, dialog)` puts things in it. */
  function dialog({ title, wide, tall, css = '', fill, foot, closed, key, plain }) {
    const host = document.createElement('crepuscolo-panel');
    const root = host.attachShadow({ mode: 'closed' });
    apart(host);
    const body = node('div', { className: 'body scroll' });
    const heading = node('h1', { textContent: title, id: 'title' });
    const box = node('dialog', { 'aria-labelledby': 'title', tabIndex: -1 }, plain ? body : [node('header', {}, heading, x(share.two('Close', 'Chiudi'), () => me.close())), body]);
    if (plain) { body.className = 'plain'; box.setAttribute('aria-label', title); box.removeAttribute('aria-labelledby'); }
    if (wide) box.style.setProperty('--wide', `${wide}px`);
    if (tall) box.style.setProperty('--tall', `${tall}px`);
    const me = {
      host, body, box, key,
      title: text => { heading.textContent = text; },
      close() {
        const at = open.indexOf(me);
        if (at < 0) return;
        open.splice(at, 1);
        box.close();
        setTimeout(() => host.remove(), 250);
        share.quiet(() => closed?.());
      },
    };
    if (foot) box.append(node('footer', {}, foot(me)));
    box.addEventListener('cancel', event => { event.preventDefault(); me.close(); });
    let began = false;
    box.addEventListener('pointerdown', event => { began = event.target === box; });
    box.addEventListener('click', event => { if (began && event.target === box) me.close(); });
    root.append(share.sheet(SHEET + DIALOG + css), box);
    share.quiet(fill, body, me);
    document.body.append(host);
    open.push(me);
    box.showModal();
    (body.querySelector('[autofocus]') ?? box).focus();
    return me;
  }

  const words = (name, about) => node('div', { className: 'words' }, node('div', { className: 'name', textContent: name }), about && node('div', { className: 'about', textContent: about }));
  const toggle = (name, about, on, change, more = {}) => {
    const box = node('input', { type: 'checkbox', checked: on, role: 'switch', onchange: () => change(box.checked), ...more });
    return node('label', { className: 'row' }, words(name, about), box);
  };
  const row = (name, about, ...controls) => node('div', { className: 'row' }, words(name, about), ...controls);
  const field = (name, about, control) => node('label', { className: 'field' }, node('span', { className: 'name', textContent: name }), about && node('span', { className: 'about', textContent: about }), control);
  /** Tells `change` once the person has stopped writing. */
  const later = (change, ms = 350) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => change(...a), ms); }; };
  const select = (options, value, change) => node('select', { onchange: e => change(e.target.value) }, options.map(([v, label]) => node('option', { value: v, textContent: label, selected: String(v) === String(value) })));
  const slider = (value, { min = 0, max = 100, step = 1, unit = '%', label }, change) => {
    const number = node('span', { className: 'soft', textContent: `${Math.round(value)}${unit}`, style: 'width: 52px; text-align: end; font-variant-numeric: tabular-nums' });
    const range = node('input', { type: 'range', min, max, step, value, 'aria-label': label, oninput: () => { number.textContent = `${Math.round(range.value)}${unit}`; change(Number(range.value)); } });
    return node('div', { style: 'display: flex; align-items: center; gap: 12px' }, range, number);
  };

  /** Ask before something that can't be undone. */
  const sure = (title, about, yes, kind = '') => new Promise(done => {
    let answer = false;
    dialog({ title, wide: 440, fill: body => body.append(node('p', { textContent: about })), closed: () => done(answer),
      foot: d => [button(share.two('Cancel', 'Annulla'), () => d.close(), 'quiet'), button(yes, () => { answer = true; d.close(); }, kind)] });
  });

  // Notices, at the bottom right.
  let pile = null;
  const PILE = `
    :host { position: fixed; inset: auto 16px 84px auto; margin: 0; padding: 0; border: 0; overflow: visible; background: none; z-index: 2147483001; display: grid; gap: 8px; width: min(360px, 100vw - 32px); pointer-events: none; }
    .toast { display: flex; align-items: flex-start; gap: 10px; padding: 12px 10px 12px 16px; border-radius: 10px; background: #2a1a1d; box-shadow: 0 0 0 1px rgb(255 235 235 / .08), 0 10px 30px rgb(0 0 0 / .45); pointer-events: auto; animation: in .22s cubic-bezier(.2, .8, .2, 1); transition: opacity .18s, transform .18s; }
    .toast.bad { background: #4a1219; }
    .toast .also { margin-top: 6px; color: #ffb4ae; font-size: 14px; font-weight: 600; }
    .toast.bad .about { color: #e8c9ca; }
    .toast .grow > div { white-space: pre-line; }
    .toast.gone { opacity: 0; transform: translateX(16px); }
    .toast.click { cursor: pointer; }
    .toast .x { width: 24px; height: 24px; margin: -1px 0 0; }
    .toast .x svg { width: 14px; height: 14px; }
    .toast .name { font-size: 15px; }
    @keyframes in { from { opacity: 0; transform: translateY(8px); } }`;
  share.toast = (text, { title, kind = '', click, more, closed, ms = 5000 } = {}) => {
    if (!pile?.host.isConnected) {
      const host = document.createElement('crepuscolo-notices');
      pile = { host, root: host.attachShadow({ mode: 'closed' }) };
      apart(host);
      pile.root.append(share.sheet(SHEET + PILE));
      host.popover = 'manual';
      document.body.append(host);
    }
    // Also over a dialog that is open: what was shown last is on top.
    if (pile.host.matches(':popover-open')) pile.host.hidePopover();
    pile.host.showPopover();
    const gone = () => { toast.classList.add('gone'); setTimeout(() => toast.remove(), 200); };
    const toast = node('div', { className: `toast ${kind} ${click ? 'click' : ''}`, role: 'status', onclick: event => { if (click && !event.target.closest('.x')) { gone(); closed?.(); click(); } } },
      node('div', { className: 'grow' }, title && node('div', { className: 'name', textContent: title }), node('div', { className: title ? 'about' : '', textContent: text }), more && node('button', { className: 'also', type: 'button', textContent: more[0], onclick: event => { event.stopPropagation(); more[1](); gone(); } })), x(share.two('Close', 'Chiudi'), () => { gone(); closed?.(); }));
    // The same thing said again takes the place of the first.
    toast.said = `${title ?? ''}\n${text}`;
    for (const old of pile.root.querySelectorAll('.toast')) if (old.said === toast.said) old.remove();
    pile.root.append(toast);
    // Four at most: the oldest goes.
    const all = pile.root.querySelectorAll('.toast:not(.gone)');
    if (all.length > 4) all[0].remove();
    let timer = setTimeout(gone, Math.min(ms, 2 ** 31 - 1));
    toast.addEventListener('mouseenter', () => clearTimeout(timer));
    toast.addEventListener('mouseleave', () => { timer = setTimeout(gone, ms > 60000 ? 2 ** 31 - 1 : 1500); });
  };

  share.ui = { SHEET, ICONS, nextKey, svg, x, icon, button, dialog, toggle, row, field, later, select, slider, sure, apart, words, open };
})(globalThis.crepuscolo ??= {});
