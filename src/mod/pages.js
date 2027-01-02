// Crepuscolo's settings: one window, a list of pages on the left. And the request log,
// which floats so you can use Discord meanwhile.
(function (share) {
  'use strict';

  const { node, put, plugin, two, app } = share;
  const ui = share.ui;

  const CSS = `
    .plain { display: grid; grid-template-columns: 212px minmax(0, 1fr); height: min(var(--tall), 100vh - 80px); min-height: 0; }
    nav { display: flex; flex-direction: column; gap: 2px; padding: 22px 12px 16px; background: #171012; overflow-y: auto; scrollbar-width: none; }
    nav .mark { display: flex; align-items: center; gap: 10px; margin: 0 8px 14px; font-size: 17px; font-weight: 700; color: #fffafa; }
    nav .mark svg { width: 26px; height: 26px; stroke-width: 2.4; }
    nav button { flex: none; height: 36px; padding: 0 12px; border-radius: 8px; text-align: start; font-size: 15px; font-weight: 500; color: #c9babc; transition: background-color .1s, color .1s; }
    nav button:hover { background: rgb(255 235 235 / .06); color: #fffafa; }
    nav button[aria-current=page] { background: rgb(204 47 61 / .28); color: #fff; }
    nav .soft { margin: auto 12px 0; padding-top: 16px; font-size: 12px; color: #8d7c7f; }
    .page { padding: 24px 28px 28px; min-width: 0; }
    .page > h1 { margin-bottom: 14px; padding-inline-end: 40px; }
    .close { position: absolute; top: 18px; right: 18px; z-index: 1; }
    .more { margin: 0 0 8px; padding: 4px 16px 8px; border-radius: 10px; background: #171012; }
    .more .row, .more .field { padding: 8px 0; }
    .more .name { font-size: 15px; }
    .plugin > .row { gap: 10px; }
    .plugin label.row { flex: 1; min-width: 0; }
    .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 0 14px; }
    .field > :is(input:not([type=color]), textarea, select) { width: 100%; }
    form { display: grid; grid-template-columns: 130px 1fr; gap: 8px; margin: 6px 0 14px; }
    form textarea, form .buttons { grid-column: 1 / -1; padding-block: 9px; }
    form .buttons { padding: 0; }
    .preview { display: block; width: 100%; height: 46px; margin: 4px 0 8px; border-radius: 10px; background: #130d0f; }
    .card { display: flex; align-items: center; gap: 14px; margin: 2px 0 12px; padding: 14px; border-radius: 12px; background: #171012; }
    .card img, .card i { width: 64px; height: 64px; border-radius: 10px; object-fit: cover; background: linear-gradient(140deg, #5d0c14, #ff7a6b); }
    .card div div { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0; }
    .chips button { height: 30px; padding: 0 12px; border-radius: 15px; background: rgb(255 235 235 / .07); font-size: 14px; font-weight: 500; color: #d8cacc; }
    .chips button:hover { background: rgb(255 235 235 / .13); }
    .chips button[aria-pressed=true] { background: #cc2f3d; color: #fff; }
    .news { padding: 14px 0; }
    .news + .news { border-top: 1px solid rgb(255 235 235 / .07); }
    .news h3 { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0 0 2px; font-size: 16px; font-weight: 600; color: #fffafa; }
    .news ul { margin: 6px 0; padding-inline-start: 20px; }
    .news li { margin: 3px 0; }
    .news p { color: #d8cacc; font-size: 15px; white-space: pre-line; }
    .tiles { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 12px 0; }
    .tile { padding: 12px 14px; border-radius: 10px; background: #171012; }
    .tile b { display: block; font-size: 22px; font-variant-numeric: tabular-nums; color: #fffafa; }
    .graph { display: block; width: 100%; height: 84px; margin-bottom: 10px; border-radius: 10px; background: #171012; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; font-variant-numeric: tabular-nums; }
    th { padding: 6px 0; font-size: 13px; font-weight: 600; text-align: start; color: #b3a3a5; }
    td { padding: 7px 0; border-top: 1px solid rgb(255 235 235 / .06); }
    :is(th, td):not(:first-child) { text-align: end; }
    @media (max-width: 720px) { .plain { grid-template-columns: 1fr; grid-template-rows: auto minmax(0, 1fr); } nav { flex-direction: row; padding: 10px; } nav :is(.mark, .soft) { display: none; } }
    ${share.SWATCHES}`;
  const MARK = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#5d0c14" stroke="none"/><path d="M7 18a9 9 0 0 1 18 0z" fill="#ff7a6b" stroke="none"/><path d="M5 21.5h22M9 25h14" stroke="#d33342"/></svg>';

  const heading = words => node('h2', { textContent: words });
  const set = key => value => share.set({ [key]: value });
  const setting = (key, name, about) => ui.toggle(name, about, share.get(key), set(key));
  const input = (value, change, more = {}) => { const e = node('input', { type: 'text', value, autocomplete: 'off', spellcheck: false, oninput: () => change(e.value), ...more }); return e; };

  // How it looks.
  function typingPreview() {
    const canvas = node('canvas', { className: 'preview' });
    const words = two('This is how your messages move', 'Così si muovono i tuoi messaggi');
    const letters = new share.typing.Letters();
    letters.update('', 0);
    let shown = '', next = 0;
    const draw = () => {
      if (!canvas.isConnected) return;
      requestAnimationFrame(draw);
      const now = performance.now() / 1000, by = devicePixelRatio, w = canvas.clientWidth;
      if (now > next) { shown = shown.length === words.length ? '' : words.slice(0, shown.length + 1); letters.update(shown, now); next = now + (shown.length === words.length ? 2 : 0.09); }
      if (canvas.width !== Math.round(w * by)) { canvas.width = Math.round(w * by); canvas.height = Math.round(46 * by); }
      const c = canvas.getContext('2d'), style = share.get('typing');
      c.setTransform(by, 0, 0, by, 0, 0);
      c.clearRect(0, 0, w, 46);
      c.font = '16px "gg sans", "Noto Sans", sans-serif';
      let x = 16;
      [...shown].forEach((letter, i) => {
        const p = share.typing.place(style, letters, i, now), width = c.measureText(letter).width;
        c.save();
        c.globalAlpha = p.alpha;
        c.fillStyle = share.typing.colour(style, x - 16, now) ?? '#efe6e7';
        c.translate(x + width / 2 + p.x, 28 + p.y);
        c.scale(p.scale, p.scale);
        c.fillText(letter, -width / 2, 0);
        c.restore();
        x += width;
      });
    };
    requestAnimationFrame(draw);
    return canvas;
  }
  function look(page, again) {
    const typing = share.get('typing');
    const type = change => { share.set({ typing: { ...share.get('typing'), ...change } }); };
    const link = input(/^https:/.test(share.get('themeName')) ? share.get('themeName') : '', () => {}, { type: 'url', placeholder: 'https://…/theme.css' });
    const wear = async from => {
      const done = await share.ask('theme', from);
      if (done?.error) return share.toast(two(`That theme could not be opened (${done.error})`, `Non sono riuscito ad aprire quel tema (${done.error})`), { kind: 'bad' });
      if (!done) return;
      // The same name with other rules in it is a change too.
      await share.set({ themeName: '' });
      await share.set({ themeName: done.name });
      again();
    };
    const css = node('textarea', { className: 'code', value: share.get('quickCss'), spellcheck: false, placeholder: '.messageContent { … }', 'aria-label': 'CSS', oninput: ui.later(() => share.set({ quickCss: css.value })) });
    put(page, ...share.themeGrid(again),
      heading(two('A theme somebody made', 'Un tema fatto da altri')),
      node('p', { textContent: two('A CSS file for Discord, as for BetterDiscord or Vencord. Use only ones you trust: a theme can hide things or draw others.', 'Un file CSS per Discord, come per BetterDiscord o Vencord. Usa solo quelli di cui ti fidi: un tema può nascondere cose o disegnarne altre.') }),
      share.get('themeName') && ui.row(two('In use', 'In uso'), share.get('themeName'), ui.button(two('Take off', 'Togli'), () => wear(null), 'quiet')),
      ui.field(two('Link', 'Link'), null, link),
      node('div', { className: 'buttons' }, ui.button(two('Use this link', 'Usa questo link'), () => wear(link.value)), ui.button(two('Choose a file…', 'Scegli un file…'), () => wear(undefined), 'quiet')),
      ui.field(two('Your own rules', 'Regole tue'), two('CSS laid over everything else, as you write it.', 'CSS che va sopra tutto il resto, mentre lo scrivi.'), css),
      heading(two('Letters as you type', 'Lettere mentre scrivi')), typingPreview(),
      node('div', { className: 'pair' },
        ui.field(two('Movement', 'Movimento'), null, ui.select([two('None', 'Nessuno'), two('Bounce', 'Rimbalzo'), two('Wave', 'Onda'), two('Ripple', 'Increspatura'), two('Shake', 'Tremolio'), two('Pop', 'Scoppio'), two('Drop', 'Caduta')].map((n, i) => [i, n]), typing.move, v => type({ move: Number(v) }))),
        ui.field(two('Colour', 'Colore'), null, ui.select([two('The theme’s', 'Quello del tema'), two('One colour', 'Un colore'), two('Gradient', 'Sfumatura'), two('Moving', 'In movimento')].map((n, i) => [i, n]), typing.colour, v => { type({ colour: Number(v) }); again(); })),
        typing.colour === 3 && ui.field(two('How it moves', 'Come si muove'), null, ui.select([two('Rainbow', 'Arcobaleno'), two('Flowing', 'Che scorre'), two('Pulse', 'Pulsazione')].map((n, i) => [i, n]), typing.flow, v => { type({ flow: Number(v) }); again(); }))),
      (typing.colour === 1 || typing.colour === 2 || (typing.colour === 3 && typing.flow > 0)) && node('div', { className: 'buttons' },
        node('input', { type: 'color', value: typing.a, 'aria-label': two('First colour', 'Primo colore'), oninput: event => type({ a: event.target.value }) }),
        typing.colour > 1 && node('input', { type: 'color', value: typing.b, 'aria-label': two('Second colour', 'Secondo colore'), oninput: event => type({ b: event.target.value }) })));
  }

  // The plugins.
  let sought = '', area = 'all';
  const opened = new Set();
  const NUMBER = (p, s) => { const e = node('input', { type: 'number', min: s.min, max: s.max, value: share.get('plugins')[p.id][s.key], onchange: () => { const v = Math.min(s.max, Math.max(s.min, Math.round(Number(e.value)) || s.min)); e.value = v; share.setPlugin(p.id, { [s.key]: v }); } }); return e; };
  function control(p, s) {
    const value = share.get('plugins')[p.id][s.key], change = v => share.setPlugin(p.id, { [s.key]: v });
    const name = share.say(s.name), about = share.say(s.about);
    if (s.kind === 'yes') return ui.toggle(name, about, value, change);
    if (s.kind === 'number') return ui.row(name, about, NUMBER(p, s));
    if (s.kind === 'choice') return ui.row(name, about, ui.select(s.options.map(([v, n]) => [v, share.say(n)]), value, change));
    if (s.kind === 'lines') { const e = node('textarea', { value, placeholder: s.hint, spellcheck: false, oninput: ui.later(() => change(e.value)) }); return ui.field(name, about, e); }
    const line = input(value, ui.later(change), { placeholder: s.hint });
    if (s.file) return ui.field(name, about, node('div', { style: 'display: flex; gap: 8px' }, line, ui.button(two('Choose a file', 'Scegli un file'), async event => {
      event.preventDefault();
      const got = await share.ask(s.file);
      if (got?.error) share.toast(two('Up to 25 MB', 'Fino a 25 MB'), { title: two('That file can’t be used', 'Quel file non si può usare'), kind: 'bad' });
      if (got?.link) { line.value = got.link; change(got.link); }
    }, 'quiet')));
    return ui.field(name, about, line);
  }
  function plugins(page) {
    const list = node('div'), chips = node('div', { className: 'chips' });
    const one = p => {
      const more = node('div', { className: 'more', hidden: !opened.has(p.id) });
      const fill = () => { if (more.childNodes.length === 0) more.append(...p.settings.map(s => control(p, s))); };
      if (opened.has(p.id)) fill();
      const gear = p.settings.length > 0 && ui.icon('gear', two(`Settings of ${share.say(p.name)}`, `Impostazioni di ${share.say(p.name)}`), () => { fill(); more.hidden = !more.hidden; gear.setAttribute('aria-expanded', String(!more.hidden)); more.hidden ? opened.delete(p.id) : opened.add(p.id); }, { 'aria-expanded': String(opened.has(p.id)) });
      return node('div', { className: 'plugin', 'data-plugin': p.id }, node('div', { className: 'row', style: 'padding: 0' }, ui.toggle(share.say(p.name), share.say(p.about), share.get('plugins')[p.id].on, on => share.setPlugin(p.id, { on })), gear), more);
    };
    const show = () => {
      const q = sought.trim().toLowerCase();
      const wanted = p => (q ? `${p.id} ${p.name.en} ${p.name.it} ${share.say(p.about)} ${p.settings.map(s => share.say(s.name)).join(' ')}`.toLowerCase().includes(q) : area === 'all' || (area === 'on' ? share.get('plugins')[p.id].on : p.area === area));
      const found = share.PLUGINS.filter(wanted);
      const nodes = [];
      for (const [id, name] of share.AREAS) {
        const here = found.filter(p => p.area === id);
        if (here.length) nodes.push(area !== id || q ? heading(share.say(name)) : '', ...here.map(one));
      }
      list.replaceChildren(...nodes);
      if (!found.length) list.append(node('p', { className: 'empty', textContent: two('No plugin like that', 'Nessun plugin così') }));
      chips.hidden = q !== '';
      chips.replaceChildren(...[['all', two('All', 'Tutti')], ['on', two('On', 'Accesi')], ...share.AREAS.map(([id, name]) => [id, share.say(name)])].map(([id, name]) => node('button', { type: 'button', textContent: name, 'aria-pressed': String(area === id), onclick: () => { area = id; show(); } })));
    };
    const search = input(sought, v => { sought = v; show(); }, { type: 'search', placeholder: two(`Search ${share.PLUGINS.length} plugins`, `Cerca tra ${share.PLUGINS.length} plugin`), autofocus: true, style: 'width: 100%' });
    put(page, search, chips, list);
    show();
  }

  // Quick replies.
  let draft = null;
  function snippets(page, again) {
    const mine = share.get('snippets'), d = draft ?? { name: '', title: '', text: '' };
    const name = input(d.name, () => {}, { placeholder: two('name', 'nome'), maxLength: 32, required: true, pattern: '[\\p{L}\\p{N}_\\-]+', 'aria-label': two('Name', 'Nome') });
    const title = input(d.title ?? '', () => {}, { placeholder: two('what it is (if you like)', 'cos’è (se vuoi)'), maxLength: 80, 'aria-label': two('Title', 'Titolo') });
    const text = node('textarea', { value: d.text, placeholder: two('the whole text', 'il testo intero'), maxLength: 2000, required: true, 'aria-label': two('Text', 'Testo') });
    const save = event => {
      event.preventDefault();
      const s = { name: name.value.trim().toLowerCase(), text: text.value, ...(title.value.trim() && { title: title.value.trim() }) };
      const before = share.get('snippets'), at = before.findIndex(o => o.name === (d.was ?? s.name));
      const others = before.filter(o => o.name !== s.name && o.name !== d.was);
      share.set({ snippets: at < 0 ? [...others, s] : others.toSpliced(at, 0, s) });
      draft = null;
      again();
    };
    put(page, node('p', { textContent: two('In a chat, write ;name and a space: the whole text takes its place.', 'In una chat scrivi ;nome e uno spazio: al suo posto arriva tutto il testo.') }),
      !plugin('QuickSnippets') && ui.toggle(two('Quick replies are off', 'Le risposte rapide sono spente'), null, false, on => { share.setPlugin('QuickSnippets', { on }); again(); }),
      node('form', { onsubmit: save }, name, title, text, node('div', { className: 'buttons' }, node('button', { className: 'button', textContent: d.was ? two('Save', 'Salva') : two('Add', 'Aggiungi') }), draft && ui.button(two('Cancel', 'Annulla'), () => { draft = null; again(); }, 'quiet'))),
      node('ul', { className: 'list' }, mine.map(s => node('li', {},
        node('div', { className: 'grow' }, node('div', {}, node('span', { className: 'strong', textContent: `;${s.name}` }), s.title && node('span', { className: 'soft', textContent: `  ${s.title}` })), node('div', { className: 'soft cut', textContent: s.text })),
        share.here() && ui.icon('go', two('Put it in the message box', 'Mettila nel messaggio'), () => { panel.close(); share.insert(s.text); }),
        ui.icon('copy', two('Copy', 'Copia'), () => share.copy(s.text)),
        ui.icon('gear', two('Change', 'Modifica'), () => { draft = { ...s, was: s.name }; again(); }),
        ui.icon('trash', two('Remove', 'Togli'), () => { share.set({ snippets: share.get('snippets').filter(o => o.name !== s.name) }); again(); })))));
    if (d.text && !d.name) name.setAttribute('autofocus', '');
  }

  // Calls.
  function voice(page, again) {
    const loud = share.PLUGINS.find(x => x.id === 'SoundsInVoice'), on = plugin('SoundsInVoice');
    const sounds = [
      ui.toggle(share.say(loud.name), share.say(loud.about), on !== null, v => { share.setPlugin('SoundsInVoice', { on: v }); again(); }),
      on && ui.field(two('How loud the sounds are', 'Quanto sono forti i suoni'), share.say(loud.settings[0].about), ui.slider(on.strength, { max: 600, label: share.say(loud.settings[0].name) }, ui.later(v => share.setPlugin('SoundsInVoice', { strength: Math.max(10, Math.round(v)) }), 120))),
    ];
    put(page, 
      ...sounds,
      ui.field(two('How loud you are', 'Quanto ti sentono forte'), two('Up to twice as loud as your microphone.', 'Fino al doppio del tuo microfono.'), ui.slider(share.get('micVolume'), { max: 200, label: two('Microphone volume', 'Volume del microfono') }, ui.later(v => share.set({ micVolume: Math.round(v) }), 120))),
      share.talkRow(again),
      node('p', { textContent: two('For the key to work, Discord has to be set to push to talk: the switch is in Tools, under “Audio and stream”.', 'Perché il tasto funzioni, Discord deve essere in «premi per parlare»: l’interruttore è negli Strumenti, in «Audio e diretta».') }));
  }

  // What your profile says you're doing.
  function presence(page, again) {
    const p = share.get('presence');
    const change = part => share.set({ presence: { ...share.get('presence'), ...part } });
    const card = node('div', { className: 'card' });
    const show = () => {
      const now = share.get('presence'), kind = share.presenceKinds.find(([v]) => v === now.type) ?? share.presenceKinds[0];
      const picture = /^https:\/\//.test(now.large.trim()) ? node('img', { src: now.large.trim(), alt: '' }) : node('i');
      card.replaceChildren(picture, node('div', { className: 'grow' }, node('div', { className: 'soft', textContent: two(kind[1], kind[2]) }), node('div', { className: 'strong', textContent: now.name || '…' }), node('div', { textContent: now.details }), node('div', { textContent: now.state })));
    };
    // Two fields filled in one after the other are saved together.
    let written = {};
    const saved = ui.later(() => { change(written); written = {}; show(); }, 500);
    const write = part => { Object.assign(written, part); saved(); };
    const words = (key, name, hint, about) => ui.field(name, about, input(p[key], v => write({ [key]: v }), { placeholder: hint, maxLength: 512 }));
    const count = (key, name) => ui.field(name, null, node('input', { type: 'number', min: 0, max: 999, value: p[key], oninput: event => write({ [key]: Math.max(0, Math.round(Number(event.target.value)) || 0) }) }));
    show();
    const local = ms => { const d = new Date(ms); return new Date(ms - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
    put(page, card,
      !plugin('CustomRPC') && ui.toggle(share.say(share.PLUGINS.find(x => x.id === 'CustomRPC').name), two('The plugin is off', 'Il plugin è spento'), false, on => { share.setPlugin('CustomRPC', { on }); again(); }),
      ui.toggle(two('Show it on my profile', 'Mostrala sul mio profilo'), null, p.on, on => change({ on })),
      node('div', { className: 'pair' },
        ui.field(two('Kind', 'Tipo'), null, ui.select(share.presenceKinds.map(([v, en, it]) => [v, two(en, it)]), p.type, v => { change({ type: Number(v) }); again(); })),
        words('name', two('Name', 'Nome'), 'Crepuscolo'), words('details', two('First line', 'Prima riga'), ''), words('state', two('Second line', 'Seconda riga'), '')),
      p.type === 1 && words('url', two('Address of the stream', 'Indirizzo della diretta'), 'https://twitch.tv/…', two('Twitch or YouTube, or Discord shows it as a game.', 'Twitch o YouTube, altrimenti Discord la mostra come un gioco.')),
      ui.field(two('Time', 'Tempo'), null, ui.select([['none', two('None', 'Nessuno')], ['now', two('Since Crepuscolo opened', 'Da quando hai aperto Crepuscolo')], ['since', two('Since a moment you choose', 'Da un momento che scegli')], ['clock', two('The time of day', 'L’ora del giorno')]], p.timer, v => { change({ timer: v, ...(v === 'since' && !p.since && { since: Date.now() }) }); again(); })),
      p.timer === 'since' && ui.field(two('Since', 'Da'), null, node('input', { type: 'datetime-local', value: local(p.since || Date.now()), onchange: event => { const at = Date.parse(event.target.value); if (at) change({ since: at }); } })),
      heading(two('Pictures', 'Immagini')),
      node('div', { className: 'pair' }, words('large', two('Large picture', 'Immagine grande'), 'https://…'), words('largeText', two('Its words', 'La sua scritta'), ''), words('small', two('Small picture', 'Immagine piccola'), 'https://…'), words('smallText', two('Its words', 'La sua scritta'), '')),
      heading(two('Buttons', 'Pulsanti')),
      node('div', { className: 'pair' }, words('button1', two('First button', 'Primo pulsante'), ''), words('link1', two('Where it goes', 'Dove porta'), 'https://…'), words('button2', two('Second button', 'Secondo pulsante'), ''), words('link2', two('Where it goes', 'Dove porta'), 'https://…')),
      node('p', { textContent: two('You don’t see your own buttons: Discord shows them only to others.', 'I tuoi pulsanti non li vedi: Discord li mostra solo agli altri.') }),
      heading(two('Group', 'Gruppo')),
      node('div', { className: 'pair' }, count('partyNow', two('People now', 'Persone adesso')), count('partyMost', two('At most', 'Al massimo'))),
      words('app', two('Application ID', 'ID applicazione'), '', two('Only if you have one of your own at discord.com/developers.', 'Solo se ne hai una tua su discord.com/developers.')),
      heading(two('Games', 'Giochi')),
      setting('games', two('Show the games you play', 'Mostra i giochi a cui giochi'), two('Games that tell Discord what you’re doing tell Crepuscolo too.', 'I giochi che dicono a Discord cosa stai facendo lo dicono anche a Crepuscolo.')));
  }

  // The program itself.
  function program(page) {
    const { facts } = share;
    put(page, 
      setting('closeToTray', two('Keep running when closed', 'Resta aperto quando chiudi'), two('Closing the window leaves Crepuscolo in the notification area.', 'Chiudendo la finestra, Crepuscolo resta nell’area di notifica.')),
      setting('startHidden', two('Start hidden', 'Avvia nascosto'), two('Open in the notification area, without the window.', 'Si apre nell’area di notifica, senza la finestra.')),
      facts.autostart && setting('autostart', two('Start with the computer', 'Avvia con il computer'), two('Open Crepuscolo when you log in.', 'Apre Crepuscolo quando accedi.')),
      ui.toggle(two('Scroll with the wheel pressed', 'Scorri con la rotella premuta'), two('Press the wheel and move the mouse. From the next start.', 'Premi la rotella e muovi il mouse. Dal prossimo avvio.'), share.get('autoscroll'), async on => {
        share.set({ autoscroll: on });
        if (await ui.sure(two('Restart Crepuscolo now?', 'Riavviare Crepuscolo adesso?'), two('It takes a few seconds. A call would end.', 'Ci mette qualche secondo. Una chiamata cadrebbe.'), two('Restart', 'Riavvia'))) share.ask('restart');
      }));
  }

  // Still being tried.
  function lab(page, again) {
    put(page, node('p', { textContent: two('Still being tried: they may change.', 'Ancora in prova: potrebbero cambiare.') }),
      setting('spamWarnings', two('Warn me before it looks like spam', 'Avvisami prima che sembri spam'), two('A notice when what you do in a short time is what Discord limits accounts for: many equal messages, friend requests, new chats.', 'Un avviso quando in poco tempo fai quello per cui Discord limita gli account: tanti messaggi uguali, richieste di amicizia, chat nuove.')),
      setting('spotify', two('Spotify player', 'Comandi di Spotify'), two('Above your name: what’s playing, pause, next, volume, playlists. Needs Spotify linked to Discord; commands need Premium.', 'Sopra il tuo nome: cosa stai ascoltando, pausa, avanti, volume, playlist. Serve Spotify collegato a Discord; i comandi richiedono Premium.')),
      ui.toggle(two('Request log', 'Registro delle richieste'), two('Lists every request to Discord as it happens. It stays in memory and closing Crepuscolo empties it.', 'Elenca ogni richiesta a Discord mentre succede. Resta in memoria e chiudendo Crepuscolo si svuota.'), share.get('requestLog'), on => { share.set({ requestLog: on }); again(); }),
      share.get('requestLog') && node('div', { className: 'buttons' }, ui.button(two('Open the log', 'Apri il registro'), () => { panel.close(); share.openRequests(); }, 'quiet')));
  }

  // What Crepuscolo itself uses.
  const past = { memory: [], cpu: [] };
  function programs(page) {
    const KINDS = { Browser: ['Crepuscolo', 'Crepuscolo'], Tab: ['Discord’s page', 'La pagina di Discord'], GPU: ['Graphics', 'Grafica'], Utility: ['Helper', 'Aiutante'], Zygote: ['Starts the others', 'Avvia gli altri'] };
    const tiles = node('div', { className: 'tiles' }), rows = node('tbody');
    const graphs = ['memory', 'cpu'].map(() => node('canvas', { className: 'graph' }));
    const mb = v => `${(v / 1048576).toFixed(v < 104857600 ? 1 : 0)} MB`;
    const tile = (value, words) => node('div', { className: 'tile' }, node('b', { textContent: value }), node('span', { className: 'soft', textContent: words }));
    const plot = (canvas, values, floor, words) => {
      const by = devicePixelRatio, w = canvas.clientWidth, h = 84, c = canvas.getContext('2d');
      canvas.width = w * by; canvas.height = h * by;
      c.scale(by, by);
      const top = Math.max(floor, ...values) * 1.15, at = i => [w - (values.length - 1 - i) * w / 59, h - 8 - values[i] / top * (h - 30)];
      c.beginPath();
      values.forEach((_, i) => c.lineTo(...at(i)));
      c.strokeStyle = '#ff7a6b'; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke();
      if (values.length > 1) { c.lineTo(w, h); c.lineTo(at(0)[0], h); c.fillStyle = 'rgb(255 122 107 / .14)'; c.fill(); }
      c.fillStyle = '#b3a3a5'; c.font = '13px "gg sans", sans-serif'; c.fillText(words, 12, 20);
    };
    const sample = async () => {
      const all = await share.ask('programs');
      if (!page.isConnected || !all) return;
      const memory = all.reduce((s, p) => s + p.memory, 0), cpu = all.reduce((s, p) => s + p.cpu, 0) / (navigator.hardwareConcurrency || 1);
      past.memory.push(memory / 1048576); past.cpu.push(cpu);
      for (const k of ['memory', 'cpu']) if (past[k].length > 60) past[k].shift();
      const long = Math.round((Date.now() - Math.min(...all.map(p => p.since))) / 60000);
      tiles.replaceChildren(tile(mb(memory), two('Memory', 'Memoria')), tile(`${cpu.toFixed(1)}%`, two('Processor', 'Processore')), tile(long < 60 ? `${long} min` : `${Math.floor(long / 60)} h ${long % 60} min`, two('Open for', 'Aperto da')));
      plot(graphs[0], past.memory, 200, two('Memory, last minute', 'Memoria, ultimo minuto'));
      plot(graphs[1], past.cpu, 5, two('Processor, last minute', 'Processore, ultimo minuto'));
      rows.replaceChildren(...all.sort((a, b) => b.memory - a.memory).map(p => node('tr', {}, node('td', { textContent: `${two(...(KINDS[p.type] ?? [p.type, p.type]))}${p.name && p.type === 'Utility' ? ` (${p.name})` : ''}` }), node('td', { textContent: p.pid }), node('td', { textContent: `${p.cpu.toFixed(1)}%` }), node('td', { textContent: mb(p.memory) }))));
    };
    const free = ui.button(two('Free some memory', 'Libera un po’ di memoria'), async () => {
      free.disabled = true;
      const got = await share.ask('free');
      free.disabled = false;
      share.toast(got > 0 ? two(`${got} MB given back`, `Restituiti ${got} MB`) : two('There was nothing to give back', 'Non c’era niente da restituire'));
    }, 'quiet');
    put(page, tiles, ...graphs, node('table', {}, node('thead', {}, node('tr', {}, [two('Program', 'Programma'), 'PID', two('Processor', 'Processore'), two('Memory', 'Memoria')].map(t => node('th', { textContent: t })))), rows), node('div', { className: 'buttons' }, free));
    const timer = setInterval(() => { if (page.isConnected) sample(); else clearInterval(timer); }, 1000);
    setTimeout(sample, 0);
  }

  const PAGES = [
    ['look', () => two('Look', 'Aspetto'), look], ['plugins', () => two('Plugins', 'Plugin'), plugins], ['snippets', () => two('Quick replies', 'Risposte rapide'), snippets], ['voice', () => two('Voice', 'Voce'), voice],
    ['presence', () => two('Activity', 'Attività'), presence], ['window', () => two('Window', 'Finestra'), program], ['lab', () => two('Being tried', 'In prova'), lab],
    ['programs', () => two('Memory and processor', 'Memoria e processore'), programs], ['news', () => two('What’s new', 'Novità'), (page, again) => share.newsPage(page, again)],
  ];
  // The login page has no Discord behind it.
  const OUTSIDE = new Set(['look', 'plugins', 'window', 'programs', 'news']);
  let panel = null, current = 'look';

  share.settings = (which = current) => {
    if (panel) { if (which === current) return panel.close(); return panel.go(which); }
    const inside = Boolean(app.dispatcher && share.me());
    const pages = PAGES.filter(([id]) => inside || OUTSIDE.has(id));
    const nav = node('nav', {}, node('div', { className: 'mark', innerHTML: MARK }, 'Crepuscolo'));
    let page = null;
    const shell = node('div', { className: 'scroll', style: 'position: relative' });
    const go = id => {
      const [, name, fill] = pages.find(([p]) => p === id) ?? pages[0];
      const same = current === id && page !== null, at = shell.scrollTop;
      current = id;
      const fresh = page = node('div', { className: 'page' }, node('h1', { textContent: name() }));
      const again = () => { if (page === fresh && fresh.isConnected) go(id); };
      for (const b of nav.querySelectorAll('button')) b.setAttribute('aria-current', b.dataset.page === id ? 'page' : 'false');
      shell.replaceChildren(fresh);
      share.quiet(fill, fresh, again);
      shell.scrollTop = same ? at : 0;
      fresh.querySelector('[autofocus]')?.focus();
    };
    nav.append(...pages.map(([id, name]) => node('button', { type: 'button', textContent: name(), 'data-page': id, onclick: () => go(id) })),
      node('div', { className: 'soft', textContent: `${two('Version', 'Versione')} ${share.version}` }));
    panel = ui.dialog({ title: two('Crepuscolo settings', 'Impostazioni di Crepuscolo'), wide: 900, tall: 680, css: CSS, plain: true, closed: () => { panel = null; draft = null; },
      fill: body => body.append(nav, shell, node('div', { className: 'close' }, ui.x(two('Close', 'Chiudi'), () => panel.close()))) });
    panel.go = go;
    go(pages.some(([id]) => id === which) ? which : pages[0][0]);
  };
  share.PAGE_CSS = CSS;
  share.openSnippets = text => { draft = text ? { name: '', title: '', text } : null; if (panel) panel.go('snippets'); else share.settings('snippets'); };
  share.openPresence = () => { if (panel) panel.go('presence'); else share.settings('presence'); };
  share.openNews = () => { if (panel) panel.go('news'); else share.settings('news'); };

  // Every request, as it happens.
  const FLOAT = `
    :host { position: fixed; inset: 90px 60px auto auto; z-index: 2147482999; display: flex; flex-direction: column; width: 720px; height: 440px; min-width: 460px; min-height: 240px; max-width: 100vw; max-height: 100vh; resize: both; overflow: hidden; border-radius: 12px; background: #1d1517; box-shadow: 0 0 0 1px rgb(255 235 235 / .08), 0 18px 50px rgb(0 0 0 / .5); }
    header { display: flex; align-items: center; gap: 8px; padding: 12px 12px 6px 18px; cursor: move; user-select: none; }
    header h1 { flex: 1; font-size: 17px; }
    .bars { display: block; width: calc(100% - 36px); height: 44px; margin: 4px 18px; }
    .tools { display: flex; align-items: center; gap: 14px; padding: 4px 18px 8px; font-size: 14px; }
    .tools input[type=search] { flex: 1; min-width: 0; min-height: 34px; padding: 6px 10px; }
    .tools label { display: flex; align-items: center; gap: 6px; }
    .sum { padding: 0 18px; font-size: 14px; color: #b3a3a5; }
    .sum b { color: #fffafa; font-variant-numeric: tabular-nums; }
    .log { flex: 1; padding: 0 12px 12px; }
    .r { display: grid; grid-template-columns: 74px 62px 44px minmax(0, 1fr) 66px 66px; gap: 6px; width: 100%; padding: 3px 6px; border-radius: 6px; text-align: start; font-size: 13px; font-variant-numeric: tabular-nums; }
    .r:hover { background: rgb(255 235 235 / .06); }
    .r > :nth-child(n + 5) { text-align: end; color: #b3a3a5; }
    .good { color: #57c785; } .warn { color: #f0b232; } .bad { color: #ff6b6b; }`;
  let float = null;
  share.openRequests = () => {
    if (float) return float.close();
    const host = document.createElement('crepuscolo-float');
    ui.apart(host);
    const root = host.attachShadow({ mode: 'closed' });
    const want = { text: '', api: true, media: false, until: null };
    const sum = node('div', { className: 'sum' }), bars = node('canvas', { className: 'bars' }), log = node('div', { className: 'log scroll' });
    const search = input('', v => { want.text = v.trim().toLowerCase(); draw(); }, { type: 'search', placeholder: two('Method, address or status', 'Metodo, indirizzo o stato') });
    const tick = (key, name) => node('label', {}, node('input', { type: 'checkbox', checked: want[key], onchange: event => { want[key] = event.target.checked; draw(); } }), name);
    const pause = ui.button(two('Pause', 'Pausa'), () => { want.until = want.until === null ? Date.now() : null; pause.textContent = want.until === null ? two('Pause', 'Pausa') : two('Go on', 'Riprendi'); draw(); }, 'quiet');
    const header = node('header', {}, node('h1', { textContent: two('Requests', 'Richieste') }), pause, ui.icon('trash', two('Empty', 'Svuota'), () => { share.requests.length = 0; draw(); }), ui.x(two('Close', 'Chiudi'), () => host.close()));
    const bytes = v => (!v ? '–' : v < 1024 ? `${v} B` : v < 1048576 ? `${(v / 1024).toFixed(1)} KB` : `${(v / 1048576).toFixed(1)} MB`);
    function draw() {
      const now = Date.now(), minute = share.requests.filter(r => now - r.at < 60000);
      const of = test => String(minute.filter(test).length);
      sum.replaceChildren(node('b', { textContent: of(r => r.api) }), ` ${two('to Discord', 'a Discord')}, `, node('b', { textContent: of(r => !r.api) }), ` ${two('pictures and media', 'immagini e media')}, `, node('b', { textContent: of(r => r.status === 429), className: minute.some(r => r.status === 429) ? 'bad' : '' }), ` ${two('refused as too many, in the last minute', 'rifiutate perché troppe, nell’ultimo minuto')}`);
      const by = devicePixelRatio, w = bars.clientWidth, c = bars.getContext('2d');
      bars.width = w * by; bars.height = 44 * by; c.scale(by, by);
      const second = Array.from({ length: 60 }, () => [0, 0]);
      for (const r of minute) second[59 - Math.floor((now - r.at) / 1000)]?.splice(r.api ? 0 : 1, 1, second[59 - Math.floor((now - r.at) / 1000)][r.api ? 0 : 1] + 1);
      const most = Math.max(5, ...second.map(([a, m]) => a + m));
      second.forEach(([a, m], i) => { const x = i * w / 60, u = 42 / most; c.fillStyle = 'rgb(255 235 235 / .22)'; c.fillRect(x, 44 - m * u, w / 60 - 1, m * u); c.fillStyle = '#ff7a6b'; c.fillRect(x, 44 - (a + m) * u, w / 60 - 1, a * u); });
      const rows = share.requests.filter(r => (want.until === null || r.at <= want.until) && (r.api ? want.api : want.media) && (!want.text || `${r.method} ${r.where} ${r.status}`.toLowerCase().includes(want.text))).slice(-300).reverse();
      log.replaceChildren(...rows.map(r => node('button', { className: 'r', type: 'button', title: two('Copy the address', 'Copia l’indirizzo'), onclick: () => share.copy(r.where) },
        node('span', { className: 'soft', textContent: new Date(r.at).toLocaleTimeString(share.locale()) }), node('span', { textContent: r.method }),
        node('span', { className: r.status === null ? 'bad' : r.status === 429 ? 'bad' : r.status >= 400 ? 'warn' : 'good', textContent: r.status === null ? 'ERR' : r.status || '–' }),
        node('span', { className: 'cut', textContent: r.where }), node('span', { textContent: `${r.ms} ms` }), node('span', { textContent: bytes(r.size) }))));
      if (!rows.length) log.append(node('p', { className: 'empty', textContent: share.requests.length ? two('Nothing like that', 'Niente così') : two('Requests show here as they are made.', 'Le richieste compaiono qui mentre partono.') }));
    }
    // Moved by its top.
    header.addEventListener('pointerdown', event => {
      if (event.target.closest('button')) return;
      const box = host.getBoundingClientRect(), dx = event.clientX - box.x, dy = event.clientY - box.y;
      header.setPointerCapture(event.pointerId);
      header.onpointermove = e => { host.style.inset = `${Math.max(32, Math.min(innerHeight - 60, e.clientY - dy))}px auto auto ${Math.max(60 - box.width, Math.min(innerWidth - 60, e.clientX - dx))}px`; };
      header.onpointerup = () => { header.onpointermove = null; };
    });
    let due = null;
    share.requestsChanged = () => { due ??= setTimeout(() => { due = null; if (want.until === null) draw(); }, 400); };
    const timer = setInterval(() => { if (want.until === null) draw(); }, 1000);
    host.close = () => { clearInterval(timer); share.requestsChanged = null; host.remove(); float = null; };
    root.append(share.sheet(ui.SHEET + FLOAT), header, sum, bars, node('div', { className: 'tools' }, search, tick('api', 'Discord'), tick('media', two('Pictures and media', 'Immagini e media'))), log);
    document.body.append(host);
    float = host;
    draw();
  };
  share.live(() => { if (float && !share.get('requestLog')) float.close(); });
  // Pictures and media go by without passing through any script.
  new PerformanceObserver(list => {
    if (!share.quiet(() => share.get('requestLog'))) return;
    for (const e of list.getEntries()) {
      if (['fetch', 'xmlhttprequest', 'beacon'].includes(e.initiatorType) || !/^https?:/.test(e.name)) continue;
      const u = new URL(e.name);
      share.requests.push({ at: Date.now(), method: 'GET', where: u.host + u.pathname, api: false, status: e.responseStatus || 0, ms: Math.round(e.duration), size: e.encodedBodySize || 0 });
    }
    if (share.requests.length > 2000) share.requests.splice(0, share.requests.length - 2000);
    share.requestsChanged?.();
  }).observe({ type: 'resource' });
})(globalThis.crepuscolo ??= {});
