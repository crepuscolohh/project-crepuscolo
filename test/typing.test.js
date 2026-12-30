'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { Letters, moving, place, colour } = require('../src/mod/typing');

const style = { move: 0, colour: 0, flow: 0, a: '#000000', b: '#ff0000' };

test('only the letters just typed are new', () => {
  const l = new Letters();
  l.update('helo', 10);
  assert.ok(l.births.every(b => b === -Infinity), 'a draft was already there');
  assert.equal(l.update('helo', 11), false);
  assert.ok(l.update('hello', 12));
  assert.deepEqual(l.births.map(b => b === 12), [false, false, false, true, false].map((_, i) => i === l.births.indexOf(12)));
  assert.equal(l.births.filter(b => b === 12).length, 1);
  l.update('', 13);
  assert.equal(l.births.length, 0);
});

test('letters come to rest', () => {
  for (let move = 1; move <= 6; move++) {
    const l = new Letters();
    l.update('', 5);
    l.update('abc', 10);
    assert.ok(moving({ ...style, move }, l, 10.05), `move ${move}`);
    const p = place({ ...style, move }, l, 1, 10.08);
    assert.ok(Math.abs(p.x) <= 17 && Math.abs(p.y) <= 17 && p.scale > 0.3 && p.scale < 1.3 && p.alpha >= 0 && p.alpha <= 1);
    assert.equal(moving({ ...style, move }, l, 12), false);
    assert.deepEqual(place({ ...style, move }, l, 1, 12), { x: 0, y: 0, scale: 1, alpha: 1 });
  }
  assert.equal(moving(style, new Letters(), 1), false);
});

test('colours', () => {
  assert.equal(colour(style, 10, 1), null);
  assert.equal(colour({ ...style, colour: 1 }, 10, 1), '#000000');
  assert.equal(colour({ ...style, colour: 2 }, 0, 1), 'rgb(0 0 0)');
  assert.equal(colour({ ...style, colour: 2 }, 320, 1), 'rgb(255 0 0)');
  for (const flow of [0, 1, 2]) assert.notEqual(colour({ ...style, colour: 3, flow }, 30, 1), colour({ ...style, colour: 3, flow }, 30, 1.7));
});
