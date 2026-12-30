// More for how it looks: ornaments off, faces, fonts, widths, sizes, a picture behind
// everything, bubbles; and the blur for who looks over your shoulder.
(function (share) {
  'use strict';

  const { plugin, two } = share;
  /** A name of a font as CSS reads it, or null. */
  const font = name => { const clean = String(name ?? '').replace(/["\\;{}<>\n]/g, '').trim(); return clean ? `"${clean}"` : null; };

  share.live(() => {
    let p, css = '';
    if ((p = plugin('NoDecorations'))) {
      const gone = [p.avatars && '[class*="avatarDecoration_"], [class*="avatarDecorationContainer_"]', p.plates && '[class*="nameplate_"], [class*="nameplateContainer_"]', p.effects && '[class*="profileEffect_"], [class*="profileEffects_"]', p.tags && '[class*="clanTag_"], [class*="clanTagChiplet_"]'].filter(Boolean).join(', ');
      if (gone) css += `${gone} { display: none !important; }\n`;
      if (p.fonts) css += ':is([class*="withDisplayNameStyles_"], [class*="dnsFont_"], [class*="withDisplayNameStyles_"] *) { font-family: inherit !important; background-image: none !important; -webkit-text-fill-color: currentcolor !important; text-shadow: none !important; animation: none !important; }\n';
    }
    if ((p = plugin('AvatarShape'))) {
      const corner = p.shape === 'square' ? '0' : '26%';
      css += `foreignObject[mask*="svg-mask-avatar"] { mask: none !important; }
        :is(img[class*="avatar"], [class*="avatarStack_"], [class*="avatarStack_"] > img, [class*="avatarPlaceholder"], [class*="voiceUser_"] [class*="avatar_"]) { border-radius: ${corner} !important; }\n`;
    }
    if ((p = plugin('OwnFont'))) {
      const own = font(p.font), code = font(p.code);
      if (own) css += `:root:root { --font-primary: ${own}, "gg sans", "Noto Sans", sans-serif !important; --font-display: ${own}, "gg sans", "Noto Sans", sans-serif !important; --font-headline: ${own}, "gg sans", "Noto Sans", sans-serif !important; }\n`;
      if (code) css += `:root:root { --font-code: ${code}, "Noto Sans Mono", monospace !important; }\n`;
    }
    if ((p = plugin('ReadingWidth'))) {
      css += `main[class*="chatContent_"] ol[data-list-id="chat-messages"], main[class*="chatContent_"] > form { max-width: ${p.width}px; width: 100%; box-sizing: border-box; ${p.centre ? 'margin-inline: auto !important;' : ''} }\n`;
    }
    if ((p = plugin('EmojiSize'))) {
      css += `[id^="message-content-"] { --custom-emoji-size-emoji: ${p.inText}px !important; --custom-emoji-size-jumbo-emoji: ${p.alone}px !important; }
        [id^="message-content-"] img.emoji { width: ${p.inText}px !important; height: ${p.inText}px !important; } [id^="message-content-"] img.emoji.jumboable { width: ${p.alone}px !important; height: ${p.alone}px !important; min-height: 0 !important; }\n`;
    }
    if ((p = plugin('PictureSize')) && p.percent < 100) css += `[id^="message-accessories-"] :is([class*="visualMediaItemContainer_"], [class*="embedMedia_"], [class*="embedImage_"]) { zoom: ${p.percent / 100}; }\n`;
    if ((p = plugin('ThinScrollbars'))) css += p.hide ? '#app-mount *::-webkit-scrollbar { width: 0 !important; height: 0 !important; }\n' : ':is([class*=" auto_"], [class^="auto_"])::-webkit-scrollbar { width: 8px !important; height: 8px !important; } :is([class*=" auto_"], [class^="auto_"])::-webkit-scrollbar-thumb { border-width: 2px !important; } :is([class*=" auto_"], [class^="auto_"])::-webkit-scrollbar-track { background: none !important; } :is([class*=" thin_"], [class^="thin_"])::-webkit-scrollbar { width: 5px !important; height: 5px !important; } :is([class*=" thin_"], [class^="thin_"])::-webkit-scrollbar-thumb { border-width: 1px !important; }\n';
    if (plugin('ChatBubbles')) {
      const said = '[class*="cozy_"] > [class*="contents_"] > [id^="message-content-"]:not(:empty)';
      css += `${said} { width: fit-content; max-width: min(100%, 720px); box-sizing: border-box; margin: 2px 0 2px -4px; padding: 7px 12px; border-radius: 14px 14px 14px 5px; background: rgb(255 235 235 / .07); }
        ${said} pre { max-width: 100% !important; }
        .theme-light ${said} { background: rgb(0 0 0 / .06); }
        [data-crepuscolo-mine] ${said} { background: rgb(204 47 61 / .4); }\n`;
    }
    if (plugin('BlurWhenAway')) css += '#app-mount { transition: filter .16s; } [data-crepuscolo-away] #app-mount { filter: blur(16px) saturate(.8); }\n';
    p = plugin('AnonymousMode');
    if (p?.active) {
      css += `:is([id^="message-username-"], [class*="repliedMessage_"] [class*="username_"], [class*="nameAndDecorators_"], [class*="voiceUser_"] [class*="username_"], [class*="privateChannels_"] [class*="name_"], [class*="panelTitleContainer_"], [class*="nameTag_"], [class*="panels_"] [class*="hovered_"], [class*="usernameAndPronounsRow_"], [class*="user-profile"] [class*="nickname_"], [class*="messageContent_"] .mention, [class*="systemMessage_"] a[class*="username"], [class*="typingDots_"] strong, .crepuscolo-tabs span) { filter: blur(7px) !important; }
        :is(img[class*="avatar"], foreignObject[mask*="avatar"] img, [class*="voiceUser_"] [class*="avatar_"], [class*="replyAvatar_"], .crepuscolo-tabs img) { filter: blur(6px) !important; }
        ${p.messages ? '[id^="message-content-"], [id^="message-accessories-"] { filter: blur(8px) !important; }' : ''}\n`;
    }
    share.style('dress', css);
  });

  // Away.
  let leaving = 0;
  const back = () => { clearTimeout(leaving); document.documentElement?.removeAttribute('data-crepuscolo-away'); };
  addEventListener('blur', () => {
    const p = plugin('BlurWhenAway');
    clearTimeout(leaving);
    if (p) leaving = setTimeout(() => { if (!document.hasFocus() && plugin('BlurWhenAway') && !(p.notInCalls && share.calling() !== null)) document.documentElement.setAttribute('data-crepuscolo-away', ''); }, p.seconds * 1000);
  });
  addEventListener('focus', back);
  share.live(() => { if (!plugin('BlurWhenAway')) back(); });

  // A picture behind everything. It's blurred here once, not each time the window is drawn.
  let shown = null, address = null, turn = 0;
  async function blurred(blob, by) {
    const picture = await createImageBitmap(blob);
    const scale = Math.min(1, 1920 / picture.width), w = Math.round(picture.width * scale), h = Math.round(picture.height * scale);
    const canvas = new OffscreenCanvas(w, h), pen = canvas.getContext('2d');
    pen.filter = `blur(${by}px)`;
    // Larger than the canvas: what the blur would take from outside its edges isn't there.
    pen.drawImage(picture, -2 * by, -2 * by, w + 4 * by, h + 4 * by);
    return canvas.convertToBlob({ type: 'image/webp', quality: 0.9 });
  }
  share.live(async () => {
    const p = plugin('BackgroundPicture'), link = p?.link.trim() ?? '';
    const want = link ? `${link} ${p.blur}` : null;
    const wear = () => share.style('picture', address ? `${share.facts.veiled}
      :root:root { --crepuscolo-gradient: linear-gradient(rgb(var(--crepuscolo-veil) / ${plugin('BackgroundPicture').dim / 100}) 0 0), url("${address}") center / cover no-repeat; }` : '');
    if (want === shown) { if (address) wear(); return; }
    shown = want;
    const mine = ++turn;
    const change = to => { const old = address; address = to; if (old) setTimeout(() => URL.revokeObjectURL(old), 2000); wear(); };
    if (!want) return change(null);
    await share.wait(400); // the address may still be being typed
    if (mine !== turn) return;
    const got = await share.ask('picture', link);
    if (mine !== turn) return;
    if (!got || got.error) { change(null); return void share.toast(link.startsWith('file:') ? two('Choose the file again', 'Scegli di nuovo il file') : two('Its address has to start with https and lead straight to the picture', 'L’indirizzo deve iniziare con https e portare dritto all’immagine'), { title: two('That picture can’t be used', 'Quell’immagine non si può usare'), kind: 'bad' }); }
    let blob = new Blob([got.bytes]);
    if (p.blur) blob = await share.quiet(blurred, blob, p.blur) ?? blob;
    if (mine === turn) change(URL.createObjectURL(blob));
  });
})(globalThis.crepuscolo ??= {});
