'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const w = require('../src/mod/words');

test('an apostrophe at the end of an Italian word becomes its accent', () => {
  assert.equal(w.accents("Perche' la citta' e' piu' bella? Cosi'!"), 'Perché la città è più bella? Così!');
  assert.equal(w.accents("cioe' un caffe', ne' te' ne' ventitre'; E' vero, PERCHE'"), 'cioè un caffè, né tè né ventitré; È vero, PERCHÉ');
});
test('cut words, quotes, code and links keep their apostrophe', () => {
  for (const same of ["un po' di pane", "va' a casa, fa' presto e di' ciao", "ha detto 'va bene' e basta", "l'albero dell'orto", "`e'`", "https://a.it/e'", "rock 'n' roll"]) assert.equal(w.accents(same), same);
});

test('names of symbols', () => {
  assert.equal(w.symbols('\\alpha + \\beta \\ne \\infty, 20\\deg C'), 'α + β ≠ ∞, 20° C');
  assert.equal(w.symbols('\\nothing `\\pi` \\Omega \\alphabet'), '\\nothing `\\pi` Ω \\alphabet');
});

test('sums', () => {
  const of = text => w.sum(text)?.text;
  assert.equal(of('it makes 12*3='), '12*3 = 36');
  assert.equal(of('(2+3)*4 ='), '(2+3)*4 = 20');
  assert.equal(of('0.1+0.2='), '0.1+0.2 = 0.3');
  assert.equal(of('12,5*2='), '12,5*2 = 25');
  assert.equal(of('10,5/4='), '10,5/4 = 2,625');
  assert.equal(of('2^10='), '2^10 = 1024');
  assert.equal(of('80-25%='), '80-25% = 60');
  assert.equal(of('-3*-2='), '-3*-2 = 6');
  assert.equal(of('100:8='), '100:8 = 12.5');
  assert.equal(w.sum('it makes 12*3=').erase, 5);
  for (const none of ['a=', '12=', '1/0=', '3*=', 'x', '2026-12-30=x', '(1+2=', '']) assert.equal(w.sum(none), null, none);
});

test('units', () => {
  assert.deepEqual(w.units('it is 5 miles away, 180 lbs and 68°F', 'metric'), ['5 mi = 8.05 km', '180 lb = 81.6 kg', '68 °F = 20 °C']);
  assert.deepEqual(w.units('he is 5\'11" and runs 60 mph', 'metric'), ['5\'11" = 180 cm', '60 mph = 96.6 km/h']);
  assert.deepEqual(w.units('sono 10 km, 70 kg, 1,80 m e 25 °C', 'imperial'), ['10 km = 6.21 mi', '70 kg = 154 lb', '1.8 m = 5.91 ft', '25 °C = 77 °F']);
  assert.deepEqual(w.units('10 km e niente altro, in 5 minutes', 'metric'), []);
  assert.equal(w.hasUnits('5 miles', 'metric'), true);
});

test('a table copied from a spreadsheet', () => {
  assert.equal(w.table('Name\tAge\nLuna\t31\nBo\t7\n'), '```\nName  Age\nLuna  31\nBo    7\n```');
  for (const none of ['one line\tonly', 'a\nb', 'a\tb\nc', '\tindented\n\tcode']) assert.equal(w.table(none), null, none);
});

test('pasted code goes in a block', () => {
  assert.equal(w.asCode('const a = 1;\nif (a) {\n  go();\n}'), '```js\nconst a = 1;\nif (a) {\n  go();\n}\n```');
  assert.equal(w.asCode('def f(x):\n    return x\n\nprint(f(2))'), '```py\ndef f(x):\n    return x\n\nprint(f(2))\n```');
  assert.equal(w.asCode('{\n  "a": 1,\n  "b": [2]\n}'), '```json\n{\n  "a": 1,\n  "b": [2]\n}\n```');
  for (const none of ['Hi all,\nsee you tomorrow.\nBye', 'const a = 1;', '```js\na;\nb;\n```', 'first (maybe);\nthen we go']) assert.equal(w.asCode(none), null, none);
});

test('one key turns the case of words around', () => {
  assert.equal(w.turnCase('hello world'), 'Hello world');
  assert.equal(w.turnCase('Hello world'), 'HELLO WORLD');
  assert.equal(w.turnCase('HELLO WORLD'), 'hello world');
  assert.equal(w.turnCase('hELLO wORLD'), 'Hello World');
  assert.equal(w.turnCase('123'), '123');
});

test('a key around what is selected', () => {
  assert.equal(w.around('word', '*'), '*word*');
  assert.equal(w.around('word', '~'), '~~word~~');
  assert.equal(w.around(' word ', '|'), ' ||word|| ');
  assert.equal(w.around('word', '('), '(word)');
  assert.equal(w.around('a\nb', '`'), '```\na\nb\n```');
  assert.equal(w.around('word', 'x'), null);
});

test('links without a preview', () => {
  assert.equal(w.quietLinks('see https://a.it/x and <https://b.it> or [this](https://c.it/y).'), 'see <https://a.it/x> and <https://b.it> or [this](<https://c.it/y>).');
  assert.equal(w.quietLinks('(https://a.it/x), `https://a.it`'), '(<https://a.it/x>), `https://a.it`');
});

test('dice, coins and choices', () => {
  const half = () => 0.5;
  assert.equal(w.dice('/roll 2d6+1', 'en', half), '🎲 2d6+1: 4 + 4 + 1 = **9**');
  assert.equal(w.dice('/roll', 'en', half), '🎲 1d6: **4**');
  assert.equal(w.dice('/roll 100', 'en', half), '🎲 1d100: **51**');
  assert.equal(w.dice('/flip', 'it', () => 0), '🪙 **Testa**');
  assert.equal(w.dice('/choose pizza, sushi, pasta', 'en', half), '🤔 pizza, sushi, pasta: **sushi**');
  for (const same of ['/roll abc', '/choose one', 'roll', '/rolling 2d6', '/roll 500d6']) { assert.equal(w.dice(same, 'en', half), same); assert.equal(w.isDice(same), false, same); }
  assert.equal(w.isDice('/roll 2d6'), true);
});

test('who is mentioned by many at once', () => {
  assert.deepEqual(w.pings('hi @everyone and <@&123456789012345678>'), { everyone: true, here: false, roles: ['123456789012345678'] });
  assert.equal(w.pings('`@everyone` hello'), null);
});

test('a link that says it goes somewhere else', () => {
  assert.equal(w.trick('https://paypal.com', 'https://evil.example/a').kind, 'elsewhere');
  assert.equal(w.trick('discord.com/nitro', 'https://dlscord.com/nitro').kind, 'elsewhere');
  assert.equal(w.trick('free nitro', 'https://dlscord.gift/abc').kind, 'lookalike');
  assert.equal(w.trick('x', 'https://steamcomrnunity.com/trade').kind, 'lookalike');
  assert.equal(w.trick('x', 'https://discord-nitro-free.ru/a').kind, 'lookalike');
  assert.equal(w.trick('x', 'https://xn--pypal-4ve.com/').kind, 'lookalike');
  for (const [shown, real] of [['https://www.github.com/a', 'https://github.com/a'], ['github.com', 'https://gist.github.com/x'], ['read this', 'https://example.com'], ['v1.2.3', 'https://github.com/x/releases'], ['file.txt', 'https://cdn.discordapp.com/a/file.txt'],
    ['x', 'https://discord.gg/abc'], ['x', 'https://support.discord.com/a'], ['x', 'https://steamcommunity.com/id/a'], ['https://youtu.be/a', 'https://youtu.be/a'], ['x', 'https://discordjs.guide/'], ['x', 'https://google.it']]) assert.equal(w.trick(shown, real), null, real);
});

test('files that can run', () => {
  for (const yes of ['setup.exe', 'photo.jpg.scr', 'a.BAT', 'Invoice.docm', 'run.ps1', 'cv\u202Efdp.exe', 'x.jar', 'nitro.msi', 'a.desktop']) assert.equal(w.risky(yes), true, yes);
  for (const no of ['photo.jpg', 'song.mp3', 'exe', 'notes.txt', 'archive.zip', 'video.mp4']) assert.equal(w.risky(no), false, no);
});

test('names of channels without decorations', () => {
  assert.equal(w.plainName('🔥・general-chat', { emoji: true, dashes: true }), 'General chat');
  assert.equal(w.plainName('「📢」annunci', { emoji: true, dashes: false }), 'annunci');
  assert.equal(w.plainName('general', { emoji: true, dashes: false }), 'general');
  assert.equal(w.plainName('🎉', { emoji: true, dashes: true }), '🎉');
  assert.equal(w.plainName('☕│caffè_e_tè', { emoji: true, dashes: true }), 'Caffè e tè');
  assert.equal(w.plainName('1-на-1', { emoji: true, dashes: true }), '1 на 1');
});

test('quiet hours, also over midnight', () => {
  const at = (h, m = 0) => new Date(2026, 0, 5, h, m);
  assert.equal(w.within('23:00', '08:00', at(23, 30)), true);
  assert.equal(w.within('23:00', '08:00', at(7, 59)), true);
  assert.equal(w.within('23:00', '08:00', at(8)), false);
  assert.equal(w.within('13:00', '14:30', at(14)), true);
  assert.equal(w.within('13:00', '13:00', at(13)), false);
  assert.equal(w.within('nonsense', '14:30', at(14)), false);
});

test('things kept for a person, one a line', () => {
  const text = '111111111111111111 = Zia Luna\n222222222222222222=Europe/Rome\nrubbish';
  assert.equal(w.kept(text, '111111111111111111'), 'Zia Luna');
  assert.equal(w.kept(text, '333333333333333333'), '');
  assert.equal(w.keep(text, '111111111111111111', 'Luna = io'), '222222222222222222=Europe/Rome\nrubbish\n111111111111111111 = Luna = io');
  assert.equal(w.keep('111111111111111111 = a', '111111111111111111', ''), '');
  assert.equal(w.toggled('1, 2', '3'), '1, 2, 3');
  assert.equal(w.toggled('1, 2, 3', '2'), '1, 3');
});

test('the time where somebody is', () => {
  const now = new Date(Date.UTC(2026, 0, 5, 12, 0));
  assert.deepEqual(w.zoneTime('America/New_York', 'en-GB', now, 'Europe/Rome'), { time: '07:00', hours: -6 });
  assert.deepEqual(w.zoneTime('Asia/Kolkata', 'en-GB', now, 'Europe/Rome'), { time: '17:30', hours: 4.5 });
  assert.equal(w.zoneTime('Nowhere/City', 'en', now), null);
});

test('a date as the place in a chat, and back', () => {
  assert.equal(w.idAt(new Date(1420070400000)), '0');
  const when = new Date(Date.UTC(2024, 5, 1));
  assert.equal(Number(BigInt(w.idAt(when)) >> 22n) + 1420070400000, when.getTime());
});

test('where words and colours are in a text', () => {
  assert.deepEqual(w.spots('Luna and lunatic luna', ['luna'], true), [[0, 4], [17, 21]]);
  assert.deepEqual(w.spots('Luna lunatic', ['luna'], false), [[0, 4], [5, 9]]);
  assert.deepEqual(w.colours('use #ff8800, #ABC or rgb(1, 2, 3); not #12 or #general or &#123;'), [[4, 11, '#ff8800'], [13, 17, '#abc'], [21, 33, 'rgb(1, 2, 3)']]);
});

test('what somebody may do', () => {
  const everyone = { id: 'g', permissions: '1024' }, mod = { id: 'm', permissions: '8192' }, admin = { id: 'a', permissions: '8' };
  const may = (roles, overwrites = [], ownerId = 'x') => w.may({ guildId: 'g', ownerId, userId: 'u', roles: { g: everyone, m: mod, a: admin }, mine: roles, overwrites });
  assert.equal(may([]), 1024n);
  assert.equal(may(['m']), 1024n | 8192n);
  assert.equal(may(['a']) & (1n << 40n), 1n << 40n);
  assert.equal(may([], [], 'u') & (1n << 40n), 1n << 40n);
  assert.equal(may([], [{ id: 'g', allow: '0', deny: '1024' }]), 0n);
  assert.equal(may(['m'], [{ id: 'g', allow: '0', deny: '1024' }, { id: 'm', allow: '1024', deny: '0' }]), 1024n | 8192n);
  assert.equal(may(['m'], [{ id: 'm', allow: '1024', deny: '0' }, { id: 'u', allow: '0', deny: '8192' }]), 1024n);
});

test('lengths of time in words', () => {
  assert.equal(w.span(45_000, 'en'), 'less than a minute');
  assert.equal(w.span(61_000, 'it'), '1 minuto');
  assert.equal(w.span(3 * 3600e3 + 20 * 60e3, 'en'), '3 h 20 min');
  assert.equal(w.span(26 * 3600e3, 'it'), '1 giorno');
  assert.equal(w.span(50 * 3600e3, 'en'), '2 days');
});

test('links and files of a chat, each once', () => {
  const m = (content, attachments = []) => ({ id: '1', content, attachments, author: { username: 'a' } });
  const all = w.gather([m('see https://a.it/x. and (https://b.it)'), m('https://a.it/x', [{ filename: 'a.png', url: 'https://c/a.png', content_type: 'image/png' }, { filename: 'b.zip', url: 'https://c/b.zip' }])]);
  assert.deepEqual(all.links.map(l => l.url), ['https://a.it/x', 'https://b.it']);
  assert.deepEqual(all.pictures.map(l => l.name), ['a.png']);
  assert.deepEqual(all.files.map(l => l.name), ['b.zip']);
});

test('numbers of a chat', () => {
  const m = (id, content, hour) => ({ author: { id }, content, timestamp: new Date(2026, 0, 5, hour), attachments: [], reactions: [] });
  const s = w.stats([m('1', 'two words', 9), m('2', 'one', 9), m('1', 'three more words', 21)]);
  assert.deepEqual(s.people, [['1', 2], ['2', 1]]);
  assert.equal(s.words, 6);
  assert.equal(s.hours[9], 2);
  assert.equal(s.messages, 3);
});
