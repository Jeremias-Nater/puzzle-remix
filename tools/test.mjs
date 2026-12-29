// node tools/test.mjs [screenshot folder]               everything: rules, the menu with small stand-in games, every game
// node tools/test.mjs --menu [screenshot folder]        the menu alone; --games [screenshot folder]: everything but the menu
// node tools/test.mjs --game <id> [screenshot folder]   one game (quick)
import {availableParallelism} from 'node:os'; import {Worker} from 'node:worker_threads';
import assert from 'node:assert'; import {readFileSync, readdirSync, existsSync, mkdirSync} from 'node:fs'; import {createServer} from 'node:http'; import {createRequire} from 'node:module'; import {extname} from 'node:path';
import {moving} from './test-move.mjs'; import * as M from '../mix.js'; import * as S from '../skyline/rules.js'; import {prices, swapPrice, BASE} from '../prices.js';
const root = new URL('..', import.meta.url).pathname, args = process.argv.slice(2), only = args[0] === '--game' ? args.splice(0, 2)[1] : null, menus = args[0] === '--menu' && args.shift(), games = args[0] === '--games' && args.shift(), shots = args[0]; if (shots) mkdirSync(shots, {recursive: true});
const solve = {}, ids = [];
for (const path of JSON.parse(readFileSync(root + 'games.json'))) { const {id} = JSON.parse(readFileSync(root + path + '/game.json')), T = await import(root + path + '/test.mjs'); if (only && id !== only) continue; ids.push(id); solve[id] = T.solve }
assert(ids.length, 'no such game: ' + only);
// what only calculates, each processor taking the next part: the rules of every game, and that nothing in the skyline pokes through a wall
const worker = (name, code) => () => new Promise((ok, no) => new Worker(code, {eval: true}).on('error', e => { console.error(name); no(e) }).on('exit', c => c ? no(Error(name)) : ok())), at = f => JSON.stringify(new URL('../' + f, import.meta.url).href), PARTS = 4;
{ const left = menus ? [] : [...ids.map(id => worker('rules of ' + id, `import(${at('games/' + id + '/test.mjs')}).then(T => T.rules())`)), ...Array.from({length: PARTS}, (_, i) => worker('something pokes through a wall', `import(${at('tools/clips.mjs')}).then(async C => require('node:assert').deepEqual(await C.clips(${JSON.stringify(ids)}, ${i}, ${PARTS}), {}))`))];
  await Promise.all(Array.from({length: Math.max(2, availableParallelism())}, async () => { while (left.length) await left.shift()() })) }
{ const ids = ['a', 'b', 'c'], s = M.fresh(); M.goTo(s, 'a'); const seen = []; for (let i = 0; i < 30; i++) { seen.push(s.current); M.advance(s, ids, true) }
  for (let i = 1; i < 30; i++) assert(seen[i] !== seen[i - 1]); assert(ids.every(i => seen.filter(x => x === i).length === 10));
  for (let i = 0; i < 4; i++) { M.pick(s, 'a'); assert.equal(s.current, 'a'); M.advance(s, ids, true); assert(s.current !== 'a') } // the same game again, by hand
  assert.equal(M.following(s, ids, 'a', 'b'), 'c'); assert.equal(M.following(s, ids, 'c', 'a'), 'b'); assert.equal(M.following(s, ['a'], 'a', 'a'), null); M.pick(s, 'c'); M.advance(s, ids, true);
  // a break: 30 levels, longer when it is sent away again without a win, back to 30 after a win
  const away = () => { let n = 0; while (M.isPaused(s, 'a')) { assert(s.current !== 'a'); M.advance(s, ids, true); n++ } return n };
  M.pick(s, 'a'); const undo = M.rest(s, ids, 'a'); assert.equal(M.following(s, ids, 'c', 'b'), 'a'); assert.equal(M.following(s, ids, 'a', 'x'), 'b'); undo(); assert(!M.isPaused(s, 'a') && !s.breaks.a);
  for (const n of [30, 60, 120, 120]) { M.goTo(s, 'a'); assert(M.rest(s, ids, 'a')); assert.equal(away(), n) }
  M.pick(s, 'a'); M.advance(s, ids, false); assert(M.rest(s, ids, 'a')); M.pick(s, 'a'); assert(!M.isPaused(s, 'a')); M.advance(s, ids, true); assert(M.rest(s, ids, 'a')); assert.equal(away(), 30);
  assert(M.rest(s, ids, 'a') && M.rest(s, ids, 'b')); assert(!M.rest(s, ids, 'c')) }
// all games have a hard level at the same time: they come at least 3 levels apart, and none is lost
{ const ids = ['a', 'b', 'c', 'd', 'e'], s = M.fresh(), lv = {}, at = []; M.goTo(s, 'a'); const hard = l => l % 10 === 9 ? 1 : 0;
  for (let i = 0; i < 1000; i++) { const id = s.current, l = lv[id] = (lv[id] ?? -1) + 1; if (hard(l)) at.push(i); M.advance(s, ids, true, undefined, hard(l + 1)) } assert(at.length > 80); for (let i = 1; i < at.length; i++) assert(at[i] - at[i - 1] >= M.HARD_GAP, at[i - 1] + ' ' + at[i]); assert(Object.values(lv).every(l => l > 150)) }
// the challenge of a game: offered after a hard win, not again for two hard wins after a "not now", and only by games that have one
{ const ids = ['a', 'b'], s = M.fresh(); s.hard.a = 1; assert(!M.offers(s, 'a')); s.tough.a = 1; assert(M.offers(s, 'a')); s.quiet.a = M.QUIET; assert.deepEqual([1, 2, 3].map(() => M.offers(s, 'a')), [false, false, true]); s.hard.a = 0; assert(!M.offers(s, 'a')); assert.equal(M.hardOf(s, 'a'), 0);
  s.mode.a = 1; assert.equal(M.hardOf(s, 'a'), 1); assert(!M.offers(s, 'a')); M.goTo(s, 'a'); M.advance(s, ids, true, undefined, 0, 2); assert.equal(M.hardOf(s, 'a'), 2); assert.equal(s.lastHard, 1); s.tough.a = 0; assert(!M.inMode(s, 'a')) }
assert.deepEqual([[30, 1, true], [30, 2, true]].map(a => S.pay(...a)), [20, 30]); assert.match(readFileSync(root + 'kit/kit.js', 'utf8'), new RegExp('TOUGH = \\[' + S.TOUGH.join(', ') + '\\]'));
// shown less often: left out for 2, 4, then at most 8 rounds, never for good; a win of it takes one step back
{ const ids = ['a', 'b', 'c', 'd'], s = M.fresh(); M.goTo(s, 'a'); let at = 'b'; const gap = () => { let n = 0; do { at = M.offer(s, ids, at, 'a'); n++ } while (at !== 'b' && n < 99); return n };
  assert.equal(gap(), 3); const undo = M.less(s, 'b'); undo(); assert.equal(gap(), 3); for (const n of [2, 4, 8, 8]) { M.less(s, 'b'); at = 'b'; gap(); assert.equal(gap(), 2 * n + 3) } for (const n of [4, 2, 0]) { M.goTo(s, 'b'); M.advance(s, ids, true); assert.equal(s.less.b?.n || 0, n) }
  M.less(s, 'b'); assert.equal(M.offer(s, ['a', 'b'], 'a', 'a'), 'b'); const n = {}; for (let i = 0; i < 400; i++) { const id = M.advance(s, ids, false); n[id] = (n[id] || 0) + 1 } assert(n.b > 10 && n.b < n.c * .7, JSON.stringify(n)) }
assert.deepEqual([['snake', true], ['snake', false], ['piggy', true], ['piggy', false]].map(a => S.builds(...a)), [2, 1, 1, 1]);
// the skyline: shops and residents by wins, rooms for wins from before there was a skyline, saving
assert.deepEqual([1, 2, 30, 100, 300, 1000].map(S.shops), [0, 1, 10, 20, 37, 95]); assert.equal(S.PER, 500); assert.equal(S.people(300), 7851); assert.equal(S.rank(0).en, 'Camp');
// only the shops pay: half as much again on a hard level, twice on a super hard one
assert.deepEqual([[0, 2], [1, 0], [2, 0], [2, 1], [30, 0], [30, 1], [30, 2], [300, 1], [300, 2]].map(a => S.pay(...a)), [0, 0, 1, 2, 10, 15, 20, 56, 74]); assert.match(readFileSync(root + 'kit/kit.js', 'utf8'), new RegExp('TIMES = \\[' + S.TIMES.join(', ') + '\\]'));
{ const l = S.rooms(['a'], {a: 3, b: 2}); assert.equal(l.length, 5); assert.equal(l.filter(x => x === 'b').length, 2); assert.equal(l[4], 'a'); assert.notEqual(l[0], l[1]); assert.deepEqual(S.unpack(S.pack(l)), l); assert.deepEqual(S.rooms(l, {a: 3, b: 2}), l); assert.deepEqual(S.unpack('x'), []);
  assert.deepEqual(S.levels(['a', 'b', 'a', 'a'], {a: [7, 9]}), [0, 0, 7, 9]); assert.deepEqual(S.levels(['a', 'a']), [0, 1]); assert.deepEqual(S.levels([], {a: [1]}), []) }
// prices: the first ones up to 100 wins, then in step with the shops; small even steps, never down, power-ups stay below a skip
{ const list = n => { const p = prices(n); return [...BASE.map(x => p[x]), p.skip, p.rest] }; assert.deepEqual([0, 99, 100, 1000, 4000].map(list), [[5, 15, 25, 40, 50, 60, 100], [5, 15, 25, 40, 50, 60, 100], [5, 15, 25, 40, 50, 70, 110], [25, 70, 120, 190, 240, 335, 525], [85, 260, 430, 690, 865, 1210, 1900]]);
  for (let n = 0; n < 9000; n++) { const p = list(n), q = list(n + 1); assert(p.every((x, i) => x % 5 === 0 && (!i || x > p[i - 1]))); q.forEach((x, i) => assert([0, 5, 10].includes(x - p[i]), n + ' wins')); if (n >= 100) assert(p[5] / S.pay(n) > 3.2 && p[5] / S.pay(n) < 3.8) } }
assert.deepEqual([0, 30, 145, 165, 1000].map(swapPrice), [5, 10, 25, 25, 95]);
// "Reduce motion", on in many iPhones, never makes a game or the tower jump to the end: only the kit asks for it, and calm stays false
for (const f of ['remix.js', 'index.html', 'kit/kit.css', ...ids.flatMap(id => readdirSync(root + 'games/' + id, {recursive: true}).filter(f => /\.(js|css|html)$/.test(f) && f !== 'kit.js').map(f => 'games/' + id + '/' + f))]) assert(!/prefers-reduced-motion/.test(readFileSync(root + f)), f + ' decides about reduced motion itself');
assert.match(readFileSync(root + 'kit/kit.js', 'utf8'), /calm = false/);
// after a game's last level it goes on at level 101, and hard levels keep their rhythm
{ const src = readFileSync(root + 'kit/kit.js', 'utf8'), played = (0, eval)(src.match(/export const played = (.*);/)[1]); assert.deepEqual([[999, 1000], [1000, 1000], [1899, 1000], [1900, 1000], [5000, 5000], [70, 60]].map(a => played(...a)), [999, 100, 999, 100, 100, 10]); for (const id of ids) { assert.equal(readFileSync(root + 'games/' + id + '/kit.js', 'utf8').match(/KIT = (\d+)/)[1], src.match(/KIT = (\d+)/)[1], 'old kit: ' + id) } }
// no game reaches outside its folder
for (const id of ids) { const p = 'games/' + id; assert(existsSync(root + p + '/kit.js')); for (const f of readdirSync(root + p, {recursive: true})) if (/\.(js|html|css)$/.test(f)) assert(!/(from|src=|href=|fetch\(|url\()\s*["'(]?(\.\.\/\.\.|\/|https?:)/.test(readFileSync(root + p + '/' + f, 'utf8')), p + '/' + f) }
// German and English: no text without German, no "ß", and only base.js and the kit decide the language
{ const dirs = ['', 'kit/', 'skyline/', ...ids.map(id => 'games/' + id + '/')], files = dirs.flatMap(d => readdirSync(root + d, {recursive: d.startsWith('games/')}).filter(f => /\.(js|html|json)$/.test(f) && !/three\.js$|levels\//.test(f)).map(f => d + f));
  for (const f of files) { const s = readFileSync(root + f, 'utf8'), n = r => (s.match(r) || []).length; assert(!s.includes('ß'), 'ß in ' + f); assert.equal(n(/[{ ]"?en"?: ?['"`[]/g), n(/[, ]"?de"?: ?['"`[]/g), 'a text without its other language in ' + f); if (!/(^base|\/kit)\.js$/.test(f)) assert(!/navigator\.lang/.test(s), 'own language check in ' + f) } }
await import('../stats/test.mjs');
console.log('rules ok', Math.round(performance.now() / 1000) + ' s');

const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json'};
// serves the folder below /puzzle-remix/ as GitHub Pages does. With `list`, the games are small stand-ins made from the template
async function serve(list) {
  const read = p => { const m = list && p.match(/^games\/(\w+)\/(.+)$/); if (list && p === 'games.json') return JSON.stringify(list.map(i => 'games/' + i)); if (!m) return readFileSync(root + p); if (!list.includes(m[1]) || m[1] === 'broken' && m[2] === 'game.js') throw Error(); return existsSync(root + 'kit/template/' + m[2]) ? readFileSync(root + 'kit/template/' + m[2], 'utf8').replaceAll('GAME_ID', m[1]).replaceAll('GAME_NAME', 'Game ' + m[1]) : readFileSync(root + 'kit/' + m[2]) };
  const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]).replace(/^\/puzzle-remix\//, ''); if (!p || p.endsWith('/')) p += 'index.html'; try { const b = read(p); r.writeHead(200, {'content-type': types[extname(p)] || 'text/plain'}); r.end(b) } catch (e) { r.writeHead(404); r.end() } }); await new Promise(ok => srv.listen(0, ok));
  return {url: 'http://localhost:' + srv.address().port + '/puzzle-remix/', close: () => srv.close()};
}
const {chromium} = createRequire(import.meta.url)('playwright'), b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
async function player(name, more) {
  const ctx = await b.newContext({...more, viewport: {width: 390, height: 844}, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'de-CH'}), p = await ctx.newPage(), errors = []; let k = 0;
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && errors.push(m.text() + ' ' + m.location().url));
  // plays this game from the menu: the big button, or the other one, which is made to show it
  const choose = async id => { if (await p.getAttribute('#play', 'data-id') === id) return p.tap('#play'); await p.evaluate(id => offer(id), id); assert.equal(await p.getAttribute('#other', 'data-id'), id); await p.tap('#other') };
  return {ctx, p, errors, choose, wait: ms => p.waitForTimeout(ms), shot: async n => shots && p.screenshot({path: `${shots}/${name}-${String(++k).padStart(2, '0')}-${n}.png`}), coins: () => p.evaluate(() => +localStorage['remix-purse']), st: () => p.evaluate(() => JSON.parse(localStorage['remix-state'])),
    frame: async () => { await p.waitForFunction(() => document.querySelector('#home').hidden && !document.querySelector('#wipe.on') && [...document.querySelectorAll('#stage iframe')].some(f => !f.className), null, {timeout: 25000}); await p.waitForTimeout(150); return (await p.$('#stage iframe:not(.wait):not(.park):not(.moving)')).contentFrame() }};
}

// one game: alone, at a late level, then in the mix with a power-up
async function game(id) {
  const {url, close} = await serve(), {ctx, p, errors, wait, shot, coins, st, frame, choose} = await player(id);
  await p.goto(url + 'games/' + id + '/'); await wait(1200); await shot('start'); for (const x of await p.$$eval('#powers [data-p] span', l => l.map(e => +e.textContent))) assert(BASE.includes(x), 'a first price from the table: ' + x); await solve[id](p, p.mainFrame(), 0); await p.waitForSelector('#k-next', {timeout: 90000}); await wait(700); await shot('won'); assert.equal(await p.evaluate(id => +localStorage['game-' + id + '-coins'], id), 110); assert.equal(await p.evaluate(() => localStorage['remix-purse'] ?? null), null, 'a game by itself leaves the purse alone');
  await p.evaluate(id => { localStorage['game-' + id + '-level'] = 59 }, id); await p.reload(); await wait(1500); await shot('level-60'); await p.evaluate(id => { localStorage['game-' + id + '-level'] = 1 }, id);
  await p.goto(url + 'games/' + id + '/?challenge'); await wait(1200); if (await p.$('#k-level .fire')) { await shot('challenge'); await solve[id](p, p.mainFrame(), 0, true); await p.waitForSelector('#k-next', {timeout: 180000}); assert.equal(await p.evaluate(id => localStorage['game-' + id + '-challenge-level'], id), '1') } // only games that have challenge levels
  await p.goto(url); await p.waitForFunction(() => self.skyline, null, {timeout: 30000}); await choose(id); const f = await frame(); await wait(500); assert.equal((await st()).current, id); const before = await coins();
  const list = await f.$$eval('#powers [data-p]', l => l.map(b => b.dataset.p)); for (const x of list) { if (await coins() < before) break; await f.tap(`#powers [data-p="${x}"]`); await wait(400) } if (list.length) assert(await coins() < before, 'power costs'); await shot('power');
  assert.deepEqual(errors, []); console.log(id + ' ok'); await ctx.close(); close();
}

// the menu and the kit: city with the skyline, otherwise as on a device without WebGL
async function menu(city, part) {
  const names = ['one', 'two', 'three'], {url, close} = await serve(names), {ctx, p, errors, wait, shot, coins, st, frame, choose} = await player((city ? 'city' : 'flat') + part, {reducedMotion: city === 2 ? 'reduce' : 'no-preference'}); let f, wins = 0;
  const visit = async () => { await p.goto(url + (city ? '' : '#flat')); await p.waitForSelector('#play[data-id]'); if (city) await p.waitForFunction(() => self.skyline, null, {timeout: 30000}) };
  const pop = async () => { for (;;) { const s = await f.evaluate(() => self.test.next()); if (!s) break; await p.touchscreen.tap(s[0], s[1]) } }, win = async () => { await pop(); wins++; await p.waitForSelector('#home:not([hidden]) #next:not(.off)', {timeout: 40000}); await wait(500) };
  const next = async () => { await p.tap('#other'); await wait(300); f = await frame() }, same = async () => { await p.tap('#play'); await wait(300); f = await frame() };
  const visible = () => p.isVisible('#home'), menuTap = async s => { await wait(400); await p.tap(s) };
  let c, n;
  if (part === 1) {
  await visit(); await shot('first');
  // sharing always gives the players' address, also from dev
  await p.evaluate(() => Object.defineProperty(navigator, 'share', {configurable: true, value: async d => { self.shared = d }})); await p.tap('#b-share'); assert.equal(await p.evaluate(() => self.shared?.url), 'https://puzzle-tower.app/');
  await choose('two'); f = await frame(); assert.equal((await st()).current, 'two');
  // a power-up, the win, and more of the same
  await f.tap('#powers [data-p]'); await wait(100); assert.equal(await coins(), 50); await win(); assert.equal(await coins(), 50, 'without a shop a win pays nothing'); await shot('won'); 
  let offered = ''; for (let i = 0; i < 3; i++) { const o = await p.getAttribute('#other', 'data-id'); assert(o !== 'two' && o !== offered, 'the other game changes'); offered = o; assert.equal(await p.textContent('#play b'), 'Nächstes Level'); await same(); assert.equal((await st()).current, 'two'); await win() } const asked = await st(); assert(asked.current !== 'two' && asked.number === 4); await p.evaluate(() => localStorage['remix-purse'] = 500); await p.reload(); await visit(); await next();
  // another suggestion: only this time, or less often from now on, which can be undone
  { await p.goBack(); await wait(500); const alt = () => p.getAttribute('#other', 'data-id'), less = async () => (await st()).less, was = await alt(), c = await coins(); await p.tap('#swap'); assert(await p.isVisible('#choice')); await shot('swap'); await p.touchscreen.tap(195, 300); await wait(100); assert(!await p.isVisible('#choice'), 'a tap beside it closes it');
    await p.tap('#swap'); await p.tap('#once'); assert(await alt() !== was); assert.equal(await coins(), c - swapPrice(wins)); assert(!await p.isVisible('#choice')); assert.deepEqual(await less(), {}); const x = await alt(); await p.tap('#swap'); await p.tap('#less'); await wait(100); await shot('less'); assert(await alt() !== x); assert.deepEqual(Object.keys(await less()), [x]); assert.match(await p.textContent('#note'), /seltener/); assert.equal(await coins(), c - 2 * swapPrice(wins));
    await p.tap('#note button'); assert.equal(await alt(), x); assert.deepEqual(await less(), {}); assert.equal(await coins(), c - swapPrice(wins)); assert.equal(await p.textContent('.coins > b'), String(await coins())); await p.evaluate(() => localStorage['remix-purse'] = 0); await p.reload(); await visit(); await p.tap('#swap'); assert(await p.isDisabled('#once') && await p.isDisabled('#less')); await shot('swap-poor'); await p.evaluate(c => localStorage['remix-purse'] = c, c); await p.reload(); await visit(); await p.tap('#play'); f = await frame() }
  // skip: asked first, paid once, even when tapped twice; and not at all after a win
  c = await coins(); n = (await st()).number; await f.tap('#k-skip'); await shot('skip'); await f.evaluate(() => { const b = document.getElementById('k-doskip'); b.click(); b.click() }); await wait(700); f = await frame(); assert.equal(await coins(), c - 60); assert.equal((await st()).number, n + 1);
  c = await coins(); await pop(); await f.evaluate(() => { document.getElementById('k-skip')?.click(); document.getElementById('k-doskip')?.click() }); await win(); assert.equal(await coins(), c + S.pay(wins)); assert.equal((await st()).number, n + 2);
  // levels stay open, also when another game is played in between
  // the tower stays as the player left it, also after a level without a win
  const eye = () => p.evaluate(() => { const {Q, view, towers} = skyline.T, a = towers.at(-1).want; return [view, Q.x, Q.y, Q.d, Math.cos(a), Math.sin(a)].map(x => x.toFixed?.(2) ?? x).join(' ') }); let seen;
  if (city) { await wait(400); const old = await eye(); await p.evaluate(() => { const h = document.getElementById('hands'), e = (t, x, y) => h.dispatchEvent(new PointerEvent(t, {pointerId: 9, clientX: x, clientY: y, bubbles: true})); e('pointerdown', 100, 300); for (let i = 1; i < 12; i++) e('pointermove', 100 + i * 9, 300 - i * 4); e('pointerup', 199, 256) }); seen = await eye(); assert.notEqual(seen, old) }
  assert(await visible()); await choose('one'); f = await frame(); await f.evaluate(() => self.mark = 1);
  await f.evaluate(() => { const b = document.getElementById('k-home'); b.click(); b.click() }); await wait(300); assert(await visible(), 'double tap stays here'); if (city) assert.equal(await eye(), seen, 'the view is kept'); await shot('open'); await choose('three'); f = await frame(); assert(!await f.evaluate(() => self.mark)); c = await coins(); await win();
  await p.goBack(); await wait(200); assert(await visible(), 'back button'); await choose('one'); f = await frame(); assert.equal(await f.evaluate(() => self.mark), 1); assert.equal(await f.textContent('#k-coins b'), String(c + S.pay(wins))); await win();
  // home while the win is still being shown
  await next(); c = await coins(); await pop(); wins++; await f.tap('#k-home'); await wait(300); assert.equal(await p.textContent('.coins b'), String(c + S.pay(wins)));
  assert.equal(S.unpack(await p.evaluate(() => localStorage['remix-tower'])).length, wins); assert.equal(await p.evaluate(() => Object.values(JSON.parse(localStorage['remix-levels'])).flat().length), wins); assert.equal((await p.textContent('#folk b')).replace(/\D/g, ''), String(S.people(wins))); if (city) assert.equal(await p.evaluate(() => skyline.won), wins); assert.match(await p.textContent('#play b'), /^Nächstes Level/);
  // restart needs two taps
  await menuTap('#play'); f = await frame(); const s = await f.evaluate(() => self.test.next()); await p.touchscreen.tap(...s); const left = () => f.evaluate(() => self.test.left()), rest = await left(); await f.tap('#k-again'); assert.equal(await left(), rest); await f.tap('#k-again'); assert.equal(await left(), rest + 1); await p.goBack(); await wait(400);
  // a hard level is marked and pays more; three failed tries make skipping free, also without coins; quick restarts don't count
  await p.evaluate(() => { localStorage['game-two-level'] = 19; localStorage['remix-purse'] = 5 }); await p.reload(); await visit(); await choose('two'); f = await frame(); assert.equal(await f.textContent('#k-level small'), 'Schwer'); await f.waitForSelector('#k-mark:not([hidden])'); await shot('hard');
  await f.tap('#powers [data-p]'); assert.match(await f.textContent('#k-hint'), /Zu wenig/); await wait(2900); assert.match(await f.textContent('#k-hint'), /Tippe auf die Punkte/); // the game's own text comes back
  const again = async () => { await f.tap('#k-again'); await f.tap('#k-again'); await wait(100) }; await again(); assert.equal(await f.evaluate(() => localStorage['game-two-tries'] || '0'), '0');
  for (let i = 0; i < 3; i++) { await f.evaluate(() => { const t = performance.now.bind(performance); performance.now = () => t() + 11000 }); await again() } await f.tap('#k-skip'); await wait(400); await shot('free'); n = (await st()).number; await f.tap('#k-doskip'); await wait(700); f = await frame(); assert.equal(await coins(), 5); assert.equal((await st()).number, n + 1); assert.equal(await p.evaluate(() => localStorage['game-two-tries']), '0');
  for (const [l, k] of [[19, 1], [49, 2]]) {
    await p.evaluate(l => localStorage['game-two-level'] = l, l); await p.reload(); await visit(); await choose('two'); f = await frame(); await f.waitForSelector('#k-mark:not([hidden])'); assert.equal(await f.textContent('#k-mark span'), '×' + S.TIMES[k]); c = await coins(); await win();
    assert.equal(await coins(), c + S.pay(wins, k)); assert.equal(await p.textContent('#gain'), `+${S.pay(wins, k)}×${S.TIMES[k]}`); await shot('paid'); await p.waitForFunction(() => document.querySelector('.coins > b').textContent === localStorage['remix-purse'], null, {timeout: 15000}); // all coins have landed
  }
  } else { // the second part starts with a small tower
    wins = 12; await p.goto(url + 'base.js'); await p.evaluate(n => { localStorage['remix-state'] = JSON.stringify({number: n, current: 'two', played: 'two', run: 1, want: {}, wins: {two: n}, paused: {}, last: {two: n}}); localStorage['remix-purse'] = 200 }, wins); await visit();
  // the challenge: offered after a hard win; more coins and two rooms per win; stays on while another game is played; a lost level ends it, or costs coins
  const late = () => f.evaluate(() => { const t = performance.now.bind(performance); performance.now = () => t() + 11000 }), hardWin = async () => { await p.evaluate(() => { localStorage['game-two-level'] = 19; localStorage['remix-purse'] = 200; const s = JSON.parse(localStorage['remix-state']); s.quiet = {}; localStorage['remix-state'] = JSON.stringify(s) }); await p.reload(); await visit(); await choose('two'); f = await frame(); await win(); await p.waitForSelector('#dare:not([hidden])') };
  await hardWin(); await shot('dare'); await p.tap('#dare button:not(.go)'); assert(!await p.isVisible('#dare')); assert.equal((await st()).quiet.two, M.QUIET); await hardWin(); await p.tap('#dare .go'); await wait(300); f = await frame(); assert(await f.isVisible('#k-level .fire')); assert.equal(await f.textContent('#k-level span'), 'Level 1'); await f.waitForSelector('#k-mark:not([hidden])'); assert.equal(await f.textContent('#k-mark span'), '×2'); await shot('challenge');
  c = await coins(); await win(); wins++; assert.equal(await coins(), c + S.pay(wins, 1, true)); assert.equal(S.unpack(await p.evaluate(() => localStorage['remix-tower'])).length, wins); if (city) assert.equal(await p.evaluate(() => skyline.won), wins); assert.equal((await p.textContent('#folk b')).replace(/\D/g, ''), String(S.people(wins))); assert.deepEqual((await p.evaluate(() => JSON.parse(localStorage['remix-levels']).two)).slice(-2), [-1, -1]); assert(!await p.isVisible('#dare')); assert.equal(await p.textContent('#play small'), 'Challenge-Level 2 · Game two'); assert.equal(await p.textContent('#t-rooms'), ` · ${wins} Zimmer`); assert(await p.$('#play.fire')); assert(await p.isVisible('#calm')); await shot('two-rooms');
  await choose('one'); f = await frame(); assert(!await f.$('#k-level .fire')); await win(); await p.evaluate(() => offer('two')); assert.equal(await p.textContent('#other small'), 'Wechsle zu · Challenge-Level 2'); await shot('other'); await choose('two'); f = await frame(); assert(await f.isVisible('#k-level .fire'));
  await late(); c = await coins(); await f.tap('#k-again'); await f.tap('#k-again'); await wait(400); await shot('stay'); await f.tap('#k-stay'); await wait(200); assert.equal(await coins(), c - prices(wins)[40]); assert(await f.isVisible('#k-level .fire')); assert((await st()).mode.two);
  await late(); await f.tap('#k-again'); await f.tap('#k-again'); await wait(400); await f.tap('#k-end'); await wait(200); assert(!await f.$('#k-level .fire')); assert(!(await st()).mode.two); assert.equal(await p.evaluate(() => localStorage['game-two-level']), '20'); c = await coins(); await win(); assert.equal(await coins(), c + S.pay(wins)); assert.equal(await p.$('#play.fire'), null);
  // ended in the menu: beside the big button, or in the choices for the other game, also while a level of it is open; its normal levels go on where they were
  { const on = async () => { await p.evaluate(() => { const s = JSON.parse(localStorage['remix-state']); s.mode = {two: 1}; localStorage['remix-state'] = JSON.stringify(s) }); await p.reload(); await visit() }; await on(); n = (await st()).number; await choose('two'); f = await frame(); assert(await f.isVisible('#k-level .fire')); await p.goBack(); await wait(500);
    await p.tap('#calm'); await wait(200); await shot('calm'); await p.tap('#dare button:not(.go)'); assert((await st()).mode.two); await p.tap('#calm'); await p.tap('#dare .go'); assert(!(await st()).mode.two); assert(!await p.isVisible('#calm')); assert.equal(await p.textContent('#play b'), 'Nächstes Level'); assert.equal((await st()).number, n); assert.equal(await p.textContent('#play small'), 'Level 22 · Game two'); await choose('two'); f = await frame(); assert(!await f.$('#k-level .fire')); assert.equal(await f.textContent('#k-level span'), 'Level 22'); await p.goBack(); await wait(500);
    await on(); await choose('one'); f = await frame(); await p.goBack(); await wait(500); assert(!await p.isVisible('#calm')); await p.evaluate(() => offer('two')); await p.tap('#swap'); await wait(100); await shot('calm-other'); await p.tap('#calm2'); await p.tap('#dare .go'); assert(!(await st()).mode.two); assert.equal(await p.getAttribute('#other', 'data-id'), 'two'); assert(!await p.$('#other.fire')); await p.tap('#swap'); assert(!await p.isVisible('#calm2')); await p.tap('#swap') }
  // settings: sound, and resets, each only after a warning. A game that is loaded or open starts again too; rooms and coins stay
  { const get = k => p.evaluate(k => localStorage[k] ?? null, k), rooms = async () => S.unpack(await get('remix-tower')).length, row = x => `#set .game[data-id="two"] button${x}`, no = '#sure button:not(.go)';
    await p.evaluate(() => { localStorage['game-two-challenge-level'] = 6; localStorage['game-two-tries'] = 2 }); await choose('two'); f = await frame(); await p.goBack(); await wait(500); c = await coins(); n = await rooms(); const old = await get('game-one-level');
    await p.tap('#b-set'); await shot('settings'); await p.tap('#b-snd'); assert.equal(await get('remix-sound'), '0'); await p.tap('#b-snd'); assert.equal(await get('remix-sound'), '1');
    await p.tap(row(':not(.dare)')); assert.match(await p.textContent('#sure p'), /laufende Level geht verloren/); await shot('warning'); await p.tap(no); assert.equal(await get('game-two-level'), '21');
    await p.tap(row(':not(.dare)')); await p.tap('#sure .go'); assert.equal(await get('game-two-level'), null); assert.equal(await get('game-two-tries'), null); assert.equal(await get('game-two-challenge-level'), '6'); assert(await p.isDisabled(row(':not(.dare)')));
    await p.tap(row('.dare')); await p.tap('#sure .go'); assert.equal(await get('game-two-challenge-level'), null); assert.equal(await p.$(row('.dare')), null); assert.equal(await rooms(), n); assert.equal(await coins(), c); assert.equal(await get('game-one-level'), old);
    await p.tap('#set-x'); assert(!await p.isVisible('#set')); await choose('two'); f = await frame(); assert.equal(await f.textContent('#k-level span'), 'Level 1'); await p.goBack(); await wait(500);
    const saved = await p.evaluate(() => JSON.stringify(localStorage)); await p.tap('#b-set'); await p.tap('#b-tower'); await shot('warning-tower'); await p.tap(no); assert.equal(await rooms(), n); await p.tap('#b-tower'); await p.tap('#sure .go'); assert.equal(await rooms(), 0); assert.equal(await coins(), c); assert.equal(await get('game-one-level'), old); assert(await p.isDisabled('#b-tower')); if (city) assert.equal(await p.evaluate(() => skyline.won), 0); await p.tap('#set-x'); await wait(600); await shot('no-tower');
    await p.reload(); await visit(); assert.equal(await rooms(), 0); assert(!await p.isVisible('#folk')); await choose('two'); f = await frame(); await win(); assert.equal(await rooms(), 1); assert.equal(await p.textContent('#t-rooms'), ' · 1 Zimmer');
    await p.evaluate(s => { localStorage.clear(); Object.assign(localStorage, JSON.parse(s)) }, saved); await p.reload(); await visit(); wins = n }
  // not this game for now: undo leads back into the same level, the last game can't be sent away
  await p.evaluate(() => { localStorage['remix-purse'] = 500; localStorage['game-two-level'] = 20 }); await p.reload(); await visit(); await choose('one'); f = await frame(); await f.evaluate(() => self.mark = 2); const send = async () => { await f.tap('#k-skip'); await f.evaluate(() => { const b = document.getElementById('k-rest'); b.click(); b.click() }); await wait(500) };
  await send(); assert.equal(await coins(), 400); assert((await st()).current !== 'one'); await frame(); await shot('rest'); await p.tap('#note button'); await wait(300); f = await frame(); assert.equal(await f.evaluate(() => self.mark), 2); assert.equal(await coins(), 500); assert.equal(await f.textContent('#k-coins b'), '500'); assert.deepEqual((await st()).breaks, {});
  await send(); await frame(); await p.goBack(); await wait(400); await shot('break'); assert(await p.getAttribute('#other', 'data-id') !== 'one', 'a game on a break is not offered'); await p.tap('#play'); f = await frame();
  await send(); f = await frame(); await f.tap('#k-skip'); assert(!await f.isVisible('#k-rest')); await f.tap('#k-keep'); await win(); assert.match(await p.textContent('#other'), /Macht Pause/);
  // prices grow with the wins, for power-ups, skipping and sending away; also in a level that was left open
  if (!city) {
    const list = () => f.evaluate(() => [document.querySelector('[data-p] span').textContent, document.getElementById('k-skip').getAttribute('aria-label').match(/\d+/)[0]].map(Number)), won = async n => { await p.evaluate(n => { localStorage['remix-state'] = JSON.stringify({...JSON.parse(localStorage['remix-state']), current: 'two', wins: {two: n}, paused: {}, breaks: {}}); localStorage.removeItem('remix-tower'); localStorage['remix-purse'] = 1500 }, n); await p.reload(); await visit(); await choose('two'); f = await frame() };
    const at = n => { const p = prices(n); return [p[50], p.skip] }; let m = 299; while (at(m)[0] === at(m + 1)[0] || at(m)[1] === at(m + 1)[1]) m++; const [power, skip] = at(m + 1), {rest: away} = prices(m + 1);
    await won(m); assert.deepEqual(await list(), at(m)); await win(); await same(); assert.deepEqual(await list(), [power, skip]); c = await coins(); await f.tap('#powers [data-p]'); await wait(100); assert.equal(await coins(), c -= power);
    await f.tap('#k-skip'); await wait(400); await shot('prices'); assert.equal(await f.textContent('#k-doskip i'), String(skip)); assert.equal(await f.textContent('#k-rest i'), String(away)); await f.tap('#k-rest'); await wait(500); assert.equal(await coins(), c - away); await p.tap('#note button'); await wait(300); f = await frame(); assert.equal(await coins(), c); assert.deepEqual(await list(), [power, skip]);
    await f.tap('#k-skip'); await f.tap('#k-doskip'); await wait(700); f = await frame(); assert.equal(await coins(), c - skip);
    await p.goBack(); await wait(400);
  }
  // coins from before only the shops paid are gone, once; everything else stays, and an old version still open can't bring them back
  { const all = () => p.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => !/purse|coins/.test(k)).sort())), was = await all(); await p.evaluate(() => { localStorage['remix-coins'] = 900; localStorage.removeItem('remix-purse') }); await p.reload(); await visit(); assert.equal(await p.textContent('.coins > b'), '100'); assert.equal(await all(), was);
    await p.evaluate(() => { localStorage['remix-coins'] = 900; localStorage['remix-purse'] = 130 }); await p.reload(); await visit(); assert.equal(await p.textContent('.coins > b'), '130'); assert.equal(await p.evaluate(() => localStorage['remix-coins'] ?? null), null) }
  // saved by the first version
  await p.evaluate(() => localStorage['remix-state'] = '{"number":7,"current":"two","run":2,"want":{"two":3},"wins":{"two":4},"paused":{},"last":{}}'); await p.evaluate(() => localStorage.removeItem('remix-tower')); await p.reload(); await visit(); assert.equal((await p.textContent('#folk b')).trim(), String(S.people(4))); assert.match(await p.textContent('#play small'), /^Level \d+ · Game two/); await p.tap('#play'); f = await frame(); await win(); await p.goBack();
  assert.deepEqual(errors, []);
  // offline, with a game that was added after the first visit; then a game that doesn't start
  names.push('four'); await p.waitForFunction(async () => (await navigator.serviceWorker.ready).active?.state === 'activated'); await p.reload(); await wait(2500); await ctx.setOffline(true); await p.reload(); await visit(); await choose('four'); f = await frame(); assert.equal((await st()).current, 'four'); await win(); await ctx.setOffline(false);
  names.push('broken'); await p.reload(); await visit(); await choose('broken'); await wait(800); await shot('loading'); f = await frame(); assert((await st()).current !== 'broken'); await shot('broken');
  }
  assert.deepEqual(part === 1 ? errors : [], []); console.log('menu ' + part + ' ok, ' + (city ? 'with' : 'without') + ' skyline'); await ctx.close(); close();
}
// the language of the menu and of the game in its frame, by the browser's languages or forced
async function languages() {
  const {url, close} = await serve(['one', 'two']);
  for (const [list, query, want] of [[['fr-CH', 'de-AT', 'en'], '', 'de'], [['gsw-CH'], '', 'de'], [['en-GB', 'de-CH'], '', 'en'], [['fr'], '', 'en'], [['en'], '?lang=de', 'de'], [['de'], '?lang=en', 'en']]) {
    const {ctx, p, errors, frame} = await player('lang'), of = f => f.evaluate(() => document.documentElement.lang); await ctx.addInitScript(l => Object.defineProperty(navigator, 'languages', {get: () => l}), list);
    await p.goto(url + query + '#flat'); await p.waitForSelector('#play[data-id]'); assert.equal(await of(p), want, list + query); assert.match(await p.textContent('#play'), want === 'de' ? /^\s*Spielen/ : /^\s*Play/); await p.tap('#play'); const f = await frame();
    assert.equal(await of(f), want, list + query + ' in the game'); assert.match(await f.textContent('#k-hint'), want === 'de' ? /Tippe auf die Punkte/ : /Tap the dots/); assert.deepEqual(errors, []); await ctx.close();
  }
  console.log('languages ok'); close();
}
// a few at a time: every page draws with the processor here, and with all games at once the tests run out of time
const jobs = [...(only || games ? [] : [() => menu(1, 1), () => menu(1, 2), () => menu(0, 1), () => menu(0, 2), languages, () => moving(b, shots)]), ...(menus ? [] : ids).map(id => () => game(id))], work = async () => { while (jobs.length) { const t = performance.now(); await jobs.shift()(); console.log('  ' + Math.round((performance.now() - t) / 1000) + ' s') } };
try { await Promise.all(Array.from({length: Math.max(2, Math.min(4, availableParallelism() - 1))}, work)) } finally { await b.close() }
process.exit();
