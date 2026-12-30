// The part of Crepuscolo that runs among Discord's own scripts, as one function's text.
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const FILES = ['page/strings.js', 'page/clean.js', 'page/snippets.js', 'mod/text.js', 'mod/words.js', 'mod/photos.js', 'mod/dye.js', 'mod/feed.js', 'mod/typing.js', 'mod/catalog.js', 'mod/core.js', 'mod/kit.js',
  'mod/compose.js', 'mod/writing.js', 'mod/messages.js', 'mod/logger.js', 'mod/voice.js', 'mod/servers.js', 'mod/profiles.js', 'mod/look.js', 'mod/extras.js',
  'mod/reading.js', 'mod/alerts.js', 'mod/calls.js', 'mod/people.js', 'mod/places.js', 'mod/dress.js', 'mod/panels.js',
  'mod/pages.js', 'mod/tools.js', 'mod/admin.js'];

/** `(bridge) => …`: nothing of it stays on the page's `window`. */
function bundle() {
  const code = FILES.filter(f => fs.existsSync(path.join(__dirname, f))).map(f => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n');
  return `(function (bridge) {\nconst globalThis = {}, module = undefined;\n${code}\nreturn globalThis.crepuscolo.begin(bridge);\n})`;
}

module.exports = { bundle, FILES };
