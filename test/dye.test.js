'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { dye, TURNS } = require('../src/mod/dye');
const theme = require('../src/theme');

test('reds become another colour, as light as they were', () => {
  assert.equal(dye('a { color: #ff0000; }', 120), 'a { color: #00ff00; }');
  assert.equal(dye('--x: rgb(255 0 0 / .5)', 240), '--x: rgb(0 0 255 / .5)');
  assert.equal(dye('--neutral-1-hsl:350 18% 10%!important', 215), '--neutral-1-hsl:205 18% 10%!important');
});
test('what has to stay as it is does', () => {
  for (const same of ['#f0b132', '#23a55a', '#fff', '#000000', 'rgb(74, 18, 25)', 'rgb(0 0 0 / .4)', 'url(#abc)', '--plum-1-hsl:0 0% 100%']) assert.equal(dye(same, 200), same);
  assert.equal(dye('#ff0000', 0), '#ff0000');
});
test('the whole theme can be worn in each colour', () => {
  const red = theme.css();
  for (const turn of Object.values(TURNS)) {
    const css = theme.css(turn);
    assert.notEqual(css, red);
    assert.doesNotMatch(css, /NaN|undefined/);
    assert.equal(css.split('\n').length, red.split('\n').length);
  }
});
