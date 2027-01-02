'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const Module = require('node:module');

// Electron isn't here in the tests; nothing below uses it.
const load = Module._load;
Module._load = function (name, ...rest) { return name === 'electron' ? { net: {} } : load.call(this, name, ...rest); };
const { Games, frame } = require('../src/games');
const { whole, mayFetch } = require('../src/themes');
const { Talk } = require('../src/talk');
const { Settings, valid } = require('../src/settings');
const { cleanText } = require('../src/page/clean');
const { bundle, FILES } = require('../src/mod');

const folder = () => fs.mkdtempSync(path.join(os.tmpdir(), 'crepuscolo-test-'));

function reader(socket) {
  let kept = Buffer.alloc(0);
  const waiting = [], ready = [];
  socket.on('data', d => {
    kept = Buffer.concat([kept, d]);
    while (kept.length >= 8 && kept.length >= 8 + kept.readUInt32LE(4)) {
      const size = kept.readUInt32LE(4), one = [kept.readUInt32LE(0), JSON.parse(kept.subarray(8, 8 + size))];
      kept = kept.subarray(8 + size);
      waiting.length ? waiting.shift()(one) : ready.push(one);
    }
  });
  return () => new Promise(done => (ready.length ? done(ready.shift()) : waiting.push(done)));
}

test('games say what is played and get nothing else', { skip: process.platform === 'win32' }, async () => {
  const dir = folder(), told = [];
  // One left over by a program that crashed, and one that is somebody's.
  const other = net.createServer(() => {});
  await new Promise(done => other.listen(path.join(dir, 'discord-ipc-0'), done));
  const games = new Games(x => told.push(x));
  const place = await games.start(dir);
  assert.equal(place, path.join(dir, 'discord-ipc-1'));
  const socket = net.connect(place), read = reader(socket);
  socket.write(frame(0, { v: 1, client_id: '123' }));
  assert.equal((await read())[1].evt, 'READY');
  // Two frames cut in the wrong places.
  const both = Buffer.concat([frame(1, { cmd: 'SET_ACTIVITY', nonce: 'a', args: { pid: 7, activity: { details: 'Level 3' } } }), frame(1, { cmd: 'GET_GUILDS', nonce: 'b' })]);
  socket.write(both.subarray(0, 11)); setTimeout(() => socket.write(both.subarray(11)), 20);
  assert.equal((await read())[1].nonce, 'a');
  const refused = (await read())[1];
  assert.equal(refused.evt, 'ERROR');
  assert.equal(refused.nonce, 'b');
  assert.deepEqual(told, [{ socketId: 'crepuscolo-1', clientId: '123', pid: 7, activity: { details: 'Level 3' } }]);
  socket.write(frame(3, { x: 1 }));
  assert.deepEqual(await read(), [4, { x: 1 }]);
  socket.destroy();
  while (told.length < 2) await new Promise(r => setTimeout(r, 10));
  assert.equal(told[1].activity, null);
  games.stop();
  other.close();
});

test('themes keep to https and bring their imports along', async () => {
  assert.ok(mayFetch('https://a.example/t.css'));
  for (const url of ['http://a.example/t.css', 'file:///etc/passwd', 'https://u:p@a.example/', 'nonsense']) assert.equal(mayFetch(url), false, url);
  const files = { 'https://a.example/x/in.css': 'b{background:url(img/p.png)}@import "https://a.example/gone.css";', 'https://a.example/loop.css': '@import url(loop.css);c{}' };
  const get = async url => { if (!(url in files)) throw new Error('HTTP 404'); return files[url]; };
  const css = await whole('/**/@import url("x/in.css");@import "http://plain.example/a.css"; a{background:url(data:x)}', 'https://a.example/t.css', get);
  assert.ok(css.includes('b{background:url("https://a.example/x/img/p.png")}'));
  assert.ok(css.includes('a{background:url(data:x)}') && !css.includes('@import'));
  assert.equal((await whole('@import url(loop.css);', 'https://a.example/t.css', get)).match(/c\{\}/g).length, 4);
});

test('push to talk: held or tapped', () => {
  let now = 0, timers = [], press;
  const clock = { setTimeout: (f, ms) => { const t = { f, at: now + ms }; timers.push(t); return t; }, clearTimeout: t => { timers = timers.filter(x => x !== t); } };
  const pass = ms => { for (const end = now + ms; now < end; now++) for (const t of timers.filter(x => x.at <= now)) { timers = timers.filter(x => x !== t); t.f(); } };
  const told = [];
  const talk = new Talk({ register: (_, f) => { press = f; return true; }, unregister: () => {} }, on => told.push([now, on]), clock);
  assert.ok(talk.use('F8'));
  press(); pass(500); for (let i = 0; i < 20; i++) { press(); pass(33); }
  assert.deepEqual(told, [[0, true]]);
  pass(400);
  assert.equal(told.length, 2, 'let go');
  told.length = 0; press(); pass(5000);
  assert.deepEqual(told.map(x => x[1]), [true], 'a tap stays open');
  press();
  assert.deepEqual(told.map(x => x[1]), [true, false]);
  press(); talk.use('');
  assert.equal(talk.talking, false);
});

test('sounds in your voice, a setting until 0.3, stay as they were', () => {
  for (const was of [true, false]) {
    const file = path.join(folder(), 'crepuscolo.json');
    fs.writeFileSync(file, JSON.stringify({ soundsInVoice: was, plugins: { CallTimer: { on: false } } }));
    const s = new Settings(file);
    assert.equal(s.plugin('SoundsInVoice') !== null, was);
    assert.equal(s.plugin('CallTimer'), null);
    // Changed since: what it was doesn't come back.
    s.set({ plugins: { SoundsInVoice: { on: !was } } });
    assert.equal(new Settings(file).plugin('SoundsInVoice') !== null, !was);
  }
});

test('settings of 0.1 move to the plugins', () => {
  const file = path.join(folder(), 'crepuscolo.json');
  fs.writeFileSync(file, JSON.stringify({ theme: false, cleanLinks: false, hideTyping: true, callTimer: true, soundsInVoice: true, snippets: [] }));
  const s = new Settings(file);
  assert.equal(s.get('theme'), false);
  assert.ok(s.plugin('SoundsInVoice'));
  assert.equal(s.plugin('ClearURLs'), null);
  assert.ok(s.plugin('SilentTyping') && s.plugin('CallTimer') && s.plugin('MessageLogger'));
  assert.equal(s.get('snippets').length, 4);
  s.set({ snippets: [], plugins: { ClearURLs: { on: true }, Nope: { on: true } } });
  const again = new Settings(file);
  assert.deepEqual(again.get('snippets'), []);
  assert.ok(again.plugin('ClearURLs').cleanEdits && again.plugin('SilentTyping'));
});

test('new settings are checked', () => {
  const v = valid({ gradient: 99, typing: { move: 2, a: 'red' }, pins: ['a', 3], notes: { 'x': 'a', '123456789012345678': 'ok' }, saved: [{ id: '1' }], presence: { name: 'A', type: 'x', partyNow: -1 }, talkKey: 5 });
  assert.equal(v.gradient, undefined);
  assert.equal(v.typing.move, 2);
  assert.equal(v.typing.a, '#ff7a6b');
  assert.deepEqual(v.pins, ['a']);
  assert.deepEqual(v.notes, { '123456789012345678': 'ok' });
  assert.deepEqual(v.saved, []);
  assert.equal(v.presence.name, 'A');
  assert.equal(v.presence.type, 0);
  assert.equal(v.talkKey, undefined);
});

test('own link rules', () => {
  assert.equal(cleanText('https://a.example/?x=1&y=2&track_a=3', 'x@a.example\ntrack_*\n\nbad rule'), 'https://a.example/?y=2');
  assert.equal(cleanText('https://b.example/?x=1', 'x@a.example'), 'https://b.example/?x=1');
});

test('the part in the page is one well-formed function', () => {
  assert.equal(typeof (0, eval)(bundle()), 'function');
  for (const f of FILES) assert.ok(fs.existsSync(path.join(__dirname, '..', 'src', f)), f);
});
