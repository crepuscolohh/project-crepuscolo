// Crepuscolo's own settings, one JSON file. (Discord keeps its own.)
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { plugins } = require('./mod/catalog');

const text = (value, most) => typeof value === 'string' && value.length <= most ? value : undefined;
const colour = value => /^#[0-9a-f]{6}$/i.test(value) ? value : undefined;
const whole = (value, low, high) => Number.isInteger(value) && value >= low && value <= high ? value : undefined;
const id = value => typeof value === 'string' && /^\d{15,21}$/.test(value);
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const known = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

function snippet(s) {
  if (!object(s)) return null;
  const name = typeof s.name === 'string' ? s.name.trim().toLowerCase() : '';
  const words = typeof s.text === 'string' ? s.text : '';
  if (!/^[\p{L}\p{N}_-]{1,32}$/u.test(name) || words === '' || words.length > 2000) return null;
  return { name, text: words, ...(text(s.title, 80) && { title: s.title }) };
}

const START_SNIPPETS = [
  { name: 'shrug', title: 'Shrug', text: '¯\\_(ツ)_/¯' },
  { name: 'tableflip', title: 'Table flip', text: '(╯°□°)╯︵ ┻━┻' },
  { name: 'unflip', title: 'Table back', text: '┬─┬ノ( º _ ºノ)' },
  { name: 'crepuscolo', title: 'Crepuscolo', text: 'https://crepuscolohh.github.io/crepuscolo/' },
];

/** What Crepuscolo says you are doing (the CustomRPC plugin). */
const PRESENCE = Object.freeze({ on: false, type: 0, name: '', details: '', state: '', url: '', timer: 'none', since: 0, app: '', large: '', largeText: '', small: '', smallText: '',
  button1: '', link1: '', button2: '', link2: '', partyNow: 0, partyMost: 0 });
function presence(value) {
  const out = { ...PRESENCE };
  for (const [key, start] of Object.entries(PRESENCE)) {
    const v = value[key];
    if (typeof v !== typeof start || (typeof v === 'string' && v.length > 512) || (typeof v === 'number' && !(v >= 0 && Number.isFinite(v)))) continue;
    out[key] = v;
  }
  return out;
}

const TYPING = Object.freeze({ move: 0, colour: 0, flow: 0, a: '#ff7a6b', b: '#a78bfa' });
const list = (most, check) => value => Array.isArray(value) ? value.map(check).filter(Boolean).slice(0, most) : undefined;
const yes = value => typeof value === 'boolean' ? value : undefined;

/** Each setting: where it starts, and what of a value can be kept (undefined: nothing). */
const SETTINGS = {
  theme: [true, yes],
  gradient: [-1, v => whole(v, -1, 23)],
  themeName: ['', v => text(v, 300)],
  quickCss: ['', v => text(v, 200000)],
  typing: [TYPING, v => object(v) ? { ...TYPING, ...known({ move: whole(v.move, 0, 6), colour: whole(v.colour, 0, 3), flow: whole(v.flow, 0, 2), a: colour(v.a), b: colour(v.b) }) } : undefined],
  micVolume: [100, v => whole(v, 0, 200)],
  snippets: [START_SNIPPETS, v => Array.isArray(v) ? [...new Map(v.map(snippet).filter(Boolean).map(s => [s.name, s])).values()].slice(0, 100) : undefined],
  closeToTray: [true, yes],
  startHidden: [false, yes],
  autostart: [false, yes],
  autoscroll: [false, yes],
  plugins: [plugins(null), plugins],
  pins: [[], list(12, v => text(v, 32))],
  notes: [{}, v => object(v) ? Object.fromEntries(Object.entries(v).filter(([k, n]) => id(k) && text(n, 4000)).slice(0, 5000)) : undefined],
  saved: [[], list(500, v => object(v) && id(v.id) && id(v.channel) ? { id: v.id, channel: v.channel, author: text(v.author, 100) ?? '', place: text(v.place, 200) ?? '', text: text(v.text, 4000) ?? '', time: text(v.time, 40) ?? '' } : null)],
  notepad: ['', v => text(v, 50000)],
  tabs: [[], list(20, v => (id(v) ? v : null))],
  // Minutes of use each day (TimeSpent), and what you were before a call (BusyStatus).
  usage: [{}, v => object(v) ? Object.fromEntries(Object.entries(v).filter(([day, n]) => /^\d{4}-\d\d-\d\d$/.test(day) && whole(n, 0, 1440) !== undefined).sort().slice(-90)) : undefined],
  statusBefore: ['', v => ['', 'online', 'idle'].includes(v) ? v : undefined],
  presence: [PRESENCE, v => object(v) ? presence(v) : undefined],
  games: [true, yes],
  spamWarnings: [true, yes],
  spotify: [false, yes],
  requestLog: [false, yes],
  talkKey: ['', v => text(v, 60)],
  newsSeen: [[], list(200, v => whole(v, 0, Number.MAX_SAFE_INTEGER))],
  admin: [{}, v => object(v) && JSON.stringify(v).length < 500000 ? v : undefined],
};
const DEFAULTS = Object.freeze(Object.fromEntries(Object.entries(SETTINGS).map(([key, [start]]) => [key, start])));

/** `value` with anything unknown, of the wrong kind or malformed left out. */
function valid(value) {
  const out = {};
  if (!object(value)) return out;
  for (const [key, [, keep]] of Object.entries(SETTINGS)) {
    const kept = Object.hasOwn(value, key) ? keep(value[key]) : undefined;
    if (kept !== undefined) out[key] = kept;
  }
  return out;
}

/** Settings of earlier versions, when some of today's plugins were switches of their own: four in 0.1, the soundboard until 0.3. */
function moved(saved) {
  if (!object(saved)) return saved;
  const now = object(saved.plugins) ? saved : first(saved);
  if (typeof saved.soundsInVoice !== 'boolean' || object(now.plugins.SoundsInVoice)) return now;
  return { ...now, plugins: { ...now.plugins, SoundsInVoice: { on: saved.soundsInVoice } } };
}
function first(saved) {
  const was = (key, plugin) => typeof saved[key] === 'boolean' ? { [plugin]: { on: saved[key] } } : {};
  return { ...saved, ...(saved.snippets?.length === 0 && { snippets: START_SNIPPETS }),
    plugins: { ...was('cleanLinks', 'ClearURLs'), ...was('hideTyping', 'SilentTyping'), ...was('callTimer', 'CallTimer') } };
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
    this.values = { ...DEFAULTS, ...valid(moved(saved)) };
  }

  get(key) { return this.values[key]; }
  /** The plugin's settings while it is on, or null. */
  plugin(name) { return this.values.plugins[name].on ? this.values.plugins[name] : null; }

  set(change) {
    if (!object(change)) return this.values;
    const next = { ...change };
    if (object(change.plugins)) {
      next.plugins = { ...this.values.plugins };
      for (const [name, mine] of Object.entries(change.plugins)) if (Object.hasOwn(next.plugins, name) && object(mine)) next.plugins[name] = { ...next.plugins[name], ...mine };
    }
    this.values = { ...this.values, ...valid(next) };
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    // Written beside and moved into place, so a crash never leaves half a file.
    fs.writeFileSync(`${this.file}.new`, JSON.stringify(this.values, null, 2), { mode: 0o600 });
    fs.renameSync(`${this.file}.new`, this.file);
    return this.values;
  }
}

module.exports = { Settings, DEFAULTS, valid, moved };
