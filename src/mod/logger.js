// The message logger: a deleted message stays, an edited one remembers what it said.
// Everything is kept in memory only, and gone when Crepuscolo closes.
(function (share) {
  'use strict';

  const { text, node, plugin, two, app } = share;
  const MOST = 2000;
  const bounded = () => { const m = new Map(); return { get: k => m.get(k), has: k => m.has(k), delete: k => m.delete(k), values: () => m.values(), set(k, v) { m.delete(k); m.set(k, v); if (m.size > MOST) m.delete(m.keys().next().value); } }; };
  /** Messages as Discord sent them: what's needed to show one again after the chat is loaded afresh. */
  const raw = bounded();
  const deleted = bounded();
  const edits = bounded();
  share.rawMessage = id => raw.get(id);
  share.editsOf = id => edits.get(id) ?? [];
  share.isDeleted = id => deleted.has(id);

  function ignored(p, message, channelId) {
    const author = message.author ?? {};
    if (p.ignoreBots && author.bot) return true;
    if (p.ignoreSelf && author.id === share.me()?.id) return true;
    const guild = share.channel(channelId)?.guild_id;
    return text.list(p.ignoreUsers).includes(author.id) || text.list(p.ignoreChannels).includes(channelId) || Boolean(guild && text.list(p.ignoreGuilds).includes(guild));
  }

  const keep = m => { if (m?.id && m.channel_id && m.author) raw.set(m.id, m); };
  share.before('MESSAGE_CREATE', ({ message, optimistic }) => { if (!optimistic && plugin('MessageLogger')) keep(message); });

  /** Whether the message about to go should stay on the screen. */
  function stays(channelId, id) {
    const p = plugin('MessageLogger');
    const message = p?.logDeletes && app.stores.MessageStore.getMessage(channelId, id);
    // Only what others can have seen: not one that never left, nor what only you were shown.
    if (!message || (message.state && message.state !== 'SENT') || message.flags & 64 || ignored(p, message, channelId)) return false;
    deleted.set(id, { channelId, raw: raw.get(id) });
    share.redraw();
    return true;
  }
  let forgetting = null;
  share.whenApp(() => {
    share.around('MessageStore', 'MESSAGE_DELETE', was => action => {
      const id = action.id;
      if (forgetting !== id && stays(action.channelId, id)) return false;
      return was(action);
    });
    share.around('MessageStore', 'MESSAGE_DELETE_BULK', was => action => {
      const gone = action.ids.filter(id => !stays(action.channelId, id));
      return gone.length ? was({ ...action, ids: gone }) : false;
    });
  });

  // The chat was loaded again: the deleted ones go back to their place.
  share.before('LOAD_MESSAGES_SUCCESS', action => {
    if (!plugin('MessageLogger') || !Array.isArray(action.messages)) return;
    action.messages.forEach(keep);
    const mine = [...deleted.values()].filter(d => d.channelId === action.channelId && d.raw).map(d => d.raw);
    if (mine.length === 0) return;
    const there = new Set(action.messages.map(m => m.id));
    const ids = action.messages.map(m => BigInt(m.id));
    const low = action.hasMoreBefore && ids.length ? ids.reduce((a, b) => (a < b ? a : b)) : 0n;
    const high = (action.hasMoreAfter || action.isBefore) && ids.length ? ids.reduce((a, b) => (a > b ? a : b)) : 2n ** 64n;
    const back = mine.filter(m => !there.has(m.id) && BigInt(m.id) >= low && BigInt(m.id) <= high);
    if (back.length) action.messages = [...action.messages, ...back].sort((a, b) => (BigInt(a.id) < BigInt(b.id) ? 1 : -1));
  });

  share.before('MESSAGE_UPDATE', ({ message: now }) => {
    const p = plugin('MessageLogger');
    if (!p?.logEdits || typeof now?.content !== 'string') return;
    const old = app.stores.MessageStore.getMessage(now.channel_id, now.id);
    if (!old || !old.content || old.content === now.content || ignored(p, old, now.channel_id)) return;
    edits.set(now.id, [...share.editsOf(now.id), { text: old.content, at: new Date(old.editedTimestamp ?? old.timestamp) }].slice(-50));
    const r = raw.get(now.id);
    if (r) raw.set(now.id, { ...r, ...now });
  });

  const forget = (channelId, id) => { deleted.delete(id); forgetting = id; try { share.dispatch({ type: 'MESSAGE_DELETE', channelId, id }); } finally { setTimeout(() => { forgetting = null; }); } };

  const clock = date => date.toLocaleTimeString(share.locale(), { hour: '2-digit', minute: '2-digit' });
  share.decorate(({ li, id }) => {
    const p = plugin('MessageLogger');
    if (p && deleted.has(id)) li.dataset.crepuscoloDeleted = p.deleteStyle; else delete li.dataset.crepuscoloDeleted;
    const past = p ? share.editsOf(id) : [];
    const old = li.querySelector('crepuscolo-edits');
    const content = li.querySelector(`#message-content-${id}`);
    const said = past.map(e => e.text).join('\0');
    if (!past.length || !p.inlineEdits || !content) old?.remove();
    else if (old?.said !== said || old.nextSibling !== content) {
      old?.remove();
      const box = node('crepuscolo-edits', {}, past.map(e => node('div', { title: clock(e.at) }, e.text, node('span', { textContent: two('(edited)', '(modificato)') }))));
      box.said = said;
      content.before(box);
    }
    const mark = content?.querySelector('[class*="edited_"]');
    if (mark) {
      if (past.length && !p.inlineEdits) mark.title = past.map(e => `${clock(e.at)}  ${e.text}`).join('\n');
      else if (mark.title) mark.removeAttribute('title');
    }
  });
  share.style('logger', `
    [data-crepuscolo-deleted=text] [class*="messageContent_"], [data-crepuscolo-deleted=text] [class*="messageContent_"] :is(a, span, strong, em, code) { color: rgb(242, 95, 106) !important; }
    [data-crepuscolo-deleted=text] [class*="container_"][id^="message-accessories-"] :is(img, video) { filter: grayscale(1) brightness(.6); }
    [data-crepuscolo-deleted=overlay] > div { background: rgba(224, 48, 62, .17) !important; }
    crepuscolo-edits { display: block; font-size: 1rem; line-height: 1.375; white-space: pre-wrap; overflow-wrap: anywhere; color: var(--text-muted); }
    crepuscolo-edits span { margin-inline-start: 4px; font-size: .625rem; }`);

  share.menu('message', (pointed, item) => {
    const at = share.messageAt(pointed);
    if (!at) return [];
    return [
      deleted.has(at.id) && item('forget', two('Remove deleted message', 'Togli il messaggio cancellato'), () => forget(at.channelId, at.id), { color: 'danger' }),
      share.editsOf(at.id).length > 0 && plugin('MessageLogger') && item('forget-edits', two('Clear edit history', 'Togli le versioni precedenti'), () => { edits.delete(at.id); share.redraw(); }),
    ].filter(Boolean);
  });
})(globalThis.crepuscolo ??= {});
