// Saves come along from the older addresses (move.js). Alone: node tools/test-move.mjs [screenshot folder]; also part of tools/test.mjs
import assert from 'node:assert'; import {readFileSync, existsSync} from 'node:fs'; import {createRequire} from 'node:module'; import {extname} from 'node:path';
const root = new URL('..', import.meta.url).pathname, TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json'};
const OLD = 'https://puzzle-remix.nater-web.ch/', NEW = 'https://puzzle-tower.app/', DEV = 'https://dev.puzzle-remix.nater-web.ch/', PAGES = 'https://jeremias-nater.github.io/puzzle-remix/';
const game = (wins, more) => ({'remix-state': JSON.stringify({number: wins, current: 'snake', wins: {snake: wins}, paused: {}, last: {}}), 'remix-purse': String(100 + wins), 'remix-sound': '0', 'game-snake-level': String(wins), 'game-snake-challenge-level': '4', 'remix-installed': '1', ...more});
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
export async function moving(browser, shots) {
  async function phone({app, ua, away} = {}) {
    const ctx = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, locale: 'de-CH', serviceWorkers: 'block', ...(ua && {userAgent: ua})}), p = await ctx.newPage(), errors = []; p.on('pageerror', e => errors.push(e.message));
    await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (away && u.origin + '/' === NEW) return r.abort(); let f = u.pathname.replace(/^\/puzzle-remix\//, '/').slice(1); if (!f || f.endsWith('/')) f += 'index.html'; return existsSync(root + f) ? r.fulfill({contentType: TYPES[extname(f)], body: readFileSync(root + f)}) : f === 'blank' ? r.fulfill({contentType: 'text/html', body: ''}) : r.fulfill({status: 404}) });
    if (app) await ctx.addInitScript(() => Object.defineProperty(navigator, 'standalone', {get: () => true}));
    const put = async (at, s) => { await p.goto(at + 'blank'); await p.evaluate(s => { localStorage.clear(); Object.assign(localStorage, s) }, s) }, all = () => p.evaluate(() => ({...localStorage})), menu = () => p.waitForSelector('#play[data-id]');
    return {ctx, p, put, all, menu, errors, open: async (at, to) => { await p.goto(at + '#flat').catch(e => { if (!/interrupted|ERR_ABORTED/.test(e)) throw e }); if (to) await p.waitForURL(to + '**'); await menu() }, end: async () => { assert.deepEqual(errors, []); await ctx.close() }};
  }
  const came = (s, wins) => { assert.equal(s['remix-purse'], String(100 + wins)); assert.equal(s['game-snake-level'], String(wins)); assert.equal(s['game-snake-challenge-level'], '4'); assert.equal(JSON.parse(s['remix-state']).wins.snake, wins) };
  const jobs = [
    async () => { for (const [from, to] of [[OLD, NEW], [DEV, 'https://dev.puzzle-tower.app/'], [PAGES, NEW]]) { // a browser goes by itself, everything arrives, and the address is clean again
      const h = await phone(); await h.put(from, game(30)); await h.open(from, to); const s = await h.all(); came(s, 30); assert.equal(s['remix-sound'], '0'); assert(!s['remix-installed']); assert(!h.p.url().includes('move')); assert.equal((await h.p.textContent('.coins > b')), '130');
      await h.put(from, game(40)); await h.open(from, to); came(await h.all(), 40); await h.put(from, game(20)); await h.open(from, to); came(await h.all(), 40); await h.end() } }, // further: comes along; older: not
    async () => { const h = await phone(); // a tower that was reset
      await h.put(OLD, {...game(0), 'game-snake-level': '30', 'remix-restarted': '5'}); await h.open(OLD, NEW); assert.equal((await h.all())['game-snake-level'], '30');
      await h.put(NEW, {...game(0), 'remix-restarted': '9'}); await h.put(OLD, game(200)); await h.open(OLD, NEW); came({...await h.all(), 'game-snake-level': '0'}, 0); await h.end() },
    async () => { const h = await phone(); // a link from somewhere else fills an empty game, never one with progress, and brings no code
      const link = s => NEW + '#move=' + encodeURIComponent(JSON.stringify(s)); await h.put(NEW, {}); await h.p.goto(link(game(9))); await h.menu(); came(await h.all(), 9); await h.p.goto('about:blank'); await h.p.goto(link(game(900))); await h.menu(); came(await h.all(), 9);
      await h.put(NEW, {}); await h.p.goto(link(game(9, {'remix-x': '<img>'}))); await h.menu(); assert.equal((await h.all())['remix-x'], undefined); assert.equal((await h.all())['game-snake-level'], undefined); await h.end() },
    async () => { const h = await phone({away: true}); await h.put(OLD, game(30)); await h.open(OLD); await h.p.waitForTimeout(800); assert(h.p.url().startsWith(OLD)); came(await h.all(), 30); await h.end() }, // new address out of reach: stays and plays
    async () => { const h = await phone({app: true, ua: IPHONE}); // an installed app: a card, and it can wait
      await h.put(OLD, game(30)); await h.open(OLD); await h.p.waitForSelector('#sure .card'); if (shots) await h.p.screenshot({path: shots + '/moved.png'}); assert.match(await h.p.textContent('#sure'), /umgezogen/); await h.p.tap('#sure button:not(.go)'); assert(h.p.url().startsWith(OLD));
      await h.p.reload(); await h.p.tap('#sure .go'); await h.p.waitForURL(NEW + '**'); await h.menu(); came(await h.all(), 30); await h.end() },
    async () => { const h = await phone({ua: IPHONE}); // Safari on an iPhone: the address keeps the newest save, for the new app on the Home Screen
      await h.put(OLD, game(30)); await h.open(OLD, NEW); assert.equal(await h.p.$('link[rel=manifest]'), null); await h.p.evaluate(() => localStorage['remix-purse'] = '555'); await h.p.waitForFunction(() => location.hash.includes('555')); const url = await h.p.evaluate(() => location.href); await h.end(); assert(url.length < 9000, url.length);
      const a = await phone({app: true, ua: IPHONE}); await a.p.goto(url); await a.menu(); assert.equal((await a.all())['remix-purse'], '555'); assert(!a.p.url().includes('move'));
      await a.p.evaluate(() => localStorage['remix-purse'] = '700'); await a.p.goto('about:blank'); await a.p.goto(url); await a.menu(); assert.equal((await a.all())['remix-purse'], '700'); await a.end() }]; // the next starts change nothing
  await Promise.all(jobs.map(j => j())); console.log('moving ok');
}
if (process.argv[1] === new URL(import.meta.url).pathname) { const {chromium} = createRequire(import.meta.url)('playwright'), b = await chromium.launch(); try { await moving(b, process.argv[2]) } finally { await b.close() } }
