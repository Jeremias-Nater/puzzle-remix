// node tools/test.mjs [screenshot folder]          everything
// node tools/test.mjs --game <id> [screenshot folder]   one game on its own (quick)
import assert from 'node:assert'; import {readFileSync, readdirSync, existsSync, mkdirSync} from 'node:fs'; import {createServer} from 'node:http'; import {createRequire} from 'node:module'; import {extname} from 'node:path';
import * as M from '../mix.js';
const root = new URL('..', import.meta.url).pathname, args = process.argv.slice(2), only = args[0] === '--game' ? args.splice(0, 2)[1] : null, shots = args[0]; if (shots) mkdirSync(shots, {recursive: true});
const solveIt = {}, ids = [];
for (const path of JSON.parse(readFileSync(root + 'games.json'))) { const {id} = JSON.parse(readFileSync(root + path + '/game.json')), T = await import(root + path + '/test.mjs'); if (only && id !== only) continue; ids.push(id); T.rules(); solveIt[id] = T.solve }
// the mix
{ const ids = ['a', 'b', 'c'], s = M.fresh(); M.goTo(s, 'a'); const seen = []; for (let i = 0; i < 30; i++) { seen.push(s.current); M.advance(s, ids, true) }
  for (let i = 1; i < 30; i++) assert(seen[i] !== seen[i - 1]); assert(ids.every(i => seen.filter(x => x === i).length === 10));
  for (const n of [1, 3, 5]) { M.pick(s, 'a', n); let k = 0; while (s.current === 'a') { k++; M.advance(s, ids, true) } assert.equal(k, n) } // asked for by hand
  M.pick(s, 'c'); assert.deepEqual(M.order(s, ids), ['c', 'a', 'b']); M.advance(s, ids, true);
  assert(M.canPause(s, ids, 'a')); s.paused.a = s.number + M.PAUSE_FOR; if (s.current === 'a') M.goTo(s, M.other(s, ids)); assert.equal(M.order(s, ids)[2], 'a'); for (let i = 0; i < M.PAUSE_FOR - 1; i++) { assert(s.current !== 'a'); M.advance(s, ids, true) } M.advance(s, ids, true); assert(!M.isPaused(s, 'a'));
  s.paused.a = s.paused.b = 1e9; assert(!M.canPause(s, ids, 'c')) }
// no game reaches outside its folder
for (const p of JSON.parse(readFileSync(root + 'games.json'))) { assert(existsSync(root + p + '/kit.js')); for (const f of readdirSync(root + p, {recursive: true})) if (/\.(js|html|css)$/.test(f)) assert(!/(from|src=|href=|fetch\(|url\()\s*["'(]?(\.\.\/\.\.|\/|https?:)/.test(readFileSync(root + p + '/' + f, 'utf8')), p + '/' + f) }
console.log('rules ok');

const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json'};
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const b = readFileSync(root + p); r.writeHead(200, {'content-type': types[extname(p)] || 'text/plain'}); r.end(b) } catch (e) { r.writeHead(404); r.end() } }).listen(0); const url = 'http://localhost:' + srv.address().port + '/';
const {chromium} = createRequire(process.env.PLAYWRIGHT || import.meta.url)('playwright'), b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const ctx = await b.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'de-CH'}), p = await ctx.newPage(), errors = []; p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && !/favicon/.test(m.text() + m.location().url) && errors.push(m.text()));
let k = 0; const shot = async n => shots && p.screenshot({path: `${shots}/${String(++k).padStart(2, '0')}-${n}.png`}), wait = ms => p.waitForTimeout(ms), coins = () => p.evaluate(() => +localStorage['remix-coins']), st = () => p.evaluate(() => JSON.parse(localStorage['remix-state']));
if (only) {
  assert(ids.length, 'no such game: ' + only); await p.goto(url + 'games/' + only + '/'); await wait(1200); await shot('start');
  await solveIt[only](p, p.mainFrame(), 0); await p.waitForSelector('#k-next', {timeout: 90000}); await wait(900); await shot('won'); assert(await coins() >= 120);
  assert.deepEqual(errors, []); console.log(only + ' ok'); await b.close(); srv.close(); process.exit();
}
await p.goto(url); await p.waitForSelector('.g'); await wait(300); await shot('home');
const frame = async () => { await p.waitForFunction(() => !document.querySelector('#wipe.on') && document.querySelector('iframe:not(.wait)'), null, {timeout: 20000}); return (await p.$('iframe:not(.wait)')).contentFrame() };
await p.tap('#play'); const wins = {};
for (let i = 0; i < 2 * ids.length; i++) {
  const f = await frame(), id = (await st()).current, before = await coins(); await wait(500); await shot(id);
  if (i === 1) { for (const b of await f.$$eval('#powers [data-p]', l => l.map(b => b.dataset.p))) { if (await coins() < before) break; await f.tap(`#powers [data-p="${b}"]`); await wait(400) } assert(await coins() < before, 'power costs'); await shot(id + '-power') }
  const c0 = await coins(); await solveIt[id](p, f, wins[id] || 0); wins[id] = (wins[id] || 0) + 1;
  await f.waitForSelector('#k-next', {timeout: 90000}); await wait(900); await shot(id + '-won'); assert(await coins() >= c0 + 20); console.log(id, 'won,', await coins(), 'coins');
  if (i === 2 * ids.length - 1) { await f.tap('#k-more [data-n="3"]'); await wait(900); await frame(); assert.equal((await st()).current, id); assert.equal((await st()).more, 2); assert.equal((await st()).picked[0], id) } else await f.tap('#k-next'); await wait(700);
}
{ // skip for coins, then back to the menu
  const f = await frame(), before = await coins(), n = (await st()).number; await f.tap('#k-skip'); await wait(400); await shot('skip'); await f.tap('#k-doskip'); await wait(800); assert.equal(await coins(), before - 60); assert.equal((await st()).number, n + 1);
  // leaving for the menu keeps the level open; another game can be picked at any time
  const g = await frame(); await wait(400); await g.evaluate(() => self.mark = 1); await g.tap('#k-home'); await wait(400); assert(await p.isVisible('#home')); await shot('menu'); await p.tap('#play'); await wait(300); assert.equal(await (await frame()).evaluate(() => self.mark), 1);
  await p.goBack(); await wait(400); assert(await p.isVisible('#home'), 'back button'); const cur = (await st()).current, pick = ids.find(i => i !== cur); await p.tap(`.g[data-id="${pick}"]`); await wait(900); await frame(); assert.equal((await st()).current, pick);
  await p.evaluate(ids => { const s = JSON.parse(localStorage['remix-state']); for (const i of ids) s.wins[i] = 3; s.paused[ids[0]] = s.number + 7; localStorage['remix-state'] = JSON.stringify(s) }, ids); await p.reload(); await p.waitForSelector('.g'); await wait(300); await p.tap('#b-manage'); await p.evaluate(() => document.getElementById('home').scrollTo(0, 9999)); await wait(200); await shot('manage'); await p.tap(`.g[data-id="${ids[1]}"]`); assert((await st()).paused[ids[1]] > 0) }
{ // offline after the first visit
  await p.waitForFunction(async () => (await navigator.serviceWorker.ready).active?.state === 'activated'); await wait(500); await ctx.setOffline(true); await p.goto(url); await p.waitForSelector('.g'); await p.tap('#play'); await frame(); await ctx.setOffline(false) }
for (const id of ids) { await p.goto(url + 'games/' + id + '/'); await wait(1500); await p.evaluate(id => { localStorage['game-' + id + '-level'] = 199 }, id); await p.reload(); await wait(1800); await shot(id + '-200-alone') } // each game on its own
assert.deepEqual(errors, []); console.log('page ok'); await b.close(); srv.close();
