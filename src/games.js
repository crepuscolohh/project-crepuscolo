// What games say you are playing. Games look for Discord's app on a local socket and tell
// it; here they find Crepuscolo. Only "this is what is being played" is listened to: every
// other request (voice, channels, your account) is answered with a refusal.
'use strict';

const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');

const LARGEST = 64 * 1024;
const HANDSHAKE = 0, FRAME = 1, CLOSE = 2, PING = 3, PONG = 4;
const REFUSED = 4000;

const frame = (op, body) => {
  const data = Buffer.from(JSON.stringify(body));
  const head = Buffer.alloc(8);
  head.writeUInt32LE(op, 0);
  head.writeUInt32LE(data.length, 4);
  return Buffer.concat([head, data]);
};

// Games get a name to greet, not whose account this is.
const READY = { cmd: 'DISPATCH', evt: 'READY', nonce: null, data: { v: 1,
  config: { cdn_host: 'cdn.discordapp.com', api_endpoint: '//discord.com/api', environment: 'production' },
  user: { id: '0', username: 'crepuscolo', discriminator: '0', global_name: 'Crepuscolo', avatar: null, bot: false, flags: 0, premium_type: 0 } } };

class Games {
  /** `tell({socketId, clientId, pid, activity})`: what a game says; `activity` is null when it stops. */
  constructor(tell) {
    this.tell = tell;
    this.server = null;
    this.next = 1;
    this.sockets = new Set();
  }

  get on() { return this.server !== null; }

  async start(folder = process.env.XDG_RUNTIME_DIR || process.env.TMPDIR || process.env.TMP || process.env.TEMP || '/tmp') {
    if (this.server) return null;
    const server = this.server = net.createServer(socket => this.meet(socket));
    for (let n = 0; n < 10 && this.server === server; n++) {
      const place = process.platform === 'win32' ? `\\\\?\\pipe\\discord-ipc-${n}` : path.join(folder, `discord-ipc-${n}`);
      if (process.platform !== 'win32' && fs.existsSync(place)) {
        // Somebody's: Discord's own app comes first. One nobody answers on is left over.
        if (await alive(place)) continue;
        try { fs.unlinkSync(place); } catch { continue; }
      }
      const opened = await new Promise(done => { server.once('error', () => done(false)); server.listen(place, () => done(true)); });
      server.removeAllListeners('error');
      if (!opened) continue;
      server.on('error', () => {});
      if (process.platform !== 'win32') try { fs.chmodSync(place, 0o600); } catch { /* the folder is ours alone anyway */ }
      this.place = place;
      return place;
    }
    if (this.server === server) this.server = null;
    return null;
  }

  stop() {
    for (const s of this.sockets) s.destroy();
    this.server?.close();
    this.server = null;
  }

  meet(socket) {
    const id = `crepuscolo-${this.next++}`;
    let clientId = null;
    let kept = Buffer.alloc(0);
    this.sockets.add(socket);
    socket.on('error', () => socket.destroy());
    socket.on('close', () => {
      this.sockets.delete(socket);
      if (clientId !== null) this.tell({ socketId: id, clientId, pid: null, activity: null });
    });
    socket.on('data', data => {
      kept = Buffer.concat([kept, data]);
      while (kept.length >= 8) {
        const op = kept.readUInt32LE(0), size = kept.readUInt32LE(4);
        if (size > LARGEST) return socket.destroy();
        if (kept.length < 8 + size) return;
        let body = null;
        try { body = JSON.parse(kept.subarray(8, 8 + size).toString('utf8')); } catch { /* answered as a refusal */ }
        kept = kept.subarray(8 + size);
        if (op === HANDSHAKE) {
          const named = String(body?.client_id ?? '');
          if (!/^\d{1,21}$/.test(named)) return socket.end(frame(CLOSE, { code: REFUSED, message: 'Invalid Client ID' }));
          clientId = named;
          socket.write(frame(FRAME, READY));
        } else if (op === PING) socket.write(frame(PONG, body));
        else if (op === FRAME && clientId !== null) socket.write(frame(FRAME, this.answer(body, id, clientId)));
        else return socket.destroy();
      }
    });
  }

  answer(body, socketId, clientId) {
    const cmd = typeof body?.cmd === 'string' ? body.cmd : '';
    const nonce = body?.nonce ?? null;
    if (cmd !== 'SET_ACTIVITY') return { cmd, evt: 'ERROR', nonce, data: { code: REFUSED, message: `Crepuscolo doesn't allow ${cmd || 'this'}` } };
    const activity = body.args?.activity ?? null;
    this.tell({ socketId, clientId, pid: Number.isInteger(body.args?.pid) ? body.args.pid : 0, activity: activity && typeof activity === 'object' ? activity : null });
    return { cmd, evt: null, nonce, data: activity && { ...activity, application_id: clientId, name: '' } };
  }
}

function alive(place) {
  return new Promise(done => {
    const socket = net.connect(place);
    socket.once('connect', () => { socket.destroy(); done(true); });
    socket.once('error', () => done(false));
  });
}

module.exports = { Games, frame };
