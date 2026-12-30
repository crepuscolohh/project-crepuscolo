// Writing: what happens to a message before it leaves, and the message box itself.
(function (share) {
  'use strict';

  const { text, words: more, node, plugin, two, app } = share;
  const BOX = '[role="textbox"][contenteditable="true"]';
  /** The box you write a message in, if `target` is inside one. */
  const writing = target => target?.closest?.(BOX) ?? null;
  share.writing = writing;
  const mainBox = () => document.querySelector(`[class*="channelTextArea_"] ${BOX}`);
  share.mainBox = mainBox;
  const wordsIn = box => { const { textValue } = share.propsNear(box, ['textValue'], 60); return typeof textValue === 'string' ? textValue : box.innerText; };
  share.wordsIn = wordsIn;

  /** What Discord takes in one message from you. */
  const most = () => (share.me()?.premiumType === 2 ? 4000 : 2000);

  /** `content` as the plugins that are on would send it, in the native Crepuscolo's order. */
  function dressed(content, { edit = false, channelId } = {}) {
    let t = content, p;
    if (!edit && (p = plugin('QuickSnippets'))?.autoExpandTrigger) t = text.expandAll(t, share.get('snippets'));
    if ((p = plugin('ClearURLs')) && (!edit || p.cleanEdits)) t = share.cleanText(t, p.customRules);
    if ((p = plugin('TextReplace')) && (!edit || p.applyOnEdit)) t = text.replaceAll(t, p.rules);
    if (plugin('Symbols')) t = more.symbols(t);
    if ((p = plugin('ItalianAccents')) && (!edit || p.applyOnEdit)) t = more.accents(t);
    if (!edit) {
      if ((p = plugin('AutoCorrect'))) t = text.correct(t, p);
      if ((p = plugin('AutoCapitalize'))) t = text.capitalize(t, p);
    }
    if ((p = plugin('FixSocialEmbeds')) && (!edit || p.applyOnEdit)) t = text.fixEmbeds(t, p);
    if (!edit && plugin('FixCodeblocks')) t = text.closeFences(t);
    if ((p = plugin('SendTimestamps')) && (!edit || p.applyOnEdit)) t = text.timestamps(t, p);
    if (plugin('NoLinkPreviews')) t = more.quietLinks(t);
    if (!edit) {
      if (plugin('QuickCommands')) t = text.command(t);
      if (plugin('DiceRoller')) t = more.dice(t, share.lang());
      if ((p = plugin('SpoilerAll'))) t = text.spoiler(t, p.mode);
      if ((p = plugin('TextTransformer'))) t = text.transform(t, p.mode);
    }
    // Never let a rule of ours be why a message is refused.
    return !t.trim() || (t.length > most() && content.length <= most() && !(plugin('SplitLargeMessages') && !edit)) ? content : t;
  }
  share.dressed = dressed;

  const dressedOnes = new WeakSet();
  share.whenApp(() => {
    const send = app.messages;
    let sendAsIs = null;
    share.patch(send, 'sendMessage', was => (sendAsIs = was, function (channelId, message, ready, options = {}) {
      if (typeof message?.content !== 'string' || !message.content || dressedOnes.has(message)) return was.call(this, channelId, message, ready, options);
      // Some plugins make it wait, or stop it: then for Discord it's simply still on its way.
      const held = share.quiet(share.hold, channelId, message, options);
      return held ? held.then(goes => (goes ? go.call(this, channelId, message, ready, options) : new Promise(() => {}))) : go.call(this, channelId, message, ready, options);
    }));
    function go(channelId, message, ready, options) {
      const silent = plugin('SilentMessageToggle');
      const mark = silent?.active && !message.content.startsWith('@silent') ? '@silent ' : '';
      const split = plugin('SplitLargeMessages');
      const whole = dressed(message.content, { channelId });
      const pieces = split ? text.split(whole, Math.min(split.maxLength, most()) - mark.length) : [whole];
      if (silent?.active && silent.autoDisable) share.setPlugin('SilentMessageToggle', { active: false });
      const all = pieces.map(content => { const m = { ...message, content: mark + content }; dressedOnes.add(m); return m; });
      if (all.length === 1) return sendAsIs.call(this, channelId, all[0], ready, options);
      // The answer goes on the first, what's attached on the last.
      const { messageReference, allowedMentions, attachmentsToUpload, stickerIds, poll, nonce, ...rest } = options;
      return all.reduce((before, m, i) => before.then(() => sendAsIs.call(this, channelId, m, ready, {
        ...rest, ...(i === 0 ? { messageReference, allowedMentions } : allowedMentions && { allowedMentions: { parse: allowedMentions.parse } }), ...(i === all.length - 1 && { attachmentsToUpload, stickerIds, poll }),
      })), Promise.resolve());
    }
    share.patch(send, 'editMessage', was => function (channelId, id, change, ...more) {
      return was.call(this, channelId, id, typeof change?.content === 'string' && change.content ? { ...change, content: dressed(change.content, { edit: true, channelId }) } : change, ...more);
    });
  });

  // Text over the limit never reaches "send": Discord stops it with an offer to pay.
  function sendLong(channelId, content) {
    const channel = share.channel(channelId);
    if (!channel) return false;
    const answering = share.store('PendingReplyStore')?.getPendingReply(channelId);
    const uploads = share.store('UploadAttachmentStore')?.getUploads(channelId, 0) ?? [];
    const options = app.messages.getSendMessageOptions({ content, channelId, uploads, pendingReply: answering }) ?? {};
    if (uploads.length) { options.attachmentsToUpload = [...uploads]; options.eagerDispatch = false; }
    app.messages.sendMessage(channelId, { content, tts: false, invalidEmojis: [], validNonShortcutEmojis: [] }, undefined, options);
    share.composer('CLEAR_TEXT');
    if (uploads.length) share.piece('uploads')?.clearAll(channelId, 0);
    if (answering) share.dispatch({ type: 'DELETE_PENDING_REPLY', channelId });
    return true;
  }
  share.before('MESSAGE_LENGTH_UPSELL', ({ channel, content }) => {
    if (!plugin('SplitLargeMessages') || typeof content !== 'string') return false;
    // Not in the middle of what Discord is doing.
    setTimeout(() => sendLong(channel.id, content));
    return true;
  });

  share.before('CREATE_PENDING_REPLY', action => {
    const p = plugin('NoReplyMention');
    if (p && !text.list(p.ignoreChannels).includes(action.channel?.id)) action.shouldMention = false;
  });

  // The names of files. The kind of file stays: Discord shows pictures by it.
  share.before('UPLOAD_ATTACHMENT_ADD_FILES', action => {
    const p = plugin('AnonymiseFileNames');
    if (!p) return;
    action.files = action.files.map((f, i) => {
      const file = f?.file ?? f;
      if (!(file instanceof File) || share.namedByUs?.has(file)) return f;
      const fresh = new File([file], text.fileName(file.name, i, p), { type: file.type, lastModified: file.lastModified });
      return f.file ? { ...f, file: fresh } : fresh;
    });
  });

  // Pasted text goes back in as another paste, which Discord handles as it does any.
  const ours = new WeakSet();
  function paste(box, words) {
    const data = new DataTransfer();
    data.setData('text/plain', words);
    const event = new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true, composed: true });
    ours.add(event);
    box.dispatchEvent(event);
  }
  share.paste = paste;
  const pasters = [];
  /** `then(words, box)`: what to paste in place of `words`, or null to leave them. */
  share.pasting = then => { pasters.push(then); };
  addEventListener('paste', event => {
    if (ours.has(event) || !event.isTrusted || event.clipboardData.files.length > 0) return;
    const box = writing(event.target);
    const words = event.clipboardData.getData('text/plain');
    if (!box || !words) return;
    const p = plugin('ClearURLs');
    let now = p ? share.cleanText(words, p.customRules) : words;
    for (const then of pasters) now = share.quiet(then, now, box) ?? now;
    if (now === words) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    paste(box, now);
  }, true);

  /** What's written before the caret, on its line. */
  share.beforeCaret = () => {
    const at = getSelection();
    return at?.isCollapsed && at.anchorNode?.nodeType === Node.TEXT_NODE ? at.anchorNode.data.slice(0, at.anchorOffset) : '';
  };
  /** Take `erase` letters away before the caret and put `words` there. */
  share.replaceBefore = (box, erase, words) => {
    for (let i = 0; i < erase; i++) box.dispatchEvent(new InputEvent('beforeinput', { inputType: 'deleteContentBackward', bubbles: true, cancelable: true, composed: true }));
    paste(box, words);
  };
  addEventListener('keydown', event => {
    const box = writing(event.target);
    if (!box || event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'Enter' && !event.shiftKey && box === mainBox()) {
      const words = wordsIn(box).trim();
      // Longer than Discord sends, or a command of ours, that Discord would look for among its own.
      const own = (plugin('SplitLargeMessages') && words.length > most()) || (plugin('QuickCommands') && words.startsWith('/') && text.command(words) !== words) || (plugin('DiceRoller') && more.isDice(words));
      if (own && share.here() && sendLong(share.here(), words)) { event.preventDefault(); event.stopImmediatePropagation(); }
      return;
    }
    if (event.key !== ' ' || !plugin('QuickSnippets')) return;
    const found = share.expand(share.beforeCaret(), share.get('snippets'));
    if (found === null) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    share.replaceBefore(box, found.erase, found.text);
  }, true);

  // The message box: a counter, the silent bell and the buttons you want.
  const typed = [];
  /** Told of the message box whenever what's in it may have changed. */
  share.typed = then => { typed.push(then); };
  let waiting = false;
  const soon = () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => { waiting = false; const box = mainBox(); if (box) for (const then of typed) share.quiet(then, box); });
  };
  for (const e of ['selectionchange', 'keyup', 'input']) document.addEventListener(e, soon, true);
  share.watch(`[class*="channelTextArea_"] ${BOX}`, soon);
  share.live(soon);

  const count = node('span', { className: 'crepuscolo-count', 'aria-live': 'off' });
  const bell = node('button', { className: 'crepuscolo-bell', type: 'button', onmousedown: e => e.preventDefault(), onclick: () => share.setPlugin('SilentMessageToggle', { active: !plugin('SilentMessageToggle')?.active }) });
  share.typed(box => {
    const buttons = box.closest('[class*="channelTextArea_"]').querySelector('[class*="buttons_"]');
    if (!buttons) return;
    const p = plugin('CharacterCounter');
    const n = p ? wordsIn(box).trim().length : 0;
    if (!p || (p.onlyWhenTyping && n === 0)) count.remove();
    else {
      const said = `${n} / ${p.limit}`;
      if (count.textContent !== said) count.textContent = said;
      count.dataset.state = n > p.limit ? 'over' : n > p.limit * 0.9 ? 'near' : '';
      if (count.parentNode !== buttons) buttons.prepend(count);
    }
    const s = plugin('SilentMessageToggle');
    if (!s) return bell.remove();
    const label = s.active ? two('Your messages make no notification', 'I tuoi messaggi non mandano notifiche') : two('Your messages notify as usual', 'I tuoi messaggi mandano la notifica');
    if (bell.title !== label) { bell.title = label; bell.setAttribute('aria-label', label); bell.setAttribute('aria-pressed', s.active); bell.innerHTML = share.ui.ICONS[s.active ? 'bellOff' : 'bell']; }
    if (bell.parentNode !== buttons) buttons.prepend(bell);
  });

  share.style('compose', `
    .crepuscolo-count { align-self: center; margin-inline: 8px 4px; color: var(--text-muted); font-size: 12px; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .crepuscolo-count[data-state=near] { color: #f0b132; } .crepuscolo-count[data-state=over] { color: #ff7a6b; font-weight: 600; }
    .crepuscolo-bell { display: grid; place-items: center; width: 32px; height: 32px; align-self: center; padding: 0; border-radius: 8px; background: none; color: var(--interactive-icon-default, #c9babc); }
    .crepuscolo-bell:hover { background: rgb(255 235 235 / .08); color: #fff; } .crepuscolo-bell[aria-pressed=true] { color: #ff8d85; }
    .crepuscolo-bell svg { width: 21px; height: 21px; fill: none; stroke: currentcolor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }`);
})(globalThis.crepuscolo ??= {});
