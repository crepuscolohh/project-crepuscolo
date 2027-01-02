<div align="center">

<img src="assets/icon.png" width="112" alt="Crepuscolo's logo">

# Crepuscolo Desktop

**The real Discord, after sunset. For Linux and Windows.**<br>
Discord's own app in a window of Crepuscolo's, with 151 plugins, themes and tools Discord doesn't have.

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
| Features | All that Discord's web app has, and 151 plugins | Its own version of Discord's features, and 60 plugins |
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

- **151 plugins**, each with its own switch and settings, and a search among them: [the whole list](#the-151-plugins).
- **Looks**: Crepuscolo's red, Discord's own themes, 24 gradients, themes made for BetterDiscord or Vencord (from a file or a link), your own CSS, letters that move as you type, chat only (F9).
- **Chats**: saved messages, quick replies, a chat saved to a file, the screen in the message box, silent messages, a moment to take a message back before it leaves, words to find on the page.
- **Calls**: volumes up to 200%, your microphone's too, noise and echo switches, hearing yourself, a log of who came and went, a push-to-talk key that works over other windows.
- **A soundboard everyone hears**: soundboard sounds go out with your microphone, as loud as you choose, so people who turned their soundboard down hear them too. Off until you turn it on, in the plugins under Voice.
- **Presence**: your own “Playing…” with pictures and buttons, and what your games say you're playing.
- **Accounts**: more of them to switch between, and logging in to yours with a token.
- **For the curious**: a log of the requests to Discord, memory and processor, Spotify above your name, a warning when you do what Discord takes for spam.
- A tray icon, starting with the computer, and a screen picker for sharing.

### Good to know

- Sharing the screen on Linux carries no computer sound: Chromium can't do it there.
- Better stream quality never goes over what Discord gives your account.
- On Wayland, the system may not let push-to-talk and the keys for calls see their key while another window is in front.
- Discord changes its app often. When it does, a plugin may stop working until Crepuscolo catches up; the others, and Discord itself, go on.

### The 151 plugins

● is on from the start. The others wait for you to turn them on, under Tools → Plugins.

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
| What you sent | Ctrl+Shift+↑ in the message box brings back the last things you sent, one by one; ↓ goes forward again. |
| Second thoughts | A message waits a few seconds before it really goes, with a button to take it back. |
| Ask before calling everyone | Asks before a message with @everyone, @here or a role that would notify many people. |
| Send with Ctrl+Enter | Enter starts a new line, Ctrl+Enter sends. |
| Quote the words you selected | Select words in a message and press Ctrl+Shift+Q, or right-click: they go in the box as a quote. |
| Pasted code in a block | Several lines of code you paste go in a code block with its language. Other text stays as it is. |
| Pasted tables that stay straight | Cells copied from a spreadsheet become a table with its columns lined up. |
| Marks around the selection | With words selected in the box, * _ \` ~ \| " ( [ go around them instead of taking their place. |
| Capitals with one key | Shift+F3 turns the selected words, or all of them, into Capitals, ALL CAPITALS and back. It also undoes a forgotten Caps Lock. |
| Sums in the box | Write 12*3= and press Tab: it becomes 12*3 = 36. |
| Symbols by name | \alpha and a space becomes α. Also \to → , \euro €, \infty ∞, \ne ≠, \check ✓ and many more. |
| Italian accents | citta’, e’ and perche’ are sent as città, è and perché. Un po’, va’ and di’ keep their apostrophe. |
| Links without a preview | The links you send don’t open their big preview under the message. |
| Answer from the keyboard | Ctrl+↑ and Ctrl+↓ in the message box choose which message you are answering. |
| Pictures that fit | Pictures too heavy to send are made lighter by themselves, instead of being refused. |
| Unfinished messages | A pencil in the lists marks the chats where you left something written and not sent. |
| One reaction, one click | Alt+click on a message puts your favourite reaction, or takes it back. |
| Highlighted words | Words you choose stand out in every message, as with a marker. |
| Colours you can see | Codes such as #ff8800 or rgb(255, 136, 0) are painted with their own colour. |
| Find on this page | Ctrl+Alt+F finds words among the messages already on the screen, at once, and jumps from one to the next. |
| Long messages closed | Very long messages show only their beginning. A click opens them. |
| Numbered lines of code | Code blocks have the number of each line. |
| Silences | When hours went by between two messages, it says how many. |
| Fewer service messages | Hides the lines Discord writes by itself: who joined, who boosted, what was pinned. |
| Miles and pounds | Right-click a message with measures to read them in yours. |
| Go to a day | From the tools: opens the chat at the day you choose, or at its very first message. |
| Notepad | From the tools: a page to write on, always at hand. It stays on this computer. |
| One sound at a time | Playing a video or a song pauses the one that was playing. |
| Speed of videos and audio | A button on videos and audio files plays them faster or slower. |
| Videos in a small window | A button on videos keeps them in a little window above everything, while you go on chatting. |
| Save all the files | Right-click a message with several files to save them all in a folder at once. |
| Large pictures under the mouse | Stay on a picture and it shows large, without a click. |
| Links in their own app | Spotify and Steam links open in their programs instead of the browser. |
| Times always there | Every message shows its time, not only the first of a group. |
| Your messages stand out | A light tint behind what you wrote, to find it at a glance. |
| People who matter | A notice whenever they write, in any server and even in muted channels. Right-click a person to choose them. |
| Fewer pings | Ten messages in a row make one sound, not ten. |
| Volume of Discord’s sounds | Notifications, joins and leaves softer than voices. Voices stay as they are. |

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
| Soundboard everyone hears | Soundboard sounds go out with your microphone, and loud, so people who turned their soundboard down hear them too. While you’re muted they go the usual way. |
| Join quietly | You join calls with the microphone off, and turn it on when you like. |
| Voice channels with two clicks | A voice channel is joined with a double click: no more calls by mistake. |
| Cough button | While you hold a key the microphone is off. Let it go and you are back. |
| After a call | When a call ends it tells how long it lasted and who was there. |
| Friends in voice | A notice when a friend joins a voice channel you can enter too. |
| When there’s room | Right-click a full voice channel to be told as soon as somebody leaves it. |
| How many in each channel | The number of people next to each voice channel, without counting faces. |
| Take a break | In a long call, a word now and then to stand up and stretch. |
| Keys from any program | Microphone, sound and hanging up with a key, also with a game in front. |
| Busy while you talk | In a call you are set to Do Not Disturb, and back to what you were when it ends. |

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
| Discreet notifications | Notifications say that there is a message, not what is in it. |
| Quiet hours | No notifications and no sounds between two times of the day. Calls still ring. |
| Blurred when you look away | When you go to another program the chats blur, so nobody reads them over your shoulder. |
| Names blurred | Blurs names and faces, for screenshots you want to share. From the tools. |
| Files that can run ● | Asks before downloading a file that can run on your computer, such as .exe, .bat or .apk. |
| Links that lie ● | Stops you when a link says one site and goes to another, or imitates a famous one. |
| Photos without the place | Takes the place, the date and the camera out of the photos you send. The picture stays the same. |
| New accounts | Marks who writes from an account made a few days ago: it’s often who sends scams. |

**Servers**

| Plugin | What it does |
| --- | --- |
| One folder at a time | Opening a folder of servers closes the others. |
| Mark all as read ● | Every unread mark gone with one click, from the tools. |
| Hidden channels | The channels you can’t enter, with a lock. You see that they exist, not what is written there. |
| Server info ● | “Server info” in the server’s menu: ID, age, channels, roles and boosts. |
| Member count ● | How many are online and how many there are, above the member list. |
| Tabs | Keeps the chats you use most in a row above the messages, as in a browser. |
| Back and forward ● | Alt+← and Alt+→, or the side buttons of the mouse, move between the chats you opened. |
| How many you haven’t read | The number of unread messages next to each channel. |
| Who is typing, in the list | Dots next to the channels where somebody is typing. |
| Notes on channels and servers | Right-click a channel or a server to write a note only you see. It stays on this computer. |
| New servers, quiet from the start | As soon as you join a server its notifications are set the way you like. |
| Channels only | Takes events, boosts and the server guide off the top of the channel list. |
| Friends only | Takes Nitro, the shop and quests off your private chats. |
| Plain channel names | 「🔥」general-chat becomes General chat. Only on your screen. |
| Your roles | A notice when a server gives you a role or takes one away. |
| Who runs the server | “Owner”, “Admin” or “Mod” next to the names in chat. |
| What they may do | Right-click a person in a server to see their permissions in this channel, and which role gives them. |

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
| Names of your own | Right-click a person to call them as you like, everywhere. Only you see it. |
| What time is it for them | Right-click a person to say where they live: their profile shows their time. |
| Phone or computer | Next to names, a sign for who is on a phone, a computer or a browser. |
| Pictures in full | Right-click a person or a server to see its picture large, and save it. |
| Friends who change name | Tells you what a friend was called before, so you don’t lose them. |
| When they come online | A notice when the people you chose come online. Right-click a person to choose them. |
| Without ornaments | Takes off what people buy to decorate names and faces. |
| Shape of the faces | Avatars with softer corners, or square, instead of round. |
| Your own font | Discord written with a font of your computer. |
| Narrower chat | On a wide screen messages don’t run from one edge to the other. |
| Size of emoji | Emoji as big or small as you like. |
| Smaller pictures | Pictures and videos in chat take less room. A click still opens them whole. |
| A picture behind everything | Your own picture as Discord’s background. |
| Another colour | Crepuscolo’s theme in another colour than red. |
| Thin scrollbars | Thinner bars, or none: the wheel still works. |
| Messages that glide in | New messages arrive with a short movement instead of jumping in. |
| Bubbles | Messages in bubbles, yours in Crepuscolo’s colour, as on a phone. |

**For the curious**

| Plugin | What it does |
| --- | --- |
| Log in with a token ● | Enter one of your accounts with its token, and see whose it is and since when before anything is sent. |
| View the source | A message exactly as it was written, with its data. |
| Copy IDs | The IDs of the author, the message and the channel in the message menu. |
| Export a chat ● | Saves the messages you have loaded as Markdown, a web page or JSON. |
| Dice, coins and choices | Send /roll 2d6, /flip or /choose pizza, sushi and Crepuscolo writes how it went. |
| Numbers of a chat | From the tools: who writes most, when, and with which emoji, in the messages you have loaded. |
| Links and files of a chat | From the tools: everything that was linked or attached, in one list. |
| Keys for your tools | Ctrl+Alt+1 to 9 press the tools with a star, in their order. |
| Time on Discord | How long you used it each day. It stays on this computer. From the tools. |

</details>

## Privacy

- You sign in on Discord's own page. Crepuscolo never reads your password.
- It touches a login token only when you ask it to: to log in with one, to go to another of your accounts, or to copy your own (you have to allow that first). It goes to Discord and nowhere else, and Crepuscolo never writes it down.
- Crepuscolo has no server and collects nothing. Besides Discord, it talks to the site of a theme or background picture you add, to Spotify if you turn its player on, and to a news address if you set one.
- Deleted and edited messages, the voice log and the request log are kept in memory, and gone when you close it.
- Saved messages, notes, the notepad, the minutes you spend here and settings stay on this computer, in `~/.config/crepuscolo-desktop` or `%APPDATA%\crepuscolo-desktop`, as plain text. Discord's login is there too.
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
