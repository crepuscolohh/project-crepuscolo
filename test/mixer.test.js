'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

/** The mixer in a page of its own, with just enough sound to see what it does. */
function page() {
  const made = { sources: [], gains: [] };
  class Node { constructor(_, options = {}) { Object.assign(this, options); this.to = []; } connect(next) { this.to.push(next); return next; } disconnect() { this.to = []; } }
  class Gain extends Node { constructor(context, options) { super(context, options); this.gain = { value: options?.gain ?? 1 }; made.gains.push(this); } }
  class Source extends Node { constructor(...a) { super(...a); made.sources.push(this); } start(at = 0) { this.at = at; } stop() { this.stopped = true; } }
  class Sender { constructor() { this.transport = { state: 'connected' }; this.track = null; } async replaceTrack(track) { this.track = track; } }
  class Devices { async getDisplayMedia() { return { getAudioTracks: () => [] }; } }
  class Context {
    currentTime = 10;
    async resume() {}
    async decodeAudioData() { return {}; }
    createMediaStreamDestination() { const track = { kind: 'audio', mixed: true }; return Object.assign(new Node(), { stream: { getAudioTracks: () => [track] } }); }
    createMediaStreamSource() { return new Node(); }
  }
  const world = { RTCRtpSender: Sender, MediaDevices: Devices, AudioContext: Context, GainNode: Gain, AudioBufferSourceNode: Source, DynamicsCompressorNode: class extends Node {}, MediaStream: class {}, setInterval, clearInterval };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/page/mixer.js'), 'utf8'), world);
  const mixer = world.crepuscolo.installMixer();
  const said = [];
  mixer.listen(what => { said.push(what); return true; });
  const sender = new Sender(), mine = { kind: 'audio', enabled: true, readyState: 'live' };
  return { mixer, said, sender, mine, made, sound: new Uint8Array(8) };
}

test('others are told you are talking for as long as a sound lasts', async () => {
  const { mixer, said, sender, mine, made, sound } = page();
  await sender.replaceTrack(mine);
  assert.equal(mixer.ready(), true);
  assert.equal(await mixer.play(sound), true);
  assert.equal(await mixer.play(sound), true);
  assert.ok(sender.track.mixed);
  assert.equal(said[0], 'on');
  // Told only now: the sound waits a moment, so its start isn't lost.
  assert.ok(made.sources[0].at > 10);
  made.sources[0].onended();
  assert.ok(!said.includes('off'));
  made.sources[1].onended();
  assert.equal(said.at(-1), 'off');
  assert.equal(sender.track, mine);
});

test('with your voice made louder, others are still told when a sound ends', async () => {
  const { mixer, said, sender, mine, made, sound } = page();
  await sender.replaceTrack(mine);
  mixer.volume(1.5);
  await mixer.play(sound);
  made.sources[0].onended();
  assert.equal(said.at(-1), 'off');
  assert.ok(sender.track.mixed);
  mixer.volume(1);
});

test('while you are muted nothing goes out, and it says so', async () => {
  const { mixer, said, sender, mine, sound } = page();
  assert.equal(mixer.ready(), false);
  assert.deepEqual(said, []);
  await sender.replaceTrack({ ...mine, enabled: false });
  assert.equal(mixer.ready(), false);
  assert.deepEqual(said, ['muted']);
  assert.equal(await mixer.play(sound), false);
});

test('muting yourself stops the sound at once', async () => {
  const { mixer, said, sender, mine, made, sound } = page();
  await sender.replaceTrack(mine);
  await mixer.play(sound);
  mixer.hush();
  assert.ok(made.sources[0].stopped);
  assert.equal(said.at(-1), 'off');
  assert.equal(sender.track, mine);
});

test('sounds go out as loud as you like', async () => {
  const { mixer, sender, mine, made, sound } = page();
  await sender.replaceTrack(mine);
  for (const how of [1, 6, 60]) { mixer.strength(how); await mixer.play(sound); }
  const [plain, loud, most] = made.sources.map(s => s.to[0].gain.value);
  assert.ok(Math.abs(loud / plain - 6) < 1e-9);
  assert.equal(most, loud);
});
