// Makes the packages: node tools/pack.js <folder of an Electron build>
//   Linux:   dist/crepuscolo-desktop_<version>_amd64.deb and …-linux-x86_64.tar.gz
//   Windows: dist/crepuscolo-desktop-windows and, with NSIS, CrepuscoloDesktopSetup-<version>.exe
//            (rcedit gives the program its icon and name)
// Which one follows from the Electron it's given (`npm ci && npx install-electron` puts one in node_modules/electron/dist).
'use strict';

const { execFileSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { pack } = require('./asar');
const { PLUGINS } = require('../src/mod/catalog');

const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const ICONS = path.join(ROOT, 'assets', 'icons');
const SIZES = [16, 24, 32, 48, 64, 128, 256];
const { version } = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const NAME = 'crepuscolo-desktop';

/** Electron, under our name and with our app inside. */
function build(electron, exe, into) {
  fs.rmSync(into, { recursive: true, force: true });
  fs.mkdirSync(path.join(into, 'resources'), { recursive: true });
  for (const name of fs.readdirSync(electron)) {
    if (name === 'resources' || name === exe.from) continue;
    fs.cpSync(path.join(electron, name), path.join(into, name), { recursive: true, dereference: true });
  }
  fs.cpSync(path.join(electron, exe.from), path.join(into, exe.to), { dereference: true });
  // Whose account sees the admin console. It's never in the repository: only in builds made with it.
  const admin = path.join(ROOT, 'src', 'admin.json');
  const id = process.env.CREPUSCOLO_ADMIN_ID;
  if (id) fs.writeFileSync(admin, JSON.stringify({ id }));
  else fs.rmSync(admin, { force: true });
  pack(ROOT, ['package.json', 'CHANGELOG.md', 'src', 'assets'], path.join(into, 'resources', 'app.asar'));
  fs.rmSync(admin, { force: true });
  // Electron's own licence is the one called LICENSE in its folder.
  if (fs.existsSync(path.join(into, 'LICENSE'))) fs.renameSync(path.join(into, 'LICENSE'), path.join(into, 'LICENSE.electron.txt'));
  fs.copyFileSync(path.join(ROOT, 'LICENSE'), path.join(into, 'LICENSE.txt'));
}

function sum(file) {
  const hash = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  fs.writeFileSync(`${file}.sha256`, `${hash}  ${path.basename(file)}\n`);
  console.log(path.relative(ROOT, file));
}

function write(file, text, mode = 0o644) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  fs.chmodSync(file, mode);
}

function modes(folder) {
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    const full = path.join(folder, entry.name);
    if (entry.isDirectory()) { fs.chmodSync(full, 0o755); modes(full); }
    else if (entry.isFile()) fs.chmodSync(full, fs.statSync(full).mode & 0o100 ? 0o755 : 0o644);
  }
}

function linux(electron) {
  const stage = path.join(DIST, `.${NAME}-stage`);
  const home = path.join(stage, 'opt', NAME);
  fs.rmSync(stage, { recursive: true, force: true });
  build(electron, { from: 'electron', to: NAME }, home);

  const share = path.join(stage, 'usr', 'share');
  const entry = path.join(ROOT, 'linux', `${NAME}.desktop`);
  fs.mkdirSync(path.join(share, 'applications'), { recursive: true });
  fs.copyFileSync(entry, path.join(share, 'applications', `${NAME}.desktop`));
  for (const size of SIZES) {
    const folder = path.join(share, 'icons', 'hicolor', `${size}x${size}`, 'apps');
    fs.mkdirSync(folder, { recursive: true });
    fs.copyFileSync(path.join(ICONS, `icon-${size}.png`), path.join(folder, `${NAME}.png`));
  }
  fs.mkdirSync(path.join(stage, 'usr', 'bin'), { recursive: true });
  fs.symlinkSync(`/opt/${NAME}/${NAME}`, path.join(stage, 'usr', 'bin', NAME));
  modes(stage);

  // The archive: the same files (linked, not copied), with a script to install them for one user.
  const name = `${NAME}-${version}-linux-x86_64`;
  const loose = path.join(DIST, name);
  fs.rmSync(loose, { recursive: true, force: true });
  fs.mkdirSync(loose);
  execFileSync('cp', ['-al', home, path.join(loose, 'app')]);
  fs.cpSync(ICONS, path.join(loose, 'icons'), { recursive: true });
  for (const file of [entry, path.join(ROOT, 'linux', 'install.sh'), path.join(ROOT, 'LICENSE')]) fs.copyFileSync(file, path.join(loose, path.basename(file)));
  modes(loose);
  const tar = path.join(DIST, `${name}.tar.gz`);
  execFileSync('tar', ['-C', DIST, '--owner=0', '--group=0', '-czf', tar, name], { stdio: 'inherit' });
  fs.rmSync(loose, { recursive: true });
  sum(tar);

  // Where the system doesn't let programs make their own sandbox, Chromium's helper
  // makes it, and needs to be root's for that.
  fs.chmodSync(path.join(home, 'chrome-sandbox'), 0o4755);
  const size = execFileSync('du', ['-sk', '--exclude=DEBIAN', stage]).toString().split('\t')[0];
  fs.chmodSync(stage, 0o755);
  write(path.join(stage, 'DEBIAN', 'control'), `Package: ${NAME}
Version: ${version}
Section: net
Priority: optional
Architecture: amd64
Installed-Size: ${size}
Depends: libgtk-3-0t64 | libgtk-3-0, libnss3, libasound2t64 | libasound2, libgbm1, libxss1, libxtst6, libnotify4, libatspi2.0-0t64 | libatspi2.0-0, libsecret-1-0, xdg-utils
Recommends: libayatana-appindicator3-1 | libappindicator3-1
Maintainer: crepuscolohh <288745276+crepuscolohh@users.noreply.github.com>
Homepage: https://github.com/crepuscolohh/project-crepuscolo
Description: Discord's own app in a window of Crepuscolo's
 Opens the real Discord with Crepuscolo's colours, ${PLUGINS.length} plugins, themes, and
 its own tools for chats, calls and profiles. Not made or approved by Discord.
`);
  const deb = path.join(DIST, `${NAME}_${version}_amd64.deb`);
  execFileSync('dpkg-deb', ['--root-owner-group', '--build', stage, deb], { stdio: ['ignore', 'ignore', 'inherit'] });
  sum(deb);
  fs.rmSync(stage, { recursive: true });
}

async function windows(electron) {
  const into = path.join(DIST, `${NAME}-windows`);
  const exe = 'Crepuscolo Desktop.exe';
  build(electron, { from: 'electron.exe', to: exe }, into);
  const { rcedit } = await import('rcedit');
  await rcedit(path.join(into, exe), {
    icon: path.join(ROOT, 'assets', 'icon.ico'),
    'file-version': version,
    'product-version': version,
    'version-string': { ProductName: 'Crepuscolo Desktop', FileDescription: 'Crepuscolo Desktop', CompanyName: 'crepuscolohh', InternalName: NAME, OriginalFilename: exe, LegalCopyright: '' },
  });
  const setup = path.join(DIST, `CrepuscoloDesktopSetup-${version}.exe`);
  execFileSync('makensis', ['-V2', `-DVERSION=${version}`, `-DFROM=${into}`, `-DOUT=${setup}`, path.join(__dirname, 'windows.nsi')], { stdio: 'inherit' });
  sum(setup);
}

const electron = process.argv[2] && path.resolve(process.argv[2]);
if (electron && fs.existsSync(path.join(electron, 'electron.exe'))) {
  windows(electron).catch(e => { console.error(e); process.exit(1); });
} else if (electron && fs.existsSync(path.join(electron, 'electron'))) {
  linux(electron);
} else {
  console.error('usage: node tools/pack.js <folder of an Electron build>');
  process.exit(1);
}
