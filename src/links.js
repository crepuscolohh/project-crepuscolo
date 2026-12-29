// Which addresses belong in Crepuscolo's window and which go to the browser.
'use strict';

const HOME = 'https://discord.com/app';
const HOSTS = new Set(['discord.com', 'ptb.discord.com', 'canary.discord.com']);

// The parts of discord.com that are the app itself. The rest (blog, support,
// developer portal) is a website like any other.
const APP_PATHS = /^\/(app|login|register|channels|invite|gifts|template|verify|reset|authorize-ip|disable-account|guild-discovery|shop|quests|popout|oauth2|connections|activities|settings|library|store|users|report|safety|age-verification|account-standing|quest-home|discovery|message-requests|servers|events|handoff|login\/handoff|ra)(\/|$)/;

// What the system may be asked to open. Anything else a page asks for is dropped:
// a scheme can start any program on the computer.
const OUTSIDE = new Set(['https:', 'http:', 'mailto:', 'spotify:', 'steam:']);

function parse(url) {
  try { return new URL(url); } catch { return null; }
}

/** One of Discord's own origins: the only pages that may use the microphone, notify... */
function isDiscord(url) {
  const u = parse(url);
  return u !== null && u.protocol === 'https:' && u.port === '' && HOSTS.has(u.hostname);
}

/** A page of the app, to show in the window. */
function isApp(url) {
  return isDiscord(url) && APP_PATHS.test(parse(url).pathname);
}

/** The small windows Discord opens for a call, a stream or an activity. */
function isPopout(url, name) {
  return (url === '' || url === 'about:blank' || (isDiscord(url) && parse(url).pathname === '/popout'))
    && /^DISCORD_/i.test(name || '');
}

function mayOpenOutside(url) {
  const u = parse(url);
  return u !== null && OUTSIDE.has(u.protocol);
}

module.exports = { HOME, isDiscord, isApp, isPopout, mayOpenOutside };
