// Soundboard sounds in your voice. This one function runs among Discord's own
// scripts, where the call is; everything else of Crepuscolo's stays apart from them.
(function (share) {
  'use strict';

  share.installMixer = () => {
    const LEAD = 0.15; // seconds a sound waits when others have to be told first that you're talking
    const PLAIN = 0.71; // the limiter below makes everything 1.41 times louder by itself
    const replaceTrack = RTCRtpSender.prototype.replaceTrack;
    const microphones = new Map(); // what sends to the call -> the track Discord gave it
    const computerSound = new WeakSet(); // the sound of a shared screen isn't your voice
    let context = null;
    let playing = null;
    let tell = () => false; // src/mod/voice.js: 'on' (true if others weren't told yet), 'off', 'muted'

    const getDisplayMedia = MediaDevices.prototype.getDisplayMedia;
    MediaDevices.prototype.getDisplayMedia = async function (...options) {
      const stream = await getDisplayMedia.apply(this, options);
      for (const track of stream.getAudioTracks()) computerSound.add(track);
      return stream;
    };

    RTCRtpSender.prototype.replaceTrack = function (track) {
      if (playing?.sender === this) playing.stop(false);
      if (track?.kind === 'audio' && !computerSound.has(track)) microphones.set(this, track);
      else microphones.delete(this);
      return replaceTrack.call(this, track);
    };

    /** The call's microphone, if there is a call. */
    function calling() {
      for (const [sender, track] of microphones) {
        const state = sender.transport?.state;
        if (track.readyState !== 'live' || state === 'closed' || state === 'failed') microphones.delete(sender);
        else if (state === 'connected') return { sender, track };
      }
      return null;
    }
    /** The same, unless you're muted. */
    const speaking = () => { const now = calling(); return now?.track.enabled ? now : null; };

    function ready() {
      const now = calling();
      if (now !== null && !now.track.enabled) tell('muted');
      return now?.track.enabled === true;
    }

    // The voice and the sounds go into one track, and Discord's comes back when that isn't needed.
    let level = 1;
    let strength = 1;
    async function mix(now) {
      const out = context.createMediaStreamDestination();
      const voice = context.createMediaStreamSource(new MediaStream([now.track]));
      const loudness = new GainNode(context, { gain: level });
      voice.connect(loudness).connect(out);
      // Weak sounds come up, and strong ones stop just short of crackling.
      const sounds = new DynamicsCompressorNode(context, { threshold: -6, knee: 0, ratio: 20, attack: 0.002, release: 0.12 });
      sounds.connect(new GainNode(context, { gain: 0.95 })).connect(out);
      const mine = playing = {
        sender: now.sender,
        sources: new Set(),
        sounds,
        loudness,
        stop(restore) {
          if (playing !== mine) return;
          playing = null;
          for (const s of mine.sources) { s.onended = null; s.stop(); }
          if (mine.sources.size > 0) tell('off');
          voice.disconnect();
          if (restore) replaceTrack.call(now.sender, now.track).catch(() => {});
        },
      };
      try {
        await replaceTrack.call(now.sender, out.stream.getAudioTracks()[0]);
      } catch {
        mine.stop(false);
        return false;
      }
      return playing === mine;
    }

    async function play(bytes) {
      context ??= new AudioContext({ sampleRate: 48000 });
      await context.resume();
      const sound = await context.decodeAudioData(bytes.slice().buffer);
      const now = speaking();
      if (now === null) return false;
      if (playing !== null && playing.sender !== now.sender) playing.stop(true);
      if (playing === null && !await mix(now)) return false;
      const group = playing;
      const source = new AudioBufferSourceNode(context, { buffer: sound });
      source.connect(new GainNode(context, { gain: strength * PLAIN })).connect(group.sounds);
      const first = tell('on') === true;
      group.sources.add(source);
      source.onended = () => {
        group.sources.delete(source);
        if (group.sources.size > 0) return;
        tell('off');
        if (level === 1) group.stop(true);
      };
      source.start(first ? context.currentTime + LEAD : 0);
      return true;
    }

    // How loud your voice goes out, 1 as it is. In the browser Discord has no such thing.
    async function settle() {
      if (level === 1) { if (playing?.sources.size === 0) playing.stop(true); return; }
      const now = playing === null ? speaking() : null;
      if (now === null) return;
      context ??= new AudioContext({ sampleRate: 48000 });
      await context.resume();
      if (playing === null) await mix(now);
    }
    let watching = null;
    function volume(to) {
      level = Math.min(2, Math.max(0, to));
      if (playing !== null) playing.loudness.gain.value = level;
      clearInterval(watching);
      watching = level === 1 ? null : setInterval(settle, 1000);
      settle();
    }

    return {
      ready, play, volume,
      /** How loud the sounds go out, 1 as they were recorded. */
      strength: to => { strength = Math.min(6, Math.max(0, to)); },
      /** Stop what is going out now. */
      hush: () => playing?.stop(true),
      listen: then => { tell = then; },
    };
  };
})(globalThis.crepuscolo ??= {});
