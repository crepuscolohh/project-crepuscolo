// The sixty plugins: what they are called, what they do and what can be chosen in them.
// Same names, settings and starting values as the native Crepuscolo's (crates/rencord).
// Messages being sent go through them in this order.
(function (share) {
  'use strict';

  const two = (en, it) => ({ en, it: it ?? en });
  const yes = (key, value, en, it, enAbout, itAbout) => ({ key, kind: 'yes', value, name: two(en, it), about: two(enAbout ?? '', itAbout ?? '') });
  const number = (key, value, min, max, en, it, enAbout, itAbout) => ({ key, kind: 'number', value, min, max, name: two(en, it), about: two(enAbout ?? '', itAbout ?? '') });
  const text = (key, value, en, it, enAbout, itAbout, hint = '') => ({ key, kind: 'text', value, hint, name: two(en, it), about: two(enAbout ?? '', itAbout ?? '') });
  const lines = (...a) => ({ ...text(...a), kind: 'lines' });
  const choice = (key, value, options, en, it, enAbout, itAbout) => ({ key, kind: 'choice', value, options: options.map(([v, e, i]) => [v, two(e, i)]), name: two(en, it), about: two(enAbout ?? '', itAbout ?? '') });
  const plugin = (id, area, on, en, it, enAbout, itAbout, ...settings) => ({ id, area, on, name: two(en, it), about: two(enAbout, itAbout), settings });
  const channels = (en, it, enAbout, itAbout) => text('ignoreChannels', '', en, it, enAbout, itAbout, '123456789012345678, …');

  const AREAS = [
    ['chat', two('Chat', 'Chat')], ['voice', two('Voice', 'Voce')], ['privacy', two('Privacy', 'Privacy')],
    ['servers', two('Servers', 'Server')], ['profiles', two('Look and profiles', 'Aspetto e profili')], ['tools', two('For the curious', 'Per curiosi')],
  ];

  const PLUGINS = [
    plugin('MessageLogger', 'chat', true, 'Message logger', 'Registro messaggi', 'Deleted messages stay where they were, in red, and edited ones keep their earlier versions. Only what you saw while Crepuscolo was open.', 'I messaggi cancellati restano al loro posto, in rosso, e quelli modificati tengono le versioni di prima. Solo ciò che hai visto con Crepuscolo aperto.',
      choice('deleteStyle', 'text', [['text', 'Red text', 'Testo rosso'], ['overlay', 'Red background', 'Sfondo rosso']], 'Deleted messages', 'Messaggi cancellati'),
      yes('logDeletes', true, 'Keep deleted messages', 'Tieni i messaggi cancellati'),
      yes('logEdits', true, 'Keep the earlier versions', 'Tieni le versioni di prima'),
      yes('inlineEdits', true, 'Show them above the message', 'Mostrale sopra il messaggio', 'When off, they appear with the mouse on “(edited)”.', 'Se spento, appaiono col mouse su «(modificato)».'),
      yes('ignoreBots', false, 'Leave out bots', 'Escludi i bot'),
      yes('ignoreSelf', false, 'Leave out your own', 'Escludi i tuoi'),
      text('ignoreUsers', '', 'People left out', 'Persone escluse', 'Their IDs, separated by commas.', 'I loro ID, separati da virgole.', '123456789012345678, …'),
      channels('Channels left out', 'Canali esclusi', 'Their IDs, separated by commas.', 'I loro ID, separati da virgole.'),
      text('ignoreGuilds', '', 'Servers left out', 'Server esclusi', 'Their IDs, separated by commas.', 'I loro ID, separati da virgole.')),
    plugin('ClearURLs', 'privacy', true, 'Clean links', 'Link puliti', 'Takes what tracks who opens them (utm_…, fbclid, si…) out of the links you paste and send.', 'Toglie dai link che incolli e invii la parte che traccia chi li apre (utm_…, fbclid, si…).',
      yes('cleanEdits', true, 'Also when you edit', 'Anche quando modifichi'),
      lines('customRules', '', 'Your own rules', 'Regole tue', 'One a line: param, param@site.com, prefix_* or param@site.* for any ending.', 'Una per riga: parametro, parametro@sito.it, prefisso_* o parametro@sito.* per ogni dominio.', 'ref@example.com')),
    plugin('MessageSelect', 'chat', true, 'Message selection', 'Selezione dei messaggi', 'Ctrl+Shift+click picks messages, Ctrl+C copies them together, Esc lets them go.', 'Ctrl+Maiusc+clic sceglie i messaggi, Ctrl+C li copia insieme, Esc li lascia.',
      yes('authors', true, 'Copy who wrote them too', 'Copia anche chi li ha scritti')),
    plugin('SilentTyping', 'privacy', false, "Hide that you're typing", 'Nascondi che stai scrivendo', "Others don't see it. You still see when they type.", 'Gli altri non lo vedono. Tu continui a vedere quando scrivono loro.',
      channels('Channels where it shows', 'Canali dove si vede', 'Their IDs, separated by commas.', 'I loro ID, separati da virgole.')),
    plugin('NoReplyMention', 'chat', false, 'Replies without a ping', 'Risposte senza notifica', 'Replies start with “@” off: the person isn’t pinged unless you turn it on.', 'Le risposte partono con «@» spento: la persona non riceve la notifica, a meno che tu non lo accenda.',
      channels('Channels left out', 'Canali esclusi', 'Their IDs, separated by commas.', 'I loro ID, separati da virgole.')),
    plugin('TextReplace', 'chat', false, 'Replace text', 'Sostituisci testo', 'Changes words in your messages before they are sent, by your rules.', 'Cambia le parole nei tuoi messaggi prima dell’invio, con le tue regole.',
      lines('rules', '', 'Rules', 'Regole', 'One a line: find => replace. Lines that start with // are left out.', 'Una per riga: trova => sostituisci. Le righe che iniziano con // non contano.', 'brb => be right back'),
      yes('applyOnEdit', false, 'Also when you edit', 'Anche quando modifichi')),
    plugin('CustomTopBar', 'profiles', true, 'Tools button', 'Pulsante Strumenti', 'All of Crepuscolo’s tools in one menu at the top right. A star keeps a tool in the bar.', 'Tutti gli strumenti di Crepuscolo in un menu in alto a destra. Una stella ne tiene uno nella barra.'),
    plugin('TokenLogin', 'tools', true, 'Log in with a token', 'Accesso con token', 'Enter one of your accounts with its token, and see whose it is and since when before anything is sent.', 'Entra in un tuo account con il suo token e vedi di chi è e da quando prima che parta qualcosa.',
      yes('rememberByDefault', true, 'Keep it among your accounts', 'Tienilo tra i tuoi account', 'Discord keeps it in “Switch accounts”.', 'Lo conserva Discord, in «Cambia account».'),
      yes('allowCopyActiveToken', false, 'Allow copying your own token', 'Permetti di copiare il tuo token', 'Whoever has it is in your account. Never while streamer mode is on.', 'Chi ce l’ha è dentro al tuo account. Mai con la modalità streamer accesa.')),
    plugin('MoreAccounts', 'profiles', true, 'More accounts', 'Più account', 'Discord keeps 5 accounts to switch between. This keeps more.', 'Discord tiene 5 account tra cui passare. Così ne tiene di più.',
      number('maxAccounts', 25, 5, 50, 'How many', 'Quanti')),
    plugin('FakeDeafen', 'voice', false, 'Fake deafen', 'Audio finto spento', 'Others see you muted and deafened; you still hear and speak.', 'Gli altri ti vedono con microfono e audio spenti; tu continui a sentire e parlare.',
      yes('active', false, 'On now', 'Acceso adesso'),
      yes('fakeMute', true, 'Show the microphone off', 'Mostra il microfono spento'),
      yes('fakeDeafen', true, 'Show the sound off', 'Mostra l’audio spento'),
      channels('Voice channels left out', 'Canali vocali esclusi', 'Your real state shows there. IDs separated by commas.', 'Lì si vede il tuo stato vero. ID separati da virgole.')),
    plugin('CallTimer', 'voice', true, 'Call timer', 'Durata della chiamata', "How long you've been in the call, next to the connection.", 'Da quanto sei in chiamata, accanto alla connessione.',
      choice('format', 'stopwatch', [['stopwatch', 'Stopwatch (01:23:45)', 'Cronometro (01:23:45)'], ['human', 'In words (1h 23m 45s)', 'A parole (1h 23m 45s)']], 'Shown as', 'Come si vede')),
    plugin('VoiceLogs', 'voice', true, 'Voice log', 'Registro vocale', 'Who joined, left or moved while Crepuscolo was open.', 'Chi è entrato, uscito o si è spostato mentre Crepuscolo era aperto.',
      number('maxEntries', 200, 20, 2000, 'Lines kept', 'Righe conservate'),
      yes('logAllServers', false, 'In every server', 'In tutti i server', 'When off, only your own call.', 'Se spento, solo la tua chiamata.')),
    plugin('VoiceEvents', 'voice', false, 'Voice notices', 'Avvisi vocali', 'A notice with the name when someone joins, leaves or streams in your call.', 'Un avviso col nome quando qualcuno entra, esce o trasmette nella tua chiamata.',
      yes('notifyJoin', true, 'Someone joins', 'Qualcuno entra'), yes('notifyLeave', true, 'Someone leaves', 'Qualcuno esce'), yes('notifyStream', true, 'Someone starts or stops streaming', 'Qualcuno inizia o smette di trasmettere')),
    plugin('VoiceDisconnectAlert', 'voice', false, 'Moved or disconnected', 'Spostato o disconnesso', 'A notice when somebody moves you or your call ends by itself.', 'Un avviso quando qualcuno ti sposta o la chiamata cade da sola.',
      yes('notifyOnMove', true, 'When you are moved', 'Quando ti spostano'), yes('notifyOnDisconnect', true, 'When you are disconnected', 'Quando vieni disconnesso')),
    plugin('FollowVoiceUser', 'voice', false, 'Follow a person in voice', 'Segui una persona in vocale', 'When this person joins or changes voice channel, you go there too, if you may.', 'Quando questa persona entra o cambia canale vocale, ci vai anche tu, se puoi.',
      text('targetUserId', '', 'Person', 'Persona', 'Their ID. Right-click a message of theirs, then “Copy author ID”.', 'Il suo ID. Clic destro su un suo messaggio, poi «Copia ID autore».', '123456789012345678'),
      yes('onlyWhenInVoice', true, "Only while you're in a call", 'Solo se sei già in chiamata')),
    plugin('AutoIdleMute', 'voice', false, 'Mute when away', 'Muto quando non ci sei', 'After some minutes without mouse or keyboard, in a call.', 'Dopo qualche minuto senza mouse né tastiera, in chiamata.',
      number('idleMinutes', 10, 1, 120, 'Minutes', 'Minuti'),
      choice('idleAction', 'mute', [['mute', 'Mute the microphone', 'Spegni il microfono'], ['deafen', 'Mute and deafen', 'Spegni microfono e audio'], ['fake_deafen', 'Turn on fake deafen', 'Accendi l’audio finto spento']], 'What to do', 'Cosa fare')),
    plugin('AutoCorrect', 'chat', false, 'Corrections', 'Correzioni', 'Fixes common slips and turns ->, -- and … into proper signs, outside code.', 'Corregge gli errori comuni e trasforma ->, -- e ... nei segni giusti, fuori dal codice.',
      yes('smartTypography', true, 'Proper signs', 'Segni tipografici', '-> becomes →, -- becomes —, ... becomes …', '-> diventa →, -- diventa —, ... diventa …'),
      yes('commonTypos', true, 'Common slips', 'Errori comuni', 'teh becomes the, perche’ becomes perché.', 'perche’ diventa perché, piu’ diventa più.')),
    plugin('AutoCapitalize', 'chat', false, 'Capital letters', 'Maiuscole', 'Your messages start with a capital letter. Links, commands and code stay as they are.', 'I tuoi messaggi iniziano con la maiuscola. Link, comandi e codice restano come sono.',
      yes('capitalizeSentences', true, 'After . ! ? too', 'Anche dopo . ! ?')),
    plugin('FixSocialEmbeds', 'chat', false, 'Social links that show', 'Link social che si vedono', 'Changes X, Instagram, TikTok, Reddit and Bluesky links to sites whose preview works in Discord.', 'Cambia i link di X, Instagram, TikTok, Reddit e Bluesky con siti la cui anteprima funziona su Discord.',
      yes('twitter', true, 'X / Twitter', 'X / Twitter'),
      choice('twitterProxy', 'fxtwitter.com', [['fxtwitter.com', 'fxtwitter.com'], ['vxtwitter.com', 'vxtwitter.com'], ['fixupx.com', 'fixupx.com']], 'Site for X', 'Sito per X'),
      yes('instagram', true, 'Instagram', 'Instagram'),
      choice('instagramProxy', 'ddinstagram.com', [['ddinstagram.com', 'ddinstagram.com'], ['instagramez.com', 'instagramez.com']], 'Site for Instagram', 'Sito per Instagram'),
      yes('tiktok', true, 'TikTok', 'TikTok'),
      choice('tiktokProxy', 'vxtiktok.com', [['vxtiktok.com', 'vxtiktok.com'], ['tnktok.com', 'tnktok.com']], 'Site for TikTok', 'Sito per TikTok'),
      yes('reddit', true, 'Reddit', 'Reddit'), yes('bluesky', true, 'Bluesky', 'Bluesky'),
      yes('applyOnEdit', false, 'Also when you edit', 'Anche quando modifichi')),
    plugin('FixCodeblocks', 'chat', false, 'Close code blocks', 'Chiudi i blocchi di codice', 'A ``` you forgot to close is closed for you.', 'Un ``` che hai dimenticato di chiudere si chiude da solo.'),
    plugin('SendTimestamps', 'chat', false, 'Times for everyone', 'Orari per tutti', 'Turns @now, “in 30m”, 18:30 and 2026-12-31 20:00 into times that each person sees in their own time zone.', 'Trasforma @now, «in 30m», 18:30 e 2026-12-31 20:00 in orari che ognuno vede nel proprio fuso.',
      choice('style', 'f', [['t', 'Time (16:20)', 'Ora (16:20)'], ['T', 'Time with seconds (16:20:30)', 'Ora coi secondi (16:20:30)'], ['d', 'Short date (20/04/2026)', 'Data breve (20/04/2026)'], ['D', 'Date (20 April 2026)', 'Data (20 aprile 2026)'], ['f', 'Date and time', 'Data e ora'], ['F', 'Day, date and time', 'Giorno, data e ora'], ['R', 'Relative (in 30 minutes)', 'Relativo (tra 30 minuti)']], 'Shown as', 'Come si vedono'),
      yes('convertRelative', true, 'Convert “in 30m”, “in 2h”, “in 3d”', 'Converti «in 30m», «in 2h», «in 3d»'),
      yes('convertClock', true, 'Convert 18:30', 'Converti 18:30'),
      yes('applyOnEdit', false, 'Also when you edit', 'Anche quando modifichi')),
    plugin('SplitLargeMessages', 'chat', false, 'Split long messages', 'Dividi i messaggi lunghi', 'Text over the limit goes out as several messages, without breaking code blocks.', 'Il testo oltre il limite parte in più messaggi, senza spezzare i blocchi di codice.',
      number('maxLength', 2000, 500, 4000, 'Characters in each', 'Caratteri per messaggio', '2000, or 4000 with Nitro.', '2000, oppure 4000 con Nitro.')),
    plugin('QuickCommands', 'chat', false, 'Quick commands', 'Comandi rapidi', '/shrug /tableflip /unflip /lenny /disapprove /me /spoiler /reverse /clap /vapor /mock in front of a message.', '/shrug /tableflip /unflip /lenny /disapprove /me /spoiler /reverse /clap /vapor /mock davanti a un messaggio.',
      yes('mockContextAction', true, '“Copy mocked” in the message menu', '«Copia pRESO iN gIRO» nel menu dei messaggi')),
    plugin('SpoilerAll', 'chat', false, 'Everything as a spoiler', 'Tutto come spoiler', 'Hides every message you send behind ||spoilers||.', 'Nasconde ogni messaggio che invii dietro gli ||spoiler||.',
      choice('mode', 'whole', [['whole', 'The whole message', 'Tutto il messaggio'], ['word', 'Word by word', 'Parola per parola']], 'How', 'Come')),
    plugin('SilentMessageToggle', 'chat', false, 'Silent messages', 'Messaggi silenziosi', 'A bell in the message box: while it’s crossed out, your messages make no notification.', 'Una campanella nella casella: finché è barrata, i tuoi messaggi non mandano notifiche.',
      yes('active', false, 'On now', 'Acceso adesso'),
      yes('autoDisable', true, 'Only for the next message', 'Solo per il prossimo messaggio')),
    plugin('CharacterCounter', 'chat', false, 'Character counter', 'Contatore di caratteri', 'How many characters you wrote, in the message box.', 'Quanti caratteri hai scritto, nella casella dei messaggi.',
      number('limit', 2000, 500, 4000, 'Limit', 'Limite', '2000, or 4000 with Nitro.', '2000, oppure 4000 con Nitro.'),
      yes('onlyWhenTyping', false, 'Only while you write', 'Solo mentre scrivi')),
    plugin('BetterTimestamps', 'chat', false, 'Fuller message times', 'Orari più completi', 'Seconds, dates and how long ago, next to each message.', 'Secondi, data e quanto tempo fa, accanto a ogni messaggio.',
      yes('showSeconds', true, 'Seconds', 'Secondi'),
      yes('alwaysFullDate', false, 'The date, even today', 'La data, anche per oggi'),
      yes('showRelative', false, 'How long ago', 'Quanto tempo fa')),
    // On here, unlike there: off would take buttons away from the Discord people know.
    plugin('ComposerButtons', 'chat', true, 'Message box buttons', 'Pulsanti della casella', 'The buttons you want in the message box. Turned off, only + and emoji are left.', 'I pulsanti che vuoi nella casella dei messaggi. Se lo spegni restano solo + ed emoji.',
      yes('showGif', true, 'GIF', 'GIF'), yes('showSticker', true, 'Stickers', 'Adesivi'), yes('showGift', true, 'Gift', 'Regalo'), yes('showApps', true, 'Apps', 'App')),
    plugin('AntiZalgo', 'chat', false, 'Readable text', 'Testo leggibile', 'Takes the piles of accents that spill over other lines out of messages.', 'Toglie dai messaggi le pile di accenti che coprono le altre righe.',
      number('maxCombiningMarks', 1, 0, 10, 'Accents left on a letter', 'Accenti lasciati su una lettera')),
    plugin('KeywordNotify', 'chat', false, 'Watched words', 'Parole da seguire', 'A notice when one of your words is written in any chat.', 'Un avviso quando una delle tue parole viene scritta in una chat.',
      text('keywords', '', 'Words', 'Parole', 'Separated by commas. Capitals don’t matter.', 'Separate da virgole. Le maiuscole non contano.', 'crepuscolo, giveaway'),
      yes('wholeWord', true, 'Whole words only', 'Solo parole intere'),
      yes('ignoreSelf', true, 'Not in your own messages', 'Non nei tuoi messaggi')),
    plugin('MessageClickActions', 'chat', false, 'Click on messages', 'Clic sui messaggi', 'Double-click to edit or reply, Backspace and click to delete.', 'Doppio clic per modificare o rispondere, Backspace e clic per eliminare.',
      yes('enableDoubleClickToEdit', true, 'Double-click yours to edit', 'Doppio clic sui tuoi per modificare'),
      yes('enableDoubleClickToReply', true, 'Double-click others’ to reply', 'Doppio clic su quelli altrui per rispondere'),
      yes('enableDeleteOnClick', true, 'Hold Backspace and click to delete', 'Tieni Backspace e clicca per eliminare'),
      yes('showQuickDeleteButton', true, 'Trash button on the message', 'Cestino sul messaggio')),
    plugin('CopyQuote', 'chat', false, 'Copy as a quote', 'Copia come citazione', '“Copy quote” and “Copy links” in the message menu.', '«Copia citazione» e «Copia link» nel menu dei messaggi.'),
    plugin('TranslateMessage', 'chat', false, 'Translate', 'Traduci', '“Translate” in the message menu opens the translator in your browser.', '«Traduci» nel menu dei messaggi apre il traduttore nel browser.',
      choice('service', 'google', [['google', 'Google Translate', 'Google Traduttore'], ['deepl', 'DeepL']], 'Translator', 'Traduttore'),
      choice('targetLanguage', 'it', [['it', 'Italiano'], ['en', 'English'], ['es', 'Español'], ['fr', 'Français'], ['de', 'Deutsch'], ['pt', 'Português']], 'Into', 'In')),
    plugin('ReverseImageSearch', 'chat', false, 'Search an image', 'Cerca un’immagine', '“Search this image” in the menu of messages with a picture.', '«Cerca questa immagine» nel menu dei messaggi con una foto.',
      choice('engine', 'lens', [['lens', 'Google Lens'], ['saucenao', 'SauceNAO'], ['tineye', 'TinEye'], ['yandex', 'Yandex']], 'With', 'Con')),
    plugin('ViewRaw', 'tools', false, 'View the source', 'Vedi il sorgente', 'A message exactly as it was written, with its data.', 'Un messaggio esattamente come è stato scritto, con i suoi dati.'),
    plugin('CopyIDs', 'tools', false, 'Copy IDs', 'Copia ID', 'The IDs of the author, the message and the channel in the message menu.', 'Gli ID di autore, messaggio e canale nel menu dei messaggi.'),
    plugin('NoBlockedMessages', 'privacy', false, 'Nothing from blocked people', 'Niente dai bloccati', 'Their messages disappear, without the “blocked message” line.', 'I loro messaggi spariscono, senza la riga «messaggio bloccato».',
      yes('hideIgnored', true, 'Replies to them too', 'Anche le risposte a loro')),
    plugin('AnonymiseFileNames', 'privacy', false, 'Anonymous file names', 'Nomi dei file anonimi', 'The files you send get another name; the kind of file stays.', 'I file che invii prendono un altro nome; il tipo di file resta.',
      choice('method', 'random', [['random', 'Random', 'A caso'], ['timestamp', 'The time', 'L’orario'], ['consistent', 'Always the same', 'Sempre lo stesso']], 'New name', 'Nuovo nome'),
      number('randomLength', 8, 4, 32, 'Random characters', 'Caratteri a caso'),
      text('consistentName', 'file', 'Fixed name', 'Nome fisso', '', '', 'file')),
    plugin('BypassLeavingWarning', 'privacy', false, 'Links without the warning', 'Link senza avviso', 'Opens links to the sites you trust without “Leaving Discord”.', 'Apre i link ai siti di cui ti fidi senza «Stai uscendo da Discord».',
      yes('skipAll', false, 'For every site', 'Per tutti i siti', 'The warning also protects you from links that lie about where they go.', 'L’avviso ti protegge anche dai link che mentono su dove portano.'),
      text('extraTrustedDomains', 'github.com, youtube.com, youtu.be, twitch.tv, reddit.com, steamcommunity.com', 'Sites you trust', 'Siti di cui ti fidi', 'Separated by commas.', 'Separati da virgole.')),
    plugin('HideDMs', 'privacy', false, 'Hide direct messages', 'Nascondi i messaggi diretti', 'Takes the list of your private chats off the screen.', 'Toglie dallo schermo l’elenco delle tue chat private.',
      yes('onlyInStreamerMode', false, 'Only in streamer mode', 'Solo in modalità streamer')),
    plugin('BlurNSFW', 'privacy', false, 'Cover sensitive pictures', 'Copri le immagini sensibili', 'Pictures and videos in age-restricted channels show only when you click.', 'Foto e video nei canali con limite di età si vedono solo se ci clicchi.',
      yes('blurAllChannels', false, 'In every channel', 'In tutti i canali')),
    plugin('BetterFolders', 'servers', false, 'One folder at a time', 'Una cartella alla volta', 'Opening a folder of servers closes the others.', 'Aprire una cartella di server chiude le altre.',
      yes('closeOthers', true, 'Close the others', 'Chiudi le altre')),
    plugin('ReadAllNotifications', 'servers', true, 'Mark all as read', 'Segna tutto come letto', 'Every unread mark gone with one click, from the tools.', 'Tutti gli avvisi di non letto via con un clic, dagli strumenti.',
      yes('includeDms', true, 'Direct messages too', 'Anche i messaggi diretti')),
    plugin('ShowHiddenChannels', 'servers', false, 'Hidden channels', 'Canali nascosti', 'The channels you can’t enter, with a lock. You see that they exist, not what is written there.', 'I canali in cui non puoi entrare, con un lucchetto. Vedi che esistono, non cosa c’è scritto.',
      yes('showVoiceChannels', true, 'Voice channels too', 'Anche i canali vocali'),
      yes('showTopic', true, 'Topic and who may enter, on click', 'Argomento e chi può entrare, con un clic')),
    plugin('ServerInfo', 'servers', true, 'Server info', 'Informazioni sul server', '“Server info” in the server’s menu: ID, age, channels, roles and boosts.', '«Informazioni sul server» nel menu del server: ID, età, canali, ruoli e potenziamenti.'),
    plugin('MemberCount', 'servers', true, 'Member count', 'Numero di membri', 'How many are online and how many there are, above the member list.', 'Quanti sono online e quanti in tutto, sopra l’elenco dei membri.',
      yes('showOnline', true, 'Online', 'Online'), yes('showTotal', true, 'In all', 'In tutto')),
    plugin('RelationshipNotifier', 'privacy', false, 'Who left', 'Chi se n’è andato', 'A notice when a friend removes you or a server disappears from your list.', 'Un avviso quando un amico ti toglie o un server sparisce dal tuo elenco.',
      yes('friends', true, 'Friends', 'Amici'), yes('friendRequestCancels', true, 'Friend requests taken back or refused', 'Richieste di amicizia ritirate o rifiutate'), yes('servers', true, 'Servers', 'Server')),
    plugin('RoleColorEverywhere', 'profiles', false, 'Role colours everywhere', 'Colori dei ruoli ovunque', 'Names keep their role’s colour in replies and in “is typing…”.', 'I nomi tengono il colore del ruolo nelle risposte e in «sta scrivendo…».',
      yes('colorReplies', true, 'In replies', 'Nelle risposte'), yes('colorTyping', true, 'In “is typing…”', 'In «sta scrivendo…»')),
    plugin('ShowMeYourName', 'profiles', false, 'Real usernames', 'Nomi utente veri', 'The @username next to the nickname, in chat.', 'Il @nomeutente accanto al soprannome, in chat.',
      choice('mode', 'nick_user', [['nick_user', 'Nickname (@username)', 'Soprannome (@nomeutente)'], ['user_nick', '@username (Nickname)', '@nomeutente (Soprannome)'], ['user_only', '@username only', 'Solo @nomeutente']], 'Shown as', 'Come si vede'),
      yes('inReplies', true, 'In replies too', 'Anche nelle risposte')),
    plugin('CreationDate', 'profiles', true, 'More in profiles', 'Più cose nei profili', 'When the account was made, and buttons to copy its avatar and banner.', 'Quando è nato l’account, e pulsanti per copiarne avatar e banner.',
      yes('showCreationDate', true, 'The day it was made', 'Il giorno in cui è nato'), yes('showCopyAssetUrls', true, 'Copy avatar and banner', 'Copia avatar e banner')),
    plugin('CustomRPC', 'profiles', true, 'Custom presence', 'Attività personalizzata', 'What you are doing, in your own words, under your name. Written in the tools.', 'Cosa stai facendo, con parole tue, sotto il tuo nome. Si scrive negli strumenti.',
      yes('autoApply', true, 'Bring it back when Crepuscolo starts', 'Rimettila quando si apre Crepuscolo')),
    plugin('QuickSnippets', 'chat', true, 'Quick replies', 'Risposte rapide', 'Write ;name and a space to get the whole text.', 'Scrivi ;nome e uno spazio per avere tutto il testo.',
      yes('autoExpandTrigger', true, 'Also when you send', 'Anche quando invii', 'Any ;name left in the message becomes its text.', 'Ogni ;nome rimasto nel messaggio diventa il suo testo.')),
    plugin('ChatExporter', 'tools', true, 'Export a chat', 'Esporta una chat', 'Saves the messages you have loaded as Markdown, a web page or JSON.', 'Salva i messaggi che hai caricato come Markdown, pagina web o JSON.',
      choice('defaultFormat', 'md', [['md', 'Markdown (.md)'], ['html', 'Web page (.html)', 'Pagina web (.html)'], ['json', 'JSON (.json)']], 'Format', 'Formato')),
    plugin('QuickScreenshot', 'chat', true, 'Screenshot to chat', 'Schermata in chat', 'Takes a picture of the screen and puts it in the message box. It’s sent only when you press Enter.', 'Fotografa lo schermo e mette l’immagine nella casella. Parte solo quando premi Invio.',
      number('maxWidth', 1920, 640, 3840, 'Largest width', 'Larghezza massima', 'In pixels: 1920 is Full HD, 3840 is 4K.', 'In pixel: 1920 è Full HD, 3840 è 4K.')),
    plugin('FocusMode', 'profiles', true, 'Focus mode', 'Modalità focus', 'Only the chat. F9 or Ctrl+Shift+F turns it on and off.', 'Solo la chat. Si accende e si spegne con F9 o Ctrl+Maiusc+F.',
      yes('muteCues', true, 'Without sounds', 'Senza suoni')),
    plugin('StreamQualityBoost', 'voice', true, 'Stream quality', 'Qualità della diretta', 'The quality your streams start with, as far as your account allows, and what is really going out.', 'La qualità con cui partono le tue dirette, fin dove il tuo account permette, e cosa sta uscendo davvero.',
      choice('defaultPreset', '1080p60', [['1080p60', '1080p, 60 FPS'], ['1440p60', '1440p, 60 FPS'], ['source60', 'As the screen, 60 FPS', 'Come lo schermo, 60 FPS'], ['720p30', '720p, 30 FPS']], 'Start with', 'Parti con', 'Above 720p30 Discord asks for Nitro; without it, the best it allows is used.', 'Oltre 720p30 Discord chiede Nitro; senza, si usa il massimo consentito.'),
      yes('showHud', true, 'Show size, FPS and bitrate', 'Mostra dimensioni, FPS e bitrate')),
    plugin('QuickAudioControls', 'voice', true, 'Quick audio', 'Audio rapido', 'Volumes, noise suppression, echo and push to talk in one panel, from the tools.', 'Volumi, soppressione del rumore, eco e premi per parlare in un pannello, dagli strumenti.'),
    plugin('UserNotes', 'profiles', true, 'Private notes', 'Note private', 'Notes about people that stay on this computer. Discord never gets them.', 'Appunti sulle persone che restano in questo computer. Discord non li riceve.'),
    plugin('AntiSpamFilter', 'privacy', false, 'Spam filter', 'Filtro antispam', 'Hides messages with the phrases of scams, or a letter held down.', 'Nasconde i messaggi con le frasi delle truffe, o con una lettera ripetuta.',
      lines('phrases', 'free nitro\nsteam gift 50\nclaim your nitro\ndiscord-nitro.gift', 'Phrases', 'Frasi', 'One a line. Capitals don’t matter.', 'Una per riga. Le maiuscole non contano.'),
      number('maxRepeatChars', 18, 0, 100, 'Same letter in a row', 'Stessa lettera di fila', '0 leaves this out.', 'Con 0 non conta.')),
    plugin('TextTransformer', 'chat', false, 'Text styles', 'Stili di testo', 'Your messages in another style. Links, mentions and code stay as they are.', 'I tuoi messaggi in un altro stile. Link, menzioni e codice restano come sono.',
      choice('mode', 'mocking', [['none', 'None', 'Nessuno'], ['mocking', 'MoCkInG', 'PrEsA iN gIrO'], ['smallcaps', 'ꜱᴍᴀʟʟ ᴄᴀᴘꜱ', 'ᴍᴀɪᴜꜱᴄᴏʟᴇᴛᴛᴏ'], ['vaporwave', 'Ｖａｐｏｒｗａｖｅ'], ['spoilers', '||Every|| ||word||', '||Ogni|| ||parola||'], ['clap', 'Clap 👏 between', 'Applausi 👏 in mezzo'], ['reverse', 'esreveR', 'oirartnoC']], 'Style', 'Stile')),
  ];

  /** What `saved` says of a setting, or its starting value if that makes no sense. */
  function sane(setting, saved) {
    const { kind, value, min, max, options } = setting;
    if (kind === 'number') return typeof saved === 'number' && Number.isFinite(saved) ? Math.min(max, Math.max(min, Math.round(saved))) : value;
    if (kind === 'choice') return options.some(([v]) => v === saved) ? saved : value;
    return typeof saved === typeof value ? (typeof saved === 'string' ? saved.slice(0, 8000) : saved) : value;
  }

  /** All plugins as `saved` has them: {MessageLogger: {on, deleteStyle, …}, …}. */
  function plugins(saved) {
    const from = saved !== null && typeof saved === 'object' ? saved : {};
    return Object.fromEntries(PLUGINS.map(p => {
      const mine = Object.hasOwn(from, p.id) && from[p.id] !== null && typeof from[p.id] === 'object' ? from[p.id] : {};
      return [p.id, { on: typeof mine.on === 'boolean' ? mine.on : p.on, ...Object.fromEntries(p.settings.map(s => [s.key, sane(s, mine[s.key])])) }];
    }));
  }

  share.catalog = { AREAS, PLUGINS, plugins };
  Object.assign(share, { AREAS, PLUGINS });
  if (typeof module !== 'undefined') module.exports = share.catalog;
})(globalThis.crepuscolo ??= {});
