// More for calls: how you join them, the keys for the microphone, who is there and for how long.
(function (share) {
  'use strict';

  const { words, text, plugin, two, app } = share;
  const media = () => share.store('MediaEngineStore');
  const inside = id => Object.keys(share.store('VoiceStateStore')?.getVoiceStatesForChannel(id) ?? {});
  const place = id => { const c = share.channel(id); return c?.guild_id ? `${share.channelName(c)}, ${share.guild(c.guild_id)?.name}` : share.channelName(c); };
  const stop = event => { event.preventDefault(); event.stopImmediatePropagation(); };
  const VOICE = new Set([2, 13]);
  const join = id => app.select.selectVoiceChannel(id);

  share.whenApp(() => share.patch(app.select, 'selectVoiceChannel', was => function (id, ...more) {
    const p = plugin('JoinMuted');
    if (p && id && share.calling() === null) {
      if (p.what === 'deafen' && !media().isSelfDeaf()) app.voice.toggleSelfDeaf();
      else if (p.what === 'mute' && !media().isSelfMute() && !media().isSelfDeaf()) app.voice.toggleSelfMute();
    }
    return was.call(this, id, ...more);
  }));

  // Two clicks to join.
  const rowOf = target => (target.closest?.('[class*="children_"], [class*="voiceUser_"]') ? null : target.closest?.('[data-list-item-id^="channels___"]')?.dataset.listItemId.split('___')[1]);
  let hinted = false;
  addEventListener('click', event => {
    if (!plugin('DoubleClickJoin') || event.button !== 0 || !event.isTrusted) return;
    const id = rowOf(event.target), channel = id && share.channel(id);
    if (!channel || !VOICE.has(channel.type) || share.calling() === id) return;
    stop(event);
    if (event.detail === 1 && !hinted) { hinted = true; share.toast(two('Double click to join', 'Doppio clic per entrare'), { ms: 2500 }); }
    if (event.detail === 2) join(id);
  }, true);

  // The key to cough.
  let coughing = false;
  const back = () => { if (coughing) { coughing = false; if (media().isSelfMute()) app.voice.toggleSelfMute(); } };
  addEventListener('keydown', event => {
    const p = plugin('CoughButton');
    if (!p || event.code !== p.key || !app.voice || share.calling() === null) return;
    stop(event);
    if (event.repeat || coughing || media().isSelfMute() || media().isSelfDeaf()) return;
    coughing = true;
    app.voice.toggleSelfMute();
  }, true);
  addEventListener('keyup', event => { if (coughing && event.code === plugin('CoughButton')?.key) { stop(event); back(); } }, true);
  addEventListener('blur', back);
  share.live(() => { if (coughing && !plugin('CoughButton')) back(); });

  // Keys that work from any program: the program outside hears them.
  share.hear('key', what => {
    if (!app.voice || !share.me()) return;
    if (what === 'mute') app.voice.toggleSelfMute();
    else if (what === 'deafen') app.voice.toggleSelfDeaf();
    else if (what === 'leave' && share.calling() !== null) app.select.selectVoiceChannel(null);
  });
  share.hear('keys-taken', keys => share.toast(two(`${keys.join(', ')}: not a key, or another program already has it`, `${keys.join(', ')}: non è un tasto valido, o lo usa già un altro programma`), { title: two('Keys from any program', 'Tasti da ogni programma'), kind: 'bad', ms: 9000 }));

  // Friends in voice.
  const told = new Map();
  share.before('VOICE_STATE_UPDATES', ({ voiceStates }) => {
    const p = plugin('FriendsInVoice');
    if (!p || !share.settled()) return;
    const only = text.list(p.people);
    for (const { userId, channelId } of voiceStates) {
      if (!channelId || channelId === share.calling() || share.store('VoiceStateStore')?.getVoiceStateForUser(userId)?.channelId) continue;
      if (only.length ? !only.includes(userId) : !share.store('RelationshipStore')?.isFriend(userId)) continue;
      const channel = share.channel(channelId);
      if (!channel?.guild_id || !app.stores.PermissionStore.can(app.permissions?.CONNECT ?? 1048576n, channel) || Date.now() - (told.get(userId) ?? 0) < 5 * 60000) continue;
      told.set(userId, Date.now());
      const user = share.user(userId);
      share.notify(two(`${share.nameOf(user, channel.guild_id)} is in voice`, `${share.nameOf(user, channel.guild_id)} è in vocale`), place(channelId), { more: [two('Join', 'Entra'), () => join(channelId)] });
    }
  });

  // A seat in a full channel.
  const waiting = new Set();
  const full = channel => channel.userLimit > 0 && inside(channel.id).length >= channel.userLimit;
  share.menu('channel-context', (pointed, item) => {
    const { channel } = share.propsNear(pointed, ['channel']);
    if (!plugin('FreeSeat') || !channel || !VOICE.has(channel.type) || (!waiting.has(channel.id) && !full(channel))) return [];
    return waiting.has(channel.id) ? [item('seat', two('Stop waiting for a seat', 'Non aspettare più un posto'), () => waiting.delete(channel.id))]
      : [item('seat', two('Tell me when there’s room', 'Avvisami quando c’è posto'), () => { waiting.add(channel.id); share.toast(two(`I’m watching ${share.channelName(channel)}`, `Tengo d’occhio ${share.channelName(channel)}`)); })];
  });

  // The call you are in, second by second.
  let call = null, before = null;
  const LIVE = () => share.store('ApplicationStreamingStore')?.getCurrentUserActiveStream?.() ?? null;
  setInterval(() => {
    if (!app.stores.SelectedChannelStore || !share.me()) return;
    for (const id of waiting) {
      const channel = share.channel(id);
      if (!channel || !plugin('FreeSeat')) waiting.delete(id);
      else if (!full(channel)) { waiting.delete(id); share.notify(two('There’s room', 'C’è posto'), place(id), { ms: 30000, more: [two('Join', 'Entra'), () => join(id)] }); }
    }

    const now = share.calling(), me = share.me().id;
    if (call && call.id !== now) {
      const p = plugin('CallRecap'), last = Date.now() - call.since;
      if (p && last >= p.minutes * 60000) {
        const who = [...call.people].map(share.user).filter(Boolean).map(u => share.nameOf(u, share.channel(call.id)?.guild_id));
        const names = who.length > 6 ? two(`${who.slice(0, 6).join(', ')} and ${who.length - 6} more`, `${who.slice(0, 6).join(', ')} e altri ${who.length - 6}`) : who.join(', ');
        share.toast(who.length ? two(`With ${names}`, `Con ${names}`) : two('You were alone', 'Eri da solo'), { title: two(`${call.name}: ${words.span(last, 'en')}`, `${call.name}: ${words.span(last, 'it')}`), ms: 15000 });
      }
      call = null;
    }
    if (now && !call) call = { id: now, name: share.channelName(share.channel(now)), since: Date.now(), breaks: 0, people: new Set() };
    if (call) {
      for (const id of inside(now)) if (id !== me) call.people.add(id);
      const p = plugin('BreakReminder'), n = p ? Math.floor((Date.now() - call.since) / (p.minutes * 60000)) : 0;
      if (n > call.breaks) share.notify(two('Take a break', 'Fai una pausa'), two(`You’ve been in this call for ${words.span(Date.now() - call.since, 'en')}. Stand up, drink something.`, `Sei in chiamata da ${words.span(Date.now() - call.since, 'it')}. Alzati, bevi qualcosa.`), { ms: 30000 });
      call.breaks = n;
    }

    // Busy, and back to how you were, also when Crepuscolo was closed in the middle of a call.
    const busy = plugin('BusyStatus'), talking = Boolean(busy && now && (!busy.onlyLive || LIVE()));
    if (talking === before) return;
    const status = share.store('SelfPresenceStore')?.getStatus(), was = share.get('statusBefore');
    if (!status || status === 'unknown') return;
    before = talking;
    if (talking && !was && status !== 'dnd' && status !== 'invisible') { share.set({ statusBefore: status }); share.piece('setStatus')?.({ nextStatus: 'dnd' }); }
    else if (!talking && was) { share.set({ statusBefore: '' }); if (status === 'dnd') share.piece('setStatus')?.({ nextStatus: was }); }
  }, 1000);
})(globalThis.crepuscolo ??= {});
