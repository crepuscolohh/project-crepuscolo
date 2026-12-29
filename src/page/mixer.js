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

    async function play(bytes) {
      context ??= new AudioContext({ sampleRate: 48000 });
      await context.resume();
      const sound = await context.decodeAudioData(bytes.slice().buffer);
      const now = speaking();
      if (now === null) return false;
      if (playing !== null && playing.sender !== now.sender) playing.stop(true);
      if (playing === null) {
        // The voice and the sounds go into one track, and Discord's comes back when they end.
        const out = context.createMediaStreamDestination();
        const voice = context.createMediaStreamSource(new MediaStream([now.track]));
        voice.connect(out);
        const mine = playing = {
          sender: now.sender,
          sources: new Set(),
          out,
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
        if (playing !== mine) return false;
      }
      const group = playing;
      const source = new AudioBufferSourceNode(context, { buffer: sound });
      const volume = new GainNode(context, { gain: VOLUME });
      source.connect(volume).connect(group.out);
      group.sources.add(source);
      source.onended = () => {
        group.sources.delete(source);
        if (group.sources.size === 0) group.stop(true);
      };
      source.start();
      return true;
    }

    return { ready: () => speaking() !== null, play };
  };
})(globalThis.crepuscolo ??= {});
