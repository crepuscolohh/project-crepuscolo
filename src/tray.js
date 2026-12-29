// The icon in the notification area.
'use strict';

const electron = require('electron');
const { t } = require('./page/strings');

class Tray {
  constructor({ icon, show, toggle, key, panel, quit }) {
    this.actions = { show, key, panel, quit };
    const size = process.platform === 'win32' ? 16 : 22;
    const image = electron.nativeImage.createFromPath(icon);
    this.plain = image.resize({ width: size, height: size, quality: 'best' });
    this.marked = mark(this.plain);
    try {
      this.tray = new electron.Tray(this.plain);
      this.works = true;
    } catch {
      this.works = false;
      return;
    }
    this.tray.setToolTip('Crepuscolo');
    this.tray.on('click', toggle);
    const say = t(electron.app.getLocale());
    this.tray.setContextMenu(electron.Menu.buildFromTemplate([
      { label: say.open, click: show },
      { type: 'separator' },
      { label: say.mute, click: () => key('M') },
      { label: say.deafen, click: () => key('D') },
      { type: 'separator' },
      { label: say.settings, click: panel },
      { label: say.quit, click: quit },
    ]));
  }

  unread({ mentions, any }) {
    if (!this.works) return;
    this.tray.setImage(any ? this.marked : this.plain);
    this.tray.setToolTip(mentions ? `Crepuscolo (${mentions})` : 'Crepuscolo');
  }
}

/** `image` with a light dot in the corner: something to read. */
function mark(image) {
  const { width, height } = image.getSize();
  const pixels = Buffer.from(image.toBitmap());
  const r = width * 0.23, cx = width - r - 0.5, cy = height - r - 0.5;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      const i = (y * width + x) * 4;
      if (d <= r) pixels.set([255, 255, 255, 255], i);
      else if (d <= r + 1.4) pixels.set([0, 0, 0, 0], i);
    }
  }
  return electron.nativeImage.createFromBitmap(pixels, { width, height });
}

module.exports = { Tray };
