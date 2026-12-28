// Puzzle Remix: the menu, the coins and the order of the games. Every game runs in a frame of its own and is only spoken to
// by messages (list in games/*/kit.js). A game that breaks can't take the others with it.
import {MAX_RUN, PAUSE_AFTER, PAUSE_FOR, fresh, isPaused, active, canPause, canRepeat, other, following, finished, skipped, goTo} from './mix.js';
const $ = id => document.getElementById(id), isDE = /^de/i.test(navigator.language || ''), say = x => isDE ? x.de : x.en;
if (isDE) document.documentElement.lang = 'de';
const load = (k, d) => { try { return localStorage.getItem('remix-' + k) ?? d } catch (e) { return d } }, save = (k, v) => { try { localStorage.setItem('remix-' + k, v) } catch (e) {} };
const T = {
  play: {en: 'Play level {0}', de: 'Level {0} spielen'}, games: {en: 'Your games', de: 'Deine Spiele'},
  note: {en: 'Every level is another game. Coins count in all of them.', de: 'Jedes Level ein anderes Spiel. Die Münzen gelten überall.'},
  done: {en: '{0} finished', de: '{0} geschafft'}, row: {en: 'In a row', de: 'Am Stück'}, pause: {en: 'Pause', de: 'Pausieren'}, back: {en: 'Bring back', de: 'Zurückholen'},
  soon: {en: ', pause from {0}', de: ', Pause ab {0}'}, away: {en: 'Back in {0} levels', de: 'Zurück in {0} Leveln'},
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
  $('coins').lastElementChild.textContent = coins; $('play').firstElementChild.textContent = t('play', state.number + 1); $('play').lastElementChild.textContent = say(now.name);
  $('b-snd').innerHTML = I(sound ? '<path d="M4 10v4h4l5 4V6l-5 4zM16.500 9a4 4 0 0 1 0 6"/>' : '<path d="M4 10v4h4l5 4V6l-5 4zM17 10l4 4M21 10l-4 4"/>'); $('b-snd').ariaLabel = say(T.sound); $('b-snd').ariaPressed = sound;
  $('b-vib').hidden = !navigator.vibrate || !navigator.maxTouchPoints; $('b-vib').innerHTML = I('<rect x="8" y="4" width="8" height="16" rx="2"/>' + (vib ? '<path d="M4.500 9v6M19.500 9v6"/>' : '<path d="M4 4l16 16"/>')); $('b-vib').ariaLabel = say(T.vib); $('b-vib').ariaPressed = vib;
  $('t-games').textContent = say(T.games); $('t-note').textContent = say(T.note);
  $('list').innerHTML = games.map(g => {
    const off = isPaused(state, g.id), wins = state.wins[g.id] || 0, want = state.want[g.id] || 1;
    return `<article class="g${off ? ' off' : ''}" data-id="${g.id}"><img src="${g.path}/${g.cover}" alt=""><div class="head"><div><h3>${say(g.name)}</h3><span>${off ? t('away', state.paused[g.id] - state.number) : t('done', wins) + (wins < PAUSE_AFTER ? t('soon', PAUSE_AFTER) : '')}</span></div>
      <button class="mini" data-do="${off ? 'back' : 'pause'}"${off || canPause(state, ids, g.id) ? '' : ' disabled'}>${off ? t('back') : t('pause')}</button></div>
      <div class="row"${off ? ' hidden' : ''}><span>${t('row')}</span><div>${Array.from({length: MAX_RUN}, (_, i) => `<button data-want="${i + 1}" class="${i + 1 === want ? 'on' : ''}" aria-pressed="${i + 1 === want}">${i + 1}</button>`).join('')}</div></div></article>`;
  }).join('');
}
$('list').onclick = e => {
  const b = e.target.closest('button'), id = e.target.closest('article')?.dataset.id; if (!b || !id) return;
  if (b.dataset.want) state.want[id] = +b.dataset.want;
  else if (b.dataset.do === 'back') delete state.paused[id];
  else if (canPause(state, ids, id)) { state.paused[id] = state.number + PAUSE_FOR; if (state.current === id) goTo(state, other(state, ids)) }
  store(); drawHome();
};
$('b-snd').onclick = () => { sound = !sound; save('sound', sound ? 1 : 0); drawHome() };
$('b-vib').onclick = () => { vib = !vib; save('vib', vib ? 1 : 0); drawHome() };
let noteTimer = 0; const note = text => { $('note').textContent = text; $('note').hidden = false; clearTimeout(noteTimer); noteTimer = setTimeout(() => $('note').hidden = true, 3500) };

/* ---------- the frames: one on the stage, and the next one loading behind it ---------- */
const frames = new Map(); let stage = null, planned = null, onStage = 0;
function open(id) {
  if (frames.has(id)) return frames.get(id);
  const el = document.createElement('iframe'), f = {id, el, ready: null}; el.title = say(byId(id).name); el.className = 'wait'; el.allow = 'autoplay';
  f.ready = new Promise((ok, no) => { f.hello = ok; setTimeout(() => no(Error('no answer')), 12000) }); f.ready.catch(() => {});
  el.src = byId(id).path + '/index.html'; $('stage').append(el); frames.set(id, f); return f;
}
function close(f) { f.el.remove(); frames.delete(f.id) }
const send = (f, type, more) => f.el.contentWindow?.postMessage({remix: 1, type, ...more}, '*');
const insets = () => { const c = getComputedStyle($('home')); return [parseFloat(c.paddingTop) - 12, parseFloat(c.paddingRight), Math.max(0, ...[parseFloat(getComputedStyle(document.querySelector('section')).paddingBottom) - 24]), parseFloat(c.paddingLeft)] };
let gone = [];
async function show(id) {
  goTo(state, id); store(); const n = ++onStage, wipe = $('wipe'), g = byId(id); wipe.firstChild.src = g.path + '/' + g.cover; wipe.className = 'on';
  const ins = insets(); $('stage').hidden = false; const f = open(id);
  try { await Promise.all([f.ready, new Promise(r => setTimeout(r, 420))]) } catch (e) {
    if (n !== onStage) return; close(f); note(t('broken', say(g.name))); gone.push(id); const left = active(state, ids).filter(i => !gone.includes(i)); if (left.length) return show(left[0]); gone = []; return home();
  }
  if (n !== onStage) return; gone = [];
  for (const o of [...frames.values()]) if (o !== f) close(o);
  stage = f; planned = null; f.el.className = ''; $('home').hidden = true; send(f, 'start', {coins, number: state.number + 1, sound, vib, insets: ins}); f.el.focus(); setTimeout(() => wipe.className = '', 120);
}
function home() { onStage++; for (const f of [...frames.values()]) close(f); stage = null; $('stage').hidden = true; $('wipe').className = ''; $('home').hidden = false; drawHome() }
$('play').onclick = () => show(state.current);
addEventListener('message', e => {
  const m = e.data, f = [...frames.values()].find(f => f.el.contentWindow === e.source); if (!f || !m || m.remix !== 1) return;
  if (m.type === 'hello') return f.hello(); if (f !== stage) return;
  const n = v => Math.max(0, Math.min(1000, Math.round(+v || 0)));
  if (m.type === 'spend') { coins = Math.max(0, coins - n(m.n)); store() }
  else if (m.type === 'won') {
    coins += n(m.coins); finished(state, f.id); planned = following(state, ids); store();
    send(f, 'after', {name: say(byId(planned).name), same: planned !== f.id && canRepeat(state)}); if (planned !== f.id) open(planned);
  }
  else if (m.type === 'skip') { skipped(state, f.id); show(following(state, ids)) }
  else if (m.type === 'next') show(m.same ? f.id : planned || following(state, ids));
  else if (m.type === 'other') show(other(state, ids));
  else if (m.type === 'home') { if (planned) goTo(state, planned); planned = null; store(); home() }
});
drawHome();
