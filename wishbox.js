// The window for wishes and feedback on the screen (texts: wishes.js). Used by remix.js, and by the page that showed them to the owner.
// o: {de, n: levels won as text, lock: seconds before it can be closed, send(text), closed()}
import {LONG} from './wishes.js';
const T = {
  send: ['Send', 'Abschicken'], later: ['Not now', 'Jetzt nicht'], close: ['Close', 'Schliessen'], safe: ['Anonymous. Please leave out names and contact details.', 'Anonym. Bitte keine Namen oder Kontaktdaten.'],
};
export function wishBox(e, w, o) {
  const t = k => T[k][+o.de], text = i => w[o.de ? 'de' : 'en'][i].replaceAll('{n}', o.n), from = performance.now();
  e.innerHTML = `<div class="card wish" role="dialog" aria-modal="true" aria-labelledby="ask-t"><h2 id="ask-t"></h2><p></p><textarea rows="4" maxlength="${LONG}" autocomplete="off"></textarea><small>${t('safe')}</small><button class="go" disabled>${t('send')}</button><button class="later"><i></i><span>${t(o.lock ? 'later' : 'close')}</span><b></b></button></div>`;
  const q = s => e.querySelector(s), field = q('textarea'), go = q('.go'), no = q('.later'); let timer = 0;
  q('h2').textContent = text(0); q('p').textContent = text(1); field.placeholder = text(2); field.ariaLabel = text(2); field.oninput = () => go.disabled = !field.value.trim();
  const end = () => { clearInterval(timer); field.blur(); e.hidden = true; e.innerHTML = '' }, shut = () => { if (no.disabled) return; end(); o.closed?.() };
  if (o.lock) {
    const tick = () => { const s = o.lock - (performance.now() - from) / 1000; no.lastChild.textContent = s > 0 ? Math.ceil(s) : ''; no.disabled = s > 0; if (s <= 0) clearInterval(timer) };
    timer = setInterval(tick, 100); tick(); no.querySelector('i').animate([{transform: 'scaleX(0)'}, {transform: 'none'}], {duration: o.lock * 1000, fill: 'both'});
  }
  no.onclick = shut; go.onclick = () => { const s = field.value.trim(); if (!s) return; end(); o.send(s) };
  e.scrollTop = 0; e.hidden = false; return {shut, end};
}
