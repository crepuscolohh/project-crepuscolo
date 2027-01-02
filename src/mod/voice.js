// Calls: what is written down, told and done about them.
(function (share) {
  'use strict';

  const { text, node, plugin, two, app } = share;
  const fn = (v, name) => typeof v?.[name] === 'function';
  const states = () => share.store('VoiceStateStore');
  /** The voice channel this window is in. */
  const calling = () => app.stores.SelectedChannelStore?.getVoiceChannelId() ?? null;
  share.calling = calling;
  const engine = () => share.store('MediaEngineStore')?.getMediaEngine?.();
  share.engine = engine;
  const place = id => share.channelName(share.channel(id));

  // How long the call has lasted, under Discord's "Voice Connected".
  let since = null;
  const clock = node('span', { className: 'crepuscolo-clock' });
  setInterval(() => {
    const p = plugin('CallTimer');
    const status = document.querySelector('[class^="panels_"] [class*="rtcConnectionStatus_"]');
    if (status === null) since = null; else since ??= Date.now();
    if (!p || status === null) return clock.remove();
    const now = text.callTime(Math.floor((Date.now() - since) / 1000), p.format);
    if (clock.textContent !== now) clock.textContent = now;
    if (clock.parentNode !== status) status.append(clock);
  }, 500);

  // Fake deafen. Only what is told to the server changes: your sound goes on as it was.
  let told = null; // what Discord last said about you, and to whom
  const faking = channelId => { const p = plugin('FakeDeafen'); return p?.active && !text.list(p.ignoreChannels).includes(channelId) ? p : null; };
  share.voiceState = state => {
    const p = state.channelId ? faking(state.channelId) : null;
    return p ? { ...state, selfMute: state.selfMute || p.fakeMute || p.fakeDeafen, selfDeaf: state.selfDeaf || p.fakeDeafen } : state;
  };
  function hookSocket() {
    const socket = share.store('GatewayConnectionStore')?.getSocket?.();
    let proto = socket;
    while (proto && !Object.hasOwn(proto, 'voiceStateUpdate')) proto = Object.getPrototypeOf(proto);
    if (!proto) return false;
    share.patch(proto, 'voiceStateUpdate', was => function (state) {
      told = { socket: this, state };
      return was.call(this, share.voiceState(state));
    });
    return true;
  }
  share.whenApp(() => { const t = setInterval(() => { if (share.quiet(hookSocket)) clearInterval(t); }, 500); });
  let fakeWas = '';
  share.live(() => {
    const p = plugin('FakeDeafen');
    const now = p ? JSON.stringify([p.active, p.fakeMute, p.fakeDeafen, p.ignoreChannels]) : '';
    if (now !== fakeWas && told?.state.channelId && calling() === told.state.channelId) told.socket.voiceStateUpdate(told.state);
    fakeWas = now;
  });
  share.fakeDeafen = on => {
    share.setPlugin('FakeDeafen', on ? { on: true, active: true } : { active: false });
    share.toast(on ? two('Others see you deafened. You still hear and speak.', 'Gli altri ti vedono con l’audio spento. Tu senti e parli lo stesso.') : two('Others see you as you are again', 'Gli altri ti vedono di nuovo come sei'));
  };

  // Who came, left and moved.
  const log = [];
  share.voiceLog = log;
  function write(entry) {
    const p = plugin('VoiceLogs');
    if (!p) return;
    log.unshift({ at: new Date(), ...entry });
    log.length = Math.min(log.length, Math.round(Math.min(2000, Math.max(20, p.maxEntries))));
    share.voiceLogChanged?.();
  }
  share.before('VOICE_STATE_UPDATES', ({ voiceStates }) => {
    for (const now of voiceStates) share.quiet(changed, now);
  });
  function changed(now) {
    const mine = now.userId === share.me()?.id;
    // Another of your devices.
    if (mine && now.sessionId && now.sessionId !== share.store('SessionsStore')?.getSessionId?.() && now.sessionId !== share.store('AuthenticationStore')?.getSessionId?.()) return;
    const was = states()?.getVoiceStateForUser(now.userId);
    const from = was?.channelId ?? null, to = now.channelId ?? null, call = calling();
    // Someone can be in a call of another server's too, which is told apart by the server.
    if (from !== null && to === null && now.guildId && share.channel(from)?.guild_id !== now.guildId) return;
    const live = Boolean(now.selfStream), wasLive = Boolean(was?.selfStream);
    if (from === to && live === wasLive) return;
    const user = share.user(now.userId) ?? now.member?.user;
    const who = user ? share.nameOf(user, now.guildId) : now.userId;

    let p = plugin('VoiceLogs');
    if (p && (p.logAllServers || mine || (call !== null && (from === call || to === call)))) {
      if (from !== to) write({ who, userId: now.userId, from: from && place(from), to: to && place(to) });
      else write({ who, userId: now.userId, live, to: place(to) });
    }
    if (!mine && call !== null && (p = plugin('VoiceEvents'))) {
      const say = said => share.toast(said, { ms: 4000 });
      if (p.notifyJoin && from !== call && to === call) say(two(`${who} joined your call`, `${who} è entrato nella tua chiamata`));
      else if (p.notifyLeave && from === call && to !== call) say(two(`${who} left your call`, `${who} ha lasciato la tua chiamata`));
      else if (p.notifyStream && to === call && live !== wasLive) say(live ? two(`${who} is streaming`, `${who} è in diretta`) : two(`${who} stopped streaming`, `${who} ha finito la diretta`));
    }
    // When you choose to go, Discord has already let go of the channel.
    if (mine && call !== null && from === call && to !== call && (p = plugin('VoiceDisconnectAlert'))) {
      if (to !== null && p.notifyOnMove) share.toast(two(`You were moved to ${place(to)}`, `Ti hanno spostato in ${place(to)}`));
      if (to === null && p.notifyOnDisconnect) share.toast(two(`Your call in ${place(call)} ended`, `La tua chiamata in ${place(call)} è finita`), { kind: 'bad', ms: 9000 });
    }
    p = plugin('FollowVoiceUser');
    if (p && !mine && p.targetUserId.trim() === now.userId && to !== null && to !== call && (!p.onlyWhenInVoice || call !== null)) {
      const channel = share.channel(to);
      if (!channel || (channel.guild_id && !app.stores.PermissionStore.can(app.permissions?.CONNECT ?? 1048576n, channel))) return;
      share.toast(two(`Following ${who} to ${place(to)}`, `Seguo ${who} in ${place(to)}`));
      setTimeout(() => app.select.selectVoiceChannel(to));
    }
  }

  // Away from the computer.
  let away = false;
  setInterval(async () => {
    const p = plugin('AutoIdleMute');
    if (!p || !app.stores.SelectedChannelStore || calling() === null) { away = false; return; }
    const idle = await share.ask('idle');
    const minutes = Math.min(120, Math.max(1, p.idleMinutes));
    if (idle < minutes * 60) { away = false; return; }
    if (away) return;
    away = true;
    const media = share.store('MediaEngineStore');
    if (p.idleAction === 'fake_deafen') { if (!plugin('FakeDeafen')?.active) share.fakeDeafen(true); return; }
    if (p.idleAction === 'deafen' ? media.isSelfDeaf() : media.isSelfMute() || media.isSelfDeaf()) return;
    if (p.idleAction === 'deafen') app.voice.toggleSelfDeaf(); else app.voice.toggleSelfMute();
    share.toast(p.idleAction === 'deafen' ? two(`Away for ${minutes} minutes: sound off`, `Via da ${minutes} minuti: audio spento`) : two(`Away for ${minutes} minutes: microphone off`, `Via da ${minutes} minuti: microfono spento`));
  }, 5000);

  // Push to talk from any window.
  share.hear('talk', on => {
    if (share.store('MediaEngineStore')?.getMode() !== 'PUSH_TO_TALK' || engine() === undefined) return;
    share.piece('pushToTalk')?.(engine(), on);
  });

  // Louder than Discord lets a browser be: past 100 the sound goes through a gain of ours.
  let sink = null;
  const loud = new WeakMap();
  function louder(output) {
    const want = output.crepuscoloVolume ?? 100;
    let mine = loud.get(output);
    if (want <= 100 && !mine) return;
    if (!mine && output.stream.getAudioTracks().length > 0) {
      sink ??= new AudioContext();
      const source = sink.createMediaStreamSource(output.stream), gain = sink.createGain();
      source.connect(gain).connect(sink.destination);
      loud.set(output, mine = { source, gain });
    }
    if (!mine || !output.audioElement) return;
    const id = output.sinkId === 'default' || !output.sinkId ? '' : output.sinkId;
    if (sink.sinkId !== id) sink.setSinkId?.(id).catch(() => {});
    // One of the two plays, never both.
    const over = want > 100;
    mine.gain.gain.value = over && !output.mute ? want / 100 : 0;
    if (over) output.audioElement.muted = true;
  }
  share.louder = louder;
  function hookOutput(output) {
    let proto = output;
    while (proto && !Object.hasOwn(proto, 'updateAudioElement')) proto = Object.getPrototypeOf(proto);
    const own = proto && Object.getOwnPropertyDescriptor(proto, 'volume');
    if (!own?.set) return false;
    Object.defineProperty(proto, 'volume', { ...own, set(v) { this.crepuscoloVolume = Math.min(400, Math.max(0, v)); own.set.call(this, v); } });
    share.patch(proto, 'updateAudioElement', was => function () { was.call(this); share.quiet(louder, this); });
    share.patch(proto, 'destroy', was => function () { const mine = loud.get(this); if (mine) { mine.source.disconnect(); mine.gain.disconnect(); loud.delete(this); } return was.call(this); });
    return true;
  }
  let outputs = false;
  function hookConnection(connection) {
    let proto = connection;
    while (proto && !Object.hasOwn(proto, 'createOutput')) proto = Object.getPrototypeOf(proto);
    if (!proto || proto.crepuscolo) return;
    Object.defineProperty(proto, 'crepuscolo', { value: true });
    share.patch(proto, 'createOutput', was => function (id, ...more) {
      const r = was.call(this, id, ...more);
      const output = this.outputs?.[id];
      if (output && !outputs && (outputs = hookOutput(output))) output.volume = this.computeLocalVolume(id);
      return r;
    });
  }
  share.hookConnection = hookConnection;
  share.whenApp(() => { const e = engine(); e?.on?.('connection', hookConnection); e?.eachConnection?.(hookConnection); });
  // The sliders beside people and in the menus go to 200.
  share.live(() => share.volume?.(share.get('micVolume') / 100));

  // Soundboard sounds in your voice (src/page/mixer.js). Discord tells the others whose voice
  // is whose when it hears you talk, and it hears the microphone only. Without a word from
  // here, a sound played before you have said anything would reach nobody.
  share.live(() => { const p = plugin('SoundsInVoice'); if (p) share.sounds?.strength(p.strength / 100); });
  let held = null;
  let resting = null;
  function talk() {
    clearTimeout(resting);
    const mic = [...(engine()?.connections ?? [])].find(c => c.context === 'default')?.input?.audio;
    if (held?.mic === mic || !fn(mic, 'setSpeaking')) return false;
    rest();
    const mine = held = { mic, wanted: mic.speaking === true };
    const { setSpeaking, setPTTActive } = mic;
    mic.setSpeaking = on => {
      mine.wanted = on;
      if (mic.mute) share.sounds.hush();
      setSpeaking.call(mic, on || !mic.mute);
    };
    if (setPTTActive) mic.setPTTActive = on => { if (on) mine.wanted = true; setPTTActive.call(mic, on); };
    mic.setSpeaking(mine.wanted);
    return !mine.wanted;
  }
  /** Discord's own word again. */
  function rest() {
    if (held === null) return;
    const { mic, wanted } = held;
    held = null;
    delete mic.setSpeaking;
    delete mic.setPTTActive;
    mic.setSpeaking(wanted);
  }
  let warned = false;
  share.whenApp(() => share.sounds?.listen(what => {
    if (what === 'on') { warned = false; return share.quiet(talk) === true; }
    if (what === 'off') { clearTimeout(resting); resting = setTimeout(() => share.quiet(rest), 200); }
    if (what === 'muted' && !warned) {
      warned = true;
      share.toast(two('You’re muted, so that sound went the usual way: who turned their soundboard down didn’t hear it.', 'Sei mutato, quindi quel suono è passato dalla via normale: chi ha abbassato la soundboard non l’ha sentito.'));
    }
    return false;
  }));

  // Streams. Each quality is asked for only if Discord gives it to this account.
  const WANTED = { '1080p60': [1080, 60], '1440p60': [1440, 60], source60: [0, 60], '720p30': [720, 30] };
  function quality() {
    const p = plugin('StreamQualityBoost');
    const allowed = p && share.piece('streamAllowed');
    if (!allowed) return null;
    const [resolution, fps] = WANTED[p.defaultPreset];
    const size = r => (r === 0 ? 9999 : r);
    const guild = share.guild(share.channel(calling())?.guild_id);
    const all = [0, 1440, 1080, 720, 480].flatMap(r => [60, 30].map(f => [r, f])).filter(([r, f]) => size(r) <= size(resolution) && f <= fps);
    const [r, f] = all.find(([r, f]) => allowed(3, r, f, share.me(), guild?.premiumTier, share.channel(calling())) === true) ?? [720, 30];
    return { resolution: r, fps: f };
  }
  share.streamQuality = quality;
  function prefer() {
    const q = quality();
    const now = q && share.store('ApplicationStreamingSettingsStore')?.getState();
    if (!now || (now.preset === 3 && now.resolution === q.resolution && now.fps === q.fps)) return;
    share.piece('streamSettings')?.({ preset: 3, resolution: q.resolution, frameRate: q.fps, noTrack: true });
  }
  share.after('VOICE_CHANNEL_SELECT', ({ channelId }) => { if (channelId) setTimeout(prefer); });
  let preset = null;
  share.live(() => { const p = plugin('StreamQualityBoost')?.defaultPreset ?? null; if (p !== preset && app.dispatcher && calling()) setTimeout(prefer); preset = p; });
  // In a browser Discord always starts at 30 frames, whatever was chosen: it is told ours
  // as it asks for the screen, and again once it has it.
  const capture = MediaDevices.prototype.getDisplayMedia;
  MediaDevices.prototype.getDisplayMedia = async function (options, ...more) {
    const q = share.quiet(quality);
    if (!q || !options || typeof options.video !== 'object') return capture.call(this, options, ...more);
    const height = q.resolution || Math.round(screen.height * devicePixelRatio);
    const stream = await capture.call(this, { ...options, video: { ...options.video, width: { ideal: Math.round(height * 16 / 9) }, height: { ideal: height }, frameRate: { ideal: q.fps, max: q.fps } } }, ...more);
    prefer();
    return stream;
  };
  share.myStream = () => share.store('ApplicationStreamingStore')?.getCurrentUserActiveStream?.() ?? null;
  share.stopStream = () => {
    const s = share.myStream();
    if (s) share.dispatch({ type: 'STREAM_STOP', streamKey: s.guildId ? `guild:${s.guildId}:${s.channelId}:${s.ownerId}` : `call:${s.channelId}:${s.ownerId}`, appContext: 'APP' });
  };
  share.startStream = () => {
    const channel = share.channel(calling());
    if (channel) share.piece('shareScreen')?.(channel.guild_id ?? null, channel.id, []);
  };

  // What is really going out, next to the call.
  const live = node('div', { className: 'crepuscolo-live' });
  share.liveNow = () => {
    const s = share.store('RTCDebugStore')?.getOutboundStats?.('stream');
    return s?.resolution?.height ? s : null;
  };
  const kilobits = () => { const out = share.quiet(() => share.store('RTCDebugStore').getAllStats('stream')[0]?.rtp?.outbound?.find(o => o.type === 'video')); return out?.bitrate ? Math.round(out.bitrate / 1000) : 0; };
  share.liveText = () => {
    const s = share.liveNow();
    if (!s) return null;
    const rate = kilobits();
    return `${s.resolution.width}×${s.resolution.height}, ${Math.round(s.fps || 0)} FPS${rate ? `, ${rate} kbps` : ''}${s.codec ? `, ${s.codec}` : ''}`;
  };
  setInterval(() => {
    const said = plugin('StreamQualityBoost')?.showHud && share.myStream() ? share.quiet(share.liveText) : null;
    const status = said && document.querySelector('[class^="panels_"] [class*="rtcConnectionStatus_"]')?.parentElement;
    if (!status) return live.remove();
    if (live.textContent !== said) live.textContent = said;
    if (live.parentNode !== status) status.append(live);
  }, 1000);

  share.style('voice', `
    .crepuscolo-clock { margin-inline-start: 6px; font-variant-numeric: tabular-nums; opacity: .75; }
    .crepuscolo-live { color: #ff8d85; font-size: 12px; font-variant-numeric: tabular-nums; }`);

  // Everyone in the voice channels.
  const MOVE = () => app.permissions?.MOVE_MEMBERS ?? 16777216n;
  async function send(guildId, users, channelId) {
    let done = 0;
    for (const id of users) {
      try { await app.rest.patch({ url: `/guilds/${guildId}/members/${id}`, body: { channel_id: channelId } }); done++; } catch { /* gone, or above you */ }
      await share.wait(350);
    }
    return done;
  }
  const inside = channelId => Object.keys(states()?.getVoiceStatesForChannel(channelId) ?? {});
  share.menu('channel-context', (pointed, item) => {
    const { channel } = share.propsNear(pointed, ['channel']);
    if (!channel || ![2, 13].includes(channel.type) || !app.stores.PermissionStore.can(MOVE(), channel)) return [];
    const guildId = channel.guild_id;
    const here = inside(channel.id);
    const elsewhere = Object.values(states()?.getVoiceStates(guildId) ?? {}).filter(s => s.channelId && s.channelId !== channel.id).map(s => s.userId);
    return [
      elsewhere.length > 0 && item('bring', two('Move everyone here', 'Sposta tutti qui'), async () => {
        const n = await send(guildId, elsewhere, channel.id);
        share.toast(two(`${n} of ${elsewhere.length} moved to ${channel.name}`, `${n} su ${elsewhere.length} spostati in ${channel.name}`));
      }),
      here.length > 0 && item('send-off', two('Disconnect everyone', 'Disconnetti tutti'), async () => {
        if (!await share.ui.sure(two('Disconnect everyone?', 'Disconnettere tutti?'), two(`${here.length} people leave ${channel.name}.`, `${here.length} ${here.length === 1 ? 'persona esce' : 'persone escono'} da ${channel.name}.`), two('Disconnect', 'Disconnetti'))) return;
        const others = here.filter(id => id !== share.me().id);
        const n = await send(guildId, others, null);
        if (others.length < here.length) app.select.disconnect ? app.select.disconnect() : app.select.selectVoiceChannel(null);
        share.toast(two(`${n + here.length - others.length} disconnected`, `${n + here.length - others.length} disconnessi`));
      }, { color: 'danger' }),
    ].filter(Boolean);
  });
})(globalThis.crepuscolo ??= {});
