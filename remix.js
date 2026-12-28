// Puzzle Remix: the menu, the coins and the order of the games. Every game runs in a frame of its own and is only spoken to
// by messages (list in AGENTS.md). A game that breaks can't take the others with it.
import {fresh, isPaused, active, rest, goTo, pick, front, order, other, advance} from './mix.js';
import {isDE, say, load, save, $} from './base.js';
import {setupInstall} from './install.js';
const T = {
  play: {en: 'Play', de: 'Spielen'}, resume: {en: 'Continue', de: 'Weiterspielen'}, level: {en: 'Level {0}', de: 'Level {0}'},
  games: {en: 'Pick a game', de: 'Spiel wählen'},
  note: {en: 'It comes next, then the mix goes on.', de: 'Es kommt als Nächstes, danach geht der Mix weiter.'},
  resting: {en: 'On a break', de: 'Macht Pause'}, rests: {en: '{0} takes a break.', de: '{0} macht Pause.'}, undo: {en: 'Undo', de: 'Rückgängig'},
  done: {en: '{0} done', de: '{0} geschafft'}, fresh: {en: 'New', de: 'Neu'}, open: {en: 'Level in progress', de: 'Level läuft'},
  broken: {en: '{0} could not start. Here is another game.', de: '{0} konnte nicht starten. Hier kommt ein anderes Spiel.'},
  sound: {en: 'Sound', de: 'Ton'}, vib: {en: 'Vibration', de: 'Vibration'},
};
const t = (k, a) => say(T[k]).replace('{0}', a);

const games = (await Promise.all((await (await fetch('games.json')).json()).map(async path => { try { return {...await (await fetch(path + '/game.json')).json(), path} } catch (e) { return null } }))).filter(Boolean);
const ids = games.map(g => g.id), byId = id => games.find(g => g.id === id);
let state = fresh(); try { state = Object.assign(state, JSON.parse(load('state', '{}'))) } catch (e) {}
let coins = +load('coins', 100), sound = load('sound', '1') === '1', vib = load('vib', '1') === '1';
const store = () => { save('state', JSON.stringify(state)); save('coins', coins) };
if (!ids.includes(state.current) || isPaused(state, state.current)) goTo(state, other(state, ids));

/* ---------- menu ---------- */
const I = p => `<svg class="i" viewBox="0 0 24 24">${p}</svg>`;
function drawHome() {
  const now = byId(state.current), rest = active(state, ids).filter(id => id !== now.id).slice(0, 4), show = [...rest.slice(0, rest.length >> 1), now.id, ...rest.slice(rest.length >> 1)], mid = show.indexOf(now.id);
  $('fan').innerHTML = show.map((id, i) => `<img src="${byId(id).path}/${byId(id).cover}" alt="" style="--k:${i - (show.length === 2 ? .5 : mid)};z-index:${9 - Math.abs(i - mid)}${i === mid ? ';--s:1' : ''}">`).join('');
  $('coins').lastElementChild.textContent = coins; $('play').firstElementChild.textContent = t(live(now.id) ? 'resume' : 'play'); $('play').lastElementChild.textContent = t('level', state.number + 1) + ' · ' + say(now.name);
  $('b-snd').innerHTML = I(sound ? '<path d="M4 10v4h4l5 4V6l-5 4zM16.500 9a4 4 0 0 1 0 6"/>' : '<path d="M4 10v4h4l5 4V6l-5 4zM17 10l4 4M21 10l-4 4"/>'); $('b-snd').ariaLabel = t('sound'); $('b-snd').ariaPressed = sound;
  $('b-vib').hidden = !navigator.vibrate || !navigator.maxTouchPoints; $('b-vib').innerHTML = I('<rect x="8" y="4" width="8" height="16" rx="2"/>' + (vib ? '<path d="M4.500 9v6M19.500 9v6"/>' : '<path d="M4 4l16 16"/>')); $('b-vib').ariaLabel = t('vib'); $('b-vib').ariaPressed = vib;
  $('t-games').textContent = t('games'); $('t-note').textContent = t('note');
  $('list').innerHTML = order(state, ids).map(id => {
    const g = byId(id), off = isPaused(state, id), wins = state.wins[id] || 0;
    const line = off ? t('resting') : live(id) ? t('open') : wins ? t('done', wins) : t('fresh');
    return `<button class="g${off ? ' off' : ''}" data-id="${id}"><img src="${g.path}/${g.cover}" alt=""><b>${say(g.name)}</b><span>${line}</span></button>`;
  }).join('');
}
$('list').onclick = e => {
  const id = e.target.closest('button')?.dataset.id; if (!id) return;
  if (state.current === id) front(state, id); else pick(state, id); show(id);
};
$('b-snd').onclick = () => { sound = !sound; save('sound', sound ? 1 : 0); drawHome() };
$('b-vib').onclick = () => { vib = !vib; save('vib', vib ? 1 : 0); drawHome() };
let noteTimer = 0; const noNote = () => { $('note').hidden = true; clearTimeout(noteTimer) };
function note(text, undo) { // with undo it stays longer and has a button
  $('note').innerHTML = '<span></span>' + (undo ? `<button>${t('undo')}</button>` : ''); $('note').firstChild.textContent = text; $('note').className = $('home').hidden ? 'up' : ''; $('note').hidden = false;
  if (undo) $('note').lastChild.onclick = () => { noNote(); undo() }; clearTimeout(noteTimer); noteTimer = setTimeout(noNote, undo ? 9000 : 3500);
}

/* ---------- the frames: one on the stage, the next one loading behind it, and levels that were left open ---------- */
// a frame's `on`: a level has been started and is not over, so it can be continued
const frames = new Map(), KEEP = 2; let stage = null, turn = 0;
const live = id => frames.get(id)?.on ? frames.get(id) : null, others = () => active(state, ids).length > 1;
function open(id) {
  if (frames.has(id)) return frames.get(id);
  const el = document.createElement('iframe'), f = {id, el, ready: null, on: false}; el.title = say(byId(id).name); el.className = 'wait'; el.allow = 'autoplay';
  f.ready = new Promise((ok, no) => { f.hello = ok; const late = ms => setTimeout(() => no(Error('no answer')), ms); late(15000); el.onload = () => late(4000) }); f.ready.catch(() => {});
  el.src = byId(id).path + '/index.html'; $('stage').append(el); frames.set(id, f); return f;
}
function close(f) { f.el.remove(); frames.delete(f.id); if (stage === f) stage = null }
// keeps the levels that are still open, but only the latest few: every frame costs memory
function tidy(but) { let kept = 0; for (const f of [...frames.values()].reverse()) if (f !== but) { if (f.on && kept++ < KEEP) f.el.className = 'park'; else close(f) } }
const send = (f, type, more) => f.el.contentWindow?.postMessage({remix: 1, type, ...more}, '*');
const insets = () => { const c = getComputedStyle($('probe')); return [c.paddingTop, c.paddingRight, c.paddingBottom, c.paddingLeft].map(parseFloat) };
let failed = [];
async function show(id) {
  const n = ++turn, g = byId(id), wipe = $('wipe'), fromMenu = !$('home').hidden, again = !fromMenu && stage?.id === id;
  goTo(state, id); store(); $('stage').hidden = false; if (stage && stage.id !== id && stage.on) send(stage, 'pause', {on: true});
  const f = open(id), info = {coins, number: state.number + 1, sound, vib, others: others()};
  if (!again && !(f.on && f === stage)) {
    wipe.firstChild.src = g.path + '/' + g.cover; wipe.className = 'on';
    try { await Promise.all([f.ready, new Promise(r => setTimeout(r, 420))]) } catch (e) {
      if (n !== turn) return; close(f); note(t('broken', say(g.name))); failed.push(id); const left = active(state, ids).filter(i => !failed.includes(i)); if (left.length) return show(left[0]); failed = []; return home();
    }
    if (n !== turn) return;
  }
  failed = []; stage = f; tidy(f); $('home').hidden = true; f.el.className = ''; f.el.focus(); try { if (!history.state?.game) history.pushState({game: 1}, '') } catch (e) {}
  if (f.on) send(f, 'pause', {on: false, ...info}); else { f.on = true; send(f, 'start', {...info, insets: insets()}) }
  frames.delete(id); frames.set(id, f); // the latest last
  setTimeout(() => { if (n === turn) wipe.className = '' }, 120);
}
function home() {
  turn++; leaving = false; noNote(); if (stage?.on) send(stage, 'pause', {on: true}); tidy(stage?.on ? stage : null);
  $('stage').hidden = true; $('wipe').className = ''; $('home').hidden = false; drawHome(); $('home').scrollTop = 0;
  $('home').inert = true; setTimeout(() => $('home').inert = false, 350); // the second tap of a double tap is not for the menu
  if (state.number) install.offer();
}
// the back button of the phone leads to the menu too
let leaving = false;
addEventListener('popstate', () => { if ($('home').hidden) home() });
function goHome() { if (leaving || !$('home').hidden) return; let back = false; try { back = history.state?.game } catch (e) {} if (back) { leaving = true; history.back() } else home() }
$('play').onclick = () => show(state.current);
addEventListener('resize', () => stage && send(stage, 'insets', {insets: insets()}));
addEventListener('message', e => {
  const m = e.data, f = [...frames.values()].find(f => f.el.contentWindow === e.source); if (!f || !m || m.remix !== 1) return;
  if (m.type === 'hello') return f.hello(); if (f !== stage) return;
  const n = v => Math.max(0, Math.min(1000, Math.round(+v || 0))), menu = !$('home').hidden;
  if (m.type === 'spend') { coins = Math.max(0, coins - n(m.n)); store() }
  else if (m.type === 'won' && f.on) {
    coins += n(m.coins); f.on = false; const next = advance(state, ids, true); store(); if (menu) { tidy(null); return drawHome() }
    send(f, 'after', {name: say(byId(next).name), others: others()}); if (next !== f.id) open(next);
  }
  else if (menu) return;
  else if (m.type === 'rest' && f.on) { // the level stays open behind the scenes, so undo leads right back into it
    const back = rest(state, ids, f.id); if (!back) { refund(n(m.n)); return show(f.id) }
    show(state.current); note(t('rests', say(byId(f.id).name)), () => { refund(n(m.n)); back(); store(); if ($('home').hidden) show(f.id); else drawHome() });
  }
  else if (m.type === 'skip' && f.on) { f.on = false; show(advance(state, ids, false)) }
  else if (m.type === 'next' && !f.on) { if (m.same) pick(state, f.id); show(state.current) }
  else if (m.type === 'other') { f.on = false; if (state.current === f.id) goTo(state, other(state, ids)); show(state.current) }
  else if (m.type === 'home') goHome();
});
function refund(c) { coins += c; store() }
const install = setupInstall(() => state.number > 0);
drawHome();
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => r.active?.postMessage('more')).catch(() => {});
