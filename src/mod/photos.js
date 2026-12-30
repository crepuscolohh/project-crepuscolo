// CleanPhotos: a picture without what cameras and programs write in it — the place, the
// camera, the author. The picture itself isn't touched. Bytes in, bytes out.
(function (share) {
  'use strict';

  const is = (data, at, words) => { for (let i = 0; i < words.length; i++) if (data[at + i] !== words.charCodeAt(i)) return false; return true; };
  const join = parts => {
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of parts) { out.set(p, at); at += p.length; }
    return out;
  };

  /** Which way up the photo was taken (1: as it is), from its Exif. */
  function turnOf(exif) {
    const view = new DataView(exif.buffer, exif.byteOffset, exif.length);
    const little = is(exif, 0, 'II');
    if (!little && !is(exif, 0, 'MM')) return 1;
    const first = view.getUint32(4, little);
    if (first + 2 > exif.length) return 1;
    for (let i = 0, n = view.getUint16(first, little); i < n; i++) {
      const at = first + 2 + i * 12;
      if (at + 12 > exif.length) break;
      if (view.getUint16(at, little) === 0x0112) return view.getUint16(at + 8, little);
    }
    return 1;
  }
  // An Exif that only says how to turn the photo.
  const upright = turn => Uint8Array.from([0xff, 0xe1, 0, 34, 69, 120, 105, 102, 0, 0, 77, 77, 0, 42, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, turn, 0, 0, 0, 0, 0, 0]);

  function jpeg(data) {
    const parts = [data.subarray(0, 2)];
    let at = 2, turn = 1, changed = false;
    while (at < data.length) {
      if (data[at] !== 0xff || at + 4 > data.length) return data;
      const kind = data[at + 1];
      if (kind === 0xda) break; // the picture itself, to the end
      const size = (data[at + 2] << 8) | data[at + 3];
      if (size < 2 || at + 2 + size > data.length) return data;
      const segment = data.subarray(at, at + 2 + size);
      // Exif and XMP, Photoshop's notes and comments. Colours (ICC) and the rest stay.
      const drop = kind === 0xe1 || kind === 0xed || kind === 0xfe;
      if (kind === 0xe1 && is(segment, 4, 'Exif\0\0')) turn = turnOf(segment.subarray(10));
      if (drop) changed = true; else parts.push(segment);
      at += 2 + size;
    }
    if (!changed) return data;
    if (turn > 1 && turn <= 8) parts.splice(parts[1]?.[1] === 0xe0 ? 2 : 1, 0, upright(turn));
    return join([...parts, data.subarray(at)]);
  }

  function png(data) {
    const view = new DataView(data.buffer, data.byteOffset, data.length), parts = [data.subarray(0, 8)];
    let at = 8, changed = false;
    while (at + 12 <= data.length) {
      const size = view.getUint32(at);
      if (at + 12 + size > data.length) return data;
      if (['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME'].some(name => is(data, at + 4, name))) changed = true; else parts.push(data.subarray(at, at + 12 + size));
      at += 12 + size;
    }
    return changed ? join(parts) : data;
  }

  function webp(data) {
    const view = new DataView(data.buffer, data.byteOffset, data.length), parts = [data.slice(0, 12)];
    let at = 12, changed = false;
    while (at + 8 <= data.length) {
      const size = view.getUint32(at + 4, true), end = at + 8 + size + (size % 2);
      if (at + 8 + size > data.length) return data;
      if (is(data, at, 'EXIF') || is(data, at, 'XMP ')) changed = true;
      else {
        const chunk = data.slice(at, end);
        if (is(chunk, 0, 'VP8X')) chunk[8] &= ~0x0c; // "there is Exif, there is XMP"
        parts.push(chunk);
      }
      at = end;
    }
    if (!changed) return data;
    const out = join(parts);
    new DataView(out.buffer).setUint32(4, out.length - 8, true);
    return out;
  }

  /** The same array when there was nothing to take away. */
  function clean(data) {
    try {
      if (data[0] === 0xff && data[1] === 0xd8) return jpeg(data);
      if (is(data, 0, '\x89PNG\r\n\x1a\n')) return png(data);
      if (is(data, 0, 'RIFF') && is(data, 8, 'WEBP')) return webp(data);
    } catch { /* broken: as it is */ }
    return data;
  }

  share.photos = { clean };
  if (typeof module !== 'undefined') module.exports = share.photos;
})(globalThis.crepuscolo ??= {});
