// What Crepuscolo does to the text of messages. Only strings in, strings out:
// the rules are the native Crepuscolo's (crates/rencord/src/plugins).
(function (share) {
  'use strict';

  /** `f` applied to the parts of `text` outside ```fences``` and `code`. */
  function outsideCode(text, f) {
    let out = '', rest = text, fence = false, inline = false;
    while (rest) {
      if (!inline && rest.startsWith('```')) { fence = !fence; out += '```'; rest = rest.slice(3); continue; }
      if (!fence && rest[0] === '`') { inline = !inline; out += '`'; rest = rest.slice(1); continue; }
      let end = fence ? rest.indexOf('```') : rest.indexOf('`');
      if (end < 0) end = rest.length;
      const part = rest.slice(0, end);
      out += fence || inline ? part : f(part);
      rest = rest.slice(end);
    }
    return out;
  }

  /** `f` applied to what isn't a link, a mention or an emoji. */
  const outsideLinks = (text, f) => text.split(/(https?:\/\/\S+|<[^<>\s]+>)/).map((part, i) => (i % 2 ? part : f(part))).join('');

  const words = text => text.trim().split(/\s+/).filter(Boolean);
  const letter = c => /\p{L}/u.test(c);

  function mock(text) {
    let upper = false;
    return [...text].map(c => { if (!letter(c)) return c; upper = !upper; return upper ? c.toUpperCase() : c.toLowerCase(); }).join('');
  }
  const SMALL = Object.fromEntries([...'abcdefghijklmnopqrstuvwxyz'].map((c, i) => [c, [...'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ'][i]]));
  const smallCaps = text => [...text].map(c => SMALL[c.toLowerCase()] ?? c).join('');
  const vapor = text => [...text].map(c => (c === ' ' ? '\u3000' : c >= '!' && c <= '~' ? String.fromCodePoint(c.codePointAt(0) + 0xfee0) : c)).join('');
  const reverse = text => [...text].reverse().join('');
  const clap = text => words(text).join(' 👏 ');
  const spoilerWords = text => words(text).map(w => (w.length > 4 && w.startsWith('||') && w.endsWith('||') ? w : `||${w}||`)).join(' ');
  const STYLES = { mocking: mock, smallcaps: smallCaps, vaporwave: vapor, spoilers: spoilerWords, clap, reverse };

  /** TextTransformer: links, mentions and custom emoji stay as they are. */
  function transform(text, mode) {
    const style = STYLES[mode];
    if (!style || !text.trim()) return text;
    return outsideCode(text, part => (/https?:\/\/|<[@#:at]/.test(part)
      ? part.split(' ').map(w => (/^https?:\/\//.test(w) || /^<.*>$/s.test(w) ? w : style(w))).join(' ')
      // The spaces next to a piece of code stay where they are.
      : part.replace(/^(\s*)([^]*?)(\s*)$/, (_, before, middle, after) => before + (middle && style(middle)) + after)));
  }

  const TYPOS = { teh: 'the', adn: 'and', taht: 'that', recieve: 'receive', seperate: 'separate', occured: 'occurred', definately: 'definitely', becuase: 'because',
    "perche'": 'perché', "cosi'": 'così', "piu'": 'più', "puo'": 'può' };
  function likeCase(was, now) {
    if (letter(was[0]) && was === was.toUpperCase() && was !== was.toLowerCase() && was.replace(/[^\p{L}]/gu, '').length > 1) return now.toUpperCase();
    return was[0] !== was[0].toLowerCase() ? now[0].toUpperCase() + now.slice(1) : now;
  }
  function correct(text, { smartTypography, commonTypos }) {
    return outsideCode(text, code => outsideLinks(code, part => {
      if (smartTypography) {
        part = part.replaceAll(' <-> ', ' ↔ ').replaceAll(' -> ', ' → ').replaceAll(' <- ', ' ← ').replaceAll(' => ', ' ⇒ ').replaceAll(' -- ', ' — ').replaceAll('...', '…');
      }
      if (commonTypos) part = part.replace(/[\p{L}\p{N}']+/gu, w => (Object.hasOwn(TYPOS, w.toLowerCase()) ? likeCase(w, TYPOS[w.toLowerCase()]) : w));
      return part;
    }));
  }

  function capitalize(text, { capitalizeSentences }) {
    if (/^\s*(\/|https?:\/\/|```)/.test(text)) return text;
    let need = true;
    return outsideCode(text, part => {
      const cs = [...part];
      let out = '';
      cs.forEach((c, i) => {
        if (need && letter(c)) {
          out += /https?:\/\/$/.test(out) || /^https?:\/\//.test(cs.slice(i, i + 8).join('')) ? c : c.toUpperCase();
          need = false;
          return;
        }
        out += c;
        if (capitalizeSentences && /[.!?]/.test(c) && /\s/.test(cs[i + 1] ?? '')) need = true;
        else if (!/[\s.!?]/.test(c)) need = false;
      });
      return out;
    });
  }

  const COMMANDS = {
    '/shrug': t => `${t} ¯\\_(ツ)_/¯`.trim(), '/tableflip': t => `${t} (╯°□°)╯︵ ┻━┻`.trim(), '/unflip': t => `${t} ┬─┬ノ( º _ ºノ)`.trim(),
    '/lenny': t => `${t} ( ͡° ͜ʖ ͡°)`.trim(), '/disapprove': t => `${t} ಠ_ಠ`.trim(),
    '/me': t => t && `*${t}*`, '/spoiler': t => t && `||${t}||`, '/reverse': t => t && reverse(t), '/clap': t => t && clap(t), '/vapor': t => t && vapor(t), '/mock': t => t && mock(t),
  };
  function command(text) {
    const [, name, rest] = /^(\S*)\s*([^]*)$/.exec(text.trim());
    return (Object.hasOwn(COMMANDS, name) && COMMANDS[name](rest)) || text;
  }

  const closeFences = text => ((text.split('```').length - 1) % 2 ? `${text}${text.endsWith('\n') ? '' : '\n'}\`\`\`` : text);

  function spoiler(text, mode) {
    const t = text.trim();
    if (!t || (t.startsWith('||') && t.endsWith('||') && t.length > 3)) return text;
    return mode === 'word' ? spoilerWords(text) : `||${text}||`;
  }

  /** One rule a line: `find => replace`. */
  function replaceAll(text, rules) {
    for (const line of rules.split('\n')) {
      const at = line.indexOf('=>');
      const find = line.slice(0, at).trim();
      if (at < 0 || !find || line.trim().startsWith('//')) continue;
      text = text.replaceAll(find, () => line.slice(at + 2).trim());
    }
    return text;
  }

  const PROXIES = [
    ['twitter', /^(www\.|mobile\.)?(twitter|x)\.com$/, /\/status\//, s => s.twitterProxy || 'fxtwitter.com'],
    ['instagram', /^(www\.)?instagram\.com$/, /^\/(p|reels?|stories)\//, s => s.instagramProxy || 'ddinstagram.com'],
    ['tiktok', /^((www|vm|vt)\.)?tiktok\.com$/, /^/, s => s.tiktokProxy || 'vxtiktok.com'],
    ['reddit', /^((www|old|new)\.)?reddit\.com$/, /\/comments\//, () => 'rxddit.com'],
    ['bluesky', /^(www\.)?bsky\.app$/, /\/post\//, () => 'fxbsky.app'],
  ];
  function fixEmbeds(text, s) {
    return outsideCode(text, part => part.replace(/https?:\/\/[^\s<>]+/g, raw => {
      let url;
      try { url = new URL(raw); } catch { return raw; }
      for (const [key, host, path, to] of PROXIES) {
        if (s[key] && host.test(url.hostname) && path.test(url.pathname)) return raw.replace(/^(https?:\/\/)[^/?#]+/i, `$1${to(s)}`);
      }
      return raw;
    }));
  }

  const UNITS = { s: 1, m: 60, h: 3600, d: 86400 };
  /** `now` in milliseconds. */
  function timestamps(text, { style, convertRelative, convertClock }, now = Date.now()) {
    const f = style || 'f', stamp = (ms, how) => `<t:${Math.floor(ms / 1000)}:${how}>`;
    return outsideCode(text, part => {
      part = part.replaceAll('@now', stamp(now, f));
      if (convertRelative) {
        part = part.replace(/\bin\s+(\d{1,6})\s*(s|secs?|m|mins?|h|hrs?|hours?|d|days?)\b/gi, (_, n, unit) => stamp(now + n * UNITS[unit[0].toLowerCase()] * 1000, 'R'));
      }
      part = part.replace(/\b(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})\b/g, (was, y, mo, d, h, mi) => {
        const date = new Date(y, mo - 1, d, h, mi);
        return date.getMonth() === mo - 1 && date.getDate() === +d && h < 24 && mi < 60 ? stamp(date, f) : was;
      });
      if (!convertClock) return part;
      return part.replace(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g, (was, h, mi, at) => {
        const word = /\S*$/.exec(part.slice(0, at))[0];
        if (word.includes('://') || word.endsWith(':') || word.includes('<t:') || /^[:\d]/.test(part.slice(at + was.length))) return was;
        return stamp(new Date(now).setHours(h, mi, 0, 0), 't');
      });
    });
  }

  /** `text` in pieces of at most `most` characters; a code block that is cut goes on in the next piece. */
  function split(text, most) {
    const limit = Math.min(4000, Math.max(200, most));
    if (text.length <= limit) return [text];
    const pieces = [];
    let now = '', fence = null;
    const close = () => { pieces.push(fence === null ? now.replace(/\n+$/, '') : `${now.replace(/\n$/, '')}\n\`\`\``); now = fence === null ? '' : `\`\`\`${fence}\n`; };
    for (const line of text.split(/(?<=\n)/)) {
      const spare = () => limit - now.length - (fence === null ? 0 : 4);
      const empty = () => now === (fence === null ? '' : `\`\`\`${fence}\n`);
      if (line.length > spare() && !empty()) close();
      let rest = line;
      while (rest.length > spare()) {
        let cut = rest.lastIndexOf(' ', spare() - 1) + 1 || spare();
        // Not through the middle of an emoji.
        if (/[\ud800-\udbff]/.test(rest[cut - 1])) cut--;
        now += rest.slice(0, cut);
        rest = rest.slice(cut);
        close();
      }
      now += rest;
      const mark = /^\s*```(.*)/.exec(line);
      if (mark) {
        const more = mark[1].includes('```');
        if (fence !== null) fence = null;
        else if (!more) fence = mark[1].trim();
      }
    }
    if (now.trim()) pieces.push(now.replace(/\n+$/, ''));
    return pieces;
  }

  /** At most `most` accents piled on one letter. */
  function calm(text, most) {
    let run = 0;
    return text.replace(/[\u0300-\u036f\u1ab0-\u1aff\u1dc0-\u1dff\u20d0-\u20ff\ufe20-\ufe2f]+|[^\u0300-\u036f\u1ab0-\u1aff\u1dc0-\u1dff\u20d0-\u20ff\ufe20-\ufe2f]+/g, part => {
      if (!/^[\u0300-\u036f\u1ab0-\u1aff\u1dc0-\u1dff\u20d0-\u20ff\ufe20-\ufe2f]/.test(part)) { run = 0; return part; }
      const kept = part.slice(0, Math.max(0, most - run));
      run += part.length;
      return kept;
    });
  }

  /** The first of `list` (separated by commas) that `text` contains. */
  function keyword(text, list, whole) {
    const hay = text.toLowerCase();
    return list.split(',').map(k => k.trim()).filter(Boolean).find(k => {
      const needle = k.toLowerCase();
      for (let at = hay.indexOf(needle); at >= 0; at = hay.indexOf(needle, at + 1)) {
        if (!whole || (!/[\p{L}\p{N}_]$/u.test(hay.slice(0, at)) && !/^[\p{L}\p{N}_]/u.test(hay.slice(at + needle.length)))) return true;
      }
      return false;
    }) ?? null;
  }

  function spam(text, { phrases, maxRepeatChars }) {
    const low = text.toLowerCase();
    if (phrases.split('\n').map(p => p.trim().toLowerCase()).some(p => p && low.includes(p))) return true;
    return maxRepeatChars >= 6 && new RegExp(`(\\S)\\1{${Math.round(maxRepeatChars) - 1},}`, 'u').test(text);
  }

  /** ";name" anywhere in a message being sent. */
  function expandAll(text, snippets) {
    if (!text.includes(';')) return text;
    return outsideCode(text, part => part.replace(/(^|\s);([\p{L}\p{N}_-]{1,32})(?=$|[\s.,!?)])/gu, (was, before, name) => {
      const s = snippets.find(x => x.name === name.toLowerCase());
      return s ? before + s.text : was;
    }));
  }

  const list = text => String(text ?? '').split(/[\s,]+/).filter(Boolean);
  const EPOCH = 1420070400000;
  /** When Discord made this id. */
  const born = id => new Date(Number(BigInt(id) >> 22n) + EPOCH);

  function callTime(seconds, format) {
    const h = Math.floor(seconds / 3600), m = Math.floor(seconds / 60) % 60, s = seconds % 60, two = n => String(n).padStart(2, '0');
    if (format === 'human') return h ? `${h}h ${m}m ${s}s` : m ? `${m}m ${s}s` : `${s}s`;
    return `${two(h)}:${two(m)}:${two(s)}`;
  }

  function name(shown, username, mode) {
    if (!username || shown.toLowerCase() === username.toLowerCase()) return shown;
    return mode === 'user_only' ? `@${username}` : mode === 'user_nick' ? `@${username} (${shown})` : `${shown} (@${username})`;
  }

  function time(date, { showSeconds, alwaysFullDate, showRelative }, { hour12, locale, yesterday, ago }, now = new Date()) {
    const clock = date.toLocaleTimeString(locale, { hour: hour12 ? 'numeric' : '2-digit', minute: '2-digit', ...(showSeconds && { second: '2-digit' }), hour12 });
    const day = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const days = Math.round((day(now) - day(date)) / 86400000);
    const full = date.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' });
    let out = alwaysFullDate || days > 1 || days < 0 ? `${full} ${clock}` : days === 0 ? clock : yesterday(clock);
    if (showRelative) {
      const s = Math.max(0, Math.floor((now - date) / 1000));
      out += ` (${ago(s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)}m` : s < 86400 ? `${Math.floor(s / 3600)}h` : `${Math.floor(s / 86400)}d`)})`;
    }
    return out;
  }

  function fileName(was, i, { method, randomLength, consistentName }, now = Date.now(), random = Math.random) {
    const ext = /\.[^./\\]+$/.exec(was)?.[0] ?? '';
    const fixed = String(consistentName ?? '').trim() || 'file';
    const stem = method === 'timestamp' ? `${now}_${i}` : method === 'consistent' ? (i ? `${fixed}_${i}` : fixed)
      : Array.from({ length: Math.min(32, Math.max(4, Math.round(randomLength))) }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(random() * 36)]).join('');
    return stem + ext;
  }

  /** What a pasted token is, or why it can't be one. Nothing is sent. */
  function token(raw) {
    let t = raw.trim();
    for (const p of ['Bearer ', 'Bot ', 'Authorization:', 'token=']) if (t.startsWith(p)) t = t.slice(p.length).trim();
    t = t.replace(/^["'`]+|["'`]+$/g, '').trim();
    if (!t) return { error: 'empty' };
    if (t.startsWith('mfa.')) return t.length < 40 ? { error: 'short' } : { token: t };
    const parts = t.split('.');
    if (parts.length !== 3 || parts.some(p => !p)) return { error: 'format' };
    try {
      const id = atob(parts[0].replace(/-/g, '+').replace(/_/g, '/'));
      if (/^\d{15,21}$/.test(id)) return { token: t, id };
    } catch { /* not readable, still a token */ }
    return { token: t };
  }

  const escape = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  /** `rows`: {author, authorId, time, content, files: [{name, url}]}, oldest first. */
  function exportChat(rows, format, { channel, channelId }) {
    if (format === 'json') {
      return JSON.stringify({ channel, channel_id: channelId, exported_by: 'Crepuscolo', count: rows.length,
        messages: rows.map(r => ({ timestamp: r.time, author: r.author, author_id: r.authorId, content: r.content, attachments: r.files.map(f => f.url) })) }, null, 2);
    }
    if (format === 'html') {
      const link = f => (/^https?:\/\//.test(f.url) ? `<div><a href="${escape(f.url)}">${escape(f.name)}</a></div>` : '');
      return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>#${escape(channel)}</title><style>`
        + 'body{background:#171113;color:#e9e0e1;font:15px/1.5 system-ui,sans-serif;max-width:820px;margin:32px auto;padding:0 20px}h1{font-size:22px}.msg{padding:9px 0}'
        + '.author{font-weight:650;color:#ff8d85;margin-right:8px}.time{color:#a59698;font-size:12px}.body{white-space:pre-wrap;overflow-wrap:anywhere}a{color:#ff8d85}</style></head><body>'
        + `<h1>#${escape(channel)}</h1>${rows.map(r => `<div class="msg"><div><span class="author">${escape(r.author)}</span><span class="time">${escape(r.time)}</span></div><div class="body">${escape(r.content)}</div>${r.files.map(link).join('')}</div>`).join('\n')}</body></html>`;
    }
    return `# #${channel}\n_Crepuscolo, ${rows.length} messages_\n\n${rows.map(r => `**${r.author}** \`${r.time}\`\n${r.content}\n${r.files.map(f => `- [${f.name}](${f.url})\n`).join('')}`).join('\n')}`;
  }

  /**
   * SpamWarnings: `watch(method, path, body, status)` for each request of the app's gives the kind of habit
   * that Discord could take for a bot's, or null. (The native Crepuscolo's crates/discord/src/guard.rs.)
   */
  function habits(clock = Date.now, starting = () => false) {
    const RULES = { api: [10, 40], limited: [60, 2], messages: [10, 6], mentions: [600, 2], reactions: [30, 15], deletes: [60, 10], friends: [600, 5], dms: [600, 5], joins: [600, 3], creates: [3600, 3] };
    const seen = {}, warned = {};
    let texts = [], invites = [];
    return function watch(method, path, body, status) {
      const now = clock();
      const over = (kind) => {
        const [seconds, most] = RULES[kind];
        const list = seen[kind] = (seen[kind] ?? []).filter(t => now - t < seconds * 1000);
        list.push(now);
        return list.length >= most;
      };
      const found = [];
      const add = kind => { if (over(kind)) found.push(kind); };
      if (status === 429) add('limited');
      if (status !== undefined) return pick();
      // Discord asks for a lot by itself as it opens, and reports to itself all the time.
      if (!starting() && !/^\/(science|metrics|error-reporting)/.test(path)) add('api');
      const at = path.replace(/\?.*/, '').split('/').filter(Boolean), [a, , c, , e] = at;
      if (method === 'POST' && a === 'channels' && c === 'messages' && at.length === 3) {
        add('messages');
        const text = String(body?.content ?? '').trim().toLowerCase();
        if (text) {
          texts = texts.filter(x => now - x.at < 60000);
          texts.push({ text, at: now });
          if (texts.filter(x => x.text === text).length >= 3) found.push('same');
          if (/@everyone|@here/.test(text) || new Set(text.match(/<@!?\d+>/g)).size >= 5) add('mentions');
          if (/discord\.gg\/|discord(app)?\.com\/invite\/|dsc\.gg\//.test(text)) {
            invites = invites.filter(x => now - x.at < 600000 && x.chat !== at[1]);
            invites.push({ chat: at[1], at: now });
            if (invites.length >= 3) found.push('invites');
          }
        }
      }
      if (method === 'PUT' && a === 'channels' && e === 'reactions') add('reactions');
      if (method === 'DELETE' && a === 'channels' && c === 'messages' && at.length === 4) add('deletes');
      if (method !== 'GET' && a === 'users' && at[1] === '@me' && c === 'relationships') add('friends');
      if (method === 'POST' && a === 'users' && at[1] === '@me' && c === 'channels') add('dms');
      if (method === 'POST' && a === 'invites' && at.length === 2) add('joins');
      if (method === 'POST' && a === 'guilds' && (at.length === 1 || at[1] === 'templates')) add('creates');
      return pick();
      function pick() {
        const kind = found.find(k => !(now - warned[k] < 180000));
        if (kind) warned[kind] = now;
        return kind ?? null;
      }
    };
  }

  share.text = { outsideCode, transform, correct, capitalize, command, closeFences, spoiler, replaceAll, fixEmbeds, timestamps, split, calm, keyword, spam, expandAll, list, born, callTime, name, time, fileName, token, exportChat, habits, mock };
  if (typeof module !== 'undefined') module.exports = share.text;
})(globalThis.crepuscolo ??= {});
