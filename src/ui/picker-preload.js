'use strict';

const { ipcRenderer } = require('electron');

ipcRenderer.once('sources', (_, { say, sound, sources }) => {
  const $ = selector => document.querySelector(selector);
  const answer = (id = null) => ipcRenderer.send('picker', id, $('#sound').checked);
  let chosen = null;

  document.title = $('h1').textContent = say.title;
  $('#cancel').textContent = say.cancel;
  $('#share').textContent = say.share;
  $('footer label').hidden = !sound;
  $('footer label span').textContent = say.sound;

  for (const [title, screens] of [[say.screens, true], [say.windows, false]]) {
    const these = sources.filter(s => s.screen === screens);
    if (these.length === 0) continue;
    const grid = Object.assign(document.createElement('div'), { className: 'sources' });
    for (const s of these) {
      const picture = document.createElement(s.picture ? 'img' : 'div');
      if (s.picture) Object.assign(picture, { src: s.picture, alt: '' });
      else picture.className = 'none';
      const card = Object.assign(document.createElement('button'), { type: 'button', title: s.name });
      card.append(picture, Object.assign(document.createElement('span'), { textContent: s.name }));
      card.setAttribute('aria-pressed', 'false');
      card.addEventListener('click', () => {
        for (const other of document.querySelectorAll('.sources button')) other.setAttribute('aria-pressed', String(other === card));
        chosen = s.id;
        $('#share').disabled = false;
      });
      card.addEventListener('dblclick', () => answer(s.id));
      grid.append(card);
    }
    $('main').append(Object.assign(document.createElement('h2'), { textContent: title }), grid);
  }

  $('#share').addEventListener('click', () => answer(chosen));
  $('#cancel').addEventListener('click', () => answer());
  addEventListener('keydown', e => { if (e.key === 'Escape') answer(); });
});
