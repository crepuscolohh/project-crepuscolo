// Where the window was, and how big, for next time.
'use strict';

const fs = require('node:fs');
const { screen } = require('electron');

const SIZE = { width: 1280, height: 800 };

class Place {
  constructor(file) {
    this.file = file;
    try { this.saved = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { this.saved = null; }
  }

  bounds() {
    const b = this.saved;
    if (!b || ![b.x, b.y, b.width, b.height].every(Number.isFinite)) return SIZE;
    // The screen it was on may be gone.
    const seen = screen.getAllDisplays().some(({ workArea: a }) =>
      b.x + b.width > a.x + 80 && b.x < a.x + a.width - 80 && b.y >= a.y - 10 && b.y < a.y + a.height - 40);
    return seen ? { x: b.x, y: b.y, width: b.width, height: b.height } : { width: b.width, height: b.height };
  }

  follow(win) {
    if (this.saved?.maximized) win.maximize();
    const save = () => {
      if (win.isDestroyed() || win.isMinimized() || win.isFullScreen()) return;
      this.saved = { ...win.getNormalBounds(), maximized: win.isMaximized() };
      try { fs.writeFileSync(this.file, JSON.stringify(this.saved)); } catch { /* only a convenience */ }
    };
    let timer;
    const soon = () => { clearTimeout(timer); timer = setTimeout(save, 500); };
    for (const e of ['resize', 'move', 'maximize', 'unmaximize']) win.on(e, soon);
    win.on('close', save);
  }
}

module.exports = { Place };
