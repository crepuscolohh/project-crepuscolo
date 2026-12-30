// More for the messages on the screen: marks on them, what a click does, their media,
// and the links that aren't what they say.
(function (share) {
  'use strict';

  const { words, text, node, plugin, two, app } = share;
  const ui = share.ui;
  const set = (e, name, value) => { if (!e) return; if (value === null || value === false || value === undefined) { if (name in e.dataset) delete e.dataset[name]; } else if (e.dataset[name] !== String(value)) e.dataset[name] = value; };
  const mine = message => message.author.id === share.me()?.id;
  const stop = event => { event.preventDefault(); event.stopImmediatePropagation(); };

  // Marks on words: painted by the browser, so what's in the message isn't touched.
  const PAINTS = { yellow: ['#ffd84d', '#231c00'], green: ['#7ee08a', '#05210a'], blue: ['#7cc7ff', '#04182a'], red: ['#ff8d85', '#2b0508'] };
  const marks = new Map(); // message on the screen → its ranges
  /** The words of `root`, and `range(from, to)` over them. */
  function wordsOf(root) {
    const nodes = [];
    let all = '';
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let t = walk.nextNode(); t; t = walk.nextNode()) { nodes.push([all.length, t]); all += t.data; }
    const place = at => { let i = nodes.length - 1; while (i > 0 && nodes[i][0] > at) i--; return [nodes[i][1], at - nodes[i][0]]; };
    return { all, range(from, to) { const r = new Range(); r.setStart(...place(from)); const [n, at] = place(to - 1); r.setEnd(n, at + 1); return r; } };
  }
  const paint = (name, ranges) => { if (ranges.length) CSS.highlights.set(name, new Highlight(...ranges)); else CSS.highlights.delete(name); };
  let painting = false;
  function repaint() {
    if (painting) return;
    painting = true;
    queueMicrotask(() => {
      painting = false;
      const some = [], colours = new Map();
      for (const [li, m] of marks) {
        if (!li.isConnected) { marks.delete(li); continue; }
        some.push(...m.words);
        for (const [range, colour] of m.colours) { if (!colours.has(colour) && colours.size >= 80) continue; colours.set(colour, [...(colours.get(colour) ?? []), range]); }
      }
      paint('crepuscolo-words', some);
      const names = [...colours.keys()].map(c => [`crepuscolo-c${c.replace(/[^\w]/g, '-')}`, c]);
      for (const name of CSS.highlights.keys()) if (name.startsWith('crepuscolo-c') && !names.some(([n]) => n === name)) CSS.highlights.delete(name);
      for (const [name, colour] of names) paint(name, colours.get(colour));
      share.style('colours', names.map(([name, colour]) => `::highlight(${name}) { background-color: ${colour}; color: ${dark(colour) ? '#fff' : '#000'}; }`).join('\n'), true);
    });
  }
  function dark(colour) {
    const hex = /^#(.)(.)(.)$/.exec(colour);
    const [r, g, b] = hex ? hex.slice(1).map(c => parseInt(c + c, 16)) : colour.startsWith('#') ? [1, 3, 5].map(i => parseInt(colour.slice(i, i + 2), 16)) : colour.match(/\d+/g).map(Number);
    return r * 0.299 + g * 0.587 + b * 0.114 < 140;
  }
  const lookedFor = () => {
    const p = plugin('WordHighlight'), me = share.me();
    return p ? [...p.words.split('\n').map(w => w.trim()), ...(p.myName && me ? [me.globalName, me.username] : [])].filter(Boolean) : [];
  };
  share.live(() => { const p = plugin('WordHighlight'); const [back, ink] = PAINTS[p?.colour ?? 'yellow']; share.style('words', p ? `::highlight(crepuscolo-words) { background-color: ${back}; color: ${ink}; }` : '', true); });

  // Who is writing: words beside the name.
  const STAFF = 2n | 4n | 32n | 8192n | (1n << 40n);
  function staff(message, guild) {
    if (!guild || message.author.bot) return null;
    if (share.guild(guild)?.ownerId === message.author.id) return two('Owner', 'Proprietario');
    const roles = share.store('GuildRoleStore')?.getRolesSnapshot?.(guild) ?? {};
    const can = (share.store('GuildMemberStore')?.getMember(guild, message.author.id)?.roles ?? []).reduce((all, id) => all | BigInt(roles[id]?.permissions ?? 0), 0n);
    return can & 8n ? 'Admin' : can & STAFF ? 'Mod' : null;
  }
  const DAY = 24 * 3600e3;
  const opened = new Set(); // long messages somebody opened

  share.decorate(({ li, message, channelId, id }) => {
    const channel = share.channel(channelId), guild = channel?.guild_id;
    const body = li.querySelector(`#message-content-${id}`);
    let p;

    const young = (p = plugin('NewAccounts')) && !message.author.bot && !mine(message) && Date.now() - text.born(message.author.id) < p.days * DAY;
    const tags = [plugin('StaffTags') && staff(message, guild), young && two(`Account made ${words.span(Date.now() - text.born(message.author.id), 'en')} ago`, `Account nato ${words.span(Date.now() - text.born(message.author.id), 'it')} fa`)].filter(Boolean);
    const name = li.querySelector(`#message-username-${id}`);
    set(name, 'crepuscoloTag', tags.join(', ') || null);
    set(name, 'crepuscoloYoung', young ? '' : null);

    set(li, 'crepuscoloMine', mine(message) ? '' : null);
    p = plugin('HideSystemMessages');
    set(li, 'crepuscoloService', p && ((p.joins && message.type === 7) || (p.boosts && message.type >= 8 && message.type <= 11) || (p.pins && message.type === 6) || (p.threads && message.type === 18)) ? '' : null);

    // Colours and words
    const wanted = lookedFor(), codes = plugin('ColorCodes');
    if (body && (wanted.length || codes)) {
      const { all, range } = wordsOf(body);
      marks.set(li, { words: words.spots(all, wanted, plugin('WordHighlight')?.wholeWord).map(([a, b]) => range(a, b)), colours: codes ? words.colours(all).map(([a, b, colour]) => [range(a, b), colour]) : [] });
      repaint();
    } else if (marks.delete(li)) repaint();

    // Numbers beside the code
    for (const code of li.querySelectorAll('pre code')) {
      const n = plugin('CodeLines') ? code.textContent.replace(/\n$/, '').split('\n').length : 0;
      set(code, 'crepuscoloLines', n > 1 ? Array.from({ length: n }, (_, i) => i + 1).join('\n') : null);
    }

    // Long ones
    p = plugin('CollapseLong');
    const most = p ? p.lines * 22 : 0;
    const long = p && body && (message.content.length > 200 || message.content.includes('\n')) && body.scrollHeight > most + 66;
    set(body, 'crepuscoloLong', long ? (opened.has(id) ? 'open' : 'closed') : null);
    set(li.querySelector('[class*="contents_"]'), 'crepuscoloMore', long ? (opened.has(id) ? two('Close', 'Chiudi') : two('Show all', 'Mostra tutto')) : null);
    if (long) body.style.setProperty('--crepuscolo-lines', `${most}px`);

    if (fresh.has(id)) { fresh.delete(id); set(li, 'crepuscoloFresh', ''); setTimeout(() => set(li, 'crepuscoloFresh', null), 500); }
  });

  // Messages that just came, for the way they come in.
  const fresh = new Set(), going = new Set();
  share.before('MESSAGE_CREATE', ({ message, channelId, optimistic }) => {
    if (!plugin('SmoothMessages') || channelId !== share.here()) return;
    if (optimistic) going.add(message.nonce ?? message.id); else if (going.delete(message.nonce)) return;
    fresh.add(message.id);
    setTimeout(() => fresh.delete(message.id), 3000);
  });

  share.watch('[data-list-id="chat-messages"]', list => {
    const p = plugin('TimeGaps');
    let before = null;
    for (const li of list.querySelectorAll('li[id^="chat-messages-"]')) {
      const now = text.born(li.id.split('-').at(-1)), gap = before === null ? 0 : now - before;
      set(li, 'crepuscoloGap', p && gap >= p.hours * 3600e3 ? two(`${words.span(gap, 'en')} later`, `${words.span(gap, 'it')} dopo`) : null);
      before = now;
    }
  });

  share.live(() => {
    const tint = plugin('MyMessages'), gap = plugin('TimeGaps');
    share.style('reading', `
      [data-crepuscolo-service] { display: none !important; }
      [data-crepuscolo-tag]::after { content: attr(data-crepuscolo-tag); margin-inline-start: 6px; padding: 1px 6px; border-radius: 5px; background: rgb(204 47 61 / .32); color: #ffc2bd; font-size: .72rem; font-weight: 600; vertical-align: 1px; white-space: nowrap; }
      [data-crepuscolo-young]::after { background: rgb(240 177 50 / .24); color: #ffd98a; }
      .theme-light [data-crepuscolo-tag]::after { color: #8c1d27; }
      .theme-light [data-crepuscolo-young]::after { color: #6b4700; }
      ${gap ? '[data-crepuscolo-gap]::before { content: attr(data-crepuscolo-gap); display: block; margin: 14px 16px 6px; color: var(--text-muted); font-size: 12px; text-align: center; }' : ''}
      [data-crepuscolo-long=closed] { max-height: var(--crepuscolo-lines); overflow: hidden; -webkit-mask: linear-gradient(#000 calc(100% - 54px), transparent); }
      [data-crepuscolo-more]::after { content: attr(data-crepuscolo-more); display: block; width: fit-content; padding: 4px 0 2px; color: #ff8d85; font-size: 14px; font-weight: 600; cursor: pointer; }
      code[data-crepuscolo-lines] { position: relative; padding-inline-start: 3.4em !important; white-space: pre !important; overflow-x: auto; }
      code[data-crepuscolo-lines]::before { content: attr(data-crepuscolo-lines); position: absolute; inset-inline-start: 0; width: 2.5em; color: var(--text-muted); opacity: .7; text-align: end; white-space: pre; user-select: none; }
      ${plugin('AlwaysShowTimes') ? '[class*="timestampVisibleOnHover_"] { opacity: 1 !important; }' : ''}
      ${tint ? `[data-crepuscolo-mine] > [class*="message_"] { background: rgb(224 64 78 / ${tint.strength / 100}); }` : ''}
      ${plugin('SmoothMessages') ? '@media (prefers-reduced-motion: no-preference) { [data-crepuscolo-fresh] { animation: crepuscolo-in .28s cubic-bezier(.2, .8, .3, 1); } } @keyframes crepuscolo-in { from { opacity: 0; transform: translateY(14px); } }' : ''}
      .crepuscolo-zoom { position: fixed; inset: 0; z-index: 2147482000; display: grid; place-items: center; pointer-events: none; background: rgb(8 4 5 / .55); animation: crepuscolo-zoom .14s ease-out; }
      .crepuscolo-zoom img { max-width: 86vw; max-height: 86vh; border-radius: 8px; box-shadow: 0 18px 60px rgb(0 0 0 / .6); }
      @keyframes crepuscolo-zoom { from { opacity: 0; } }`);
  });

  addEventListener('click', event => {
    const body = event.button === 0 && 'crepuscoloMore' in (event.target.dataset ?? {}) && event.target.querySelector('[data-crepuscolo-long]');
    if (!body || event.clientY < body.getBoundingClientRect().bottom) return;
    const id = body.id.split('-').at(-1);
    if (!opened.delete(id)) opened.add(id);
    stop(event);
    share.redraw();
  }, true);

  // One reaction with one click.
  function favourite(p) {
    const own = /^<a?:(\w+):(\d{15,21})>$/.exec(p.emoji.trim());
    return own ? { id: own[2], name: own[1], animated: p.emoji.trim().startsWith('<a') } : { id: null, name: p.emoji.trim() || '👍', animated: false };
  }
  function react(event) {
    const p = plugin('QuickReaction');
    if (!p || (p.press === 'alt' ? event.type !== 'click' || !event.altKey || event.ctrlKey || event.shiftKey : event.type !== 'auxclick' || event.button !== 1) || event.target.closest('a[href]')) return;
    const at = share.messageAt(event.target);
    if (!at || share.isDeleted(at.id)) return;
    stop(event);
    const emoji = favourite(p);
    const had = at.message.reactions?.some(r => r.me && (emoji.id ? r.emoji.id === emoji.id : r.emoji.name === emoji.name));
    if (had) share.piece('takeReaction')?.({ channelId: at.channelId, messageId: at.id, emoji }); else share.piece('putReaction')?.(at.channelId, at.id, emoji);
  }
  for (const e of ['click', 'auxclick']) addEventListener(e, react, true);
  addEventListener('mousedown', event => { if (event.button === 1 && plugin('QuickReaction')?.press === 'middle' && !event.target.closest('a[href]') && share.messageAt(event.target)) event.preventDefault(); }, true);

  // The message's menu.
  share.menu('message', (pointed, item) => {
    const at = share.messageAt(pointed);
    if (!at) return [];
    const add = [], p = plugin('UnitConverter');
    const said = at.message.content ?? '';
    if (p && words.hasUnits(said, p.to)) add.push(item('units', two('Read the measures in mine', 'Leggi le misure nelle mie'), () => share.toast(words.units(said, p.to, share.lang() === 'it').join('\n'), { title: two('In your measures', 'Nelle tue misure'), ms: 12000 })));
    const files = at.message.attachments;
    if (plugin('SaveAllFiles') && files.length > 1) add.push(item('save-all', two(`Save all its files (${files.length})`, `Salva tutti i file (${files.length})`), () => saveAll(files)));
    return add;
  });
  async function saveAll(files) {
    const done = await share.ask('saveAll', files.map(f => ({ url: f.url, name: f.filename })));
    if (!done || done.saved === false) return;
    if (done.error) return share.toast(done.error, { title: two('They could not be saved', 'Non sono riuscito a salvarli'), kind: 'bad' });
    share.toast(done.failed ? two(`${done.count} saved, ${done.failed} not`, `${done.count} salvati, ${done.failed} no`) : two(`${done.count} files saved in ${done.folder}`, `${done.count} file salvati in ${done.folder}`), { kind: done.failed ? 'bad' : '' });
  }

  // Links and files that aren't what they seem, and those with a program of their own.
  const passed = new WeakSet();
  const inApp = url => {
    const p = plugin('OpenInApp');
    const song = p?.spotify && /^https:\/\/open\.spotify\.com\/(?:intl-\w+\/)?(track|album|artist|playlist|episode|show)\/(\w+)/.exec(url);
    if (song) return `spotify:${song[1]}:${song[2]}`;
    return p?.steam && /^https:\/\/(store\.steampowered|steamcommunity)\.com\//.test(url) ? `steam://openurl/${url}` : null;
  };
  const isFile = url => /^https:\/\/(cdn\.discordapp\.com|media\.discordapp\.net)\/(ephemeral-)?attachments\//.test(url);
  function doubt(a) {
    if (isFile(a.href)) {
      const name = decodeURIComponent(new URL(a.href).pathname.split('/').at(-1));
      if (!plugin('RiskyFiles') || !words.risky(name)) return null;
      return [two(`Download ${name}?`, `Scaricare ${name}?`), two('This kind of file can run on your computer and do anything on it. Open it only if you know who made it, not just who sent it: stolen accounts send files like this to all their friends.',
        'Un file così può partire sul tuo computer e farci qualsiasi cosa. Aprilo solo se sai chi l’ha fatto, non solo chi te l’ha mandato: gli account rubati mandano file così a tutti gli amici.'), two('Download it anyway', 'Scarica lo stesso')];
    }
    if (!plugin('LinkGuard') || !a.closest('[id^="message-content-"], [id^="message-accessories-"]')) return null;
    const t = words.trick(a.textContent, a.href);
    if (!t) return null;
    return [two('This link isn’t what it says', 'Questo link non è quello che dice'), t.kind === 'elsewhere' ? two(`It reads ${t.shown} but goes to ${t.real}.`, `C’è scritto ${t.shown} ma porta a ${t.real}.`)
      : t.like ? two(`It goes to ${t.real}, which only looks like ${t.like}. Sites like this steal accounts.`, `Porta a ${t.real}, che somiglia soltanto a ${t.like}. I siti così rubano gli account.`)
        : two(`It goes to ${t.real}, written with letters of other alphabets that can look like a site you know.`, `Porta a ${t.real}, scritto con lettere di altri alfabeti che possono imitare un sito che conosci.`), two('Open it anyway', 'Apri lo stesso')];
  }
  for (const e of ['click', 'auxclick']) {
    addEventListener(e, async event => {
      const a = event.target.closest?.('a[href]');
      if (!a || !event.isTrusted || passed.has(a) || (e === 'auxclick' && event.button !== 1) || !/^https?:/.test(a.href)) return;
      const why = share.quiet(doubt, a), own = inApp(a.href);
      if (!why && !own) return;
      stop(event);
      if (why && !await ui.sure(...why)) return;
      if (own) return void window.open(own, '_blank');
      passed.add(a);
      a.click();
      passed.delete(a);
    }, true);
  }

  // Videos and songs.
  const real = media => media && !(media.localName === 'video' && media.loop);
  addEventListener('play', event => {
    const media = event.target;
    if (!real(media)) return;
    if (plugin('OneAtATime')) for (const other of document.querySelectorAll('video, audio')) if (other !== media && !other.paused && real(other) && !other.srcObject) other.pause();
    const p = plugin('PlaybackSpeed');
    if (p && !media.srcObject && !media.dataset.crepuscoloSpeed && media.closest('[id^="message-accessories-"]')) media.playbackRate = Number(p.start);
  }, true);

  // The buttons that show on them, in a little bar of ours over the one under the mouse.
  const SPEEDS = [1, 1.25, 1.5, 1.75, 2, 0.75, 0.5];
  let over = null, away = 0;
  const speed = node('button', { type: 'button', onclick: event => {
    event.stopPropagation();
    const next = SPEEDS[(SPEEDS.indexOf(over.playbackRate) + 1) % SPEEDS.length];
    over.playbackRate = next;
    over.dataset.crepuscoloSpeed = next;
    tell();
  } });
  const small = node('button', { type: 'button', innerHTML: ui.ICONS.window, onclick: async event => {
    event.stopPropagation();
    if (document.pictureInPictureElement === over) return document.exitPictureInPicture();
    over.disablePictureInPicture = false;
    try { if (over.readyState === 0) { over.preload = 'auto'; over.load(); await new Promise((done, no) => { over.addEventListener('loadedmetadata', done, { once: true }); setTimeout(no, 8000); }); } await over.requestPictureInPicture(); over.play(); } catch { share.toast(two('This video can’t be put in a small window', 'Questo video non si può mettere in una finestrella')); }
  } });
  const bar = node('div', { className: 'crepuscolo-media' }, speed, small);
  share.style('media', `
    .crepuscolo-media { position: fixed; z-index: 2147481000; display: flex; gap: 2px; padding: 3px; border-radius: 8px; background: rgb(20 12 14 / .86); }
    .crepuscolo-media button { display: grid; place-items: center; min-width: 32px; height: 28px; padding: 0 6px; border-radius: 6px; background: none; color: #fff; font: 600 13px/1 var(--font-primary, sans-serif); font-variant-numeric: tabular-nums; }
    .crepuscolo-media button:hover { background: rgb(255 235 235 / .16); } .crepuscolo-media button[hidden] { display: none; }
    .crepuscolo-media svg { width: 18px; height: 18px; fill: none; stroke: currentcolor; stroke-width: 1.8; stroke-linejoin: round; }`);
  function tell() {
    speed.textContent = `${over.playbackRate.toLocaleString(share.locale())}×`;
    speed.title = two('Speed', 'Velocità');
    small.title = two('In a small window', 'In una finestrella');
    small.setAttribute('aria-label', small.title);
  }
  addEventListener('pointerover', event => {
    if (bar.contains(event.target)) return clearTimeout(away);
    const p = plugin('PlaybackSpeed'), q = plugin('PictureInPicture');
    const frame = (p || q) && event.target.closest?.('[id^="message-accessories-"] :is([class*="wrapperAudio_"], [class*="mosaicItem_"], [class*="embedVideo_"], [class*="embedMedia_"])');
    const media = frame && frame.querySelector('video, audio');
    if (!real(media) || (media.localName === 'audio' && !p)) { if (bar.isConnected) { clearTimeout(away); away = setTimeout(() => bar.remove(), 200); } return; }
    clearTimeout(away);
    if (over === media && bar.isConnected) return;
    over = media;
    speed.hidden = !p;
    small.hidden = !q || media.localName !== 'video';
    tell();
    document.body.append(bar);
    const r = frame.getBoundingClientRect(), song = media.localName === 'audio';
    bar.style.left = `${song ? r.right - bar.offsetWidth - 44 : r.left + 8}px`;
    bar.style.top = `${r.top + 8}px`;
  }, true);
  document.addEventListener('scroll', () => { bar.remove(); hideZoom(); }, true);

  // Large pictures under the mouse.
  let zoom = null, soon = 0, on = null, last = '';
  function hideZoom() { clearTimeout(soon); zoom?.remove(); zoom = null; on = null; }
  addEventListener('pointerover', event => {
    const p = plugin('HoverZoom');
    const img = p && event.target.closest?.('[id^="message-accessories-"]') && event.target.closest('[class*="imageWrapper_"], [class*="imageContainer_"], [class*="embedImage_"], [class*="embedThumbnail_"]')?.querySelector('img:not([class*="emoji"])');
    // A picture that slides under a mouse at rest isn't being pointed at.
    const moved = last !== (last = `${event.screenX} ${event.screenY}`);
    if (!img || !moved) return hideZoom();
    if (img === on) return;
    hideZoom();
    if (img.closest('[data-crepuscolo-cover]') && !img.closest('[data-crepuscolo-seen]')) return;
    on = img;
    soon = setTimeout(() => {
      const whole = img.closest('[class*="imageWrapper_"]')?.querySelector('a[class*="originalLink_"]')?.href ?? img.src;
      const url = new URL(whole);
      for (const k of ['width', 'height', 'format', 'quality']) url.searchParams.delete(k);
      zoom = node('div', { className: 'crepuscolo-zoom', 'aria-hidden': 'true' }, node('img', { src: url.href, alt: '' }));
      document.body.append(zoom);
    }, p.delay);
  }, true);
  for (const e of ['pointerdown', 'keydown', 'blur']) addEventListener(e, hideZoom, true);

  // Finding words on this page.
  let find = null;
  function openFind() {
    if (find) return find.field.focus();
    const host = document.createElement('crepuscolo-float'), root = host.attachShadow({ mode: 'closed' });
    ui.apart(host);
    let found = [], now = -1;
    const count = node('span', { className: 'soft', style: 'min-width: 58px; text-align: center; font-variant-numeric: tabular-nums' });
    const show = (step = 0) => {
      if (found.length) now = (now + step + found.length) % found.length;
      paint('crepuscolo-find', found);
      paint('crepuscolo-found', found.length ? [found[now]] : []);
      count.textContent = !field.value.trim() ? '' : found.length ? two(`${now + 1} of ${found.length}`, `${now + 1} di ${found.length}`) : two('none', 'niente');
      if (found.length) found[now].startContainer.parentElement?.scrollIntoView({ block: 'center' });
    };
    const look = () => {
      const what = field.value.trim();
      found = [];
      if (what) for (const body of document.querySelectorAll('[id^="message-content-"]')) { const { all, range } = wordsOf(body); for (const [a, b] of words.spots(all, [what], false)) found.push(range(a, b)); }
      now = found.length - 1; // the newest first
      show();
    };
    const field = node('input', { type: 'search', placeholder: two('Find on this page', 'Cerca in questa pagina'), 'aria-label': two('Find on this page', 'Cerca in questa pagina'), oninput: look });
    const box = node('div', { className: 'find', role: 'search' }, field, count, ui.icon('up', two('Before', 'Prima'), () => show(-1)), ui.icon('down', two('After', 'Dopo'), () => show(1)), ui.x(two('Close', 'Chiudi'), () => host.close()));
    host.close = () => { host.remove(); find = null; for (const n of ['crepuscolo-find', 'crepuscolo-found']) CSS.highlights.delete(n); share.composer('TEXTAREA_FOCUS'); };
    host.key = event => { if (event.key === 'Enter' || event.key === 'ArrowUp' || event.key === 'ArrowDown') { event.preventDefault(); show(event.key === 'ArrowDown' || (event.key === 'Enter' && event.shiftKey) ? 1 : -1); } };
    root.append(share.sheet(`${ui.SHEET}
      .find { position: fixed; z-index: 2147482500; display: flex; align-items: center; gap: 4px; padding: 6px; border-radius: 10px; background: #21171a; box-shadow: 0 0 0 1px rgb(255 235 235 / .08), 0 12px 34px rgb(0 0 0 / .5); }
      .find input { width: 230px; min-height: 34px; padding: 6px 10px; }`), box);
    document.body.append(host);
    const chat = document.querySelector('main[class*="chatContent_"]')?.getBoundingClientRect();
    box.style.top = `${(chat?.top ?? 80) + 12}px`;
    box.style.right = `${innerWidth - (chat?.right ?? innerWidth) + 24}px`;
    find = { host, field, look };
    field.focus();
  }
  share.openFind = openFind;
  share.style('find', '::highlight(crepuscolo-find) { background-color: rgb(255 141 133 / .38); } ::highlight(crepuscolo-found) { background-color: #ff7a6b; color: #1a0709; }');
  addEventListener('keydown', event => { if (event.ctrlKey && event.altKey && !event.shiftKey && event.code === 'KeyF' && plugin('FindHere') && share.here() && !ui.open.length) { stop(event); openFind(); } }, true);
  share.after('CHANNEL_SELECT', () => find?.host.close());
  share.live(() => { if (find && !plugin('FindHere')) find.host.close(); });
})(globalThis.crepuscolo ??= {});
