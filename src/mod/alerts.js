// What reaches you and how loud: notifications, sounds, quiet hours, the people you
// don't want to miss.
(function (share) {
  'use strict';

  const { words, text, node, plugin, two, app } = share;
  const ui = share.ui;

  const quietNow = () => { const p = plugin('QuietHours'); return p !== null && words.within(p.from, p.to); };
  share.quietNow = quietNow;
  // Discord tells everything again as it connects: that isn't news.
  let connected = Date.now();
  share.after('CONNECTION_OPEN', () => { connected = Date.now(); });
  share.settled = () => Date.now() - connected > 8000;

  /** A notice of ours, and one of the system's when you are in another window. */
  share.notify = (title, said, { click, ms = 12000, more } = {}) => {
    share.toast(said, { title, ms, click, more });
    if (document.hasFocus() || quietNow() || Notification.permission !== 'granted') return;
    const hidden = plugin('PrivateNotifications');
    const n = new Notification(hidden?.names ? 'Crepuscolo' : title, { body: hidden ? two('Open Crepuscolo to read it', 'Apri Crepuscolo per leggere') : said, silent: true });
    n.onclick = () => { n.close(); share.ask('show'); click?.(); };
  };

  // Discord's own.
  let lastSound = 0;
  /** Whether a message's sound comes too soon after the last. */
  function tooSoon() {
    const p = plugin('CalmSounds');
    if (p && Date.now() - lastSound < p.seconds * 1000) return true;
    lastSound = Date.now();
    return false;
  }
  share.whenApp(() => {
    const look = () => {
      const notices = share.piece('notices');
      if (!notices) return void setTimeout(look, 2000);
      share.patch(notices, 'showNotification', was => function (icon, title, body, about, options, ...rest) {
        if (quietNow() && !/call/i.test(`${about?.notif_type} ${options?.tag}`)) return Promise.resolve(null);
        const p = plugin('PrivateNotifications');
        if (options?.sound && tooSoon()) options = { ...options, sound: null, playSoundIfDisabled: false };
        return p ? was.call(this, p.names ? undefined : icon, p.names ? 'Discord' : title, two('New message', 'Nuovo messaggio'), about, options, ...rest) : was.call(this, icon, title, body, about, options, ...rest);
      });
      share.patch(notices, 'playNotificationSound', was => function (...a) { return quietNow() || tooSoon() ? undefined : was.apply(this, a); });
    };
    look();
  });
  const IN_CALLS = /^(call|mute|unmute|deafen|undeafen|user_|stream|ptt|disconnect|reconnect|voice)/;
  share.whenStores(['NotificationSettingsStore'], store => share.patch(store, 'isSoundDisabled', was => function (sound) { return (quietNow() && !IN_CALLS.test(sound)) || was.call(this, sound); }));

  // AppSoundVolume: Discord's sounds are players that aren't on the page.
  const base = new WeakMap();
  share.patch(HTMLMediaElement.prototype, 'play', was => function () {
    share.quiet(() => {
      if (this.isConnected || this.srcObject || !/\/assets\//.test(this.currentSrc || this.src)) return;
      const p = plugin('AppSoundVolume'), had = base.get(this);
      const own = had && had.now === this.volume ? had.own : this.volume;
      const now = p ? own * p.volume / 100 : own;
      if (now !== this.volume) this.volume = now;
      base.set(this, { own, now: this.volume });
    });
    return was.call(this);
  });

  // People who matter.
  const PEOPLE = id => id === 'user-context' || id === 'user-profile-overflow-menu' || id === 'user-bot-profile-overflow-menu';
  /** Items for the menu of a person: `then(user, item, props)`. */
  share.userMenu = then => share.menu(PEOPLE, (pointed, item, props) => {
    const { user } = share.propsNear(pointed, ['user']);
    const id = user?.id ?? share.messageAt(pointed)?.message.author.id;
    return id ? then(share.user(id) ?? user, item, props) : [];
  });
  /** An item that puts a person in a plugin's list, or takes them off. */
  share.chosen = (id, key, on, off) => share.userMenu((user, item) => {
    const p = plugin(id);
    if (!p || user.id === share.me()?.id) return [];
    const now = text.list(p[key]).includes(user.id);
    return [item(`${id}-${key}`, now ? off() : on(), () => { share.setPlugin(id, { [key]: words.toggled(p[key], user.id) }); share.toast(now ? two(`No more notices about ${share.nameOf(user)}`, `Niente più avvisi su ${share.nameOf(user)}`) : two(`You’ll be told about ${share.nameOf(user)}`, `Riceverai gli avvisi su ${share.nameOf(user)}`)); })];
  });
  share.chosen('ImportantPeople', 'people', () => two('Tell me when they write', 'Avvisami quando scrive'), () => two('Stop telling me when they write', 'Non avvisarmi più quando scrive'));
  share.after('MESSAGE_CREATE', ({ message, channelId, optimistic }) => {
    const p = plugin('ImportantPeople');
    if (!p || optimistic || !text.list(p.people).includes(message.author?.id) || (channelId === share.here() && document.hasFocus())) return;
    const channel = share.channel(channelId);
    share.notify(channel?.guild_id ? `${share.nameOf(message.author, channel.guild_id)}, #${share.channelName(channel)}` : share.nameOf(message.author), (message.content || two('(a picture or a file)', '(un’immagine o un file)')).slice(0, 200), { click: () => share.goToMessage(channelId, message.id) });
  });

  // Servers just joined.
  share.before('GUILD_CREATE', ({ guild }) => {
    const p = plugin('NewServerSettings');
    const joined = Date.parse(guild.joined_at ?? guild.joinedAt ?? 0);
    if (!p || share.guild(guild.id) || !(Date.now() - joined < 60000)) return;
    setTimeout(() => {
      share.piece('guildSettings')?.updateGuildNotificationSettings(guild.id, { message_notifications: { all: 0, mentions: 1, none: 2 }[p.level], suppress_everyone: p.everyone, suppress_roles: p.roles, ...(p.mute && { muted: true }) });
      share.toast(two(`Its notifications are set your way`, 'Le sue notifiche sono come piace a te'), { title: guild.name ?? guild.properties?.name });
    }, 1500);
  });

  // Roles.
  share.before('GUILD_MEMBER_UPDATE', ({ guildId, user, roles }) => {
    if (!plugin('RoleChanges') || user?.id !== share.me()?.id || !Array.isArray(roles)) return;
    const was = share.store('GuildMemberStore')?.getMember(guildId, user.id)?.roles;
    if (!was) return;
    const names = ids => ids.map(id => share.store('GuildRoleStore')?.getRole(guildId, id)?.name).filter(Boolean).join(', ');
    const more = names(roles.filter(id => !was.includes(id))), less = names(was.filter(id => !roles.includes(id)));
    if (more) share.toast(two(`You were given the role ${more}`, `Ti hanno dato il ruolo ${more}`), { title: share.guild(guildId)?.name, ms: 9000 });
    if (less) share.toast(two(`You no longer have the role ${less}`, `Non hai più il ruolo ${less}`), { title: share.guild(guildId)?.name, ms: 9000 });
  });
})(globalThis.crepuscolo ??= {});
