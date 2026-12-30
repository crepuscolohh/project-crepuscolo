// Push to talk with any window in front. The system tells when the key goes down, and again
// and again while it's held, but never that it came up: held, it ends when that stops;
// tapped once, you talk until the next tap.
'use strict';

const FIRST = 700; // longer than keyboards wait before repeating
const REPEAT = 220;

class Talk {
  constructor(shortcuts, tell, timers = globalThis) {
    Object.assign(this, { shortcuts, tell, timers, key: '', talking: false, held: false, timer: null });
  }

  /** Whether the key could be taken; `''` gives it back. */
  use(key) {
    if (this.key) this.shortcuts.unregister(this.key);
    this.set(false);
    this.key = '';
    if (!key) return true;
    try { if (!this.shortcuts.register(key, () => this.press())) return false; } catch { return false; }
    this.key = key;
    return true;
  }

  press() {
    const { setTimeout, clearTimeout } = this.timers;
    if (this.talking && this.timer === null) return this.set(false); // the second tap
    const again = this.talking;
    if (again) this.held = true;
    clearTimeout(this.timer);
    this.set(true);
    this.timer = setTimeout(() => { this.timer = null; if (this.held) this.set(false); }, again ? REPEAT : FIRST);
  }

  set(on) {
    if (!on) { this.timers.clearTimeout(this.timer); this.timer = null; this.held = false; }
    if (this.talking !== on) { this.talking = on; this.tell(on); }
  }
}

module.exports = { Talk };
