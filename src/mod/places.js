// More for finding your way: tabs, what each row of the lists says, notes on places,
// lists without what you never use, and what somebody may do in a channel.
(function (share) {
  'use strict';

  const { words, node, plugin, two, app } = share;
  const ui = share.ui;
  const stop = event => { event.preventDefault(); event.stopImmediatePropagation(); };
  const relation = id => share.store('RelationshipStore')?.getRelationshipType(id);

  // Back and forward, as in a browser.
  const go = by => { if (by < 0) history.back(); else history.forward(); };
  addEventListener('keydown', event => {
    if (!plugin('BackAndForward') || !event.altKey || event.ctrlKey || event.shiftKey || event.metaKey || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') || ui.open.length || !app.dispatcher) return;
    stop(event);
    go(event.key === 'ArrowLeft' ? -1 : 1);
  }, true);
  for (const e of ['mousedown', 'mouseup', 'auxclick']) {
    addEventListener(e, event => {
      if ((event.button !== 3 && event.button !== 4) || !plugin('BackAndForward')) return;
      stop(event);
      if (e === 'mouseup' && !ui.open.length) go(event.button === 3 ? -1 : 1);
    }, true);
  }

  // What the rows of the lists say, at their end.
  const PENCIL = ui.svg('<path d="m5 19 1-4L16.5 4.5l3 3L9 18z"/>'), PAPER = ui.svg('<path d="M6 4h12v11l-5 5H6zM13 20v-5h5M9 8.5h6M9 12h4"/>');
  const typing = id => Object.keys(share.store('TypingStore')?.getTypingUsers(id) ?? {}).some(u => u !== share.me()?.id && relation(u) !== 2);
  const inside = id => Object.keys(share.store('VoiceStateStore')?.getVoiceStatesForChannel(id) ?? {}).length;
  const VOICE = new Set([2, 13]);
  const idOf = row => /___(\d{15,21})$/.exec(row.dataset.listItemId)?.[1] ?? null;
  function sayOf(channel) {
    const { id } = channel, guild = channel.guild_id, out = [];
    const here = share.here() === id;
    if (plugin('PlaceNotes') && share.get('notes')[id]) out.push('note');
    if (plugin('Drafts') && !here && share.store('DraftStore')?.getDraft(id, 0)?.trim()) out.push('draft');
    if (plugin('TypingInList') && !here && typing(id)) out.push('typing');
    const p = plugin('UnreadCounter');
    if (p && guild && !here && !VOICE.has(channel.type) && (p.muted || !share.store('UserGuildSettingsStore')?.isGuildOrCategoryOrChannelMuted?.(guild, id))) {
      const n = share.store('ReadStateStore')?.getUnreadCount(id) ?? 0;
      if (n > 0) out.push(n > 99 ? '99+' : String(n));
    }
    if (plugin('VoiceCount') && VOICE.has(channel.type) && !channel.userLimit && inside(id) > 0) out.push(String(inside(id)));
    return out;
  }
  share.watch('[data-list-item-id^="channels___"], [data-list-item-id^="private-channels-"]', row => {
    const id = idOf(row), channel = id && share.channel(id);
    if (!channel || channel.type === 4) return;
    const had = row.querySelector('.crepuscolo-row'), say = sayOf(channel), key = say.join();
    if (say.length === 0) return had?.remove();
    const line = row.querySelector('[class*="linkTop_"], [class*="layout_"]');
    if (!line || (had?.dataset.key === key && had.parentNode === line)) return;
    had?.remove();
    line.append(node('span', { className: 'crepuscolo-row', 'data-key': key }, say.map(s => (s === 'note' ? node('i', { innerHTML: PAPER, title: share.get('notes')[id].slice(0, 400) })
      : s === 'draft' ? node('i', { innerHTML: PENCIL, title: two('You left a message unfinished', 'Hai lasciato un messaggio a metà') }) : s === 'typing' ? node('b', { title: two('Somebody is typing', 'Qualcuno sta scrivendo') }, node('u'), node('u'), node('u')) : s))));
  });
  // These change without anything on the page changing.
  const NEEDS = { TypingStore: ['TypingInList'], DraftStore: ['Drafts'], ReadStateStore: ['UnreadCounter', 'ChannelTabs'], VoiceStateStore: ['VoiceCount'] };
  for (const [name, ids] of Object.entries(NEEDS)) share.whenStores([name], store => store.addChangeListener?.(() => { if (ids.some(plugin)) share.look(); }));

  share.menu('channel-context', (pointed, item) => {
    const { channel } = share.propsNear(pointed, ['channel']);
    if (!channel) return [];
    const open = share.get('tabs').includes(channel.id);
    return [
      plugin('ChannelTabs') && !VOICE.has(channel.type) && channel.type !== 4 && item('tab', open ? two('Close its tab', 'Chiudi la sua scheda') : two('Keep it in a tab', 'Tieni in una scheda'), () => (open ? closeTab(channel.id) : openTab(channel.id))),
      plugin('PlaceNotes') && item('place-note', two('Private note', 'Nota privata'), () => share.note(channel, `${channel.guild_id && !VOICE.has(channel.type) ? '#' : ''}${share.channelName(channel)}`)),
    ].filter(Boolean);
  });
  share.menu(id => id === 'guild-header-popout' || id === 'guild-context', (pointed, item, props) => {
    const near = props.navId === 'guild-header-popout' ? { id: share.hereGuild() } : share.propsNear(pointed, ['guild']).guild;
    const guild = plugin('PlaceNotes') && near && share.guild(near.id);
    return guild ? [item('place-note', share.get('notes')[guild.id] ? two('Your note', 'La tua nota') : two('Private note', 'Nota privata'), () => share.note(guild, guild.name))] : [];
  });
  share.userMenu((user, item) => {
    const id = plugin('ChannelTabs') && share.store('ChannelStore').getDMFromUserId?.(user.id);
    if (!id) return [];
    const open = share.get('tabs').includes(id);
    return [item('tab', open ? two('Close its tab', 'Chiudi la sua scheda') : two('Keep the chat in a tab', 'Tieni la chat in una scheda'), () => (open ? closeTab(id) : openTab(id)))];
  });

  // Tabs.
  const openTab = id => share.set({ tabs: [...share.get('tabs').filter(t => t !== id), id].slice(-20) });
  const closeTab = id => share.set({ tabs: share.get('tabs').filter(t => t !== id) });
  const strip = node('div', { className: 'crepuscolo-tabs', role: 'tablist', onwheel: event => { strip.scrollLeft += event.deltaY || event.deltaX; } });
  let dragged = null;
  function picture(channel) {
    const user = !channel.guild_id && channel.recipients?.length === 1 && share.user(channel.recipients[0]);
    const guild = channel.guild_id && share.guild(channel.guild_id);
    const src = user ? share.pictures.avatar(user).replace('size=1024', 'size=32') : guild?.icon ? `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png?size=32` : null;
    return src ? node('img', { src, alt: '', draggable: false }) : node('em', { textContent: guild ? guild.name.slice(0, 1) : '@' });
  }
  function drawTabs() {
    const here = share.here(), read = share.store('ReadStateStore');
    const all = share.get('tabs').map(share.channel).filter(Boolean);
    const free = here && share.channel(here) && !all.some(c => c.id === here);
    const key = JSON.stringify([here, free, all.map(c => [c.id, share.channelName(c), read?.hasUnread(c.id), read?.getMentionCount(c.id)]), share.lang()]);
    if (strip.dataset.key === key) return;
    strip.dataset.key = key;
    strip.replaceChildren(...all.map(c => {
      const name = share.channelName(c), calls = read?.getMentionCount(c.id) ?? 0;
      return node('div', { className: 'tab', role: 'tab', tabIndex: 0, 'data-id': c.id, draggable: true, 'aria-selected': String(c.id === here), title: c.guild_id ? `${share.guild(c.guild_id)?.name}, #${name}` : name,
        onclick: () => share.goToMessage(c.id), onkeydown: event => { if (event.key === 'Enter') share.goToMessage(c.id); }, onauxclick: event => { if (event.button === 1) { event.preventDefault(); closeTab(c.id); } },
        ondragstart: event => { event.stopPropagation(); dragged = c.id; event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/x-crepuscolo', c.id); }, ondragend: () => { dragged = null; },
        ondragover: event => { if (!dragged) return; stop(event); if (dragged === c.id) return; const tabs = share.get('tabs').filter(t => t !== dragged); tabs.splice(share.get('tabs').indexOf(c.id), 0, dragged); share.set({ tabs }); } },
      picture(c), node('span', { textContent: name }), calls > 0 ? node('b', { textContent: calls }) : read?.hasUnread(c.id) && c.id !== here && node('i'),
      node('button', { type: 'button', title: two('Close', 'Chiudi'), 'aria-label': two('Close', 'Chiudi'), innerHTML: ui.ICONS.x, onclick: event => { event.stopPropagation(); closeTab(c.id); } }));
    }), ...(free ? [node('button', { className: 'more', type: 'button', title: two('Keep this chat in a tab', 'Tieni questa chat in una scheda'), 'aria-label': two('Keep this chat in a tab', 'Tieni questa chat in una scheda'), innerHTML: ui.svg('<path d="M12 6v12M6 12h12"/>'), onclick: () => openTab(here) })] : []));
    strip.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  const tabs = () => {
    if (!plugin('ChannelTabs')) return strip.remove();
    const top = document.querySelector('[class*="page_"] [class*="chat_"] > [class*="subtitleContainer_"], [class*="page_"] > main[class*="container_"] > section');
    if (!top) return;
    drawTabs();
    if (strip.nextSibling !== top) top.before(strip);
  };
  share.watch('[class*="page_"]', tabs);
  share.live(tabs);
  share.after('CHANNEL_SELECT', () => setTimeout(tabs));

  // Names of channels.
  const plain = new WeakMap();
  share.watch('[data-list-item-id^="channels___"] [class*="name_"]', e => {
    const p = plugin('PlainChannelNames');
    if (!p && !plain.has(e)) return;
    if (!idOf(e.closest('[data-list-item-id]'))) return;
    const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), t = walk.nextNode();
    if (!t || !t.data.trim()) return;
    const was = plain.get(e), real = was && was.now === t.data ? was.real : t.data;
    const now = p ? words.plainName(real, p) : real;
    if (now === real) plain.delete(e); else plain.set(e, { real, now });
    if (t.data !== now) t.data = now;
  });

  // A new name changes only the letters of a row, which doesn't call `watch`.
  for (const e of ['CHANNEL_UPDATES', 'GUILD_UPDATE']) share.after(e, () => setTimeout(share.look, 200));
  // Who is staff can change, or be known later. In a large server that's all the time: at most twice a second.
  let soon = 0;
  for (const e of ['GUILD_MEMBER_UPDATE', 'GUILD_MEMBERS_CHUNK_BATCH', 'GUILD_ROLE_UPDATE']) share.after(e, () => { if (plugin('StaffTags')) soon ||= setTimeout(() => { soon = 0; share.look(); }, 500); });

  share.live(() => {
    const row = ids => ids.filter(Boolean).join(', ');
    const list = plugin('CleanServerList'), home = plugin('CleanHome');
    const channel = part => `[data-list-item-id^="channels___${part}-"]`, own = part => `[class*="privateChannels_"] li:has([data-list-item-id$="___${part}"])`;
    const gone = row([
      ...(list ? [list.events && 'upcoming-events', list.boosts && 'skill-trees', list.guide && 'home-tab', list.browse && 'channels'].filter(Boolean).flatMap(p => [`[data-list-id="channels"] li:has(${channel(p)})`, `li:has(> ${channel(p)})`, `div:has(> ${channel(p)})`]) : []),
      ...(home ? [home.nitro && own('nitro'), home.shop && own('shop'), home.quests && own('quests'), home.active && '[class*="nowPlayingColumn_"]'] : []),
    ]);
    share.style('places', `
      ${gone ? `${gone} { display: none !important; }` : ''}
      .crepuscolo-row { flex: none; display: inline-flex; align-items: center; gap: 5px; margin-inline-start: 6px; color: var(--text-muted, #b3a3a5); font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; }
      .crepuscolo-row i { display: grid; place-items: center; } .crepuscolo-row svg { width: 15px; height: 15px; fill: none; stroke: currentcolor; stroke-width: 1.8; stroke-linejoin: round; stroke-linecap: round; }
      .crepuscolo-row b { display: inline-flex; gap: 2px; } .crepuscolo-row u { width: 4px; height: 4px; border-radius: 2px; background: currentcolor; animation: crepuscolo-dots 1.2s infinite ease-in-out; }
      .crepuscolo-row u:nth-child(2) { animation-delay: .15s; } .crepuscolo-row u:nth-child(3) { animation-delay: .3s; }
      @keyframes crepuscolo-dots { 0%, 60%, 100% { opacity: .35; } 30% { opacity: 1; } }
      .crepuscolo-tabs { flex: none; display: flex; align-items: center; gap: 4px; height: 40px; padding: 0 8px; overflow-x: auto; scrollbar-width: none; }
      .crepuscolo-tabs .tab { flex: 0 1 180px; min-width: 96px; display: flex; align-items: center; gap: 7px; height: 30px; box-sizing: border-box; padding: 0 4px 0 9px; border-radius: 8px; color: var(--text-muted, #b3a3a5); font-size: 14px; font-weight: 500; cursor: pointer; }
      .crepuscolo-tabs .tab:hover { background: rgb(255 235 235 / .07); } .crepuscolo-tabs .tab[aria-selected=true] { background: rgb(204 47 61 / .32); color: var(--text-strong, #fff); }
      .theme-light .crepuscolo-tabs .tab:hover { background: rgb(0 0 0 / .07); }
      .crepuscolo-tabs span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .crepuscolo-tabs :is(img, em) { flex: none; width: 18px; height: 18px; border-radius: 6px; } .crepuscolo-tabs em { display: grid; place-items: center; background: rgb(255 235 235 / .12); font-size: 11px; font-style: normal; }
      .crepuscolo-tabs i { flex: none; width: 7px; height: 7px; border-radius: 4px; background: currentcolor; } .crepuscolo-tabs b { flex: none; min-width: 16px; padding: 0 4px; box-sizing: border-box; border-radius: 8px; background: #da3e44; color: #fff; font-size: 11px; line-height: 16px; text-align: center; }
      .crepuscolo-tabs button { flex: none; display: grid; place-items: center; width: 22px; height: 22px; padding: 0; border-radius: 6px; background: none; color: inherit; opacity: 0; } .crepuscolo-tabs :is(.tab:hover button, button:focus-visible, .more) { opacity: 1; } .crepuscolo-tabs .more { width: 30px; height: 30px; color: var(--text-muted, #b3a3a5); }
      .crepuscolo-tabs button:hover { background: rgb(255 235 235 / .12); color: var(--text-strong, #fff); } .crepuscolo-tabs svg { width: 14px; height: 14px; fill: none; stroke: currentcolor; stroke-width: 2; stroke-linecap: round; }`);
    share.look();
  });

  // What somebody may do here.
  const MAY = [
    [['The server', 'Il server'], [[3n, 'Administrator', 'Amministratore'], [5n, 'Manage server', 'Gestire il server'], [28n, 'Manage roles', 'Gestire i ruoli'], [4n, 'Manage channels', 'Gestire i canali'], [7n, 'See the audit log', 'Vedere il registro attività'], [29n, 'Manage webhooks', 'Gestire i webhook'], [30n, 'Manage emoji and stickers', 'Gestire emoji e adesivi'], [33n, 'Manage events', 'Gestire gli eventi'], [0n, 'Create invites', 'Creare inviti']]],
    [['People', 'Le persone'], [[1n, 'Kick', 'Espellere'], [2n, 'Ban', 'Bannare'], [40n, 'Time out', 'Mettere in timeout'], [27n, 'Manage nicknames', 'Gestire i soprannomi'], [22n, 'Mute in voice', 'Silenziare in vocale'], [23n, 'Deafen in voice', 'Togliere l’audio in vocale'], [24n, 'Move in voice', 'Spostare in vocale']]],
    [['Messages', 'I messaggi'], [[10n, 'See the channel', 'Vedere il canale'], [11n, 'Send messages', 'Inviare messaggi'], [16n, 'Read what came before', 'Leggere i messaggi precedenti'], [13n, 'Manage messages', 'Gestire i messaggi'], [17n, 'Mention everyone', 'Menzionare tutti'], [14n, 'Links with a preview', 'Link con anteprima'], [15n, 'Attach files', 'Allegare file'], [6n, 'Add reactions', 'Aggiungere reazioni'], [18n, 'Emoji of other servers', 'Emoji di altri server'], [34n, 'Manage threads', 'Gestire i thread'], [35n, 'Open threads', 'Aprire thread'], [31n, 'Use app commands', 'Usare i comandi delle app']]],
    [['Voice', 'La voce'], [[20n, 'Join', 'Entrare'], [21n, 'Speak', 'Parlare'], [9n, 'Stream', 'Trasmettere'], [25n, 'Talk without a key', 'Parlare senza premere un tasto'], [8n, 'Priority speaker', 'Voce prioritaria'], [42n, 'Soundboard', 'Soundboard']]],
  ];
  function permissions(user, guild, channel) {
    const roles = share.store('GuildRoleStore')?.getRolesSnapshot?.(guild.id) ?? {};
    const mine = share.store('GuildMemberStore')?.getMember(guild.id, user.id)?.roles ?? [];
    const overwrites = channel?.guild_id === guild.id ? Object.values(channel.permissionOverwrites ?? {}) : [];
    const can = words.may({ guildId: guild.id, ownerId: guild.ownerId, userId: user.id, roles, mine, overwrites });
    const from = bit => {
      if (guild.ownerId === user.id) return two('owner', 'proprietario');
      const given = overwrites.filter(o => BigInt(o.allow) & bit && (o.id === user.id || o.id === guild.id || mine.includes(o.id))).map(o => (o.id === user.id ? two('chosen by name here', 'scelto per nome qui') : o.id === guild.id ? '@everyone' : roles[o.id]?.name));
      const by = [guild.id, ...mine].map(id => roles[id]).filter(r => r && BigInt(r.permissions ?? 0) & (bit | 8n)).map(r => (r.id === guild.id ? '@everyone' : r.name));
      return [...new Set([...by, ...given])].filter(Boolean).slice(0, 4).join(', ');
    };
    const name = share.nameOf(user, guild.id);
    ui.dialog({ title: name, wide: 560, css: '.who { display: grid; grid-template-columns: 1fr auto; gap: 6px 18px; margin: 6px 0 0; } .who span { text-align: end; }', fill: body => {
      body.append(node('p', { textContent: channel ? two(`What they may do in #${share.channelName(channel)}, and where it comes from.`, `Cosa può fare in #${share.channelName(channel)}, e da dove arriva.`) : two('What they may do in this server, and where it comes from.', 'Cosa può fare in questo server, e da dove arriva.') }));
      for (const [title, all] of MAY) {
        const some = all.filter(([bit]) => can & (1n << bit));
        if (some.length) body.append(node('h2', { textContent: two(...title) }), node('div', { className: 'who' }, some.flatMap(([bit, en, it]) => [node('div', { textContent: two(en, it) }), node('span', { className: 'soft', textContent: from(1n << bit) })])));
      }
      if (!can) body.append(node('p', { className: 'empty', textContent: two('Nothing', 'Niente') }));
    } });
  }
  share.userMenu((user, item) => {
    const guild = plugin('PermissionsViewer') && share.guild(share.hereGuild());
    return guild && share.store('GuildMemberStore')?.getMember(guild.id, user.id) ? [item('permissions', two('What they may do here', 'Cosa può fare qui'), () => permissions(user, guild, share.channel(share.here())))] : [];
  });
})(globalThis.crepuscolo ??= {});
