// Puzzle Remix: the menu, the coins and the order of the games. Every game runs in a frame of its own and is only spoken to
// by messages (list in AGENTS.md). A game that breaks can't take the others with it.
import {PAUSE_AFTER, PAUSE_FOR, fresh, isPaused, active, canPause, goTo, pick, front, order, other, advance} from './mix.js';
import {isDE, say, load, save, $} from './base.js';
import {setupInstall} from './install.js';
import {shops, people, rank, rooms, pack, unpack} from './skyline/rules.js';
const T = {
  play: {en: 'Play', de: 'Spielen'}, resume: {en: 'Continue', de: 'Weiterspielen'}, level: {en: 'Level {0}', de: 'Level {0}'},
  games: {en: 'Pick a game', de: 'Spiel wählen'}, manage: {en: 'Take a break from games', de: 'Spiele pausieren'}, ready: {en: 'Done', de: 'Fertig'},
  note: {en: 'It comes next, then the mix goes on.', de: 'Es kommt als Nächstes, danach geht der Mix weiter.'},
  noteManage: {en: 'A paused game stays away for {0} levels.', de: 'Ein pausiertes Spiel kommt {0} Level lang nicht dran.'},
  done: {en: '{0} done', de: '{0} geschafft'}, fresh: {en: 'New', de: 'Neu'}, open: {en: 'Level in progress', de: 'Level läuft'}, pause: {en: 'Pause', de: 'Pausieren'}, back: {en: 'Bring back', de: 'Zurückholen'},
  soon: {en: 'After {0} levels', de: 'Ab {0} Leveln'}, last: {en: 'Stays in', de: 'Bleibt dabei'}, away: {en: 'Back in {0}', de: 'Zurück in {0}'},
  broken: {en: '{0} could not start. Here is another game.', de: '{0} konnte nicht starten. Hier kommt ein anderes Spiel.'},
  next: {en: 'Next level', de: 'Nächstes Level'}, same: {en: 'Another {0}', de: 'Nochmal {0}'}, home: {en: 'Menu', de: 'Menü'},
  folk: {en: 'residents', de: 'Bewohner'}, wins: {en: '{0} levels won', de: '{0} Level geschafft'}, shops: {en: '{0} shops: +{0} coins on every win', de: '{0} Läden: +{0} Münzen pro Sieg'}, shop: {en: '1 shop: +1 coin on every win', de: '1 Laden: +1 Münze pro Sieg'},
  sound: {en: 'Sound', de: 'Ton'}, vib: {en: 'Vibration', de: 'Vibration'},
};
const t = (k, a) => say(T[k]).replaceAll('{0}', a), num = n => n.toLocaleString(isDE ? 'de-CH' : 'en');

const games = (await Promise.all((await (await fetch('games.json')).json()).map(async path => { try { return {...await (await fetch(path + '/game.json')).json(), path} } catch (e) { return null } }))).filter(Boolean);
const ids = games.map(g => g.id), byId = id => games.find(g => g.id === id);
let state = fresh(); try { state = Object.assign(state, JSON.parse(load('state', '{}'))) } catch (e) {}
let coins = +load('coins', 100), sound = load('sound', '1') === '1', vib = load('vib', '1') === '1', managing = false;
let tower = rooms(unpack(load('tower', '')), state.wins); // one room for every level won, as game ids
const store = () => { save('state', JSON.stringify(state)); save('coins', coins); save('tower', pack(tower)) };
if (!ids.includes(state.current) || isPaused(state, state.current)) goTo(state, other(state, ids));

/* ---------- menu ---------- */
const I = p => `<svg class="i" viewBox="0 0 24 24">${p}</svg>`;
function drawHome() {
  const now = byId(state.current), rest = active(state, ids).filter(id => id !== now.id).slice(0, 4), show = [...rest.slice(0, rest.length >> 1), now.id, ...rest.slice(rest.length >> 1)], mid = show.indexOf(now.id);
  $('fan').innerHTML = show.map((id, i) => `<img src="${byId(id).path}/${byId(id).cover}" alt="" style="--k:${i - (show.length === 2 ? .5 : mid)};z-index:${9 - Math.abs(i - mid)}${i === mid ? ';--s:1' : ''}">`).join('');
  purse(coins); folk(people(tower.length)); $('title').className = tower.length ? 'off' : ''; $('folk').hidden = !tower.length; const k = shops(tower.length); $('t-shops').textContent = k ? k > 1 ? t('shops', k) : t('shop') : '';
  $('play').firstElementChild.textContent = t(live(now.id) ? 'resume' : 'play'); $('play').lastElementChild.textContent = t('level', state.number + 1) + ' · ' + say(now.name);
  $('b-snd').innerHTML = I(sound ? '<path d="M4 10v4h4l5 4V6l-5 4zM16.500 9a4 4 0 0 1 0 6"/>' : '<path d="M4 10v4h4l5 4V6l-5 4zM17 10l4 4M21 10l-4 4"/>'); $('b-snd').ariaLabel = t('sound'); $('b-snd').ariaPressed = sound;
  $('b-vib').hidden = !navigator.vibrate || !navigator.maxTouchPoints; $('b-vib').innerHTML = I('<rect x="8" y="4" width="8" height="16" rx="2"/>' + (vib ? '<path d="M4.500 9v6M19.500 9v6"/>' : '<path d="M4 4l16 16"/>')); $('b-vib').ariaLabel = t('vib'); $('b-vib').ariaPressed = vib;
  $('t-games').textContent = t('games'); $('t-note').textContent = managing ? t('noteManage', PAUSE_FOR) : t('note'); $('b-manage').textContent = t(managing ? 'ready' : 'manage');
  $('list').innerHTML = order(state, ids).map(id => {
    const g = byId(id), off = isPaused(state, id), wins = state.wins[id] || 0, can = off || canPause(state, ids, id);
    const line = off ? t('away', state.paused[id] - state.number) : live(id) ? t('open') : wins ? t('done', wins) : t('fresh');
    return `<button class="g${off ? ' off' : ''}${managing && !can ? ' no' : ''}" data-id="${id}"${managing && !can ? ' disabled' : ''}><img src="${g.path}/${g.cover}" alt=""><b>${say(g.name)}</b><span>${managing ? off ? t('back') : can ? t('pause') : wins < PAUSE_AFTER ? t('soon', PAUSE_AFTER) : t('last') : line}</span></button>`;
  }).join('');
  $('list').className = managing ? 'manage' : '';
}
$('list').onclick = e => {
  const id = e.target.closest('button')?.dataset.id; if (!id) return;
  if (!managing) { sky?.wake(); if (state.current === id) front(state, id); else pick(state, id); return show(id) }
  if (isPaused(state, id)) delete state.paused[id];
  else if (canPause(state, ids, id)) { state.paused[id] = state.number + PAUSE_FOR; if (frames.has(id)) close(frames.get(id)); if (state.current === id) goTo(state, other(state, ids)) }
  store(); drawHome();
};
$('b-manage').onclick = () => { managing = !managing; drawHome() };
$('b-snd').onclick = () => { sound = !sound; save('sound', sound ? 1 : 0); drawHome() };
$('b-vib').onclick = () => { vib = !vib; save('vib', vib ? 1 : 0); drawHome() };
let noteTimer = 0; const note = text => { $('note').textContent = text; $('note').hidden = false; clearTimeout(noteTimer); noteTimer = setTimeout(() => $('note').hidden = true, 3500) };

/* ---------- the skyline behind the menu and between levels (skyline/). Without it, e.g. without WebGL, a card and a wipe do its job ---------- */
let sky = null, due = 0; // due: coins still flying
const each = (s, f) => document.querySelectorAll(s).forEach(f), pause = ms => new Promise(r => setTimeout(r, ms)), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const COIN = document.querySelector('.coins svg').outerHTML; $('after').querySelector('.coins').innerHTML = COIN + '<b></b>'; $('b-home').innerHTML = I('<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>'); $('b-home').ariaLabel = t('home');
function purse(n) { each('.coins b', b => b.textContent = num(n)) }
// a new rank, in big letters over the skyline
function promoted(name, n) {
  const e = $('rank'); e.firstChild.textContent = say(name); e.lastChild.textContent = num(n) + ' ' + t('folk');
  e.animate([{opacity: 0, transform: 'scale(.3)'}, {opacity: 1, transform: 'scale(1.12)', offset: .1}, {opacity: 1, transform: 'none', offset: .2}, {opacity: 1, transform: 'none', offset: .84}, {opacity: 0, transform: 'translateY(-30px)'}], 2600);
}
function folk(n) { each('.folk b', b => b.textContent = num(n)); each('.folk span', b => b.textContent = t('folk') + ' · ' + say(rank(tower.length))) }
function flyCoin(x, y, value, i) {
  let done = false; const own = turn, land = () => { if (done) return; done = true; e.remove(); if (own !== turn && !due) return; due = Math.max(0, due - value); purse(coins - due); const c = $('after').querySelector('.coins'); c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); sky.tone(1250 + i * 60, 1250 + i * 60, .09, .05, 'triangle') };
  const e = document.createElement('div'), to = $('after').querySelector('.coins').getBoundingClientRect(); if (calm) return land(); e.className = 'fly'; e.innerHTML = COIN; document.body.append(e);
  e.animate([{transform: `translate(${x - 14}px,${y - 14}px) scale(0)`}, {transform: `translate(${x - 14 + (Math.random() - .5) * 60}px,${y - 50 - Math.random() * 50}px) scale(1.15)`, offset: .35, easing: 'cubic-bezier(.6,0,.8,.5)'}, {transform: `translate(${to.left + 9}px,${to.top + 9}px) scale(.9)`}], {duration: 900, delay: i * 75, easing: 'cubic-bezier(.2,.8,.4,1)', fill: 'both'}).onfinish = land;
}
let sayTimer = 0; const tellCity = x => { if ($('after').hidden) return; $('say').textContent = say(x); $('say').className = 'on'; clearTimeout(sayTimer); sayTimer = setTimeout(() => $('say').className = '', 2800) };
const menuPads = () => { const top = $('folk').hidden ? $('title') : $('folk'); return [top.getBoundingClientRect().bottom + $('home').scrollTop + 8, innerHeight - $('play').getBoundingClientRect().top - $('home').scrollTop + 10] }, PADS = [150, 172];
const cityMenu = () => { if (sky) { sky.menu(...menuPads()); $('sky').hidden = false } };
(async () => {
  try {
    const {createSkyline} = await import('./skyline/skyline.js'); if (location.hash === '#flat') return; // #flat: the way it looks without WebGL
    const s = await createSkyline({canvas: $('sky'), hands: $('hands'), games, sound: () => sound, vib: () => vib, on: {say: tellCity, people: folk, coin: flyCoin, night: on => document.body.classList.toggle('night', on), rank: promoted}});
    if (!s) return; s.set(tower); sky = s; $('sky').className = 'on'; $('home').className = 'city'; self.skyline = s; // for tests
    if (!$('home').hidden) cityMenu();
  } catch (e) { console.warn('no skyline', e) }
})();
addEventListener('resize', () => { if (!$('home').hidden) cityMenu() });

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
  const info = {coins, number: state.number + 1, sound, vib, others: others()}; frames.delete(f.id); frames.set(f.id, f); // the latest last
  if (f.on) send(f, 'pause', {on: false, ...info}); else { f.on = true; f.city = !!sky; send(f, 'start', {...info, city: f.city, insets: insets()}) }
}
function broken(f) { close(f); note(t('broken', say(byId(f.id).name))); failed.push(f.id); const left = active(state, ids).filter(i => !failed.includes(i)); if (left.length) return show(left[0]); failed = []; home() }
// the same with the skyline: the level on the stage flies off, the block of the next one comes and opens
async function showInCity(id) {
  const n = ++turn, before = stage, playing = $('home').hidden && $('after').hidden && before?.el.className === '';
  goTo(state, id); store(); due = 0; $('stage').hidden = false; $('sky').hidden = false; $('home').hidden = true; $('after').hidden = true; $('say').className = '';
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
async function build(f, next, gain) {
  const n = turn; await pause(calm ? 200 : 1500); if (n !== turn) return;
  due = coins - gain.before; purse(gain.before); folk(people(tower.length - 1)); $('next').className = 'off'; $('after').hidden = false; $('sky').hidden = false; f.el.className = 'moving';
  await sky.land(f.el, f.id, gain.level, ...PADS); if (n !== turn) return;
  f.el.className = 'wait'; f.el.style.cssText = ''; const more = others(), g = byId(next);
  $('go').firstElementChild.textContent = t('next'); $('go').lastElementChild.textContent = t('level', state.number + 1) + ' · ' + say(g.name); $('same').hidden = !more; $('same').textContent = t('same', say(byId(f.id).name)); $('next').className = '';
  $('go').onclick = () => { sky.wake(); if (n === turn) show(state.current) }; $('same').onclick = () => { sky.wake(); if (n === turn) { pick(state, f.id); show(f.id) } };
  if (next !== f.id) open(next);
}
$('b-home').onclick = () => goHome();
function home() {
  turn++; leaving = false; due = 0; $('after').hidden = true; $('say').className = ''; if (stage) { stage.el.style.cssText = ''; stage.el.className = '' } if (sky && sky.won !== tower.length) sky.set(tower); if (stage?.on) send(stage, 'pause', {on: true}); tidy(stage?.on ? stage : null);
  $('stage').hidden = true; $('wipe').className = ''; $('home').hidden = false; managing = false; drawHome(); $('home').scrollTop = 0; cityMenu();
  $('home').inert = true; setTimeout(() => $('home').inert = false, 350); // the second tap of a double tap is not for the menu
  if (state.number) install.offer();
}
// the back button of the phone leads to the menu too
let leaving = false;
addEventListener('popstate', () => { if ($('home').hidden) home() });
function goHome() { if (leaving || !$('home').hidden) return; let back = false; try { back = history.state?.game } catch (e) {} if (back) { leaving = true; history.back() } else home() }
$('play').onclick = () => { sky?.wake(); show(state.current) };
addEventListener('resize', () => stage && send(stage, 'insets', {insets: insets()}));
addEventListener('message', e => {
  const m = e.data, f = [...frames.values()].find(f => f.el.contentWindow === e.source); if (!f || !m || m.remix !== 1) return;
  const rank = Math.max(0, Math.min(2, m.hard | 0)); if (m.type === 'hello') { state.hard[f.id] = rank; return f.hello() } if (f !== stage) return;
  const n = v => Math.max(0, Math.min(1000, Math.round(+v || 0))), menu = !$('home').hidden;
  if (m.type === 'spend') { coins = Math.max(0, coins - n(m.n)); store() }
  else if (m.type === 'won' && f.on) {
    tower.push(f.id); const before = coins, bonus = shops(tower.length); coins += n(m.coins) + bonus; f.on = false; const next = advance(state, ids, true, undefined, rank); store(); if (menu) { tidy(null); sky?.set(tower); drawHome(); return cityMenu() }
    if (f.city) return build(f, next, {before, level: n(m.coins)});
    send(f, 'after', {name: say(byId(next).name), others: others(), coins, bonus, gain: n(m.coins) + bonus}); if (next !== f.id) open(next);
  }
  else if (menu) return;
  else if (m.type === 'skip' && f.on) { f.on = false; show(advance(state, ids, false, undefined, rank)) }
  else if (m.type === 'next' && !f.on) { if (m.same) pick(state, f.id); show(state.current) }
  else if (m.type === 'other') { f.on = false; if (state.current === f.id) goTo(state, other(state, ids)); show(state.current) }
  else if (m.type === 'home') goHome();
});
const install = setupInstall(() => state.number > 0);
drawHome();
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => r.active?.postMessage('more')).catch(() => {});
