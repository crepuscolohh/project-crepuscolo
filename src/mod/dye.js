// AccentColour: Crepuscolo's reds turned into another colour. In a rule where a red has a
// meaning of its own (danger, what was deleted) it's written with commas: rgb(204, 47, 61).
(function (share) {
  'use strict';

  /** How far from red each colour is, in degrees. */
  const TURNS = { orange: 24, gold: 46, green: 142, teal: 178, blue: 216, violet: 268, pink: 332 };

  const isRed = h => h >= 335 || h <= 15;
  function toHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const most = Math.max(r, g, b), least = Math.min(r, g, b), d = most - least, l = (most + least) / 2;
    if (d === 0) return [0, 0, l];
    const h = most === r ? ((g - b) / d) % 6 : most === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [(h * 60 + 360) % 360, d / (1 - Math.abs(2 * l - 1)), l];
  }
  function toRgb(h, s, l) {
    const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
    return [f(0), f(8), f(4)];
  }
  function dye(css, turn) {
    if (!turn) return css;
    const turned = (r, g, b) => { const [h, s, l] = toHsl(r, g, b); return s > 0 && isRed(h) ? toRgb((h + turn) % 360, s, l) : null; };
    const two = n => n.toString(16).padStart(2, '0');
    return css
      .replace(/(?<!url\()#([0-9a-f]{6})(?![0-9a-f])/gi, (was, hex) => { const now = turned(...[0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16))); return now ? `#${now.map(two).join('')}` : was; })
      .replace(/rgb\((\d+) (\d+) (\d+)/g, (was, r, g, b) => { const now = turned(Number(r), Number(g), Number(b)); return now ? `rgb(${now.join(' ')}` : was; })
      .replace(/(-hsl:\s*)(\d+)( [\d.]+%)/g, (was, name, h, s) => (parseFloat(s) > 0 && isRed(Number(h)) ? `${name}${(Number(h) + turn) % 360}${s}` : was));
  }

  Object.assign(share, { dyed: dye, TURNS });
  if (typeof module !== 'undefined') module.exports = { dye, TURNS };
})(globalThis.crepuscolo ??= {});
