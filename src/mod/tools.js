// The Tools button in the window's bar: everything Crepuscolo adds, by name, in one menu.
// The bar shows only what you gave a star, and what is on and worth knowing about.
(function (share) {
  'use strict';

  const { node, plugin, two, app } = share;
  const ui = share.ui;
  const svg = ui.svg;

  const ICONS = {
    FakeDeafen: '<path d="M4 14v-2a8 8 0 0 1 13.5-5.8M20 12v2M4 14h3v6H5.5A1.5 1.5 0 0 1 4 18.5zm16 0h-3v6h1.5a1.5 1.5 0 0 0 1.5-1.5zM4 4l16 16"/>',
    SilentTyping: '<rect x="3" y="7" width="18" height="11" rx="2"/><path d="M7 11h.01M11 11h.01M15 11h.01M8 14.5h8M4 4l16 16"/>',
    SilentMessage: '<path d="M6 16v-5a6 6 0 0 1 10-4.5M18 11v5l1.5 2h-15M10 21h4M4 4l16 16"/>',
    StreamerMode: '<path d="M12 3.5 19 6v5.5c0 4.2-2.9 7.3-7 9-4.1-1.7-7-4.8-7-9V6z"/><path d="m9.2 12 2 2 3.8-4"/>',
    HideDms: '<path d="M4 5h16v11H9l-5 4zM9 10.5h6"/>',
    MuteSounds: '<path d="M5 10v4h3l5 4V6l-5 4zM17 10l4 4m0-4-4 4"/>',
    FocusMode: '<path d="M4 9V5h4m8 0h4v4m0 6v4h-4m-8 0H4v-4"/><circle cx="12" cy="12" r="2.5"/>',
    CompactChat: '<path d="M4 6h16M4 10h16M4 14h16M4 18h10"/>',
    AlwaysOnTop: '<path d="M9 4h6l-1 6 3 3v2H7v-2l3-3zM12 15v5"/>',
    Saved: '<path d="M7 4h10v16l-5-4-5 4z"/>',
    Snippets: '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
    Screenshot: '<path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    Export: '<path d="M12 4v11m-4-4 4 4 4-4M5 19h14"/>',
    MarkRead: '<path d="m4 12.5 4 4L17 7m-5 9 1 1 8-9"/>',
    VoiceLog: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
    Audio: '<path d="M6 5v5m0 4v5M12 5v2m0 4v8M18 5v8m0 4v2M4 12h4M10 9h4M16 15h4"/>',
    Presence: '<rect x="3" y="7" width="18" height="11" rx="4.5"/><path d="M8 10.5v4m-2-2h4M15.5 11.5h.01M17.5 13.5h.01"/>',
    Theme: '<path d="M12 4a8 8 0 1 0 0 16c1.5 0 2-.9 2-1.8 0-1.6-1-1.7-1-2.9 0-.9.8-1.5 1.8-1.5H17a3 3 0 0 0 3-3C20 7 16.4 4 12 4z"/><path d="M8 10.5h.01M12 8h.01M7.8 14.5h.01"/>',
    Accounts: '<circle cx="9" cy="9" r="3.2"/><path d="M3.5 19c.5-3.3 2.7-5 5.5-5s5 1.7 5.5 5M15.5 6.2a3 3 0 0 1 0 5.6M17.5 14.5c1.8.7 2.8 2.2 3 4.5"/>',
    TokenLogin: '<circle cx="8" cy="15.5" r="3.5"/><path d="M10.5 13 19 4.5M15.5 8l3 3"/>',
    Plugins: '<path d="M9 4v4M15 4v4M6 8h12v3a6 6 0 0 1-12 0zM12 17v3"/>',
    News: '<path d="M4 10v4h3l8 4V6L7 10zM18 9.5a4 4 0 0 1 0 5M8 14.5 9 19"/>',
    Settings: '<path d="M4 7h9m5 0h2M4 12h2m5 0h9M4 17h9m5 0h2"/><circle cx="15.5" cy="7" r="2.2"/><circle cx="8.5" cy="12" r="2.2"/><circle cx="15.5" cy="17" r="2.2"/>',
    Help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.7 9.5a2.4 2.4 0 1 1 3.4 2.2c-.8.4-1.1.9-1.1 1.8M12 16.5h.01"/>',
    Admin: '<path d="m4 8 4 3.5L12 5l4 6.5L20 8l-1.5 10h-13z"/>',
    Anonymous: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.6-3.7 3.3-5.5 7-5.5s6.4 1.8 7 5.5M4 4l16 16"/>',
    FindHere: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5M8 10.5h5"/>',
    GoToDate: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4m7-4v4M12 13v4m-2-2 2 2 2-2"/>',
    ChatStats: '<path d="M5 20V11m5 9V5m5 15v-7m5 7V9"/>',
    ChatLinks: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    Notepad: '<path d="M6 4h12v16H6zM9 8.5h6M9 12h6M9 15.5h3.5"/>',
    TimeSpent: '<path d="M7 4h10M7 20h10M8 4c0 5 8 5.5 8 8s-8 3-8 8M16 4c0 5-8 5.5-8 8s8 3 8 8"/>',
    back: '<path d="m14 6-6 6 6 6"/>',
  };
  const T = (id, en, it, enAbout, itAbout, more) => ({ id, name: () => two(en, it), about: () => two(enAbout, itAbout), ...more });
  const flip = id => () => share.setPlugin(id, { on: !share.get('plugins')[id].on });
  let onTop = false;
  const compact = () => share.store('UserSettingsProtoStore')?.settings?.textAndImages?.messageDisplayCompact?.value === true;

  const SWITCHES = [
    T('FakeDeafen', 'Fake deafen', 'Audio finto spento', 'Others see you muted and deafened; you still hear and speak', 'Gli altri ti vedono con microfono e audio spenti; tu senti e parli', { shows: true, on: () => plugin('FakeDeafen')?.active === true, run: () => share.fakeDeafen(!(plugin('FakeDeafen')?.active)) }),
    T('SilentTyping', 'Hide typing', 'Nascondi che scrivo', 'Nobody sees that you are typing', 'Nessuno vede che stai scrivendo', { on: () => plugin('SilentTyping') !== null, run: flip('SilentTyping') }),
    T('SilentMessage', 'Silent messages', 'Messaggi silenziosi', 'Your messages don’t send a notification', 'I tuoi messaggi non fanno partire notifiche', { shows: true, on: () => plugin('SilentMessageToggle')?.active === true, run: () => { const on = plugin('SilentMessageToggle')?.active; share.setPlugin('SilentMessageToggle', on ? { active: false } : { on: true, active: true }); } }),
    T('StreamerMode', 'Streamer mode', 'Modalità streamer', 'Hides personal details while you share your screen', 'Nasconde i dati personali mentre condividi lo schermo', { shows: true, on: () => share.streaming(), run: () => share.piece('streamer')?.setEnabled(!share.streaming()) }),
    T('HideDms', 'Hide direct messages', 'Nascondi i diretti', 'Takes your private chats off the screen', 'Toglie dallo schermo le tue chat private', { on: () => plugin('HideDMs') !== null, run: flip('HideDMs') }),
    T('MuteSounds', 'Mute app sounds', 'Suoni spenti', 'No notification sounds', 'Nessun suono di notifica', { on: () => share.store('NotificationSettingsStore')?.getDisableAllSounds() === true, run: () => { const off = share.store('NotificationSettingsStore').getDisableAllSounds(); share.piece('sounds')?.toggleDisableAllSounds(!off); } }),
    T('FocusMode', 'Focus mode', 'Modalità focus', 'Only the chat, no lists (F9)', 'Solo la chat, niente elenchi (F9)', { shows: true, closes: true, here: () => plugin('FocusMode') !== null, on: () => share.focused(), run: () => share.focus() }),
    T('CompactChat', 'Compact chat', 'Chat compatta', 'Tighter messages, more on the screen', 'Messaggi più stretti, più roba sullo schermo', { on: compact, run: () => { const on = !compact(); share.piece('account')?.updateAsync('textAndImages', t => { t.messageDisplayCompact = { value: on }; }, 0); } }),
    T('Anonymous', 'Blur names', 'Sfoca i nomi', 'Names and faces blurred, for a screenshot to share', 'Nomi e facce sfocati, per una schermata da condividere', { shows: true, here: () => plugin('AnonymousMode') !== null, on: () => plugin('AnonymousMode')?.active === true, run: () => { const p = plugin('AnonymousMode'); if (p) share.setPlugin('AnonymousMode', { active: !p.active }); } }),
    T('AlwaysOnTop', 'Always on top', 'Sempre in primo piano', 'Keeps this window above the others', 'Tiene questa finestra sopra le altre', { on: () => onTop, run: async () => { onTop = await share.ask('top', !onTop) === true; } }),
  ];
  const count = n => (n > 0 ? String(n) : '');
  const ACTIONS = [
    T('Saved', 'Saved messages', 'Messaggi salvati', 'Messages you saved for later', 'I messaggi che hai messo da parte', { detail: () => count(share.get('saved').length), run: () => page(share.panels.Saved) }),
    T('Snippets', 'Quick replies', 'Risposte rapide', 'Texts to use again: write ;name in a chat', 'Testi da riusare: scrivi ;nome in una chat', { here: () => plugin('QuickSnippets') !== null, detail: () => count(share.get('snippets').length), run: () => share.openSnippets() }),
    T('Screenshot', 'Screenshot to chat', 'Schermata in chat', 'A picture of the screen, ready to send here', 'Una foto dello schermo, pronta da inviare qui', { here: () => plugin('QuickScreenshot') !== null && share.here() !== null, run: () => share.screenshot() }),
    T('Export', 'Export this chat', 'Esporta questa chat', 'Saves these messages in a file', 'Salva questi messaggi in un file', { here: () => plugin('ChatExporter') !== null && share.here() !== null, run: () => page(share.panels.Export) }),
    T('MarkRead', 'Mark all as read', 'Segna tutto come letto', 'No more unread marks, anywhere', 'Via tutti gli avvisi di non letto', { here: () => plugin('ReadAllNotifications') !== null, run: () => share.markAllRead() }),
    T('VoiceLog', 'Voice log', 'Registro vocale', 'Who joined, left or moved', 'Chi è entrato, uscito o si è spostato', { here: () => plugin('VoiceLogs') !== null, detail: () => count(share.voiceLog.length), run: () => page(share.panels.VoiceLog) }),
    T('Audio', 'Audio and stream', 'Audio e diretta', 'Volumes, noise, push to talk, screen sharing', 'Volumi, rumore, premi per parlare, schermo', { shows: true, here: () => plugin('QuickAudioControls') !== null, on: () => share.myStream() !== null, detail: () => (share.myStream() ? two('Live', 'In diretta') : ''), run: () => page(share.panels.Audio) }),
    T('Presence', 'Custom presence', 'Attività personalizzata', 'Your own Playing or Listening', 'Un «Sta giocando a» scritto da te', { here: () => plugin('CustomRPC') !== null, detail: () => (share.get('presence').on ? two('On', 'Attiva') : ''), run: () => share.openPresence() }),
    T('FindHere', 'Find on this page', 'Cerca in questa pagina', 'Among the messages on the screen (Ctrl+Alt+F)', 'Tra i messaggi sullo schermo (Ctrl+Alt+F)', { here: () => plugin('FindHere') !== null && share.here() !== null, run: () => share.openFind() }),
    T('GoToDate', 'Go to a day', 'Vai a un giorno', 'Opens this chat at a day, or at its beginning', 'Apre questa chat a un giorno, o dall’inizio', { here: () => plugin('GoToDate') !== null && share.here() !== null, run: () => page(share.panels.GoToDate) }),
    T('ChatStats', 'Chat in numbers', 'Chat in numeri', 'Who writes most, when, with which emoji', 'Chi scrive di più, quando, con quali emoji', { here: () => plugin('ChatStats') !== null && share.here() !== null, run: () => page(share.panels.ChatStats) }),
    T('ChatLinks', 'Links and files', 'Link e file', 'What was linked or attached in this chat', 'Quello che è stato linkato o allegato in questa chat', { here: () => plugin('ChatLinks') !== null && share.here() !== null, run: () => page(share.panels.ChatLinks) }),
    T('Notepad', 'Notepad', 'Blocco note', 'A page of your own, always at hand', 'Una pagina tua, sempre a portata', { here: () => plugin('Notepad') !== null, run: () => page(share.panels.Notepad) }),
    T('TimeSpent', 'Time on Discord', 'Tempo su Discord', 'How long you used it each day', 'Quanto l’hai usato ogni giorno', { here: () => plugin('TimeSpent') !== null, detail: () => (share.spentToday() ? share.words.span(share.spentToday() * 60000, share.lang()) : ''), run: () => page(share.panels.TimeSpent) }),
    T('Theme', 'Theme', 'Tema', 'Change the colours', 'Cambia i colori', { run: () => page(share.panels.Theme) }),
  ];
  const APP = [
    T('Accounts', 'Accounts', 'Account', 'Go to another of your accounts', 'Passa a un altro tuo account', { detail: () => count(share.accounts().length), run: () => page(share.panels.Accounts) }),
    T('TokenLogin', 'Log in with a token', 'Accesso con token', 'Into an account of yours', 'In un tuo account', { out: true, here: () => plugin('TokenLogin') !== null, run: () => share.tokenLogin() }),
    T('Plugins', 'Plugins', 'Plugin', 'Turn them on and off', 'Accendili e spegnili', { detail: () => String(Object.values(share.get('plugins')).filter(p => p.on).length), run: () => page(share.panels.Plugins) }),
    T('Settings', 'Crepuscolo settings', 'Impostazioni di Crepuscolo', 'Everything there is to choose', 'Tutto quello che si può scegliere', { out: true, run: () => share.settings() }),
    T('News', 'What’s new', 'Novità', 'Versions of Crepuscolo and what they fixed', 'Le versioni di Crepuscolo e cosa hanno sistemato', { dot: () => share.newsUnread?.() === true, run: () => share.openNews() }),
    T('Help', 'Discord help', 'Aiuto di Discord', 'Opens Discord’s help centre', 'Apre il centro assistenza di Discord', { out: true, run: () => share.open('https://support.discord.com') }),
    T('Admin', 'Admin console', 'Console admin', 'Ctrl+Shift+A', 'Ctrl+Maiusc+A', { here: () => share.isAdmin?.() === true, run: () => share.openAdmin() }),
  ];
  const ALL = [...SWITCHES, ...ACTIONS, ...APP];
  share.TOOLS = ALL;
  const inside = () => Boolean(app.dispatcher) && Boolean(share.me());
  const here = t => (t.out === true || inside()) && (t.here === undefined || share.quiet(t.here) === true);
  const isOn = t => share.quiet(() => t.on?.()) === true;

  const CSS = `
    :host { position: static; }
    .bar { position: fixed; top: 0; right: 182px; z-index: 2147483000; display: flex; height: 32px; -webkit-app-region: no-drag; }
    .bar button { display: grid; place-items: center; width: 34px; height: 32px; color: var(--ink, #c9babc); transition: color .12s; }
    .bar button:hover { color: var(--ink-over, #fff); }
    .bar button[aria-pressed=true] { color: #ff7a6b; }
    .bar svg { width: 18px; height: 18px; }
    .pop { position: fixed; top: 38px; right: 10px; z-index: 2147483000; display: flex; flex-direction: column; width: min(var(--wide, 540px), 100vw - 20px); max-height: calc(100vh - 60px); overflow: hidden;
      border-radius: 12px; background: #21171a; box-shadow: 0 0 0 1px rgb(255 235 235 / .08), 0 18px 50px rgb(0 0 0 / .5); transform-origin: 85% 0; animation: open .16s cubic-bezier(.2, .8, .3, 1); }
    .pop:focus { outline: none; }
    @keyframes open { from { opacity: 0; transform: translateY(-6px) scale(.985); } }
    .inner { padding: 10px; overflow-y: auto; scrollbar-width: thin; scrollbar-color: #57454a transparent; }
    .columns { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 10px; align-items: start; }
    .columns + .columns { margin-top: 8px; padding-top: 8px; border-top: 1px solid rgb(255 235 235 / .07); }
    .tool { position: relative; display: flex; align-items: center; border-radius: 8px; transition: background-color .1s; }
    .tool:hover, .tool:focus-within { background: rgb(255 235 235 / .07); }
    .tool > .run { flex: 1; min-width: 0; display: flex; align-items: center; gap: 11px; height: 38px; padding: 0 0 0 10px; text-align: start; font-size: 15px; font-weight: 500; color: #fffafa; }
    .tool .run svg { flex: none; width: 19px; height: 19px; color: #c9babc; }
    .tool.on .run svg { color: #ff8d85; }
    .tool .label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .tool .soft { flex: none; font-variant-numeric: tabular-nums; }
    .tool .star { flex: none; width: 26px; height: 38px; display: grid; place-items: center; color: #8d7c7f; opacity: 0; }
    .tool .star svg { width: 15px; height: 15px; }
    .tool .star:hover { color: #fff; }
    .tool:hover .star, .star:focus-visible, .star[aria-pressed=true] { opacity: 1; }
    .star[aria-pressed=true] { color: #ff8d85; }
    .star[aria-pressed=true] svg { fill: currentcolor; }
    .knob { flex: none; position: relative; width: 32px; height: 19px; margin-inline-end: 10px; border-radius: 10px; background: #4a3a3e; transition: background-color .18s; }
    .knob::after { content: ""; position: absolute; top: 3px; left: 3px; width: 13px; height: 13px; border-radius: 7px; background: #fff; transition: transform .2s cubic-bezier(.3, 1.4, .5, 1); }
    .on .knob { background: #cc2f3d; }
    .on .knob::after { transform: translateX(13px); }
    .dot { flex: none; width: 8px; height: 8px; margin-inline-end: 10px; border-radius: 4px; background: #ff7a6b; }
    .end { margin-inline-end: 10px; }
    .top { display: flex; align-items: center; gap: 8px; padding: 10px 12px 2px 8px; }
    .top h1 { flex: 1; font-size: 17px; }
    .page { padding: 6px 16px 16px; }
    .fill { background: #cc2f3d; }
    .fill.none { background: #4a3a3e; }
    ${share.SWATCHES}`;

  let host = null, root, bar, pop = null, token = null, current = null;
  function mount() {
    if (host?.isConnected || !document.body) return;
    host ??= document.createElement('crepuscolo-tools');
    if (!root) {
      root = host.attachShadow({ mode: 'closed' });
      ui.apart(host);
      bar = node('div', { className: 'bar', role: 'toolbar', 'aria-label': 'Crepuscolo' });
      root.append(share.sheet(ui.SHEET + CSS), bar);
    }
    document.body.append(host);
    pins();
  }

  /** What the bar shows: what has a star, then what is on and changes what others see. */
  const barTools = () => {
    const pinned = share.get('pins').map(id => ALL.find(t => t.id === id)).filter(Boolean);
    return [...pinned, ...ALL.filter(t => t.shows && isOn(t) && !pinned.includes(t))].filter(here);
  };
  function pins() {
    if (!bar) return;
    const show = plugin('CustomTopBar') ? barTools() : [];
    const key = `${share.lang()} ${show.map(t => `${t.id}${isOn(t)}`).join()} ${share.newsUnread?.()}`;
    if (bar.dataset.key === key) return;
    bar.dataset.key = key;
    bar.replaceChildren(...show.map(t => node('button', { type: 'button', title: t.name(), 'aria-label': t.name(), 'aria-pressed': String(isOn(t)), innerHTML: svg(ICONS[t.id]), onclick: () => run(t) })));
    // As a rule, not on the page's root itself: Discord writes its own things there over ours.
    share.style('pins', show.length ? `:root { --crepuscolo-pins: ${show.length * 34}px; }` : '');
  }

  function shut() {
    if (!pop) return;
    pop.remove();
    pop = null; current = null;
    const at = ui.open.indexOf(token);
    if (at >= 0) ui.open.splice(at, 1);
    token = null;
  }
  function frame(wide, ...inner) {
    const scroll = pop && current === null ? 0 : pop?.querySelector('.inner')?.scrollTop ?? 0;
    const fresh = node('div', { className: 'pop', tabIndex: -1, role: 'dialog', 'aria-label': 'Crepuscolo' }, inner);
    fresh.style.setProperty('--wide', `${wide}px`);
    if (pop) { fresh.style.animation = 'none'; pop.replaceWith(fresh); } else root.append(fresh);
    pop = fresh;
    if (!token) { token = { host, close: shut }; ui.open.push(token); }
    fresh.focus({ preventScroll: true });
    return scroll;
  }

  function toolRow(t) {
    const pinned = share.get('pins').includes(t.id), on = isOn(t), detail = share.quiet(() => t.detail?.()) ?? '';
    const star = node('button', { className: 'star', type: 'button', 'aria-pressed': String(pinned), title: pinned ? two('Take off the bar', 'Togli dalla barra') : two('Keep in the bar', 'Tieni nella barra'), innerHTML: ui.ICONS.star,
      onclick: () => { const now = share.get('pins'); share.set({ pins: pinned ? now.filter(id => id !== t.id) : [...now, t.id].slice(0, 12) }); menu(); } });
    star.setAttribute('aria-label', star.title);
    return node('div', { className: `tool ${on ? 'on' : ''}` },
      node('button', { className: 'run', type: 'button', title: t.about(), 'data-tool': t.id, ...(SWITCHES.includes(t) && { role: 'switch', 'aria-checked': String(on) }), onclick: () => run(t) },
        node('span', { innerHTML: svg(ICONS[t.id]), style: 'display: contents' }), node('span', { className: 'label', textContent: t.name() }), detail && node('span', { className: 'soft', textContent: detail })),
      star, SWITCHES.includes(t) ? node('span', { className: 'knob' }) : share.quiet(() => t.dot?.()) ? node('span', { className: 'dot' }) : node('span', { style: 'width: 4px' }));
  }
  function menu() {
    const column = tools => node('div', {}, tools.filter(here).map(toolRow));
    const last = APP.filter(here), half = Math.ceil(last.length / 2);
    const switches = SWITCHES.filter(here), actions = ACTIONS.filter(here);
    const kept = pop?.querySelector('.inner')?.scrollTop ?? 0;
    frame(switches.length ? 560 : 480, node('div', { className: 'inner' }, switches.length > 0 && node('div', { className: 'columns' }, column(switches), column(actions)),
      node('div', { className: 'columns' }, column(last.slice(0, half)), column(last.slice(half)))));
    pop.querySelector('.inner').scrollTop = kept;
    current = 'menu';
  }
  async function run(t) {
    const stays = SWITCHES.includes(t) && !t.closes;
    if (!stays) shut();
    await share.quiet(t.run);
    if (stays && pop) { await share.wait(30); if (pop && current === 'menu') menu(); }
    pins();
  }
  // Ctrl+Alt and a number: the tools with a star.
  addEventListener('keydown', event => {
    const n = /^Digit([1-9])$/.exec(event.code)?.[1];
    if (!n || !event.ctrlKey || !event.altKey || event.shiftKey || event.metaKey || event.repeat || !plugin('ToolKeys') || !app.dispatcher) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const t = ALL.find(x => x.id === share.get('pins')[n - 1]);
    if (t && here(t)) run(t);
    else share.toast(t ? two(`${t.name()} can’t be used here`, `${t.name()} qui non si può usare`) : two(`There is no star number ${n}: give one to a tool in the Tools menu`, `Non c’è una stella numero ${n}: dalla a uno strumento nel menu`), { ms: 4000 });
  }, true);
  share.runTool = id => { const t = ALL.find(x => x.id === id); if (t && here(t)) run(t); };

  /** A page that hangs from the bar: `{title(), wide, fill(body, again)}`. */
  function page(p) {
    const draw = () => {
      const kept = current === p ? pop?.querySelector('.inner')?.scrollTop ?? 0 : 0;
      const body = node('div', { className: 'page' });
      const back = node('button', { className: 'x', type: 'button', title: two('All tools', 'Tutti gli strumenti'), 'aria-label': two('All tools', 'Tutti gli strumenti'), innerHTML: svg(ICONS.back), onclick: menu });
      share.quiet(p.fill, body, () => { if (current === p && body.isConnected) draw(); });
      frame(p.wide ?? 420, node('div', { className: 'top' }, back, node('h1', { textContent: p.title() })), node('div', { className: 'inner', style: 'padding: 0' }, body));
      pop.querySelector('.inner').scrollTop = kept;
      current = p;
      pop.querySelector('[autofocus]')?.focus();
    };
    draw();
  }
  share.showPage = page;
  share.shutTools = shut;

  // A press anywhere else puts it away.
  addEventListener('pointerdown', event => { if (pop && event.target !== host) shut(); }, true);

  share.button = () => {
    mount();
    if (pop) return shut();
    if (!plugin('CustomTopBar')) return share.settings();
    menu();
  };
  share.hear('panel', () => { mount(); shut(); share.settings(); });
  share.hear('tool', id => { mount(); share.runTool(id); });
  share.changed = () => { pins(); };
  share.live(() => { mount(); pins(); });
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', mount, { once: true }); else mount();
  setInterval(() => { mount(); pins(); }, 1000);
  share.whenApp(pins);
})(globalThis.crepuscolo ??= {});
