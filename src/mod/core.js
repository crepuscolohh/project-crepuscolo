// What the plugins stand on. This part runs among Discord's own scripts: it finds the
// pieces of Discord's app it needs by what they can do (their names change every week),
// and when one can't be found only the plugins that need it do nothing.
(function (share) {
  'use strict';

  const fn = (v, name) => typeof v[name] === 'function';
  const quiet = (f, ...a) => { try { return f(...a); } catch (e) { console.warn('Crepuscolo:', e); return undefined; } };
  share.quiet = quiet;
  share.wait = ms => new Promise(done => setTimeout(done, ms));

  // What the program outside tells the page.
  const ears = {};
  share.hear = (name, then) => { (ears[name] ??= []).push(then); };
  share.heard = (name, data) => { for (const then of ears[name] ?? []) quiet(then, data); };

  // Settings. A change is seen by everyone at once and saved behind.
  let settings = null;
  let bridge = null;
  const watchers = new Set();
  share.get = key => settings[key];
  /** The plugin's settings while it is on, or null. */
  share.plugin = id => (settings?.plugins[id].on ? settings.plugins[id] : null);
  share.set = change => {
    const plugins = { ...settings.plugins };
    for (const [id, mine] of Object.entries(change.plugins ?? {})) plugins[id] = { ...plugins[id], ...mine };
    settings = { ...settings, ...change, plugins };
    for (const w of watchers) quiet(w);
    return bridge.set(change);
  };
  // The program outside changed one itself.
  share.hear('settings', now => { settings = now; for (const w of watchers) quiet(w); });
  share.setPlugin = (id, change) => share.set({ plugins: { [id]: change } });
  /** Run `then` now and after every change of the settings. */
  share.live = then => { watchers.add(then); if (settings !== null) quiet(then); };
  /** Ask the program outside the page. */
  share.ask = (name, data) => bridge.ask(name, data);

  const italian = () => /^it\b/i.test(document.documentElement.lang || navigator.language);
  share.lang = () => (italian() ? 'it' : 'en');
  share.locale = () => document.documentElement.lang || navigator.language;
  /** `{en, it}` in Discord's language. */
  share.say = words => words[share.lang()];
  share.two = (en, it) => share.say({ en, it });

  // Discord's app.
  const has = (...names) => v => names.every(n => fn(v, n));
  const PIECES = {
    dispatcher: has('dispatch', 'subscribe', 'addInterceptor'),
    messages: has('sendMessage', 'editMessage', 'startEditMessage', 'deleteMessage'),
    voice: has('toggleSelfMute', 'toggleSelfDeaf', 'setOutputVolume'),
    select: has('selectVoiceChannel', 'selectChannel'),
    rest: v => has('get', 'post', 'put', 'patch', 'del')(v) && Object.keys(v).length < 8,
    session: has('loginToken', 'switchAccountToken'),
    tokens: has('getToken', 'setToken', 'encryptAndStoreTokens'),
    uploads: has('addFiles', 'clearAll', 'setUploads'),
    uploader: has('uploadFiles', 'stageAttachmentFiles'),
    guilds: has('toggleGuildFolderExpand', 'setGuildFolderExpanded'),
    streamer: v => has('setEnabled', 'update')(v) && String(v.update).includes('STREAMER_MODE_UPDATE'),
    sounds: has('toggleDisableAllSounds'),
    appearance: has('updateTheme', 'updateLocale'),
    permissions: v => typeof v.VIEW_CHANNEL === 'bigint' && typeof v.CONNECT === 'bigint',
    react: v => fn(v, 'createElement') && fn(v, 'useState') && fn(v, 'Fragment') === false && 'version' in v,
    account: v => fn(v, 'updateAsync') && String(v.ProtoClass?.typeName).endsWith('.PreloadedUserSettings'),
    confirm: has('confirmDelete', 'confirmPin'),
    notices: has('requestPermission', 'showNotification', 'playNotificationSound'),
    guildSettings: has('updateGuildNotificationSettings', 'updateChannelOverrideSettings'),
  };
  // Functions that stand alone, told by what is written in them.
  const LOOSE = {
    go: ['transitionTo - Transitioning to'],
    markRead: ['type:"BULK_ACK"'],
    startStream: ['type:"STREAM_START"'],
    streamSettings: ['type:"STREAM_UPDATE_SETTINGS"'],
    pushToTalk: ['type:"PUSH_TO_TALK_STATE_CHANGE"'],
    openLink: ['sanitizeUrl', 'shouldConfirm', 'trusted'],
    shareScreen: ['isPlatformEmbedded', 'getDesktopSource(', 'soundshareEnabled:!0'],
    streamAllowed: ['canStreamWithSettings', 'guildPremiumTier', 'resolution'],
    putReaction: ['userHasReactedWithEmoji', '"MESSAGE_REACTION_ADD"'],
    takeReaction: ['"MESSAGE_REACTION_REMOVE"', 'useTypeEndpoint'],
    setStatus: ['nextStatus', 'statusExpiresAtMs', 'updateAsync("status"'],
  };
  const stores = {};
  const app = { stores, all: {}, jsx: [], hubs: new Set() };
  share.app = app;
  let req = null;

  function runtime() {
    const found = [];
    const chunk = window.webpackChunkdiscord_app;
    if (!chunk) return null;
    chunk.push([[Symbol('crepuscolo')], {}, r => { found.push(r); }]);
    chunk.pop();
    return found.reduce((best, r) => (r?.c && r.m && (!best || Object.keys(r.c).length > Object.keys(best.c).length) ? r : best), null);
  }

  // Discord's texts answer to any name at all, so they look like everything.
  const anything = v => { try { return v.__crepuscolo__ !== undefined; } catch { return true; } };
  const known = new Set();
  let ready = false;

  /** Look through the modules that weren't looked at yet. */
  function search() {
    // Discord starts in pieces: the one with the app may not be there yet at first.
    if (!ready) { const now = runtime(); if (now !== req) { req = now; known.clear(); } }
    if (req === null) return;
    const wanted = Object.entries(PIECES).filter(([name]) => !(name in app));
    const loose = Object.entries(LOOSE).filter(([name]) => !(name in app));
    const look = v => {
      if (v === null || typeof v !== 'object' || anything(v)) return;
      try {
        if (fn(v, 'getName') && '_dispatchToken' in v) { const n = v.getName(); if (!(n in stores)) stores[n] = v; return; }
        if (fn(v, 'dispatchToLastSubscribed')) app.hubs.add(v);
        for (const [name, is] of wanted) if (!(name in app) && is(v)) app[name] = v;
      } catch { /* not one of ours */ }
    };
    for (const id in req.c) {
      const module = req.c[id];
      if (known.has(id) || module.loaded === false) continue;
      known.add(id);
      const e = module.exports;
      if (e === null || e === undefined || (typeof e !== 'object' && typeof e !== 'function') || e === window || anything(e)) continue;
      look(e);
      if (typeof e.jsx === 'function' && typeof e.jsxs === 'function') app.jsx.push(e);
      for (const k in e) {
        let v;
        try { v = e[k]; } catch { continue; }
        if (typeof v === 'object') look(v);
        else if (typeof v === 'function' && loose.length) {
          let source = null;
          for (const [name, marks] of loose) if (!(name in app)) { source ??= Function.prototype.toString.call(v); if (marks.every(m => source.includes(m))) app[name] = v; }
        }
      }
    }
  }
  /** The piece called `name`; parts of Discord that load later are looked for again. */
  let last = 0;
  share.piece = name => {
    if (!(name in app) && Date.now() - last > 1000) { last = Date.now(); quiet(search); }
    return app[name];
  };
  // Some stores aren't handed to anyone, but they all sign themselves in one list.
  const everyStore = () => { for (const s of Object.values(stores)) if (fn(s.constructor, 'getAll')) return s.constructor.getAll(); return []; };
  share.store = name => {
    if (stores[name]) return stores[name];
    const found = quiet(() => everyStore().find(s => s.getName() === name));
    if (found) stores[name] = found; else share.piece(`store ${name}`);
    return stores[name];
  };

  // Some of Discord's parts have to be met as they are made: `early(mark, then)` gives what
  // the module with `mark` in it exports, before anything else sees it.
  const early = [];
  share.early = (mark, then) => { early.push([mark, then]); };
  function meet() {
    const look = chunk => {
      const modules = chunk?.[1];
      if (early.length === 0 || modules === null || typeof modules !== 'object') return;
      for (const id in modules) {
        const was = modules[id];
        if (typeof was !== 'function') continue;
        const source = Function.prototype.toString.call(was);
        for (const one of early) {
          if (!source.includes(one[0])) continue;
          early.splice(early.indexOf(one), 1);
          if (early.length === 0) delete Function.prototype.m;
          modules[id] = function (module, exports, req) {
            const r = was.apply(this, arguments);
            quiet(() => { const e = module.exports ?? exports; one[1]([e, ...Object.values(e)]); });
            return r;
          };
          break;
        }
      }
    };
    // Modules come with Webpack itself, which hangs them on its own function as `m`…
    Object.defineProperty(Function.prototype, 'm', { configurable: true, set(modules) {
      Object.defineProperty(this, 'm', { value: modules, configurable: true, enumerable: true, writable: true });
      quiet(look, [0, modules]);
    } });
    // …and in pieces after it.
    const chunks = window.webpackChunkdiscord_app ??= [];
    chunks.forEach(look);
    // Webpack puts its own `push` in place of the list's, and calls the one it found there.
    const watching = real => function (...a) { quiet(look, a[0]); return real.apply(this, a); };
    let now = watching(Array.prototype.push);
    Object.defineProperty(chunks, 'push', { configurable: true, enumerable: false, get: () => now, set: to => { now = watching(to); } });
  }

  const readers = [];
  /** Run `then` once Discord's app is there. */
  share.whenApp = then => { if (ready) quiet(then); else readers.push(then); };

  /** Run `then(...stores)` once these stores are there: some come later than the app. */
  share.whenStores = (names, then) => share.whenApp(() => {
    const look = () => { const found = names.map(share.store); if (found.every(Boolean)) quiet(then, ...found); else setTimeout(look, 500); };
    look();
  });

  function begin() {
    const need = () => ['dispatcher', 'messages', 'react'].every(n => n in app) && app.jsx.length > 0 && stores.MessageStore && stores.UserStore && stores.ChannelStore;
    let tries = 0;
    const look = () => {
      quiet(search);
      // Only once the app is really running; the login page has less of it, and may be there for long.
      if (!need()) return setTimeout(look, ++tries < 400 ? 250 : 2000);
      ready = true;
      hookActions();
      app.jsx.forEach(hookMenus);
      for (const r of readers.splice(0)) quiet(r);
    };
    setTimeout(look, 250);
  }

  // What happens in the app. `before` may stop it by returning true.
  const befores = {};
  share.before = (type, then) => { (befores[type] ??= []).push(then); };
  function hookActions() {
    app.dispatcher.addInterceptor(action => {
      let stop = false;
      for (const then of befores[action.type] ?? []) if (quiet(then, action) === true) stop = true;
      return stop;
    });
  }
  share.after = (type, then) => share.whenApp(() => app.dispatcher.subscribe(type, action => { quiet(then, action); }));
  share.dispatch = action => app.dispatcher.dispatch(action);
  /** Put `make(what the store does)` in place of what the store does when `type` happens. */
  share.around = (store, type, make) => {
    const handlers = app.dispatcher._actionHandlers;
    for (const node of handlers._nodes.values()) {
      if (node.name === store && node.actionHandler[type]) { node.actionHandler[type] = make(node.actionHandler[type]); handlers._invalidateCaches(); return true; }
    }
    return false;
  };
  /** Put `make(old)` in place of a method. */
  share.patch = (object, name, make) => { const was = object?.[name]; if (typeof was === 'function') object[name] = make(was); };

  const me = () => stores.UserStore?.getCurrentUser?.();
  share.me = me;
  share.user = id => stores.UserStore?.getUser(id);
  share.channel = id => stores.ChannelStore?.getChannel(id);
  share.guild = id => stores.GuildStore?.getGuild(id);
  share.here = () => stores.SelectedChannelStore?.getChannelId() ?? null;
  share.hereGuild = () => share.store('SelectedGuildStore')?.getGuildId() ?? null;
  share.nameOf = (user, guild) => (guild && share.store('GuildMemberStore')?.getNick(guild, user.id)) || user.globalName || user.global_name || user.username;
  share.channelName = channel => {
    if (!channel) return '?';
    if (channel.name) return channel.name;
    return (channel.recipients ?? []).map(id => share.user(id)).filter(Boolean).map(u => share.nameOf(u)).join(', ') || '?';
  };
  share.streaming = () => stores.StreamerModeStore?.enabled === true;
  share.goTo = path => share.piece('go')?.(path);
  share.goToMessage = (channelId, messageId) => share.goTo(`/channels/${share.channel(channelId)?.guild_id ?? '@me'}/${channelId}${messageId ? `/${messageId}` : ''}`);
  /** Tell Discord's message box something: INSERT_TEXT, CLEAR_TEXT… */
  share.composer = (event, data) => {
    share.piece('hub');
    for (const hub of app.hubs) if (hub.hasSubscribers(event)) { hub.dispatchToLastSubscribed(event, data); return true; }
    return false;
  };
  share.insert = text => share.composer('INSERT_TEXT', { plainText: text, rawText: text, addSpace: false });

  // Everything the page needs to be told about how it looks.
  const sheets = new Map(), written = new Map();
  /** The colour Crepuscolo wears (AccentColour), for a sheet of ours. */
  share.dye = css => share.dyed(css, share.TURNS[settings && share.plugin('AccentColour')?.colour]);
  /** A sheet for a shadow tree of ours, that changes with the colour. */
  const inside = new Set();
  share.sheet = css => { const e = document.createElement('style'); e.textContent = share.dye(css); inside.add([new WeakRef(e), css]); return e; };
  /** `exact`: its reds aren't Crepuscolo's. */
  share.style = (key, css, exact = false) => {
    if (css && !exact) written.set(key, css); else written.delete(key);
    css = css && (exact ? css : share.dye(css));
    let sheet = sheets.get(key);
    if (!css) { sheet?.remove(); sheets.delete(key); return; }
    if (!sheet) { sheet = document.createElement('style'); sheet.dataset.crepuscolo = key; sheets.set(key, sheet); }
    if (sheet.textContent !== css) sheet.textContent = css;
    if (!sheet.isConnected) (document.head ?? document.documentElement)?.append(sheet);
  };
  // This runs before there is a page at all.
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', () => { for (const s of sheets.values()) if (!s.isConnected) document.head.append(s); }, { once: true });

  share.node = (tag, props = {}, ...children) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null) continue;
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k in e && k !== 'list') e[k] = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    return share.put(e, ...children);
  };
  /** Append what there is of `children`. */
  share.put = (parent, ...children) => { parent.append(...children.flat().filter(c => c !== null && c !== undefined && c !== false && c !== '')); return parent; };

  // React keeps on every element what it was made from: which message, person or channel it is.
  const fiberOf = e => { for (const k in e) if (k.startsWith('__reactFiber$')) return e[k]; return null; };
  /** The first `props[name]` (one of `names`) on `element` or around it. */
  share.propsNear = (element, names, up = 40) => {
    const found = {};
    for (let f = fiberOf(element); f && up-- > 0; f = f.return) {
      const p = f.memoizedProps;
      if (p === null || typeof p !== 'object') continue;
      for (const n of names) if (!(n in found) && p[n] !== undefined && p[n] !== null) found[n] = p[n];
    }
    return found;
  };

  // Messages on the screen. `decorate` is told of each when it appears or changes.
  const MESSAGE = 'li[id^="chat-messages-"]';
  const decorators = [];
  const watched = [];
  const seen = new WeakMap();
  let epoch = 0;
  share.decorate = then => { decorators.push(then); };
  /** `then(element)` for what matches `selector`, whenever the page has changed. */
  share.watch = (selector, then) => { watched.push([selector, then]); };
  share.redraw = () => { epoch++; schedule(); };
  /** Tell `watch` again: something shown changed without the page changing. */
  share.look = () => schedule();
  share.messageOf = li => {
    const [, channelId, id] = /^chat-messages-(\d+)-(\d+)$/.exec(li?.id ?? '') ?? [];
    const message = id && stores.MessageStore.getMessage(channelId, id);
    return message ? { li, channelId, id, message } : null;
  };
  share.messageAt = target => share.messageOf(target?.closest?.(MESSAGE));

  let due = false;
  const dirty = new Set();
  function schedule() {
    if (due || !ready) return;
    due = true;
    setTimeout(() => { due = false; quiet(pass); }, 40);
  }
  function pass() {
    for (const li of document.querySelectorAll(MESSAGE)) {
      const at = share.messageOf(li);
      if (at === null) continue;
      const was = seen.get(li);
      if (was && !dirty.has(li) && was.message === at.message && was.epoch === epoch) continue;
      seen.set(li, { message: at.message, epoch });
      for (const d of decorators) quiet(d, at);
    }
    dirty.clear();
    for (const [selector, then] of watched) for (const e of document.querySelectorAll(selector)) quiet(then, e);
  }
  function observe() {
    new MutationObserver(changes => {
      for (const c of changes) {
        const li = c.target.nodeType === 1 ? c.target.closest(MESSAGE) : null;
        if (li) dirty.add(li);
      }
      schedule();
    }).observe(document, { childList: true, subtree: true });
  }

  // Discord's menus. `menu(name, then)`: `then(where, item)` gives the items to add.
  const menus = [];
  let pointed = null;
  share.menu = (test, then) => { menus.push([test, then]); };
  for (const e of ['contextmenu', 'pointerdown', 'keydown']) {
    addEventListener(e, event => { if (event.target?.closest && !event.target.closest('[role="menu"], crepuscolo-tools, crepuscolo-panel')) pointed = event.target; }, true);
  }
  share.pointed = () => pointed;

  /** What Discord makes this menu's items and groups of. */
  let ITEM = null;
  let GROUP = null;
  function learn(children) {
    for (const c of [children].flat(9)) {
      const p = c?.props;
      if (!p) continue;
      if (typeof p.id === 'string' && typeof p.action === 'function' && p.label !== undefined && !('checked' in p) && !p.children) ITEM = c.type;
      else if (p.children !== undefined) {
        const inner = [p.children].flat(9);
        if (inner.some(i => typeof i?.props?.id === 'string' && i.props.label !== undefined) && p.id === undefined) GROUP = c.type;
        learn(p.children);
      }
    }
  }
  // Volumes in the menus: in a browser Discord stops them at 100, in its own app at 200.
  const VOLUME = /volume$|^(output|input)$/;
  const further = control => (...given) => {
    const made = control(...given);
    return made?.props?.maxValue === 100 ? quiet(app.react.cloneElement, made, { maxValue: 200 }) ?? made : made;
  };
  function hookMenus(rt) {
    for (const name of ['jsx', 'jsxs']) {
      const was = rt[name];
      rt[name] = function (type, props, key) {
        if (props !== null && typeof props === 'object' && typeof props.navId === 'string' && props.children !== undefined) props = quiet(added, props) ?? props;
        else if (props !== null && typeof props === 'object' && typeof props.control === 'function' && VOLUME.test(props.id)) props = { ...props, control: further(props.control) };
        return was.call(this, type, props, key);
      };
    }
  }
  function added(props) {
    const mine = menus.filter(([test]) => (typeof test === 'string' ? test === props.navId : test(props.navId)));
    // A menu hands its items on to the parts it's made of, which would add them again.
    if (mine.length === 0 || [props.children].flat().some(c => c?.key === 'crepuscolo')) return props;
    learn(props.children);
    if (ITEM === null || GROUP === null) return props;
    const { createElement } = app.react;
    const item = (id, label, action, more = {}) => createElement(ITEM, { id: `crepuscolo-${id}`, key: `crepuscolo-${id}`, label, action: () => quiet(action), ...more });
    const items = mine.flatMap(([, then]) => quiet(then, pointed, item, props) ?? []);
    if (items.length === 0) return props;
    return { ...props, children: [...[props.children].flat(), createElement(GROUP, { key: 'crepuscolo' }, ...items)] };
  }

  // The clipboard, links and files.
  share.copy = async (text, said = share.two('Copied', 'Copiato')) => {
    try { await navigator.clipboard.writeText(text); if (said) share.toast(said, { ms: 2200 }); return true; } catch { share.toast(share.two('It could not be copied', 'Non sono riuscito a copiare')); return false; }
  };
  share.open = url => { if (/^https?:\/\//.test(url)) window.open(url, '_blank', 'noopener'); };

  share.begin = outside => {
    bridge = outside;
    settings = bridge.settings;
    share.version = bridge.version;
    share.platform = bridge.platform;
    share.facts = bridge.facts;
    share.volume = bridge.volume;
    share.sounds = bridge.sounds;
    for (const w of watchers) quiet(w);
    let colour;
    share.live(() => { const now = share.plugin('AccentColour')?.colour; if (now === colour) return; colour = now; for (const [key, css] of [...written]) share.style(key, css); for (const one of inside) { const e = one[0].deref(); if (e) e.textContent = share.dye(one[1]); else inside.delete(one); } });
    share.live(() => share.redraw());
    observe();
    quiet(meet);
    begin();
    return { heard: (name, data) => quiet(share.heard, name, data), button: at => quiet(share.button, at) };
  };
})(globalThis.crepuscolo ??= {});
