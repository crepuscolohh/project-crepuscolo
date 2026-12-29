<div align="center">

<img src="assets/icon.png" width="112" alt="Crepuscolo's logo">

# Crepuscolo Desktop

**The real Discord, after sunset. For Linux and Windows.**<br>
Discord's own app in a window of Crepuscolo's, with its colours and a few things Discord doesn't have.

[![Release](https://img.shields.io/github/v/release/crepuscolohh/project-crepuscolo?label=release&color=cc2f3d)](https://github.com/crepuscolohh/project-crepuscolo/releases/latest)
[![Build](https://github.com/crepuscolohh/project-crepuscolo/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/crepuscolohh/project-crepuscolo/actions/workflows/build.yml)
[![License](https://img.shields.io/badge/license-PolyForm%20Noncommercial-ed4245)](LICENSE)

[Website](https://crepuscolohh.github.io/crepuscolo/) · [Install](#install) · [What it adds](#what-it-adds) · [Privacy](#privacy) · [Build](#build-from-source) · [Changelog](CHANGELOG.md)

<img src="docs/chat.png" width="900" alt="Crepuscolo Desktop showing a made-up server: channels, a chat and the member list, in red">

</div>

> [!WARNING]
> **Discord can suspend accounts that use modified clients**, and this is one. It has already happened to an
> account used with the [native Crepuscolo](https://github.com/crepuscolohh/crepuscolo). Crepuscolo Desktop is
> new, and we don't know how Discord treats it. Don't use it with an account you can't afford to lose.
>
> It's unofficial: not made or endorsed by Discord.

## Which Crepuscolo?

| | Crepuscolo Desktop (here) | [Crepuscolo](https://github.com/crepuscolohh/crepuscolo) |
| --- | --- | --- |
| What it is | Discord's own app, dyed and extended | A client of its own, written in Rust |
| Runs on | Electron: Chromium is inside | One native program |
| Features | All that Discord's web app has | Its own version of Discord's features, and 60 plugins |
| Download | About 100 MB | About 20 MB |

They're separate programs, each with its own settings and login. You can have both.

## Install

Everything is on the [releases page](https://github.com/crepuscolohh/project-crepuscolo/releases/latest). Each
file has a `.sha256` next to it, to check your download.

| Your system | Download |
| --- | --- |
| Debian, Ubuntu, Mint, Zorin | `crepuscolo-desktop_<version>_amd64.deb` |
| Any other Linux | `crepuscolo-desktop-<version>-linux-x86_64.tar.gz` |
| Windows 10 and 11 | `CrepuscoloDesktopSetup-<version>.exe` |

- **.deb**: `sudo apt install ./crepuscolo-desktop_<version>_amd64.deb`
- **.tar.gz**: unpack it and run `./install.sh`. It installs for you only, without root; `./install.sh --uninstall` removes it.
- **Windows**: the installer isn't signed, so SmartScreen may warn you: choose "More info", then "Run anyway".

It doesn't update itself: install the new version over the old one. Your settings and login stay.

## What it adds

<img src="docs/panel.png" width="720" alt="Crepuscolo's settings: colours, focus mode, clean links, quick replies and sounds in your voice">

- **Crepuscolo's colours** on Discord's dark themes. The light theme stays Discord's.
- **Clean links**: links you paste lose the part that tracks who opens them.
- **Quick replies**: write `;name` and a space to get a whole text.
- **Hide that you're typing.**
- **Call timer**, next to the connection.
- **Sounds in your voice**: soundboard sounds go out with your microphone, so people who turned their soundboard down hear them too. Off until you turn it on.
- **Focus mode** (F9): only the chat.
- A tray icon, starting with the computer, and a screen picker for sharing.

All of it is under the sliders button in the title bar.

### Not there yet

- Sharing the computer's sound on Linux.
- Showing the game you're playing.
- Push-to-talk while another window is in front.

## Privacy

- You sign in on Discord's own page. Crepuscolo's code never reads your password or login.
- Crepuscolo has no server and sends nothing anywhere.
- It *is* Discord's web app, so Discord collects what it collects in a browser. The native Crepuscolo doesn't call Discord's tracking addresses; this one doesn't stop them.
- Settings and login are in `~/.config/crepuscolo-desktop`, or `%APPDATA%\crepuscolo-desktop`.

## Build from source

Needs Node 22.12 or later.

```sh
npm ci && npx install-electron
npm start        # with your account
npm run demo     # on Linux: Discord's app on made-up servers, without an account
npm test
npm run pack     # packages in dist/, for the system you're on (on Windows it needs NSIS)
```

| | |
|---|---|
| `src/main.js` | the window, and what the page may do |
| `src/requests.js` | the typing notice and soundboard sounds, on their way out |
| `src/theme.js`, `src/page/theme.css` | the colours: Discord's own scales, dyed |
| `src/page/` | what runs beside Discord's page |
| `src/ui/` | Crepuscolo's own two pages |
| `tools/demo*.js` | the made-up Discord behind `npm run demo` |

## Licence

Free for noncommercial use, under the [PolyForm Noncommercial License](LICENSE). Parts come from
[Crepuscolo](https://github.com/crepuscolohh/crepuscolo), a modified version of
[RustCord](https://github.com/VRonGitHub/RustCord) by VRonGitHub, who has nothing to do with this.
Discord's name and artwork belong to Discord Inc.
