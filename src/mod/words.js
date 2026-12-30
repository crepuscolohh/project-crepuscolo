// More of what Crepuscolo does with words, numbers and names. As in text.js: only
// values in, values out, nothing of the page or of Discord.
(function (share) {
  'use strict';

  const { outsideCode, list } = typeof module !== 'undefined' ? require('./text') : share.text;
  const EPOCH = 1420070400000;

  /** The links in `text`: [where, how long]. A full stop or a closed bracket after one isn't its own. */
  function linksIn(text) {
    const out = [];
    for (const { 0: raw, index } of text.matchAll(/https?:\/\/[^\s<>"]+/gi)) {
      let url = raw;
      for (;;) {
        const last = url.at(-1);
        if (/[.,;:!?'*_~|]/.test(last) || (last === ')' && url.split('(').length < url.split(')').length) || last === ']') url = url.slice(0, -1); else break;
      }
      if (/^https?:\/\/[^/]/i.test(url)) out.push([index, url]);
    }
    return out;
  }

  // ItalianAccents. What is cut on purpose stays as it is: un po', va', di'…
  const CUT = new Set(['po', 'mo', 'be', 'va', 'fa', 'sta', 'da', 'di', 'to', 'ca', 'de', 'co', 'a', 'i', 'que', 'vo', 've', 'gua', 'su', 'ha', 'pie', 'fe', 'so']);
  const GRAVE = { a: 'à', e: 'è', i: 'ì', o: 'ò', u: 'ù', A: 'À', E: 'È', I: 'Ì', O: 'Ò', U: 'Ù' };
  function accents(text) {
    return outsideCode(text, code => code.split(/(https?:\/\/\S+)/).map((part, n) => (n % 2 ? part : part.replace(/(?<![\p{L}\p{N}'])((?:\p{L}+')*)(\p{L}*)([aeiouAEIOU])'(?![\p{L}\p{N}])/gu, (was, before, start, vowel, at) => {
      const word = (start + vowel).toLowerCase();
      if (CUT.has(word) && !before) return was;
      // The end of something 'said like this' isn't an accent.
      const open = part.slice(0, at).search(/(^|[\s([«"])'\p{L}(?![^]*\p{L}'(?!\p{L}))/u);
      if (open >= 0) return was;
      const acute = /^e$/i.test(vowel) && (/(ch|.tr)e$/.test(word) || word === 'ne' || word === 'se');
      return before + start + (acute ? (vowel === 'E' ? 'É' : 'é') : GRAVE[vowel]);
    }))).join(''));
  }

  const SYMBOLS = {
    alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', theta: 'θ', lambda: 'λ', mu: 'μ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'φ', psi: 'ψ', omega: 'ω', eta: 'η',
    Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Pi: 'Π', Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
    ne: '≠', le: '≤', ge: '≥', approx: '≈', pm: '±', times: '×', div: '÷', cdot: '·', infty: '∞', inf: '∞', sqrt: '√', sum: '∑', prod: '∏', int: '∫', partial: '∂', nabla: '∇', deg: '°',
    in: '∈', notin: '∉', subset: '⊂', cup: '∪', cap: '∩', empty: '∅', forall: '∀', exists: '∃', and: '∧', or: '∨', not: '¬', to: '→', from: '←', up: '↑', down: '↓', implies: '⇒', iff: '⇔',
    euro: '€', pound: '£', yen: '¥', copy: '©', reg: '®', tm: '™', half: '½', quarter: '¼', third: '⅓', permil: '‰', star: '★', heart: '♥', check: '✓', cross: '✗', bullet: '•', dots: '…', dash: '—', squared: '²', cubed: '³', note: '♪',
  };
  const symbols = text => outsideCode(text, part => part.replace(/(?<!\\)\\([A-Za-z]+)/g, (was, name) => (Object.hasOwn(SYMBOLS, name) ? SYMBOLS[name] : was)));

  // QuickMath.
  function number(raw, lang) {
    const group = lang === 'it' ? '.' : ',';
    if (new RegExp(`^[1-9]\\d{0,2}(\\${group}\\d{3})+(\\D\\d+)?$`).test(raw)) raw = raw.replaceAll(group, '');
    raw = raw.replaceAll(',', '.');
    return /^\d+(\.\d+)?$/.test(raw) ? Number(raw) : NaN;
  }
  /** What `sum` comes to, or null when it isn't one. */
  function reckon(sum, lang) {
    const parts = sum.match(/\d[\d.,]*|[-+*/^()%]|[x×:]|\s+|./g)?.filter(p => p.trim()) ?? [];
    let at = 0;
    const next = () => parts[at], take = () => parts[at++];
    const bad = () => { throw new Error('not a sum'); };
    function one() {
      const p = take();
      if (p === '-') return { v: -power().v };
      if (p === '+') return power();
      if (p === '(') { const inside = all(); if (take() !== ')') bad(); return { v: inside }; }
      const v = p && /^\d/.test(p) ? number(p, lang) : NaN;
      if (Number.isNaN(v)) bad();
      return { v };
    }
    function power() {
      let a = one();
      if (next() === '^') { take(); a = { v: a.v ** power().v }; }
      if (next() === '%') { take(); return { v: a.v / 100, percent: true }; }
      return a;
    }
    function product() {
      let a = power();
      while (['*', 'x', '×', '/', ':'].includes(next())) { const by = take(), b = power(); a = { v: by === '/' || by === ':' ? a.v / b.v : a.v * b.v }; }
      return a;
    }
    function all() {
      let { v } = product();
      // 80-25% takes a quarter of the 80 away.
      while (next() === '+' || next() === '-') { const sign = take() === '+' ? 1 : -1, b = product(); v += sign * (b.percent ? v * b.v : b.v); }
      return v;
    }
    try { const v = all(); return at === parts.length && Number.isFinite(v) ? Number(v.toPrecision(12)) : null; } catch { return null; }
  }
  /** For a text that ends in "12*3=": how much of its end to take away and what to put there. */
  function sum(text, lang) {
    const found = /([-(\d][\d\s.,+\-*/x×:^()%]*?)\s*=\s*$/.exec(text);
    if (!found) return null;
    let from = found.index;
    if (/[\p{L}\p{N}_]$/u.test(text.slice(0, from))) return null;
    for (const piece of [0, ...[...found[1].matchAll(/\s+/g)].map(m => m.index + m[0].length)]) {
      const it = found[1].slice(piece);
      if (!/[\d)%]\s*[-+*/x×:^]/.test(it)) continue;
      const v = reckon(it, lang);
      if (v === null) continue;
      const comma = /\d,\d/.test(it) ? !(lang === 'en' && /\d,\d{3}(?!\d)/.test(it)) : lang === 'it';
      return { erase: text.length - from - piece, text: `${it} = ${comma ? String(v).replace('.', ',') : v}` };
    }
    return null;
  }

  // UnitConverter: [what is written, its sign, how much of the other, the other's sign].
  const linear = by => v => v * by;
  const UNITS = {
    metric: [['mi(?:les?)?|miglia', 'mi', linear(1.609344), 'km'], ['mph', 'mph', linear(1.609344), 'km/h'], ['f(?:ee|oo)?t|piedi', 'ft', linear(0.3048), 'm'], ['inch(?:es)?|pollici', 'in', linear(2.54), 'cm'], ['y(?:ar)?ds?', 'yd', linear(0.9144), 'm'],
      ['lbs?|pounds?|libbre', 'lb', linear(0.45359237), 'kg'], ['oz|ounces?|once', 'oz', linear(28.349523), 'g'], ['gal(?:lons?)?|galloni', 'gal', linear(3.785412), 'l'], ['° ?F|fahrenheit', '°F', v => (v - 32) / 1.8, '°C']],
    imperial: [['km\\/?h|kph', 'km/h', linear(0.621371), 'mph'], ['km|kilomet(?:er|re)s?|chilometri', 'km', linear(0.621371), 'mi'], ['cm|centimet(?:er|re)s?|centimetri', 'cm', linear(0.393701), 'in'], ['m|met(?:er|re)s?|metri', 'm', linear(3.28084), 'ft'],
      ['kg|kilos?|chili|chilogrammi', 'kg', linear(2.204623), 'lb'], ['l|lit(?:er|re)s?|litri', 'l', linear(0.264172), 'gal'], ['° ?C|celsius', '°C', v => v * 1.8 + 32, '°F']],
  };
  const short = v => String(Math.abs(v) >= 1000 ? Math.round(v) : Number(v.toPrecision(3)));
  /** "5 mi = 8.05 km" for every quantity in `text` that isn't in the units of `to`. */
  function units(text, to, comma = false) {
    const out = [], say = s => (comma ? s.replaceAll('.', ',') : s);
    if (to === 'metric') text = text.replace(/(\d)['′]\s?(\d{1,2})["″]/g, (was, f, i) => { out.push([0, `${f}'${i}" = ${short((f * 12 + Number(i)) * 2.54)} cm`]); return ' '; });
    for (const [names, sign, other, otherSign] of UNITS[to]) {
      for (const m of text.matchAll(new RegExp(`(?<![\\p{L}\\p{N}.,/])(-?\\d+(?:[.,]\\d+)?)\\s?(?:${names})(?![\\p{L}\\p{N}/²³])`, 'giu'))) {
        const v = Number(m[1].replace(',', '.'));
        out.push([m.index, `${short(v)} ${sign} = ${short(other(v))} ${otherSign}`]);
      }
    }
    return [...new Set(out.sort((a, b) => a[0] - b[0]).map(([, s]) => say(s)))];
  }
  const hasUnits = (text, to) => units(text, to).length > 0;

  /** Cells copied from a spreadsheet as a table that stays straight, or null. */
  function table(text) {
    const rows = text.replace(/\r/g, '').replace(/\n+$/, '').split('\n').map(l => l.split('\t').map(c => c.trim()));
    const n = rows[0].length;
    if (rows.length < 2 || n < 2 || rows.some(r => r.length !== n) || rows.every(r => r[0] === '') || text.includes('```')) return null;
    const wide = rows[0].map((_, i) => Math.max(...rows.map(r => [...r[i]].length)));
    const out = `\`\`\`\n${rows.map(r => r.map((c, i) => (i === n - 1 ? c : c + ' '.repeat(wide[i] + 2 - [...c].length))).join('').trimEnd()).join('\n')}\n\`\`\``;
    return out.length > 1900 ? null : out;
  }

  const LANGUAGES = [
    ['cpp', /^\s*#include\s*[<"]/m], ['rust', /^\s*(pub )?fn \w+|let mut /m], ['java', /\bpublic (static |final )*(class|void)\b/], ['html', /^\s*<(!doctype|html|head|body|div|span|p|a|ul|script|svg)\b/im], ['sql', /^\s*(SELECT|INSERT INTO|UPDATE|CREATE TABLE|DELETE FROM)\b/m],
    ['py', /^\s*(def \w+\(.*\).*:|class \w+.*:|from \w[\w.]* import |elif |except\b.*:|print\()/m], ['js', /^\s*(const|let|var) |=>|\bfunction\b|\bconsole\.log\(/m], ['bash', /^(#!.*sh|\s*(sudo|apt|cd|npm|git|echo|export) )/m], ['css', /^\s*[.#@]?[\w-]+[^{}]*\{[^{}]*:[^{}]*;/m],
  ];
  /** `text` in a code block if it looks like code, or null. */
  function asCode(text) {
    const body = text.replace(/\r/g, '').replace(/^\n+|\s+$/g, '');
    const lines = body.split('\n').filter(l => l.trim());
    if (lines.length < 2 || body.includes('```') || body.length > 1900) return null;
    if (/^\s*[[{]/.test(body)) { try { JSON.parse(body); return `\`\`\`json\n${body}\n\`\`\``; } catch { /* something else */ } }
    const like = lines.filter(l => /[;{}]\s*$/.test(l) || /^(\t| {2,})[^\s\-*•>\d]/.test(l)
      || /^(def |class |import |from \w+ import|const |let |var |function\b|fn |pub |public |private |#include|if \(|for \(|while \(|return\b|print\(|<\/?\w+[ />]|\$ |sudo |SELECT |INSERT |#!)/.test(l)).length;
    if (like < 2 || like / lines.length < 0.6) return null;
    return `\`\`\`${LANGUAGES.find(([, is]) => is.test(body))?.[0] ?? ''}\n${body}\n\`\`\``;
  }

  /** hello → Hello → HELLO → hello; written with Caps Lock on, it's put right. */
  function turnCase(text) {
    const words = text.match(/\p{L}+/gu) ?? [];
    const lower = text.toLowerCase(), upper = text.toUpperCase();
    if (lower === upper) return text;
    if (words.some(w => w.length > 1) && words.every(w => w.length === 1 || (w[0] === w[0].toLowerCase() && w[0] !== w[0].toUpperCase() && w.slice(1) === w.slice(1).toUpperCase() && w.slice(1) !== w.slice(1).toLowerCase()))) {
      return text.replace(/\p{L}+/gu, w => w[0].toUpperCase() + w.slice(1).toLowerCase());
    }
    if (text === upper) return lower;
    return text === lower ? text.replace(/\p{L}/u, c => c.toUpperCase()) : upper;
  }

  const PAIRS = { '*': ['*', '*'], _: ['_', '_'], '`': ['`', '`'], '~': ['~~', '~~'], '|': ['||', '||'], '"': ['"', '"'], '(': ['(', ')'], '[': ['[', ']'], '{': ['{', '}'], '«': ['«', '»'] };
  /** `text` between what `key` opens and closes, or null. */
  function around(text, key) {
    if (!Object.hasOwn(PAIRS, key) || !text.trim()) return null;
    const [, before, middle, after] = /^(\s*)([^]*?)(\s*)$/.exec(text);
    if (key === '`' && middle.includes('\n')) return `\`\`\`\n${middle}\n\`\`\``;
    return before + PAIRS[key][0] + middle + PAIRS[key][1] + after;
  }

  /** Links in <>, as Discord wants those it should not make a preview of. */
  const quietLinks = text => outsideCode(text, part => {
    let out = '', done = 0;
    for (const [at, url] of linksIn(part)) {
      if (part[at - 1] === '<' && part[at + url.length] === '>') continue;
      out += `${part.slice(done, at)}<${url}>`;
      done = at + url.length;
    }
    return out + part.slice(done);
  });

  // DiceRoller.
  const DICE = /^\/roll(?:\s+(?:(\d{0,2})d(\d{1,4})|(\d{1,4}))(?:\s*([+-])\s*(\d{1,4}))?)?\s*$/i;
  function throwOf(text) {
    const m = DICE.exec(text.trim());
    if (!m) return null;
    const many = m[2] ? Number(m[1] || 1) : 1, sides = Number(m[2] ?? m[3] ?? 6), more = m[5] ? Number(`${m[4]}${m[5]}`) : 0;
    return many >= 1 && many <= 50 && sides >= 2 && sides <= 1000 ? { many, sides, more } : null;
  }
  const choices = text => { const m = /^\/choose\s+([^]+)$/i.exec(text.trim()); const all = m ? m[1].split(/\s*,\s*/).filter(Boolean) : []; return all.length > 1 ? all : null; };
  const isDice = text => throwOf(text) !== null || /^\/flip\s*$/i.test(text.trim()) || choices(text) !== null;
  function dice(text, lang, random = Math.random) {
    const t = throwOf(text);
    if (t) {
      const rolls = Array.from({ length: t.many }, () => Math.floor(random() * t.sides) + 1);
      const all = rolls.reduce((a, b) => a + b, 0) + t.more, name = `${t.many}d${t.sides}${t.more ? (t.more > 0 ? `+${t.more}` : t.more) : ''}`;
      return `🎲 ${name}: ${t.many > 1 || t.more ? `${rolls.join(' + ')}${t.more ? ` ${t.more > 0 ? '+' : '-'} ${Math.abs(t.more)}` : ''} = ` : ''}**${all}**`;
    }
    if (/^\/flip\s*$/i.test(text.trim())) return `🪙 **${random() < 0.5 ? (lang === 'it' ? 'Testa' : 'Heads') : (lang === 'it' ? 'Croce' : 'Tails')}**`;
    const some = choices(text);
    return some ? `🤔 ${some.join(', ')}: **${some[Math.floor(random() * some.length)]}**` : text;
  }

  /** Who a message calls all at once, or null. */
  function pings(text) {
    const found = { everyone: false, here: false, roles: [] };
    outsideCode(text, part => {
      if (part.includes('@everyone')) found.everyone = true;
      if (part.includes('@here')) found.here = true;
      for (const [, id] of part.matchAll(/<@&(\d{15,21})>/g)) found.roles.push(id);
      return part;
    });
    return found.everyone || found.here || found.roles.length ? found : null;
  }

  // LinkGuard.
  const ENDS = /\.(com|org|net|it|io|gg|gift|gifts|app|dev|co|uk|de|fr|es|eu|ru|tv|me|info|biz|xyz|gov|edu|us|ca|ch|be|to|ly|shop|store|online|site|link|pro|cc|ai)$/i;
  const KNOWN = ['discord.com', 'discord.gg', 'discord.gift', 'discordapp.com', 'steamcommunity.com', 'steampowered.com', 'paypal.com', 'google.com', 'github.com', 'youtube.com', 'instagram.com', 'facebook.com', 'twitch.tv', 'roblox.com', 'epicgames.com', 'microsoft.com', 'apple.com', 'amazon.com', 'netflix.com', 'spotify.com', 'whatsapp.com', 'telegram.org', 'tiktok.com'];
  const NAMES = [...new Set(KNOWN.map(h => h.split('.')[0]))];
  const glyphs = s => s.replaceAll('rn', 'm').replaceAll('vv', 'w').replace(/[1l|]/g, 'i').replaceAll('0', 'o').replaceAll('5', 's').replaceAll('3', 'e').replaceAll('4', 'a');
  function apart(a, b, most) {
    if (Math.abs(a.length - b.length) > most) return most + 1;
    let row = Array.from({ length: b.length + 1 }, (_, i) => i), before = null;
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++) {
        next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
      }
      before = row; row = next;
    }
    return row[b.length];
  }
  const same = (a, b) => a === b || a.endsWith(`.${b}`) || b.endsWith(`.${a}`);
  /** What is wrong with a link that reads `shown` and goes to `real`: {kind, shown, real, like}, or null. */
  function trick(shown, real) {
    let host;
    try { host = new URL(real).hostname.toLowerCase().replace(/^www\./, ''); } catch { return null; }
    const said = /^\s*(https?:\/\/)?((?:[\p{L}\p{N}_-]+\.)+\p{L}{2,})(?:[/:?#]\S*)?\s*$/iu.exec(shown ?? '');
    if (said && (said[1] || ENDS.test(said[2]))) {
      const claimed = said[2].toLowerCase().replace(/^www\./, '');
      let plain = claimed;
      try { plain = new URL(`https://${claimed}`).hostname; } catch { /* as it is */ }
      if (!same(plain, host)) return { kind: 'elsewhere', shown: claimed, real: host };
    }
    if (/(^|\.)xn--/.test(host)) return { kind: 'lookalike', real: host, like: null };
    if (KNOWN.some(k => same(host, k) && host.endsWith(k))) return null;
    const name = host.split('.').at(-2) ?? '';
    for (const n of NAMES) {
      if (name === n) continue;
      if (glyphs(name) === glyphs(n) || (n.length >= 7 && apart(name, n, 2) <= (n.length >= 10 ? 2 : 1))) return { kind: 'lookalike', real: host, like: n };
      if ((n === 'discord' || n.startsWith('steam')) && name.includes(n.slice(0, 7).replace('steamco', 'steam').replace('steampo', 'steam')) && /nitro|gift|free|airdrop|promo|skin/.test(name)) return { kind: 'lookalike', real: host, like: n };
    }
    return null;
  }

  const RUNS = /\.(exe|scr|bat|cmd|com|msi|msix|ps1|vbs|vbe|js|jse|wsf|hta|jar|lnk|reg|dll|cpl|pif|iso|img|vhd|docm|xlsm|pptm|appimage|desktop|run|sh|deb|rpm|apk|dmg|pkg)$/i;
  /** Whether a file with this name can run on somebody's computer. */
  const risky = name => RUNS.test(String(name).trim()) || /[\u202a-\u202e\u2066-\u2069]/.test(name);

  const EMOJI = /[\p{Extended_Pictographic}\u{1f1e6}-\u{1f1ff}\u{1f3fb}-\u{1f3ff}\u200d\ufe0f\u20e3]/gu;
  const ORNAMENT = /[「」『』【】〔〕〈〉《》︱│┃┆┇┊┋|・･•·∙⋅●○◦▪▫■□▸▹►»«╭╰╮╯─━═┌└┐┘├┤➜➤→↳↬﹒︲꒰꒱ʚɞ✦✧★☆♡♥]/gu;
  function plainName(name, { emoji, dashes }) {
    let out = name;
    if (emoji) out = out.replace(EMOJI, '').replace(ORNAMENT, ' ').replace(/^[-_\s]+|[-_\s]+$/g, '').replace(/\s+/g, ' ');
    if (dashes) { out = out.replace(/[-_]+/g, ' ').trim(); out = out.charAt(0).toUpperCase() + out.slice(1); }
    return /[\p{L}\p{N}]/u.test(out) ? out : name;
  }

  const minutes = clock => { const m = /^\s*(\d{1,2})[:.](\d{2})\s*$/.exec(clock ?? ''); return m && m[1] < 24 && m[2] < 60 ? m[1] * 60 + Number(m[2]) : null; };
  function within(from, to, now = new Date()) {
    const a = minutes(from), b = minutes(to), t = now.getHours() * 60 + now.getMinutes();
    if (a === null || b === null || a === b) return false;
    return a < b ? t >= a && t < b : t >= a || t < b;
  }

  // Things kept about people, in a plugin's setting: "id = what" a line, or a list of ids.
  const lineOf = (line, id) => line.slice(0, line.indexOf('=')).trim() === id && line.includes('=');
  const kept = (text, id) => { const line = String(text ?? '').split('\n').find(l => lineOf(l, id)); return line ? line.slice(line.indexOf('=') + 1).trim() : ''; };
  const keep = (text, id, value) => [...String(text ?? '').split('\n').filter(l => l.trim() && !lineOf(l, id)), ...(value.trim() ? [`${id} = ${value.trim().replace(/\n/g, ' ')}`] : [])].join('\n');
  const toggled = (text, id) => { const all = list(text); return (all.includes(id) ? all.filter(x => x !== id) : [...all, id]).join(', '); };

  /** What time it is in `zone`, and how many hours from here. */
  function zoneTime(zone, locale, now = new Date(), mine = undefined) {
    try {
      const wall = timeZone => Date.parse(`${now.toLocaleString('en-US', { timeZone, hourCycle: 'h23' })} UTC`);
      return { time: now.toLocaleTimeString(locale, { timeZone: zone, hour: '2-digit', minute: '2-digit' }), hours: Math.round((wall(zone) - wall(mine)) / 900000) / 4 };
    } catch { return null; }
  }

  /** The ID a message sent at `date` would have. */
  const idAt = date => String(BigInt(Math.max(0, Math.floor(date.getTime()) - EPOCH)) << 22n);

  const isWord = c => c !== undefined && /[\p{L}\p{N}_]/u.test(c);
  /** Where one of `list` is in `text`: [from, to], in order and never one in another. */
  function spots(text, list, whole) {
    const hay = text.toLowerCase(), found = [];
    for (const word of list) {
      const needle = word.toLowerCase();
      if (!needle || hay.length !== text.length) continue;
      for (let at = hay.indexOf(needle); at >= 0; at = hay.indexOf(needle, at + needle.length)) {
        if (!whole || (!isWord(text[at - 1]) && !isWord(text[at + needle.length]))) found.push([at, at + needle.length]);
      }
    }
    found.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    return found.filter(([from], i) => i === 0 || from >= Math.max(...found.slice(0, i).map(f => f[1])));
  }
  const colours = text => [...text.matchAll(/(?<![\w&#/])(#(?:[0-9a-f]{6}|[0-9a-f]{3})(?!\w)|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(?:,\s*[\d.]+\s*)?\))/gi)].map(m => [m.index, m.index + m[0].length, m[0].toLowerCase()]);

  /** Permissions as Discord works them out. `mine`: the person's roles. */
  function may({ guildId, ownerId, userId, roles, mine, overwrites = [] }) {
    const ALL = (1n << 60n) - 1n, ADMIN = 8n;
    if (ownerId === userId) return ALL;
    let can = BigInt(roles[guildId]?.permissions ?? 0);
    for (const id of mine) can |= BigInt(roles[id]?.permissions ?? 0);
    if (can & ADMIN) return ALL;
    const apply = some => { let allow = 0n, deny = 0n; for (const o of some) { allow |= BigInt(o.allow); deny |= BigInt(o.deny); } can = (can & ~deny) | allow; };
    apply(overwrites.filter(o => o.id === guildId));
    apply(overwrites.filter(o => o.id !== guildId && mine.includes(o.id)));
    apply(overwrites.filter(o => o.id === userId));
    return can;
  }

  function span(ms, lang) {
    const it = lang === 'it', m = Math.floor(ms / 60000), h = Math.floor(m / 60), d = Math.floor(h / 24);
    if (m < 1) return it ? 'meno di un minuto' : 'less than a minute';
    if (h < 1) return it ? `${m} ${m === 1 ? 'minuto' : 'minuti'}` : `${m} ${m === 1 ? 'minute' : 'minutes'}`;
    if (d < 1) return m % 60 ? `${h} h ${m % 60} min` : it ? `${h} ${h === 1 ? 'ora' : 'ore'}` : `${h} ${h === 1 ? 'hour' : 'hours'}`;
    return it ? `${d} ${d === 1 ? 'giorno' : 'giorni'}` : `${d} ${d === 1 ? 'day' : 'days'}`;
  }

  /** What is linked and attached in `messages`, each thing once. */
  function gather(messages) {
    const links = new Map(), pictures = new Map(), files = new Map();
    for (const m of messages) {
      for (const [, url] of linksIn(m.content ?? '')) if (!links.has(url)) links.set(url, { url, message: m });
      for (const a of m.attachments ?? []) {
        const into = /^(image|video)\//.test(a.content_type ?? '') || /\.(png|jpe?g|gif|webp|avif|mp4|webm|mov)$/i.test(a.filename) ? pictures : files;
        if (!into.has(a.url)) into.set(a.url, { url: a.url, name: a.filename, size: a.size, message: m });
      }
    }
    return { links: [...links.values()], pictures: [...pictures.values()], files: [...files.values()] };
  }

  function stats(messages) {
    const people = new Map(), emoji = new Map(), hours = Array(24).fill(0);
    let words = 0, files = 0, reactions = 0;
    for (const m of messages) {
      people.set(m.author.id, (people.get(m.author.id) ?? 0) + 1);
      hours[new Date(m.timestamp).getHours()]++;
      words += (m.content ?? '').split(/\s+/).filter(Boolean).length;
      files += m.attachments?.length ?? 0;
      for (const r of m.reactions ?? []) reactions += r.count ?? 0;
      for (const [e] of (m.content ?? '').matchAll(/\p{Emoji_Presentation}(\u200d\p{Extended_Pictographic}\ufe0f?|[\u{1f3fb}-\u{1f3ff}])*/gu)) emoji.set(e, (emoji.get(e) ?? 0) + 1);
    }
    const most = map => [...map].sort((a, b) => b[1] - a[1]);
    return { messages: messages.length, people: most(people), emoji: most(emoji).slice(0, 8), hours, words, files, reactions };
  }

  share.words = { linksIn, accents, symbols, reckon, sum, units, hasUnits, table, asCode, turnCase, around, quietLinks, dice, isDice, pings, trick, risky, plainName, within, kept, keep, toggled, zoneTime, idAt, spots, colours, may, span, gather, stats };
  if (typeof module !== 'undefined') module.exports = share.words;
})(globalThis.crepuscolo ??= {});
