// Soundboard sounds in your voice. This one function runs among Discord's own
// scripts, where the call is; everything else of Crepuscolo's stays apart from them.
(function (share) {
  'use strict';

  share.installMixer = () => {
    const VOLUME = 0.8;
    const replaceTrack = RTCRtpSender.prototype.replaceTrack;
    const microphones = new Map(); // what sends to the call -> the track Discord gave it
    const computerSound = new WeakSet(); // the sound of a shared screen isn't your voice
    let context = null;
    let playing = null;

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

    /** The call's microphone, unless there is no call or you're muted. */
    function speaking() {
      for (const [sender, track] of microphones) {
        const state = sender.transport?.state;
        if (track.readyState !== 'live' || state === 'closed' || state === 'failed') microphones.delete(sender);
        else if (state === 'connected') return track.enabled ? { sender, track } : null;
      }
      return null;
    }

    // The voice and the sounds go into one track, and Discord's comes back when that isn't needed.
    let level = 1;
    async function mix(now) {
      const out = context.createMediaStreamDestination();
      const voice = context.createMediaStreamSource(new MediaStream([now.track]));
      const loudness = new GainNode(context, { gain: level });
      voice.connect(loudness).connect(out);
      const mine = playing = {
        sender: now.sender,
        sources: new Set(),
        out,
        loudness,
        stop(restore) {
          if (playing !== mine) return;
          playing = null;
          for (const s of mine.sources) { s.onended = null; s.stop(); }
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
      const volume = new GainNode(context, { gain: VOLUME });
      source.connect(volume).connect(group.out);
      group.sources.add(source);
      source.onended = () => {
        group.sources.delete(source);
        if (group.sources.size === 0 && level === 1) group.stop(true);
      };
      source.start();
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

    return { ready: () => speaking() !== null, play, volume };
  };
})(globalThis.crepuscolo ??= {});
