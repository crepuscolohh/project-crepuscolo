// Discord writes how much there is to read in the page's title:
// "(3) Discord | #general" is three mentions, "• Discord" something unread.
'use strict';

function unread(title) {
  const mentions = /^\((\d+)\+?\)/.exec(title);
  if (mentions) return { mentions: Number(mentions[1]), any: true };
  return { mentions: 0, any: /^[•●]/.test(title) };
}

module.exports = { unread };
