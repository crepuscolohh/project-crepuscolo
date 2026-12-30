// What the plugins do with the messages on the screen.
(function (share) {
  'use strict';

  const { text, node, plugin, two, app } = share;

  const linkTo = (message, channelId) => `https://discord.com/channels/${share.channel(channelId)?.guild_id ?? '@me'}/${channelId}/${message.id}`;
  const mine = message => message.author.id === share.me()?.id;
  const relation = id => share.store('RelationshipStore')?.getRelationshipType(id);
  const mayDelete = (message, channelId) => mine(message) || app.stores.PermissionStore?.can(app.permissions?.MANAGE_MESSAGES ?? 8192n, share.channel(channelId)) === true;
  share.linkTo = linkTo;

  // Attributes and styles only: what's inside a message belongs to Discord's app.
  const set = (e, name, value) => { if (!e) return; if (value === null || value === undefined || value === false) { if (name in e.dataset) delete e.dataset[name]; } else if (e.dataset[name] !== String(value)) e.dataset[name] = value; };

  // Text with fewer accents. The original comes back when the plugin is turned off.
  const calmed = new WeakMap();
  function calm(root, most) {
    if (!root) return;
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let t = walk.nextNode(); t; t = walk.nextNode()) {
      const was = calmed.get(t);
      const original = was && was.now === t.data ? was.original : t.data;
      const now = most === null ? original : text.calm(original, most);
      if (now === original) calmed.delete(t); else calmed.set(t, { original, now });
      if (t.data !== now) t.data = now;
    }
  }

  const hour12 = () => /[ap]\.?m/i.test(new Date().toLocaleTimeString(share.locale()));
  const colourOf = (user, guild) => (guild && share.store('GuildMemberStore')?.getMember(guild, user.id)?.colorString) || '';
  share.colourOf = colourOf;

  share.decorate(({ li, message, channelId, id }) => {
    const channel = share.channel(channelId);
    const guild = channel?.guild_id;
    let p;

    // Out of sight
    const kind = relation(message.author.id);
    const spam = (p = plugin('AntiSpamFilter')) && !mine(message) && text.spam(message.content ?? '', p);
    p = plugin('NoBlockedMessages');
    set(li, 'crepuscoloHide', spam || (p && (kind === 2 || (p.hideIgnored && share.store('RelationshipStore')?.isIgnored?.(message.author.id)))) ? '' : null);

    // Sensitive pictures
    p = plugin('BlurNSFW');
    const parent = channel?.parent_id && share.channel(channel.parent_id);
    set(li, 'crepuscoloCover', p && (p.blurAllChannels || channel?.nsfw || channel?.isNSFW?.() || parent?.nsfw) ? '' : null);

    // Names
    p = plugin('ShowMeYourName');
    const dress = (e, user, on) => {
      if (!e) return;
      const full = on && user ? text.name(share.nameOf(user, guild), user.username, p.mode) : null;
      const shown = user && share.nameOf(user, guild);
      set(e, 'crepuscoloName', full && full !== shown ? (p.mode === 'nick_user' ? full.slice(shown.length) : full) : null);
      set(e, 'crepuscoloAlone', full && full !== shown && p.mode !== 'nick_user' ? '' : null);
    };
    const reply = li.querySelector('[id^="message-reply-context-"] [class*="username_"]');
    const answered = reply && message.messageReference && app.stores.ReferencedMessageStore?.getMessageByReference(message.messageReference)?.message;
    dress(li.querySelector(`#message-username-${id} [class*="username_"]`), message.author, Boolean(p));
    dress(reply, answered?.author, Boolean(p?.inReplies));
    if (reply) {
      const c = plugin('RoleColorEverywhere')?.colorReplies && answered ? colourOf(answered.author, guild) : '';
      if (reply.dataset.crepuscoloColour !== undefined || c) { set(reply, 'crepuscoloColour', c || null); reply.style.color = c; }
    }

    // Times
    p = plugin('BetterTimestamps');
    const time = li.querySelector(`h3 #message-timestamp-${id}`);
    set(time, 'crepuscoloTime', p ? text.time(new Date(message.timestamp), p, { hour12: hour12(), locale: share.locale(), yesterday: c => two(`Yesterday at ${c}`, `Ieri alle ${c}`), ago: s => two(`${s} ago`, `${s} fa`) }) : null);

    p = plugin('AntiZalgo');
    if (p || calmed.has(li)) {
      for (const e of [li.querySelector(`#message-content-${id}`), li.querySelector(`#message-username-${id}`), reply]) calm(e, p ? p.maxCombiningMarks : null);
      if (p) calmed.set(li, true); else calmed.delete(li);
    }
    set(li, 'crepuscoloPicked', picked.has(id) ? '' : null);
  });
  // "3m ago" grows old.
  setInterval(() => { if (plugin('BetterTimestamps')?.showRelative && !document.hidden) share.redraw(); }, 30000);

  share.live(() => {
    const p = plugin('NoBlockedMessages');
    share.style('messages', `
      [data-crepuscolo-hide] { display: none !important; }
      ${p ? '[class*="blockedSystemMessage_"], [class*="messageListItem_"]:has([class*="blockedSystemMessage_"]) { display: none !important; }' : ''}
      [data-crepuscolo-name]::after { content: attr(data-crepuscolo-name); font-weight: 400; opacity: .72; }
      [data-crepuscolo-alone] { font-size: 0 !important; } [data-crepuscolo-alone]::after { font-size: 1rem; font-weight: 500; opacity: 1; }
      [id^="message-reply-context-"] [data-crepuscolo-alone]::after { font-size: .875rem; }
      [data-crepuscolo-time] { font-size: 0 !important; } [data-crepuscolo-time]::after { content: attr(data-crepuscolo-time); font-size: .75rem; margin-inline-start: 4px; }
      [data-crepuscolo-cover] [id^="message-accessories-"] :is(img, video):not([class*="emoji"], [class*="avatar"], [data-crepuscolo-seen] *) { filter: blur(32px) brightness(.75); }
      [data-crepuscolo-cover] [id^="message-accessories-"] :is([class*="imageWrapper_"], [class*="wrapperPaused_"], [class*="embedVideo_"], [class*="embedMedia_"]):not([data-crepuscolo-seen], [data-crepuscolo-seen] *) { overflow: hidden; cursor: pointer; }
      [data-crepuscolo-picked] { background: rgb(204 47 61 / .2); }
      .crepuscolo-trash { display: grid; place-items: center; width: 32px; height: 32px; padding: 0; border-radius: 6px; background: none; color: #ff7a6b; }
      .crepuscolo-trash:hover { background: rgb(224 48 62 / .22); }
      .crepuscolo-trash svg { width: 19px; height: 19px; fill: none; stroke: currentcolor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }`);
  });

  // A covered picture is shown by the first click, and opened by the next.
  addEventListener('click', event => {
    const media = event.target.closest?.('[data-crepuscolo-cover] [id^="message-accessories-"] :is([class*="imageWrapper_"], [class*="wrapperPaused_"], [class*="embedVideo_"], [class*="embedMedia_"], video, img)');
    if (!media || media.closest('[data-crepuscolo-seen]') || !event.isTrusted) return;
    const outer = media.closest('[class*="imageWrapper_"], [class*="wrapperPaused_"], [class*="embedVideo_"], [class*="embedMedia_"]') ?? media.parentElement;
    outer.dataset.crepuscoloSeen = '';
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);

  // Several messages at once.
  const picked = new Map();
  let bar = null;
  function pickedChanged() {
    share.redraw();
    if (picked.size === 0) { bar?.remove(); bar = null; return; }
    const n = picked.size;
    const said = two(`${n} selected. Ctrl+C copies, Esc lets go.`, `${n} ${n === 1 ? 'selezionato' : 'selezionati'}. Ctrl+C copia, Esc lascia.`);
    if (!bar?.isConnected) {
      const form = document.querySelector('[class*="channelTextArea_"]')?.closest('form') ?? document.querySelector('main');
      bar = node('div', { className: 'crepuscolo-picked', role: 'status' });
      form?.parentElement.insertBefore(bar, form);
    }
    bar.textContent = said;
  }
  share.style('picked', '.crepuscolo-picked { padding: 8px 20px; color: var(--text-default); font-size: 14px; }');
  const inOrder = () => [...picked.values()].sort((a, b) => (BigInt(a.message.id) < BigInt(b.message.id) ? -1 : 1));
  const letGo = () => { picked.clear(); pickedChanged(); };
  share.live(() => { if (picked.size && !plugin('MessageSelect')) letGo(); });
  share.after('CHANNEL_SELECT', () => { if (picked.size) letGo(); });

  let backspace = false;
  addEventListener('keyup', event => { if (event.key === 'Backspace') backspace = false; }, true);
  addEventListener('blur', () => { backspace = false; });
  addEventListener('keydown', event => {
    if (event.key === 'Backspace') backspace = true;
    if (picked.size === 0 || share.ui.open.length) return;
    if (event.key === 'Escape') { letGo(); event.preventDefault(); event.stopImmediatePropagation(); }
    if (event.key.toLowerCase() === 'c' && (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && String(getSelection()) === '') {
      const p = plugin('MessageSelect');
      const all = inOrder().map(({ message, channelId }) => {
        const guild = share.channel(channelId)?.guild_id;
        const body = [message.content, ...message.attachments.map(a => a.url)].filter(Boolean).join('\n');
        return p?.authors ? `${share.nameOf(message.author, guild)}: ${body}` : body;
      });
      share.copy(all.join('\n'), two(`${all.length} messages copied`, all.length === 1 ? '1 messaggio copiato' : `${all.length} messaggi copiati`));
      letGo();
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  const control = 'a, button, input, textarea, video, audio, [role="button"], [role="textbox"], [role="menuitem"], [class*="clickable_"], [class*="buttonContainer_"], [class*="spoiler"]';
  function answer(message, channel) {
    share.dispatch({ type: 'CREATE_PENDING_REPLY', message, channel, shouldMention: true, showMentionToggle: Boolean(channel.guild_id), source: 'message-actions' });
    share.composer('TEXTAREA_FOCUS');
  }
  function remove(message, channelId, ask) {
    const native = share.piece('confirm');
    if (ask && native) native.confirmDelete(share.channel(channelId), message);
    else app.messages.deleteMessage(channelId, message.id);
  }
  // Pressing with Ctrl+Shift would select text up to there.
  addEventListener('mousedown', event => { if (event.ctrlKey && event.shiftKey && event.button === 0 && plugin('MessageSelect') && share.messageAt(event.target)) event.preventDefault(); }, true);
  addEventListener('click', event => {
    const at = event.button === 0 && share.messageAt(event.target);
    if (!at) return;
    if (event.ctrlKey && event.shiftKey && plugin('MessageSelect')) {
      if (picked.has(at.id)) picked.delete(at.id); else picked.set(at.id, at);
      pickedChanged();
    } else if (backspace && plugin('MessageClickActions')?.enableDeleteOnClick && !share.isDeleted(at.id) && mayDelete(at.message, at.channelId)) remove(at.message, at.channelId, false);
    else return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  addEventListener('dblclick', event => {
    const p = plugin('MessageClickActions');
    const at = p && share.messageAt(event.target);
    if (!at || share.isDeleted(at.id) || event.target.closest(control) || (at.message.state && at.message.state !== 'SENT')) return;
    if (mine(at.message) ? !p.enableDoubleClickToEdit : !p.enableDoubleClickToReply) return;
    getSelection().removeAllRanges();
    if (mine(at.message)) app.messages.startEditMessageRecord(at.channelId, at.message); else answer(at.message, share.channel(at.channelId));
  }, true);

  share.watch('li[id^="chat-messages-"] [class*="buttonsInner_"]', inner => {
    const at = share.messageAt(inner);
    const old = inner.querySelector('.crepuscolo-trash');
    if (!at || !plugin('MessageClickActions')?.showQuickDeleteButton || share.isDeleted(at.id) || !mayDelete(at.message, at.channelId)) return old?.remove();
    if (old) return;
    const label = two('Delete', 'Elimina');
    inner.append(node('button', { className: 'crepuscolo-trash', type: 'button', title: label, 'aria-label': label, innerHTML: share.ui.ICONS.trash, onclick: event => { event.stopPropagation(); remove(at.message, at.channelId, !event.shiftKey); } }));
  });

  // Words you watch for.
  share.after('MESSAGE_CREATE', ({ message, channelId, optimistic }) => {
    const p = plugin('KeywordNotify');
    if (!p || optimistic || typeof message.content !== 'string') return;
    if ((p.ignoreSelf && message.author?.id === share.me()?.id) || relation(message.author?.id) === 2) return;
    const word = text.keyword(message.content, p.keywords, p.wholeWord);
    if (word === null) return;
    const channel = share.channel(channelId);
    const who = share.nameOf(message.author, channel?.guild_id);
    share.toast(message.content.slice(0, 160), { title: two(`“${word}”: ${who}, ${channel?.guild_id ? '#' : ''}${share.channelName(channel)}`, `«${word}»: ${who}, ${channel?.guild_id ? '#' : ''}${share.channelName(channel)}`), ms: 9000, click: () => share.goToMessage(channelId, message.id) });
  });

  // Names coloured while they write.
  share.watch('[class*="typingDots_"], [class*="typing_"]', area => {
    const names = area.querySelectorAll('strong');
    if (names.length === 0) return;
    const on = plugin('RoleColorEverywhere')?.colorTyping;
    const guild = share.hereGuild();
    const typing = Object.keys(share.store('TypingStore')?.getTypingUsers(share.here()) ?? {}).map(share.user).filter(Boolean);
    for (const e of names) {
      const user = typing.find(u => share.nameOf(u, guild) === e.textContent);
      const colour = on && user ? colourOf(user, guild) : '';
      if (e.style.color !== colour) e.style.color = colour;
    }
  });

  // Links to the sites you trust.
  share.whenStores(['MaskedLinkStore'], links => {
    share.patch(links, 'isTrustedDomain', was => function (url) {
      const p = plugin('BypassLeavingWarning');
      if (p) {
        let host = '';
        try { host = new URL(url).hostname.toLowerCase(); } catch { /* not a link */ }
        if (host && (p.skipAll || p.extraTrustedDomains.split(/[\s,]+/).filter(Boolean).some(d => host === d.toLowerCase() || host.endsWith(`.${d.toLowerCase()}`)))) return true;
      }
      return was.call(this, url);
    });
  });

  // The message's menu.
  const picture = message => {
    const file = message.attachments.find(a => a.url && ((a.content_type ?? '').startsWith('image/') || /\.(png|jpe?g|gif|webp)$/i.test(a.filename)));
    const embed = message.embeds.find(e => e.image?.url || e.thumbnail?.url);
    return file?.url ?? embed?.image?.url ?? embed?.thumbnail?.url ?? null;
  };
  const SEARCH = {
    lens: url => `https://lens.google.com/uploadbyurl?url=${url}`, saucenao: url => `https://saucenao.com/search.php?url=${url}`,
    tineye: url => `https://tineye.com/search?url=${url}`, yandex: url => `https://yandex.com/images/search?rpt=imageview&url=${url}`,
  };
  function source({ message, channelId, id }) {
    const guild = share.channel(channelId)?.guild_id;
    const when = d => (d ? new Date(d).toISOString() : '');
    return [
      ['Message ID', id], ['Channel ID', channelId], ['Server ID', guild ?? 'DM'], ['Author', `${message.author.username} (${message.author.id})`], ['Created', when(message.timestamp)],
      message.editedTimestamp && ['Edited', when(message.editedTimestamp)], ['Type', `${message.type}   Flags: ${message.flags}   Pinned: ${message.pinned}`],
      message.attachments.length > 0 && ['Attachments', message.attachments.map(a => `\n  - ${a.filename} (${a.size} bytes): ${a.url}`).join('')],
      message.embeds.length > 0 && ['Embeds', message.embeds.length], message.reactions?.length > 0 && ['Reactions', message.reactions.length],
    ].filter(Boolean).map(([k, v]) => `${`${k}:`.padEnd(13)}${v}`).join('\n');
  }
  function showSource(at) {
    const past = share.editsOf(at.id);
    share.ui.dialog({
      title: two('Message source', 'Sorgente del messaggio'), wide: 680,
      fill: body => body.append(...[
        node('h2', { textContent: two('Text', 'Testo') }), node('pre', { textContent: at.message.content || two('(no text)', '(senza testo)') }),
        node('h2', { textContent: two('Data', 'Dati') }), node('pre', { textContent: source(at) }),
        past.length > 0 && node('h2', { textContent: two('Earlier versions', 'Versioni precedenti') }), ...past.map(e => node('pre', { textContent: `${e.at.toLocaleString(share.locale())}\n${e.text}` })),
      ].filter(Boolean)),
      foot: () => [share.ui.button(two('Copy text', 'Copia il testo'), () => share.copy(at.message.content), 'quiet'), share.ui.button(two('Copy all', 'Copia tutto'), () => share.copy(`${source(at)}\n\n${at.message.content}`))],
    });
  }

  share.menu('message', (pointed, item) => {
    const at = share.messageAt(pointed);
    if (!at) return [];
    const { message, channelId, id } = at;
    const guild = share.channel(channelId)?.guild_id;
    const words = message.content ?? '';
    const links = [...(words.match(/https?:\/\/[^\s<>"']+/g) ?? []), ...message.attachments.map(a => a.url)];
    const add = [];
    let p;
    if (plugin('CopyQuote')) {
      if (words) add.push(item('quote', two('Copy quote', 'Copia citazione'), () => share.copy(`${words.split('\n').map(l => `> ${l}`).join('\n')}\n— ${share.nameOf(message.author, guild)} (${linkTo(message, channelId)})`)));
      if (links.length) add.push(item('links', two('Copy links', 'Copia i link'), () => share.copy(links.join('\n'))));
    }
    if ((p = plugin('TranslateMessage')) && words) {
      const t = encodeURIComponent(words);
      add.push(item('translate', two('Translate', 'Traduci'), () => share.open(p.service === 'deepl' ? `https://www.deepl.com/translator#auto/${p.targetLanguage}/${t}` : `https://translate.google.com/?sl=auto&tl=${p.targetLanguage}&text=${t}&op=translate`)));
    }
    const image = plugin('ReverseImageSearch') && picture(message);
    if (image) add.push(item('image', two('Search this image', 'Cerca questa immagine'), () => share.open(SEARCH[plugin('ReverseImageSearch').engine](encodeURIComponent(image)))));
    if (plugin('QuickCommands')?.mockContextAction && words) add.push(item('mock', two('Copy MoCkEd', 'Copia PrEsO iN gIrO'), () => share.copy(text.mock(words))));
    if (plugin('ViewRaw')) {
      add.push(item('source', two('View source', 'Vedi sorgente'), () => showSource(at)));
      if (words) add.push(item('copy-source', two('Copy source', 'Copia sorgente'), () => share.copy(words)));
    }
    if (plugin('CopyIDs')) {
      add.push(item('author-id', two('Copy author ID', 'Copia ID autore'), () => share.copy(message.author.id)));
      add.push(item('all-ids', two('Copy message and channel IDs', 'Copia ID di messaggio e canale'), () => share.copy(`${guild ? `guild=${guild} ` : ''}channel=${channelId} message=${id} author=${message.author.id}`)));
    }
    const saved = share.get('saved');
    add.push(saved.some(s => s.id === id)
      ? item('unsave', two('Remove from saved', 'Togli dai salvati'), () => share.set({ saved: saved.filter(s => s.id !== id) }))
      : item('save', two('Save message', 'Salva il messaggio'), () => {
        share.set({ saved: [{ id, channel: channelId, author: share.nameOf(message.author, guild).slice(0, 100), place: `${guild ? `${share.guild(guild)?.name}, #` : ''}${share.channelName(share.channel(channelId))}`.slice(0, 200), text: (words || message.attachments.map(a => a.filename).join(', ')).slice(0, 4000), time: new Date(message.timestamp).toISOString() }, ...saved].slice(0, 500) });
        share.toast(two('Saved. You find it in the tools.', 'Salvato. Lo trovi negli strumenti.'));
      }));
    if (plugin('QuickSnippets') && words && words.length <= 2000) add.push(item('snippet', two('Make it a quick reply', 'Fanne una risposta rapida'), () => share.openSnippets?.(words)));
    return add;
  });
})(globalThis.crepuscolo ??= {});
