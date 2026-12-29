// Crepuscolo's settings: one page over Discord's.
(function (share) {
  'use strict';

  const SHEET = `
    dialog { width: min(560px, 100vw - 48px); max-height: min(720px, 100vh - 96px); margin: auto; padding: 0; border: 0; border-radius: 14px; overflow: hidden; background: #1d1517; color: #efe6e7; font: 400 15px/1.45 "gg sans", "Noto Sans", system-ui, sans-serif; box-shadow: 0 0 0 1px rgb(255 235 235 / .07), 0 24px 70px rgb(0 0 0 / .55); -webkit-app-region: no-drag; opacity: 0; transform: translateY(10px) scale(.985); transition: opacity .16s, transform .2s cubic-bezier(.2, .8, .2, 1), overlay .2s allow-discrete, display .2s allow-discrete; }
    dialog[open] { display: flex; flex-direction: column; opacity: 1; transform: none; }
    @starting-style { dialog[open] { opacity: 0; transform: translateY(10px) scale(.985); } }
    dialog::backdrop { background: rgb(8 4 5 / 0); transition: background-color .2s, overlay .2s allow-discrete, display .2s allow-discrete; }
    dialog[open]::backdrop { background: rgb(8 4 5 / .66); }
    @starting-style { dialog[open]::backdrop { background: rgb(8 4 5 / 0); } }
    header { display: flex; align-items: center; gap: 12px; padding: 20px 20px 14px 24px; }
    h1 { flex: 1; margin: 0; font-size: 21px; font-weight: 700; line-height: 1.2; color: #fffafa; }
    header svg.mark { width: 30px; height: 30px; }
    .body { overflow-y: auto; padding: 0 24px 22px; scrollbar-width: thin; scrollbar-color: #57454a transparent; }
    h2 { margin: 22px 0 2px; font-size: 14px; font-weight: 600; color: #ff8d85; }
    h2:first-child { margin-top: 4px; }
    label.row, .row { display: flex; align-items: center; gap: 20px; padding: 11px 0; }
    label.row { cursor: pointer; }
    .words { flex: 1; min-width: 0; }
    .name { font-weight: 600; font-size: 16px; color: #fffafa; }
    .about { color: #b3a3a5; font-size: 14px; text-wrap: pretty; }
    input[type=checkbox] { appearance: none; flex: none; position: relative; width: 42px; height: 24px; margin: 0; border-radius: 12px; background: #4a3a3e; cursor: pointer; transition: background-color .18s; }
    input[type=checkbox]::after { content: ""; position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 9px; background: #fff; transition: transform .2s cubic-bezier(.3, 1.4, .5, 1), width .15s; }
    input[type=checkbox]:checked { background: #cc2f3d; }
    input[type=checkbox]:checked::after { transform: translateX(18px); }
    label.row:active input[type=checkbox]::after { width: 22px; }
    label.row:active input[type=checkbox]:checked::after { transform: translateX(14px); }
    button { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; }
    button.x { display: grid; place-items: center; width: 32px; height: 32px; padding: 0; border-radius: 8px; color: #c9babc; transition: background-color .12s, color .12s; }
    button.x:hover { background: rgb(255 235 235 / .1); color: #fff; }
    button.x svg { width: 14px; height: 14px; fill: none; stroke: currentcolor; stroke-width: 1.8; stroke-linecap: round; }
    :focus-visible { outline: 2px solid #ff7a6b; outline-offset: 2px; }
    dialog:focus { outline: none; }
    ul { list-style: none; margin: 4px 0 0; padding: 0; }
    li { display: flex; align-items: center; gap: 12px; padding: 7px 0; }
    li b { flex: none; max-width: 40%; overflow: hidden; text-overflow: ellipsis; font-weight: 600; color: #ff8d85; }
    li span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #d8cacc; }
    form { display: flex; align-items: flex-start; gap: 8px; margin-top: 6px; }
    form input, form textarea { box-sizing: border-box; height: 40px; padding: 9px 12px; border: 1px solid rgb(255 235 235 / .1); border-radius: 8px; background: #130d0f; color: #efe6e7; font: inherit; line-height: 20px; }
    form input { width: 130px; }
    form textarea { flex: 1; min-width: 0; field-sizing: content; max-height: 140px; resize: none; }
    form :is(input, textarea):focus { outline: none; border-color: #ff7a6b; }
    form ::placeholder { color: #8d7c7f; }
    form button { height: 40px; padding: 0 16px; border-radius: 8px; background: #cc2f3d; color: #fff; font-weight: 600; transition: background-color .12s; }
    form button:hover { background: #b52835; }
    .version { margin-top: 20px; color: #8d7c7f; font-size: 13px; }
    @media (prefers-reduced-motion: reduce) { *, dialog, dialog::backdrop { transition: none !important; } }`;
  const MARK = '<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#5d0c14"/><path d="M7 18a9 9 0 0 1 18 0z" fill="#ff7a6b"/><path d="M5 21.5h22M9 25h14" stroke="#d33342" stroke-width="2" stroke-linecap="round" fill="none"/></svg>';
  const X = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="m2 2 10 10m0-10L2 12"/></svg>';

  const node = (tag, props = {}, ...children) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...children);
    return e;
  };

  /** `get()` gives the settings, `set(change)` saves some; `focus` is the focus mode's switch. */
  share.panel = ({ say, get, set, focus, version, canAutostart }) => {
    let host = null;

    function close() {
      const dialog = host?.root.querySelector('dialog');
      if (!dialog?.open) return;
      dialog.close();
      const old = host;
      host = null;
      setTimeout(() => old.remove(), 250);
    }

    function open() {
      if (host) return close();
      const words = say();
      host = document.createElement('crepuscolo-panel');
      const root = host.root = host.attachShadow({ mode: 'closed' });

      for (const e of ['focusin', 'mousedown', 'mouseup', 'click', 'contextmenu']) host.addEventListener(e, event => event.stopPropagation());

      const toggle = (key, on = get()[key], change = now => set({ [key]: now })) => {
        const box = node('input', { type: 'checkbox', checked: on, name: key });
        box.setAttribute('role', 'switch');
        box.addEventListener('change', () => change(box.checked));
        return node('label', { className: 'row' },
          node('div', { className: 'words' }, node('div', { className: 'name', textContent: words[key] }), node('div', { className: 'about', textContent: words[`${key}About`] })), box);
      };

      const list = node('ul');
      const draw = () => list.replaceChildren(...get().snippets.map(s => {
        const remove = node('button', { className: 'x', type: 'button', title: words.removeSnippet, innerHTML: X });
        remove.setAttribute('aria-label', `${words.removeSnippet} ;${s.name}`);
        remove.addEventListener('click', () => set({ snippets: get().snippets.filter(o => o.name !== s.name) }).then(draw));
        return node('li', {}, node('b', { textContent: `;${s.name}` }), node('span', { textContent: s.text }), remove);
      }));
      draw();
      const name = node('input', { placeholder: words.snippetName, maxLength: 32, required: true, pattern: '[\\p{L}\\p{N}_\\-]+', autocomplete: 'off', spellcheck: false });
      const text = node('textarea', { placeholder: words.snippetText, maxLength: 2000, required: true, rows: 1 });
      const add = node('form', {}, name, text, node('button', { textContent: words.addSnippet }));
      add.addEventListener('submit', event => {
        event.preventDefault();
        const mine = { name: name.value.trim().toLowerCase(), text: text.value };
        set({ snippets: [...get().snippets.filter(o => o.name !== mine.name), mine] }).then(() => { draw(); add.reset(); name.focus(); });
      });

      const x = node('button', { className: 'x', type: 'button', title: words.close, innerHTML: X });
      x.setAttribute('aria-label', words.close);
      x.addEventListener('click', close);
      const title = node('h1', { textContent: 'Crepuscolo', id: 'title' });
      const header = node('header', { innerHTML: MARK }, title, x);
      const body = node('div', { className: 'body' },
        node('h2', { textContent: words.look }), toggle('theme'), toggle('focus', focus.on(), now => { focus.set(now); }),
        node('h2', { textContent: words.chat }), toggle('cleanLinks'), toggle('hideTyping'),
        node('div', { className: 'row' }, node('div', { className: 'words' }, node('div', { className: 'name', textContent: words.snippets }), node('div', { className: 'about', textContent: words.snippetsAbout }))),
        add, list,
        node('h2', { textContent: words.calls }), toggle('callTimer'), toggle('soundsInVoice'),
        node('h2', { textContent: words.window }), toggle('closeToTray'), toggle('startHidden'), ...(canAutostart ? [toggle('autostart')] : []),
        node('div', { className: 'version', textContent: `${words.version} ${version}` }));
      const dialog = node('dialog', {}, header, body);
      dialog.setAttribute('aria-labelledby', 'title');
      dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
      dialog.addEventListener('pointerdown', event => { if (event.target === dialog) close(); });
      root.append(node('style', { textContent: SHEET }), dialog);
      document.body.append(host);
      dialog.tabIndex = -1;
      dialog.showModal();
      dialog.focus();
    }

    // What's typed here is ours. Discord would take Escape, and move the caret to the chat.
    for (const e of ['keydown', 'keypress', 'keyup', 'paste', 'copy', 'cut', 'beforeinput', 'input']) {
      addEventListener(e, event => {
        if (host === null) return;
        event.stopImmediatePropagation();
        if (event.target !== host) event.preventDefault();
        if (e === 'keydown' && event.key === 'Escape') { event.preventDefault(); close(); }
      }, true);
    }

    return { open, close };
  };
})(globalThis.crepuscolo ??= {});
