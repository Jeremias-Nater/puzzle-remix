// Puzzle Remix: the menu, the coins and the order of the games. Every game runs in a frame of its own and is only spoken to
// by messages (list in AGENTS.md). A game that breaks can't take the others with it.
import {fresh, isPaused, active, rest, goTo, pick, following, other, advance} from './mix.js';
import {isDE, say, load, save, $} from './base.js';
import {prices} from './prices.js';
import {setupInstall} from './install.js';
import {shops, people, rank, rooms, pack, unpack} from './skyline/rules.js';
const T = {
  play: {en: 'Play', de: 'Spielen'}, resume: {en: 'Continue', de: 'Weiterspielen'}, level: {en: 'Level {0}', de: 'Level {0}'},
  resting: {en: 'On a break', de: 'Macht Pause'}, rests: {en: '{0} takes a break.', de: '{0} macht Pause.'}, undo: {en: 'Undo', de: 'Rückgängig'},
  open: {en: 'Level in progress', de: 'Level läuft'},
  broken: {en: '{0} could not start. Here is another game.', de: '{0} konnte nicht starten. Hier kommt ein anderes Spiel.'},
  same: {en: 'Another {0}', de: 'Nochmal {0}'}, change: {en: 'Switch to', de: 'Wechsle zu'}, more: {en: 'Show another game', de: 'Anderes Spiel zeigen'},
  folk: {en: 'residents', de: 'Bewohner'}, wins: {en: '{0} levels won', de: '{0} Level geschafft'}, shops: {en: '{0} shops: +{0} coins on every win', de: '{0} Läden: +{0} Münzen pro Sieg'}, shop: {en: '1 shop: +1 coin on every win', de: '1 Laden: +1 Münze pro Sieg'},
  sound: {en: 'Sound', de: 'Ton'}, vib: {en: 'Vibration', de: 'Vibration'},
};
const t = (k, a) => say(T[k]).replaceAll('{0}', a), num = n => n.toLocaleString(isDE ? 'de-CH' : 'en');

const games = (await Promise.all((await (await fetch('games.json')).json()).map(async path => { try { return {...await (await fetch(path + '/game.json')).json(), path} } catch (e) { return null } }))).filter(Boolean);
const ids = games.map(g => g.id), byId = id => games.find(g => g.id === id);
let state = fresh(); try { state = Object.assign(state, JSON.parse(load('state', '{}'))) } catch (e) {}
let coins = +load('coins', 100), sound = load('sound', '1') === '1', vib = load('vib', '1') === '1';
let tower = rooms(unpack(load('tower', '')), state.wins); // one room for every level won, as game ids
const store = () => { save('state', JSON.stringify(state)); save('coins', coins); save('tower', pack(tower)) };
state.played ??= Object.keys(state.last).sort((a, b) => state.last[b] - state.last[a])[0]; // saves from before `played`
if (!ids.includes(state.current) || isPaused(state, state.current)) goTo(state, other(state, ids));

/* ---------- menu ---------- */
const I = p => `<svg class="i" viewBox="0 0 24 24">${p}</svg>`;
// two ways on: more of the game played last (big), or another one: state.alt, the next in turn each time more of the same is chosen.
// The button beside it goes through all games, also those on a break
let alt = null, looking = false;
const again = () => ids.includes(state.played) && !isPaused(state, state.played) ? state.played : state.current;
function drawNext() {
  const id = again(), name = say(byId(id).name), level = t('level', state.number + 1); alt ??= state.alt; if (alt === id || !ids.includes(alt) || isPaused(state, alt) && !looking) alt = following(state, active(state, ids), alt === id ? id : alt, id) || following(state, ids, id, id); state.alt = alt;
  const plain = live(id) || !state.played; $('play').dataset.id = id; $('play').firstElementChild.textContent = plain ? t(live(id) ? 'resume' : 'play') : t('same', name); $('play').lastElementChild.textContent = plain ? level + ' · ' + name : level;
  $('alt').hidden = !alt; if (!alt) return; const g = byId(alt), line = isPaused(state, alt) ? t('resting') : live(alt) ? t('open') : '';
  $('other').dataset.id = alt; $('other').firstChild.src = g.path + '/' + g.cover; $('other').lastChild.innerHTML = '<small></small><b></b>'; $('other').querySelector('small').textContent = t('change') + (line ? ' · ' + line : ''); $('other').querySelector('b').textContent = say(g.name); $('b-mix').hidden = ids.length < 3;
}
function drawShops(n) { const k = shops(n); $('t-shops').textContent = k ? k > 1 ? t('shops', k) : t('shop') : '' }
function drawHome() {
  const now = again(), rest = active(state, ids).filter(id => id !== now).slice(0, 4), show = [...rest.slice(0, rest.length >> 1), now, ...rest.slice(rest.length >> 1)], mid = show.indexOf(now);
  $('fan').innerHTML = show.map((id, i) => `<img src="${byId(id).path}/${byId(id).cover}" alt="" style="--k:${i - (show.length === 2 ? .5 : mid)};z-index:${9 - Math.abs(i - mid)}${i === mid ? ';--s:1' : ''}">`).join('');
  purse(coins); folk(people(tower.length)); $('title').className = tower.length ? 'off' : ''; $('folk').hidden = !tower.length; drawShops(tower.length); drawNext();
  $('b-snd').innerHTML = I(sound ? '<path d="M4 10v4h4l5 4V6l-5 4zM16.500 9a4 4 0 0 1 0 6"/>' : '<path d="M4 10v4h4l5 4V6l-5 4zM17 10l4 4M21 10l-4 4"/>'); $('b-snd').ariaLabel = t('sound'); $('b-snd').ariaPressed = sound;
  $('b-vib').hidden = !navigator.vibrate || !navigator.maxTouchPoints; $('b-vib').innerHTML = I('<rect x="8" y="4" width="8" height="16" rx="2"/>' + (vib ? '<path d="M4.500 9v6M19.500 9v6"/>' : '<path d="M4 4l16 16"/>')); $('b-vib').ariaLabel = t('vib'); $('b-vib').ariaPressed = vib;
}
$('b-mix').innerHTML = I('<path d="M4 7h3.500c5 0 4.500 10 9.500 10h3M4 17h3.500c1.700 0 2.700-1.200 3.500-2.700M13.500 9.700C14.300 8.200 15.300 7 17 7h3M17.500 4L20.500 7l-3 3M17.500 14l3 3-3 3"/>'); $('b-mix').ariaLabel = t('more');
$('b-mix').onclick = () => { looking = true; alt = following(state, ids, alt, again()); drawNext(); looking = false };
$('other').onclick = () => { sky?.wake(); pick(state, alt); show(alt) };
$('play').onclick = () => { sky?.wake(); const id = again(); if (!live(id) && state.played) state.alt = following(state, active(state, ids), alt, id); show(id) };
$('b-snd').onclick = () => { sound = !sound; save('sound', sound ? 1 : 0); drawHome() };
$('b-vib').onclick = () => { vib = !vib; save('vib', vib ? 1 : 0); drawHome() };
let noteTimer = 0; const noNote = () => { $('note').hidden = true; clearTimeout(noteTimer) };
function note(text, undo) { // with undo it stays longer and has a button
  $('note').innerHTML = '<span></span>' + (undo ? `<button>${t('undo')}</button>` : ''); $('note').firstChild.textContent = text; $('note').className = $('home').hidden ? 'up' : 'home'; $('note').hidden = false;
  if (undo) $('note').lastChild.onclick = () => { noNote(); undo() }; clearTimeout(noteTimer); noteTimer = setTimeout(noNote, undo ? 9000 : 3500);
}

/* ---------- the skyline behind the menu and between levels (skyline/). Without it, e.g. without WebGL, a card and a wipe do its job ---------- */
let sky = null, due = 0; // due: coins still flying
const each = (s, f) => document.querySelectorAll(s).forEach(f), pause = ms => new Promise(r => setTimeout(r, ms)), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const COIN = document.querySelector('.coins svg').outerHTML, purseAt = document.querySelector('.coins');
function purse(n) { each('.coins b', b => b.textContent = num(n)) }
// a new rank, in big letters over the skyline
function promoted(name, n) {
  const e = $('rank'); e.firstChild.textContent = say(name); e.lastChild.textContent = num(n) + ' ' + t('folk');
  e.animate([{opacity: 0, transform: 'scale(.3)'}, {opacity: 1, transform: 'scale(1.12)', offset: .1}, {opacity: 1, transform: 'none', offset: .2}, {opacity: 1, transform: 'none', offset: .84}, {opacity: 0, transform: 'translateY(-30px)'}], 2600);
}
function folk(n) { each('.folk b', b => b.textContent = num(n)); each('.folk span', b => b.textContent = t('folk') + ' · ' + say(rank(tower.length))) }
function flyCoin(x, y, value, i) {
  let done = false; const own = turn, land = () => { if (done) return; done = true; e.remove(); if (own !== turn && !due) return; due = Math.max(0, due - value); purse(coins - due); const c = purseAt; c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); sky.tone(1250 + i * 60, 1250 + i * 60, .09, .05, 'triangle') };
  const e = document.createElement('div'), to = purseAt.getBoundingClientRect(); if (calm) return land(); e.className = 'fly'; e.innerHTML = COIN; document.body.append(e);
  e.animate([{transform: `translate(${x - 14}px,${y - 14}px) scale(0)`}, {transform: `translate(${x - 14 + (Math.random() - .5) * 60}px,${y - 50 - Math.random() * 50}px) scale(1.15)`, offset: .35, easing: 'cubic-bezier(.6,0,.8,.5)'}, {transform: `translate(${to.left + 9}px,${to.top + 9}px) scale(.9)`}], {duration: 900, delay: i * 75, easing: 'cubic-bezier(.2,.8,.4,1)', fill: 'both'}).onfinish = land;
}
let sayTimer = 0; const tellCity = x => { if ($('home').hidden) return; $('say').textContent = say(x); $('say').className = 'on'; clearTimeout(sayTimer); sayTimer = setTimeout(() => $('say').className = '', 2800) };
const PADS = [150, 172]; // what the menu covers of the screen, at the top and at the bottom
const cityMenu = () => { if (sky) { sky.menu(...PADS); $('sky').hidden = false } };
(async () => {
  try {
    const {createSkyline} = await import('./skyline/skyline.js'); if (location.hash === '#flat') return; // #flat: the way it looks without WebGL
    const s = await createSkyline({canvas: $('sky'), hands: $('hands'), games, sound: () => sound, vib: () => vib, on: {say: tellCity, people: folk, coin: flyCoin, night: on => document.body.classList.toggle('night', on), rank: promoted}});
    if (!s) return; s.set(tower); sky = s; $('sky').className = 'on'; $('home').className = 'city'; self.skyline = s; // for tests
    if (!$('home').hidden) cityMenu();
  } catch (e) { console.warn('no skyline', e) }
})();
addEventListener('resize', () => { if (!$('home').hidden && !$('next').className) cityMenu() });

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
  if (sky) return showInCity(id);
  const n = ++turn, g = byId(id), wipe = $('wipe'), fromMenu = !$('home').hidden, again = !fromMenu && stage?.id === id;
  goTo(state, id); store(); $('stage').hidden = false; if (stage && stage.id !== id && stage.on) send(stage, 'pause', {on: true});
  const f = open(id);
  if (!again && !(f.on && f === stage)) {
    wipe.firstChild.src = g.path + '/' + g.cover; wipe.className = 'on';
    try { await Promise.all([f.ready, new Promise(r => setTimeout(r, 420))]) } catch (e) {
      if (n === turn) broken(f); return;
    }
    if (n !== turn) return;
  }
  failed = []; stage = f; tidy(f); $('home').hidden = true; f.el.className = ''; f.el.focus(); try { if (!history.state?.game) history.pushState({game: 1}, '') } catch (e) {}
  begin(f);
  setTimeout(() => { if (n === turn) wipe.className = '' }, 120);
}
function begin(f) {
  const info = {coins, number: state.number + 1, sound, vib, others: others(), prices: prices(tower.length)}; frames.delete(f.id); frames.set(f.id, f); // the latest last
  if (f.on) send(f, 'pause', {on: false, ...info}); else { f.on = true; send(f, 'start', {...info, city: true, insets: insets()}) } state.played = f.id; alt = null; store();
}
function broken(f) { close(f); note(t('broken', say(byId(f.id).name))); failed.push(f.id); const left = active(state, ids).filter(i => !failed.includes(i)); if (left.length) return show(left[0]); failed = []; home() }
// the same with the skyline: the level on the stage flies off, the block of the next one comes and opens
async function showInCity(id) {
  const n = ++turn, before = stage, playing = $('home').hidden && before?.el.className === '';
  goTo(state, id); store(); due = 0; $('stage').hidden = false; $('sky').hidden = false; $('home').hidden = true; $('say').className = '';
  try { if (!history.state?.game) history.pushState({game: 1}, '') } catch (e) {}
  if (playing) { if (before.on) send(before, 'pause', {on: true}); before.el.classList.add('moving'); await sky.toss(before.el, ...PADS); if (n !== turn) return }
  if (before) before.el.className = 'wait'; const f = open(id); f.el.className = 'wait';
  try { await Promise.all([f.ready, sky.lift(id, ...PADS)]) } catch (e) { if (n === turn) broken(f); return }
  if (n !== turn) return; failed = []; stage = f; begin(f); tidy(f);
  await pause(90); if (n !== turn) return; // time to draw the level
  f.el.className = 'moving'; await sky.open(f.el); if (n !== turn) return;
  f.el.className = ''; f.el.focus(); sky.stop(); $('sky').hidden = true;
}
// a level was won: it becomes a room of the tower, the residents move in, the coins fly, then the player goes on
async function build(f, gain) {
  const n = turn; await pause(calm ? 200 : 1500); if (n !== turn) return;
  if (!sky) return home();
  due = coins - gain.before; drawHome(); purse(gain.before); folk(people(tower.length - 1)); drawShops(tower.length - 1); $('next').className = 'off'; $('home').hidden = false; $('sky').hidden = false; f.el.className = 'moving';
  await sky.land(f.el, f.id, gain.level, ...PADS); if (n !== turn) return;
  f.el.className = 'wait'; f.el.style.cssText = ''; drawShops(tower.length); $('next').className = ''; if (alt) open(alt);
}
function home() {
  turn++; leaving = false; due = 0; noNote(); alt = null; $('next').className = ''; $('say').className = ''; if (stage) { stage.el.style.cssText = ''; stage.el.className = '' } if (sky && sky.won !== tower.length) sky.set(tower); if (stage?.on) send(stage, 'pause', {on: true}); tidy(stage?.on ? stage : null);
  $('stage').hidden = true; $('wipe').className = ''; $('home').hidden = false; drawHome(); cityMenu();
  $('home').inert = true; setTimeout(() => $('home').inert = false, 350); // the second tap of a double tap is not for the menu
  if (state.number) install.offer();
}
// the back button of the phone leads to the menu too
let leaving = false;
addEventListener('popstate', () => { if ($('home').hidden) home() });
function goHome() { if (leaving || !$('home').hidden) return; let back = false; try { back = history.state?.game } catch (e) {} if (back) { leaving = true; history.back() } else home() }
addEventListener('resize', () => stage && send(stage, 'insets', {insets: insets()}));
addEventListener('message', e => {
  const m = e.data, f = [...frames.values()].find(f => f.el.contentWindow === e.source); if (!f || !m || m.remix !== 1) return;
  const rank = Math.max(0, Math.min(2, m.hard | 0)); if (m.type === 'hello') { state.hard[f.id] = rank; return f.hello() } if (f !== stage) return;
  const n = v => Math.max(0, Math.min(1000, Math.round(+v || 0))), menu = !$('home').hidden;
  if (m.type === 'spend') { coins = Math.max(0, coins - n(m.n)); store() }
  else if (m.type === 'won' && f.on) {
    tower.push(f.id); const before = coins, bonus = shops(tower.length); coins += n(m.coins) + bonus; f.on = false; advance(state, ids, true, undefined, rank); store(); if (menu) { tidy(null); sky?.set(tower); drawHome(); return cityMenu() }
    build(f, {before, level: n(m.coins)});
  }
  else if (menu) return;
  else if (m.type === 'rest' && f.on) { // the level stays open behind the scenes, so undo leads right back into it
    const back = rest(state, ids, f.id); if (!back) { refund(n(m.n)); return show(f.id) }
    show(state.current); note(t('rests', say(byId(f.id).name)), () => { refund(n(m.n)); back(); store(); if ($('home').hidden) show(f.id); else { state.played = f.id; alt = null; drawHome() } });
  }
  else if (m.type === 'skip' && f.on) { f.on = false; show(advance(state, ids, false, undefined, rank)) }
  else if (m.type === 'other') { f.on = false; if (state.current === f.id) goTo(state, other(state, ids)); show(state.current) }
  else if (m.type === 'home') goHome();
});
function refund(c) { coins += c; store() }
const install = setupInstall(() => state.number > 0);
drawHome();
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => r.active?.postMessage('more')).catch(() => {});
