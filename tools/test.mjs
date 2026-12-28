// node tools/test.mjs [screenshot folder]               everything: rules, the menu with small stand-in games, every game
// node tools/test.mjs --game <id> [screenshot folder]   one game (quick)
import assert from 'node:assert'; import {readFileSync, readdirSync, existsSync, mkdirSync} from 'node:fs'; import {createServer} from 'node:http'; import {createRequire} from 'node:module'; import {extname} from 'node:path';
import * as M from '../mix.js';
const root = new URL('..', import.meta.url).pathname, args = process.argv.slice(2), only = args[0] === '--game' ? args.splice(0, 2)[1] : null, shots = args[0]; if (shots) mkdirSync(shots, {recursive: true});
const solve = {}, ids = [];
for (const path of JSON.parse(readFileSync(root + 'games.json'))) { const {id} = JSON.parse(readFileSync(root + path + '/game.json')), T = await import(root + path + '/test.mjs'); if (only && id !== only) continue; ids.push(id); T.rules(); solve[id] = T.solve }
assert(ids.length, 'no such game: ' + only);
{ const ids = ['a', 'b', 'c'], s = M.fresh(); M.goTo(s, 'a'); const seen = []; for (let i = 0; i < 30; i++) { seen.push(s.current); M.advance(s, ids, true) }
  for (let i = 1; i < 30; i++) assert(seen[i] !== seen[i - 1]); assert(ids.every(i => seen.filter(x => x === i).length === 10));
  for (let i = 0; i < 4; i++) { M.pick(s, 'a'); assert.equal(s.current, 'a'); M.advance(s, ids, true); assert(s.current !== 'a') } // the same game again, by hand
  M.pick(s, 'c'); assert.deepEqual(M.order(s, ids), ['c', 'a', 'b']); M.advance(s, ids, true);
  // a break: 30 levels, longer when it is sent away again without a win, back to 30 after a win
  const away = () => { let n = 0; while (M.isPaused(s, 'a')) { assert(s.current !== 'a'); M.advance(s, ids, true); n++ } return n };
  M.pick(s, 'a'); const undo = M.rest(s, ids, 'a'); assert.equal(M.order(s, ids)[2], 'a'); undo(); assert(!M.isPaused(s, 'a') && !s.breaks.a);
  for (const n of [30, 60, 120, 120]) { M.goTo(s, 'a'); assert(M.rest(s, ids, 'a')); assert.equal(away(), n) }
  M.pick(s, 'a'); M.advance(s, ids, false); assert(M.rest(s, ids, 'a')); M.pick(s, 'a'); assert(!M.isPaused(s, 'a')); M.advance(s, ids, true); assert(M.rest(s, ids, 'a')); assert.equal(away(), 30);
  assert(M.rest(s, ids, 'a') && M.rest(s, ids, 'b')); assert(!M.rest(s, ids, 'c')) }
// no game reaches outside its folder
for (const id of ids) { const p = 'games/' + id; assert(existsSync(root + p + '/kit.js')); for (const f of readdirSync(root + p, {recursive: true})) if (/\.(js|html|css)$/.test(f)) assert(!/(from|src=|href=|fetch\(|url\()\s*["'(]?(\.\.\/\.\.|\/|https?:)/.test(readFileSync(root + p + '/' + f, 'utf8')), p + '/' + f) }
console.log('rules ok');

const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json'};
// serves the folder below /puzzle-remix/ as GitHub Pages does. With `list`, the games are small stand-ins made from the template
async function serve(list) {
  const read = p => { const m = list && p.match(/^games\/(\w+)\/(.+)$/); if (list && p === 'games.json') return JSON.stringify(list.map(i => 'games/' + i)); if (!m) return readFileSync(root + p); if (!list.includes(m[1]) || m[1] === 'broken' && m[2] === 'game.js') throw Error(); return existsSync(root + 'kit/template/' + m[2]) ? readFileSync(root + 'kit/template/' + m[2], 'utf8').replaceAll('GAME_ID', m[1]).replaceAll('GAME_NAME', 'Game ' + m[1]) : readFileSync(root + 'kit/' + m[2]) };
  const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]).replace(/^\/puzzle-remix\//, ''); if (!p || p.endsWith('/')) p += 'index.html'; try { const b = read(p); r.writeHead(200, {'content-type': types[extname(p)] || 'text/plain'}); r.end(b) } catch (e) { r.writeHead(404); r.end() } }); await new Promise(ok => srv.listen(0, ok));
  return {url: 'http://localhost:' + srv.address().port + '/puzzle-remix/', close: () => srv.close()};
}
const {chromium} = createRequire(import.meta.url)('playwright'), b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
async function player(name) {
  const ctx = await b.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'de-CH'}), p = await ctx.newPage(), errors = []; let k = 0;
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && errors.push(m.text() + ' ' + m.location().url));
  return {ctx, p, errors, wait: ms => p.waitForTimeout(ms), shot: async n => shots && p.screenshot({path: `${shots}/${name}-${String(++k).padStart(2, '0')}-${n}.png`}), coins: () => p.evaluate(() => +localStorage['remix-coins']), st: () => p.evaluate(() => JSON.parse(localStorage['remix-state'])),
    frame: async () => { await p.waitForFunction(() => !document.querySelector('#wipe.on') && document.querySelector('#stage:not([hidden]) iframe:not(.wait):not(.park)'), null, {timeout: 25000}); await p.waitForTimeout(150); return (await p.$('iframe:not(.wait):not(.park)')).contentFrame() }};
}

// one game: alone, at a late level, then in the mix with a power-up
async function game(id) {
  const {url, close} = await serve(), {ctx, p, errors, wait, shot, coins, st, frame} = await player(id);
  await p.goto(url + 'games/' + id + '/'); await wait(1200); await shot('start'); await solve[id](p, p.mainFrame(), 0); await p.waitForSelector('#k-next', {timeout: 90000}); await wait(700); await shot('won'); assert(await coins() >= 120);
  await p.evaluate(id => { localStorage['game-' + id + '-level'] = 59 }, id); await p.reload(); await wait(1500); await shot('level-60'); await p.evaluate(id => { localStorage['game-' + id + '-level'] = 1 }, id);
  await p.goto(url); await p.tap(`.g[data-id="${id}"]`); const f = await frame(); await wait(500); assert.equal((await st()).current, id); const before = await coins();
  const list = await f.$$eval('#powers [data-p]', l => l.map(b => b.dataset.p)); for (const x of list) { if (await coins() < before) break; await f.tap(`#powers [data-p="${x}"]`); await wait(400) } if (list.length) assert(await coins() < before, 'power costs'); await shot('power');
  assert.deepEqual(errors, []); console.log(id + ' ok'); await ctx.close(); close();
}

// the menu and the kit
async function menu() {
  const names = ['one', 'two', 'three'], {url, close} = await serve(names), {ctx, p, errors, wait, shot, coins, st, frame} = await player('menu'); let f;
  const pop = async () => { for (;;) { const s = await f.evaluate(() => self.test.next()); if (!s) break; await p.touchscreen.tap(s[0], s[1]) } }, win = async () => { await pop(); await f.waitForSelector('#k-next'); await wait(500) };
  const visible = () => p.isVisible('#home'), menuTap = async s => { await wait(400); await p.tap(s) };
  await p.goto(url); await p.waitForSelector('.g'); await shot('first'); await p.tap('.g[data-id="two"]'); f = await frame(); assert.equal((await st()).current, 'two'); assert.equal((await st()).picked[0], 'two');
  // a power-up, the win, and more of the same
  await f.tap('#powers [data-p]'); await wait(100); assert.equal(await coins(), 80); await win(); assert.equal(await coins(), 120); await shot('won'); 
  for (let i = 0; i < 3; i++) { await f.tap('#k-same'); await wait(300); f = await frame(); assert.equal((await st()).current, 'two'); await win() } const asked = await st(); assert(asked.current !== 'two' && asked.number === 4); await f.tap('#k-next'); await wait(300); f = await frame();
  // skip: asked first, paid once, even when tapped twice; and not at all after a win
  let c = await coins(), n = (await st()).number; await f.tap('#k-skip'); await shot('skip'); await f.evaluate(() => { const b = document.getElementById('k-doskip'); b.click(); b.click() }); await wait(700); f = await frame(); assert.equal(await coins(), c - 60); assert.equal((await st()).number, n + 1);
  c = await coins(); await pop(); await f.evaluate(() => { document.getElementById('k-skip')?.click(); document.getElementById('k-doskip')?.click() }); await f.waitForSelector('#k-next'); await wait(300); assert.equal(await coins(), c + 40); assert.equal((await st()).number, n + 2);
  // to the menu from the win card; levels stay open, also when another game is played in between
  await f.tap('#k-home'); await wait(200); assert(await visible()); await menuTap('.g[data-id="one"]'); f = await frame(); await f.evaluate(() => self.mark = 1);
  await f.evaluate(() => { const b = document.getElementById('k-home'); b.click(); b.click() }); await wait(300); assert(await visible(), 'double tap stays here'); await shot('open'); await menuTap('.g[data-id="three"]'); f = await frame(); assert(!await f.evaluate(() => self.mark)); c = await coins(); await win();
  await p.goBack(); await wait(200); assert(await visible(), 'back button'); await menuTap('.g[data-id="one"]'); f = await frame(); assert.equal(await f.evaluate(() => self.mark), 1); assert.equal(await f.textContent('#k-coins b'), String(c + 40)); await win();
  // home while the win is still being shown
  await f.tap('#k-next'); await wait(200); f = await frame(); c = await coins(); await pop(); await f.tap('#k-home'); await wait(300); assert.equal(await p.textContent('#coins b'), String(c + 40)); assert.equal(await p.textContent('#play span'), 'Spielen');
  // restart needs two taps
  await menuTap('#play'); f = await frame(); const s = await f.evaluate(() => self.test.next()); await p.touchscreen.tap(...s); const left = () => f.evaluate(() => self.test.left()), rest = await left(); await f.tap('#k-again'); assert.equal(await left(), rest); await f.tap('#k-again'); assert.equal(await left(), rest + 1); await p.goBack(); await wait(400);
  // not this game for now: undo leads back into the same level, a tap in the menu ends the break, the last game can't be sent away
  await p.evaluate(() => localStorage['remix-coins'] = 500); await p.reload(); await p.waitForSelector('.g'); await p.tap('.g[data-id="one"]'); f = await frame(); await f.evaluate(() => self.mark = 2); const send = async () => { await f.tap('#k-skip'); await f.evaluate(() => { const b = document.getElementById('k-rest'); b.click(); b.click() }); await wait(500) };
  await send(); assert.equal(await coins(), 400); assert((await st()).current !== 'one'); await frame(); await shot('rest'); await p.tap('#note button'); await wait(300); f = await frame(); assert.equal(await f.evaluate(() => self.mark), 2); assert.equal(await coins(), 500); assert.equal(await f.textContent('#k-coins b'), '500'); assert.deepEqual((await st()).breaks, {});
  await send(); await frame(); await p.goBack(); await wait(400); await p.evaluate(() => document.getElementById('home').scrollTo(0, 9999)); await shot('break'); assert(await p.isVisible('.g.off[data-id="one"]')); await p.tap('.g[data-id="one"]'); f = await frame(); assert.deepEqual((await st()).paused, {}); assert.equal(await f.evaluate(() => self.mark), 2);
  for (let i = 0; i < 2; i++) { await send(); f = await frame() } await f.tap('#k-skip'); assert(!await f.isVisible('#k-rest')); await f.tap('#k-keep'); await win(); assert(!await f.isVisible('#k-same')); await f.tap('#k-home'); await wait(400);
  // saved by the first version
  await p.evaluate(() => localStorage['remix-state'] = '{"number":7,"current":"two","run":2,"want":{"two":3},"wins":{"two":4},"paused":{},"last":{}}'); await p.reload(); await p.waitForSelector('.g'); assert.match(await p.textContent('#play'), /Level 8/); await p.tap('#play'); f = await frame(); await win(); await p.goBack();
  assert.deepEqual(errors, []);
  // offline, with a game that was added after the first visit; then a game that doesn't start
  names.push('four'); await p.waitForFunction(async () => (await navigator.serviceWorker.ready).active?.state === 'activated'); await p.reload(); await wait(1500); await ctx.setOffline(true); await p.goto(url); await p.tap('.g[data-id="four"]'); f = await frame(); assert.equal((await st()).current, 'four'); await win(); await ctx.setOffline(false);
  names.push('broken'); await p.goto(url); await p.waitForSelector('.g'); await p.tap('.g[data-id="broken"]'); await wait(800); await shot('loading'); f = await frame(); assert((await st()).current !== 'broken'); await shot('broken');
  console.log('menu ok'); await ctx.close(); close();
}
try { await Promise.all([...(only ? [] : [menu()]), ...ids.map(game)]) } finally { await b.close() }
process.exit();
