// More for the message box: what you sent, second thoughts, marks and sums, answering
// from the keyboard, and the files you add.
(function (share) {
  'use strict';

  const { words, photos, node, plugin, two, app } = share;
  const ui = share.ui;
  const isMain = box => box !== null && box === share.mainBox();
  const picking = box => box.getAttribute('aria-expanded') === 'true'; // Discord's list of names or emoji is open
  const stop = event => { event.preventDefault(); event.stopImmediatePropagation(); };
  const only = (event, ...held) => ['ctrl', 'shift', 'alt', 'meta'].every(k => event[`${k}Key`] === held.includes(k));

  /** Put `text` in the message box in place of what's there. */
  async function rewrite(text) {
    share.composer('CLEAR_TEXT');
    await share.wait(30);
    if (text) share.insert(text);
    share.composer('TEXTAREA_FOCUS');
  }

  // What waits above the message box, one line each.
  const strips = node('div', { className: 'crepuscolo-strips' });
  const placeStrips = () => {
    const form = document.querySelector('[class*="channelTextArea_"]')?.closest('form');
    if (form && strips.childNodes.length && strips.nextSibling !== form) form.before(strips);
    if (!strips.childNodes.length) strips.remove();
  };
  share.watch('[class*="channelTextArea_"]', placeStrips);
  share.style('strips', `
    .crepuscolo-strips { display: grid; gap: 4px; padding: 0 16px 22px; }
    .crepuscolo-strips > div { display: flex; align-items: center; gap: 12px; padding: 6px 6px 6px 14px; border-radius: 8px; background: rgb(255 235 235 / .07); color: var(--text-default); font-size: 14px; animation: crepuscolo-strip .18s ease-out; }
    .crepuscolo-strips span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .crepuscolo-strips button { height: 28px; padding: 0 12px; border-radius: 6px; background: none; color: #ff8d85; font: inherit; font-weight: 600; }
    .crepuscolo-strips button:hover { background: rgb(255 235 235 / .1); }
    @keyframes crepuscolo-strip { from { opacity: 0; transform: translateY(6px); } }
    @media (prefers-reduced-motion: reduce) { .crepuscolo-strips > div { animation: none; } }`);

  /** What wasn't sent goes back where it was written, with its answer and its files. */
  async function giveBack(channelId, message, options) {
    if (share.here() !== channelId) { share.goToMessage(channelId); await share.wait(500); }
    const written = share.mainBox() ? share.wordsIn(share.mainBox()).trim() : '';
    await rewrite(written ? `${message.content}\n${written}` : message.content);
    const about = options.messageReference && app.stores.MessageStore.getMessage(channelId, options.messageReference.message_id);
    if (about) share.dispatch({ type: 'CREATE_PENDING_REPLY', message: about, channel: share.channel(channelId), shouldMention: options.allowedMentions?.replied_user !== false, showMentionToggle: true, source: 'message-actions' });
    if (options.attachmentsToUpload?.length) share.piece('uploads')?.setUploads({ channelId, uploads: options.attachmentsToUpload, draftType: 0 });
  }

  // SentHistory
  const sent = [];
  let at = -1, unsent = '';
  function remember(content) {
    const p = plugin('SentHistory');
    at = -1;
    if (!p) return;
    if (sent[0] !== content) sent.unshift(content);
    sent.length = Math.min(sent.length, p.most);
  }

  // ConfirmEveryone
  async function mayCall(channelId, content) {
    const p = plugin('ConfirmEveryone'), channel = share.channel(channelId);
    const called = p && channel?.guild_id ? words.pings(content) : null;
    if (!called) return true;
    const may = app.stores.PermissionStore?.can(app.permissions?.MENTION_EVERYONE ?? 131072n, channel) === true;
    const roles = p.roles ? called.roles.map(id => share.store('GuildRoleStore')?.getRole(channel.guild_id, id)).filter(r => r && (may || r.mentionable)).map(r => `@${r.name}`) : [];
    const all = [may && called.everyone && '@everyone', may && called.here && '@here', ...roles].filter(Boolean);
    if (all.length === 0) return true;
    const n = share.store('GuildMemberCountStore')?.getMemberCount(channel.guild_id);
    return ui.sure(two(`Call ${all.join(', ')}?`, `Chiamare ${all.join(', ')}?`),
      `${two('Everyone who can read', 'Chi può leggere')} #${share.channelName(channel)} ${two('gets a notification', 'riceve una notifica')}${n && (called.everyone || called.here) ? two(`. The server has ${n.toLocaleString(share.locale())} members.`, `. Il server ha ${n.toLocaleString(share.locale())} membri.`) : '.'}`, two('Send', 'Invia'));
  }

  // UndoSend
  const waits = (content, seconds) => new Promise(done => {
    let left = seconds;
    const said = node('span');
    const tell = () => { said.textContent = two(`Goes in ${left} s: ${content}`, `Parte tra ${left} s: ${content}`); };
    const end = goes => { clearInterval(timer); line.remove(); placeStrips(); done(goes); };
    const line = node('div', { role: 'status' }, said, node('button', { type: 'button', textContent: two('Send now', 'Invia subito'), onclick: () => end(true) }), node('button', { type: 'button', textContent: two('Take back', 'Riprendi'), onclick: () => end(false) }));
    const timer = setInterval(() => { left--; if (left <= 0) end(true); else tell(); }, 1000);
    tell();
    strips.append(line);
    placeStrips();
  });

  /** Null when a message can leave at once, or a promise of whether it goes. */
  share.hold = (channelId, message, options) => {
    remember(message.content);
    const slow = plugin('UndoSend'), calls = plugin('ConfirmEveryone') && words.pings(message.content);
    if (!slow && !calls) return null;
    return (async () => {
      const goes = await mayCall(channelId, message.content) && (!plugin('UndoSend') || await waits(message.content, slow.seconds));
      if (!goes) share.quiet(giveBack, channelId, message, options);
      return goes;
    })();
  };

  // What's pasted.
  share.pasting((now, box) => {
    if (share.wordsIn(box).split('```').length % 2 === 0) return null; // in a code block already
    return (plugin('PasteTables') && words.table(now)) || (plugin('PasteCode') && words.asCode(now)) || null;
  });

  /** Select again the `n` letters that end `after` letters before the caret. */
  function choose(n, after) {
    const s = getSelection();
    for (let i = 0; i < after; i++) s.modify('move', 'backward', 'character');
    for (let i = 0; i < n; i++) s.modify('extend', 'backward', 'character');
  }
  const chosen = () => String(getSelection()).replace(/\ufeff/g, '');
  const letters = text => [...new Intl.Segmenter().segment(text)].length;

  // Quoting some words of a message.
  let picked = null;
  function pick() {
    const s = getSelection(), said = String(s).trim();
    const from = said && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement)?.closest('[id^="message-content-"]');
    return from ? { said, message: share.messageAt(from) } : null;
  }
  function quote({ said, message }) {
    const p = plugin('QuoteSelection');
    const who = p.author && message ? `-# ${share.nameOf(message.message.author, share.channel(message.channelId)?.guild_id)}\n` : '';
    share.insert(`${said.split('\n').map(l => `> ${l}`).join('\n')}\n${who}`);
    getSelection().removeAllRanges();
    share.composer('TEXTAREA_FOCUS');
  }
  addEventListener('contextmenu', () => { picked = plugin('QuoteSelection') ? pick() : null; }, true);
  share.menu('message', (pointed, item) => (picked && plugin('QuoteSelection') ? [item('quote-words', two('Quote these words', 'Cita queste parole'), () => quote(picked))] : []));

  function answerNext(up) {
    const channelId = share.here(), all = app.stores.MessageStore.getMessages(channelId)?.toArray?.() ?? [];
    const p = plugin('KeyboardReply'), mine = share.me()?.id;
    const good = all.filter(m => (m.type === 0 || m.type === 19 || m.type === 20) && !share.isDeleted(m.id) && m.state !== 'SENDING' && !(p.skipMine && m.author.id === mine));
    const now = share.store('PendingReplyStore')?.getPendingReply(channelId)?.message?.id;
    const i = now ? good.findIndex(m => m.id === now) : good.length;
    const next = good[up ? Math.max(0, i - 1) : i + 1];
    if (!next) { if (!up && now) share.dispatch({ type: 'DELETE_PENDING_REPLY', channelId }); return; }
    const channel = share.channel(channelId);
    share.dispatch({ type: 'CREATE_PENDING_REPLY', message: next, channel, shouldMention: true, showMentionToggle: Boolean(channel.guild_id), source: 'message-actions' });
    document.getElementById(`chat-messages-${channelId}-${next.id}`)?.scrollIntoView({ block: 'nearest' });
  }

  const BRACKETS = /^[*_`~|"([{«]$/;
  const own = new WeakSet();
  addEventListener('keydown', async event => {
    if (event.isComposing || own.has(event)) return;
    const box = share.writing(event.target);
    if (plugin('QuoteSelection') && only(event, 'ctrl', 'shift') && event.code === 'KeyQ') { const some = pick(); if (some) { stop(event); quote(some); } return; }
    if (!box) return;
    const { key } = event, arrow = key === 'ArrowUp' || key === 'ArrowDown';

    if (key === 'Enter' && isMain(box) && plugin('CtrlEnterSend') && !picking(box)) {
      if (only(event, 'ctrl')) {
        stop(event);
        box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true, composed: true }));
      } else if (only(event) && event.isTrusted) {
        stop(event);
        box.dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertLineBreak', bubbles: true, cancelable: true, composed: true }));
      }
      return;
    }
    if (arrow && isMain(box) && only(event, 'ctrl', 'shift') && plugin('SentHistory')) {
      if (sent.length === 0) return;
      stop(event);
      if (at < 0) unsent = share.wordsIn(box).trim();
      const next = Math.min(sent.length - 1, Math.max(-1, at + (key === 'ArrowUp' ? 1 : -1)));
      if (next !== at) { at = next; rewrite(at < 0 ? unsent : sent[at]); }
      return;
    }
    if (arrow && isMain(box) && only(event, 'ctrl') && plugin('KeyboardReply')) { stop(event); return answerNext(key === 'ArrowUp'); }

    if (BRACKETS.test(key) && plugin('WrapSelection') && (event.getModifierState('AltGraph') || !(event.ctrlKey || event.altKey || event.metaKey))) {
      const some = chosen(), now = some && words.around(some, key);
      if (!now) return;
      stop(event);
      const [close, size] = [now.length - now.lastIndexOf(some.trim()) - some.trim().length, letters(some.trim())];
      share.paste(box, now);
      await share.wait(60);
      return choose(size, close);
    }
    if (key === 'F3' && only(event, 'shift') && plugin('ChangeCase')) {
      stop(event);
      if (!chosen()) { getSelection().selectAllChildren(box); await share.wait(150); }
      const some = chosen().replace(/\n$/, '');
      if (!some) return;
      share.paste(box, words.turnCase(some));
      await share.wait(60);
      return choose(letters(some), 0);
    }
    if (key === 'Tab' && only(event) && plugin('QuickMath') && !picking(box)) {
      const found = words.sum(share.beforeCaret(), share.lang());
      if (found) { stop(event); share.replaceBefore(box, found.erase, found.text); }
      return;
    }
    if (key === ' ' && only(event) && plugin('Symbols')) {
      const [name] = /\\[A-Za-z]+$/.exec(share.beforeCaret()) ?? [];
      const now = name && words.symbols(name);
      if (now && now !== name) { stop(event); share.replaceBefore(box, name.length, `${now} `); }
    }
  }, true);

  // CleanPhotos: what every way of adding files ends in.
  const cleaned = new WeakSet();
  const mayHide = file => file instanceof File && /^image\/(jpeg|png|webp)$/.test(file.type);
  share.before('UPLOAD_ATTACHMENT_ADD_FILES', action => {
    if (!plugin('CleanPhotos') || cleaned.has(action) || !action.files.some(f => mayHide(f?.file ?? f))) return false;
    (async () => {
      const files = await Promise.all(action.files.map(async f => {
        const file = f?.file ?? f;
        if (!mayHide(file)) return f;
        const was = new Uint8Array(await file.arrayBuffer()), now = photos.clean(was);
        if (now === was) return f;
        const fresh = new File([now], file.name, { type: file.type, lastModified: Date.now() });
        return f.file ? { ...f, file: fresh } : fresh;
      }).map((p, i) => p.catch(() => action.files[i])));
      const next = { ...action, files };
      cleaned.add(next);
      share.dispatch(next);
    })();
    return true;
  });

  // ShrinkPictures: before Discord has looked at how heavy they are.
  const passed = new WeakSet();
  const MB = 1024 * 1024;
  const heavy = (file, most) => file.size > most && /^image\/(jpeg|png|webp|bmp|avif)$/.test(file.type);
  async function lighter(file, most) {
    const picture = await createImageBitmap(file);
    const kind = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp';
    for (let by = Math.min(1, 8192 / Math.max(picture.width, picture.height)); by > 0.1; by *= 0.75) {
      const canvas = new OffscreenCanvas(Math.round(picture.width * by), Math.round(picture.height * by));
      canvas.getContext('2d').drawImage(picture, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.92, 0.8, 0.65]) {
        const blob = await canvas.convertToBlob({ type: kind, quality });
        if (blob.size <= most) return new File([blob], file.name.replace(/\.\w+$/, '') + (kind === 'image/jpeg' ? '.jpg' : '.webp'), { type: kind });
      }
    }
    return file;
  }
  function fit(event, files, again) {
    const p = plugin('ShrinkPictures');
    if (!p || passed.has(event) || files.length === 0) return;
    const most = p.megabytes * MB * 0.98, all = [...files];
    if (!all.some(f => heavy(f, most))) return;
    stop(event);
    const size = n => (n / MB).toLocaleString(share.locale(), { maximumFractionDigits: 1 });
    (async () => {
      const data = new DataTransfer();
      for (const f of all) {
        const now = heavy(f, most) ? await lighter(f, most).catch(() => f) : f;
        if (now !== f) share.toast(two(`${f.name}: from ${size(f.size)} to ${size(now.size)} MB`, `${f.name}: da ${size(f.size)} a ${size(now.size)} MB`), { title: two('Picture made lighter', 'Immagine alleggerita') });
        data.items.add(now);
      }
      const next = again(data);
      passed.add(next);
      event.target.dispatchEvent(next);
    })();
  }
  const same = { bubbles: true, cancelable: true, composed: true };
  addEventListener('paste', event => fit(event, event.clipboardData?.files ?? [], data => new ClipboardEvent('paste', { ...same, clipboardData: data })), true);
  addEventListener('drop', event => fit(event, event.dataTransfer?.files ?? [], data => new DragEvent('drop', { ...same, dataTransfer: data, clientX: event.clientX, clientY: event.clientY })), true);
  addEventListener('change', event => {
    const field = event.target;
    if (field?.localName === 'input' && field.type === 'file') fit(event, field.files, data => { field.files = data.files; return new Event('change', { bubbles: true }); });
  }, true);
})(globalThis.crepuscolo ??= {});
