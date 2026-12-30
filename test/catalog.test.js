'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { AREAS, PLUGINS, plugins } = require('../src/mod/catalog');

// The native Crepuscolo's sixty (crates/rencord/src/plugins/mod.rs), in its order.
const NATIVE = `MessageLogger ClearURLs MessageSelect SilentTyping NoReplyMention TextReplace CustomTopBar TokenLogin MoreAccounts FakeDeafen
  CallTimer VoiceLogs VoiceEvents VoiceDisconnectAlert FollowVoiceUser AutoIdleMute AutoCorrect AutoCapitalize FixSocialEmbeds FixCodeblocks
  SendTimestamps SplitLargeMessages QuickCommands SpoilerAll SilentMessageToggle CharacterCounter BetterTimestamps ComposerButtons AntiZalgo KeywordNotify
  MessageClickActions CopyQuote TranslateMessage ReverseImageSearch ViewRaw CopyIDs NoBlockedMessages AnonymiseFileNames BypassLeavingWarning HideDMs
  BlurNSFW BetterFolders ReadAllNotifications ShowHiddenChannels ServerInfo MemberCount RelationshipNotifier RoleColorEverywhere ShowMeYourName CreationDate
  CustomRPC QuickSnippets ChatExporter QuickScreenshot FocusMode StreamQualityBoost QuickAudioControls UserNotes AntiSpamFilter TextTransformer`.split(/\s+/);

test('all sixty plugins are here, none left out', () => {
  assert.equal(NATIVE.length, 60);
  assert.deepEqual(PLUGINS.map(p => p.id), NATIVE);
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
  assert.equal(Object.keys(plugins(null)).length, 60);
});
