// The kit: everything around the board, so that a game is only its rules and its drawing.
// A game folder holds its own copy, needs nothing from outside and runs alone: open its index.html.
// Inside Puzzle Remix the only things that cross the border are messages (see AGENTS.md):
//   game -> remix  hello {hard, tough} | spend {n} | skip {hard, tough} | rest {n} | won {stars, hard, tough, level, challenge} | calm {} | next {same} | other | home
//                  only for the statistics: try {level, challenge} a level starts, also again | fail {again} it was lost, or started again after 10 s
//   remix -> game  start {coins, number, sound, vib, insets, others, city, prices, challenge} | after {name, others, coins, bonus}
//                  hard: how hard the game's next level is (0, 1, 2), so that hard ones don't come one after the other
//                  spend {n, on}: on what, the id of a power-up or skip, rest, stay, revive
//                  tough: the same for its next challenge level, 0 if it has none   calm: the challenge of this game is over
//                  level: the level that was won, as start() got it, counted from 0; challenge: it was one of the challenge levels
//                  city: after `won` show no card with buttons, Puzzle Remix takes the level away and goes on
//                  pause {on, coins, number, sound, vib, prices} | insets {insets}
export const KIT = 14, POWER = 2, SKIP = 60, REST = 100, STAY = 40, TRIES = 3, TIMES = [1, 1.5, 2], TOUGH = [1, 2, 3], ALONE = 10; // POWER: a power-up costs so many times the step a game names. SKIP: what it costs at first to leave a level out, free after TRIES failed tries. REST: to send the game away for a while. STAY: to stay in the challenge after a lost level, at first. TIMES: how much more the shops of Puzzle Remix pay for hard and super hard levels, TOUGH: the same in a challenge. ALONE: what a win pays when the game runs by itself, without shops

// German or English, as in Swellrider: the first of the browser's languages that there is (every German is the same one, also
// Swiss German), else English. ?lang=de or ?lang=en forces one; Puzzle Remix hands it on
export const isDE = (() => {
  const forced = new URLSearchParams(location.search).get('lang'); if (forced === 'de' || forced === 'en') return forced === 'de';
  for (const l of navigator.languages?.length ? navigator.languages : [navigator.language || '']) { const b = l.toLowerCase().split(/[-_]/)[0]; if (b === 'de' || b === 'gsw') return true; if (b === 'en') return false }
  return false;
})();
export const say = x => typeof x === 'string' ? x : isDE ? x.de ?? x.en : x.en; // texts are {en, de}
document.documentElement.lang = isDE ? 'de' : 'en';
const T = {
  level: {en: 'Level', de: 'Level'}, home: {en: 'Menu', de: 'Menü'}, sound: {en: 'Sound', de: 'Ton'}, again: {en: 'Restart level', de: 'Level neu starten'},
  next: {en: 'Next level', de: 'Nächstes Level'}, up: {en: 'Up next', de: 'Jetzt kommt'}, same: {en: 'Another {0}', de: 'Nochmal {0}'},
  retry: {en: 'Try again', de: 'Nochmal'}, other: {en: 'Another game', de: 'Anderes Spiel'}, stars: {en: 'of 3 stars', de: 'von 3 Sternen'},
  skip: {en: 'Skip this level', de: 'Dieses Level überspringen'}, skipShort: {en: 'Skip', de: 'Überspringen'}, keep: {en: 'Keep playing', de: 'Weiterspielen'}, back: {en: 'Back', de: 'Zurück'},
  rest: {en: 'Not this game for now', de: 'Dieses Spiel erstmal nicht'},
  stay: {en: 'Stay in and try again', de: 'Dranbleiben und nochmal'}, end: {en: 'End the challenge', de: 'Challenge beenden'},
  ends: {en: 'The challenge ends here, unless you stay in.', de: 'Die Challenge endet hier, ausser du bleibst dran.'}, anew: {en: 'Restart the level?', de: 'Level neu starten?'},
  hard: {en: ['', 'Hard', 'Super hard'], de: ['', 'Schwer', 'Superschwer']}, free: {en: 'free', de: 'gratis'},
  sure: {en: 'Tap again to restart the level.', de: 'Tippe nochmal, um das Level neu zu starten.'},
  poor: {en: 'Not enough coins. Finish levels to earn more.', de: 'Zu wenig Münzen. Schaffe Level, um mehr zu verdienen.'},
  praise: {en: ['Well done!', 'Great!', 'Perfect!'], de: ['Geschafft!', 'Klasse!', 'Perfekt!']},
};

/* ---------- small helpers ---------- */
export const el = (tag, attrs = {}, html = '') => { const e = document.createElement(tag); for (const k in attrs) e.setAttribute(k, attrs[k]); e.innerHTML = html; return e };
export const now = () => performance.now();
// which of a game's n levels is played as number l, both from 0. After the last one it goes on at level 101, so the easy start doesn't come back
export const played = (l, n) => l < n ? l : n < 200 ? l % n : 100 + (l - n) % (n - 100);
// "Reduce motion", which many iPhones have on, only takes away what shakes, flashes or rains down (quiet). Movements that show what
// happens in the game always play, so calm, which games used to skip them with, is always false.
export const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches, calm = false;
export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
const COIN = '<svg class="coin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#e39a12"/><circle cx="12" cy="11.300" r="10" fill="#ffd23f"/><circle cx="12" cy="11.300" r="7" fill="none" stroke="#e39a12" stroke-width="1.600"/><path d="M12 7.200l1.300 2.700 2.900.4-2.100 2 .5 2.900-2.600-1.400-2.600 1.400.5-2.900-2.100-2 2.900-.4z" fill="#e39a12"/></svg>';
const I = p => `<svg class="i" viewBox="0 0 24 24">${p}</svg>`;
const ICON = {
  home: I('<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>'), again: I('<path d="M5 12a7 7 0 1 0 2.5-5.4M7 3v4h4"/>'),
  fire: '<svg class="fire" viewBox="0 0 24 24"><path d="M13 1.500c.6 4.200 6.500 6.500 6.500 13a7.500 7.500 0 0 1-15 0c0-3 1.500-5 3-6.500.2 1.700.9 2.700 2 3.200C9.300 7.500 10.500 4 13 1.500z" fill="#ffb020"/><path d="M12.300 11.500c.3 2 3 3 3 5.600a3.300 3.300 0 0 1-6.600 0c0-2.300 2.300-3.200 3.600-5.600z" fill="#fff3c4"/></svg>',
  skip: I('<path d="M6 6l7 6-7 6zM18 6v12"/>'),
  snd: I('<path d="M4 10v4h4l5 4V6l-5 4zM16.500 9a4 4 0 0 1 0 6"/>'), mute: I('<path d="M4 10v4h4l5 4V6l-5 4zM17 10l4 4M21 10l-4 4"/>'),
};
const STAR = off => `<svg viewBox="0 0 24 24"${off ? ' class="off"' : ''}><path d="M12 2.500l2.900 6.200 6.800.8-5 4.600 1.300 6.700L12 17.400l-6 3.400 1.300-6.700-5-4.600 6.800-.8z"/></svg>`;

/* ---------- sound and vibration ---------- */
let ac = null, sound = true, vib = true;
export function audio() { if (!sound) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume().catch(() => {}) } catch (e) {} }
export function tone(f0, f1, at, len, vol, type = 'sine') {
  if (!sound || !ac) return;
  const o = ac.createOscillator(), v = ac.createGain(), s = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(f1, s + len);
  v.gain.setValueAtTime(0, s); v.gain.linearRampToValueAtTime(vol, s + .008); v.gain.exponentialRampToValueAtTime(.0008, s + len); o.connect(v).connect(ac.destination); o.start(s); o.stop(s + len + .02);
}
export const buzz = p => { if (vib && navigator.vibrate) try { navigator.vibrate(p) } catch (e) {} };
const chime = {
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, i * .1, .22, .14, 'triangle')); for (const f of [523, 659, 784, 1047]) tone(f, f, .46, .8, .07, 'triangle') },
  lost() { [392, 330, 262].forEach((f, i) => tone(f, f, i * .16, .28, .13, 'triangle')) },
  power() { [660, 880, 1320].forEach((f, i) => tone(f, f * 1.02, i * .06, .18, .1)) },
  coin(i) { tone(1180, 1200, i * .07, .06, .06); tone(1570, 1600, i * .07 + .04, .14, .06) },
  nope() { tone(200, 150, 0, .14, .16, 'triangle') },
};

/* ---------- confetti ---------- */
const COLORS = ['#ff6b6b', '#ffa23e', '#ffe066', '#7bd84f', '#2fd0b5', '#4db2ff', '#9d8bff', '#ff86c8'];
let bits = null;
function confetti(fx, stars) {
  if (quiet) return;
  const W = innerWidth, H = innerHeight, k = Math.min(2, devicePixelRatio || 1), c = fx.getContext('2d'), power = Math.sqrt(H); fx.width = W * k; fx.height = H * k; fx.hidden = false;
  const own = bits = []; let last = now();
  const burst = (x, y, ang, n) => { for (let i = 0; i < n; i++) { const a = ang + (Math.random() - .5) * 1.1, v = power * (20 + Math.random() * 28); own.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 7, vr: (Math.random() - .5) * 12, l: 6 + Math.random() * 13, w: 5 + Math.random() * 4, c: COLORS[Math.random() * 8 | 0], p: Math.random() * 7}) } };
  const n = 25 + stars * 16; burst(0, H * .8, -1.15, n); burst(W, H * .8, Math.PI + 1.15, n);
  (function step() {
    if (bits !== own) return;
    const q = now(), dt = Math.min(.04, (q - last) / 1000); last = q; let live = false;
    c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H); c.lineCap = 'round';
    for (const b of own) {
      b.vx *= 1 - 1.9 * dt; b.vy = b.vy * (1 - 1.9 * dt) + 620 * dt; b.x += (b.vx + Math.sin(q / 260 + b.p) * 26) * dt; b.y += b.vy * dt; b.r += b.vr * dt; if (b.y > H + 30) continue; live = true;
      const l = b.l * Math.abs(Math.cos(q / 300 + b.p)) + 1, x = Math.cos(b.r) * l / 2, y = Math.sin(b.r) * l / 2; c.strokeStyle = b.c; c.lineWidth = b.w; c.beginPath(); c.moveTo(b.x - x, b.y - y); c.lineTo(b.x + x, b.y + y); c.stroke();
    }
    if (live) requestAnimationFrame(step); else { bits = null; fx.hidden = true }
  })();
}

/* ---------- the frame around the board ---------- */
// play(game) runs a game. game has:
//   id, name {en, de}, levels (how many)
//   start(level)            build and show a level, counted from 0. May be async
//   hard(level)             0 normal, 1 hard, 2 super hard (optional; when, is in AGENTS.md). The kit marks the level and pays more
//   challenge               how many challenge levels (optional): a second set, all of them hard. Then start(level, true) shows one of
//                           those, also counted from 0. Every 10th is super hard. To try them alone: ?challenge
//   resize()                the screen changed (optional)
//   pause(on)               the app went to the background or came back (optional)
//   powers [{id, name, icon (html), price}] and power(id): do it. Return false if it can't be used now: then it costs nothing.
//                           price is a step from the table in AGENTS.md; Puzzle Tower says how many coins that is now
//                           A promise is waited for, e.g. until the player has picked a target; cancel() calls that off
//   revive {name, price} and revive(): offered once after a lost level (optional)
// It returns {canvas, slot, hint, win, lose, area, redraw}.
export function play(game) {
  const inside = parent !== window, key = 'game-' + game.id + '-';
  const load = (k, d) => { try { return localStorage.getItem(k) ?? d } catch (e) { return d } }, save = (k, v) => { try { localStorage.setItem(k, v) } catch (e) {} };
  const tell = (type, more) => { if (inside) parent.postMessage({remix: 1, type, id: game.id, ...more}, '*') };
  // the normal levels and the challenge levels: each with its own place and its own failed tries on it
  const sets = ['', 'challenge-'].map(s => ({key: key + s, level: +load(key + s + 'level', 0) || 0, tries: +load(key + s + 'tries', 0) || 0})); let challenge = false, at = sets[0];
  const enter = on => { challenge = !!(on && game.challenge); at = sets[+challenge] };
  let number = 0, coins = 0, playing = false, revived = false, hard = 0, busy = null, run = 0, others = true, city = false, prices = {}; // prices: the coins for each step now
  let since = 0, counted = false; // one try counts once, and only from 10 s, so that nobody fails on purpose to skip
  const rank = () => challenge ? tough() : normal(), normal = () => game.hard?.(played(sets[0].level, game.levels)) || 0, tough = () => game.challenge ? sets[1].level % 10 === 9 ? 2 : 1 : 0, ranks = () => ({hard: normal(), tough: tough()}), times = () => (challenge ? TOUGH : TIMES)[hard];
  const place = l => challenge ? l % game.challenge : played(l, game.levels), cost = p => prices.power?.[p.price] ?? prices[p.price] ?? p.price * POWER, price = () => at.tries >= TRIES ? 0 : prices.skip ?? SKIP;
  const failed = () => { if (!counted && now() - since > 1e4) { counted = true; save(at.key + 'tries', ++at.tries) } }, passed = () => { save(at.key + 'level', ++at.level); save(at.key + 'tries', at.tries = 0) };
  let asking = false, away = false; // the question about skipping is open; the player is in the menu
  let seen = '', laid = ''; const size = () => [innerWidth, innerHeight, devicePixelRatio, Math.round(top.getBoundingClientRect().width)].join(), fit = () => { if (innerWidth && innerHeight) { seen = laid = size(); game.resize?.() } };
  const pause = () => game.pause?.(document.hidden || asking || away);

  const canvas = el('canvas', {id: 'board'}), fx = el('canvas', {id: 'fx', hidden: '', 'aria-hidden': 'true'});
  const top = el('div', {id: 'top'}, `<button class="ic" id="k-home" aria-label="${say(inside ? T.home : T.sound)}">${ICON.home}</button><div id="k-level"></div><div id="k-coins">${COIN}<b></b></div><div id="slot"></div>`);
  const bottom = el('div', {id: 'bottom'}, `<div id="k-hint" aria-live="polite" hidden></div><div id="powers"></div>`), card = el('div', {id: 'card', hidden: ''}), mark = el('div', {id: 'k-mark', hidden: ''});
  document.body.append(canvas, top, bottom, mark, card, fx);
  const cover = on => { card.hidden = !on; document.body.classList.toggle('carded', on) };
  const $ = id => document.getElementById(id), slot = $('slot');

  function showCoins(n) {
    const box = $('k-coins'); if (n > coins) { box.className = ''; void box.offsetWidth; box.className = 'bump' }
    coins = n; box.lastElementChild.textContent = n; if (!inside) save(key + 'coins', n); drawPowers();
  }
  function spend(n, on) { showCoins(coins - n); tell('spend', {n, on}) }
  let hintTimer = 0, lasting = ''; // a text with a time gives way to the lasting one again
  function hint(text, ms) { clearTimeout(hintTimer); if (!ms) lasting = text; $('k-hint').hidden = !text; if (text) $('k-hint').textContent = say(text); if (ms) hintTimer = setTimeout(() => hint(lasting), ms) }
  function tooPoor() { const b = $('k-coins'); b.className = ''; void b.offsetWidth; b.className = 'poor'; chime.nope(); hint(T.poor, 2600) }

  function drawPowers() {
    $('powers').innerHTML = `<button id="k-again" aria-label="${say(T.again)}">${ICON.again}</button>` + (game.powers || []).map(p =>
      `<button data-p="${p.id}" class="${busy === p.id ? 'on' : coins < cost(p) ? 'poor' : ''}" aria-label="${say(p.name)}: ${cost(p)}">${p.icon}<span>${COIN}${cost(p)}</span></button>`).join('') + `<button id="k-skip" ${price() ? '' : ' class="free"'} aria-label="${say(T.skip)}: ${price() || say(T.free)}">${ICON.skip}</button>`;
  }
  $('powers').onclick = async e => {
    const b = e.target.closest('button'); audio(); if (!b || !playing) return;
    if (b.id === 'k-again') { // one tap too many next to the power-ups must not cost the level
      if (b.className) { if (challenge && now() - since > 1e4) return askStay(); if (now() - since > 1e4) tell('fail', {again: true}); failed(); return begin() } // in a challenge that is a lost level, except right at the start
      b.className = 'on'; hint(T.sure, 2500); const own = run; return setTimeout(() => own === run && drawPowers(), 2500);
    }
    if (b.id === 'k-skip') return askSkip();
    const p = game.powers.find(p => p.id === b.dataset.p);
    if (busy) { const was = busy; game.cancel?.(); if (was === p.id) return }
    if (coins < cost(p)) return tooPoor();
    const own = run; busy = p.id; drawPowers();
    let ok = false; try { ok = await game.power(p.id) } finally { if (busy === p.id && own === run) busy = null }
    if (own === run && ok !== false) { chime.power(); buzz(15); spend(cost(p), p.id) } else drawPowers();
  };

  // skip this level or send the whole game away for a while; back: draws the card that was there before (after a lost level)
  function askSkip(back) {
    if (busy) game.cancel?.(); asking = true; pause(); const some = inside && others, close = () => { asking = false; back ? back() : cover(false) }, fee = price(), leave = prices.rest ?? REST, row = (id, name, n, go) => `<button class="btn${go}" id="${id}"${coins < n ? ' disabled' : ''}><span>${say(name)}</span><i>${n ? COIN + n : say(T.free)}</i></button>`;
    card.innerHTML = `<div class="lost ask"><h2>${say(game.name)}</h2>${coins < fee ? `<p>${say(T.poor)}</p>` : ''}${row('k-doskip', T.skip, fee, ' go')}${some ? row('k-rest', T.rest, leave, '') : ''}${challenge ? `<button class="btn" id="k-end">${say(T.end)}</button>` : ''}<button class="btn" id="k-keep">${say(back ? T.back : T.keep)}</button></div>`; cover(true);
    $('k-keep').onclick = () => { close(); pause() }; if (challenge) $('k-end').onclick = end;
    $('k-doskip').onclick = () => { if (!asking) return; audio(); run++; playing = false; busy = null; passed(); if (fee) spend(fee, 'skip'); asking = false; pause(); inside ? tell('skip', ranks()) : begin() };
    if (some) $('k-rest').onclick = () => { if (!asking) return; audio(); away = true; close(); pause(); spend(leave, 'rest'); tell('rest', {n: leave}) }; // the level waits as it is, for an undo
  }

  // a challenge goes on after a lost level for coins, otherwise it is over and the normal levels go on where they were
  const stayFee = () => prices[STAY] ?? STAY,  stayRow = () => `<button class="btn" id="k-stay"${coins < stayFee() ? ' disabled' : ''}><span>${say(T.stay)}</span>${COIN}${stayFee()}</button><button class="btn" id="k-end">${say(T.end)}</button>`;
  function end() { audio(); enter(false); tell('calm'); begin() }
  function onStay() { $('k-stay').onclick = () => { audio(); failed(); spend(stayFee(), 'stay'); begin() }; $('k-end').onclick = end }
  function askStay() {
    if (busy) game.cancel?.(); asking = true; pause(); drawPowers();
    card.innerHTML = `<div class="lost"><div><h2>${say(T.anew)}</h2><p>${say(T.ends)}</p></div>${stayRow()}<button class="btn go" id="k-keep">${say(T.keep)}</button></div>`; cover(true); onStay();
    $('k-keep').onclick = () => { asking = false; cover(false); pause() };
  }

  async function begin() {
    const own = ++run; asking = false; pause(); if (busy) { game.cancel?.(); busy = null } cover(false); bits = null; fx.hidden = mark.hidden = true; hint(''); revived = false; playing = true;
    since = now(); counted = false; tell('try', {level: place(at.level), challenge}); hard = rank(); showLevel(); drawPowers();
    const info = await game.start(place(at.level), challenge); if (own !== run) return; if (!game.hard && info?.hard) { hard = 1; showLevel() } // games from before hard(level)
    since = now(); if (hard) announce(own);
  }
  function showLevel() { $('k-level').className = hard ? 'h' + hard : ''; $('k-level').innerHTML = `<span>${challenge ? ICON.fire : ''}${say(T.level)} ${number || at.level + 1}</span>` + (hard ? `<small>${say(T.hard)[hard]}</small>` : '') }
  // says it once, over the board and without stopping the game; with the skyline the level has to open first
  function announce(own) {
    setTimeout(() => { if (own !== run || !playing) return; mark.className = 'h' + hard; mark.innerHTML = `<b>${say(T.hard)[hard]}</b><span>${COIN}×${times()}</span>`; mark.hidden = false; setTimeout(() => { if (own === run) mark.hidden = true }, 1800) }, city ? 900 : 300);
  }
  function win(stars) {
    if (!playing) return; playing = false; if (asking) { asking = false; pause() } cover(false); const own = run; if (busy) { game.cancel?.(); busy = null }
    stars = Math.max(1, Math.min(3, stars)); const was = place(at.level); passed(); mark.hidden = true;
    const gain = ALONE * times(); after = null; tell('won', {stars, ...ranks(), level: was, challenge}); hint('');
    chime.win(); buzz([15, 60, 15, 60, 50]);
    setTimeout(() => { if (own === run) confetti(fx, stars) }, 200);
    const rating = `<div id="stars" role="img" aria-label="${stars} ${say(T.stars)}">${[0, 1, 2].map(i => STAR(i >= stars)).join('')}</div><h2>${say(T.praise)[stars - 1]}</h2>`, pop = () => [...$('stars').children].forEach((s, i) => s.style.animationDelay = (city ? .05 : .2) + i * .15 + 's');
    if (city) { card.innerHTML = `<div class="bare">${rating}</div>`; pop(); cover(true); return }
    setTimeout(() => {
      if (own !== run) return;
      card.innerHTML = `<div>${rating}<div id="gain">${COIN}+${gain}</div>
        <button class="btn go" id="k-next"><span>${say(T.next)}<small></small></span></button><button class="btn" id="k-same" hidden></button></div>`;
      pop();
      cover(true); showCoins(coins + gain); for (let i = 0; i < stars + 1; i++) chime.coin(i + 5); showAfter();
      $('k-next').onclick = () => { audio(); inside ? tell('next', {same: false}) : begin() }; $('k-same').onclick = () => { audio(); tell('next', {same: true}) };
    }, 900);
  }
  let after = null; // what Puzzle Remix has planned next
  function showAfter() {
    if (!after || !$('k-next')) return; const name = say(game.name), text = (k, ...a) => say(T[k]).replace(/\{(\d)\}/g, (_, i) => a[i]);
    $('k-next').querySelector('small').textContent = say(T.up) + ': ' + after.name;
    $('k-same').hidden = after.others === false; if (after.bonus) { $('gain').lastChild.data = `+${after.gain}`; showCoins(after.coins) } $('k-same').textContent = text('same', name);
  }
  function onRevive(r) { $('k-revive').firstChild.textContent = say(r.name); $('k-revive').disabled = coins < cost(r); $('k-revive').onclick = () => { audio(); revived = true; playing = true; cover(false); spend(cost(r), 'revive'); chime.power(); game.revive.go() } }
  function lose(title, text) {
    if (!playing) return; playing = false; failed(); tell('fail', {again: false}); mark.hidden = true; drawPowers(); if (asking) { asking = false; pause() } cover(false); const own = run, r = revived ? null : game.revive; if (busy) { game.cancel?.(); busy = null } hint(''); chime.lost();
    setTimeout(() => {
      if (own !== run) return;
      if (challenge) {
        card.innerHTML = `<div class="lost"><div><h2></h2><p>${say(T.ends)}</p></div>${r ? `<button class="btn go" id="k-revive"><span></span>${COIN}${cost(r)}</button>` : ''}${stayRow()}</div>`;
        card.querySelector('h2').textContent = say(title); cover(true); if (r) onRevive(r); else $('k-stay').classList.add('go'); return onStay();
      }
      (function draw() {
      card.innerHTML = `<div class="lost"><div><h2></h2><p></p></div>${r ? `<button class="btn go" id="k-revive"><span></span>${COIN}${cost(r)}</button>` : ''}<button class="btn${r ? '' : ' go'}" id="k-retry">${say(T.retry)}</button><div class="pair"><button class="btn" id="k-ask">${say(T.skipShort)}${price() ? '' : ' · ' + say(T.free)}</button>${inside && others ? `<button class="btn" id="k-other">${say(T.other)}</button>` : ''}</div></div>`;
      card.querySelector('h2').textContent = say(title); card.querySelector('p').textContent = say(text || ''); cover(true);
      if (r) onRevive(r);
      $('k-ask').onclick = () => askSkip(draw); $('k-retry').onclick = () => { audio(); begin() }; if (inside && others) $('k-other').onclick = () => tell('other');
      })();
    }, 600);
  }

  const home = $('k-home'), icon = () => { if (!inside) home.innerHTML = sound ? ICON.snd : ICON.mute };
  home.onclick = () => { if (inside) return tell('home'); sound = !sound; save('remix-sound', sound ? 1 : 0); icon() };
  addEventListener('pointerdown', () => { audio(); mark.hidden = true }, true); // the first touch is for the board
  // the board always fits the screen. A phone that brings the app back can measure too early or say nothing about a new size, so
  // the sizes the canvas (`seen`) and the board (`laid`) were made for are compared all the time. Without a size the frame is out of sight and nothing is laid out
  const check = () => { if (!document.hidden && innerWidth && innerHeight && (size() !== seen || size() !== laid)) fit() };
  addEventListener('resize', fit); addEventListener('pageshow', fit); addEventListener('pointerdown', check, true); setInterval(check, 400);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) fit(); pause() });
  canvas.addEventListener('contextrestored', fit); // the browser threw the picture away meanwhile
  const ready = f => innerWidth && innerHeight ? f() : setTimeout(ready, 100, f);
  for (const n of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(n, e => e.preventDefault());

  const inset = v => ['t', 'r', 'b', 'l'].forEach((s, i) => document.documentElement.style.setProperty('--' + s, v[i] + 'px'));
  if (inside) {
    addEventListener('message', e => {
      const m = e.data; if (e.source !== parent || !m || m.remix !== 1) return;
      if (m.type === 'start') { coins = 1e9; sound = m.sound; vib = m.vib; number = m.number; others = m.others !== false; city = !!m.city; away = false; prices = m.prices || {}; enter(m.challenge); inset(m.insets); showCoins(m.coins); ready(() => { fit(); begin() }) }
      else if (m.type === 'after') { after = m; showAfter() }
      else if (m.type === 'insets') { inset(m.insets); fit() }
      else if (m.type === 'pause') {
        away = m.on; pause(); if (m.on) return; sound = m.sound; vib = m.vib;
        if (m.coins !== undefined) { prices = m.prices || {}; showCoins(m.coins); others = m.others !== false; number = m.number; showLevel() }
      }
    });
  } else { sound = load('remix-sound', '1') === '1'; icon(); enter(/[?&]challenge\b/.test(location.search)); showCoins(+load(key + 'coins', 100)) }
  // the game registers its canvas first, then it is started
  setTimeout(() => inside ? tell('hello', ranks()) : ready(() => { fit(); begin() }));

  return {
    canvas, slot, hint, win, lose, get playing() { return playing },
    // the part of the screen that is free for the board; set the hint first, it takes room too
    area() { laid = size(); const a = top.getBoundingClientRect(), b = bottom.getBoundingClientRect(), x = 10; return {x, y: a.bottom + 8, w: innerWidth - 2 * x, h: Math.max(80, b.top - a.bottom - 18)} },
    // fits the canvas to the screen and returns its 2D context scaled to CSS pixels
    fit2d() { seen = size(); const k = Math.min(3, devicePixelRatio || 1); canvas.width = Math.round(innerWidth * k); canvas.height = Math.round(innerHeight * k); const c = canvas.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); return c },
  };
}
