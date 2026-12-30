'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { Keys, sane } = require('../src/keys');

test('a key that would be taken from every program is refused', () => {
  for (const key of ['M', 'Shift+M', '7', '', 'Ctrl+', 'Hello', 'Ctrl+M+K']) assert.equal(sane(key), false, key);
  for (const key of ['Ctrl+Shift+M', 'Alt+7', 'F9', 'Pause', 'Super+D', 'MediaStop']) assert.equal(sane(key), true, key);
});

test('keys are taken, given back when they change, and said once when they can’t be had', () => {
  const held = new Map(), lost = [], pressed = [];
  const shortcuts = { register: (key, then) => key !== 'F12' && !held.has(key) && Boolean(held.set(key, then)), unregister: key => held.delete(key) };
  const keys = new Keys(shortcuts, what => pressed.push(what), some => lost.push(some));
  keys.use({ mute: 'Ctrl + Shift + M', deafen: 'F12', leave: '' });
  keys.use({ mute: 'Ctrl+Shift+M', deafen: 'F12', leave: '' });
  assert.deepEqual([...held.keys()], ['Ctrl+Shift+M']);
  assert.deepEqual(lost, [['F12']]);
  // The same key for something else does the new thing.
  keys.use({ mute: '', deafen: 'Ctrl+Shift+M', leave: 'Alt+7' });
  held.get('Ctrl+Shift+M')();
  assert.deepEqual(pressed, ['deafen']);
  keys.use(null);
  assert.equal(held.size, 0);
});
