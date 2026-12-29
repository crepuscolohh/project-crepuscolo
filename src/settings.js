// Crepuscolo's own settings, one JSON file. (Discord keeps its own.)
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const DEFAULTS = Object.freeze({
  theme: true,
  cleanLinks: true,
  hideTyping: false,
  callTimer: true,
  soundsInVoice: false,
  snippets: [],
  closeToTray: true,
  startHidden: false,
  autostart: false,
});

const MAX_SNIPPETS = 100;

function snippet(s) {
  if (s === null || typeof s !== 'object') return null;
  const name = typeof s.name === 'string' ? s.name.trim().toLowerCase() : '';
  const text = typeof s.text === 'string' ? s.text : '';
  return /^[\p{L}\p{N}_-]{1,32}$/u.test(name) && text !== '' && text.length <= 2000 ? { name, text } : null;
}

/** `value` with anything unknown, of the wrong kind or malformed left out. */
function valid(value) {
  const out = {};
  if (value === null || typeof value !== 'object') return out;
  for (const [key, fallback] of Object.entries(DEFAULTS)) {
    if (!Object.hasOwn(value, key)) continue;
    if (key === 'snippets') {
      if (!Array.isArray(value.snippets)) continue;
      const named = new Map();
      for (const s of value.snippets.map(snippet)) if (s) named.set(s.name, s);
      out.snippets = [...named.values()].slice(0, MAX_SNIPPETS);
    } else if (typeof value[key] === typeof fallback) {
      out[key] = value[key];
    }
  }
  return out;
}

class Settings {
  constructor(file) {
    this.file = file;
    let saved = {};
    try {
      saved = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (e) {
      // A file that can't be read is kept aside, not overwritten.
      if (e.code !== 'ENOENT') try { fs.renameSync(file, `${file}.broken`); } catch { /* nothing to keep */ }
    }
    this.values = { ...DEFAULTS, ...valid(saved) };
  }

  get(key) { return this.values[key]; }

  set(change) {
    this.values = { ...this.values, ...valid(change) };
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    // Written beside and moved into place, so a crash never leaves half a file.
    fs.writeFileSync(`${this.file}.new`, JSON.stringify(this.values, null, 2));
    fs.renameSync(`${this.file}.new`, this.file);
    return this.values;
  }
}

module.exports = { Settings, DEFAULTS, valid };
