// THE WAY BACK, not in use once .github/workflows/site.yml serves both addresses: every file counts as a Worker request
// here, and the free plan ends at 100,000 a day. The Worker "puzzle-remix" stays uploaded; giving an address back to it
// (Cloudflare, Workers, puzzle-remix, Domains) is all it takes.
// It serves this public repo straight from GitHub:
//   https://puzzle-remix.nater-web.ch       branch stable, for players
//   https://dev.puzzle-remix.nater-web.ch   branch main, about half a minute after each push
// So nothing has to be deployed after a push. Only a change to this file has to be uploaded to Cloudflare.
const REPO = 'jeremias-nater/puzzle-remix', DEV = 'dev.puzzle-remix.nater-web.ch';
const TYPES = {html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', webmanifest: 'application/manifest+json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2', mp3: 'audio/mpeg', txt: 'text/plain; charset=utf-8', md: 'text/plain; charset=utf-8'};
const kept = ttl => ({cf: {cacheEverything: true, cacheTtlByStatus: {'200-299': ttl, '300-599': 0}}});

// The newest commit of a branch, as git itself asks for it (no API limit). If GitHub doesn't answer: the last one known here.
async function commit(branch, ctx) {
  const key = 'https://last-commit.invalid/' + branch;
  try {
    const r = await fetch(`https://github.com/${REPO}.git/info/refs?service=git-upload-pack`, kept(20)), sha = r.ok && ((await r.text()).match(new RegExp(`([0-9a-f]{40}) refs/heads/${branch}\\n`)) || [])[1];
    if (sha) { ctx.waitUntil(caches.default.put(key, new Response(sha, {headers: {'cache-control': 'max-age=2592000'}}))); return sha }
  } catch (e) {}
  const old = await caches.default.match(key); return old ? old.text() : null;
}
// A file of one commit never changes, so Cloudflare keeps it for a year
async function file(sha, path) {
  for (const base of [`https://raw.githubusercontent.com/${REPO}/${sha}/`, `https://cdn.jsdelivr.net/gh/${REPO}@${sha}/`]) try { const r = await fetch(base + path, kept(31536000)); if (r.ok || r.status === 404) return r } catch (e) {}
  return null;
}
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), dev = url.hostname === DEV;
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', {status: 405, headers: {allow: 'GET, HEAD'}});
    if (url.protocol === 'http:') { url.protocol = 'https:'; return Response.redirect(url.href, 301) }
    let path = url.pathname.slice(1); if (!path || path.endsWith('/')) path += 'index.html';
    const sha = await commit(dev ? 'main' : 'stable', ctx), r = sha && await file(sha, path), headers = new Headers({'cache-control': 'no-cache', 'x-content-type-options': 'nosniff'});
    if (dev) headers.set('x-robots-tag', 'noindex');
    if (!r) return new Response('GitHub does not answer, please try again soon.', {status: 503, headers});
    if (!r.ok) return new Response('Not found', {status: 404, headers});
    headers.set('content-type', TYPES[path.split('.').pop().toLowerCase()] || 'application/octet-stream'); headers.set('x-commit', sha);
    const tag = (r.headers.get('etag') || '').replace(/^W\//, ''); if (tag) headers.set('etag', 'W/' + tag);
    if (tag && (request.headers.get('if-none-match') || '').includes(tag)) return new Response(null, {status: 304, headers});
    if (dev && path === 'manifest.webmanifest') return new Response((await r.text()).replaceAll('"Puzzle Remix"', '"Puzzle Remix Dev"'), {headers}); // two apps on one phone stay apart
    return new Response(r.body, {headers});
  },
};
