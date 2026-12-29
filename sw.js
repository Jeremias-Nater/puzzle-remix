// Offline play: takes everything from the network while there is one, and keeps the last copy for when there isn't,
// or when the server answers with an error.
// Nobody has to keep a list of files: at install it follows the links from the menu into every game. Files whose names a
// game puts together in code are kept once they were loaded, or named in its game.json: "offline": ["levels/0.json"].
const CACHE = 'puzzle-remix-1';
async function crawl(c, seen, url, missing) { // missing: takes what is stored already and only loads the rest
  url = new URL(url, location).href.split(/[?#]/)[0]; if (seen.has(url) || !url.startsWith(registration.scope)) return; seen.add(url);
  try {
    const have = missing && await c.match(url), r = have || await fetch(url, {cache: 'no-cache'}); if (!r.ok) return; if (!have) await c.put(url, r.clone());
    if (!/\.(html|js|css|webmanifest)$|\/$/.test(url)) return;
    const text = await r.text();
    await Promise.all([...text.matchAll(/['"(]((?:\.\/|[\w-]+\/)*[\w-]+\.(?:html|js|css|json|txt|png|svg|jpg|webp|mp3|woff2|webmanifest))['")]/g)].map(m => crawl(c, seen, new URL(m[1], url), missing)));
  } catch (e) {}
}
async function storeAll(missing) {
  const c = await caches.open(CACHE), seen = new Set(); await crawl(c, seen, './', missing);
  const games = await (await fetch('games.json', {cache: 'no-cache'})).json();
  await Promise.all(games.map(async g => { try { const j = await (await fetch(g + '/game.json')).json(); await Promise.all(['game.json', 'index.html', j.cover, ...(/\.js$/.test(j.room || '') ? [j.room] : []), ...(j.offline || [])].map(f => crawl(c, seen, g + '/' + f, missing))) } catch (e) {} }));
}
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(storeAll(false)) });
self.addEventListener('message', e => { if (e.data === 'more') e.waitUntil(storeAll(true).catch(() => {})) }); // the menu asks at every start: games may have been added
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('puzzle-remix-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), old = () => c.match(e.request, {ignoreSearch: true});
    const net = fetch(e.request, {cache: 'no-cache'}).then(r => { if (r.ok) { c.put(e.request, r.clone()); return r } return r.type === 'opaqueredirect' ? r : old().then(o => o || r) }); net.catch(() => {});
    const slow = new Promise(r => setTimeout(r, 2500)).then(old).then(r => r || net); // a slow network gets 2.5 s, then the stored copy is used
    try { return await Promise.race([net, slow]) } catch (x) { return await old() || Response.error() }
  })());
});
