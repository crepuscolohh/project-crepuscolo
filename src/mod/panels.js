// More pages for the Tools: a chat in numbers, its links, a day to go to, a page to write
// on, and how long Discord was used.
(function (share) {
  'use strict';

  const { words, node, put, plugin, two, app, panels } = share;
  const ui = share.ui;
  const loaded = () => share.store('MessageStore').getMessages(share.here())?.toArray?.() ?? [];
  const day = (at, more) => new Date(at).toLocaleDateString(share.locale(), { day: 'numeric', month: 'short', ...more });
  /** What's on the screen is only part of a chat: a line that says so, and a button for more. */
  function older(again) {
    const all = loaded(), more = ui.button(two('Load 100 more', 'Caricane altri 100'), async () => {
      more.disabled = true;
      const first = loaded()[0];
      if (first) await share.quiet(() => app.messages.fetchMessages({ channelId: share.here(), before: first.id, limit: 100 }));
      again();
    }, 'quiet');
    return node('div', { className: 'row' }, node('div', { className: 'words soft', textContent: all.length ? two(`${all.length} messages, since ${day(all[0].timestamp, { year: 'numeric' })}`, `${all.length} messaggi, dal ${day(all[0].timestamp, { year: 'numeric' })}`) : two('No messages', 'Nessun messaggio') }), more);
  }
  /** Rows with a bar as long as their number. */
  const bars = rows => {
    const most = Math.max(1, ...rows.map(r => r[1]));
    return node('div', { style: 'display: grid; grid-template-columns: minmax(0, 130px) 1fr auto; gap: 6px 12px; align-items: center' }, rows.flatMap(([name, n, said]) => [node('div', { className: 'cut', textContent: name }),
      node('div', { className: 'fill', style: `height: 10px; border-radius: 4px; min-width: 2px; width: ${n / most * 100}%` }), node('div', { className: 'soft', style: 'font-variant-numeric: tabular-nums; text-align: end', textContent: said ?? n.toLocaleString(share.locale()) })]));
  };

  panels.ChatStats = { title: () => two('This chat in numbers', 'Questa chat in numeri'), wide: 460, fill(body, again) {
    const guild = share.channel(share.here())?.guild_id, s = words.stats(loaded());
    put(body, older(again));
    if (!s.messages) return;
    const n = v => v.toLocaleString(share.locale());
    put(body, node('h2', { textContent: two('Who writes', 'Chi scrive') }), bars(s.people.slice(0, 8).map(([id, count]) => [share.nameOf(share.user(id) ?? { id, username: '?' }, guild), count])),
      node('h2', { textContent: two('When', 'Quando') }), hours(s.hours),
      s.emoji.length > 0 && node('h2', { textContent: two('Most used emoji', 'Emoji più usate') }), s.emoji.length > 0 && node('div', { style: 'display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 16px' }, s.emoji.map(([e, count]) => node('span', {}, e, ' ', node('span', { className: 'soft', textContent: n(count) })))),
      node('p', { className: 'about', style: 'margin-top: 14px', textContent: two(`${n(s.words)} words, ${n(s.files)} files, ${n(s.reactions)} reactions`, `${n(s.words)} parole, ${n(s.files)} file, ${n(s.reactions)} reazioni`) }));
  } };
  function hours(all) {
    const most = Math.max(1, ...all);
    return node('div', {}, node('div', { style: 'display: flex; align-items: flex-end; gap: 2px; height: 64px' }, all.map((n, h) => node('div', { className: n ? 'fill' : 'fill none', title: two(`${h}:00, ${n} messages`, `Ore ${h}, ${n} messaggi`), style: `flex: 1; min-height: 2px; height: ${n / most * 100}%; border-radius: 2px 2px 0 0` }))),
      node('div', { className: 'soft', style: 'display: flex; justify-content: space-between; margin-top: 4px' }, [0, 6, 12, 18, 23].map(h => node('span', { textContent: String(h) }))));
  }

  let part = 'links', sought = '';
  panels.ChatLinks = { title: () => two('Links and files', 'Link e file'), wide: 480, fill(body, again) {
    const all = words.gather(loaded()), guild = share.channel(share.here())?.guild_id, list = node('ul', { className: 'list' });
    const PARTS = [['links', two('Links', 'Link')], ['pictures', two('Pictures and videos', 'Immagini e video')], ['files', two('Files', 'File')]];
    const show = () => {
      const q = sought.trim().toLowerCase();
      const found = all[part].filter(x => `${x.url} ${x.name ?? ''}`.toLowerCase().includes(q)).reverse();
      list.replaceChildren(...found.slice(0, 300).map(x => node('li', {},
        part === 'pictures' && /\.(png|jpe?g|gif|webp|avif)(\?|$)/i.test(x.url) && node('img', { src: x.url, alt: '', loading: 'lazy', style: 'flex: none; width: 48px; height: 48px; border-radius: 6px; object-fit: cover' }),
        node('button', { className: 'grow', type: 'button', style: 'text-align: start', title: two('Go to the message', 'Vai al messaggio'), onclick: () => { share.shutTools(); share.goToMessage(share.here(), x.message.id); } },
          node('div', { className: 'cut', style: 'color: #fffafa', textContent: x.name ?? x.url.replace(/^https?:\/\/(www\.)?/, '') }), node('div', { className: 'soft', textContent: `${share.nameOf(x.message.author, guild)}, ${day(x.message.timestamp)}` })),
        ui.icon('copy', two('Copy link', 'Copia link'), () => share.copy(x.url)), ui.icon('go', two('Open', 'Apri'), () => share.open(x.url)))));
      if (!found.length) list.append(node('li', { className: 'empty', style: 'display: block', textContent: two('Nothing here', 'Qui non c’è niente') }));
    };
    const search = node('input', { type: 'search', value: sought, placeholder: two('Search', 'Cerca'), style: 'flex: 1; min-width: 0', oninput: () => { sought = search.value; show(); } });
    put(body, older(again), node('div', { style: 'display: flex; gap: 8px' }, search, ui.select(PARTS.map(([id, name]) => [id, `${name} (${all[id].length})`]), part, v => { part = v; show(); })), list);
    show();
  } };

  panels.GoToDate = { title: () => two('Go to a day', 'Vai a un giorno'), wide: 380, fill(body) {
    const channel = share.channel(share.here());
    const go = id => { share.shutTools(); share.goToMessage(channel.id, id); };
    const born = share.bornOn(channel.id), local = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const field = node('input', { type: 'date', min: local(new Date(born)), max: local(new Date()), autofocus: true, style: 'flex: 1', 'aria-label': two('Day', 'Giorno'), onkeydown: event => { if (event.key === 'Enter') pick(); } });
    const pick = () => { const at = new Date(`${field.value}T00:00`); if (!Number.isNaN(at.getTime())) go(words.idAt(at)); };
    const ago = (months, years = 0) => { const d = new Date(); d.setMonth(d.getMonth() - months); d.setFullYear(d.getFullYear() - years); d.setHours(0, 0, 0, 0); return d; };
    const near = [[two('A month ago', 'Un mese fa'), ago(1)], [two('A year ago', 'Un anno fa'), ago(0, 1)]].filter(([, d]) => d.getTime() > new Date(born).getTime());
    put(body, node('div', { style: 'display: flex; gap: 8px; padding: 4px 0' }, field, ui.button(two('Go', 'Vai'), pick)),
      node('div', { className: 'buttons' }, near.map(([label, d]) => ui.button(label, () => go(words.idAt(d)), 'quiet')), ui.button(two('First message', 'Primo messaggio'), () => go(channel.id), 'quiet')));
  } };

  panels.Notepad = { title: () => two('Notepad', 'Blocco note'), wide: 480, fill(body) {
    const page = node('textarea', { value: share.get('notepad'), placeholder: two('Write here. It stays on this computer.', 'Scrivi qui. Resta in questo computer.'), maxLength: 50000, autofocus: true, style: 'min-height: 240px; max-height: 60vh', 'aria-label': two('Notepad', 'Blocco note'), oninput: ui.later(() => share.set({ notepad: page.value })) });
    // Some of it when some is selected, or all of it.
    const some = () => page.value.slice(page.selectionStart, page.selectionEnd) || page.value;
    put(body, page, node('div', { className: 'buttons' }, ui.button(two('Copy', 'Copia'), () => share.copy(some()), 'quiet'),
      share.here() !== null && ui.button(two('Put it in the message', 'Metti nel messaggio'), () => { const said = some(); share.shutTools(); if (said) share.insert(said); share.composer('TEXTAREA_FOCUS'); }, 'quiet')));
  } };

  // Minutes with the window in front, or in a call.
  const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  setInterval(() => {
    const p = plugin('TimeSpent');
    if (!p || !share.me() || !(document.hasFocus() || share.calling() !== null)) return;
    const usage = share.get('usage'), now = (usage[today()] ?? 0) + 1;
    share.set({ usage: { ...usage, [today()]: Math.min(1440, now) } });
    if (p.limit && now === p.limit) share.notify(two('That’s enough for today', 'Per oggi basta così'), two(`You’ve been on Discord for ${words.span(now * 60000, 'en')}.`, `Sei stato su Discord ${words.span(now * 60000, 'it')}.`), { ms: 30000 });
  }, 60000);
  share.spentToday = () => share.get('usage')[today()] ?? 0;
  panels.TimeSpent = { title: () => two('Time on Discord', 'Tempo su Discord'), wide: 440, fill(body, again) {
    const usage = share.get('usage');
    const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return [i === 0 ? two('Today', 'Oggi') : d.toLocaleDateString(share.locale(), { weekday: 'short', day: 'numeric', month: 'short' }), usage[today(d)] ?? 0]; });
    const some = days.filter(([, n]) => n > 0);
    if (!some.length) return put(body, node('p', { className: 'empty', textContent: two('It starts counting now: come back in a few minutes.', 'Inizia a contare adesso: torna tra qualche minuto.') }));
    const said = n => words.span(n * 60000, share.lang()), week = days.slice(0, 7).reduce((sum, [, n]) => sum + n, 0);
    put(body, node('p', { textContent: two(`${said(week)} in the last 7 days. It counts while the window is in front or you are in a call.`, `${said(week)} negli ultimi 7 giorni. Conta quando la finestra è davanti o sei in chiamata.`) }),
      bars(some.map(([name, n]) => [name, n, said(n)])), node('div', { className: 'buttons' }, ui.button(two('Start again from zero', 'Ricomincia da zero'), () => { share.set({ usage: {} }); again(); }, 'quiet')));
  } };
})(globalThis.crepuscolo ??= {});
