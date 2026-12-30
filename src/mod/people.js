// More about people: names and times of your own, what they are on, their pictures whole.
(function (share) {
  'use strict';

  const { words, text, node, plugin, two, app } = share;
  const ui = share.ui;

  // Names of your own, put where Discord looks for nicknames.
  let names = new Map();
  const ownName = id => names.get(id) ?? null;
  share.live(() => {
    const p = plugin('OwnNames');
    const now = new Map((p?.names ?? '').split('\n').map(l => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]).filter(([id, name]) => /^\d{15,21}$/.test(id) && name));
    if (JSON.stringify([...now]) === JSON.stringify([...names])) return;
    names = now;
    for (const s of ['GuildMemberStore', 'RelationshipStore']) app.stores[s]?.emitChange?.();
    share.redraw();
  });
  const renamed = new WeakMap();
  share.whenStores(['GuildMemberStore', 'RelationshipStore'], (members, relations) => {
    share.patch(members, 'getNick', was => function (guild, id) { return ownName(id) ?? was.call(this, guild, id); });
    share.patch(members, 'getMember', was => function (guild, id) {
      const member = was.call(this, guild, id), nick = ownName(id);
      if (!member || !nick) return member;
      if (renamed.get(member)?.nick !== nick) renamed.set(member, Object.assign(Object.create(Object.getPrototypeOf(member)), member, { nick }));
      return renamed.get(member);
    });
    share.patch(relations, 'getNickname', was => function (id) { return ownName(id) ?? was.call(this, id); });
    if (names.size) { members.emitChange?.(); relations.emitChange?.(); }
  });

  /** Ask for one line of text about a person, kept in a plugin's setting. */
  function askLine(id, key, user, { title, about, hint, options, check }) {
    const field = node('input', { value: words.kept(plugin(id)[key], user.id), placeholder: hint, maxLength: 80, autofocus: true, style: 'width: 100%', ...(options && { list: 'some' }) });
    const save = () => {
      const now = field.value.trim();
      if (now && check && !check(now)) return share.toast(two('There is no such place', 'Non c’è un posto così'), { kind: 'bad' });
      share.setPlugin(id, { [key]: words.keep(share.get('plugins')[id][key], user.id, now) });
      d.close();
    };
    const d = ui.dialog({ title, wide: 440, fill: body => body.append(node('p', { textContent: about }), field, options ? node('datalist', { id: 'some' }, options.map(o => node('option', { value: o }))) : ''),
      foot: me => [ui.button(two('Cancel', 'Annulla'), () => me.close(), 'quiet'), ui.button(two('Save', 'Salva'), save)], key: event => { if (event.key === 'Enter') { event.preventDefault(); save(); } } });
  }
  share.userMenu((user, item) => {
    if (user.id === share.me()?.id) return [];
    const real = user.globalName || user.global_name || user.username;
    return [
      plugin('OwnNames') && item('own-name', two('Name of your own', 'Nome scelto da te'), () => askLine('OwnNames', 'names', user, { title: real, about: two('The name you like. Only you see it. Leave it empty to go back to the real one.', 'Il nome che vuoi tu. Lo vedi solo tu. Lascia vuoto per tornare a quello vero.'), hint: real })),
      plugin('FriendTimezones') && item('zone', two('Where they live', 'Dove vive'), () => askLine('FriendTimezones', 'zones', user, { title: share.nameOf(user), about: two('A place whose time is theirs, such as Europe/London. Write a city to find it.', 'Un luogo che ha la sua stessa ora, come Europe/London. Scrivi una città per trovarlo.'), hint: 'Europe/Rome', options: Intl.supportedValuesOf('timeZone'), check: z => words.zoneTime(z, 'en') !== null })),
    ].filter(Boolean);
  });
  share.watch('[class*="user-profile-popout"] [class*="usernameAndPronounsRow_"], [class*="user-profile-modal"] [class*="usernameAndPronounsRow_"], [class*="user-profile-sidebar"] [class*="usernameAndPronounsRow_"]', row => {
    const had = row.parentElement.querySelector(':scope > .crepuscolo-there'), p = plugin('FriendTimezones');
    const { user } = share.propsNear(row, ['user']);
    const there = p && user && words.zoneTime(words.kept(p.zones, user.id), share.locale());
    if (!there) return had?.remove();
    const h = Math.abs(there.hours), much = h.toLocaleString(share.locale());
    const said = two(`${there.time} there, ${h ? `${much} h ${there.hours > 0 ? 'ahead' : 'behind'}` : 'as for you'}`, `Lì sono le ${there.time}, ${h ? `${much} ${h === 1 ? 'ora' : 'ore'} ${there.hours > 0 ? 'avanti' : 'indietro'}` : 'come da te'}`);
    if (had) { if (had.textContent !== said) had.textContent = said; return; }
    row.after(node('div', { className: 'crepuscolo-there', textContent: said }));
  });

  // Phone, computer or browser.
  const SHAPES = {
    mobile: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>', desktop: '<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-6 6-6 12 0 18M12 3c6 6 6 12 0 18"/>', embedded: '<rect x="2.5" y="7" width="19" height="11" rx="5"/><path d="M8 10.5v4m-2-2h4M16 12.5h.01"/>',
  };
  const SAID = { mobile: ['On a phone', 'Da telefono'], desktop: ['On a computer', 'Da computer'], web: ['On a browser', 'Da browser'], embedded: ['On a console', 'Da console'] };
  share.watch('[class*="nameAndDecorators_"]', e => {
    const user = plugin('PlatformIcons') && share.propsNear(e, ['user'], 25).user;
    const on = user && !user.bot ? share.store('PresenceStore')?.getClientStatus?.(user.id) ?? {} : {};
    const kind = ['desktop', 'embedded', 'web', 'mobile'].find(k => on[k] && on[k] !== 'offline') ?? null;
    if (kind === null) { if (e.dataset.crepuscoloOn) { delete e.dataset.crepuscoloOn; e.removeAttribute('title'); } return; }
    if (e.dataset.crepuscoloOn !== kind) { e.dataset.crepuscoloOn = kind; e.title = two(...SAID[kind]); }
  });
  share.whenStores(['PresenceStore'], store => store.addChangeListener?.(() => { if (plugin('PlatformIcons')) share.look(); }));
  share.style('people', `
    .crepuscolo-there { margin: 4px 0; color: var(--text-muted, #b3a3a5); font-size: 13px; }
    [data-crepuscolo-on]::after { content: ""; flex: none; display: inline-block; width: 14px; height: 14px; margin-inline-start: 5px; background: currentcolor; opacity: .7; mask: var(--crepuscolo-shape) center / contain no-repeat; }
    ${Object.entries(SHAPES).map(([kind, inner]) => `[data-crepuscolo-on=${kind}] { --crepuscolo-shape: url('data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2.4" stroke-linecap="round">${inner}</svg>`)}'); }`).join('\n')}`);

  // Pictures whole.
  function large(title, url) {
    ui.dialog({ title, wide: 620, css: '.whole { display: block; max-width: 100%; max-height: 62vh; margin: 0 auto; border-radius: 10px; }', fill: body => body.append(node('img', { className: 'whole', src: url, alt: title })),
      foot: () => [ui.button(two('Copy link', 'Copia link'), () => share.copy(url), 'quiet'), ui.button(two('Open in the browser', 'Apri nel browser'), () => share.open(url))] });
  }
  share.userMenu((user, item) => {
    if (!plugin('ViewIcons')) return [];
    const { avatar, banner } = share.pictures, name = share.nameOf(user);
    return [item('see-avatar', two('See the avatar large', 'Vedi l’avatar in grande'), () => large(name, avatar(user, share.hereGuild()))), banner(user) && item('see-banner', two('See the banner', 'Vedi il banner'), () => large(name, banner(user)))].filter(Boolean);
  });
  share.menu(id => id === 'guild-header-popout' || id === 'guild-context', (pointed, item, props) => {
    const near = props.navId === 'guild-header-popout' ? { id: share.hereGuild() } : share.propsNear(pointed, ['guild']).guild;
    const guild = plugin('ViewIcons') && near && share.guild(near.id);
    if (!guild) return [];
    const link = (kind, hash) => `https://cdn.discordapp.com/${kind}/${guild.id}/${hash}.${String(hash).startsWith('a_') ? 'gif' : 'png'}?size=1024`;
    return [guild.icon && item('see-icon', two('See the icon large', 'Vedi l’icona in grande'), () => large(guild.name, link('icons', guild.icon))), guild.banner && item('see-guild-banner', two('See the banner', 'Vedi il banner'), () => large(guild.name, link('banners', guild.banner)))].filter(Boolean);
  });

  // Who comes online, and who is called something else.
  share.chosen('OnlineAlert', 'people', () => two('Tell me when they come online', 'Avvisami quando arriva online'), () => two('Stop telling me when they come online', 'Non avvisarmi più quando arriva online'));
  const told = new Map(), calledNow = new Map();
  function newName(user) {
    if (!plugin('NameChanges') || !user?.id || !share.store('RelationshipStore')?.isFriend(user.id)) return;
    const was = share.user(user.id), said = calledNow.get(user.id);
    if (!was || user.username === undefined) return;
    const old = said ?? (was.globalName || was.username), now = user.global_name || user.globalName || user.username;
    if (old === now) return;
    calledNow.set(user.id, now);
    share.toast(two(`${old} is now called ${now}`, `${old} ora si chiama ${now}`), { title: two('A friend changed name', 'Un amico ha cambiato nome'), ms: 20000 });
  }
  share.before('USER_UPDATE', ({ user }) => newName(user));
  share.before('PRESENCE_UPDATES', ({ updates }) => {
    const wanted = text.list(plugin('OnlineAlert')?.people);
    for (const { user, status } of updates ?? []) {
      newName(user);
      if (!wanted.includes(user?.id) || status === 'offline' || !share.settled() || share.store('PresenceStore').getStatus(user.id) !== 'offline' || Date.now() - (told.get(user.id) ?? 0) < 60000) continue;
      told.set(user.id, Date.now());
      const who = share.user(user.id);
      if (who) share.notify(two(`${share.nameOf(who)} is online`, `${share.nameOf(who)} è online`), two('Click to write', 'Clic per scrivere'), { click: () => { const id = share.store('ChannelStore').getDMFromUserId?.(user.id); if (id) share.goToMessage(id); } });
    }
  });
})(globalThis.crepuscolo ??= {});
