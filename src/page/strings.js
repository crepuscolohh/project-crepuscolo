// Crepuscolo's own words, in Discord's language when it is Italian.
(function (share) {
  'use strict';
  const EN = {
    open: 'Open Crepuscolo', mute: 'Mute or unmute', deafen: 'Deafen or undeafen', settings: 'Crepuscolo settings', quit: 'Quit Crepuscolo',
    minimize: 'Minimize', maximize: 'Maximize', restore: 'Restore', close: 'Close',
    cut: 'Cut', copy: 'Copy', paste: 'Paste', addWord: 'Add to dictionary', noSuggestions: 'No suggestions',
    share: 'Share your screen', screens: 'Screens', windows: 'Windows', shareSound: "Share the computer's sound", shareButton: 'Share', cancel: 'Cancel',
    offline: 'Discord can’t be reached', offlineAbout: 'Check your connection. Crepuscolo tries again by itself.', again: 'Try again',
  };
  const IT = {
    open: 'Apri Crepuscolo', mute: 'Attiva o disattiva il microfono', deafen: 'Attiva o disattiva l’audio', settings: 'Impostazioni di Crepuscolo', quit: 'Esci da Crepuscolo',
    minimize: 'Riduci a icona', maximize: 'Ingrandisci', restore: 'Ripristina', close: 'Chiudi',
    cut: 'Taglia', copy: 'Copia', paste: 'Incolla', addWord: 'Aggiungi al dizionario', noSuggestions: 'Nessun suggerimento',
    share: 'Condividi lo schermo', screens: 'Schermi', windows: 'Finestre', shareSound: 'Condividi l’audio del computer', shareButton: 'Condividi', cancel: 'Annulla',
    offline: 'Discord non si raggiunge', offlineAbout: 'Controlla la connessione. Crepuscolo riprova da solo.', again: 'Riprova',
  };
  share.t = locale => (/^it\b/i.test(locale || '') ? IT : EN);
  if (typeof module !== 'undefined') module.exports = { t: share.t, EN, IT };
})(globalThis.crepuscolo ??= {});
