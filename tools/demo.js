// Discord's own app on made-up servers, to try Crepuscolo without an account.
// Discord's servers only give the app's files here: every request of the app's
// API and its live connection end in this file.
'use strict';

const { net } = require('electron');
const crypto = require('node:crypto');
const http = require('node:http');
const zlib = require('node:zlib');
const world = require('./demo-world');

const log = process.env.CREPUSCOLO_DEMO === 'log' ? (...a) => console.log('[demo]', ...a) : () => {};
const json = (body, status = 200) => new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

function install(session) {
  const gateway = listen();
  session.protocol.handle('https', async request => {
    const url = new URL(request.url);
    if (url.hostname === 'discord.com') {
      if (url.pathname.startsWith('/api/')) return api(request, url);
      const file = /^\/(assets|cdn-cgi|bad-domains)\//.test(url.pathname);
      if (url.pathname.startsWith('/cdn-cgi/')) return new Response(null, { status: 204 });
      const answer = await net.fetch(file ? request.url : 'https://discord.com/app', { bypassCustomProtocolHandlers: true, credentials: 'omit' });
      return file ? answer : page(answer, (await gateway).port);
    }
    if (url.hostname === 'cdn.discordapp.com' || url.hostname === 'media.discordapp.net') {
      const picture = world.picture(url.pathname);
      if (picture) return new Response(picture, { headers: { 'content-type': 'image/svg+xml', 'access-control-allow-origin': '*' } });
      if (url.pathname.startsWith('/soundboard-sounds/')) return new Response(world.beep(), { headers: { 'content-type': 'audio/wav', 'access-control-allow-origin': '*' } });
      if (/^\/assets\//.test(url.pathname)) return net.fetch(request.url, { bypassCustomProtocolHandlers: true, credentials: 'omit' });
    }
    log('kept in', request.method, url.origin + url.pathname);
    return new Response(null, { status: 404, headers: { 'access-control-allow-origin': '*' } });
  });
}

async function page(answer, port) {
  let html = await answer.text();
  html = html.replace(/"GATEWAY_ENDPOINT":"[^"]*"/, `"GATEWAY_ENDPOINT":"ws://127.0.0.1:${port}"`)
    .replace(/"REMOTE_AUTH_ENDPOINT":"[^"]*"/, `"REMOTE_AUTH_ENDPOINT":"ws://127.0.0.1:${port}/none"`)
    .replace(/<head>/, `<head><script>try { localStorage.setItem('token', '"${world.TOKEN}"'); } catch {}</script>`);
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
}

async function api(request, url) {
  const path = url.pathname.replace(/^\/api(\/v\d+)?/, '');
  const body = ['GET', 'HEAD'].includes(request.method) ? null : await request.text().catch(() => null);
  if (!/^\/(science|metrics)/.test(path)) log(request.method, path, body?.slice(0, 200) ?? '');
  let sent = null;
  try { sent = JSON.parse(body); } catch { /* none, or not JSON */ }
  const [answer, status, events = []] = world.answer(request.method, path, sent, url.searchParams);
  for (const [t, d] of events) for (const c of connections) c.dispatch(t, d);
  return json(answer, status);
}

// The live connection: just enough of a WebSocket server for Discord's app.

const connections = new Set();

class Connection {
  constructor(socket, compress) {
    this.socket = socket;
    this.sequence = 0;
    this.received = Buffer.alloc(0);
    this.out = [];
    if (compress === 'zlib-stream') {
      this.deflate = zlib.createDeflate();
      this.deflate.on('data', d => this.out.push(d));
    }
    socket.on('data', d => { this.received = Buffer.concat([this.received, d]); while (this.read()); });
    socket.on('close', () => connections.delete(this));
    socket.on('error', () => connections.delete(this));
    this.send({ op: 10, d: { heartbeat_interval: 41250, _trace: [] } });
  }

  read() {
    const b = this.received;
    if (b.length < 2) return false;
    let size = b[1] & 127, at = 2;
    if (size === 126) { if (b.length < 4) return false; size = b.readUInt16BE(2); at = 4; }
    else if (size === 127) { if (b.length < 10) return false; size = Number(b.readBigUInt64BE(2)); at = 10; }
    if (b.length < at + 4 + size) return false;
    const mask = b.subarray(at, at + 4);
    const data = Buffer.from(b.subarray(at + 4, at + 4 + size).map((x, i) => x ^ mask[i & 3]));
    this.received = b.subarray(at + 4 + size);
    if ((b[0] & 15) === 8) this.socket.end();
    else if ((b[0] & 15) <= 2) this.hear(data.toString('utf8'));
    return true;
  }

  hear(text) {
    let m;
    try { m = JSON.parse(text); } catch { return; }
    if (m.op !== 1) log('<-', text.slice(0, 200));
    if (m.op === 1) this.send({ op: 11 });
    if (m.op === 2) for (const [t, d] of world.start()) this.dispatch(t, d);
    if (m.op === 3) world.presence?.(m.d);
    if (m.op === 4) for (const [t, d] of world.voice(m.d)) this.dispatch(t, d);
    if (m.op === 14 || m.op === 37) for (const [t, d] of world.members()) this.dispatch(t, d);
    if (m.op === 31) for (const [t, d] of world.sounds()) this.dispatch(t, d);
    if (m.op === 6) this.send({ op: 9, d: false });
  }

  dispatch(t, d) { this.send({ op: 0, t, s: ++this.sequence, d }); }

  send(message) {
    const text = JSON.stringify(message);
    if (!this.deflate) return this.frame(1, Buffer.from(text));
    this.deflate.write(text);
    this.deflate.flush(zlib.constants.Z_SYNC_FLUSH, () => {
      const data = Buffer.concat(this.out);
      this.out = [];
      if (data.length) this.frame(2, data);
    });
  }

  frame(kind, data) {
    const head = data.length < 126 ? Buffer.from([128 | kind, data.length]) : data.length < 65536 ? Buffer.alloc(4) : Buffer.alloc(10);
    if (head.length === 4) { head[0] = 128 | kind; head[1] = 126; head.writeUInt16BE(data.length, 2); }
    if (head.length === 10) { head[0] = 128 | kind; head[1] = 127; head.writeBigUInt64BE(BigInt(data.length), 2); }
    if (!this.socket.destroyed) this.socket.write(Buffer.concat([head, data]));
  }
}

function listen() {
  const server = http.createServer((_, answer) => { answer.statusCode = 404; answer.end(); });
  server.on('upgrade', (request, socket) => {
    const query = new URL(request.url, 'http://x').searchParams;
    log('connection', request.url);
    if (request.url.startsWith('/none')) return socket.destroy();
    const accept = crypto.createHash('sha1').update(`${request.headers['sec-websocket-key']}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64');
    socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
    connections.add(new Connection(socket, query.get('compress')));
  });
  return new Promise(done => server.listen(0, '127.0.0.1', () => done(server.address())));
}

module.exports = { install };
