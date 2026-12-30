// News as the native Crepuscolo writes it (feed.json): reading, joining and putting it in words.
(function (share) {
  'use strict';

  const SEVERITY = { Info: ['News', 'Notizia'], Update: ['Update', 'Aggiornamento'], Warning: ['Warning', 'Attenzione'], Critical: ['Urgent', 'Urgente'] };
  const ICON = { Info: 'ℹ️', Update: '🚀', Warning: '⚠️', Critical: '🚨' };
  const CATEGORIES = ['Fixed', 'Feature', 'RPC', 'Voice/Video', 'Linux/Debian', 'Security', 'Performance', 'UI'];
  const LISTS = ['broadcasts', 'bug_fixes', 'releases'];
  const MOST = 200;

  const words = (v, most = 4000) => (typeof v === 'string' ? v.slice(0, most) : '');
  const among = (v, all, start) => (all.includes(v) ? v : start);
  const web = v => (/^https:\/\//.test(words(v)) ? words(v, 2000) : '');
  const file = f => (f && typeof f === 'object' && words(f.filename) ? { filename: words(f.filename, 200), size_bytes: Number(f.size_bytes) || 0, sha256: /^[0-9a-f]{64}$/i.test(f.sha256) ? f.sha256 : '', local_path: null, download_url: web(f.download_url) || null } : null);
  const ITEMS = {
    broadcasts: b => ({ title: words(b.title, 200), message: words(b.message), severity: among(b.severity, Object.keys(SEVERITY), 'Info'), active: b.active === true, show_banner: b.show_banner === true }),
    bug_fixes: b => ({ title: words(b.title, 200), description: words(b.description), version: words(b.version, 40), category: among(b.category, CATEGORIES, 'Fixed'), severity: among(b.severity, ['Critical', 'High', 'Normal', 'Low'], 'Normal'), status: among(b.status, ['Fixed', 'InProgress', 'Investigating'], 'Fixed'), component: words(b.component, 100), pinned: b.pinned === true, attachment: file(b.attachment) }),
    releases: r => ({ version: words(r.version, 40), title: words(r.title, 200), channel: among(r.channel, ['Stable', 'Beta', 'Hotfix', 'Nightly'], 'Stable'), notes: words(r.notes, 20000), download_url: web(r.download_url), attachments: (Array.isArray(r.attachments) ? r.attachments : []).map(file).filter(Boolean).slice(0, 20) }),
  };
  /** Only what a feed can hold, whatever `value` is. */
  function clean(value) {
    const out = { schema_version: 1 };
    for (const key of LISTS) {
      const all = Array.isArray(value?.[key]) ? value[key] : [];
      out[key] = all.filter(x => x && typeof x === 'object' && Number.isSafeInteger(x.id) && x.id >= 0).slice(0, MOST).map(x => ({ id: x.id, ...ITEMS[key](x), created_at: words(x.created_at, 60), author: words(x.author, 100) }));
    }
    return out;
  }
  /** `mine` with what's new in `theirs` first; one with an ID that's already there is left out. */
  function merge(mine, theirs) {
    const feed = { schema_version: 1 };
    let count = 0;
    for (const key of LISTS) {
      const fresh = theirs[key].filter(x => !mine[key].some(o => o.id === x.id));
      count += fresh.length;
      feed[key] = [...fresh, ...mine[key]].slice(0, MOST);
    }
    return { feed, count };
  }

  const bytes = n => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : n < 1073741824 ? `${(n / 1048576).toFixed(1)} MB` : `${(n / 1073741824).toFixed(2)} GB`);
  const day = v => { const d = new Date(v); return Number.isNaN(d.getTime()) ? String(v) : d.toISOString().slice(0, 10); };
  const STATUS = { Fixed: 'Fixed', InProgress: 'In Progress', Investigating: 'Investigating' };
  const paragraphs = (...parts) => parts.filter(p => p && p.trim()).join('\n\n');
  const broadcast = (b, mention = '') => paragraphs(mention.trim(), `## ${ICON[b.severity]} ${b.title}`, b.message, `*Crepuscolo, ${day(b.created_at)}*`);
  const fix = b => paragraphs(`### 🐛 ${b.title}`, `**${STATUS[b.status]}** in ${b.version}, ${b.severity.toLowerCase()}, ${b.component ? `\`${b.component}\`, ` : ''}${b.category}`, b.description, `*Crepuscolo, ${day(b.created_at)}*`);
  const release = (r, mention = '') => paragraphs(mention.trim(), `## 🚀 ${r.title || 'Crepuscolo'} ${r.version} (${r.channel})`, r.notes, r.download_url && `**Download:** ${r.download_url}`,
    r.attachments.length > 0 && `**Files:**\n${r.attachments.map(a => `- \`${a.filename}\` (${bytes(a.size_bytes)}), SHA-256 \`${a.sha256}\``).join('\n')}`, `*Crepuscolo, ${day(r.created_at)}*`);

  /** The program's own changelog: `[{version, parts}]`, a part being a paragraph or a list. */
  function versions(markdown) {
    const all = [];
    for (const line of String(markdown ?? '').split(/\r?\n/)) {
      const version = /^## v?(\d+\.\d+\.\d+)/.exec(line)?.[1];
      if (version) { all.push({ version, parts: [] }); continue; }
      const now = all.at(-1);
      if (!now || !line.trim()) { if (now) now.open = false; continue; }
      const item = /^- (.*)/.exec(line)?.[1], last = now.parts.at(-1);
      if (item !== undefined) { if (Array.isArray(last)) last.push(item); else now.parts.push([item]); } else if (/^\s+\S/.test(line) && Array.isArray(last)) last[last.length - 1] += ` ${line.trim()}`; else if (now.open && typeof last === 'string') now.parts[now.parts.length - 1] += ` ${line.trim()}`; else now.parts.push(line.trim());
      now.open = true;
    }
    return all.map(({ version, parts }) => ({ version, parts }));
  }
  const changelog = (mine, feed) => `${[
    '# Crepuscolo Desktop', ...mine.map(v => paragraphs(`## ${v.version}`, ...v.parts.map(p => (Array.isArray(p) ? p.map(l => `- ${l}`).join('\n') : p)))),
    ...feed.releases.map(r => release(r)), ...(feed.bug_fixes.length ? ['## Fixes'] : []), ...feed.bug_fixes.map(fix)].join('\n\n')}\n`;
  /** Without what only this computer knows. */
  const outside = feed => clean(feed);

  function isWebhook(url) {
    try { const u = new URL(url); return u.protocol === 'https:' && !u.username && !u.password && !u.port && ['discord.com', 'discordapp.com', 'canary.discord.com', 'ptb.discord.com'].includes(u.hostname) && /^\/api\/webhooks\/\d+\/[\w-]+$/.test(u.pathname); } catch { return false; }
  }

  const feed = { SEVERITY, ICON, CATEGORIES, clean, merge, bytes, broadcast, fix, release, versions, changelog, outside, isWebhook };
  if (share.text) share.text.feed = feed;
  if (typeof module !== 'undefined') module.exports = feed;
})(globalThis.crepuscolo ??= {});
