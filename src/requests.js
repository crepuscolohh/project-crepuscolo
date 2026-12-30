// The two things Crepuscolo changes in what Discord's page sends.
'use strict';

const { ipcMain, net } = require('electron');
const crypto = require('node:crypto');

const TYPING = /^https:\/\/(?:\w+\.)?discord\.com\/api\/v\d+\/channels\/(\d+)\/typing$/;
const SOUND = /^https:\/\/(?:\w+\.)?discord\.com\/api\/v\d+\/channels\/\d+\/send-soundboard-sound$/;

const WAIT = 4000;
const LARGEST = 2 * 1024 * 1024;

/** The sound a request to Discord's soundboard names, if it can be read. */
function soundOf(uploadData) {
  try {
    const { sound_id } = JSON.parse(Buffer.concat(uploadData.map(d => d.bytes ?? Buffer.alloc(0))).toString('utf8'));
    return /^\d{1,20}$/.test(sound_id) ? sound_id : null;
  } catch {
    return null;
  }
}

/**
 * `typingHidden(channel)`: whether others should not see "is typing…" there.
 * `themed()`: whether somebody's theme is on, which may bring pictures and letters from anywhere.
 * `playIn()`: the window whose voice soundboard sounds go out with, or null.
 */
function watchRequests(session, { typingHidden, playIn, themed }) {
  const urls = ['https://*.discord.com/api/*/typing', 'https://*.discord.com/api/*/send-soundboard-sound'];
  session.webRequest.onBeforeRequest({ urls }, (request, answer) => {
    if (request.method !== 'POST') return answer({});
    const typing = TYPING.exec(request.url);
    if (typing) return answer({ cancel: typingHidden(typing[1]) });
    const page = SOUND.test(request.url) ? playIn()?.webContents : null;
    const id = page && request.webContentsId === page.id ? soundOf(request.uploadData ?? []) : null;
    if (id === null) return answer({});
    // Played in the voice, it isn't sent to the soundboard too: people would hear it
    // twice. When it can't be (muted, not in a call), Discord's way goes ahead.
    playInVoice(page, id).then(played => answer({ cancel: played }), () => answer({}));
  });
  session.webRequest.onHeadersReceived({ urls: ['https://discord.com/*'], types: ['mainFrame'] }, ({ responseHeaders }, answer) => {
    if (!themed()) return answer({});
    for (const name of Object.keys(responseHeaders)) if (/^content-security-policy$/i.test(name)) responseHeaders[name] = responseHeaders[name].map(wider);
    answer({ responseHeaders });
  });
}

/** Discord's page may also show pictures and use letters from any https address. Scripts stay as they were. */
const wider = policy => policy.replace(/(^|;)(\s*)(img-src|font-src|style-src)\b/g, '$1$2$3 https:');

const sounds = new Map();

async function fetchSound(id) {
  if (!sounds.has(id)) {
    const answer = await net.fetch(`https://cdn.discordapp.com/soundboard-sounds/${id}`, { credentials: 'omit', signal: AbortSignal.timeout(WAIT) });
    if (!answer.ok) throw new Error(`sound ${id}: ${answer.status}`);
    const bytes = new Uint8Array(await answer.arrayBuffer());
    if (bytes.length > LARGEST) throw new Error(`sound ${id}: too large`);
    if (sounds.size >= 50) sounds.delete(sounds.keys().next().value);
    sounds.set(id, bytes);
  }
  return sounds.get(id);
}

function ask(page, message) {
  return new Promise(done => {
    const ticket = crypto.randomUUID();
    const finish = answer => { clearTimeout(timer); ipcMain.off('sound', heard); done(answer); };
    const heard = (event, which, answer) => { if (event.sender === page && which === ticket) finish(answer === true); };
    const timer = setTimeout(() => finish(false), WAIT);
    ipcMain.on('sound', heard);
    page.send('sound', { ticket, ...message });
  });
}

async function playInVoice(page, id) {
  if (!await ask(page, {})) return false;
  return ask(page, { bytes: await fetchSound(id) });
}

module.exports = { watchRequests, soundOf, wider };
