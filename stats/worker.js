// The Worker "puzzle-remix-stats": takes the phones' anonymous reports (POST /report on every address of the game, by a route
// that comes before the game's files) and shows the developer's page at https://reports.puzzle-tower.app.
// Set up once: the database (schema.sql), the routes, the page's domain, the cron trigger and the secret SETUP. After that
// .github/workflows/stats.yml uploads changes. No IP address, no browser name and no id of a person or phone is stored.
import page from './page.html';
import {ASKS} from '../asks.js';
import {STEPS, SIZES} from '../report.js';
import {WISHES, LONG} from '../wishes.js';
import {pace, EVERY} from './pace.js';
import {tell, devices, SW} from './push.js';
import icon180 from './icon-180.png'; import icon192 from './icon-192.png'; import icon512 from './icon-512.png'; import iconMaskable from './icon-maskable.png'; import badge from './badge.png';
const json = (x, status = 200) => new Response(typeof x === 'string' ? x : JSON.stringify(x), {status, headers: {'content-type': 'application/json', 'cache-control': 'no-store'}});
const LIVE = ['puzzle-tower.app'], GAME = [...LIVE, ...LIVE.map(h => 'dev.' + h)], V = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], sums = V.map(i => `sum(coalesce(v${i}, 0)) AS v${i}`).join(', '), vs = V.map(i => 'v' + i).join(', ');
// Against floods, from the outside in: 1. a rate limiting rule of the zone (more than 10 requests to /report in 10 s from one address are
// blocked before they reach the Worker and count), 2. ONE: per address and minute, ALL: everybody together at one Cloudflare location,
// 3. PER_DAY per address, 4. the daily budget of pace.js: then nothing is written until midnight UTC. A refused phone keeps its results.
// The game never depends on any of it. To stop reports at once: delete the /report routes in Cloudflare
const later = s => json({next: s, keep: true});
async function tooMany(q, env) {
  let ip = q.headers.get('cf-connecting-ip') || ''; if (ip.includes(':')) ip = ip.split(':').slice(0, 4).join(':'); // one connection has a whole block of the new long addresses
  if (env.ONE && !(await env.ONE.limit({key: ip})).success) return 300; if (env.ALL && !(await env.ALL.limit({key: 'all'})).success) return 600;
  const left = 86400 - Math.floor(Date.now() / 1000) % 86400, key = 'https://count.invalid/' + await hash(`${Math.floor(Date.now() / 864e5)} ${ip} ${env.SETUP}`), n = +(await (await caches.default.match(key))?.text() || 0) + 1; // a scrambled address with a number, gone at midnight; it never gets into the database
  if (n > (+env.PER_DAY || 500)) return Math.min(left + 60, 7200); await caches.default.put(key, new Response(String(n), {headers: {'cache-control': 'max-age=' + left}})); return 0;
}
// only rows as report.js makes them, with believable numbers; anything else is left out
const SHARED = x => /^(ask|wish):\d{1,3}$/.test(x[2]) ? !x[1] && x.length < 8 && x.slice(3).every(n => Number.isInteger(n) && n >= 0 && n <= 200) : !x[1] && x.length < 7 && x.slice(3).every(n => n === 0 || n === 1);
const LAG = x => { const [s, frames, lost, jerks, thirty, rough] = x.slice(3); return x.length === 9 && x.slice(3).every(n => Number.isInteger(n) && n >= 0) && /-/.test(x[2]) === !x[1] && s <= 43200 && frames <= s * 260 + 260 && lost <= frames && jerks <= lost && thirty <= s && rough <= s };
const MOST = [100, 500, 100, 100, 500, 500, 100, 100, 43200, 50000], ONCE = /^(new|old|back:.*)$/;
export function clean(text, today) {
  let m; try { m = JSON.parse(text) } catch (e) { return null } if (!m || !Number.isSafeInteger(m.i) || m.i < 1 || !Array.isArray(m.r)) return null;
  const r = m.r.slice(0, 400).filter(x => Array.isArray(x) && x.length > 3 && x.length < 14 && Number.isInteger(x[0]) && x[0] > today - 400 && typeof x[1] === 'string' && /^[a-z0-9-]{0,20}$/.test(x[1]) && typeof x[2] === 'string' && /^([nc]\d{1,5}|new|old|earned|phone|back:\d{1,4}|use:[\w-]{1,20}|lag:[adi]\d?(-\d{1,4})?(@([0-9a-f]{7}|mix))?|got:\d{1,4}|tower:\d{1,4}|ask:\d{1,3}|wish:\d{1,3}|in:[a-z0-9]{8}-\d{1,3})$/.test(x[2]) && (/^(ask|wish|in):/.test(x[2]) ? SHARED(x) : /^lag:/.test(x[2]) ? LAG(x) : /^got:/.test(x[2]) ? STEPS.includes(+x[2].slice(4)) && !x[1] && x.length === 5 && x[3] === 1 && (x[4] === 0 || x[4] === 1) : /^tower:/.test(x[2]) ? SIZES.includes(+x[2].slice(6)) && !x[1] && x.length === 4 && Math.abs(x[3]) === 1 : /^[nc]\d/.test(x[2]) ? x.slice(3).every((n, i) => Number.isInteger(n) && Math.abs(n) <= MOST[i]) : ONCE.test(x[2]) ? x.length === 4 && x[3] === 1 && !x[1] : x[2] === 'phone' ? x.length === 4 && x[3] === 1 && x[1] : x.length < 6 && x.slice(3).every(n => Number.isInteger(n) && Math.abs(n) <= 50000)));
  if (new Set(r.map(x => /^lag:.*@(.*)/.exec(x[2])?.[1])).size > 21) return null; // no phone saw so many versions between two reports
  if (r.filter(x => x[2] === 'new' || x[2] === 'old').length > 1 || new Set(r.filter(x => x[2].startsWith('in:')).map(x => x[2])).size > 1 || new Set(r.map(x => x.slice(0, 3).join('|'))).size < r.length) return null; // one phone is new once, came through one link, and names a level once a day
  return r.length ? {id: m.i, rows: r.map(x => [Math.min(x[0], today + 1), ...x.slice(1)])} : null;
}
// stops reading after 60,000 characters, whatever the header says
async function body(q) { let s = '', d = new TextDecoder(); for await (const c of q.body || []) { s += d.decode(c, {stream: true}); if (s.length > 6e4) return '' } return s }
// What a player wrote: {i, m: {w, text, de, n}}. Plain text; the page shows it as text, never as HTML
export function letter(text) {
  let x; try { x = JSON.parse(text) } catch (e) { return null } const m = x?.m, w = WISHES.find(w => w.id === m?.w); if (!w || !Number.isSafeInteger(x.i) || x.i < 1 || typeof m.text !== 'string') return null;
  const s = m.text.slice(0, LONG).replace(/[\p{Cc}\p{Cf}\p{Cs}]+/gu, ' ').trim();
  return s ? {id: x.i, w: w.id, text: s, de: m.de ? 1 : 0, n: Number.isInteger(m.n) ? Math.max(0, Math.min(1e6, m.n)) : 0} : null;
}
const LETTERS = 500; // a day, from everybody together. After that they wait on the phones
async function write(m, env, url, now) {
  const day = Math.floor(now / 86400), [a] = await env.DB.batch([
    env.DB.prepare('INSERT OR IGNORE INTO messages SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7 WHERE coalesce((SELECT n FROM letters WHERE day = ?8), 0) < ?9 RETURNING id').bind(m.id, now, LIVE.includes(url.hostname) ? 'live' : 'dev', m.w, m.text, m.de, m.n, day, LETTERS),
    env.DB.prepare('INSERT INTO letters SELECT ?1, 1 WHERE changes() > 0 ON CONFLICT (day) DO UPDATE SET n = n + 1').bind(day),
  ]);
  return json({got: !!a.results.length || !!await env.DB.prepare('SELECT 1 FROM messages WHERE id = ?1').bind(m.id).first()}); // it may have been here already
}
async function wishes(q, env, url) {
  if (q.method === 'DELETE') { const id = +url.searchParams.get('id'); if (Number.isSafeInteger(id)) await env.DB.prepare('DELETE FROM messages WHERE id = ?1').bind(id).run(); return json({ok: true}) }
  const which = url.searchParams.get('env') === 'dev' ? 'dev' : 'live', ask = sql => env.DB.prepare(sql).bind(which);
  const [windows, texts] = await env.DB.batch([ask("SELECT w, count(*) AS n FROM messages WHERE env = ?1 GROUP BY w"), ask("SELECT * FROM messages WHERE env = ?1 ORDER BY at DESC LIMIT 300")]);
  return json({windows: windows.results, texts: texts.results, titles: WISHES.map(w => ({id: w.id, title: w.en[0]}))});
}
async function report(q, env, url, after) {
  const origin = q.headers.get('origin'); if (origin && origin !== url.origin) return json({next: 3600});
  const wait = await tooMany(q, env); if (wait) return later(wait);
  if (+q.headers.get('content-length') > 6e4) return json({next: 3600});
  const now = Math.floor(Date.now() / 1000), text = await body(q); if (/^\{"i":\d+,"m":/.test(text)) { const w = letter(text); return w ? write(w, env, url, now) : json({got: true}) } // got: it can never be used, the phone may forget it
  const m = clean(text, Math.floor(now / 86400)); if (!m) return json({next: 3600}); // nothing to keep: the phone may forget it
  const fresh = LIVE.includes(url.hostname) && m.rows.some(r => r[2] === 'new'); // somebody plays for the first time
  const got = await env.DB.batch([ // a report that was taken already changes nothing
    env.DB.prepare('INSERT OR IGNORE INTO reports SELECT ?1, ?2, ?3, ?4 WHERE (SELECT full FROM pace) = 0 AND NOT EXISTS (SELECT 1 FROM seen WHERE hour = ?5 AND instr(ids, ?6))').bind(m.id, now, LIVE.includes(url.hostname) ? 'live' : 'dev', JSON.stringify(m.rows), Math.floor(m.id / 2 ** 20 / 3600), `,${m.id},`),
    ...(fresh ? [env.DB.prepare('UPDATE news SET n = n + 1 WHERE changes() > 0')] : []),
    env.DB.prepare('SELECT next, full FROM pace'),
  ]), p = got.at(-1); if (fresh && got[1].meta.changes) after(tell(env).catch(e => console.error(e)));
  const {next, full} = p.results[0]; return full ? later(86400 - now % 86400 + 60) : json({next});
}
// every 10 minutes: how often phones may report from now on; once an hour the reports become sums
export async function tick(env, now = Math.floor(Date.now() / 1000), hourly = now % 3600 < EVERY) {
  const db = env.DB, [a] = await db.batch([db.prepare('SELECT p.*, (SELECT count(*) FROM reports WHERE at > p.at AND at <= ?1) AS n FROM pace p').bind(now)]), was = a.results[0], p = pace(was, was.n, now);
  const todo = [db.prepare('UPDATE pace SET next = ?1, used = ?2, day = ?3, full = ?4, at = ?5').bind(p.next, p.used, p.day, p.full, now)];
  if (hourly) todo.push( // all or nothing. at <= now: later ones are not counted in `used` yet
    db.prepare(`INSERT OR REPLACE INTO sums SELECT env, day, game, json_group_array(json_array(k, ${vs})) FROM (SELECT env, day, game, k, ${sums} FROM (SELECT * FROM fresh UNION ALL SELECT * FROM kept WHERE (env, day, game) IN (SELECT DISTINCT env, day, game FROM fresh)) GROUP BY env, day, game, k) GROUP BY env, day, game`),
    db.prepare(`INSERT INTO seen SELECT id / 1048576 / 3600, ',' || group_concat(id, ',') || ',' FROM reports WHERE true GROUP BY 1 ON CONFLICT (hour) DO UPDATE SET ids = ids || excluded.ids`),
    db.prepare('UPDATE pace SET used = used + (SELECT count(*) FROM reports WHERE at > ?1), at = max(at, (SELECT coalesce(max(at), 0) FROM reports))').bind(now), // came in during this very moment
    db.prepare('DELETE FROM reports'),
    db.prepare('DELETE FROM seen WHERE hour < ?1').bind(Math.floor(now / 3600) - 24 * 60),
  );
  await db.batch(todo); return p;
}
// what the page draws. The database builds the text, so that this stays within 10 ms
async function data(env, url) {
  const which = url.searchParams.get('env') === 'dev' ? 'dev' : 'live', days = Math.max(1, Math.min(400, +url.searchParams.get('days') || 30)), today = Math.floor(Date.now() / 864e5), from = today - days + 1;
  const all = `(SELECT * FROM kept WHERE env = ?1 AND day >= ?2 UNION ALL SELECT * FROM fresh WHERE env = ?1 AND day >= ?2)`, ask = (sql, day = from) => env.DB.prepare(sql).bind(which, day);
  const [keys, byDay, phones, p, asks, links, codes, lag, far] = await env.DB.batch([
    ask(`SELECT game, json_group_array(json_array(k, ${vs})) AS data FROM (SELECT game, k, ${sums} FROM ${all} WHERE game <> '' GROUP BY game, k) GROUP BY game`),
    ask(`SELECT json_group_array(json_array(day, game, won, seconds, phones)) AS data FROM (SELECT day, game, sum(iif(k GLOB '[nc][0-9]*', v3, 0)) AS won, sum(iif(k GLOB '[nc][0-9]*', v8, 0)) AS seconds, sum(iif(k = 'phone', v0, 0)) AS phones FROM ${all} WHERE game <> '' GROUP BY day, game)`),
    ask(`SELECT json_group_array(json_array(day, k, n)) AS data FROM (SELECT day, k, sum(v0) AS n FROM ${all} WHERE game = '' AND k NOT GLOB 'ask:*' AND k NOT GLOB 'in:*' AND k NOT GLOB 'lag:*' AND k NOT GLOB 'wish:*' AND k NOT GLOB 'got:*' AND k NOT GLOB 'tower:*' GROUP BY day, k)`, from - 31), // a month more, for who came back
    env.DB.prepare('SELECT next, used, day, full, at, (SELECT count(*) FROM reports) AS waiting, (SELECT max(at) FROM reports) AS latest FROM pace'),
    ask(`SELECT CAST(substr(k, 5) AS INTEGER) AS id, sum(v0) AS shown, sum(v1) AS tapped, sum(v2) AS shared, sum(v3) AS closed FROM ${all} WHERE game = '' AND k GLOB 'ask:*' GROUP BY id`),
    ask(`SELECT CAST(substr(k, 13) AS INTEGER) AS id, sum(v0) AS came, sum(v1) AS won, sum(v2) AS ten FROM ${all} WHERE game = '' AND k GLOB 'in:*' GROUP BY id`),
    ask(`SELECT code, came, won, ten, count(*) OVER () AS codes FROM (SELECT substr(k, 4, 8) AS code, sum(v0) AS came, sum(v1) AS won, sum(v2) AS ten FROM ${all} WHERE game = '' AND k GLOB 'in:*' GROUP BY code) ORDER BY came DESC, won DESC LIMIT 20`),
    ask(`SELECT json_group_array(json_array(k, ${vs})) AS data FROM (SELECT k, ${sums} FROM ${all} WHERE game = '' AND k GLOB 'lag:*' GROUP BY k)`), // the tower
    ask(`SELECT k, sum(v0) AS n, sum(v1) AS late FROM ${all} WHERE game = '' AND (k GLOB 'got:*' OR k GLOB 'tower:*') GROUP BY k`), // how far new players got, how big towers are
  ]);
  const share = {}; for (const r of [...asks.results, ...links.results]) Object.assign(share[r.id] ||= {title: ASKS.find(a => a.id === r.id)?.en[0].replace(/\{\w\}/g, '…') || ''}, r); // per question, what it led to
  return json(`{"far":${JSON.stringify(far.results)},"share":${JSON.stringify({asks: Object.values(share), codes: codes.results})},"tower":${lag.results[0].data},"today":${today},"from":${from},"pace":${JSON.stringify(p.results[0])},"days":${byDay.results[0].data},"phones":${phones.results[0].data},"games":{${keys.results.map(r => JSON.stringify(r.game) + ':' + r.data).join()}}}`);
}
const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
// the developer's key is made on their own device with a link that works once, so it stands nowhere else: not here, not in a chat
const bearer = q => (q.headers.get('authorization') || '').replace(/^Bearer /, ''), allowed = async (q, env) => { const k = bearer(q); return k.length > 20 && !!await env.DB.prepare('SELECT 1 FROM door WHERE key = ?1').bind(await hash(k)).first() };
async function setup(q, env) {
  const key = await body(q); if (!env.SETUP || env.SETUP.length < 20 || await hash(bearer(q)) !== await hash(env.SETUP) || !/^[\w-]{32,64}$/.test(key)) return json({error: 'link'}, 401);
  const {meta} = await env.DB.prepare('INSERT OR IGNORE INTO door VALUES (1, ?1)').bind(await hash(key)).run(); return meta.changes ? json({ok: true}) : json({error: 'used'}, 409);
}
const ICONS = {'/icon-180.png': icon180, '/icon-192.png': icon192, '/icon-512.png': icon512, '/icon-maskable.png': iconMaskable, '/badge.png': badge}, APP = JSON.stringify({id: '/', name: 'Puzzle reports', short_name: 'Reports', start_url: '/', display: 'standalone', background_color: '#f5f3f6', theme_color: '#f5f3f6', icons: [['192', 'any'], ['512', 'any'], ['maskable', 'maskable']].map(([n, purpose]) => ({src: `/icon-${n}.png`, sizes: n === '192' ? '192x192' : '512x512', type: 'image/png', purpose}))});
export default {
  async fetch(q, env, ctx) {
    const url = new URL(q.url);
    try {
      if (url.pathname === '/report') return q.method === 'POST' ? await report(q, env, url, p => ctx.waitUntil(p)) : json({}, 405);
      if (url.pathname === '/data') return await allowed(q, env) ? await data(env, url) : json({error: 'key'}, 401);
      if (GAME.includes(url.hostname)) return json({}, 404);
      if (url.pathname === '/wishes') return await allowed(q, env) ? await wishes(q, env, url) : json({error: 'key'}, 401);
      if (url.pathname === '/push') return await allowed(q, env) ? await devices(q, env, q.method === 'GET' ? '' : await body(q), json) : json({error: 'key'}, 401);
      if (url.pathname === '/sw.js') return new Response(SW, {headers: {'content-type': 'text/javascript', 'cache-control': 'no-cache'}});
      if (url.pathname === '/setup' && q.method === 'POST') return await setup(q, env);
      if (url.pathname === '/app.webmanifest') return new Response(APP, {headers: {'content-type': 'application/manifest+json'}});
      if (ICONS[url.pathname]) return new Response(ICONS[url.pathname], {headers: {'content-type': 'image/png', 'cache-control': 'max-age=86400'}});
      if (url.pathname === '/') return new Response(page, {headers: {'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY', 'x-content-type-options': 'nosniff'}});
      return json({}, 404);
    } catch (e) { console.error(e); return json({error: 'later'}, 503) } // e.g. a daily limit: the phone keeps the report
  },
  async scheduled(e, env) { await tick(env, Math.floor(Date.now() / 1000), new Date(e.scheduledTime).getUTCMinutes() < 10); await tell(env) },
};
