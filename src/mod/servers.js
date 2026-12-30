// Servers: folders, hidden channels, what a server is, who left and what is unread.
(function (share) {
  'use strict';

  const { text, node, plugin, two, app } = share;
  const day = when => new Date(when).toLocaleDateString(share.locale(), { day: 'numeric', month: 'long', year: 'numeric' });
  /** When something of Discord's was made: it's in its ID. */
  share.bornOn = id => day(text.born(id));
  const VIEW = () => app.permissions?.VIEW_CHANNEL ?? 1024n;

  // One folder at a time.
  share.after('TOGGLE_GUILD_FOLDER_EXPAND', ({ folderId }) => closeOthers(folderId));
  share.after('SET_GUILD_FOLDER_EXPANDED', ({ folderId, expanded }) => { if (expanded) closeOthers(folderId); });
  function closeOthers(folderId) {
    if (!plugin('BetterFolders')?.closeOthers) return;
    const open = share.store('ExpandedGuildFolderStore');
    if (!open?.isFolderExpanded(folderId)) return;
    const others = [...open.getExpandedFolders()].filter(id => id !== folderId);
    setTimeout(() => { for (const id of others) share.dispatch({ type: 'SET_GUILD_FOLDER_EXPANDED', folderId: id, expanded: false }); });
  }

  // Everything read.
  share.markAllRead = () => {
    const read = share.store('ReadStateStore'), list = share.store('GuildChannelStore');
    const p = share.get('plugins').ReadAllNotifications;
    const ids = share.store('GuildStore').getGuildIds().flatMap(id => [...list.getSelectableChannelIds(id), ...list.getVocalChannelIds(id)]);
    ids.push(...Object.values(share.store('ActiveJoinedThreadsStore')?.getAllActiveJoinedThreads?.() ?? {}).flatMap(byParent => Object.values(byParent).flatMap(threads => Object.keys(threads))));
    if (p.includeDms) ids.push(...share.store('PrivateChannelSortStore').getPrivateChannelIds());
    const channels = [...new Set(ids)].filter(id => read.hasUnread(id) || read.getMentionCount(id) > 0).map(channelId => ({ channelId, messageId: read.lastMessageId(channelId), readStateType: 0 })).filter(c => c.messageId);
    if (channels.length === 0) return share.toast(two('Nothing was unread', 'Non c’era niente da leggere'));
    share.piece('markRead')(channels);
    share.toast(two(`${channels.length} ${channels.length === 1 ? 'channel' : 'channels'} marked as read`, `${channels.length} ${channels.length === 1 ? 'canale segnato' : 'canali segnati'} come ${channels.length === 1 ? 'letto' : 'letti'}`));
  };

  // Hidden channels. Only while the list of channels is being made do they count as visible:
  // everywhere else (unread marks, search, going to them) Discord goes on as it knows.
  let listing = 0;
  let reallyCan = () => true;
  const KINDS = new Set([0, 2, 4, 5, 13, 14, 15, 16]);
  const VOCAL = new Set([2, 13]);
  const hidden = channel => Boolean(channel?.guild_id) && KINDS.has(channel.type) && !reallyCan(VIEW(), channel);
  share.isHidden = id => share.plugin('ShowHiddenChannels') !== null && hidden(share.channel(id));
  const shown = channel => { const p = plugin('ShowHiddenChannels'); return p !== null && (p.showVoiceChannels || !VOCAL.has(channel.type)); };
  const whileListing = f => function (...a) { listing++; try { return f.apply(this, a); } finally { listing--; } };

  function hookChannels() {
    const may = share.store('PermissionStore'), list = share.store('GuildChannelStore'), rows = share.store('ChannelListStore'), all = share.store('ChannelStore'), read = share.store('ReadStateStore');
    if (!may || !list || !rows || !read) return false;
    const can = may.can;
    reallyCan = (permission, channel) => can.call(may, permission, channel);
    may.can = function (permission, about, ...more) {
      const yes = can.call(this, permission, about, ...more);
      return yes || (listing > 0 && permission === VIEW() && Boolean(about?.guild_id) && KINDS.has(about.type) && shown(about));
    };
    share.patch(read, 'hasUnread', was => function (id, ...more) { return was.call(this, id, ...more) && !share.isHidden(id); });

    const made = new Map();
    share.patch(list, 'getChannels', was => function (guildId, ...more) {
      const real = was.call(this, guildId, ...more);
      if (listing === 0 || !guildId || plugin('ShowHiddenChannels') === null) return real;
      const known = made.get(guildId);
      if (known?.real === real && known.voice === plugin('ShowHiddenChannels').showVoiceChannels) return known.now;
      const now = { ...real };
      const kinds = Object.keys(real).filter(k => Array.isArray(real[k]));
      const kindOf = c => (VOCAL.has(c.type) ? kinds.find(k => k === 'VOCAL') : c.type === 4 ? kinds.find(k => k === '4') : kinds.find(k => k === 'SELECTABLE'));
      for (const c of Object.values(all.getMutableGuildChannelsForGuild(guildId))) {
        const kind = kindOf(c);
        if (!kind || !hidden(c) || !shown(c) || real[kind].some(r => r.channel.id === c.id)) continue;
        if (now[kind] === real[kind]) now[kind] = [...real[kind]];
        now[kind].push({ channel: c, comparator: c.position });
      }
      for (const k of kinds) if (now[k] !== real[k]) now[k].sort((a, b) => a.comparator - b.comparator);
      made.set(guildId, { real, now, voice: plugin('ShowHiddenChannels').showVoiceChannels });
      return now;
    });
    for (const name of ['getGuild', 'getGuildWithoutChangingGuildActionRows', 'recentsChannelCount']) share.patch(rows, name, whileListing);
    for (const type of ['CONNECTION_OPEN', ...Object.keys(handlersOf('ChannelListStore') ?? {}).filter(t => t !== 'CONNECTION_OPEN')]) share.around('ChannelListStore', type, whileListing);

    let was = '';
    share.live(() => {
      const p = plugin('ShowHiddenChannels');
      const now = p ? `on ${p.showVoiceChannels}` : '';
      if (now === was) return;
      was = now;
      made.clear();
      handlersOf('ChannelListStore')?.CONNECTION_OPEN?.({ type: 'CONNECTION_OPEN' });
      rows.emitChange();
    });
    return true;
  }
  const handlersOf = name => { for (const n of app.dispatcher._actionHandlers._nodes.values()) if (n.name === name) return n.actionHandler; return null; };
  share.whenApp(() => { const t = setInterval(() => { if (share.quiet(hookChannels) !== false) clearInterval(t); }, 500); });

  const channelOf = element => /^channels___(\d+)$/.exec(element?.closest?.('[data-list-item-id^="channels___"]')?.dataset.listItemId ?? '')?.[1] ?? null;
  share.watch('[data-list-item-id^="channels___"]', element => { element.toggleAttribute('data-crepuscolo-hidden', share.isHidden(channelOf(element))); });
  for (const e of ['mousedown', 'click', 'keydown']) {
    addEventListener(e, event => {
      if (e === 'mousedown' && event.button !== 0) return;
      if (e === 'keydown' && event.key !== 'Enter' && event.key !== ' ') return;
      const id = channelOf(event.target);
      if (id === null || !share.isHidden(id) || share.channel(id).type === 4) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (e !== 'mousedown') hiddenInfo(share.channel(id));
    }, true);
  }
  const KIND = { 0: ['Text channel', 'Canale testuale'], 2: ['Voice channel', 'Canale vocale'], 5: ['Announcements', 'Annunci'], 13: ['Stage', 'Palco'], 14: ['Directory', 'Elenco'], 15: ['Forum', 'Forum'], 16: ['Media', 'Contenuti'] };

  /** Rows of a name and what it is. */
  function facts(body, rows, all) {
    body.append(node('dl', { className: 'facts' }, rows.filter(([, v]) => v !== null && v !== '').flatMap(([k, v]) => [node('dt', { textContent: k }), node('dd', {}, v)])));
    if (all) body.append(node('div', { className: 'buttons' }, share.ui.button(two('Copy all', 'Copia tutto'), () => share.copy(rows.map(([k, v]) => `${k}: ${v?.textContent ?? v}`).join('\n')), 'quiet')));
  }
  share.facts2 = facts;
  const FACTS = '.facts { display: grid; grid-template-columns: max-content 1fr; gap: 9px 20px; margin: 4px 0 12px; font-size: 15px; } dt { color: #b3a3a5; } dd { margin: 0; user-select: text; overflow-wrap: anywhere; color: #fffafa; }';
  share.FACTS = FACTS;

  function hiddenInfo(channel) {
    const roles = share.store('GuildRoleStore')?.getRolesSnapshot?.(channel.guild_id) ?? {};
    const may = Object.values(channel.permissionOverwrites ?? {}).filter(o => (BigInt(o.allow) & VIEW()) !== 0n);
    const names = may.filter(o => o.type === 0).map(o => `@${roles[o.id]?.name ?? o.id}`);
    const people = may.filter(o => o.type === 1).length;
    const who = [...names, people > 0 && two(`${people} ${people === 1 ? 'person' : 'people'} by name`, `${people} ${people === 1 ? 'persona scelta' : 'persone scelte'} per nome`)].filter(Boolean);
    const more = plugin('ShowHiddenChannels').showTopic;
    share.ui.dialog({ title: `${VOCAL.has(channel.type) ? '' : '#'}${channel.name}`, wide: 480, css: FACTS, fill: body => {
      body.append(node('p', { textContent: two('You can’t enter this channel. Discord doesn’t say what is written in it, only this:', 'In questo canale non puoi entrare. Discord non dice cosa c’è scritto, solo questo:') }));
      facts(body, [
        [two('Kind', 'Tipo'), two(...KIND[channel.type])],
        more && channel.topic ? [two('Topic', 'Argomento'), channel.topic] : ['', null],
        more ? [two('Who may enter', 'Chi può entrare'), who.length ? who.join(', ') : two('Only who runs the server', 'Solo chi gestisce il server')] : ['', null],
        [two('Made on', 'Creato il'), share.bornOn(channel.id)],
        channel.rateLimitPerUser > 0 ? [two('Slow mode', 'Modalità lenta'), `${channel.rateLimitPerUser} s`] : ['', null],
        channel.nsfw ? [two('Age limit', 'Limite di età'), '18+'] : ['', null],
        ['ID', channel.id],
      ]);
    } });
  }

  // What a server is.
  share.menu(id => id === 'guild-header-popout' || id === 'guild-context', (pointed, item, props) => {
    if (!plugin('ServerInfo')) return [];
    const guild = props.navId === 'guild-header-popout' ? share.guild(share.hereGuild()) : share.propsNear(pointed, ['guild']).guild;
    return guild ? [item('server-info', two('Server info', 'Informazioni sul server'), () => serverInfo(share.guild(guild.id) ?? guild))] : [];
  });
  function serverInfo(guild) {
    const channels = Object.values(share.store('ChannelStore').getMutableGuildChannelsForGuild(guild.id));
    const many = f => channels.filter(f).length;
    const roles = Object.keys(share.store('GuildRoleStore')?.getRolesSnapshot?.(guild.id) ?? guild.roles ?? {}).length;
    const owner = share.user(guild.ownerId);
    const count = share.store('GuildMemberCountStore');
    const emoji = share.store('EmojiStore')?.getGuildEmoji?.(guild.id)?.length ?? 0;
    const stickers = share.store('StickersStore')?.getStickersByGuildId?.(guild.id)?.length ?? 0;
    const cdn = 'https://cdn.discordapp.com';
    const link = (kind, hash, size) => hash && node('a', { href: `${cdn}/${kind}/${guild.id}/${hash}.${String(hash).startsWith('a_') ? 'gif' : 'png'}?size=${size}`, textContent: two('Open', 'Apri'), onclick: event => { event.preventDefault(); share.open(event.currentTarget.href); } });
    const members = count?.getMemberCount(guild.id), online = count?.getOnlineCount(guild.id);
    share.ui.dialog({ title: guild.name, wide: 520, css: FACTS, fill: body => facts(body, [
      ['ID', guild.id],
      [two('Made on', 'Creato il'), share.bornOn(guild.id)],
      [two('Owner', 'Proprietario'), owner ? `${share.nameOf(owner)} (${guild.ownerId})` : guild.ownerId],
      [two('Members', 'Membri'), members ? `${members.toLocaleString(share.locale())}${online ? two(`, ${online.toLocaleString(share.locale())} online`, `, ${online.toLocaleString(share.locale())} online`) : ''}` : null],
      [two('Boosts', 'Potenziamenti'), two(`level ${guild.premiumTier ?? 0}, ${guild.premiumSubscriberCount ?? 0} boosts`, `livello ${guild.premiumTier ?? 0}, ${guild.premiumSubscriberCount ?? 0} potenziamenti`)],
      [two('Channels', 'Canali'), two(`${many(c => c.type !== 4)}: ${many(c => !VOCAL.has(c.type) && c.type !== 4)} text, ${many(c => VOCAL.has(c.type))} voice, in ${many(c => c.type === 4)} categories`, `${many(c => c.type !== 4)}: ${many(c => !VOCAL.has(c.type) && c.type !== 4)} testuali, ${many(c => VOCAL.has(c.type))} vocali, in ${many(c => c.type === 4)} categorie`)],
      [two('Roles', 'Ruoli'), String(roles)],
      [two('Emoji and stickers', 'Emoji e adesivi'), `${emoji}, ${stickers}`],
      [two('Icon', 'Icona'), link('icons', guild.icon, 1024) || null],
      ['Banner', link('banners', guild.banner, 1024) || null],
      [two('Features', 'Funzioni'), [...(guild.features ?? [])].join(', ').toLowerCase().replaceAll('_', ' ') || null],
    ], true) });
  }

  // How many are here, above the list of members.
  const LISTS = '[data-list-id^="members-"]';
  share.watch(LISTS, list => {
    const p = plugin('MemberCount');
    const guild = share.hereGuild();
    const box = list;
    if (!p || !guild) { box.removeAttribute('data-crepuscolo-count'); return; }
    const store = share.store('GuildMemberCountStore');
    const n = v => v.toLocaleString(share.locale());
    const online = store?.getOnlineCount(guild), all = store?.getMemberCount(guild);
    const said = [p.showOnline && online ? `${n(online)} online` : '', p.showTotal && all ? two(`${n(all)} members`, `${n(all)} membri`) : ''].filter(Boolean).join(', ');
    if (said) { if (box.dataset.crepuscoloCount !== said) box.dataset.crepuscoloCount = said; } else box.removeAttribute('data-crepuscolo-count');
  });

  // Who left. What you do yourself isn't told.
  const mine = new Set();
  share.whenApp(() => share.patch(share.piece('rest'), 'del', was => function (request, ...more) {
    const id = /^\/users\/@me\/(?:relationships|guilds)\/(\d+)$/.exec(typeof request === 'string' ? request : request?.url ?? '')?.[1];
    if (id) { mine.add(id); setTimeout(() => mine.delete(id), 15000); }
    return was.call(this, request, ...more);
  }));
  share.before('RELATIONSHIP_REMOVE', ({ relationship }) => {
    const p = plugin('RelationshipNotifier');
    if (!p || mine.has(relationship.id)) return;
    const kind = share.store('RelationshipStore').getRelationshipType(relationship.id);
    const user = share.user(relationship.id);
    const who = user ? share.nameOf(user) : relationship.id;
    if (kind === 1 && p.friends) share.toast(two(`${who} removed you from their friends`, `${who} ti ha tolto dagli amici`), { kind: 'bad', ms: 12000 });
    else if (kind === 3 && p.friendRequestCancels) share.toast(two(`${who} took back their friend request`, `${who} ha ritirato la richiesta di amicizia`), { ms: 9000 });
    else if (kind === 4 && p.friendRequestCancels) share.toast(two(`${who} refused your friend request`, `${who} ha rifiutato la tua richiesta di amicizia`), { ms: 9000 });
  });
  share.before('GUILD_DELETE', ({ guild }) => {
    const p = plugin('RelationshipNotifier');
    const was = share.guild(guild.id);
    if (!p?.servers || guild.unavailable || !was || mine.has(guild.id)) return;
    share.toast(two(`You are no longer in ${was.name}: you were removed, or the server is gone`, `Non sei più in ${was.name}: ti hanno rimosso o il server non c’è più`), { kind: 'bad', ms: 12000 });
  });

  share.style('servers', `
    [data-crepuscolo-hidden] { opacity: .55; }
    [data-crepuscolo-hidden]::after { content: ""; position: absolute; inset-inline-end: 8px; top: 50%; width: 14px; height: 14px; margin-top: -7px; background: currentcolor; pointer-events: none;
      mask: url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M7 10V8a5 5 0 0 1 10 0v2h1a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zm2 0h6V8a3 3 0 0 0-6 0z"/></svg>') center / contain no-repeat; }
    [data-crepuscolo-count]::before { content: attr(data-crepuscolo-count); display: block; padding: 16px 16px 0; margin-bottom: -6px; color: var(--text-muted, #b3a3a5); font-size: 12px; font-weight: 500; font-variant-numeric: tabular-nums; }`);
  share.live(() => {
    const p = plugin('HideDMs');
    if (!p) return share.style('dms', '');
    const only = p.onlyInStreamerMode ? 'html[data-crepuscolo-streaming] ' : '';
    const where = '[class*="privateChannels_"]';
    share.style('dms', `${only}${where} li[class*="dm_"], ${only}${where} h2[class*="privateChannelsHeaderContainer_"], ${only}[data-list-id="guildsnav"] [class*="listItem_"]:has([data-list-item-id^="guildsnav___"] [class*="dmIcon_"]) { display: none !important; }`);
  });
  share.whenStores(['StreamerModeStore'], store => {
    const now = () => document.documentElement.toggleAttribute('data-crepuscolo-streaming', share.streaming());
    store.addChangeListener?.(now);
    now();
  });
})(globalThis.crepuscolo ??= {});
