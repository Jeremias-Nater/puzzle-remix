// Puzzle Tower: the menu, the coins and the order of the games. Every game runs in a frame of its own and is only spoken to
// by messages (list in AGENTS.md). A game that breaks can't take the others with it.
import {fresh, isPaused, active, rest, goTo, pick, known as familiar, suggest, started, recentOf, less, other, advance, inMode, hardOf, offers, QUIET, favourites} from './mix.js';
import {isDE, say, load, save, $} from './base.js';
import {prices, swapPrice} from './prices.js';
import {setupInstall} from './install.js';
import {pageReporter, pageMailer} from './report.js';
import {meter, watch, version, kind, towerSize} from './lag.js';
import {ASKS, dueAt, pickAsk, adTime} from './asks.js';
import {WISHES, wishDue, wishAt, EACH} from './wishes.js';
import {wishBox} from './wishbox.js';
import {shops, pay, TIMES, TOUGH, builds, noted, people, rank, rooms, pack, unpack, isNight} from './skyline/rules.js';
document.body.classList.toggle('night', isNight()); // the plain sky until the skyline is there
const T = {
  play: {en: 'Play', de: 'Spielen'}, resume: {en: 'Continue', de: 'Weiterspielen'}, level: {en: 'Level {0}', de: 'Level {0}'}, tough: {en: 'Challenge level {0}', de: 'Challenge-Level {0}'}, room: {en: '1 room', de: '1 Zimmer'}, rooms: {en: '{0} rooms', de: '{0} Zimmer'},
  resting: {en: 'On a break', de: 'Macht Pause'}, rests: {en: '{0} takes a break.', de: '{0} macht Pause.'}, undo: {en: 'Undo', de: 'Rückgängig'},
  open: {en: 'Level {0} in progress', de: 'Level {0} läuft'},
  broken: {en: '{0} could not start. Here is another game.', de: '{0} konnte nicht starten. Hier kommt ein anderes Spiel.'},
  next: {en: 'Next level', de: 'Nächstes Level'}, change: {en: 'Switch to', de: 'Wechsle zu'},
  folk: {en: 'residents', de: 'Bewohner'}, wins: {en: '{0} levels won', de: '{0} Level geschafft'}, shops: {en: '{0} shops: +{0} coins on every win', de: '{0} Läden: +{0} Münzen pro Sieg'}, shop: {en: '1 shop: +1 coin on every win', de: '1 Laden: +1 Münze pro Sieg'},
  beat: {en: ['', 'Hard level beaten!', 'Super hard level beaten!'], de: ['', 'Schweres Level geschafft!', 'Superschweres Level geschafft!']},
  dare: {en: 'Take on the challenge in {0}?', de: 'Lust auf die Challenge in {0}?'}, dareHard: {en: 'Only hard levels', de: 'Nur schwere Level'}, dareCoins: {en: '2 to 3 times the coins', de: '2- bis 3-mal so viele Münzen'}, dareRooms: {en: 'Two new rooms per win', de: 'Zwei neue Zimmer pro Sieg'},
  dareEnd: {en: 'Lose a level and it ends, unless you pay coins to stay in.', de: 'Verlierst du ein Level, ist sie vorbei, ausser du zahlst Münzen.'}, dareGo: {en: 'Start the challenge', de: 'Challenge starten'}, dareNo: {en: 'Not now', de: 'Jetzt nicht'},
  calm: {en: 'End the challenge', de: 'Challenge beenden'}, calmAsk: {en: 'End the challenge?', de: 'Challenge beenden?'}, calmStay: {en: 'Stay in', de: 'Dranbleiben'}, calmOpen: {en: 'The level in progress ends too.', de: 'Das laufende Level endet auch.'},
  calmText: {en: '{0} goes on with normal levels. You keep your coins and rooms.', de: '{0} geht mit normalen Leveln weiter. Münzen und Zimmer behältst du.'},
  swap: {en: 'Suggest another game', de: 'Anderes Spiel vorschlagen'}, once: {en: 'Skip this time', de: 'Diesmal überspringen'}, less: {en: 'Show less often', de: 'Seltener zeigen'}, rarely: {en: '{0} now shows up less often.', de: '{0} kommt jetzt seltener.'},
  first: {en: 'What do you want to start with?', de: 'Womit fängst du an?'}, instead: {en: 'Which game instead?', de: 'Welches Spiel stattdessen?'}, unplayed: {en: 'New', de: 'Neu'},
  sound: {en: 'Sound', de: 'Ton'}, vib: {en: 'Vibration', de: 'Vibration'}, set: {en: 'Settings', de: 'Einstellungen'}, close: {en: 'Close', de: 'Schliessen'}, resets: {en: 'Start again', de: 'Von vorne anfangen'}, cancel: {en: 'Cancel', de: 'Abbrechen'},
  dareAt: {en: 'Challenge {0}', de: 'Challenge {0}'}, reset: {en: 'Reset', de: 'Zurücksetzen'}, resetTower: {en: 'Reset tower', de: 'Turm zurücksetzen'}, openToo: {en: 'The level in progress is lost.', de: 'Das laufende Level geht verloren.'}, final: {en: 'This can’t be undone.', de: 'Das lässt sich nicht rückgängig machen.'},
  levelAsk: {en: 'Reset {0}?', de: '{0} zurücksetzen?'}, levelText: {en: 'You go back from level {0} to level 1. Your tower, coins and challenge stay.', de: 'Du fängst statt bei Level {0} wieder bei Level 1 an. Turm, Münzen und Challenge bleiben.'},
  dareAsk: {en: 'Reset the challenge in {0}?', de: 'Challenge in {0} zurücksetzen?'}, dareText: {en: 'You go back from challenge level {0} to challenge level 1. Your tower, coins and normal levels stay.', de: 'Du fängst statt bei Challenge-Level {0} wieder bei Challenge-Level 1 an. Turm, Münzen und normale Level bleiben.'},
  towerAsk: {en: 'Reset the tower?', de: 'Turm zurücksetzen?'}, towerText: {en: 'All rooms ({0}), shops and residents are lost. Your coins and the levels of the games stay.', de: 'Alle Zimmer ({0}), Läden und Bewohner gehen verloren. Münzen und die Level der Spiele bleiben.'},
  stats: {en: 'Anonymous statistics', de: 'Anonyme Statistik'}, statsText: {en: 'Counts which levels are played, won or lost, how many you have won, the size of your tower, time and coins, and how smoothly the game runs on which rough kind of device (such as iPhone, or Android with 4 GB), so that both can get better. No name, and we don’t store IP addresses. If you share the game, the link carries a random code. It counts how many new players came through it, and is never stored with your results.', de: 'Zählt, welche Level gespielt, geschafft oder verloren werden, wie viele du geschafft hast, die Grösse deines Turms, Zeit und Münzen, und wie flüssig das Spiel auf welcher groben Art Gerät läuft (etwa iPhone oder Android mit 4 GB), damit beides besser wird. Kein Name, und wir speichern keine IP-Adressen. Teilst du das Spiel, steht im Link ein zufälliger Code. Er zählt, wie viele Neue darüber kommen, und wird nie mit deinen Ergebnissen gespeichert.'},
  share: {en: 'Share the game', de: 'Spiel teilen'}, shareText: {en: 'Every level another puzzle, and every win builds your tower. Free and without ads.', de: 'Jedes Level ein anderes Rätsel, und jeder Sieg baut deinen Turm. Gratis und ohne Werbung.'}, later: {en: 'Not now', de: 'Jetzt nicht'}, thanks: {en: 'Thank you!', de: 'Danke!'}, copied: {en: 'Link copied', de: 'Link kopiert'},
  wish: {en: 'Wishes and feedback', de: 'Wünsche und Feedback'}, wishText: {en: 'Only your answer, your language and your number of levels won are sent. No name, no code, and we don’t store IP addresses.', de: 'Gesendet werden nur deine Antwort, deine Sprache und wie viele Level du geschafft hast. Kein Name, kein Code, und wir speichern keine IP-Adressen.'}, wished: {en: 'Thank you! Your message is on its way.', de: 'Danke! Deine Nachricht ist unterwegs.'},
};
const t = (k, a) => say(T[k]).replaceAll('{0}', a), num = n => n.toLocaleString(isDE ? 'de-CH' : 'en');

const games = (await Promise.all((await (await fetch('games.json')).json()).map(async path => { try { return {...await (await fetch(path + '/game.json')).json(), path} } catch (e) { return null } }))).filter(Boolean);
const ids = games.map(g => g.id), byId = id => games.find(g => g.id === id);
let state = fresh(); try { state = Object.assign(state, JSON.parse(load('state', '{}'))) } catch (e) {}
// the purse was called `coins` while every win paid by itself. Under its new name everybody started again with 100, once; an old
// version that is still open, or a save from the old address, only knows the old name and can't bring those coins back
save('coins', null); let coins = +load('purse', 100), sound = load('sound', '1') === '1', vib = load('vib', '1') === '1';
let tower = rooms(unpack(load('tower', '')), state.wins); // one room for every level won, as game ids
let known = {}; try { known = JSON.parse(load('levels', '{}')) || {} } catch (e) {} // per game the levels that were won, for the pictures in the rooms
const report = pageReporter(tower.length > 0, load, save); // anonymous sums for the developer, see report.js. Nothing waits for it
const mail = pageMailer(load, save); // what players write to us, also with the statistics turned off
// lost frames, see lag.js: one meter for each game and one for the tower, and another one if a game was loaded again in another version
const meters = {}, meterOf = (id, win) => { const v = version(win), k = id + '@' + v; return meters[k] ||= Object.assign(meter(), {id, v}) }, smooth = () => { for (const k in meters) { const m = meters[k], s = m.take(); if (s) report.lag(m.id, kind(navigator) + (m.id ? '' : '-' + towerSize(tower.length)), s, m.v) } };
let sight = null; // the tower's meter while it is on the screen
const store = () => { save('levels', JSON.stringify(known)); save('state', JSON.stringify(state)); save('purse', coins); save('tower', pack(tower)) };
state.won ??= ids.reduce((n, id) => { const l = Array.isArray(known[id]) ? known[id] : [], dare = l.filter(x => x < 0).length; return n + tower.filter(x => x === id).length - dare + new Set(l.filter(x => x < 0)).size }, 0) | 0; // levels won, never reset. Saves from before it: counted from the rooms
for (const g of games) if (g.challenge === false) noChallenge(g.id); // the game had challenge levels once and has none any more
function noChallenge(id) { state.tough[id] = 0; delete state.mode[id] }
const forget = (id, dare) => { try { for (const k of ['level', 'tries']) localStorage.removeItem(`game-${id}-${dare ? 'challenge-' : ''}${k}`) } catch (e) {} };
// "restart" in game.json: the game got all new levels, so everybody starts it again at level 1, once for every new number. The first time,
// whoever has won a higher level than the one the game is at has reset it by hand already and keeps what came after that
for (const g of games) if (g.restart && state.restart?.[g.id] !== g.restart) {
  const at = levelOf(g.id, false) - 1, won = Array.isArray(known[g.id]) ? known[g.id] : [];
  if (g.restart > 1 || !won.some(l => l >= at)) { forget(g.id); state.hard[g.id] = 0 } forget(g.id, true); delete state.mode[g.id]; (state.restart ??= {})[g.id] = g.restart; store();
}
state.played ??= Object.keys(state.last).sort((a, b) => state.last[b] - state.last[a])[0]; // saves from before `played`
state.plays ??= {...state.wins}; state.recent ??= recentOf(state.plays); // saves from before them
if (!ids.includes(state.current) || isPaused(state, state.current)) goTo(state, other(state, ids));

/* ---------- menu ---------- */
const I = p => `<svg class="i" viewBox="0 0 24 24">${p}</svg>`;
// two ways on: more of the game played last (big), or another one: state.alt, which moves on after every level that is won or skipped
const again = () => ids.includes(state.played) && !isPaused(state, state.played) ? state.played : state.current;
const nextAlt = id => suggest(state, ids, id);
// how far a game is, as its kit saves it: normal and challenge levels are counted apart. On the buttons, and the same number in the level
function levelOf(id, dare = inMode(state, id)) { try { return (+localStorage[`game-${id}-${dare ? 'challenge-' : ''}level`] || 0) + 1 } catch (e) { return 1 } }
const levelText = id => t(inMode(state, id) ? 'tough' : 'level', levelOf(id));
function drawNext() {
  const id = again(), name = say(byId(id).name); let {alt} = state; if (alt === id || !ids.includes(alt) || isPaused(state, alt)) alt = state.alt = nextAlt(id);
  const big = $('play'); big.dataset.id = id; big.querySelector('img').src = byId(id).path + '/' + byId(id).cover; big.querySelector('b').textContent = t(live(id) ? 'resume' : state.played ? 'next' : 'play'); big.querySelector('small').innerHTML = '<span></span> · <span></span>'; big.querySelector('small').firstChild.textContent = levelText(id); big.querySelector('small').lastChild.textContent = name; big.classList.toggle('fire', inMode(state, id)); $('calm').hidden = !inMode(state, id);
  $('alt').hidden = !alt; choice(false); const alone = active(state, ids).filter(i => i !== id && i !== alt).length < 1; const fee = swapPrice(tower.length); for (const k of ['once', 'less']) { const b = $(k); b.hidden = alone; b.disabled = coins < fee; b.innerHTML = '<span></span><i>' + COIN + fee + '</i>'; b.firstChild.textContent = t(k) } $('calm2').hidden = !alt || !inMode(state, alt); $('swap').hidden = alone && $('calm2').hidden; if (!alt) return; const g = byId(alt), line = isPaused(state, alt) ? t('resting') : live(alt) ? t('open', levelOf(alt)) : levelText(alt);
  $('other').dataset.id = alt; $('other').firstChild.src = g.path + '/' + g.cover; $('other').classList.toggle('fire', inMode(state, alt)); $('other').lastChild.innerHTML = '<small></small><b></b>'; $('other').querySelector('small').innerHTML = '<span></span> · <span></span>'; $('other').querySelector('small').firstChild.textContent = t('change'); $('other').querySelector('small').lastChild.textContent = line; $('other').querySelector('b').textContent = say(g.name);
}
// rooms of all towers, and the shops in them
function drawShops(n) { const k = shops(n); $('t-rooms').textContent = ' · ' + (n === 1 ? t('room') : t('rooms', num(n))); $('t-shops').textContent = k ? k > 1 ? t('shops', k) : t('shop') : '' }
function drawHome() {
  purse(coins); folk(people(tower.length)); $('title').className = tower.length ? 'off' : ''; $('folk').hidden = !tower.length; drawShops(tower.length); drawNext();
}
$('other').onclick = () => { sky?.wake(); pick(state, state.alt); show(state.alt) };
$('play').onclick = () => { sky?.wake(); show(again()) };
// the small button beside the other game: another one is offered, this time or more often from now on
function choice(on) { $('choice').hidden = !on; $('swap').ariaExpanded = on }
function swap(rarely) {
  const fee = swapPrice(tower.length); if (coins < fee) return; coins -= fee; purse(coins - due); report.spent(state.alt, rarely ? 'less' : 'swap', fee);
  const was = state.alt, back = rarely && less(state, was); state.alt = nextAlt(again()); store(); drawNext(); sky?.wake(); noNote();
  const told = () => { if (rarely) note(t('rarely', say(byId(was).name)), () => { back(); state.alt = was; refund(fee); report.spent(was, 'less', -fee, -1); if (!$('home').hidden) { drawNext(); purse(coins - due) } }) };
  const list = favourites(state, active(state, ids).filter(id => id !== was && id !== again())); if (list.length < 2) return told(); // closed without a choice: the next one in turn is offered, as set above
  choose(list, 'instead', id => { if (id) { state.alt = id; store(); drawNext() } told() });
}
// all games as pictures, only at two moments: somebody new starts with one of them, and whoever paid for another suggestion takes one.
// done(id), or done() when it was closed, which the first choice can't be
let pickShut = null;
function choose(list, title, done) {
  const e = $('pick'), first = title === 'first', from = performance.now(), end = id => { if (performance.now() - from < 350) return; e.hidden = true; e.innerHTML = ''; pickShut = null; done(id) }; // the tap that led here is not for a game
  e.className = first ? 'first' : ''; e.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-labelledby="pick-t"><div class="head">${first ? '<b>Puzzle Tower</b>' : ''}<h2 id="pick-t">${t(title)}</h2>${first ? '' : `<button aria-label="${t('close')}">${I('<path d="M6 6l12 12M18 6L6 18"/>')}</button>`}</div><div class="list"></div></div>`;
  list.forEach((id, i) => {
    const g = byId(id), b = document.createElement('button'); b.dataset.id = id; b.innerHTML = `<img alt="" ${i < 9 ? '' : 'loading="lazy" '}src="${g.path}/${g.cover}"><b></b>` + (first ? '' : '<small></small>'); b.querySelector('b').textContent = say(g.name);
    if (!first) { b.lastChild.textContent = state.plays[id] ? t(inMode(state, id) ? 'dareAt' : 'level', levelOf(id)) : t('unplayed'); b.classList.toggle('fire', inMode(state, id)) } b.onclick = () => end(id); e.querySelector('.list').append(b);
  });
  if (!first) { pickShut = () => end(); e.querySelector('.head button').onclick = pickShut } e.onclick = x => { if (x.target === e) pickShut?.() }; e.hidden = false;
}
$('swap').innerHTML = I('<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/>'); $('swap').ariaLabel = t('swap'); $('swap').onclick = () => choice($('choice').hidden);
$('once').onclick = () => swap(false); $('less').onclick = () => swap(true);
// ends the challenge of a game from the menu, after a question
function calm(id) {
  choice(false); sky?.wake(); const e = $('dare'); e.innerHTML = `<div class="card"><h2>${t('calmAsk')}</h2><p></p><button class="go">${t('calm')}</button><button>${t('calmStay')}</button></div>`; const [go, no] = e.querySelectorAll('button');
  e.querySelector('p').textContent = t('calmText', say(byId(id).name)) + (live(id) ? ' ' + t('calmOpen') : ''); e.hidden = false; no.onclick = () => e.hidden = true;
  go.onclick = () => { e.hidden = true; delete state.mode[id]; if (live(id)) close(live(id)); store(); drawNext() }; // a level that was left open is one of the challenge
}
$('calm').innerHTML = '<b class="flame"></b>' + I('<path d="M5 5l14 14M19 5L5 19"/>'); $('calm').ariaLabel = $('calm2').textContent = t('calm'); $('calm').onclick = () => calm(again()); $('calm2').onclick = () => calm(state.alt);
addEventListener('pointerdown', e => { if (!e.target.closest?.('#choice,#swap')) choice(false) });

/* ---------- settings: sound, vibration, and starting again ---------- */
$('b-set').innerHTML = I('<path fill="currentColor" fill-rule="evenodd" stroke-width="1" d="M10.42 4.57L10.45 1.72A10.4 10.4 0 0 1 13.55 1.72L13.58 4.57A7.6 7.6 0 0 1 16.14 5.62L18.17 3.63A10.4 10.4 0 0 1 20.37 5.83L18.38 7.86A7.6 7.6 0 0 1 19.43 10.42L22.28 10.45A10.4 10.4 0 0 1 22.28 13.55L19.43 13.58A7.6 7.6 0 0 1 18.38 16.14L20.37 18.17A10.4 10.4 0 0 1 18.17 20.37L16.14 18.38A7.6 7.6 0 0 1 13.58 19.43L13.55 22.28A10.4 10.4 0 0 1 10.45 22.28L10.42 19.43A7.6 7.6 0 0 1 7.86 18.38L5.83 20.37A10.4 10.4 0 0 1 3.63 18.17L5.62 16.14A7.6 7.6 0 0 1 4.57 13.58L1.72 13.55A10.4 10.4 0 0 1 1.72 10.45L4.57 10.42A7.6 7.6 0 0 1 5.62 7.86L3.63 5.83A10.4 10.4 0 0 1 5.83 3.63L7.86 5.62A7.6 7.6 0 0 1 10.42 4.57zM8.4 12a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0z"/>'); $('b-set').ariaLabel = t('set');
$('b-set').onclick = () => { choice(false); sky?.wake(); drawSet(); $('set').hidden = false; $('set').querySelector('.list').scrollTop = 0 };
$('set').onclick = e => { if (e.target === $('set')) $('set').hidden = true };
const AGAIN = I('<path d="M5 12a7 7 0 1 0 2.500-5.400M7 3v4h4"/>');
function drawSet() {
  const e = $('set'), at = e.querySelector('.list')?.scrollTop || 0, on = (id, icon, name, v) => `<button id="${id}" class="row" role="switch" aria-checked="${v}">${I(icon)}<span>${t(name)}</span><i class="knob"></i></button>`;
  e.innerHTML = `<div class="card"><div class="head"><h2>${t('set')}</h2><button id="set-x" aria-label="${t('close')}">${I('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div><div class="list">
    ${on('b-snd', sound ? '<path d="M4 10v4h4l5 4V6l-5 4zM16.500 9a4 4 0 0 1 0 6"/>' : '<path d="M4 10v4h4l5 4V6l-5 4zM17 10l4 4M21 10l-4 4"/>', 'sound', sound)}
    ${navigator.vibrate && navigator.maxTouchPoints ? on('b-vib', '<rect x="8" y="4" width="8" height="16" rx="2"/>' + (vib ? '<path d="M4.500 9v6M19.500 9v6"/>' : '<path d="M4 4l16 16"/>'), 'vib', vib) : ''}
    ${report.possible ? on('b-stats', '<path d="M5 20v-7M12 20V5M19 20v-10"/>', 'stats', report.on) + `<p>${t('statsText')}</p>` : ''}
    <button id="b-wish" class="row">${I('<path d="M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12.500h5"/>')}<span>${t('wish')}</span>${I('<path d="M9 5l7 7-7 7"/>')}</button><p>${t('wishText')}</p>
    <h3>${t('resets')}</h3>${games.map(g => `<div class="game" data-id="${g.id}"><img alt="" src="${g.path}/${g.cover}"><b></b><div></div></div>`).join('')}
    <button id="b-tower"${tower.length ? '' : ' disabled'}>${t('resetTower')}</button></div></div>`;
  for (const g of games) {
    const row = e.querySelector(`.game[data-id="${g.id}"]`); row.querySelector('b').textContent = say(g.name);
    for (const dare of [false, true]) { // the challenge only shows once there is something to reset, and while the game has one
      const n = levelOf(g.id, dare); if (dare && (n < 2 || state.tough[g.id] === 0)) continue; const b = document.createElement('button'); b.innerHTML = `<span>${t(dare ? 'dareAt' : 'level', n)}</span>` + AGAIN; b.className = dare ? 'dare' : ''; b.disabled = n < 2; b.ariaLabel = `${say(g.name)}, ${t(dare ? 'dareAt' : 'level', n)}: ${t('reset')}`; b.onclick = () => resetLevel(g.id, dare, n); row.lastChild.append(b);
    }
  }
  $('set-x').onclick = () => e.hidden = true; $('b-wish').onclick = () => { e.hidden = true; wish(WISHES[0], state.won, 0) }; $('b-snd').onclick = () => { sound = !sound; save('sound', sound ? 1 : 0); drawSet() }; if ($('b-vib')) $('b-vib').onclick = () => { vib = !vib; save('vib', vib ? 1 : 0); drawSet() }; if ($('b-stats')) $('b-stats').onclick = () => { report.on = !report.on; if (!report.on) { save('code', null); save('from', '') } drawSet() };
  $('b-tower').onclick = resetTower; e.querySelector('.list').scrollTop = at;
}
// the warning before every reset
function sure(title, text, yes, go) {
  const e = $('sure'); e.innerHTML = '<div class="card" role="alertdialog" aria-labelledby="sure-t"><h2 id="sure-t"></h2><p></p><button class="go"></button><button></button></div>'; const [ok, no] = e.querySelectorAll('button');
  e.querySelector('h2').textContent = title; e.querySelector('p').textContent = text + ' ' + t('final'); ok.textContent = yes; no.textContent = t('cancel'); no.onclick = () => e.hidden = true; ok.onclick = () => { e.hidden = true; if ($('next').className) home(); go(); drawSet() }; e.hidden = false; // home(): a win is still being shown
}
// a game or its challenge starts again at level 1. The rooms and the coins stay, and a challenge that is on stays on
function resetLevel(id, dare, n) {
  sure(t(dare ? 'dareAsk' : 'levelAsk', say(byId(id).name)), t(dare ? 'dareText' : 'levelText', n) + (live(id) ? ' ' + t('openToo') : ''), t('reset'), () => {
    const f = frames.get(id); if (f) close(f); // a loaded game knows its old level
    forget(id, dare);
    if (!dare) state.hard[id] = 0; else if (state.tough[id]) state.tough[id] = 1; store(); drawNext();
  });
}
// no rooms, shops and residents any more. Prices follow the rooms, so they start again too
function resetTower() {
  sure(t('towerAsk'), t('towerText', num(tower.length)), t('resetTower'), () => {
    tower = []; known = {}; state.wins = {}; store(); sky?.set(tower, known); drawHome(); cityMenu();
  });
}
// the phone's own share menu, always with the players' address; a browser without one copies the link
const HOME = 'https://puzzle-tower.app/';
$('b-share').innerHTML = I('<circle cx="18" cy="5" r="2.700"/><circle cx="6" cy="12" r="2.700"/><circle cx="18" cy="19" r="2.700"/><path d="M8.400 10.600l7.200-4.200M8.400 13.400l7.200 4.200"/>'); $('b-share').ariaLabel = t('share');
$('b-share').onclick = () => share(0);
// A shared link carries a random code of this phone and which question led to it (0: the button in the menu): ?i=k3f9x2ab-12. So the
// statistics can count the new players of a link. The code is sent by nobody but them, and there is none with the statistics turned off
function link(ask) {
  if (!report.possible || !report.on) return HOME; let code = load('code', '');
  if (!/^[a-z0-9]{8}$/.test(code)) { code = [...crypto.getRandomValues(new Uint8Array(8))].map(x => (x % 36).toString(36)).join(''); save('code', code) } return `${HOME}?i=${code}-${ask}`;
}
// ask: the id of a question in asks.js. True once the link is on its way
async function share(ask) {
  const url = link(ask); report.ask(ask, 1);
  if (navigator.share) try { await navigator.share({title: 'Puzzle Tower', text: t('shareText'), url}); report.ask(ask, 2); return true } catch (e) { if (e.name === 'AbortError') return false } // closed again
  try { await navigator.clipboard.writeText(url); note(t('copied')) } catch (e) { note(url) } report.ask(ask, 2); return true;
}
// somebody who is new here came through such a link: opened it, won a level, won ten
const came = /[?&]i=([a-z0-9]{8}-\d{1,3})(?=&|$)/.exec(location.search)?.[1];
if (came) {
  try { history.replaceState(history.state, '', location.pathname + location.search.replace(/([?&])i=[^&]*&?/, '$1').replace(/[?&]$/, '') + location.hash) } catch (e) {}
  if (report.on && !state.number && !tower.length && load('from', null) === null && came.slice(0, 8) !== load('code', '')) { save('from', came); report.came(came, 0) }
}
function wonFrom() { const from = load('from', ''); if (!from) return; if (state.won === 1) report.came(from, 1); if (state.won >= 10) { if (state.won === 10) report.came(from, 2); save('from', '') } }
// The question to share the game, after every 100th level won (asks.js). It can be shared at once, but only closed after 5 seconds.
// /?ask shows one at the start, /?ask=12 a certain one, but not at the players' address
const STAY = 5;
let askShut = null; // closes the question, if it may be closed already
function ask(a, n) {
  const e = $('ask'), text = k => say({en: a.en[k], de: a.de[k]}).replaceAll('{n}', num(n)).replaceAll('{t}', adTime(n, isDE, num)).replaceAll('{g}', games.length).replaceAll('{p}', num(people(tower.length)));
  e.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-labelledby="ask-t"><img alt="" src="icon-192.png"><h2 id="ask-t"></h2><p></p><button class="go">${$('b-share').innerHTML}<span>${t('share')}</span></button><button class="later" disabled><i></i><span>${t('later')}</span><b></b></button></div>`;
  e.querySelector('h2').textContent = text(0); e.querySelector('p').textContent = text(1); const [go, no] = e.querySelectorAll('button'), from = performance.now(); let busy = false; report.ask(a.id, 0);
  const end = () => { clearInterval(timer); e.hidden = true; askShut = null }, tick = () => { const s = STAY - (performance.now() - from) / 1000; no.lastChild.textContent = s > 0 ? Math.ceil(s) : ''; if (s <= 0) { no.disabled = false; clearInterval(timer) } }, timer = setInterval(tick, 100);
  no.querySelector('i').animate([{transform: 'scaleX(0)'}, {transform: 'none'}], {duration: STAY * 1000, fill: 'both'}); tick(); e.hidden = false;
  askShut = () => { if (no.disabled) return; report.ask(a.id, 3); end() }; no.onclick = askShut;
  go.onclick = async () => { if (busy || performance.now() - from < 350) return; busy = true; const done = await share(a.id); busy = false; if (!done) return; end(); if ($('note').hidden) note(t('thanks')) };
}
// Wishes and feedback: after every 500th level won, in place of a question to share, and at any time from the settings, where it can be closed at once.
// /?wish shows one at the start, /?wish=3 a certain one, but not at the players' address
function wish(w, n, lock = STAY) {
  report.wish(w.id, 0); const box = wishBox($('ask'), w, {de: isDE, n: num(n), lock,
    send(text) { askShut = null; report.wish(w.id, 1); mail.write({w: w.id, text, de: +isDE, n: state.won}); note(t('wished')) },
    closed() { askShut = null; report.wish(w.id, 2); if (!lock) $('set').hidden = false } }); askShut = box.shut;
}
function askNow() { if (!state.wish && !state.ask || !$('dare').hidden || !$('install').hidden) return; if (state.wish) { const n = state.wish; delete state.wish; store(); return wish(wishAt(n), n) } const n = state.ask, a = pickAsk(state.asked ||= []); state.asked.push(a.id); delete state.ask; store(); ask(a, n) }
{ const m = /[?&]ask(?:=(\d+))?(?=&|$)/.exec(location.search); if (m && location.hostname !== 'puzzle-tower.app') ask(ASKS.find(a => a.id === +m[1]) || pickAsk([]), Math.max(100, Math.floor(state.won / 100) * 100)) }
{ const m = /[?&]wish(?:=(\d+))?(?=&|$)/.exec(location.search); if (m && location.hostname !== 'puzzle-tower.app') { const w = WISHES.find(w => m[1] && w.id === +m[1]) || wishAt(EACH); wish(w, Math.max(1, w.id) * EACH, w.id ? STAY : 0) } }
let noteTimer = 0; const noNote = () => { $('note').hidden = true; clearTimeout(noteTimer) };
function note(text, undo) { // with undo it stays longer and has a button
  $('note').innerHTML = '<span></span>' + (undo ? `<button>${t('undo')}</button>` : ''); $('note').firstChild.textContent = text; $('note').className = $('home').hidden ? 'up' : 'home'; $('note').hidden = false;
  if (undo) $('note').lastChild.onclick = () => { noNote(); undo() }; clearTimeout(noteTimer); noteTimer = setTimeout(noNote, undo ? 9000 : 3500);
}

/* ---------- the skyline behind the menu and between levels (skyline/). Until it is there, or without WebGL, the menu shows the plain sky and a wipe leads to the level ---------- */
let sky = null, due = 0; // due: coins still flying
const each = (s, f) => document.querySelectorAll(s).forEach(f), pause = ms => new Promise(r => setTimeout(r, ms));
const COIN = document.querySelector('.coins svg').outerHTML, purseAt = document.querySelector('.coins');
function purse(n) { each('.coins > b', b => b.textContent = num(n)) }
// a new rank, in big letters over the skyline
function promoted(name, n) {
  const e = $('rank'); e.firstChild.textContent = say(name); e.lastChild.textContent = num(n) + ' ' + t('folk');
  e.animate([{opacity: 0, transform: 'scale(.3)'}, {opacity: 1, transform: 'scale(1.12)', offset: .1}, {opacity: 1, transform: 'none', offset: .2}, {opacity: 1, transform: 'none', offset: .84}, {opacity: 0, transform: 'translateY(-30px)'}], 2600);
}
function folk(n) { each('.folk b', b => b.textContent = num(n)); each('.folk span', b => b.textContent = t('folk') + ' · ' + say(rank(tower.length))) }
// under the purse: what the shops paid for this win, and how many times as much on a hard level
function paid({pay, hard, tough}) {
  if (!pay) return; const e = $('gain'); e.innerHTML = `<b>+${num(pay)}</b>` + (hard ? `<i class="h${hard}">×${(tough ? TOUGH : TIMES)[hard]}</i>` : '');
  e.getAnimations().forEach(a => a.cancel()); e.animate([{opacity: 0, transform: 'scale(.4)'}, {opacity: 1, transform: 'scale(1.1)', offset: .07}, {opacity: 1, transform: 'none', offset: .12}, {opacity: 1, transform: 'none', offset: .9}, {opacity: 0, transform: 'none'}], 3600);
}
let gain = null; // of the win that is being shown
function flyCoin(x, y, value, i) {
  if (!i && gain) paid(gain);
  let done = false; const own = turn, land = () => { if (done) return; done = true; e.remove(); if (own !== turn && !due) return; due = Math.max(0, due - value); purse(coins - due); const c = purseAt; c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); sky.tone(1250 + i * 60, 1250 + i * 60, .09, .05, 'triangle') };
  const e = document.createElement('div'), to = purseAt.getBoundingClientRect(); e.className = 'fly'; e.innerHTML = COIN; document.body.append(e);
  e.animate([{transform: `translate(${x - 14}px,${y - 14}px) scale(0)`}, {transform: `translate(${x - 14 + (Math.random() - .5) * 60}px,${y - 50 - Math.random() * 50}px) scale(1.15)`, offset: .35, easing: 'cubic-bezier(.6,0,.8,.5)'}, {transform: `translate(${to.left + 9}px,${to.top + 9}px) scale(.9)`}], {duration: 900, delay: i * 75, easing: 'cubic-bezier(.2,.8,.4,1)', fill: 'both'}).onfinish = land;
}
let sayTimer = 0; const tellCity = x => { if ($('home').hidden) return; $('say').textContent = say(x); $('say').className = 'on'; clearTimeout(sayTimer); sayTimer = setTimeout(() => $('say').className = '', 2800) };
const PADS = [150, 178]; // what the menu covers of the screen, at the top and at the bottom
const cityMenu = () => { if (sky) { sky.menu(...PADS); $('sky').hidden = false } };
(async () => {
  try {
    const {createSkyline} = await import('./skyline/skyline.js'); if (location.hash === '#flat') return; // #flat: the way it looks without WebGL
    while (!innerWidth || !innerHeight) await pause(100); // opened in the background: no size yet
    const s = await createSkyline({canvas: $('sky'), hands: $('hands'), games, sound: () => sound, vib: () => vib, on: {first: () => { $('sky').className = 'on' }, frame: (t, moves) => { if (report.possible) moves ? (sight ||= meterOf('', self)).frame(t) : sight?.still() }, still: () => { sight?.stop(); sight = null; smooth() }, say: tellCity, people: folk, coin: flyCoin, night: on => document.body.classList.toggle('night', on), rank: promoted}});
    if (!s) return; s.set(tower, known); sky = s; $('home').className = 'city'; self.skyline = s; // for tests
    $('sky').addEventListener('webglcontextlost', () => { gone = true; fresher() });
    if (!$('home').hidden) cityMenu();
  } catch (e) { console.warn('no skyline', e); if (!sky) { gone = true; setTimeout(fresher, 3000) } } // e.g. old and new files mixed on a slow network: once more
})();
addEventListener('resize', () => { if (!$('home').hidden && !$('next').className) cityMenu() });
// phones take the graphics away from apps in the background. Everything is saved, so the page starts anew, as soon as no level is played
let gone = false; const fresher = () => { if (!gone || document.hidden || $('home').hidden) return false; const n = +sessionStorage['remix-gone'] || 0; if (n > 4) return false; sessionStorage['remix-gone'] = n + 1; location.reload(); return true };
// back from the background: the sizes are measured again
const back = () => { if (document.hidden || fresher()) return; if (stage) send(stage, 'insets', {insets: insets()}); if (!$('home').hidden && !$('next').className) cityMenu() };
document.addEventListener('visibilitychange', back);
const seen = on => { if (on) { if (stage?.on && $('home').hidden) report.back(stage.id); report.send() } else { report.leave(); for (const k in meters) meters[k].stop(); smooth(); report.send(true) } }; document.addEventListener('visibilitychange', () => seen(!document.hidden)); addEventListener('pagehide', () => seen(false)); setTimeout(() => seen(true), 4000);
 addEventListener('pageshow', e => e.persisted && back());

/* ---------- the frames: one on the stage, the next one loading behind it, and levels that were left open ---------- */
// a frame's `on`: a level has been started and is not over, so it can be continued
const frames = new Map(), KEEP = 2; let stage = null, turn = 0;
const live = id => frames.get(id)?.on ? frames.get(id) : null, others = () => active(state, ids).length > 1;
function open(id) {
  if (frames.has(id)) return frames.get(id);
  const el = document.createElement('iframe'), f = {id, el, ready: null, on: false}; el.title = say(byId(id).name); el.className = 'wait'; el.allow = 'autoplay';
  f.ready = new Promise((ok, no) => { f.hello = ok; const late = ms => setTimeout(() => no(Error('no answer')), ms); late(15000); el.onload = () => late(4000) }); f.ready.catch(() => {});
  el.src = byId(id).path + '/index.html' + (/[?&]lang=(de|en)\b/.exec(location.search) ? '?lang=' + (isDE ? 'de' : 'en') : ''); $('stage').append(el); frames.set(id, f); return f;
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
  const info = {coins, sound, vib, others: others(), prices: prices(tower.length)}; frames.delete(f.id); frames.set(f.id, f); // the latest last
  if (f.on) { send(f, 'pause', {on: false, ...info}); report.resume(f.id, inMode(state, f.id)) } else { f.on = true; started(state, f.id); send(f, 'start', {...info, city: true, insets: insets(), challenge: inMode(state, f.id)}) } state.played = f.id; store();
  if (report.possible) try { f.meter = meterOf(f.id, f.el.contentWindow); watch(f.el.contentWindow, () => f.meter, () => report.on && f === stage && !f.el.className && !document.hidden) } catch (e) {}
}
function broken(f) { close(f); note(t('broken', say(byId(f.id).name))); failed.push(f.id); const left = familiar(state, active(state, ids).filter(i => !failed.includes(i))); if (left.length) return show(left[0]); failed = []; home() }
// time to draw the level. A game whose first picture still takes a moment says so with data-soon on its <html>: it is shown once that is gone, after 3 s at the latest
async function drawn(f) { await pause(90); for (const end = performance.now() + 3000; f.el.contentDocument?.documentElement.dataset.soon && performance.now() < end;) await pause(20) }
// the same with the skyline: the level on the stage flies off, the block of the next one comes and opens
async function showInCity(id) {
  const n = ++turn, before = stage, playing = $('home').hidden && before?.el.className === '';
  goTo(state, id); store(); due = 0; $('stage').hidden = false; $('sky').hidden = false; $('home').hidden = true; $('say').className = '';
  try { if (!history.state?.game) history.pushState({game: 1}, '') } catch (e) {}
  if (playing) { if (before.on) send(before, 'pause', {on: true}); before.el.classList.add('moving'); await sky.toss(before.el, ...PADS); if (n !== turn) return }
  if (before) before.el.className = 'wait'; const f = open(id); f.el.className = 'wait';
  try { await Promise.all([f.ready, sky.lift(id, ...PADS)]) } catch (e) { if (n === turn) broken(f); return }
  if (n !== turn) return; failed = []; stage = f; begin(f); tidy(f);
  await drawn(f); if (n !== turn) return;
  f.el.className = 'moving'; await sky.open(f.el); if (n !== turn) return;
  f.el.className = ''; f.el.focus(); sky.stop(); $('sky').hidden = true;
}
// a level was won: it becomes a room of the tower, the residents move in, the coins fly, then the player goes on
async function build(f, win) {
  gain = win;
  const n = turn; await pause(1500); if (n !== turn) return;
  if (!sky || gone) { home(); paid(win); return win.offer ? dare(f.id, win.hard) : askNow() }
  due = win.pay; drawHome(); purse(win.before); folk(people(tower.length - win.rooms)); drawShops(tower.length - win.rooms); $('next').className = 'off'; $('home').hidden = false; $('sky').hidden = false; f.el.className = 'moving';
  await sky.land(f.el, f.id, win.pay, ...PADS, win.at, win.rooms > 1); if (n !== turn) return;
  f.el.className = 'wait'; f.el.style.cssText = ''; drawShops(tower.length); $('next').className = ''; if (state.alt) open(state.alt); if (win.offer) dare(f.id, win.hard); else askNow();
}
// after a hard level: offers the challenge of this game, see "Challenge levels" in AGENTS.md
function dare(id, hard) {
  const e = $('dare'), li = (icon, k) => `<li><i>${icon}</i>${t(k)}</li>`; e.innerHTML = `<div class="card"><h2>${say(T.beat)[hard]}</h2><p></p><ul>${li('<b class="flame"></b>', 'dareHard')}${li(COIN, 'dareCoins')}${li(I('<path d="M4 20V9h7v11M11 20V4h9v16zM7 13h1M15 8h1M15 12h1M15 16h1"/>'), 'dareRooms')}</ul><p>${t('dareEnd')}</p><button class="go">${t('dareGo')}</button><button>${t('dareNo')}</button></div>`;
  e.querySelector('p').textContent = t('dare', say(byId(id).name)); e.hidden = false; const [go, no] = e.querySelectorAll('button'), own = performance.now(), early = () => performance.now() - own < 350; // the last tap of the level is not for the card
  go.onclick = () => { if (early()) return; e.hidden = true; state.mode[id] = 1; pick(state, id); store(); sky?.wake(); show(id) }; no.onclick = () => { if (early()) return; e.hidden = true; state.quiet[id] = QUIET; store() };
}
function home() {
  report.leave(); turn++; $('dare').hidden = $('set').hidden = $('sure').hidden = true; leaving = false; due = 0; noNote(); $('next').className = ''; $('say').className = ''; if (stage) { stage.el.style.cssText = ''; stage.el.className = '' } if (sky && sky.won !== tower.length) sky.set(tower, known); if (stage?.on) send(stage, 'pause', {on: true}); tidy(stage?.on ? stage : null);
  $('stage').hidden = true; $('wipe').className = ''; $('home').hidden = false; drawHome(); if (fresher()) return; cityMenu();
  $('home').inert = true; setTimeout(() => $('home').inert = false, 350); // the second tap of a double tap is not for the menu
  if (state.number) install.offer();
}
// the back button of the phone leads to the menu too
let leaving = false;
addEventListener('popstate', () => { if ($('home').hidden) home(); else if (askShut) askShut(); else if (pickShut) pickShut(); else $('dare').hidden = $('set').hidden = $('sure').hidden = true });
function goHome() { if (leaving || !$('home').hidden) return; let back = false; try { back = history.state?.game } catch (e) {} if (back) { leaving = true; history.back() } else home() }
addEventListener('resize', () => stage && send(stage, 'insets', {insets: insets()}));
addEventListener('message', e => {
  const m = e.data, f = [...frames.values()].find(f => f.el.contentWindow === e.source); if (!f || !m || m.remix !== 1) return;
  const [rank, tough] = [m.hard, m.tough].map(x => Math.max(0, Math.min(2, x | 0))); if (m.type === 'hello') { state.hard[f.id] = rank; state.tough[f.id] = tough; if (!tough && state.mode[f.id]) { noChallenge(f.id); store(); if (!$('home').hidden) drawNext() } return f.hello() } if (f !== stage) return;
  const n = v => Math.max(0, Math.min(1e5, Math.round(+v || 0))), menu = !$('home').hidden;
  if (m.type === 'spend') { coins = Math.max(0, coins - n(m.n)); store(); report.spent(f.id, /^[\w-]{1,20}$/.test(m.on) ? m.on.toLowerCase() : 'power', n(m.n)) }
  else if (m.type === 'try') { report.begin(f.id, m.level, !!m.challenge); report.progress?.(state.won, tower.length) }
  else if (m.type === 'fail') report.fail(!!m.again);
  else if (m.type === 'calm') { delete state.mode[f.id]; store(); if (menu) drawHome() }
  else if (m.type === 'won' && f.on) {
    const at = Number.isInteger(m.level) && m.level >= 0 ? m.level : tower.filter(id => id === f.id).length, inside = inMode(state, f.id) && !!m.challenge, built = builds(inside), hard = hardOf(state, f.id), offer = offers(state, f.id), room = noted(at, inside), list = known[f.id] = Array.isArray(known[f.id]) ? known[f.id] : [];
    for (let i = 0; i < built; i++) { list.push(room); tower.push(f.id) } const before = coins, sum = pay(tower.length, hard, inside); coins += sum; f.on = false; report.earned(sum); state.won++; report.progress?.(state.won, tower.length); wonFrom(); smooth(); if (wishDue(state.won)) { state.wish = state.won; delete state.ask } else if (dueAt(state.won)) state.ask = state.won; report.won(); mail.send(); advance(state, ids, true, undefined, rank, tough); state.wins[f.id] += built - 1; state.alt = nextAlt(f.id); store(); if (menu) { tidy(null); sky?.set(tower, known); drawHome(); return cityMenu() }
    build(f, {before, pay: sum, hard, tough: inside, rooms: built, at: room, offer});
  }
  else if (menu) return;
  else if (m.type === 'rest' && f.on) { // the level stays open behind the scenes, so undo leads right back into it
    const back = rest(state, ids, f.id); const undone = () => { refund(n(m.n)); report.spent(f.id, 'rest', -n(m.n), -1) }; if (!back) { undone(); return show(f.id) }
    report.leave();
    show(state.current); note(t('rests', say(byId(f.id).name)), () => { undone(); back(); store(); if ($('home').hidden) show(f.id); else { state.played = f.id; drawHome() } });
  }
  else if (m.type === 'skip' && f.on) { f.on = false; report.skipped(); const id = advance(state, ids, false, undefined, rank, tough); state.alt = nextAlt(id); show(id) }
  else if (m.type === 'other') { f.on = false; report.leave(); if (state.current === f.id) goTo(state, other(state, ids)); show(state.current) }
  else if (m.type === 'home') goHome();
});
function refund(c) { coins += c; store() }
const install = setupInstall(() => state.number > 0);
drawHome();
if (!state.played && !state.number && !tower.length) choose(ids, 'first', id => { pick(state, id); state.alt = state.turn = state.due = null; show(id) }); // the first suggestions follow the order of games.json too
self.offer = id => { state.alt = id; drawNext() }; // for tests
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => r.active?.postMessage('more')).catch(() => {});
