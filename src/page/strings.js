// Crepuscolo's own words, in Discord's language when it is Italian.
(function (share) {
  'use strict';

  const EN = {
    open: 'Open Crepuscolo', mute: 'Mute or unmute', deafen: 'Deafen or undeafen', settings: 'Crepuscolo settings', quit: 'Quit Crepuscolo',
    minimize: 'Minimize', maximize: 'Maximize', restore: 'Restore', close: 'Close',
    cut: 'Cut', copy: 'Copy', paste: 'Paste', addWord: 'Add to dictionary', noSuggestions: 'No suggestions',
    share: 'Share your screen', screens: 'Screens', windows: 'Windows', shareSound: "Share the computer's sound", shareButton: 'Share', cancel: 'Cancel',
    theme: "Crepuscolo's colours", themeAbout: "Red instead of blue, on Discord's dark themes.",
    cleanLinks: 'Clean links', cleanLinksAbout: 'Links you paste lose the part that tracks who opens them.',
    hideTyping: "Hide that you're typing", hideTypingAbout: "Others don't see it. You still see when they type.",
    callTimer: 'Call timer', callTimerAbout: "How long you've been in the call, next to the connection.",
    soundsInVoice: 'Play sounds in my voice', soundsInVoiceAbout: "Soundboard sounds go out with your microphone, so people who turned their soundboard down hear them too. While you're muted they go the usual way.",
    snippets: 'Quick replies', snippetsAbout: 'Write ;name and a space to get the whole text.', snippetName: 'name', snippetText: 'text', addSnippet: 'Add', removeSnippet: 'Remove',
    closeToTray: 'Keep running when closed', closeToTrayAbout: 'Closing the window leaves Crepuscolo in the notification area.',
    startHidden: 'Start hidden', startHiddenAbout: 'Open in the notification area, without the window.',
    autostart: 'Start with the computer', autostartAbout: 'Open Crepuscolo when you log in.',
    focus: 'Focus mode', focusAbout: 'Only the chat. F9 turns it on and off.',
    look: 'Look', chat: 'Chat', calls: 'Calls', window: 'Window', version: 'Version',
    offline: 'Discord can’t be reached', offlineAbout: 'Check your connection. Crepuscolo tries again by itself.', again: 'Try again',
  };
  const IT = {
    open: 'Apri Crepuscolo', mute: 'Attiva o disattiva il microfono', deafen: 'Attiva o disattiva l’audio', settings: 'Impostazioni di Crepuscolo', quit: 'Esci da Crepuscolo',
    minimize: 'Riduci a icona', maximize: 'Ingrandisci', restore: 'Ripristina', close: 'Chiudi',
    cut: 'Taglia', copy: 'Copia', paste: 'Incolla', addWord: 'Aggiungi al dizionario', noSuggestions: 'Nessun suggerimento',
    share: 'Condividi lo schermo', screens: 'Schermi', windows: 'Finestre', shareSound: 'Condividi l’audio del computer', shareButton: 'Condividi', cancel: 'Annulla',
    theme: 'Colori di Crepuscolo', themeAbout: 'Rosso al posto del blu, sui temi scuri di Discord.',
    cleanLinks: 'Link puliti', cleanLinksAbout: 'I link che incolli perdono la parte che traccia chi li apre.',
    hideTyping: 'Nascondi che stai scrivendo', hideTypingAbout: 'Gli altri non lo vedono. Tu continui a vedere quando scrivono loro.',
    callTimer: 'Durata della chiamata', callTimerAbout: 'Da quanto sei in chiamata, accanto alla connessione.',
    soundsInVoice: 'Suoni nella mia voce', soundsInVoiceAbout: 'I suoni della soundboard escono dal tuo microfono, così li sente anche chi ha abbassato la soundboard. Se sei mutato passano dalla via normale.',
    snippets: 'Risposte rapide', snippetsAbout: 'Scrivi ;nome e uno spazio per avere tutto il testo.', snippetName: 'nome', snippetText: 'testo', addSnippet: 'Aggiungi', removeSnippet: 'Togli',
    closeToTray: 'Resta aperto quando chiudi', closeToTrayAbout: 'Chiudendo la finestra, Crepuscolo resta nell’area di notifica.',
    startHidden: 'Avvia nascosto', startHiddenAbout: 'Si apre nell’area di notifica, senza la finestra.',
    autostart: 'Avvia con il computer', autostartAbout: 'Apre Crepuscolo quando accedi.',
    focus: 'Modalità focus', focusAbout: 'Solo la chat. Si accende e si spegne con F9.',
    look: 'Aspetto', chat: 'Chat', calls: 'Chiamate', window: 'Finestra', version: 'Versione',
    offline: 'Discord non si raggiunge', offlineAbout: 'Controlla la connessione. Crepuscolo riprova da solo.', again: 'Riprova',
  };

  share.t = locale => (/^it\b/i.test(locale || '') ? IT : EN);
  if (typeof module !== 'undefined') module.exports = { t: share.t, EN, IT };
})(globalThis.crepuscolo ??= {});
