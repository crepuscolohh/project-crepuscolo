'use strict';

const test = require('node:test');
const assert = require('node:assert');
const feed = require('../src/mod/feed');

const fix = { id: 7, title: 'No sound', description: 'It was off.', version: '0.2.0', category: 'Voice/Video', severity: 'High', status: 'Fixed', component: 'mixer', pinned: false, attachment: null, created_at: '2026-12-30', author: 'x' };

test('a feed keeps only what a feed can hold', () => {
  const got = feed.clean({ broadcasts: [{ id: 1, title: 'a', message: 'b', severity: 'Loud', active: true, extra: 1 }, { id: 'x' }, null], bug_fixes: 'no', releases: [{ id: 2, version: '1.0.0', download_url: 'javascript:alert(1)', attachments: [{ filename: 'a.deb', sha256: 'zz', local_path: '/home/me' }] }] });
  assert.deepEqual(got.broadcasts, [{ id: 1, title: 'a', message: 'b', severity: 'Info', active: true, show_banner: false, created_at: '', author: '' }]);
  assert.deepEqual(got.bug_fixes, []);
  assert.equal(got.releases[0].download_url, '');
  assert.deepEqual(got.releases[0].attachments, [{ filename: 'a.deb', size_bytes: 0, sha256: '', local_path: null, download_url: null }]);
  assert.deepEqual(feed.clean(null), { schema_version: 1, broadcasts: [], bug_fixes: [], releases: [] });
});

test('joining two feeds never doubles an entry', () => {
  const mine = feed.clean({ bug_fixes: [fix] }), theirs = feed.clean({ bug_fixes: [{ ...fix, title: 'changed' }, { ...fix, id: 8 }] });
  const { feed: both, count } = feed.merge(mine, theirs);
  assert.equal(count, 1);
  assert.deepEqual(both.bug_fixes.map(b => [b.id, b.title]), [[8, 'No sound'], [7, 'No sound']]);
});

test('news put in words for a message', () => {
  assert.match(feed.fix(fix), /^### 🐛 No sound\n\n\*\*Fixed\*\* in 0\.2\.0, high, `mixer`, Voice\/Video\n\nIt was off\./);
  const release = { version: '1.0.0', title: '', channel: 'Beta', notes: '- one', download_url: '', attachments: [{ filename: 'a.deb', size_bytes: 2048, sha256: 'ab'.repeat(32) }], created_at: '2026-12-30' };
  assert.match(feed.release(release, '@everyone'), /^@everyone\n\n## 🚀 Crepuscolo 1\.0\.0 \(Beta\)\n\n- one\n\n\*\*Files:\*\*\n- `a\.deb` \(2\.0 KB\), SHA-256 `abab/);
});

test('the changelog is read by version', () => {
  const got = feed.versions('# Changelog\n\n## 0.2.0\n\nMany things.\nAnd more.\n\n- one\n- two\n  lines\n\nEnd.\n\n## 0.1.0\n- first\n');
  assert.deepEqual(got, [{ version: '0.2.0', parts: ['Many things. And more.', ['one', 'two lines'], 'End.'] }, { version: '0.1.0', parts: [['first']] }]);
  assert.match(feed.changelog(got, feed.clean({ bug_fixes: [fix] })), /## 0\.2\.0\n\nMany things\. And more\.\n\n- one\n- two lines\n\nEnd\.\n\n## 0\.1\.0/);
});

test('only a webhook of Discord is one', () => {
  assert.ok(feed.isWebhook('https://discord.com/api/webhooks/123456/abc_DEF-1'));
  for (const no of ['http://discord.com/api/webhooks/1/a', 'https://discord.com.evil.example/api/webhooks/1/a', 'https://x@discord.com/api/webhooks/1/a', 'https://discord.com/api/users/1', 'nonsense']) assert.ok(!feed.isWebhook(no), no);
});
