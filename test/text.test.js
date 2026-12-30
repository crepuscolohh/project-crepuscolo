'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const t = require('../src/mod/text');

const on = new Proxy({}, { get: () => true });

test('styles leave code, links and mentions alone', () => {
  assert.equal(t.transform('hello', 'mocking'), 'HeLlO');
  assert.equal(t.transform('hi', 'smallcaps'), 'ʜɪ');
  assert.equal(t.transform('a b', 'clap'), 'a 👏 b');
  assert.equal(t.transform('abc', 'reverse'), 'cba');
  assert.equal(t.transform('hi there', 'spoilers'), '||hi|| ||there||');
  assert.equal(t.transform('hi `code` https://x.org/Ab', 'reverse'), 'ih `code` https://x.org/Ab');
  assert.equal(t.transform('ciao <@12>', 'mocking'), 'CiAo <@12>');
  assert.equal(t.transform('ciao ||https://x.org/Ab|| (<@12>)', 'mocking'), 'CiAo ||https://x.org/Ab|| (<@12>)');
  assert.equal(t.transform('hello', 'none'), 'hello');
});

test('corrections keep the case and skip code', () => {
  assert.equal(t.correct("Perche' non puo' -> si...", { smartTypography: true, commonTypos: true }), 'Perché non può → si…');
  assert.equal(t.correct('TEH `teh` ```a -> b```', { smartTypography: true, commonTypos: true }), 'THE `teh` ```a -> b```');
  assert.equal(t.correct('https://a.it/teh... <:teh:12> teh', { smartTypography: true, commonTypos: true }), 'https://a.it/teh... <:teh:12> the');
  assert.equal(t.correct('teh', { smartTypography: true, commonTypos: false }), 'teh');
});

test('sentences start with a capital', () => {
  assert.equal(t.capitalize('ciao. come va? bene', { capitalizeSentences: true }), 'Ciao. Come va? Bene');
  assert.equal(t.capitalize('ciao. come va?', { capitalizeSentences: false }), 'Ciao. come va?');
  assert.equal(t.capitalize('https://a.it ciao', { capitalizeSentences: true }), 'https://a.it ciao');
  assert.equal(t.capitalize('ok. https://a.it', { capitalizeSentences: true }), 'Ok. https://a.it');
  assert.equal(t.capitalize('/me ride', { capitalizeSentences: true }), '/me ride');
});

test('commands', () => {
  assert.equal(t.command('/shrug mah'), 'mah ¯\\_(ツ)_/¯');
  assert.equal(t.command('/lenny'), '( ͡° ͜ʖ ͡°)');
  assert.equal(t.command('/me ride'), '*ride*');
  assert.equal(t.command('/me'), '/me');
  assert.equal(t.command('/constructor x'), '/constructor x');
  assert.equal(t.command('ciao'), 'ciao');
});

test('open code blocks are closed', () => {
  assert.equal(t.closeFences('```js\na'), '```js\na\n```');
  assert.equal(t.closeFences('```a```'), '```a```');
});

test('spoilers', () => {
  assert.equal(t.spoiler('ciao a te', 'whole'), '||ciao a te||');
  assert.equal(t.spoiler('ciao ||a||', 'word'), '||ciao|| ||a||');
  assert.equal(t.spoiler('||già||', 'whole'), '||già||');
});

test('replacement rules', () => {
  assert.equal(t.replaceAll('brb, brb', '// note => x\nbrb => torno subito\n\nniente'), 'torno subito, torno subito');
  assert.equal(t.replaceAll('a', 'a => $& $1'), '$& $1');
});

test('social links', () => {
  assert.equal(t.fixEmbeds('https://x.com/a/status/1?s=2 e https://x.com/a', on), 'https://fxtwitter.com/a/status/1?s=2 e https://x.com/a'.replace('fxtwitter.com', 'true'));
  const s = { twitter: true, twitterProxy: 'vxtwitter.com', instagram: true, tiktok: true, reddit: true, bluesky: false };
  assert.equal(t.fixEmbeds('https://www.twitter.com/a/status/1', s), 'https://vxtwitter.com/a/status/1');
  assert.equal(t.fixEmbeds('https://www.instagram.com/reel/x/ https://vm.tiktok.com/Z', s), 'https://ddinstagram.com/reel/x/ https://vxtiktok.com/Z');
  assert.equal(t.fixEmbeds('https://old.reddit.com/r/a/comments/b `https://x.com/a/status/1`', s), 'https://rxddit.com/r/a/comments/b `https://x.com/a/status/1`');
  assert.equal(t.fixEmbeds('https://bsky.app/profile/a/post/b', s), 'https://bsky.app/profile/a/post/b');
});

test('times become Discord’s', () => {
  const now = new Date(2026, 11, 30, 12, 0, 0).getTime(), s = now / 1000, all = { style: 'f', convertRelative: true, convertClock: true };
  assert.equal(t.timestamps('@now', all, now), `<t:${s}:f>`);
  assert.equal(t.timestamps('ci vediamo in 30m', all, now), `ci vediamo <t:${s + 1800}:R>`);
  assert.equal(t.timestamps('alle 18:30', all, now), `alle <t:${s + 6.5 * 3600}:t>`);
  assert.equal(t.timestamps('2026-12-31 08:00', all, now), `<t:${s + 20 * 3600}:f>`);
  assert.equal(t.timestamps('https://a.it/18:30 <t:5:R> 10:20:30 2026-13-40 08:00', { ...all, convertClock: false }, now), 'https://a.it/18:30 <t:5:R> 10:20:30 2026-13-40 08:00');
  assert.equal(t.timestamps('https://a.it/18:30 10:20:30', all, now), 'https://a.it/18:30 10:20:30');
});

test('long messages are cut in pieces that fit', () => {
  const plain = 'parola '.repeat(700).trim();
  const cut = t.split(plain, 2000);
  assert.ok(cut.length === 3 && cut.every(p => p.length <= 2000));
  assert.equal(cut.join(''), plain);
  const code = t.split(`prima\n\`\`\`js\n${'riga di codice\n'.repeat(300)}\`\`\`\ndopo`, 2000);
  assert.ok(code.every(p => p.length <= 2000 && (p.split('```').length - 1) % 2 === 0));
  assert.ok(code[1].startsWith('```js\n'));
  const emoji = t.split('🔥'.repeat(1500), 2000);
  assert.equal(emoji.join(''), '🔥'.repeat(1500));
  assert.ok(emoji.every(p => p.length <= 2000 && !/[\ud800-\udbff]$/.test(p)));
  assert.deepEqual(t.split('corto', 2000), ['corto']);
});

test('zalgo is calmed and accents stay', () => {
  assert.equal(t.calm('z\u0300\u0301\u0302a', 1), 'z\u0300a');
  assert.equal(t.calm('perché e\u0301', 1), 'perché e\u0301');
  assert.equal(t.calm('a\u0300', 0), 'a');
});

test('keywords and spam', () => {
  assert.equal(t.keyword('Un Giveaway!', 'drop, giveaway', true), 'giveaway');
  assert.equal(t.keyword('dropped', 'drop', true), null);
  assert.equal(t.keyword('dropped', 'drop', false), 'drop');
  assert.equal(t.keyword('dropped drop', 'drop', true), 'drop');
  assert.ok(t.spam('Claim your FREE NITRO now!', { phrases: 'free nitro\n', maxRepeatChars: 18 }));
  assert.ok(t.spam('a'.repeat(20), { phrases: '', maxRepeatChars: 18 }));
  assert.ok(!t.spam('Un messaggio normale', { phrases: 'free nitro', maxRepeatChars: 18 }));
  assert.ok(!t.spam('a'.repeat(20), { phrases: '', maxRepeatChars: 0 }));
});

test('names, times and files', () => {
  assert.equal(t.name('Luna', 'luna_', 'nick_user'), 'Luna (@luna_)');
  assert.equal(t.name('Luna', 'luna', 'user_only'), 'Luna');
  assert.equal(t.name('Luna', 'moon', 'user_nick'), '@moon (Luna)');
  assert.equal(t.callTime(5025, 'stopwatch'), '01:23:45');
  assert.equal(t.callTime(65, 'human'), '1m 5s');
  assert.equal(t.born('175928847299117063').toISOString(), '2016-04-30T11:18:25.796Z');
  const how = { hour12: false, locale: 'it', yesterday: c => `Ieri ${c}`, ago: x => `${x} fa` }, now = new Date(2026, 11, 30, 12, 0, 10);
  assert.equal(t.time(new Date(2026, 11, 30, 11, 55, 9), { showSeconds: true, showRelative: true }, how, now), '11:55:09 (5m fa)');
  assert.equal(t.time(new Date(2026, 11, 29, 23, 0, 0), {}, how, now), 'Ieri 23:00');
  assert.equal(t.time(new Date(2026, 11, 1, 23, 0, 0), {}, how, now), '01/12/2026 23:00');
  assert.equal(t.fileName('vacanze.al.mare.PNG', 0, { method: 'consistent', consistentName: '' }), 'file.PNG');
  assert.equal(t.fileName('a.png', 2, { method: 'timestamp' }, 7), '7_2.png');
  assert.match(t.fileName('a', 0, { method: 'random', randomLength: 8 }), /^[a-z0-9]{8}$/);
});

test('a token is looked at without sending it', () => {
  const id = '123456789012345678', good = `${Buffer.from(id).toString('base64').replace(/=/g, '')}.abc.def`;
  assert.deepEqual(t.token(` "${good}" `), { token: good, id });
  assert.equal(t.token('a.b').error, 'format');
  assert.equal(t.token('  ').error, 'empty');
  assert.equal(t.token('mfa.x').error, 'short');
});

test('exports', () => {
  const rows = [{ author: 'Lu<na>', authorId: '1', time: 'T', content: 'a & b', files: [{ name: 'f', url: 'https://a/f' }, { name: 'x', url: 'javascript:1' }] }];
  const where = { channel: 'porto', channelId: '9' };
  assert.equal(JSON.parse(t.exportChat(rows, 'json', where)).messages[0].content, 'a & b');
  const html = t.exportChat(rows, 'html', where);
  assert.ok(html.includes('Lu&lt;na&gt;') && html.includes('a &amp; b') && !html.includes('javascript:'));
  assert.ok(t.exportChat(rows, 'md', where).startsWith('# #porto\n'));
});

test('snippets anywhere in a message', () => {
  const s = [{ name: 'via', text: 'arrivo' }];
  assert.equal(t.expandAll('ok ;via!', s), 'ok arrivo!');
  assert.equal(t.expandAll('x;via `;via` ;altro', s), 'x;via `;via` ;altro');
});

test('habits that look like a bot', () => {
  let now = 0;
  const watch = t.habits(() => now);
  const say = text => watch('POST', '/channels/1/messages', { content: text });
  assert.equal(say('a'), null); now += 5000;
  assert.equal(say('a'), null); now += 5000;
  assert.equal(say('a'), 'same'); now += 5000;
  assert.equal(say('a'), null, 'not again for three minutes');
  assert.equal(watch('GET', '/x', null, 429), null);
  assert.equal(watch('GET', '/x', null, 429), 'limited');
  now += 1e6;
  for (let i = 0; i < 5; i++) assert.equal(say(`${i}`), null);
  assert.equal(say('6'), 'messages');
  assert.equal(watch('POST', '/invites/a'), null);
  assert.equal(watch('POST', '/invites/b'), null);
  assert.equal(watch('POST', '/invites/c'), 'joins');
});

test('what Discord asks for by itself as it opens is not a habit', () => {
  let starting = true;
  const watch = t.habits(() => 0, () => starting);
  for (let i = 0; i < 100; i++) assert.equal(watch('GET', '/users/@me'), null);
  starting = false;
  for (let i = 0; i < 100; i++) assert.equal(watch('POST', '/science'), null);
  for (let i = 0; i < 39; i++) assert.equal(watch('GET', '/users/@me'), null);
  assert.equal(watch('GET', '/users/@me'), 'api');
});
