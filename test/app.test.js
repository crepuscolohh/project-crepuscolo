'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { isApp, isDiscord, isPopout, mayOpenOutside } = require('../src/links');
const { DEFAULTS, Settings, valid } = require('../src/settings');
const { unread } = require('../src/unread');
const { cleanText } = require('../src/page/clean');
const { expand } = require('../src/page/snippets');
const { EN, IT, t } = require('../src/page/strings');
const theme = require('../src/theme');

test('only Discord over https is Discord', () => {
  assert.ok(isDiscord('https://discord.com/channels/@me'));
  assert.ok(isDiscord('https://ptb.discord.com/app'));
  for (const url of ['http://discord.com/app', 'https://discord.com.evil.example/app', 'https://evil.example/discord.com', 'https://discord.com:8443/app',
    'https://discord.com@evil.example/', 'file:///app', 'javascript:alert(1)', '', 'nonsense']) assert.equal(isDiscord(url), false, url);
});

test('the app stays in the window, the website goes to the browser', () => {
  for (const p of ['app', 'login', 'channels/1/2', 'invite/abc', 'login/handoff', 'verify']) assert.ok(isApp(`https://discord.com/${p}`), p);
  for (const p of ['', 'blog/x', 'developers/docs', 'apple', 'safetycenter', 'terms']) assert.equal(isApp(`https://discord.com/${p}`), false, p);
});

test('only Discord may open a small window', () => {
  assert.ok(isPopout('about:blank', 'DISCORD_CHANNEL_CALL_POPOUT'));
  assert.ok(isPopout('https://discord.com/popout', 'DISCORD_ACTIVITY_POPOUT'));
  assert.equal(isPopout('https://evil.example/popout', 'DISCORD_X'), false);
  assert.equal(isPopout('about:blank', '_blank'), false);
});

test('no scheme that could start a program is handed to the system', () => {
  for (const url of ['https://example.com', 'http://example.com', 'mailto:a@example.com', 'spotify:track:1', 'steam://run/1']) assert.ok(mayOpenOutside(url), url);
  for (const url of ['file:///etc/passwd', 'smb://host/share', 'javascript:alert(1)', 'ms-msdt:/id', 'vscode://x', 'data:text/html,x', '', '/bin/sh']) assert.equal(mayOpenOutside(url), false, url);
});

test('the title says how much there is to read', () => {
  assert.deepEqual(unread('(3) Discord | #general'), { mentions: 3, any: true });
  assert.deepEqual(unread('(99+) Discord'), { mentions: 99, any: true });
  assert.deepEqual(unread('• Discord | Friends'), { mentions: 0, any: true });
  assert.deepEqual(unread('Discord | #room (3)'), { mentions: 0, any: false });
});

test('links lose what tracks and keep the rest', () => {
  assert.equal(cleanText('see https://youtu.be/abc?si=xyz&t=30, ok'), 'see https://youtu.be/abc?t=30, ok');
  assert.equal(cleanText('https://example.com/?utm_source=a&id=1&fbclid=z#part'), 'https://example.com/?id=1#part');
  assert.equal(cleanText('https://example.com/?utm_source=a'), 'https://example.com/');
  assert.equal(cleanText('(https://example.com/a?gclid=1)'), '(https://example.com/a)');
  assert.equal(cleanText('https://www.amazon.it/dp/B000/ref=sr_1_1?keywords=x&qid=1'), 'https://www.amazon.it/dp/B000?keywords=x');
});

test('links with nothing to clean stay exactly as written', () => {
  for (const s of ['https://example.com/a?sig=A%2fb+c&x=', 'https://en.wikipedia.org/wiki/Dusk_(film)', 'https://example.com/?s=1', 'no link here', 'http://', 'https://notyoutube.com/?si=1']) {
    assert.equal(cleanText(s), s);
  }
});

test('a quick reply needs its own word', () => {
  const all = [{ name: 'via', text: 'On my way' }, { name: 'perché', text: 'Because' }];
  assert.deepEqual(expand('ok ;via', all), { erase: 4, text: 'On my way' });
  assert.deepEqual(expand(';VIA', all), { erase: 4, text: 'On my way' });
  assert.deepEqual(expand(';perché', all), { erase: 7, text: 'Because' });
  for (const s of ['x;via', ';vi', ';via ', 'via', ';', '']) assert.equal(expand(s, all), null, s);
});

test('settings keep only what makes sense', () => {
  assert.deepEqual(valid({ theme: 'yes', startHidden: true, other: 1, __proto__: { theme: false } }), { startHidden: true });
  assert.deepEqual(valid({ snippets: [{ name: 'A', text: 'x' }, { name: 'a', text: 'y' }, { name: 'b c', text: 'x' }, { name: 'd', text: '' }, null, 3] }), { snippets: [{ name: 'a', text: 'y' }] });
  assert.deepEqual(valid(null), {});
});

test('settings survive a restart, and a damaged file', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'crepuscolo-'));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  const file = path.join(dir, 'deep', 'crepuscolo.json');
  new Settings(file).set({ startHidden: true });
  assert.equal(new Settings(file).get('startHidden'), true);
  fs.writeFileSync(file, '{"startHidden": tr');
  assert.deepEqual(new Settings(file).values, { ...DEFAULTS });
  assert.equal(fs.readFileSync(`${file}.broken`, 'utf8'), '{"startHidden": tr');
});

test('every word is there in both languages', () => {
  assert.deepEqual(Object.keys(IT), Object.keys(EN));
  assert.equal(t('it-IT'), IT);
  assert.equal(t('fr'), EN);
  assert.equal(t(undefined), EN);
});

test('the theme dyes whole scales and stays off light and high-contrast themes', () => {
  const css = theme.css();
  for (const step of [1, 50, 100]) assert.match(css, new RegExp(`--neutral-${step}-hsl:`));
  assert.match(css, /--blurple-100-hsl:/);
  assert.match(css, /--brand-500-hsl:355 62% 49%/);
  assert.match(css, /:not\(\.high-contrast-mode\)/);
  assert.doesNotMatch(css, /NaN|undefined|theme-light/);
  // A page that clips instead of scrolling grows past the window, and takes the message box with it.
  assert.doesNotMatch(css, /overflow:/);
});
