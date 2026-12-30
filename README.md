<div align="center">

<img src="assets/icon.png" width="112" alt="Crepuscolo's logo">

# Crepuscolo Desktop

**The real Discord, after sunset. For Linux and Windows.**<br>
Discord's own app in a window of Crepuscolo's, with sixty plugins, themes and tools Discord doesn't have.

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
| Features | All that Discord's web app has, and 60 plugins | Its own version of Discord's features, and 60 plugins |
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

<img src="docs/tools.png" width="900" alt="Crepuscolo's tools menu, open over a chat: switches on the left, actions on the right">

Everything is under the sliders button in the title bar. A star keeps a tool in the bar.

- **Sixty plugins**, each with its own switch and settings: [the whole list](#the-sixty-plugins).
- **Looks**: Crepuscolo's red, Discord's own themes, 24 gradients, themes made for BetterDiscord or Vencord (from a file or a link), your own CSS, letters that move as you type, chat only (F9).
- **Chats**: saved messages, quick replies, a chat saved to a file, the screen in the message box, silent messages.
- **Calls**: volumes up to 200%, your microphone's too, noise and echo switches, hearing yourself, a log of who came and went, a push-to-talk key that works over other windows.
- **Sounds in your voice**: soundboard sounds go out with your microphone, so people who turned their soundboard down hear them too. Off until you turn it on.
- **Presence**: your own “Playing…” with pictures and buttons, and what your games say you're playing.
- **Accounts**: more of them to switch between, and logging in to yours with a token.
- **For the curious**: a log of the requests to Discord, memory and processor, Spotify above your name, a warning when you do what Discord takes for spam.
- A tray icon, starting with the computer, and a screen picker for sharing.

### Good to know

- Sharing the screen on Linux carries no computer sound: Chromium can't do it there.
- Better stream quality never goes over what Discord gives your account.
- On Wayland, the system may not let push-to-talk see its key while another window is in front.
- Discord changes its app often. When it does, a plugin may stop working until Crepuscolo catches up; the others, and Discord itself, go on.

### The sixty plugins

● is on from the start.

<details>
<summary>Show them all</summary>

**Chat**

| Plugin | What it does |
| --- | --- |
| Message logger ● | Deleted messages stay where they were, in red, and edited ones keep their earlier versions. Only what you saw while Crepuscolo was open. |
| Message selection ● | Ctrl+Shift+click picks messages, Ctrl+C copies them together, Esc lets them go. |
| Replies without a ping | Replies start with “@” off: the person isn’t pinged unless you turn it on. |
| Replace text | Changes words in your messages before they are sent, by your rules. |
| Corrections | Fixes common slips and turns ->, -- and … into proper signs, outside code. |
| Capital letters | Your messages start with a capital letter. Links, commands and code stay as they are. |
| Social links that show | Changes X, Instagram, TikTok, Reddit and Bluesky links to sites whose preview works in Discord. |
| Close code blocks | A \`\`\` you forgot to close is closed for you. |
| Times for everyone | Turns @now, “in 30m”, 18:30 and 2026-12-31 20:00 into times that each person sees in their own time zone. |
| Split long messages | Text over the limit goes out as several messages, without breaking code blocks. |
| Quick commands | /shrug /tableflip /unflip /lenny /disapprove /me /spoiler /reverse /clap /vapor /mock in front of a message. |
| Everything as a spoiler | Hides every message you send behind \|\|spoilers\|\|. |
| Silent messages | A bell in the message box: while it’s crossed out, your messages make no notification. |
| Character counter | How many characters you wrote, in the message box. |
| Fuller message times | Seconds, dates and how long ago, next to each message. |
| Message box buttons ● | The buttons you want in the message box. Turned off, only + and emoji are left. |
| Readable text | Takes the piles of accents that spill over other lines out of messages. |
| Watched words | A notice when one of your words is written in any chat. |
| Click on messages | Double-click to edit or reply, Backspace and click to delete. |
| Copy as a quote | “Copy quote” and “Copy links” in the message menu. |
| Translate | “Translate” in the message menu opens the translator in your browser. |
| Search an image | “Search this image” in the menu of messages with a picture. |
| Quick replies ● | Write ;name and a space to get the whole text. |
| Screenshot to chat ● | Takes a picture of the screen and puts it in the message box. It’s sent only when you press Enter. |
| Text styles | Your messages in another style. Links, mentions and code stay as they are. |

**Voice**

| Plugin | What it does |
| --- | --- |
| Fake deafen | Others see you muted and deafened; you still hear and speak. |
| Call timer ● | How long you've been in the call, next to the connection. |
| Voice log ● | Who joined, left or moved while Crepuscolo was open. |
| Voice notices | A notice with the name when someone joins, leaves or streams in your call. |
| Moved or disconnected | A notice when somebody moves you or your call ends by itself. |
| Follow a person in voice | When this person joins or changes voice channel, you go there too, if you may. |
| Mute when away | After some minutes without mouse or keyboard, in a call. |
| Stream quality ● | The quality your streams start with, as far as your account allows, and what is really going out. |
| Quick audio ● | Volumes, noise suppression, echo and push to talk in one panel, from the tools. |

**Privacy**

| Plugin | What it does |
| --- | --- |
| Clean links ● | Takes what tracks who opens them (utm_…, fbclid, si…) out of the links you paste and send. |
| Hide that you're typing | Others don't see it. You still see when they type. |
| Nothing from blocked people | Their messages disappear, without the “blocked message” line. |
| Anonymous file names | The files you send get another name; the kind of file stays. |
| Links without the warning | Opens links to the sites you trust without “Leaving Discord”. |
| Hide direct messages | Takes the list of your private chats off the screen. |
| Cover sensitive pictures | Pictures and videos in age-restricted channels show only when you click. |
| Who left | A notice when a friend removes you or a server disappears from your list. |
| Spam filter | Hides messages with the phrases of scams, or a letter held down. |

**Servers**

| Plugin | What it does |
| --- | --- |
| One folder at a time | Opening a folder of servers closes the others. |
| Mark all as read ● | Every unread mark gone with one click, from the tools. |
| Hidden channels | The channels you can’t enter, with a lock. You see that they exist, not what is written there. |
| Server info ● | “Server info” in the server’s menu: ID, age, channels, roles and boosts. |
| Member count ● | How many are online and how many there are, above the member list. |

**Look and profiles**

| Plugin | What it does |
| --- | --- |
| Tools button ● | All of Crepuscolo’s tools in one menu at the top right. A star keeps a tool in the bar. |
| More accounts ● | Discord keeps 5 accounts to switch between. This keeps more. |
| Role colours everywhere | Names keep their role’s colour in replies and in “is typing…”. |
| Real usernames | The @username next to the nickname, in chat. |
| More in profiles ● | When the account was made, and buttons to copy its avatar and banner. |
| Custom presence ● | What you are doing, in your own words, under your name. Written in the tools. |
| Focus mode ● | Only the chat. F9 or Ctrl+Shift+F turns it on and off. |
| Private notes ● | Notes about people that stay on this computer. Discord never gets them. |

**For the curious**

| Plugin | What it does |
| --- | --- |
| Log in with a token ● | Enter one of your accounts with its token, and see whose it is and since when before anything is sent. |
| View the source | A message exactly as it was written, with its data. |
| Copy IDs | The IDs of the author, the message and the channel in the message menu. |
| Export a chat ● | Saves the messages you have loaded as Markdown, a web page or JSON. |

</details>

## Privacy

- You sign in on Discord's own page. Crepuscolo never reads your password.
- It touches a login token only when you ask it to: to log in with one, to go to another of your accounts, or to copy your own (you have to allow that first). It goes to Discord and nowhere else, and Crepuscolo never writes it down.
- Crepuscolo has no server and collects nothing. Besides Discord, it talks to the site of a theme you add, to Spotify if you turn its player on, and to a news address if you set one.
- Deleted and edited messages, the voice log and the request log are kept in memory, and gone when you close it.
- Saved messages, notes and settings stay on this computer, in `~/.config/crepuscolo-desktop` or `%APPDATA%\crepuscolo-desktop`, as plain text. Discord's login is there too.
- It *is* Discord's web app, so Discord collects what it collects in a browser. The native Crepuscolo doesn't call Discord's tracking addresses; this one doesn't stop them.

## Build from source

Needs Node 22.12 or later.

```sh
npm ci && npx install-electron
npm start        # with your account
npm run demo     # on Linux: Discord's app on made-up servers, without an account
npm test
npm run pack     # packages in dist/, for the system you're on (on Windows it needs NSIS)
```

With `CREPUSCOLO_ADMIN_ID` set to an account's ID, `npm run pack` makes a build where that account also has the admin console.

| | |
|---|---|
| `src/main.js` | the window, and what the page may do |
| `src/requests.js` | the typing notice and soundboard sounds, on their way out |
| `src/theme.js`, `src/page/theme.css` | the colours: Discord's own scales, dyed |
| `src/page/` | what runs beside Discord's page |
| `src/mod/` | what runs inside it: the plugins, the tools and their windows |
| `src/ask.js`, `src/themes.js`, `src/games.js`, `src/talk.js` | what the page may ask for: files, themes, games, the push-to-talk key |
| `src/ui/` | Crepuscolo's own two pages |
| `tools/demo*.js` | the made-up Discord behind `npm run demo` |

## Licence

Free for noncommercial use, under the [PolyForm Noncommercial License](LICENSE). Parts come from
[Crepuscolo](https://github.com/crepuscolohh/crepuscolo), a modified version of
[RustCord](https://github.com/VRonGitHub/RustCord) by VRonGitHub, who has nothing to do with this.
Discord's name and artwork belong to Discord Inc.
