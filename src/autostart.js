// Start with the computer.
'use strict';

const { app } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const file = () => path.join(app.getPath('appData'), 'autostart', 'crepuscolo-desktop.desktop');

/** Only an installed copy has an address that will still be there tomorrow. */
function possible() {
  return app.isPackaged && (process.platform === 'win32' || process.platform === 'linux');
}

function set(on) {
  if (!possible()) return;
  if (process.platform === 'win32') {
    app.setLoginItemSettings({ openAtLogin: on, args: ['--hidden'] });
  } else if (on) {
    fs.mkdirSync(path.dirname(file()), { recursive: true });
    const exe = process.execPath.replace(/(["\\`$])/g, '\\$1').replace(/%/g, '%%');
    fs.writeFileSync(file(), `[Desktop Entry]\nType=Application\nName=Crepuscolo\nExec="${exe}" --hidden\nIcon=crepuscolo-desktop\nX-GNOME-Autostart-enabled=true\n`);
  } else {
    fs.rmSync(file(), { force: true });
  }
}

module.exports = { possible, set };
