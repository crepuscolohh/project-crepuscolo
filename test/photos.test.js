'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { clean } = require('../src/mod/photos');

const bytes = (...parts) => Uint8Array.from(Buffer.concat(parts.map(p => (typeof p === 'string' ? Buffer.from(p, 'latin1') : Buffer.from(p)))));
const u16 = n => [n >> 8, n & 255];
const u32 = n => [n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255];
const segment = (kind, body) => bytes([0xff, kind], u16(body.length + 2), body);
const exif = turn => bytes('Exif\0\0', 'MM\0*', u32(8), u16(2), u16(0x0112), u16(3), u32(1), u16(turn), u16(0), u16(0x8825), u16(4), u32(1), u32(99), u32(0), 'GPS 45.07N 7.68E');
const has = (data, words) => Buffer.from(data).includes(Buffer.from(words, 'latin1'));

test('a photo loses where and with what it was taken, and stays upright', () => {
  const photo = bytes([0xff, 0xd8], segment(0xe0, bytes('JFIF\0', [1, 1, 0, 0, 1, 0, 1, 0, 0])), segment(0xe1, exif(6)), segment(0xe1, bytes('http://ns.adobe.com/xap/1.0/\0<x>GPS</x>')), segment(0xfe, bytes('comment')),
    segment(0xe2, bytes('ICC_PROFILE\0colours')), segment(0xdb, bytes([1, 2, 3])), [0xff, 0xda, 0, 3, 1], [9, 8, 0xff, 0, 7], [0xff, 0xd9]);
  const out = clean(photo);
  for (const gone of ['GPS', 'adobe', 'comment']) assert.equal(has(out, gone), false, gone);
  for (const kept of ['JFIF', 'ICC_PROFILE']) assert.equal(has(out, kept), true, kept);
  assert.deepEqual([...out.slice(-10)], [...photo.slice(-10)]);
  assert.equal(has(out, bytes(u16(0x0112), u16(3), u32(1), u16(6))), true);
});
test('an upright photo gets nothing back', () => {
  const out = clean(bytes([0xff, 0xd8], segment(0xe1, exif(1)), [0xff, 0xda, 0, 3, 1], [5], [0xff, 0xd9]));
  assert.equal(has(out, 'Exif'), false);
});
test('a PNG loses its texts', () => {
  const chunk = (name, body) => bytes(u32(body.length), name, body, [0, 0, 0, 0]);
  const png = bytes([0x89], 'PNG\r\n', [0x1a, 0x0a], chunk('IHDR', bytes([1])), chunk('tEXt', bytes('Author\0me')), chunk('eXIf', bytes('GPS')), chunk('tIME', bytes([1])), chunk('IDAT', bytes([4, 5])), chunk('IEND', bytes([])));
  const out = clean(png);
  assert.equal(has(out, 'tEXt') || has(out, 'eXIf') || has(out, 'tIME'), false);
  assert.equal(has(out, 'IHDR') && has(out, 'IDAT') && has(out, 'IEND'), true);
});
test('a WebP loses its Exif, and its size says so', () => {
  const chunk = (name, body) => bytes(name, [body.length, 0, 0, 0], body, body.length % 2 ? [0] : []);
  const inner = bytes('WEBP', chunk('VP8X', bytes([0x0c, 0, 0, 0, 1, 0, 0, 1, 0, 0])), chunk('VP8 ', bytes([1, 2, 3])), chunk('EXIF', bytes('GPS')), chunk('XMP ', bytes('x')));
  const out = clean(bytes('RIFF', [inner.length, 0, 0, 0], inner));
  assert.equal(has(out, 'EXIF') || has(out, 'XMP '), false);
  assert.equal(out[4], out.length - 8);
  assert.equal(out[20] & 0x0c, 0);
});
test('what is not a picture, or is broken, comes back as it was', () => {
  for (const same of [bytes('hello'), bytes([0xff, 0xd8, 0xff, 0xe1, 0xff]), bytes([]), bytes([0x89], 'PNG\r\n', [0x1a, 0x0a], u32(99), 'tEXt')]) assert.equal(clean(same), same);
});
