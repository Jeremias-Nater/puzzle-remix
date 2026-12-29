// The window for wishes and feedback on the screen (texts: wishes.js). Used by remix.js, and by the page that showed them to the owner.
// o: {de, n: levels won as text, games: [{id, name, cover}], lock: seconds before it can be closed, send(picks, text), closed()}
import {LONG} from './wishes.js';
const T = {
  send: ['Send', 'Abschicken'], later: ['Not now', 'Jetzt nicht'], close: ['Close', 'Schliessen'], safe: ['Anonymous. Please leave out names and contact details.', 'Anonym. Bitte keine Namen oder Kontaktdaten.'],
};
export function wishBox(e, w, o) {
  const t = k => T[k][+o.de], text = i => w[o.de ? 'de' : 'en'][i].replaceAll('{n}', o.n), games = w.picks === 'games', picks = games ? o.games.map(g => [g.id, g.name, g.name, g.cover]) : w.picks, on = new Set(), from = performance.now();
  e.innerHTML = `<div class="card wish" role="dialog" aria-modal="true" aria-labelledby="ask-t"><h2 id="ask-t"></h2><p></p>${picks.length ? `<div class="picks${games ? ' games' : ''}" role="group" aria-labelledby="ask-t">${picks.map(() => '<button aria-pressed="false"><span></span></button>').join('')}</div>` : ''}<textarea rows="${picks.length ? 2 : 4}" maxlength="${LONG}" autocomplete="off"></textarea><small>${t('safe')}</small><button class="go" disabled>${t('send')}</button><button class="later"><i></i><span>${t(o.lock ? 'later' : 'close')}</span><b></b></button></div>`;
  const q = s => e.querySelector(s), field = q('textarea'), go = q('.go'), no = q('.later'), ready = () => go.disabled = !on.size && !field.value.trim(); let timer = 0;
  q('h2').textContent = text(0); q('p').textContent = text(1); field.placeholder = text(2); field.ariaLabel = text(2); field.oninput = ready;
  e.querySelectorAll('.picks button').forEach((b, i) => {
    const [id, en, de, cover] = picks[i]; b.lastChild.textContent = o.de ? de : en; if (cover) { const m = new Image(); m.alt = ''; m.src = cover; b.prepend(m) }
    b.onclick = () => { if (performance.now() - from < 350) return; const was = on.has(id); if (!w.many) on.clear(); was ? on.delete(id) : on.add(id); e.querySelectorAll('.picks button').forEach((x, j) => x.ariaPressed = on.has(picks[j][0])); ready() };
  });
  const end = () => { clearInterval(timer); field.blur(); e.hidden = true; e.innerHTML = '' }, shut = () => { if (no.disabled) return; end(); o.closed?.() };
  if (o.lock) {
    const tick = () => { const s = o.lock - (performance.now() - from) / 1000; no.lastChild.textContent = s > 0 ? Math.ceil(s) : ''; no.disabled = s > 0; if (s <= 0) clearInterval(timer) };
    timer = setInterval(tick, 100); tick(); no.querySelector('i').animate([{transform: 'scaleX(0)'}, {transform: 'none'}], {duration: o.lock * 1000, fill: 'both'});
  }
  no.onclick = shut; go.onclick = () => { const l = picks.map(p => p[0]).filter(id => on.has(id)), s = field.value.trim(); end(); o.send(l, s) };
  e.scrollTop = 0; e.hidden = false; return {shut, end};
}
