// Themes made for Discord by other people: one CSS file, from a link or from the computer.
'use strict';

const { net } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const LARGEST = 4 * 1024 * 1024;
const DEEPEST = 4;

/** Only https: whoever could change a theme on its way could draw anything over Discord. */
function mayFetch(url) {
  try { const u = new URL(url); return u.protocol === 'https:' && !u.username && !u.password; } catch { return false; }
}

const IMPORT = /@import\s+(?:url\(\s*)?(["']?)([^"')\s;]+)\1\s*\)?([^;]*);/g;

/** `css` with what it imports put in its place, and its relative addresses made whole. */
async function whole(css, from, fetchText, deep = 0, budget = { left: LARGEST }) {
  budget.left -= css.length;
  if (budget.left < 0) throw new Error('too large');
  const base = from && (u => { try { return new URL(u, from).href; } catch { return u; } });
  const parts = [];
  let last = 0;
  for (const m of css.matchAll(IMPORT)) {
    parts.push(css.slice(last, m.index));
    last = m.index + m[0].length;
    const url = base ? base(m[2]) : m[2];
    if (deep >= DEEPEST || !mayFetch(url)) continue;
    const inner = await fetchText(url).then(text => whole(text, url, fetchText, deep + 1, budget)).catch(e => { if (e.message === 'too large') throw e; return ''; });
    const media = m[3].trim();
    parts.push(media && !/^(layer|supports)\b/.test(media) ? `@media ${media} {${inner}}` : inner);
  }
  parts.push(css.slice(last));
  const out = parts.join('');
  return base ? out.replace(/url\(\s*(["']?)(?!["']?(?:data:|https?:|#))([^"')]+)\1\s*\)/g, (_, q, u) => `url("${base(u.trim())}")`) : out;
}

async function fetchText(url) {
  const answer = await net.fetch(url, { credentials: 'omit', signal: AbortSignal.timeout(20000) });
  if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
  const text = await answer.text();
  if (text.length > LARGEST) throw new Error('too large');
  if (/^\s*<(!doctype|html)/i.test(text)) throw new Error('not css');
  return text;
}

class Themes {
  constructor(file) { this.file = file; }
  css() { try { return fs.readFileSync(this.file, 'utf8'); } catch { return ''; } }
  keep(css) { fs.mkdirSync(path.dirname(this.file), { recursive: true }); fs.writeFileSync(this.file, css); return css; }
  clear() { fs.rmSync(this.file, { force: true }); }
  async fromLink(url) {
    if (!mayFetch(url)) throw new Error('https');
    return this.keep(await whole(await fetchText(url), url, fetchText));
  }
  async fromFile(file) {
    if (fs.statSync(file).size > LARGEST) throw new Error('too large');
    return this.keep(await whole(fs.readFileSync(file, 'utf8'), null, fetchText));
  }
}

module.exports = { Themes, whole, mayFetch };
