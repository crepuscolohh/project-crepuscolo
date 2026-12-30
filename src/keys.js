// Keys for calls that work with any program in front (GlobalKeys).
'use strict';

const GOOD = /^((Ctrl|Control|Alt|Shift|Super|Meta|CommandOrControl)\+)*([A-Z0-9]|F([1-9]|1\d|2[0-4])|Pause|Insert|Delete|Home|End|PageUp|PageDown|num\d|Media(PlayPause|Stop|NextTrack|PreviousTrack))$/i;

/** A letter alone would be taken away from every program: it needs Ctrl, Alt or Super with it. */
const sane = key => GOOD.test(key) && !(/^(Shift\+)?[A-Z0-9]$/i.test(key));

class Keys {
  /** `press(what)`: 'mute', 'deafen' or 'leave'. `taken([key…])`: those that couldn't be had. */
  constructor(shortcuts, press, taken) { Object.assign(this, { shortcuts, press, taken, now: new Map() }); }

  /** Take the keys in `wanted` ({mute, deafen, leave}) and give back the others. */
  use(wanted) {
    const next = new Map(['mute', 'deafen', 'leave'].map(what => [String(wanted?.[what] ?? '').replace(/\s/g, ''), what]).filter(([key]) => key));
    for (const [key, what] of this.now) if (next.get(key) !== what) { this.shortcuts.unregister(key); this.now.delete(key); }
    const lost = [];
    for (const [key, what] of next) {
      if (this.now.has(key)) continue;
      let done = false;
      try { done = sane(key) && this.shortcuts.register(key, () => this.press(what)); } catch { /* not a key */ }
      if (done) this.now.set(key, what); else lost.push(key);
    }
    // Said once: settings are written often, and the same keys tried again each time.
    const said = lost.join();
    if (lost.length && said !== this.said) this.taken(lost);
    this.said = said;
  }
}

module.exports = { Keys, sane };
