// The letters of the message box moving as you type, in colours of your own: the
// arithmetic. (look.js draws them.) The same as the native Crepuscolo's.
(function (share) {
  'use strict';

  // A gradient runs from the first colour to the second over this many px.
  const SPAN = 320;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const wrap = x => x - Math.floor(x);

  /** What the box held, when each letter was typed and where the last change was. */
  class Letters {
    constructor() { this.seen = false; this.text = []; this.births = []; this.last = 0; this.caret = 0; }

    update(text, now) {
      const next = [...text], was = this.text;
      if (this.seen && was.length === next.length && was.every((c, i) => c === next[i])) return false;
      if (!this.seen) {
        // A draft that was already there: nothing was typed just now.
        Object.assign(this, { seen: true, text: next, births: next.map(() => -Infinity) });
        return true;
      }
      let before = 0, after = 0;
      while (before < was.length && before < next.length && was[before] === next[before]) before++;
      const most = Math.min(was.length, next.length) - before;
      while (after < most && was.at(-1 - after) === next.at(-1 - after)) after++;
      this.births = [...this.births.slice(0, before), ...Array(next.length - before - after).fill(now), ...this.births.slice(was.length - after)];
      this.caret = next.length - after;
      this.last = now;
      this.text = next;
      return true;
    }
  }

  const moving = (style, letters, now) => {
    if (!letters.seen || letters.last === 0) return false;
    const age = now - letters.last;
    return style.move >= 1 && style.move <= 4 ? age < 1.4 : style.move >= 5 && age < 0.4;
  };

  const STILL = { x: 0, y: 0, scale: 1, alpha: 1 };
  /** Where letter `i` is `now` (in seconds): how far from its place, how large, how solid. */
  function place(style, letters, i, now) {
    if (!moving(style, letters, now)) return STILL;
    const t = now % 1000, age = now - letters.last;
    const e = age < 0.15 ? 1 : Math.exp(-(age - 0.15) * 4);
    const born = Math.min(10, now - (letters.births[i] ?? -Infinity));
    switch (style.move) {
      case 1: return { ...STILL, y: -Math.abs(Math.sin(t * 13 - i * 0.55)) * 5 * e }; // bounce
      case 2: return { ...STILL, y: Math.sin(t * 9 - i * 0.5) * 3.5 * e }; // wave
      case 3: { // ripple, out from the caret
        const d = Math.abs(i - letters.caret + 0.5), front = age * 42;
        return d > front ? STILL : { ...STILL, y: -5.5 * Math.exp(-age * 3.2) * Math.exp(-d * 0.05) * Math.sin((front - d) * 0.75) };
      }
      case 4: { // shake
        const step = Math.floor(t * 32);
        const rattle = salt => {
          let x = Math.imul(i, 0x9E3779B9) ^ Math.imul(step, 0x85EBCA6B) ^ salt;
          x ^= x >>> 15; x = Math.imul(x, 0x2C1B3C6D); x ^= x >>> 12;
          return (x & 0xFFFF) / 32767.5 - 1;
        };
        return { ...STILL, x: rattle(1) * 2.2 * e, y: rattle(2) * 2.2 * e };
      }
      case 5: { // pop
        const p = clamp(born / 0.28, 0, 1), q = p - 1;
        return p >= 1 ? STILL : { x: 0, y: 0, scale: 0.35 + 0.65 * (1 + 3.2 * q ** 3 + 2.2 * q ** 2), alpha: Math.min(1, p * 3) };
      }
      case 6: { // drop
        const p = clamp(born / 0.3, 0, 1);
        return p >= 1 ? STILL : { x: 0, y: -16 * (1 - p) ** 3, scale: 1, alpha: p };
      }
    }
    return STILL;
  }

  const parts = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16));
  const mix = (a, b, t) => { const p = parts(a), q = parts(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t)).join(' ')})`; };
  const there = v => 1 - Math.abs(wrap(v) * 2 - 1); // 0 → 1 → 0 as v grows by 1
  /** The colour `x` px into the text, or null for the theme's own. */
  function colour(style, x, now) {
    const t = now % 3600;
    if (style.colour === 1) return style.a;
    if (style.colour === 2) return mix(style.a, style.b, there(x / (SPAN * 2)));
    if (style.colour !== 3) return null;
    if (style.flow === 0) return `hsl(${Math.round(wrap(x / (SPAN * 1.5) - t * 0.22) * 3600) / 10} 100% 69%)`;
    if (style.flow === 1) return mix(style.a, style.b, there(x / (SPAN * 2) - t * 0.3));
    return mix(style.a, style.b, 0.5 - 0.5 * Math.cos(t * 2.6));
  }

  share.typing = { Letters, moving, place, colour };
  if (typeof module !== 'undefined') module.exports = share.typing;
})(globalThis.crepuscolo ??= {});
