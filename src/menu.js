// The right-click menu where you write: spelling and the clipboard. Everywhere
// else Discord draws its own.
'use strict';

const { Menu } = require('electron');
const { t } = require('./page/strings');

function contextMenu(page) {
  page.on('context-menu', (_, at) => {
    const say = t(at.spellcheckLanguage || require('electron').app.getLocale());
    const items = [];
    if (at.misspelledWord) {
      for (const word of at.dictionarySuggestions.slice(0, 5)) items.push({ label: word, click: () => page.replaceMisspelling(word) });
      if (items.length === 0) items.push({ label: say.noSuggestions, enabled: false });
      items.push({ label: say.addWord, click: () => page.session.addWordToSpellCheckerDictionary(at.misspelledWord) });
    } else if (!at.isEditable || at.formControlType !== 'none' && !/text|search|password|email|url|area/.test(at.formControlType)) {
      return;
    }
    const { canCut, canCopy, canPaste } = at.editFlags;
    if (at.isEditable) {
      if (items.length) items.push({ type: 'separator' });
      items.push(
        { label: say.cut, click: () => page.cut(), enabled: canCut },
        { label: say.copy, click: () => page.copy(), enabled: canCopy },
        { label: say.paste, click: () => page.paste(), enabled: canPaste },
      );
    }
    if (items.length) Menu.buildFromTemplate(items).popup();
  });
}

module.exports = { contextMenu };
