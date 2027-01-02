'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { AREAS, PLUGINS, plugins } = require('../src/mod/catalog');
const { FILES } = require('../src/mod');

// The native Crepuscolo's sixty (crates/rencord/src/plugins/mod.rs), in its order.
const NATIVE = `MessageLogger ClearURLs MessageSelect SilentTyping NoReplyMention TextReplace CustomTopBar TokenLogin MoreAccounts FakeDeafen
  CallTimer VoiceLogs VoiceEvents VoiceDisconnectAlert FollowVoiceUser AutoIdleMute AutoCorrect AutoCapitalize FixSocialEmbeds FixCodeblocks
  SendTimestamps SplitLargeMessages QuickCommands SpoilerAll SilentMessageToggle CharacterCounter BetterTimestamps ComposerButtons AntiZalgo KeywordNotify
  MessageClickActions CopyQuote TranslateMessage ReverseImageSearch ViewRaw CopyIDs NoBlockedMessages AnonymiseFileNames BypassLeavingWarning HideDMs
  BlurNSFW BetterFolders ReadAllNotifications ShowHiddenChannels ServerInfo MemberCount RelationshipNotifier RoleColorEverywhere ShowMeYourName CreationDate
  CustomRPC QuickSnippets ChatExporter QuickScreenshot FocusMode StreamQualityBoost QuickAudioControls UserNotes AntiSpamFilter TextTransformer`.split(/\s+/);

test('all of the native sixty are here, then this one\'s own ninety-one', () => {
  assert.equal(NATIVE.length, 60);
  assert.deepEqual(PLUGINS.slice(0, 60).map(p => p.id), NATIVE);
  assert.equal(PLUGINS.length, 151);
  for (const what of [p => p.id, p => p.name.en, p => p.name.it]) assert.equal(new Set(PLUGINS.map(what)).size, 151);
});

test('what you look for is in the list', () => {
  const find = word => PLUGINS.filter(p => [p.name, p.about].some(w => `${w.en} ${w.it}`.toLowerCase().includes(word))).map(p => p.id);
  assert.ok(find('soundboard').includes('SoundsInVoice'));
});

test('the README lists them all, as they are now', () => {
  const readme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');
  const cell = s => s.replace(/[|`]/g, c => `\\${c}`);
  for (const p of PLUGINS) assert.ok(readme.includes(`| ${cell(p.name.en)}${p.on ? ' ●' : ''} | ${cell(p.about.en)} |`), p.id);
});

test('what a plugin does is written in some other file than this', () => {
  const code = FILES.filter(f => f !== 'mod/catalog.js').map(f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8')).join('\n') + fs.readFileSync(path.join(__dirname, '..', 'src', 'main.js'), 'utf8');
  for (const p of PLUGINS) {
    assert.ok(new RegExp(`\\b${p.id}\\b`).test(code), p.id);
    for (const s of p.settings) assert.ok(new RegExp(`\\b${s.key}\\b`).test(code), `${p.id}.${s.key}`);
  }
});

test('everything has a name in both languages and a sane start', () => {
  for (const p of PLUGINS) {
    assert.ok(AREAS.some(([id]) => id === p.area), p.id);
    for (const words of [p.name, p.about, ...p.settings.map(s => s.name)]) assert.ok(words.en && words.it, p.id);
    for (const s of p.settings) {
      assert.ok(!s.about.en === !s.about.it, `${p.id}.${s.key}`);
      if (s.kind === 'choice') assert.ok(s.options.some(([v]) => v === s.value), `${p.id}.${s.key}`);
      if (s.kind === 'number') assert.ok(s.min <= s.value && s.value <= s.max, `${p.id}.${s.key}`);
    }
  }
});

test('saved plugins are checked', () => {
  const p = plugins({ MemberCount: { on: false, showOnline: 'x' }, MoreAccounts: { maxAccounts: 900 }, TextTransformer: { mode: 'boh' }, Nope: { on: true }, FocusMode: null });
  assert.equal(p.MemberCount.on, false);
  assert.equal(p.MemberCount.showOnline, true);
  assert.equal(p.MoreAccounts.maxAccounts, 50);
  assert.equal(p.TextTransformer.mode, 'mocking');
  assert.equal(p.Nope, undefined);
  assert.equal(p.FocusMode.on, true);
  assert.equal(Object.keys(plugins(null)).length, 151);
});
