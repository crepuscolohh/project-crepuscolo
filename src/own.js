// Crepuscolo's own two pages (src/ui), at crepuscolo://ui/….
'use strict';

const { protocol } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');

const ORIGIN = 'crepuscolo://ui/';
const PAGES = new Set(['offline.html', 'picker.html']);

/** Before the app is ready. */
function declare() {
  protocol.registerSchemesAsPrivileged([{ scheme: 'crepuscolo', privileges: { standard: true, secure: true } }]);
}

function serve(session) {
  session.protocol.handle('crepuscolo', async request => {
    const { host, pathname } = new URL(request.url);
    const name = pathname.slice(1);
    if (host !== 'ui' || !PAGES.has(name)) return new Response(null, { status: 404 });
    return new Response(await fs.readFile(path.join(__dirname, 'ui', name)), { headers: { 'content-type': 'text/html; charset=utf-8' } });
  });
}

const page = name => ORIGIN + name;
const isOwn = url => url.startsWith(ORIGIN);

module.exports = { declare, serve, page, isOwn };
