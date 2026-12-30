// Anonymous statistics for the developer's dashboard (stats/). Counts on the phone what happens, and sends the sums now and then
// as one report. The server's answer says when the next one is welcome: soon with few players, rarely with many.
// The game never waits for any of this: without a network, or with a full server, the sums stay on the phone and go later.
// Nothing here says who somebody is: no name, no id of the phone. (Shared links have a random code: only those who come through one name it.) Returning players are counted by "first played n days ago".
// No screen in here, so stats/test.mjs can check it.
//
// A report: {i, r}. i: a number for this report, so that it counts once even if it is sent twice. r: rows [day, game, key, ...numbers]
//   game '' (all games):  new, old, back:<n>  a phone played for the first time, was already playing before there were statistics, or came back n days after its first one: once a day   earned  coins from shops
//   n<level>, c<level>    a level or challenge level, counted from 0; the numbers are F below
//   ask:<id> [shown, share tapped, shared, closed]  a question to share the game, see asks.js; 0 is the share button in the menu
//   wish:<id> [shown, sent, closed]  a window for wishes and feedback, see wishes.js; 0 is the one in the settings. What was written goes by itself, see mailer
//   in:<code>-<id> [1, 1, 1]  this phone is new here through a shared link: opened, won a level, won ten. The code is the random one in the link
//   lag:<kind>[-<rooms>][@<version>] [...]  how smoothly it moved on this kind of phone, the numbers are L in lag.js; game '' is the tower, with its size
//   got:<levels> [1, late]  this phone has won so many levels (STEPS), once each, counted for the day it played first. late: it is from before this was counted, so others of that day may be missing
//   tower:<rooms> [1]     a phone that played today has a tower of this many rooms or more (SIZES). When it grows on the same day it is taken back and counted for the new size
//   phone                 this game was played on this phone today   use:<what> [times, coins]  power-ups, skip, rest, stay, revive, swap, less
export const F = ['begun', 'tries', 'first', 'won', 'lost', 'again', 'skipped', 'left', 'seconds', 'coins']; // first: won without failing. left: not gone on with after going to the menu or closing the game
export const STEPS = [1, 5, 10, 25, 50, 100, 250, 500, 1000], SIZES = [0, 10, 25, 50, 100, 250, 500, 1000];
const MOST = 300, WAITING = 3000, LONGEST = 36e5; // rows per report; rows kept without a network; the longest wait after an error
// env: {get, set, post, now, day, random}   get, set: the saved text   post(text) -> {next (seconds), keep}, throws without an answer
export function reporter(env, playedBefore) {
  let s = {first: null, day: null, games: [], cur: {}, cells: {}, out: null, last: 0, next: 0, errors: 0}; try { s = {...s, ...JSON.parse(env.get() || '{}')} } catch (e) {}
  let run = null, at = 0, busy = false; // run: the level on the screen, at: since when the clock runs, 0 while it stands
  const store = () => env.set(JSON.stringify(s)), today = () => env.day();
  function add(day, game, key, ...n) { const k = day + '|' + game + '|' + key, c = s.cells[k] || (Object.keys(s.cells).length < WAITING ? s.cells[k] = [] : []); n.forEach((x, i) => c[i] = (c[i] || 0) + x) }
  const count = (name, n = 1, day = today(), r = run) => { const i = F.indexOf(name); add(day, r.game, r.key, ...Array(i).fill(0), n) };
  const clock = on => { if (at && run) count('seconds', Math.min(1800, Math.round((env.now() - at) / 1000))); at = on ? env.now() : 0 };
  function here(game) { // the first thing on a day
    const d = today(); if (s.day !== d) { add(d, '', s.first === null ? playedBefore ? 'old' : 'new' : s.first < 0 ? 'old' : 'back:' + Math.max(0, d - s.first), 1); if (s.first === null) { s.first = playedBefore ? -1 : d; s.steps = 0 } s.day = d; s.games = [] }
    if (game && !s.games.includes(game)) { s.games.push(game); add(d, game, 'phone', 1) }
  }
  const cur = () => run && s.cur[run.game + run.key[0]], stay = c => { if (c.left != null) { count('left', -1, c.left); c.left = null } };
  const self = {
    begin(game, level, challenge) { // a try, the first one or another
      clock(false); here(game); run = {game, key: (challenge ? 'c' : 'n') + (level | 0)}; let c = cur();
      if (c?.key !== run.key) { c = s.cur[game + run.key[0]] = {key: run.key, fails: 0, left: null}; count('begun') }
      stay(c); count('tries'); clock(true); store();
    },
    fail(again) { const c = cur(); if (!c) return; c.fails++; count(again ? 'again' : 'lost'); store() },
    won() { const c = cur(); if (!c) return; clock(false); stay(c); count('won'); if (!c.fails) count('first'); delete s.cur[run.game + run.key[0]]; run = null; store(); self.send() },
    skipped() { const c = cur(); if (!c) return; clock(false); stay(c); count('skipped'); delete s.cur[run.game + run.key[0]]; run = null; store(); self.send() },
    leave() { const c = cur(); if (!c || !at) return; clock(false); if (c.left == null) { c.left = today(); count('left') } store() }, // to the menu, or the app was closed
    back(game) { const k = run?.game === game ? run : null; if (!k || !cur()) return; here(game); stay(cur()); clock(true); store() }, // the same level goes on
    resume(game, dare) { const c = s.cur[game + (dare ? 'c' : 'n')]; run = c ? {game, key: c.key} : null; self.back(game) },
    spent(game, what, coins, times = 1) { here(game); add(today(), game, 'use:' + what, times, coins); // times -1: undone
      if (run?.game === game && cur()) count('coins', coins); store() },
    earned(coins) { here(); if (coins) add(today(), '', 'earned', coins); store() },
    ask(id, what) { here(); add(today(), '', 'ask:' + id, ...Array(what).fill(0), 1); store() },
    wish(id, what) { here(); add(today(), '', 'wish:' + id, ...Array(what).fill(0), 1); store() },
    came(from, what) { here(); add(today(), '', 'in:' + from, ...Array(what).fill(0), 1); store() },
    lag(game, key, sums, version) { here(); add(today(), game, 'lag:' + key + (version ? '@' + version : ''), ...sums); store() }, // it stays with the version it was measured in, however late it is sent
    progress(won, rooms) { // after a try has begun and after a win
      if (s.first === null || s.day !== today()) return; const size = SIZES.findLast(x => rooms >= x), was = s.size?.[0] === s.day ? s.size[1] : null;
      if (s.first >= 0) { if (s.steps == null) { s.steps = 0; s.late = 1 } for (const n of STEPS) if (n > s.steps && won >= n) { add(s.first, '', 'got:' + n, 1, s.late || 0); s.steps = n } } // -1: already played before there were statistics, nobody knows since when
      if (size !== was) { if (was !== null) add(s.day, '', 'tower:' + was, -1); add(s.day, '', 'tower:' + size, 1); s.size = [s.day, size] } store();
    },
    // closing: the app goes to the background, maybe for good. Then a fifth of the wait is enough
    async send(closing) {
      const t = env.now(); if (busy) return; if (s.next - t > 2 * 864e5) s.next = 0; // the phone's clock was changed
      if (t < (closing && !s.errors ? s.last + (s.next - s.last) / 5 : s.next)) return;
      if (!s.out) {
        const keys = Object.keys(s.cells).slice(0, MOST); if (!keys.length) return;
        s.out = {i: Math.floor(t / 1000) * 2 ** 20 + Math.floor(env.random() * 2 ** 20), r: keys.map(k => { const [d, g, key] = k.split('|'), n = s.cells[k].slice(); delete s.cells[k]; return [+d, g, key, ...Array.from(n, x => x || 0)] }).filter(r => r.slice(3).some(Boolean))};
        if (!s.out.r.length) { s.out = null; return store() }
      }
      busy = true; s.last = t; s.next = t + 6e4; store(); // saved before sending: if the app dies now, the same report goes again and is counted once
      try {
        const a = await env.post(JSON.stringify(s.out)), wait = Math.max(30, Math.min(86400, +a.next || 60)) * 1000 * (.9 + env.random() * .2);
        if (!a.keep) s.out = null; s.errors = 0; s.next = env.now() + wait; if (!a.keep && Object.keys(s.cells).length >= MOST) s.next = env.now() + 5000; // much was waiting: go on soon
      } catch (e) { s.errors++; s.next = env.now() + Math.min(LONGEST, 6e4 * 2 ** (s.errors - 1)) }
      busy = false; store();
    },
    // the network is back: no need to wait any longer because of errors
    online() { if (s.errors) { s.errors = 0; s.next = 0 } return self.send() },
    off() { s = {...s, cells: {}, out: null, cur: {}, games: []}; run = null; at = 0; store() },
  };
  return self;
}
// in the page: only at the real addresses, and not for our own test robots (?report turns it on for a test)
export function pageReporter(playedBefore, load, save) {
  const test = /[?&]report\b/.test(location.search); if (!test && (!/^(dev\.)?puzzle-tower\.app$/.test(location.hostname) || navigator.webdriver)) return {...stub, possible: false};
  const real = reporter({
    get: () => load('report', ''), set: v => save('report', v), now: () => Date.now(), random: Math.random, day: () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5),
    post: async text => { const r = await fetch('report', {method: 'POST', body: text, keepalive: true, credentials: 'omit', cache: 'no-store'}); if (!r.ok) throw Error(r.status); return r.json() },
  }, playedBefore);
  let on = load('stats', '1') === '1'; addEventListener('online', () => on && real.online());
  const api = {possible: true, get on() { return on }, set on(v) { on = v; save('stats', v ? 1 : 0); if (!v) real.off() }};
  for (const k of Object.keys(real)) api[k] = (...a) => { if (on) try { return real[k](...a) } catch (e) {} };
  return api;
}
const stub = Object.fromEntries(['begin', 'fail', 'won', 'skipped', 'leave', 'back', 'resume', 'spent', 'earned', 'ask', 'wish', 'came', 'lag', 'progress', 'send', 'online', 'off'].map(k => [k, () => {}]));

// What players write to us (wishes.js): each message goes by itself to the same address, {i, m: {w: window, text, de, n: levels won}}.
// Nothing connects it with the statistics or with another message. It waits on the phone until the server says that it has it.
const LETTERS = 10; // waiting on the phone; more push out the oldest
// env: {get, set, post, now, random} as above
export function mailer(env) {
  let l = [], busy = false, next = 0, errors = 0; try { const x = JSON.parse(env.get() || '[]'); if (Array.isArray(x)) l = x } catch (e) {} const store = () => env.set(l.length ? JSON.stringify(l) : null);
  const self = {
    write(m) { l.push({i: Math.floor(env.now() / 1000) * 2 ** 20 + Math.floor(env.random() * 2 ** 20), m}); l = l.slice(-LETTERS); store(); return self.send() },
    async send() {
      if (busy || !l.length || env.now() < next && next - env.now() < 2 * LONGEST) return; busy = true;
      try { while (l.length) { const x = l[0], a = await env.post(JSON.stringify(x)); if (!a.got) throw Error('later'); errors = 0; l = l.filter(y => y !== x); store() } }
      catch (e) { next = env.now() + Math.min(LONGEST, 6e4 * 2 ** errors++) }
      busy = false;
    },
    online() { next = errors = 0; return self.send() },
  };
  return self;
}
// in the page: at the same addresses as the statistics, but it doesn't matter if those are turned off
export function pageMailer(load, save) {
  if (!/[?&]report\b/.test(location.search) && (!/^(dev\.)?puzzle-tower\.app$/.test(location.hostname) || navigator.webdriver)) return {write() {}, send() {}};
  const m = mailer({get: () => load('mail', ''), set: v => save('mail', v), now: () => Date.now(), random: Math.random, post: async body => { const r = await fetch('report', {method: 'POST', body, keepalive: true, credentials: 'omit', cache: 'no-store'}); if (!r.ok) throw Error(r.status); return r.json() }});
  addEventListener('online', () => m.online()); m.send(); return m;
}
