// People and accounts: more in profiles, notes that stay here, what you are doing, and
// moving between accounts.
(function (share) {
  'use strict';

  const { text, node, plugin, two, app } = share;
  const ui = share.ui;

  // Profiles: when the account was made, its pictures, your note.
  const CDN = 'https://cdn.discordapp.com';
  const moving = hash => String(hash).startsWith('a_');
  const avatar = (user, guildId) => {
    const own = guildId && share.store('GuildMemberStore')?.getMember(guildId, user.id)?.avatar;
    if (own) return `${CDN}/guilds/${guildId}/users/${user.id}/avatars/${own}.${moving(own) ? 'gif' : 'png'}?size=1024`;
    return user.avatar ? `${CDN}/avatars/${user.id}/${user.avatar}.${moving(user.avatar) ? 'gif' : 'png'}?size=1024` : `${CDN}/embed/avatars/${Number(BigInt(user.id) >> 22n) % 6}.png`;
  };
  const banner = user => {
    const hash = share.store('UserProfileStore')?.getUserProfile(user.id)?.banner ?? user.banner;
    return hash ? `${CDN}/banners/${user.id}/${hash}.${moving(hash) ? 'gif' : 'png'}?size=1024` : null;
  };

  share.pictures = { avatar, banner };

  /** Write a note about a person, or about a channel or a server when it has a `name`. */
  function note(user, name = share.nameOf(user)) {
    const was = share.get('notes')[user.id] ?? '';
    const area = node('textarea', { value: was, maxLength: 4000, autofocus: true, placeholder: two('What you want to remember', 'Quello che vuoi ricordare'), style: 'min-height: 130px' });
    const keep = () => {
      const notes = { ...share.get('notes') };
      if (area.value.trim()) notes[user.id] = area.value.trim(); else delete notes[user.id];
      share.set({ notes });
      document.querySelectorAll('.crepuscolo-profile').forEach(e => e.remove());
      share.redraw();
      share.look();
    };
    ui.dialog({ title: two(`Note about ${name}`, `Nota su ${name}`), wide: 460,
      fill: body => body.append(node('p', { textContent: two('It stays on this computer. Discord never gets it.', 'Resta in questo computer. Discord non la riceve.') }), area),
      foot: d => [ui.button(two('Cancel', 'Annulla'), () => d.close(), 'quiet'), ui.button(two('Save', 'Salva'), () => { keep(); d.close(); })] });
  }
  share.note = note;

  const link = (label, click) => node('button', { type: 'button', textContent: label, onclick: event => { event.stopPropagation(); click(); } });
  share.watch('[class*="user-profile-popout"] [class*="usernameAndPronounsRow_"], [class*="user-profile-modal"] [class*="usernameAndPronounsRow_"], [class*="user-profile-sidebar"] [class*="usernameAndPronounsRow_"]', row => {
    const about = plugin('CreationDate'), notes = plugin('UserNotes');
    const had = row.parentElement.querySelector(':scope > .crepuscolo-profile');
    const { user } = share.propsNear(row, ['user']);
    if ((!about && !notes) || !user?.id) return had?.remove();
    const mine = notes ? share.get('notes')[user.id] ?? '' : '';
    const key = `${user.id} ${about?.showCreationDate} ${about?.showCopyAssetUrls} ${notes !== null} ${mine} ${banner(user)}`;
    if (had?.dataset.key === key) return;
    had?.remove();
    const flag = about?.showCopyAssetUrls;
    const links = [
      flag && link(two('Copy avatar', 'Copia avatar'), () => share.copy(avatar(user, share.hereGuild()))),
      flag && banner(user) && link(two('Copy banner', 'Copia banner'), () => share.copy(banner(user))),
      notes && link(mine ? two('Change note', 'Cambia nota') : two('Private note', 'Nota privata'), () => note(user)),
    ].filter(Boolean);
    row.after(node('div', { className: 'crepuscolo-profile', 'data-key': key },
      about?.showCreationDate && node('div', { textContent: two(`Account made on ${share.bornOn(user.id)}`, `Account creato il ${share.bornOn(user.id)}`) }),
      mine && node('div', { className: 'crepuscolo-note', textContent: mine }),
      links.length > 0 && node('div', { className: 'crepuscolo-links' }, links)));
  });
  share.style('profiles', `
    .crepuscolo-profile { display: grid; gap: 6px; margin: 8px 0 4px; color: var(--text-muted, #b3a3a5); font-size: 13px; line-height: 1.35; }
    .crepuscolo-note { padding: 8px 10px; border-radius: 8px; background: rgb(255 235 235 / .06); color: var(--text-default, #efe6e7); white-space: pre-wrap; overflow-wrap: anywhere; max-height: 130px; overflow-y: auto; }
    .crepuscolo-links { display: flex; flex-wrap: wrap; gap: 4px 14px; }
    .crepuscolo-links button { padding: 0; background: none; color: var(--text-link, #ff8d85); font: inherit; font-weight: 500; }
    .crepuscolo-links button:hover { text-decoration: underline; }
    .crepuscolo-links button:focus-visible { outline: 2px solid currentcolor; outline-offset: 2px; border-radius: 3px; }`);
  share.menu(id => id === 'user-context' || id === 'user-profile-overflow-menu' || id === 'user-bot-profile-overflow-menu', (pointed, item, props) => {
    const { user } = share.propsNear(pointed, ['user']);
    if (!plugin('UserNotes') || !user?.id) return [];
    return [item('note', two('Private note', 'Nota privata'), () => note(share.user(user.id) ?? user))];
  });

  // What you are doing, told as Discord's own app would.
  const PAGE = 'crepuscolo';
  const said = new Map(); // where it comes from → what
  const tell = (socketId, activity, pid = 1) => {
    if (activity === null && !said.has(socketId)) return;
    if (activity === null) said.delete(socketId); else said.set(socketId, activity);
    share.dispatch({ type: 'LOCAL_ACTIVITY_UPDATE', socketId, pid, activity });
  };
  const outside = /^https?:\/\//i;
  const pictures = new Map();
  /** An address, or the name of a picture of the app's, as Discord wants it. */
  async function picture(appId, name) {
    if (!name) return undefined;
    if (/^(mp:|spotify:|twitch:|youtube:|\d{17,20}$)/.test(name)) return name;
    if (!appId) return undefined;
    const key = `${appId} ${name}`;
    if (!pictures.has(key)) pictures.set(key, (async () => {
      try {
        if (outside.test(name)) {
          const { body } = await app.rest.post({ url: `/applications/${appId}/external-assets`, body: { urls: [name] } });
          return body[0]?.external_asset_path ? `mp:${body[0].external_asset_path}` : undefined;
        }
        const { body } = await app.rest.get({ url: `/oauth2/applications/${appId}/assets` });
        return body.find(a => a.name === name)?.id;
      } catch { pictures.delete(key); return undefined; }
    })());
    return pictures.get(key);
  }
  const names = new Map();
  async function appName(id) {
    if (!names.has(id)) names.set(id, app.rest.get({ url: `/applications/${id}/rpc` }).then(({ body }) => body.name, () => { names.delete(id); return null; }));
    return names.get(id);
  }
  const time = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? (n < 1e12 ? n * 1000 : n) : undefined; };
  const kept = o => { const e = Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && v !== null); return e.length ? Object.fromEntries(e) : undefined; };
  const words = v => (typeof v === 'string' && v.trim().length > 1 ? v.trim().slice(0, 128) : undefined);

  const turns = new Map();
  share.hear('game', async ({ socketId, clientId, pid, activity }) => {
    const turn = (turns.get(socketId) ?? 0) + 1;
    turns.set(socketId, turn);
    if (!app.dispatcher) return;
    if (activity === null) { turns.delete(socketId); return tell(socketId, null, pid ?? 0); }
    const name = await appName(clientId);
    if (name === null) return;
    const assets = activity.assets ?? {}, buttons = (Array.isArray(activity.buttons) ? activity.buttons : []).filter(b => words(b?.label) && outside.test(b.url)).slice(0, 2);
    const made = {
      name, application_id: clientId, type: [0, 2, 3, 5].includes(activity.type) ? activity.type : 0, flags: activity.instance ? 1 : 0,
      details: words(activity.details), state: words(activity.state),
      timestamps: kept({ start: time(activity.timestamps?.start), end: time(activity.timestamps?.end) }),
      assets: kept({ large_image: await picture(clientId, assets.large_image), large_text: words(assets.large_text), small_image: await picture(clientId, assets.small_image), small_text: words(assets.small_text) }),
      party: activity.party?.id ? kept({ id: String(activity.party.id), size: Array.isArray(activity.party.size) ? activity.party.size.slice(0, 2).map(Number) : undefined }) : undefined,
      ...(buttons.length && { buttons: buttons.map(b => b.label.slice(0, 32)), metadata: { button_urls: buttons.map(b => b.url) } }),
    };
    // Another thing may have been said, or the game closed, meanwhile.
    if (turns.get(socketId) === turn) tell(socketId, kept(made), pid);
  });

  // Yours, in your own words.
  const KINDS = [[0, 'Playing', 'Sta giocando a'], [2, 'Listening to', 'Ascolta'], [3, 'Watching', 'Guarda'], [5, 'Competing in', 'Gareggia in'], [1, 'Streaming', 'In diretta su']];
  share.presenceKinds = KINDS;
  const began = Date.now();
  let asked = 0;
  async function present() {
    const p = share.get('presence');
    const turn = ++asked;
    if (!plugin('CustomRPC') || !p.on || !p.name.trim()) return tell(PAGE, null);
    const appId = /^\d{15,21}$/.test(p.app.trim()) ? p.app.trim() : undefined;
    const buttons = [[p.button1, p.link1], [p.button2, p.link2]].filter(([l, u]) => l.trim() && outside.test(u.trim()));
    const midnight = new Date(); midnight.setHours(0, 0, 0, 0);
    const start = { now: began, since: p.since || began, clock: midnight.getTime() }[p.timer];
    const stream = /^https:\/\/(www\.)?(twitch\.tv|youtube\.com|youtu\.be)\//.test(p.url.trim());
    // Discord leaves out what has no application; 0 is nobody's.
    const activity = kept({
      name: p.name.trim().slice(0, 128), type: p.type, flags: 0, application_id: appId ?? '0', created_at: began,
      url: p.type === 1 ? (stream ? p.url.trim() : 'https://twitch.tv/discord') : undefined,
      details: words(p.details), state: words(p.state), timestamps: kept({ start }),
      assets: kept({ large_image: await picture(appId, p.large.trim()), large_text: words(p.largeText), small_image: await picture(appId, p.small.trim()), small_text: words(p.smallText) }),
      party: p.partyNow > 0 && p.partyMost >= p.partyNow ? { id: 'crepuscolo-party', size: [p.partyNow, p.partyMost] } : undefined,
      ...(appId && buttons.length && { buttons: buttons.map(([l]) => l.trim().slice(0, 32)), metadata: { button_urls: buttons.map(([, u]) => u.trim()) } }),
    });
    if (turn === asked) tell(PAGE, activity);
  }
  let shown = '';
  function presentIfNew() {
    if (!app.dispatcher || !share.me()) return;
    const now = JSON.stringify([share.get('presence'), plugin('CustomRPC') !== null]);
    if (now === shown) return;
    shown = now;
    present();
  }
  share.presentAgain = () => { shown = ''; presentIfNew(); };
  let first = true;
  share.after('CONNECTION_OPEN', begin);
  share.whenApp(() => { if (share.store('ConnectionStore')?.isConnected?.() ?? share.me()) begin(); });
  function begin() {
    // Off until asked for again, if that is what was chosen.
    if (first && !share.get('plugins').CustomRPC.autoApply && share.get('presence').on) share.set({ presence: { ...share.get('presence'), on: false } });
    first = false;
    setTimeout(share.presentAgain, 500);
  }
  share.live(() => { if (!first) presentIfNew(); });

  // More accounts. Discord throws away the sixth, and its login, as soon as it connects, so
  // this stands in front of that from the moment that part of Discord's exists.
  share.early('displayName="MultiAccountStore"', found => {
    const store = found.find(v => typeof v?.getValidUsers === 'function');
    const handlers = [...store._dispatcher._actionHandlers._nodes.values()].find(n => n.name === 'MultiAccountStore')?.actionHandler;
    const was = handlers.CONNECTION_OPEN;
    handlers.CONNECTION_OPEN = action => {
      const p = plugin('MoreAccounts');
      const list = store.getUsers();
      if (!p || list.length < 5) return was(action);
      const all = [...list], me = action.user.id;
      // Discord sees only the account that is connecting; the others wait outside.
      list.splice(0, list.length, ...all.filter(u => u.id === me));
      const r = was(action);
      const now = store.getUsers(), mine = now.find(u => u.id === me);
      const next = all.some(u => u.id === me) ? all.map(u => (u.id === me ? mine : u)) : [...all, mine];
      now.splice(0, now.length, ...next);
      const over = next.filter(u => u.id !== me).slice(Math.max(p.maxAccounts, 5) - 1);
      if (over.length > 0) setTimeout(() => { for (const u of over) share.dispatch({ type: 'MULTI_ACCOUNT_REMOVE_ACCOUNT', userId: u.id }); });
      return r;
    };
    store._dispatcher._actionHandlers._invalidateCaches?.();
  });

  // In with a token. It's read here only to say whose it is; Discord does the rest, as when
  // you change account. It's never written down, shown again or put in a log.
  const forget = new Set();
  share.after('CONNECTION_OPEN', ({ user }) => {
    if (!forget.delete(user.id)) return;
    // Out of the list at once; the session itself goes on until Crepuscolo closes.
    const list = share.store('MultiAccountStore').getUsers();
    const at = list.findIndex(u => u.id === user.id);
    if (at >= 0) list.splice(at, 1);
  });
  share.tokenLogin = () => {
    const p = plugin('TokenLogin');
    if (!p) return share.toast(two('“Log in with a token” is off, in the plugins', '«Accesso con token» è spento, nei plugin'));
    let read = { error: 'empty' };
    let keep = p.rememberByDefault;
    const box = node('input', { type: 'password', autocomplete: 'off', spellcheck: false, autofocus: true, 'aria-label': 'Token' });
    const whose = node('p', {});
    const why = { empty: two('Only for accounts of yours. Whoever has a token is in that account: never paste one somebody sent you, and never give yours away.', 'Solo per account tuoi. Chi ha un token è dentro quell’account: non incollare mai quello mandato da qualcuno, e non dare mai il tuo.'),
      short: two('It’s too short to be a token', 'È troppo corto per essere un token'), format: two('A token has three parts with a dot between them', 'Un token ha tre parti separate da un punto') };
    const look = () => {
      read = text.token(box.value);
      go.disabled = !read.token;
      if (read.error) { whose.textContent = why[read.error]; return; }
      const known = read.id && share.user(read.id);
      whose.textContent = read.id ? two(`Account ${known ? `${share.nameOf(known)}, ` : ''}${read.id}, made on ${share.bornOn(read.id)}. Nothing has been sent yet.`, `Account ${known ? `${share.nameOf(known)}, ` : ''}${read.id}, creato il ${share.bornOn(read.id)}. Non è ancora partito niente.`)
        : two('It looks like a token, but it doesn’t say whose. Nothing has been sent yet.', 'Sembra un token, ma non dice di chi è. Non è ancora partito niente.');
    };
    const go = ui.button(two('Log in', 'Entra'), () => {
      const { token, id } = read;
      box.value = '';
      read = { error: 'empty' };
      d.close();
      const session = share.piece('session');
      if (!token || !session) return share.toast(two('Discord isn’t ready yet', 'Discord non è ancora pronto'), { kind: 'bad' });
      if (!keep && id) forget.add(id);
      Promise.resolve(share.me() ? session.switchAccountToken(token) : session.loginToken(token, true)).catch(() => share.toast(two('Discord didn’t accept it', 'Discord non l’ha accettato'), { kind: 'bad' }));
    });
    const show = ui.button(two('Show', 'Mostra'), () => { const off = box.type === 'password'; box.type = off ? 'text' : 'password'; show.textContent = off ? two('Hide', 'Nascondi') : two('Show', 'Mostra'); }, 'quiet');
    box.addEventListener('input', look);
    box.addEventListener('keydown', event => { if (event.key === 'Enter' && read.token) go.click(); });
    look();
    const d = ui.dialog({ title: two('Log in with a token', 'Accesso con token'), wide: 500, fill: body => {
      box.style.flex = '1';
      body.append(node('div', { style: 'display: flex; gap: 8px; margin-bottom: 4px' }, box, show), whose,
        ui.toggle(two('Keep it among your accounts', 'Tienilo tra i tuoi account'), two('Discord keeps it, in “Switch accounts”.', 'Lo conserva Discord, in «Cambia account».'), keep, on => { keep = on; }));
      if (p.allowCopyActiveToken && share.me()) body.append(ui.row(two('Your own token', 'Il tuo token'), two('Whoever has it is in your account.', 'Chi ce l’ha è dentro al tuo account.'), ui.button(two('Copy', 'Copia'), copyMine, 'quiet')));
    }, foot: () => [go] });
  };
  async function copyMine() {
    if (share.streaming()) return share.toast(two('Not while streamer mode is on', 'Non con la modalità streamer accesa'), { kind: 'bad' });
    if (!await ui.sure(two('Copy your token?', 'Copiare il tuo token?'), two('With it anyone gets into your account without a password. Paste it only where you know what happens to it.', 'Con quello chiunque entra nel tuo account senza password. Incollalo solo dove sai che fine fa.'), two('Copy', 'Copia'))) return;
    const token = share.piece('tokens')?.getToken();
    if (token) share.copy(token, two('Token copied. Changing your password makes it useless.', 'Token copiato. Se cambi password non vale più.'));
  }

  /** The accounts Discord keeps, and going to one. */
  share.accounts = () => share.store('MultiAccountStore')?.getUsers() ?? [];
  share.switchTo = async id => {
    const token = share.piece('tokens')?.getToken(id);
    if (!token) return share.toast(two('Discord doesn’t have that login any more: add the account again', 'Discord non ha più quell’accesso: aggiungi di nuovo l’account'), { kind: 'bad' });
    share.dispatch({ type: 'MULTI_ACCOUNT_SWITCH_START', targetUserId: id, location: null, lastChannelId: share.here() });
    await share.piece('session').switchAccountToken(token);
  };
})(globalThis.crepuscolo ??= {});
