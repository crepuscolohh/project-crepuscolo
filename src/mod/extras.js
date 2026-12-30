// What hangs from the Tools button, and the things still being tried out: the warning
// before Discord takes you for a robot, the log of requests, Spotify.
(function (share) {
  'use strict';

  const { text, node, put, plugin, two, app } = share;
  const ui = share.ui, panels = share.panels = {};
  const time = v => new Date(v).toLocaleTimeString(share.locale(), { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  // Audio and stream.
  const media = () => share.store('MediaEngineStore');
  let listening = false;
  const listen = on => { listening = on; share.quiet(() => app.voice.setLoopback('mic_test', on)); };
  let live = null;
  panels.Audio = { title: () => two('Audio and stream', 'Audio e diretta'), wide: 420, fill(body, again) {
    const m = media(), v = app.voice;
    if (!m) return;
    const heading = words => node('h2', { textContent: words });
    const talk = m.getMode() === 'PUSH_TO_TALK';
    put(body, 
      ui.field(two('What you hear', 'Quello che senti'), null, ui.slider(m.getOutputVolume(), { max: 200, label: two('Output volume', 'Volume in uscita') }, x => v.setOutputVolume(x))),
      ui.field(two('Your microphone', 'Il tuo microfono'), null, ui.slider(share.get('micVolume'), { max: 200, label: two('Microphone volume', 'Volume del microfono') }, ui.later(x => share.set({ micVolume: Math.round(x) }), 120))),
      ui.toggle(two('Listen to yourself', 'Ascoltati'), two('You hear your microphone, to check it', 'Senti il tuo microfono, per controllarlo'), listening, listen),
      heading(two('Your voice', 'La tua voce')),
      ui.toggle(two('Noise suppression', 'Soppressione del rumore'), null, m.getNoiseSuppression(), on => { v.setNoiseSuppression(on, {}); }),
      ui.toggle(two('Echo cancellation', 'Cancellazione dell’eco'), null, m.getEchoCancellation(), on => { v.setEchoCancellation(on, {}); }),
      ui.toggle(two('Automatic gain', 'Guadagno automatico'), null, m.getAutomaticGainControl(), on => { v.setAutomaticGainControl(on, {}); }),
      ui.toggle(two('Push to talk', 'Premi per parlare'), two('You are heard only while you hold a key', 'Ti sentono solo mentre tieni premuto un tasto'), talk, on => { v.setMode(on ? 'PUSH_TO_TALK' : 'VOICE_ACTIVITY', m.getModeOptions()); setTimeout(again, 60); }));
    if (talk) put(body, share.talkRow(again));
    put(body, heading(two('Screen', 'Schermo')));
    if (share.calling() === null) { put(body, node('p', { textContent: two('Join a voice channel to share your screen.', 'Entra in un canale vocale per condividere lo schermo.') })); return; }
    const mine = share.myStream();
    const line = node('p', { textContent: mine ? share.liveText() ?? two('Starting…', 'Sta partendo…') : two('You aren’t sharing anything.', 'Non stai condividendo niente.') });
    put(body, line, node('div', { className: 'buttons' }, mine ? ui.button(two('Stop sharing', 'Smetti di condividere'), () => { share.stopStream(); setTimeout(again, 400); })
      : ui.button(two('Share your screen', 'Condividi lo schermo'), () => { share.shutTools(); share.startStream(); })));
    clearInterval(live);
    if (mine) live = setInterval(() => { if (!line.isConnected) return clearInterval(live); if (!share.myStream()) return again(); line.textContent = share.liveText() ?? line.textContent; }, 1000);
  } };

  /** The key that lets you talk with any window in front. */
  share.talkRow = again => {
    const key = share.get('talkKey');
    const b = ui.button(key || two('Choose a key', 'Scegli un tasto'), () => {
      b.textContent = two('Press it now…', 'Premilo adesso…');
      const got = async event => {
        if (['Control', 'Shift', 'Alt', 'Meta'].includes(event.key)) return ui.nextKey(got);
        if (event.key === 'Escape') return again();
        const name = accelerator(event);
        if (name === null || await share.ask('talk', name) !== true) share.toast(two('That key can’t be used here', 'Quel tasto qui non si può usare'), { kind: 'bad' });
        again();
      };
      ui.nextKey(got);
    }, 'quiet');
    return ui.row(two('Key that works everywhere', 'Tasto che vale ovunque'), two('Also with a game in front. Held, you talk while it’s down; tapped, until the next tap.', 'Anche con un gioco davanti. Se lo tieni premuto parli finché è giù; se lo tocchi, fino al tocco dopo.'), key && ui.icon('x', two('Take the key off', 'Togli il tasto'), async () => { await share.ask('talk', ''); again(); }), b);
  };
  const NAMES = { ' ': 'Space', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', '+': 'Plus' };
  function accelerator(event) {
    const c = event.code;
    const key = /^Key([A-Z])$/.exec(c)?.[1] ?? /^Digit(\d)$/.exec(c)?.[1] ?? (/^F\d{1,2}$/.test(c) ? c : null) ?? (/^Numpad(\d)$/.test(c) ? `num${c.at(-1)}` : null)
      ?? NAMES[event.key] ?? (['Insert', 'Delete', 'Home', 'End', 'PageUp', 'PageDown', 'Tab'].includes(event.key) ? event.key : null) ?? (/^[-=[\];',./\\`]$/.test(event.key) ? event.key : null);
    if (key === null) return null;
    return [event.ctrlKey && 'Ctrl', event.altKey && 'Alt', event.shiftKey && 'Shift', event.metaKey && 'Super', key].filter(Boolean).join('+');
  }

  // Themes.
  share.SWATCHES = `.swatches { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; }
    .swatch { height: 44px; border-radius: 8px; box-shadow: inset 0 0 0 1px rgb(255 235 235 / .14); }
    .swatch[aria-pressed=true], .theme[aria-pressed=true] { outline: 2px solid #ff7a6b; outline-offset: 2px; }
    .themes { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-bottom: 14px; }
    .theme { display: grid; gap: 5px; justify-items: center; padding: 8px 2px; border-radius: 8px; font-size: 13px; }
    .theme:hover { background: rgb(255 235 235 / .07); }
    .theme i { width: 26px; height: 26px; border-radius: 13px; box-shadow: inset 0 0 0 1px rgb(255 235 235 / .25); }`;
  share.themeGrid = again => {
    const now = share.themeNow();
    const wear = id => { share.wear(id); setTimeout(again, 80); };
    return [node('div', { className: 'themes' }, share.THEMES.map(([id, en, it,, colour]) => node('button', { className: 'theme', type: 'button', 'aria-pressed': String(now === id), onclick: () => wear(id) }, node('i', { style: share.dye(`background: ${colour}`) }), two(en, it)))),
      node('div', { className: 'swatches' }, share.facts.gradients.map((g, i) => node('button', { className: 'swatch', type: 'button', title: g.name, 'aria-label': g.name, 'aria-pressed': String(now === `g${i}`), style: `background: ${g.css}`, onclick: () => wear(`g${i}`) })))];
  };
  panels.Theme = { title: () => two('Theme', 'Tema'), wide: 440, fill(body, again) {
    put(body, ...share.themeGrid(again), node('div', { className: 'buttons', style: 'padding-top: 14px' }, ui.button(two('Themes made by others, moving letters…', 'Temi fatti da altri, lettere animate…'), () => { share.shutTools(); share.settings('look'); }, 'quiet')));
  } };

  // Accounts.
  panels.Accounts = { title: () => 'Account', wide: 380, fill(body, again) {
    const all = share.accounts(), me = share.me();
    put(body, node('ul', { className: 'list' }, all.map(u => node('li', {},
      node('img', { src: u.avatar ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=64` : `https://cdn.discordapp.com/embed/avatars/${Number(BigInt(u.id) >> 22n) % 6}.png`, width: 34, height: 34, alt: '', style: 'border-radius: 17px' }),
      node('div', { className: 'grow' }, node('div', { className: 'strong cut', textContent: share.streaming() ? '…' : u.username }), node('div', { className: 'soft', textContent: u.id === me?.id ? two('You are here', 'Sei qui') : u.tokenStatus === 0 ? two('Needs to log in again', 'Deve rifare l’accesso') : '' })),
      u.id !== me?.id && ui.button(two('Go', 'Vai'), () => { share.shutTools(); share.switchTo(u.id); }, 'quiet'),
      u.id !== me?.id && ui.icon('trash', two('Remove from this computer', 'Togli da questo computer'), async () => {
        share.shutTools();
        if (await ui.sure(two(`Remove ${u.username}?`, `Togliere ${u.username}?`), two('Its login is forgotten on this computer. The account stays as it is.', 'Questo computer ne dimentica l’accesso. L’account resta com’è.'), two('Remove', 'Togli'))) { share.dispatch({ type: 'MULTI_ACCOUNT_REMOVE_ACCOUNT', userId: u.id }); share.showPage(panels.Accounts); }
      })))));
    if (all.length < 2) put(body, node('p', { textContent: two('Add another from Discord’s “Switch accounts”, at the bottom left.', 'Aggiungine un altro da «Cambia account» di Discord, in basso a sinistra.') }));
    if (plugin('TokenLogin')) put(body, node('div', { className: 'buttons' }, ui.button(two('Log in with a token', 'Entra con un token'), () => { share.shutTools(); share.tokenLogin(); }, 'quiet')));
    void again;
  } };

  // Plugins, quickly.
  let sought = '';
  panels.Plugins = { title: () => two('Plugins', 'Plugin'), wide: 440, fill(body) {
    const list = node('div');
    const show = () => {
      const q = sought.trim().toLowerCase();
      const found = share.PLUGINS.filter(p => !q || `${p.id} ${p.name.en} ${p.name.it} ${share.say(p.about)}`.toLowerCase().includes(q));
      list.replaceChildren(...found.map(p => ui.toggle(share.say(p.name), share.say(p.about), share.get('plugins')[p.id].on, on => share.setPlugin(p.id, { on }))));
      if (found.length === 0) list.append(node('p', { className: 'empty', textContent: two('No plugin like that', 'Nessun plugin così') }));
    };
    const search = node('input', { type: 'search', value: sought, placeholder: two(`Search ${share.PLUGINS.length} plugins`, `Cerca tra ${share.PLUGINS.length} plugin`), autofocus: true, style: 'width: 100%', oninput: () => { sought = search.value; show(); } });
    put(body, search, list, node('div', { className: 'buttons' }, ui.button(two('All their settings', 'Tutte le loro impostazioni'), () => { share.shutTools(); share.settings('plugins'); }, 'quiet')));
    show();
  } };

  // Saved messages.
  panels.Saved = { title: () => two('Saved messages', 'Messaggi salvati'), wide: 480, fill(body, again) {
    const saved = share.get('saved');
    if (saved.length === 0) put(body, node('p', { className: 'empty', textContent: two('Right-click a message and choose “Save message”. It stays on this computer.', 'Clic destro su un messaggio e scegli «Salva il messaggio». Resta in questo computer.') }));
    put(body, node('ul', { className: 'list' }, saved.map(s => node('li', { style: 'align-items: flex-start' },
      node('button', { className: 'grow', type: 'button', style: 'text-align: start', title: two('Go to the message', 'Vai al messaggio'), onclick: () => { share.shutTools(); share.goToMessage(s.channel, s.id); } },
        node('div', {}, node('span', { className: 'strong', textContent: s.author }), node('span', { className: 'soft', textContent: `  ${s.place}${s.time ? `, ${new Date(s.time).toLocaleDateString(share.locale(), { day: 'numeric', month: 'short' })}` : ''}` })),
        node('div', { textContent: s.text || two('(a picture or a file)', '(un’immagine o un file)'), style: 'display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere' })),
      s.text && ui.icon('copy', two('Copy text', 'Copia testo'), () => share.copy(s.text)),
      ui.icon('trash', two('Remove', 'Togli'), () => { share.set({ saved: share.get('saved').filter(x => x.id !== s.id) }); again(); })))));
  } };

  // Who came and went in voice.
  let logSought = '';
  share.voiceLine = e => (e.live === true ? two('is streaming', 'è in diretta') : e.live === false ? two('stopped streaming', 'ha finito la diretta')
    : !e.from ? two(`joined ${e.to}`, `è entrato in ${e.to}`) : !e.to ? two(`left ${e.from}`, `ha lasciato ${e.from}`) : two(`moved from ${e.from} to ${e.to}`, `si è spostato da ${e.from} a ${e.to}`));
  panels.VoiceLog = { title: () => two('Voice log', 'Registro vocale'), wide: 480, fill(body, again) {
    const list = node('ul', { className: 'list' });
    const found = () => share.voiceLog.filter(e => `${e.who} ${share.voiceLine(e)}`.toLowerCase().includes(logSought.trim().toLowerCase()));
    const show = () => {
      list.replaceChildren(...found().slice(0, 400).map(e => node('li', { style: 'padding: 5px 0' }, node('span', { className: 'soft', textContent: time(e.at), style: 'font-variant-numeric: tabular-nums' }), node('div', { className: 'grow' }, node('span', { className: 'strong', textContent: e.who }), ` ${share.voiceLine(e)}`))));
      if (list.children.length === 0) list.append(node('li', { className: 'empty', style: 'display: block', textContent: two('Nothing yet. It’s kept only while Crepuscolo is open.', 'Ancora niente. Resta solo finché Crepuscolo è aperto.') }));
    };
    const search = node('input', { type: 'search', value: logSought, placeholder: two('Search a name or a channel', 'Cerca un nome o un canale'), style: 'flex: 1', oninput: () => { logSought = search.value; show(); } });
    put(body, node('div', { style: 'display: flex; gap: 6px; align-items: center' }, search,
      ui.icon('copy', two('Copy', 'Copia'), () => share.copy(found().map(e => `[${time(e.at)}] ${e.who} ${share.voiceLine(e)}`).join('\n'))),
      ui.icon('trash', two('Empty', 'Svuota'), () => { share.voiceLog.length = 0; again(); })), list);
    show();
    share.voiceLogChanged = () => { if (list.isConnected) show(); };
  } };

  // This chat, in a file.
  let format = null;
  const loaded = () => share.store('MessageStore').getMessages(share.here())?.toArray?.() ?? [];
  panels.Export = { title: () => two('Export this chat', 'Esporta questa chat'), wide: 420, fill(body, again) {
    const p = plugin('ChatExporter'), channel = share.channel(share.here());
    format ??= p.defaultFormat;
    const line = node('p');
    const tell = () => { const n = loaded().length; line.textContent = two(`${n} messages are loaded. Only those are saved: load more to go further back.`, `Ci sono ${n} messaggi caricati. Si salvano solo quelli: caricane altri per andare più indietro.`); };
    tell();
    const older = ui.button(two('Load 100 more', 'Caricane altri 100'), async () => {
      older.disabled = true;
      const first = loaded()[0];
      if (first) await share.quiet(() => app.messages.fetchMessages({ channelId: channel.id, before: first.id, limit: 100 }));
      older.disabled = false;
      tell();
    }, 'quiet');
    const save = async () => {
      const rows = loaded().map(m => ({ author: share.nameOf(m.author, channel.guild_id), authorId: m.author.id, time: new Date(m.timestamp).toISOString(), content: m.content, files: (m.attachments ?? []).map(a => ({ name: a.filename, url: a.url })) }));
      const done = await share.ask('save', { name: `${share.channelName(channel)}-${new Date().toISOString().slice(0, 10)}.${format}`, text: text.exportChat(rows, format, { channel: share.channelName(channel), channelId: channel.id }) });
      if (done?.saved) { share.shutTools(); share.toast(two(`${rows.length} messages saved in ${done.file}`, `${rows.length} messaggi salvati in ${done.file}`)); }
      else if (done?.error) share.toast(two('The file could not be written', 'Non sono riuscito a scrivere il file'), { kind: 'bad' });
    };
    put(body, line, ui.field(two('Format', 'Formato'), null, ui.select([['md', 'Markdown (.md)'], ['html', two('Web page (.html)', 'Pagina web (.html)')], ['json', 'JSON (.json)']], format, v => { format = v; })), node('div', { className: 'buttons' }, ui.button(two('Save…', 'Salva…'), save), older));
    void again;
  } };

  // The screen, in the message box.
  share.screenshot = async () => {
    const channelId = share.here(), p = plugin('QuickScreenshot');
    if (!p || !channelId) return;
    await share.wait(220); // for the menu to be gone from it
    const bytes = await share.ask('screenshot', p.maxWidth) ?? await share.quiet(chosenScreen, p.maxWidth);
    if (!bytes) return share.toast(two('The screen could not be captured', 'Non sono riuscito a fotografare lo schermo'), { kind: 'bad' });
    const file = new File([bytes], `screenshot-${new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')}.png`, { type: 'image/png' });
    share.piece('uploads').addFiles({ files: [{ file, platform: 1, isThumbnail: false }], channelId, showLargeMessageDialog: false, draftType: 0 });
  };
  /** Where the system only shows a screen the person picks (Wayland). */
  async function chosenScreen(width) {
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
    const video = node('video', { srcObject: stream, muted: true });
    await video.play();
    await share.wait(150);
    const by = Math.min(1, width / video.videoWidth);
    const canvas = node('canvas', { width: Math.round(video.videoWidth * by), height: Math.round(video.videoHeight * by) });
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    stream.getTracks().forEach(t => t.stop());
    return new Uint8Array(await (await new Promise(done => canvas.toBlob(done, 'image/png'))).arrayBuffer());
  }

  // Every request to Discord and Spotify goes by here: for the log, while it's on, and to
  // notice what Discord would take for a robot. Only how things look from outside is kept.
  const requests = [];
  share.requests = requests;
  let connected = Date.now();
  share.after('CONNECTION_OPEN', () => { connected = Date.now(); });
  const watch = text.habits(Date.now, () => Date.now() - connected < 60000);
  const silenced = new Set();
  const API = /^https:\/\/(?:[\w-]+\.)?discord\.com\/api\/v\d+(\/[^?]*)|^\/api\/v\d+(\/[^?]*)/;
  const pathOf = url => API.exec(url)?.slice(1).find(Boolean) ?? null;
  /** One is about to go. */
  function leaving(method, url, body) {
    const path = pathOf(url);
    if (path === null || !share.get('spamWarnings')) return;
    let said = null;
    if (typeof body === 'string' && body.length < 100000) try { said = JSON.parse(body); } catch { /* not ours to read */ }
    noticed(watch(method, path, said));
  }
  const noticed = kind => { if (kind && !silenced.has(kind)) warn(kind); };
  /** One came back. */
  function passed(method, url, status, began, size) {
    const path = pathOf(url);
    if (share.get('requestLog')) {
      const { host, pathname } = new URL(url, location.href);
      requests.push({ at: Date.now(), method, where: path ?? `${host}${pathname}`, api: path !== null || host === 'api.spotify.com', status, ms: Math.round(performance.now() - began), size });
      if (requests.length > 2000) requests.shift();
      share.requestsChanged?.();
    }
    if (path !== null && status !== null && share.get('spamWarnings')) noticed(watch(method, path, null, status));
  }
  const WARN = {
    api: ['A lot of requests to Discord', 'Tante richieste a Discord', 'More than a person usually makes. Leave it alone for a minute.', 'Più di quante ne faccia di solito una persona. Lascialo stare un minuto.'],
    limited: ['Discord asks you to slow down', 'Discord ti chiede di rallentare', 'It has refused some requests already. Waiting is what makes it stop.', 'Ha già rifiutato qualche richiesta. Smette se aspetti.'],
    messages: ['You are writing very fast', 'Stai scrivendo molto in fretta', 'Many messages in a few seconds look like a robot’s.', 'Tanti messaggi in pochi secondi sembrano quelli di un robot.'],
    same: ['The same message again', 'Sempre lo stesso messaggio', 'The same text over and over is what Discord’s spam filter looks for.', 'Lo stesso testo più volte è quello che cerca il filtro antispam di Discord.'],
    invites: ['Many invites', 'Tanti inviti', 'Sending invites around gets accounts limited.', 'Mandare inviti in giro fa limitare gli account.'],
    mentions: ['Many people mentioned', 'Tante persone menzionate', 'Mentioning everyone more than once looks like spam.', 'Menzionare tutti più di una volta sembra spam.'],
    reactions: ['Many reactions', 'Tante reazioni', 'Slow down a little.', 'Vai un po’ più piano.'],
    deletes: ['Many messages deleted', 'Tanti messaggi eliminati', 'Deleting in a row looks like a program doing it.', 'Eliminarne tanti di fila sembra il lavoro di un programma.'],
    friends: ['Many friend requests', 'Tante richieste di amicizia', 'Discord limits accounts for this more than for anything else.', 'Discord limita gli account per questo più che per ogni altra cosa.'],
    dms: ['Many new private chats', 'Tante chat private nuove', 'Opening many to people you don’t know looks like spam.', 'Aprirne tante con chi non conosci sembra spam.'],
    joins: ['Many servers joined', 'Tanti server uno dopo l’altro', 'Wait a while before the next.', 'Aspetta un po’ prima del prossimo.'],
    creates: ['Many servers made', 'Tanti server creati', 'Wait a while before the next.', 'Aspetta un po’ prima del prossimo.'],
  };
  function warn(kind) {
    const w = WARN[kind];
    if (w) share.toast(two(w[2], w[3]), { title: two(w[0], w[1]), kind: 'bad', ms: 60000, more: [two('Not again today', 'Non dirmelo più oggi'), () => silenced.add(kind)] });
  }
  const { open: xhrOpen, send: xhrSend } = XMLHttpRequest.prototype;
  const asked = new WeakMap();
  XMLHttpRequest.prototype.open = function (method, url, ...more) { asked.set(this, [String(method).toUpperCase(), String(url)]); return xhrOpen.call(this, method, url, ...more); };
  XMLHttpRequest.prototype.send = function (body) {
    const [method, url] = asked.get(this) ?? [];
    if (method) {
      const began = performance.now();
      share.quiet(leaving, method, url, body);
      this.addEventListener('loadend', () => share.quiet(passed, method, url, this.status || null, began, Number(this.getResponseHeader('content-length')) || 0), { once: true });
    }
    return xhrSend.call(this, body);
  };
  const realFetch = window.fetch;
  window.fetch = async function (input, options) {
    const began = performance.now();
    const url = String(input?.url ?? input), method = (options?.method ?? input?.method ?? 'GET').toUpperCase();
    share.quiet(leaving, method, url, options?.body);
    try {
      const answer = await realFetch.apply(this, arguments);
      share.quiet(passed, method, url, answer.status, began, Number(answer.headers.get('content-length')) || 0);
      return answer;
    } catch (e) { share.quiet(passed, method, url, null, began, 0); throw e; }
  };

  // Spotify, above your name.
  const S = {
    play: '<path fill="currentColor" stroke="none" d="M8 5.2v13.6a1 1 0 0 0 1.5.9l11-6.8a1 1 0 0 0 0-1.7l-11-6.8A1 1 0 0 0 8 5.2z"/>', pause: '<path fill="currentColor" stroke="none" d="M6.5 5h3.5v14H6.5zM14 5h3.5v14H14z"/>',
    next: '<path fill="currentColor" stroke="none" d="M5 6v12l9-6zM16 6h2.5v12H16z"/>', back: '<path fill="currentColor" stroke="none" d="M19 6v12l-9-6zM5.5 6H8v12H5.5z"/>',
    shuffle: '<path d="M4 7h3l9 10h4M4 17h3l2.5-2.8M13.5 9.8 16 7h4m-2.5-2.5L20 7l-2.5 2.5m0 5L20 17l-2.5 2.5"/>', repeat: '<path d="M5 11V9a2 2 0 0 1 2-2h11m-2.5-2.5L18 7l-2.5 2.5M19 13v2a2 2 0 0 1-2 2H6m2.5 2.5L6 17l2.5-2.5"/>',
    lists: '<path d="M4 7h11M4 12h11M4 17h6M17 11v7"/><circle cx="15.5" cy="18" r="1.7"/>', volume: '<path d="M5 10v4h3l5 4V6l-5 4zM16.5 9.5a3.5 3.5 0 0 1 0 5"/>',
  };
  let now = null, since = 0, shuffle = false, repeat = 'off', volume = 50, box = null, lists = null, opened = '';
  share.after('SPOTIFY_PLAYER_STATE', state => {
    now = state.track ? { track: state.track, playing: state.isPlaying, position: state.position, account: state.accountId } : null;
    since = Date.now();
    if (state.device) volume = state.device.volume_percent ?? state.volumePercent ?? volume;
    draw();
  });
  const account = () => { const all = share.store('ConnectedAccountsStore')?.getAccounts() ?? []; return all.find(a => a.type === 'spotify' && a.id === now?.account) ?? all.find(a => a.type === 'spotify' && !a.revoked) ?? null; };
  let token = null;
  async function spotify(method, path, body, again = true) {
    const mine = account();
    if (!mine) throw new Error('no account');
    const active = share.store('SpotifyStore')?.getActiveSocketAndDevice()?.socket;
    token ??= (active?.accountId === mine.id ? active.accessToken : null) ?? mine.accessToken ?? null;
    if (token === null) token = (await app.rest.get({ url: `/users/@me/connections/spotify/${mine.id}/access-token` })).body.access_token;
    const answer = await fetch(`https://api.spotify.com/v1${path}`, { method, headers: { authorization: `Bearer ${token}`, ...(body && { 'content-type': 'application/json' }) }, body: body && JSON.stringify(body) });
    if (answer.status === 401 && again) { token = (await app.rest.get({ url: `/users/@me/connections/spotify/${mine.id}/access-token` })).body.access_token; return spotify(method, path, body, false); }
    if (!answer.ok) throw Object.assign(new Error('spotify'), { status: answer.status });
    return answer.status === 204 ? null : answer.json().catch(() => null);
  }
  async function command(method, path, body) {
    try { await spotify(method, path, body); } catch (e) {
      share.toast(e.status === 403 ? two('Spotify only lets Premium accounts be controlled', 'Spotify fa comandare solo gli account Premium') : e.status === 404 ? two('Open Spotify somewhere first', 'Prima apri Spotify da qualche parte') : two('Spotify didn’t answer', 'Spotify non ha risposto'), { kind: 'bad' });
    }
  }
  const at = () => (now ? Math.min(now.track.duration, now.position + (now.playing ? Date.now() - since : 0)) : 0);
  const clock = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
  const SPOTIFY = `:host { display: block; }
    .box { padding: 10px 10px 8px; border-bottom: 1px solid rgb(255 235 235 / .08); font-size: 13px; }
    .song { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .song img { width: 40px; height: 40px; border-radius: 6px; }
    .song .strong { font-size: 14px; }
    .line { display: flex; align-items: center; gap: 8px; margin-top: 4px; font-size: 12px; font-variant-numeric: tabular-nums; color: #b3a3a5; }
    .keys { display: flex; justify-content: center; gap: 2px; margin-top: 2px; }
    .keys .x[aria-pressed=true] { color: #1db954; }
    input[type=range] { accent-color: #1db954; height: 14px; }
    .more { max-height: 180px; margin-top: 6px; }
    .more button { display: block; width: 100%; padding: 6px 8px; border-radius: 6px; text-align: start; font-size: 14px; }
    .more button:hover { background: rgb(255 235 235 / .08); }`;
  const key = (name, label, click, on) => node('button', { className: 'x', type: 'button', title: label, 'aria-label': label, 'aria-pressed': on === undefined ? null : String(on), innerHTML: ui.svg(S[name]), onclick: click });
  function draw() {
    if (!share.get('spotify') || !app.dispatcher) { box?.host.remove(); return; }
    if (!box) {
      const host = document.createElement('crepuscolo-spotify');
      ui.apart(host);
      box = { host, root: host.attachShadow({ mode: 'closed' }), inner: node('div', { className: 'box' }) };
      box.root.append(share.sheet(ui.SHEET + SPOTIFY), box.inner);
    }
    const panel = document.querySelector('section[class*="panels_"]');
    if (panel && box.host.parentNode !== panel) panel.prepend(box.host);
    if (!now) {
      box.inner.replaceChildren(node('div', { className: 'song' }, node('div', { className: 'grow soft', textContent: account() ? two('Nothing is playing on Spotify', 'Su Spotify non c’è niente in riproduzione') : two('Link Spotify in Discord’s settings, under Connections', 'Collega Spotify nelle impostazioni di Discord, in Connessioni') }), account() && key('play', two('Play', 'Riproduci'), () => command('PUT', '/me/player/play'))));
      return;
    }
    const t = now.track;
    const seek = node('input', { type: 'range', min: 0, max: t.duration, value: at(), 'aria-label': two('Position', 'Posizione'), onchange: () => { now.position = Number(seek.value); since = Date.now(); command('PUT', `/me/player/seek?position_ms=${Math.round(seek.value)}`); } });
    const gone = node('span', { textContent: clock(at()) });
    box.tick = () => { if (box.root.activeElement !== seek || !seek.matches(':active')) seek.value = at(); gone.textContent = clock(at()); };
    const toggle = which => { opened = opened === which ? '' : which; if (opened === 'lists' && !lists) spotify('GET', '/me/playlists?limit=50').then(r => { lists = r?.items ?? []; draw(); }, () => { lists = []; draw(); }); draw(); };
    const image = t.album?.image?.url;
    box.inner.replaceChildren(
      node('div', { className: 'song' }, image && node('img', { src: image, alt: '' }), node('button', { className: 'grow', type: 'button', style: 'text-align: start', title: two('Open in Spotify', 'Apri in Spotify'), onclick: () => share.open(`https://open.spotify.com/track/${encodeURIComponent(t.id)}`) },
        node('div', { className: 'strong cut', textContent: t.name }), node('div', { className: 'soft cut', textContent: (t.artists ?? []).map(a => a.name).join(', ') }))),
      node('div', { className: 'line' }, gone, seek, node('span', { textContent: clock(t.duration) })),
      node('div', { className: 'keys' },
        key('shuffle', two('Shuffle', 'Casuale'), () => { shuffle = !shuffle; command('PUT', `/me/player/shuffle?state=${shuffle}`); draw(); }, shuffle),
        key('back', two('Previous', 'Precedente'), () => command('POST', '/me/player/previous')),
        now.playing ? key('pause', two('Pause', 'Pausa'), () => { now.position = at(); now.playing = false; since = Date.now(); draw(); command('PUT', '/me/player/pause'); }) : key('play', two('Play', 'Riproduci'), () => { now.playing = true; since = Date.now(); draw(); command('PUT', '/me/player/play'); }),
        key('next', two('Next', 'Successiva'), () => command('POST', '/me/player/next')),
        key('repeat', two(`Repeat: ${repeat}`, `Ripeti: ${{ off: 'no', context: 'tutto', track: 'questa' }[repeat]}`), () => { repeat = { off: 'context', context: 'track', track: 'off' }[repeat]; command('PUT', `/me/player/repeat?state=${repeat}`); draw(); }, repeat !== 'off'),
        key('volume', 'Volume', () => toggle('volume'), opened === 'volume'), key('lists', two('Playlists', 'Playlist'), () => toggle('lists'), opened === 'lists')),
      opened === 'volume' ? ui.slider(volume, { label: 'Volume' }, ui.later(v => { volume = Math.round(v); command('PUT', `/me/player/volume?volume_percent=${volume}`); }, 250)) : '',
      opened === 'lists' ? node('div', { className: 'more scroll' }, lists === null ? node('p', { textContent: two('Loading…', 'Carico…') }) : lists.length === 0 ? node('p', { textContent: two('No playlists', 'Nessuna playlist') }) : lists.map(l => node('button', { type: 'button', className: 'cut', textContent: l.name, onclick: () => command('PUT', '/me/player/play', { context_uri: l.uri }) }))) : '');
  }
  setInterval(() => { if (box?.host.isConnected && now?.playing) box.tick?.(); }, 1000);
  share.watch('section[class*="panels_"]', panel => { if (share.get('spotify') && box?.host.parentNode !== panel) draw(); });
  let had = null;
  share.live(() => { if (had !== share.get('spotify')) { had = share.get('spotify'); draw(); } });
  share.whenApp(draw);
})(globalThis.crepuscolo ??= {});
