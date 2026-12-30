// What's new in Crepuscolo; and, for the one account it was built for, the console that
// writes it. A feed is `{schema_version, broadcasts, bug_fixes, releases}`, as in the
// native Crepuscolo.
(function (share) {
  'use strict';

  const { node, put, plugin, two, app, text } = share;
  const ui = share.ui;
  const REPO = 'https://github.com/crepuscolohh/project-crepuscolo';
  const { SEVERITY, CATEGORIES } = text.feed;

  const own = () => ({ channel: '', reports: '', webhook: '', feedUrl: '', dismissed: [], audit: [], ...share.get('admin'), feed: text.feed.clean(share.get('admin').feed) });
  const keep = change => share.set({ admin: { ...share.get('admin'), ...change } });
  share.isAdmin = () => share.facts.admin !== null && share.me()?.id === share.facts.admin;

  // News. The versions come with the program, the rest from a feed.
  let log = null;
  const versions = async () => { log ??= text.feed.versions(await share.ask('news')); return log; };
  const versionId = share_version => share_version.split('.').reduce((sum, n) => sum * 1000 + Number(n), 0);
  const ids = () => { const { feed } = own(); return [versionId(share.version), ...feed.broadcasts, ...feed.bug_fixes, ...feed.releases].map(x => x.id ?? x); };
  share.newsUnread = () => { const seen = share.get('newsSeen'); return ids().some(id => !seen.includes(id)); };
  const seenAll = () => { if (share.newsUnread()) share.set({ newsSeen: [...new Set([...ids(), ...share.get('newsSeen')])].slice(0, 200) }); };

  async function sync(quietly) {
    const { feedUrl, feed } = own();
    if (!feedUrl) return;
    const got = await share.ask('feed', feedUrl);
    if (!got?.feed) { if (!quietly) share.toast(two(`The news could not be fetched (${got?.error})`, `Non sono riuscito a scaricare le novità (${got?.error})`), { kind: 'bad' }); return; }
    const added = text.feed.merge(feed, text.feed.clean(got.feed));
    if (added.count) await keep({ feed: added.feed });
    if (!quietly) share.toast(added.count ? two(`${added.count} new`, `${added.count} novità`) : two('Nothing new', 'Niente di nuovo'), { ms: 2500 });
  }

  // A notice from whoever makes Crepuscolo stays until it's closed.
  const shown = new Set();
  function banner() {
    const { feed, dismissed } = own();
    const b = feed.broadcasts.find(x => x.active && x.show_banner && !dismissed.includes(x.id) && !shown.has(x.id));
    if (!b) return;
    shown.add(b.id);
    share.toast(b.message, { title: b.title, kind: ['Warning', 'Critical'].includes(b.severity) ? 'bad' : '', ms: Infinity, click: share.openNews, closed: () => keep({ dismissed: [...own().dismissed, b.id].slice(-200) }) });
  }

  let filter = 'all', sought = '', category = '';
  const day = v => { const d = new Date(v); return Number.isNaN(d.getTime()) ? String(v ?? '') : d.toLocaleDateString(share.locale(), { day: 'numeric', month: 'long', year: 'numeric' }); };
  const files = list => list.length > 0 && node('ul', {}, list.map(f => node('li', {}, f.download_url ? node('a', { href: '#', textContent: f.filename, onclick: event => { event.preventDefault(); share.open(f.download_url); } }) : f.filename, ` ${text.feed.bytes(f.size_bytes)} `, node('button', { className: 'soft', type: 'button', title: two('Copy the SHA-256', 'Copia lo SHA-256'), textContent: `${f.sha256.slice(0, 16)}…`, onclick: () => share.copy(f.sha256) }))));
  share.newsPage = (page, again) => {
    const { feed, feedUrl, reports } = own();
    const list = node('div');
    const show = async () => {
      const mine = await versions();
      const items = [
        ...feed.broadcasts.map(b => ({ kind: 'notices', title: b.title, tag: two(...SEVERITY[b.severity]), when: b.created_at, body: [node('p', { textContent: b.message })], all: `${b.title} ${b.message}` })),
        ...mine.map(v => ({ kind: 'versions', title: `Crepuscolo Desktop ${v.version}`, tag: v.version === share.version ? two('Yours', 'La tua') : '', when: '', body: v.parts.map(p => (Array.isArray(p) ? node('ul', {}, p.map(l => node('li', { textContent: l.replaceAll('`', '') }))) : node('p', { textContent: p.replaceAll('`', '') }))), all: `${v.version} ${v.parts.flat().join(' ')}` })),
        ...feed.releases.map(r => ({ kind: 'versions', title: `${r.title || 'Crepuscolo'} ${r.version}`, tag: r.channel, when: r.created_at, all: `${r.title} ${r.version} ${r.notes}`, body: [node('p', { textContent: r.notes }), r.download_url && node('p', {}, node('a', { href: '#', textContent: r.download_url, onclick: event => { event.preventDefault(); share.open(r.download_url); } })), files(r.attachments)] })),
        ...feed.bug_fixes.map(b => ({ kind: 'fixes', category: b.category, title: b.title, tag: { Fixed: two('Fixed', 'Risolto'), InProgress: two('In progress', 'In corso'), Investigating: two('Being looked into', 'Lo stiamo guardando') }[b.status], when: `${b.version}, ${day(b.created_at)}`, all: `${b.title} ${b.description} ${b.component} ${b.version}`, pinned: b.pinned, body: [node('p', { textContent: b.description }), b.attachment && files([b.attachment])] })),
      ];
      const q = sought.trim().toLowerCase();
      const found = items.filter(i => (filter === 'all' || i.kind === filter) && (!category || filter !== 'fixes' || i.category === category) && (!q || i.all.toLowerCase().includes(q))).sort((a, b) => Number(b.pinned ?? false) - Number(a.pinned ?? false));
      list.replaceChildren(...found.map(i => node('div', { className: 'news' }, node('h3', {}, i.title, i.tag && node('span', { className: 'tag', textContent: i.tag }), i.when && node('span', { className: 'soft', textContent: day(i.when) })), ...i.body.filter(Boolean))));
      if (!found.length) list.append(node('p', { className: 'empty', textContent: two('Nothing here', 'Qui non c’è niente') }));
    };
    const chips = node('div', { className: 'chips' }, [['all', two('All', 'Tutto')], ['versions', two('Versions', 'Versioni')], ['fixes', two('Fixes', 'Correzioni')], ['notices', two('Notices', 'Avvisi')]].map(([id, name]) => node('button', { type: 'button', textContent: name, 'aria-pressed': String(filter === id), onclick: () => { filter = id; again(); } })));
    const search = node('input', { type: 'search', value: sought, placeholder: two('Search', 'Cerca'), style: 'width: 100%', oninput: () => { sought = search.value; show(); } });
    put(page, search, chips, filter === 'fixes' && ui.select([['', two('Every kind', 'Ogni tipo')], ...CATEGORIES.map(c => [c, c])], category, v => { category = v; show(); }) || '', list,
      node('div', { className: 'buttons' }, ui.button(two('Report a problem', 'Segnala un problema'), () => report(reports), 'quiet'),
        ui.button(two('Save as a file…', 'Salva in un file…'), async () => {
          const mine = await versions();
          const done = await share.ask('save', { name: `crepuscolo-${share.version}-changelog.md`, text: text.feed.changelog(mine, feed) });
          if (done?.saved) share.toast(two(`Saved in ${done.file}`, `Salvato in ${done.file}`));
        }, 'quiet'),
        feedUrl && ui.button(two('Look for news', 'Cerca novità'), async () => { await sync(false); again(); }, 'quiet'),
        ui.button(two('All versions on GitHub', 'Tutte le versioni su GitHub'), () => share.open(`${REPO}/releases`), 'quiet')));
    show();
    seenAll();
  };

  /** Something that doesn't work: what the person writes, and facts that say nothing about them. */
  function report(channel) {
    ui.dialog({ title: two('Report a problem', 'Segnala un problema'), wide: 560, fill(body, d) {
      const title = node('input', { type: 'text', maxLength: 120, autofocus: true }), what = node('textarea', { maxLength: 3000, style: 'min-height: 110px' });
      const facts = node('input', { type: 'checkbox', checked: true, role: 'switch' });
      const details = [`Crepuscolo Desktop ${share.version}`, `${share.platform}${share.platform === 'linux' ? (share.facts.x11 ? ', X11' : ', Wayland') : ''}`, `Electron ${share.facts.versions.electron}, Chrome ${share.facts.versions.chrome}`, `${Object.values(share.get('plugins')).filter(p => p.on).length}/${share.PLUGINS.length} plugins`];
      const whole = () => `${what.value.trim()}${facts.checked ? `\n\n\`\`\`\n${details.join('\n')}\n\`\`\`` : ''}`;
      const ready = () => { if (title.value.trim()) return true; title.focus(); share.toast(two('Give it a title first', 'Prima dagli un titolo'), { kind: 'bad', ms: 2500 }); return false; };
      put(body, ui.field(two('What goes wrong', 'Cosa non va'), null, title), ui.field(two('How it happens', 'Come succede'), null, what),
        node('label', { className: 'row' }, ui.words(two('Add what I’m using', 'Aggiungi cosa sto usando'), details.join('. ')), facts),
        node('div', { className: 'buttons' }, ui.button(two('Open on GitHub', 'Apri su GitHub'), () => { if (ready()) { share.open(`${REPO}/issues/new?title=${encodeURIComponent(title.value.trim())}&body=${encodeURIComponent(whole())}`); d.close(); } }),
          ui.button(two('Copy', 'Copia'), () => { if (ready()) share.copy(`### ${title.value.trim()}\n\n${whole()}`); }, 'quiet'),
          channel && app.messages && ui.button(two('Send to the reports channel', 'Invia nel canale delle segnalazioni'), async () => { if (ready() && await post(channel, `### ${title.value.trim()}\n\n${whole()}`)) d.close(); }, 'quiet')));
    } });
  }

  // The console.
  /** Send a message as you, with files; whether it went. */
  async function post(channelId, content, attached = []) {
    try {
      let uploads;
      if (attached.length) {
        const DRAFT = 7; // a drawer of its own, not the message you're writing
        share.piece('uploads').addFiles({ files: attached.map(file => ({ file, platform: 1, isThumbnail: false })), channelId, showLargeMessageDialog: false, draftType: DRAFT });
        uploads = [...share.store('UploadAttachmentStore').getUploads(channelId, DRAFT)];
        share.piece('uploads').clearAll(channelId, DRAFT);
      }
      const done = await app.messages.sendMessage(channelId, { content: content.slice(0, 2000), tts: false, invalidEmojis: [], validNonShortcutEmojis: [] }, true, uploads ? { attachmentsToUpload: uploads } : {});
      return done?.ok !== false;
    } catch (e) { console.warn('Crepuscolo:', e); return false; }
  }
  async function hook(content, embed, attached = []) {
    const { webhook } = own();
    if (!text.feed.isWebhook(webhook)) { share.toast(two('The webhook address isn’t one of Discord’s', 'L’indirizzo del webhook non è di Discord'), { kind: 'bad' }); return false; }
    const payload = { username: 'Crepuscolo Admin', content, embeds: [embed], allowed_mentions: { parse: content ? ['everyone', 'roles', 'users'] : [] } };
    let body = JSON.stringify(payload), headers = { 'content-type': 'application/json' };
    if (attached.length) { body = new FormData(); put(body, 'payload_json', JSON.stringify(payload)); attached.forEach((f, i) => put(body, `files[${i}]`, f, f.name)); headers = {}; }
    try { return (await fetch(webhook, { method: 'POST', credentials: 'omit', headers, body })).ok; } catch { return false; }
  }
  const audit = (what, about) => keep({ audit: [{ at: Date.now(), what, about: String(about).slice(0, 300) }, ...own().audit].slice(0, 300) });
  const target = () => (/^\d{15,21}$/.test(own().channel) ? own().channel : share.here());
  const whose = () => share.nameOf(share.me());
  const newId = () => Date.now();
  const hash = async file => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join('');
  const facts = async f => ({ filename: f.name, size_bytes: f.size, sha256: await hash(f), local_path: null, download_url: null });
  const said = (ok, good, bad) => share.toast(ok ? good : bad ?? two('Discord refused it', 'Discord l’ha rifiutato'), { kind: ok ? '' : 'bad' });

  const posted = n => (n === 0 ? '' : n === 1 ? two('Posted in one channel.', 'Un canale l’ha ricevuto.') : two(`Posted in ${n} channels.`, `${n} canali l’hanno ricevuto.`));

  const T = {};
  const draft = { chosen: new Set() };
  const line = (key, name, more = {}) => ui.field(name, null, node('input', { type: 'text', value: draft[key] ?? more.start ?? '', placeholder: more.hint, oninput: event => { draft[key] = event.target.value; } }));
  const words = (key, name, hint) => ui.field(name, null, node('textarea', { value: draft[key] ?? '', placeholder: hint, style: 'min-height: 84px', oninput: event => { draft[key] = event.target.value; } }));
  const pick = (key, name, options, start) => { draft[key] ??= start; return ui.field(name, null, ui.select(options, draft[key], v => { draft[key] = v; })); };
  const flag = (key, name, start = false) => { draft[key] ??= start; return ui.toggle(name, null, draft[key], on => { draft[key] = on; }); };
  const attach = (key, many) => {
    const list = draft[key] ??= [], names = node('span', { className: 'soft', textContent: list.map(f => f.name).join(', ') });
    const field = node('input', { type: 'file', multiple: many, hidden: true, onchange: () => { draft[key] = [...field.files]; names.textContent = draft[key].map(f => `${f.name} (${text.feed.bytes(f.size)})`).join(', '); } });
    return node('div', { className: 'buttons', style: 'align-items: center' }, ui.button(many ? two('Attach files…', 'Allega file…') : two('Attach a file…', 'Allega un file…'), () => field.click(), 'quiet'), field, names);
  };
  /** Which channels of this server get it too. */
  function chosen() {
    const guild = share.hereGuild(), box = node('div', { className: 'more scroll', style: 'max-height: 180px' });
    const channels = guild ? Object.values(share.store('ChannelStore').getMutableGuildChannelsForGuild?.(guild) ?? {}).filter(c => c.type === 0 || c.type === 5).sort((a, b) => a.position - b.position) : [];
    box.append(...channels.map(c => ui.toggle(`#${c.name}`, null, draft.chosen.has(c.id), on => { if (on) draft.chosen.add(c.id); else draft.chosen.delete(c.id); })));
    return channels.length ? [ui.field(two('Other channels of this server', 'Altri canali di questo server'), null, node('span')), box] : [];
  }
  async function everywhere(md, attached) {
    const to = new Set([...(draft.here ? [target()] : []), ...draft.chosen].filter(Boolean));
    let went = 0;
    for (const id of to) { if (await post(id, md, attached)) went++; await share.wait(700); }
    return [went, to.size];
  }
  const publish = async (list, item) => { const { feed } = own(); await keep({ feed: { ...feed, [list]: [item, ...feed[list]] } }); };
  const need = (value, name) => { if (String(value ?? '').trim()) return true; share.toast(two(`${name} is missing`, `Manca: ${name}`), { kind: 'bad', ms: 2500 }); return false; };
  const places = () => [flag('here', two('Post it in the default channel, or in this one', 'Pubblica nel canale predefinito, o in questo')), flag('hook', two('Post it with the webhook', 'Pubblica con il webhook')), ...chosen()];

  T.broadcast = (page, again) => put(page, 
    line('bcTitle', two('Title', 'Titolo')), words('bcText', two('Message', 'Messaggio')),
    node('div', { className: 'pair' }, pick('bcSeverity', two('Kind', 'Tipo'), Object.entries(SEVERITY).map(([v, n]) => [v, two(...n)]), 'Info'), line('bcMention', two('Mention', 'Menzione'), { hint: '@everyone' })),
    flag('bcBanner', two('Show it as a notice until it’s closed', 'Mostralo come avviso finché non lo si chiude'), true), ...places(),
    node('div', { className: 'buttons' }, ui.button(two('Publish', 'Pubblica'), async () => {
      if (!need(draft.bcTitle, two('Title', 'Titolo')) || !need(draft.bcText, two('Message', 'Messaggio'))) return;
      const item = { id: newId(), title: draft.bcTitle.trim(), message: draft.bcText.trim(), severity: draft.bcSeverity, active: true, show_banner: draft.bcBanner, created_at: new Date().toISOString(), author: whose() };
      await publish('broadcasts', item);
      const [went, of] = await everywhere(text.feed.broadcast(item, draft.bcMention ?? ''));
      const hooked = !draft.hook || await hook(draft.bcMention ?? '', { title: `${text.feed.ICON[item.severity]} ${item.title}`, description: item.message, color: { Info: 0x5865f2, Update: 0x23a55a, Warning: 0xf0b232, Critical: 0xd83c3e }[item.severity], footer: { text: 'Crepuscolo' } });
      audit(two('Notice', 'Avviso'), `${item.title} (${went}/${of})`);
      draft.bcTitle = ''; draft.bcText = '';
      said(went === of && hooked, two(`Published. ${posted(went)}`, `Pubblicato. ${posted(went)}`));
      banner(); again();
    })),
    ...list('broadcasts', again));
  /** What was published, to switch off or take away. */
  function list(which, again) {
    const { feed } = own();
    if (!feed[which].length) return [];
    return [node('h2', { textContent: two('Published', 'Pubblicati') }), node('ul', { className: 'list' }, feed[which].map(x => node('li', {},
      node('div', { className: 'grow' }, node('div', { className: 'strong cut', textContent: x.title || x.version }), node('div', { className: 'soft', textContent: day(x.created_at) })),
      which === 'broadcasts' && ui.button(x.active ? two('Switch off', 'Spegni') : two('Switch on', 'Accendi'), async () => { await change(which, x.id, { active: !x.active }); again(); }, 'quiet'),
      which === 'bug_fixes' && ui.button({ Fixed: two('Fixed', 'Risolto'), InProgress: two('In progress', 'In corso'), Investigating: two('Being looked into', 'Lo stiamo guardando') }[x.status], async () => { await change(which, x.id, { status: { Investigating: 'InProgress', InProgress: 'Fixed', Fixed: 'Investigating' }[x.status] }); again(); }, 'quiet'),
      which === 'bug_fixes' && ui.icon('star', x.pinned ? two('Unpin', 'Togli dall’alto') : two('Keep on top', 'Tieni in alto'), async () => { await change(which, x.id, { pinned: !x.pinned }); again(); }, { 'aria-pressed': String(x.pinned) }),
      ui.icon('trash', two('Remove', 'Togli'), async () => { const { feed: f } = own(); await keep({ feed: { ...f, [which]: f[which].filter(o => o.id !== x.id) } }); again(); }))))];
  }
  const change = (which, id, part) => { const { feed } = own(); return keep({ feed: { ...feed, [which]: feed[which].map(x => (x.id === id ? { ...x, ...part } : x)) } }); };

  T.fix = (page, again) => put(page, 
    line('bfTitle', two('What was fixed', 'Cosa è stato sistemato')), words('bfText', two('Description', 'Descrizione')),
    node('div', { className: 'pair' }, line('bfVersion', two('Version', 'Versione'), { hint: share.version }), line('bfPart', two('Part', 'Parte')),
      pick('bfCategory', two('Category', 'Categoria'), CATEGORIES.map(c => [c, c]), 'Fixed'), pick('bfSeverity', two('How bad', 'Gravità'), [['Critical', two('Critical', 'Critica')], ['High', two('High', 'Alta')], ['Normal', two('Normal', 'Normale')], ['Low', two('Low', 'Bassa')]], 'Normal'),
      pick('bfStatus', two('State', 'Stato'), [['Fixed', two('Fixed', 'Risolto')], ['InProgress', two('In progress', 'In corso')], ['Investigating', two('Being looked into', 'Lo stiamo guardando')]], 'Fixed')),
    flag('bfPinned', two('Keep it on top', 'Tienila in alto')), attach('bfFiles', false), ...places(),
    node('div', { className: 'buttons' }, ui.button(two('Publish', 'Pubblica'), async () => {
      if (!need(draft.bfTitle, two('Title', 'Titolo'))) return;
      const attached = draft.bfFiles ?? [];
      const item = { id: newId(), title: draft.bfTitle.trim(), description: (draft.bfText ?? '').trim(), version: (draft.bfVersion ?? '').trim() || share.version, category: draft.bfCategory, severity: draft.bfSeverity, status: draft.bfStatus, component: (draft.bfPart ?? '').trim(), pinned: draft.bfPinned, attachment: attached[0] ? await facts(attached[0]) : null, created_at: new Date().toISOString(), author: whose() };
      await publish('bug_fixes', item);
      const [went, of] = await everywhere(text.feed.fix(item), attached);
      const hooked = !draft.hook || await hook('', { title: `🐛 ${item.title}`, description: item.description, color: 0x23a55a, fields: [{ name: 'Category', value: item.category, inline: true }, { name: 'Version', value: item.version, inline: true }], footer: { text: 'Crepuscolo' } }, attached);
      audit(two('Fix', 'Correzione'), `${item.version} ${item.title} (${went}/${of})`);
      Object.assign(draft, { bfTitle: '', bfText: '', bfPart: '', bfFiles: [] });
      said(went === of && hooked, two(`Published. ${posted(went)}`, `Pubblicata. ${posted(went)}`));
      again();
    })),
    ...list('bug_fixes', again));

  T.release = (page, again) => put(page, 
    node('div', { className: 'pair' }, line('rlVersion', two('Version', 'Versione'), { hint: '1.0.0' }), line('rlTitle', two('Title', 'Titolo')), pick('rlChannel', two('Channel', 'Canale'), ['Stable', 'Beta', 'Hotfix', 'Nightly'].map(c => [c, c]), 'Stable'), line('rlMention', two('Mention', 'Menzione'), { hint: '@everyone' })),
    words('rlNotes', two('What’s in it', 'Cosa contiene'), '- …'), line('rlLink', two('Download link', 'Link per scaricarla'), { hint: 'https://…' }), attach('rlFiles', true),
    flag('rlBanner', two('Show a notice too', 'Mostra anche un avviso'), true), ...places(),
    node('div', { className: 'buttons' }, ui.button(two('Publish', 'Pubblica'), async () => {
      if (!need(draft.rlVersion, two('Version', 'Versione'))) return;
      const attached = draft.rlFiles ?? [], at = newId();
      const item = { id: at, version: draft.rlVersion.trim(), title: (draft.rlTitle ?? '').trim() || 'Crepuscolo', channel: draft.rlChannel, notes: (draft.rlNotes ?? '').trim(), download_url: (draft.rlLink ?? '').trim(), attachments: await Promise.all(attached.map(facts)), created_at: new Date().toISOString(), author: whose() };
      await publish('releases', item);
      if (draft.rlBanner) await publish('broadcasts', { id: at + 1, title: two(`Crepuscolo ${item.version} is out`, `È uscito Crepuscolo ${item.version}`), message: two('Open What’s new to read what’s in it.', 'Apri Novità per leggere cosa contiene.'), severity: 'Update', active: true, show_banner: true, created_at: item.created_at, author: item.author });
      const [went, of] = await everywhere(text.feed.release(item, draft.rlMention ?? ''), attached);
      const hooked = !draft.hook || await hook(draft.rlMention ?? '', { title: `🚀 ${item.title} ${item.version}`, description: item.notes, color: 0x5865f2, footer: { text: `Crepuscolo, ${item.channel}` } }, attached);
      audit(two('Version', 'Versione'), `${item.version} (${went}/${of})`);
      Object.assign(draft, { rlTitle: '', rlNotes: '', rlFiles: [] });
      said(went === of && hooked, two(`Published. ${posted(went)}`, `Pubblicata. ${posted(went)}`));
      banner(); again();
    })),
    ...list('releases', again));

  // The channel and the server in front of you. Discord decides whether you may.
  T.server = (page, again) => {
    const channel = share.channel(share.here()), guild = share.guild(share.hereGuild());
    if (!channel || !guild) return put(page, node('p', { className: 'empty', textContent: two('Open a channel of a server first.', 'Prima apri un canale di un server.') }));
    const call = async (what, method, url, body, good) => { try { await app.rest[method]({ url, body }); audit(what, good); share.toast(good); return true; } catch (e) { share.toast(e?.body?.message ?? two('Discord refused it', 'Discord l’ha rifiutato'), { kind: 'bad' }); return false; } };
    const lock = on => async () => {
      const now = channel.permissionOverwrites?.[guild.id], SEND = 2048n;
      const allow = BigInt(now?.allow ?? 0) & ~SEND, deny = on ? BigInt(now?.deny ?? 0) | SEND : BigInt(now?.deny ?? 0) & ~SEND;
      const done = await call(two('Channel lock', 'Blocco canale'), 'put', `/channels/${channel.id}/permissions/${guild.id}`, { type: 0, allow: String(allow), deny: String(deny) }, on ? two(`#${channel.name} is locked`, `#${channel.name} è bloccato`) : two(`#${channel.name} is open again`, `#${channel.name} è di nuovo aperto`));
      if (done && draft.lockSay) post(channel.id, on ? `🔒 ${(draft.lockWhy ?? '').trim() || two('This channel is locked for now.', 'Questo canale per ora è bloccato.')}` : `🔓 ${two('You can write here again.', 'Si può di nuovo scrivere.')}`);
    };
    const purge = async () => {
      const all = share.store('MessageStore').getMessages(channel.id)?.toArray?.() ?? [], mine = draft.purgeMine;
      const list = all.filter(m => !m.deleted && (!mine || m.author.id === share.me().id)).slice(-Number(draft.purgeCount)).map(m => m.id);
      if (!list.length) return share.toast(two('No loaded message is like that', 'Nessun messaggio caricato è così'), { kind: 'bad' });
      if (!await ui.sure(two(`Delete ${list.length} messages?`, `Eliminare ${list.length} messaggi?`), two(`The last ones in #${channel.name}. It can’t be undone.`, `Gli ultimi in #${channel.name}. Non si può tornare indietro.`), two('Delete', 'Elimina'))) return;
      if (list.length > 1 && !mine) await call(two('Purge', 'Pulizia'), 'post', `/channels/${channel.id}/messages/bulk-delete`, { messages: list }, two(`${list.length} messages deleted in #${channel.name}`, `${list.length} messaggi eliminati in #${channel.name}`));
      else { let gone = 0; for (const id of list) { try { await app.rest.del({ url: `/channels/${channel.id}/messages/${id}` }); gone++; } catch { /* one that can't be */ } await share.wait(1100); } audit(two('Purge', 'Pulizia'), `${gone} #${channel.name}`); share.toast(two(`${gone} messages deleted`, `${gone} messaggi eliminati`)); }
    };
    const calls = Object.values(share.store('ChannelStore').getMutableGuildChannelsForGuild?.(guild.id) ?? {}).filter(c => c.type === 2 || c.type === 13).sort((a, b) => a.position - b.position);
    const people = id => Object.keys(share.store('VoiceStateStore').getVoiceStatesForChannel(id) ?? {});
    draft.vc = calls.some(c => c.id === draft.vc) ? draft.vc : calls[0]?.id;
    const each = (what, change, others) => async () => {
      const ids = others ? calls.filter(c => c.id !== draft.vc).flatMap(c => people(c.id)) : people(draft.vc).filter(id => id !== share.me().id);
      if (!ids.length) return share.toast(two('Nobody there', 'Non c’è nessuno'), { ms: 2500 });
      if (!await ui.sure(what, two(`${ids.length} people.`, `${ids.length} persone.`), two('Do it', 'Procedi'))) return;
      let done = 0;
      for (const id of ids) { try { await app.rest.patch({ url: `/guilds/${guild.id}/members/${id}`, body: change() }); done++; } catch { /* not allowed on this one */ } await share.wait(350); }
      audit(what, `${done}/${ids.length}`); said(done === ids.length, `${what}: ${done}/${ids.length}`, `${what}: ${done}/${ids.length}`); again();
    };
    put(page, node('h2', { textContent: `#${channel.name}` }),
      line('lockWhy', two('What to say when it’s locked', 'Cosa dire quando è bloccato')), flag('lockSay', two('Say it in the channel', 'Dillo nel canale'), true),
      node('div', { className: 'buttons' }, ui.button(two('Lock the channel', 'Blocca il canale'), lock(true)), ui.button(two('Open it again', 'Riaprilo'), lock(false), 'quiet')),
      ui.field(two('Slow mode', 'Modalità lenta'), null, node('div', { className: 'chips' }, [[0, two('Off', 'No')], [5, '5 s'], [10, '10 s'], [30, '30 s'], [60, '1 min'], [300, '5 min'], [900, '15 min'], [3600, '1 h']].map(([s, n]) => node('button', { type: 'button', textContent: n, 'aria-pressed': String((channel.rateLimitPerUser ?? 0) === s), onclick: async () => { if (await call(two('Slow mode', 'Modalità lenta'), 'patch', `/channels/${channel.id}`, { rate_limit_per_user: s }, `#${channel.name}: ${n}`)) { await share.wait(300); again(); } } })))),
      node('div', { className: 'pair' }, pick('purgeCount', two('Delete the last', 'Elimina gli ultimi'), [5, 10, 25, 50].map(n => [String(n), two(`${n} messages`, `${n} messaggi`)]), '10')), flag('purgeMine', two('Only mine', 'Solo i miei')),
      node('div', { className: 'buttons' }, ui.button(two('Delete…', 'Elimina…'), purge, 'quiet')),
      node('h2', { textContent: two('Voice', 'Voce') }));
    if (calls.length) put(page, ui.field(two('Channel', 'Canale'), null, ui.select(calls.map(c => [c.id, `${c.name} (${people(c.id).length})`]), draft.vc, v => { draft.vc = v; })),
      node('div', { className: 'buttons' }, ui.button(two('Bring everyone here', 'Porta tutti qui'), each(two('Bring everyone here', 'Porta tutti qui'), () => ({ channel_id: draft.vc }), true), 'quiet'), ui.button(two('Disconnect everyone', 'Disconnetti tutti'), each(two('Disconnect everyone', 'Disconnetti tutti'), () => ({ channel_id: null })), 'quiet'),
        ui.button(two('Mute everyone', 'Silenzia tutti'), each(two('Mute everyone', 'Silenzia tutti'), () => ({ mute: true })), 'quiet'), ui.button(two('Unmute everyone', 'Ridai voce a tutti'), each(two('Unmute everyone', 'Ridai voce a tutti'), () => ({ mute: false })), 'quiet')),
      line('vcStatus', two('Status of the voice channel', 'Stato del canale vocale')),
      node('div', { className: 'buttons' }, ui.button(two('Set it', 'Impostalo'), () => call(two('Voice status', 'Stato vocale'), 'put', `/channels/${draft.vc}/voice-status`, { status: (draft.vcStatus ?? '').trim() }, two('Status set', 'Stato impostato')), 'quiet')));
    put(page, node('h2', { textContent: two('A notice in this channel', 'Un avviso in questo canale') }), line('qeTitle', two('Title', 'Titolo')), words('qeText', two('Message', 'Messaggio')), attach('qeFiles', false),
      node('div', { className: 'buttons' }, ui.button(two('Send', 'Invia'), async () => {
        if (!need(draft.qeText, two('Message', 'Messaggio'))) return;
        const went = await post(channel.id, `### ${(draft.qeTitle ?? '').trim() || two('Notice', 'Avviso')}\n> ${draft.qeText.trim().replace(/\n/g, '\n> ')}`, draft.qeFiles ?? []);
        audit(two('Notice in a channel', 'Avviso in un canale'), `#${channel.name}`);
        if (went) Object.assign(draft, { qeTitle: '', qeText: '', qeFiles: [] });
        said(went, two('Sent', 'Inviato')); again();
      })));
  };

  T.system = (page, again) => {
    const a = own();
    const saved = (key, name, about, more) => ui.field(name, about, node('input', { type: 'text', value: a[key], spellcheck: false, autocomplete: 'off', ...more, oninput: ui.later(event => keep({ [key]: event.target.value.trim() })) }));
    const here = key => ui.button(two('Use this channel', 'Usa questo canale'), async () => { await keep({ [key]: share.here() ?? '' }); again(); }, 'quiet');
    const counts = [[Object.keys(share.store('GuildStore').getGuilds()).length, two('servers', 'server')], [Object.values(share.store('UserStore').getUsers()).length, two('people known', 'persone note')], [Object.values(share.get('plugins')).filter(p => p.on).length, two('plugins on', 'plugin accesi')]];
    put(page, saved('channel', two('Channel for announcements', 'Canale degli annunci'), two('Its ID. Empty: the channel in front of you.', 'Il suo ID. Vuoto: il canale che hai davanti.')), here('channel'), saved('reports', two('Channel for reports', 'Canale delle segnalazioni'), two('Its ID.', 'Il suo ID.')), here('reports'),
      saved('webhook', 'Webhook', two('Whoever has this address can write in its channel.', 'Chi ha questo indirizzo può scrivere nel suo canale.'), { type: 'password', placeholder: 'https://discord.com/api/webhooks/…' }),
      node('div', { className: 'buttons' }, ui.button(two('Try the webhook', 'Prova il webhook'), async () => said(await hook('', { title: 'Crepuscolo', description: two('The webhook works.', 'Il webhook funziona.'), color: 0xcc2f3d }), two('It works', 'Funziona')), 'quiet')),
      saved('feedUrl', two('Address of the news', 'Indirizzo delle novità'), two('A feed.json, over https.', 'Un feed.json, in https.'), { placeholder: 'https://…/feed.json' }),
      node('div', { className: 'buttons' }, ui.button(two('Fetch it', 'Scaricalo'), async () => { await sync(false); again(); }, 'quiet'),
        ui.button(two('Save feed.json…', 'Salva feed.json…'), async () => { const done = await share.ask('save', { name: 'feed.json', text: JSON.stringify(text.feed.outside(own().feed), null, 2) }); if (done?.saved) share.toast(two('Saved', 'Salvato'), { ms: 2500 }); }, 'quiet'),
        ui.button(two('Open a feed.json…', 'Apri un feed.json…'), () => { const f = node('input', { type: 'file', accept: '.json,application/json', onchange: async () => {
          try { const got = text.feed.merge(own().feed, text.feed.clean(JSON.parse(await f.files[0].text()))); await keep({ feed: got.feed }); share.toast(two(`${got.count} new`, `${got.count} novità`)); again(); } catch { share.toast(two('That file isn’t a feed', 'Quel file non è un feed'), { kind: 'bad' }); } } }); f.click(); }, 'quiet')),
      node('h2', { textContent: two('Ready-made activities', 'Attività pronte') }),
      node('div', { className: 'chips' }, [['Admin', 'Crepuscolo Admin', two('Looking after Crepuscolo', 'Si occupa di Crepuscolo'), ''], [two('Developing', 'Sviluppo'), `Crepuscolo ${share.version}`, two('Building new things', 'Costruisce cose nuove'), 'Linux'], [two('Bug hunting', 'Caccia ai bug'), 'Crepuscolo QA', two('Fixing and testing', 'Sistema e prova'), ''], [two('Release', 'Rilascio'), 'Crepuscolo', two('Publishing a new version', 'Pubblica una nuova versione'), '']].map(([b, name, details, state]) => node('button', { type: 'button', textContent: b, onclick: () => {
        share.set({ plugins: { CustomRPC: { on: true } }, presence: { ...share.get('presence'), on: true, type: 0, name, details, state, timer: 'now' } }); audit(two('Activity', 'Attività'), name); share.toast(name, { ms: 2500 }); } }))),
      node('h2', { textContent: two('This program', 'Questo programma') }), node('p', { textContent: counts.map(([n, w]) => `${n} ${w}`).join(', ') }),
      node('div', { className: 'buttons' },
        ui.button(two('Reconnect to Discord', 'Ricollegati a Discord'), () => { audit(two('Reconnect', 'Ricollegamento'), ''); const socket = share.store('GatewayConnectionStore').getSocket(); socket.close(); socket.connect(); share.toast(two('Reconnecting…', 'Mi ricollego…'), { ms: 2500 }); }, 'quiet'),
        ui.button(two('Empty the cache', 'Svuota la cache'), async () => { const got = await share.ask('free'); audit(two('Cache', 'Cache'), `${got} MB`); share.toast(two(`${got} MB given back`, `Restituiti ${got} MB`)); }, 'quiet'),
        ui.button(two('Frames per second', 'Fotogrammi al secondo'), hud, 'quiet'), ui.button(two('Request log', 'Registro delle richieste'), () => { share.set({ requestLog: true }); console_.close(); share.openRequests(); }, 'quiet'),
        ui.button(two('Settings folder', 'Cartella delle impostazioni'), () => share.ask('folder'), 'quiet')));
  };
  T.audit = (page, again) => {
    const { audit: all } = own();
    put(page, node('div', { className: 'buttons' }, ui.button(two('Copy', 'Copia'), () => share.copy(all.map(a => `[${new Date(a.at).toLocaleString(share.locale())}] ${a.what}: ${a.about}`).join('\n')), 'quiet'), ui.button(two('Empty', 'Svuota'), async () => { await keep({ audit: [] }); again(); }, 'quiet')),
      node('ul', { className: 'list' }, all.map(a => node('li', { style: 'padding: 6px 0' }, node('span', { className: 'soft', textContent: new Date(a.at).toLocaleString(share.locale(), { dateStyle: 'short', timeStyle: 'short' }) }), node('div', { className: 'grow' }, node('span', { className: 'strong', textContent: a.what }), a.about && ` ${a.about}`)))));
    if (!all.length) put(page, node('p', { className: 'empty', textContent: two('Nothing yet', 'Ancora niente') }));
  };

  let meter = null;
  function hud() {
    if (meter) { meter.remove(); meter = null; return; }
    const mine = meter = node('div', { style: 'position: fixed; left: 8px; bottom: 8px; z-index: 2147483002; padding: 4px 8px; border-radius: 6px; background: rgb(0 0 0 / .7); color: #fff; font: 13px ui-monospace, monospace; pointer-events: none' });
    document.body.append(mine);
    let frames = 0, last = performance.now();
    const tick = now => {
      if (meter !== mine) return;
      frames++;
      if (now - last >= 1000) { mine.textContent = `${Math.round(frames * 1000 / (now - last))} fps`; frames = 0; last = now; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  let console_ = null, tab = 'broadcast';
  share.openAdmin = () => {
    if (!share.isAdmin()) return;
    if (console_) return console_.close();
    const TABS = [['broadcast', two('Notice', 'Avviso')], ['fix', two('Fix', 'Correzione')], ['release', two('Version', 'Versione')], ['server', 'Server'], ['system', two('System', 'Sistema')], ['audit', two('Log', 'Registro')]];
    const nav = node('nav'), shell = node('div', { className: 'scroll', style: 'position: relative' });
    const go = id => {
      const same = tab === id && shell.childNodes.length > 0, at = shell.scrollTop;
      tab = id;
      const page = node('div', { className: 'page' }, node('h1', { textContent: TABS.find(([t]) => t === id)[1] }));
      nav.replaceChildren(node('div', { className: 'mark' }, two('Admin console', 'Console admin')), ...TABS.map(([t, name]) => node('button', { type: 'button', textContent: name, 'aria-current': t === id ? 'page' : 'false', onclick: () => go(t) })));
      shell.replaceChildren(page);
      share.quiet(T[id], page, () => { if (page.isConnected) go(id); });
      shell.scrollTop = same ? at : 0;
    };
    console_ = ui.dialog({ title: two('Admin console', 'Console admin'), wide: 900, tall: 680, css: share.PAGE_CSS, plain: true, closed: () => { console_ = null; }, fill: body => put(body, nav, shell, node('div', { className: 'close' }, ui.x(two('Close', 'Chiudi'), () => console_.close()))) });
    go(tab);
  };
  addEventListener('keydown', event => {
    if (!(event.ctrlKey && event.shiftKey && !event.altKey && event.code === 'KeyA') || !share.quiet(share.isAdmin)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    share.openAdmin();
  }, true);

  share.whenApp(() => { setTimeout(async () => { await sync(true); banner(); }, 6000); });
})(globalThis.crepuscolo ??= {});
