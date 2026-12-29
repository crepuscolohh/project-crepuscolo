// Crepuscolo's colours. Discord builds every colour of its app from a few scales
// (--neutral-1 to 100 for greys, --blurple-… and --brand-… for its blue), so the
// scales are dyed here and the few exceptions are in page/theme.css.
'use strict';

const fs = require('node:fs');
const path = require('node:path');

// How light each step is in Discord's scales: neutral 1, 2, 3…, blurple 1, 2, 3…
const NEUTRAL = [100, 98.4, 97.1, 95.5, 94.1, 92.5, 91.4, 89.8, 88.4, 86.9, 85.5, 83.9, 82.7, 81.2, 79.8, 78.2, 77.1, 75.5, 74.1, 72.5,
  71.4, 70, 68.4, 67.3, 65.7, 64.3, 63.1, 61.6, 60.4, 59, 57.6, 56.3, 55.1, 53.5, 52.4, 51, 49.6, 48.2, 47.1, 45.9, 44.3, 43.1, 42, 40.6,
  39.4, 38.2, 36.9, 35.5, 34.3, 33.1, 32.4, 31.8, 31.2, 30.6, 29.8, 29.2, 28.4, 28, 27.3, 26.5, 25.9, 25.3, 24.7, 23.9, 23.5, 22.7, 22.2,
  21.6, 21, 20.4, 19.6, 19.2, 18.4, 18, 17.3, 16.7, 16.3, 15.5, 15.1, 14.3, 13.7, 13.3, 12.5, 12.2, 11.4, 11, 10.4, 9.8, 9.2, 8.8, 8,
  7.5, 6.9, 5.9, 5.1, 4.3, 3.1, 2.2, 1, 0];
const BLURPLE = [95.1, 94.5, 93.7, 92.9, 92.4, 91.6, 91, 90.2, 89.6, 89, 88.2, 87.6, 86.9, 86.3, 85.7, 85.1, 84.5, 83.7, 83.1, 82.5, 82,
  81.4, 80.8, 80.2, 79.6, 79, 78.2, 77.8, 77.1, 76.5, 75.7, 74.9, 74.5, 73.7, 73.3, 72.5, 72, 71.4, 70.8, 70.2, 69.4, 69, 68.4, 67.8,
  67.3, 66.9, 66.3, 65.9, 65.1, 64.7, 63.1, 61.6, 60, 58.6, 57.1, 55.7, 54.3, 52.7, 51.4, 50, 48.6, 47.3, 46.1, 44.7, 43.3, 42.2, 40.8,
  39.6, 38.2, 37.1, 35.7, 34.5, 33.5, 32.4, 31.2, 29.8, 28.6, 27.5, 26.3, 25.3, 24.1, 22.9, 21.8, 21, 19.8, 18.8, 17.6, 16.7, 15.7, 14.5,
  13.7, 12.5, 11.6, 10.6, 9.2, 8, 6.7, 4.9, 2.5, 0];
const BRAND = { 100: 98.2, 130: 96.9, 160: 94.9, 200: 92.9, 230: 91, 260: 88.6, 300: 85.9, 330: 81.6, 345: 78.8, 360: 77.5, 400: 71.8,
  430: 69.8, 460: 67.5, 500: 64.7, 530: 58.8, 560: 52.4, 600: 44.1, 630: 38.2, 660: 33.3, 700: 25.9, 730: 24.3, 760: 22.2, 800: 19.4,
  830: 14.9, 860: 9.6, 900: 3.1 };
const PLUM = [97.8, 95.5, 93.1, 90.2, 87.5, 83.9, 79.4, 73.9, 68.2, 61.2, 53.7, 45.5, 38.6, 32.9, 27.8, 24.1, 21.2, 19, 16.7, 14.5, 12.4,
  10.8, 9.8, 8.4, 6.9, 5.5, 3.7];
// Discord's veils, laid over a surface to mark what's under the mouse or chosen.
const VEILS = [1, 4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 68, 72, 76, 80, 84, 88, 92, 96];

const between = (low, x, high) => Math.min(high, Math.max(low, x));
const round = x => Math.round(x * 10) / 10;

/** A warm grey as light as Discord's, or a little darker among the darkest. */
function grey(light) {
  if (light === 0 || light === 100) return `0 0% ${light}%`;
  const depth = between(0.72, 0.72 + (light - 13) * 0.028, 1);
  const warmth = light > 88 ? 20 : between(7, 19 - light * 0.32, 18);
  return `350 ${round(warmth)}% ${round(light * depth)}%`;
}

/** Discord's blue as a red: coral where it's light, for words, and deep where it's a button. */
function red(light) {
  if (light === 0) return '0 0% 0%';
  return light > 64.8 ? `4 100% ${round(light)}%` : `355 62% ${round(light * 0.757)}%`;
}

function css() {
  const lines = [];
  const scale = (name, step, colour) => lines.push(`--${name}-${step}-hsl:${colour}!important;`);
  NEUTRAL.forEach((l, i) => scale('neutral', i + 1, grey(l)));
  PLUM.forEach((l, i) => scale('plum', i, grey(l)));
  BLURPLE.forEach((l, i) => scale('blurple', i + 1, red(l)));
  for (const [step, l] of Object.entries(BRAND)) scale('brand', step, red(l));
  for (const step of VEILS) {
    scale('opacity', step, '350 22% 70%');
    scale('opacity-blurple', step, '355 70% 58%');
  }
  const dark = ':is(.theme-dark,.theme-darker,.theme-midnight):not(.high-contrast-mode)';
  return `${dark}{${lines.join('')}}\n${fs.readFileSync(path.join(__dirname, 'page', 'theme.css'), 'utf8')}`;
}

module.exports = { css, grey, red };
