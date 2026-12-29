// Quick replies: ";name" becomes a whole text.
(function (share) {
  'use strict';

  /** What to put in place of the end of `before` (the text up to the caret), or null. */
  share.expand = (before, snippets) => {
    const typed = /(?:^|\s);([\p{L}\p{N}_-]{1,32})$/u.exec(before);
    const found = typed && snippets.find(s => s.name === typed[1].toLowerCase());
    return found ? { erase: typed[1].length + 1, text: found.text } : null;
  };

  if (typeof module !== 'undefined') module.exports = { expand: share.expand };
})(globalThis.crepuscolo ??= {});
