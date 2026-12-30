// Notifications on the developer's devices (Web Push): "3 new players". Nothing but numbers goes through the push service of the browser,
// encrypted for the device (RFC 8291), and signed with a key pair that the Worker makes itself and keeps in the database (VAPID, RFC 8292).
// `news` counts the players new on the live game as their first report comes in. The first one is told at once, everybody
// who comes in the next PAUSE together after it, so that the phone doesn't buzz for each.
export const PAUSE = 1800;
const enc = s => new TextEncoder().encode(s), join = (...l) => { const o = new Uint8Array(l.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of l) { o.set(x, i); i += x.length } return o };
export const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''), bytes = s => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt());
const SERVICES = /^(fcm\.googleapis\.com|([\w-]+\.)*push\.services\.mozilla\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*notify\.windows\.com)$/;
export async function seal(text, p256dh, auth) {
  const their = bytes(p256dh), mine = await crypto.subtle.generateKey({name: 'ECDH', namedCurve: 'P-256'}, true, ['deriveBits']), own = new Uint8Array(await crypto.subtle.exportKey('raw', mine.publicKey)), salt = crypto.getRandomValues(new Uint8Array(16));
  const shared = await crypto.subtle.deriveBits({name: 'ECDH', public: await crypto.subtle.importKey('raw', their, {name: 'ECDH', namedCurve: 'P-256'}, false, [])}, mine.privateKey, 256);
  const hkdf = async (from, salt, info, n) => new Uint8Array(await crypto.subtle.deriveBits({name: 'HKDF', hash: 'SHA-256', salt, info}, await crypto.subtle.importKey('raw', from, 'HKDF', false, ['deriveBits']), n * 8));
  const base = await hkdf(shared, bytes(auth), join(enc('WebPush: info\0'), their, own), 32), key = await crypto.subtle.importKey('raw', await hkdf(base, salt, enc('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  return join(salt, [0, 0, 16, 0, own.length], own, new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv: await hkdf(base, salt, enc('Content-Encoding: nonce\0'), 12)}, key, join(enc(text), [2]))));
}
async function keys(db) { // {jwk, pub}
  let r = await db.prepare('SELECT keys FROM news').first(); if (r.keys) return JSON.parse(r.keys);
  const k = await crypto.subtle.generateKey({name: 'ECDSA', namedCurve: 'P-256'}, true, ['sign']); await db.prepare('UPDATE news SET keys = ?1 WHERE keys IS NULL').bind(JSON.stringify({jwk: await crypto.subtle.exportKey('jwk', k.privateKey), pub: b64(await crypto.subtle.exportKey('raw', k.publicKey))})).run();
  r = await db.prepare('SELECT keys FROM news').first(); return JSON.parse(r.keys);
}
async function post(db, device, message) { // true: it is on its way
  const {jwk, pub} = await keys(db), head = [{typ: 'JWT', alg: 'ES256'}, {aud: new URL(device.endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: 'https://reports.puzzle-tower.app'}].map(x => b64(enc(JSON.stringify(x)))).join('.');
  const sign = await crypto.subtle.sign({name: 'ECDSA', hash: 'SHA-256'}, await crypto.subtle.importKey('jwk', jwk, {name: 'ECDSA', namedCurve: 'P-256'}, false, ['sign']), enc(head));
  const r = await fetch(device.endpoint, {method: 'POST', body: await seal(JSON.stringify(message), device.p256dh, device.auth), headers: {authorization: `vapid t=${head}.${b64(sign)}, k=${pub}`, 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '86400', urgency: 'high', topic: 'new-players'}});
  if (r.status === 404 || r.status === 410) await db.prepare('DELETE FROM devices WHERE endpoint = ?1').bind(device.endpoint).run(); // switched off or the app was removed
  else if (!r.ok) console.error('push', r.status, (await r.text()).slice(0, 300)); return r.ok;
}
const send = async (db, list, message) => (await Promise.all(list.map(d => post(db, d, message).catch(e => { console.error('push', e); return false })))).some(Boolean);
// after a new player, and every 10 minutes for those who came during the pause
export async function tell(env, now = Math.floor(Date.now() / 1000)) {
  const db = env.DB, w = await db.prepare('SELECT n, told, sent FROM news').first(); if (!w || w.n <= w.told || now - w.sent < PAUSE) return false;
  const list = (await db.prepare('SELECT * FROM devices').all()).results, took = await db.prepare('UPDATE news SET told = ?1, sent = ?2 WHERE told = ?3 AND sent = ?4').bind(w.n, list.length ? now : w.sent, w.told, w.sent).run(); // two at once: one of them tells
  if (!took.meta.changes || !list.length) return false;
  const {n: today} = await db.prepare("SELECT coalesce(sum(v0), 0) AS n FROM (SELECT * FROM kept WHERE env = 'live' AND day = ?1 AND game = '' UNION ALL SELECT * FROM fresh WHERE env = 'live' AND day = ?1 AND game = '') WHERE k = 'new'").bind(Math.floor(now / 86400)).first(), n = w.n - w.told;
  if (await send(db, list, {title: n === 1 ? '1 new player' : n + ' new players', body: today > n ? today + ' today' : 'Tap to see how they play'})) return true;
  await db.prepare('UPDATE news SET told = ?1, sent = ?2 WHERE told = ?3 AND sent = ?4').bind(w.told, now - PAUSE + 540, w.n, now).run(); return false; // the service didn't answer: again in 10 minutes
}
// GET: the public key. POST: this device wants them {endpoint, keys, first}; first: it was switched on just now, and gets one to see that it works. DELETE: no more
export async function devices(q, env, text, json) {
  const db = env.DB; if (q.method === 'GET') return json({key: (await keys(db)).pub});
  let d; try { d = JSON.parse(text); const u = new URL(d.endpoint); if (u.origin !== env.PUSH_TEST && (u.protocol !== 'https:' || !SERVICES.test(u.host))) d = null } catch (e) { d = null } if (!d || d.endpoint.length > 1000) return json({error: 'device'}, 400);
  if (q.method === 'DELETE') { await db.prepare('DELETE FROM devices WHERE endpoint = ?1').bind(d.endpoint).run(); return json({ok: true}) }
  const p256dh = d.keys?.p256dh, auth = d.keys?.auth; try { if (bytes(p256dh).length !== 65 || bytes(auth).length !== 16) throw 0 } catch (e) { return json({error: 'device'}, 400) }
  await db.batch([
    db.prepare('UPDATE news SET told = n WHERE NOT EXISTS (SELECT 1 FROM devices)'), // the first device: whoever came before is no news
    db.prepare('INSERT OR REPLACE INTO devices SELECT ?1, ?2, ?3 WHERE (SELECT count(*) FROM devices WHERE endpoint <> ?1) < 10').bind(d.endpoint, p256dh, auth),
  ]);
  return json({ok: d.first ? await post(db, {endpoint: d.endpoint, p256dh, auth}, {title: 'Notifications are on', body: 'You hear from here when new players come.'}).catch(() => false) : true});
}
// the page's service worker: shows them, and a tap opens the page
export const SW = `self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('push', e => { let m = {}; try { m = e.data.json() } catch (x) {} e.waitUntil(registration.showNotification(m.title || 'New players', {body: m.body || '', icon: '/icon-192.png', badge: '/badge.png', tag: 'new-players', renotify: true, data: '/'})) });
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({type: 'window', includeUncontrolled: true}).then(l => l.length ? l[0].focus() : clients.openWindow('/'))) });`;
