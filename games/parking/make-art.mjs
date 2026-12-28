// node games/parking/make-art.mjs [part ...]   renders pics/*.webp from the 3D models in models.mjs. Parts: cars, drive, things, props, train, town, cover
// The game itself only needs the pictures. This needs playwright and three.js (npm i three, then THREE=<folder>/node_modules/three).
import {createServer} from 'node:http'; import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'; import {createRequire} from 'node:module';
const lib = process.env.THREE, out = new URL(process.env.OUT ? 'file://' + process.env.OUT + '/' : 'pics/', import.meta.url).pathname, parts = process.argv.slice(2); mkdirSync(out, {recursive: true});
const page = `<!DOCTYPE html><meta charset="utf-8"><style>@font-face{font-family:Fredoka;src:url(font);font-weight:300 700}</style><script type="importmap">{"imports": {"three": "/build/three.module.js", "three/addons/": "/examples/jsm/"}}</script><script type="module">${readFileSync(new URL('models.mjs', import.meta.url))}</script>`;
const srv = createServer((q, r) => { const u = q.url.split('?')[0]; try { const b = u === '/' ? page : u === '/font' ? readFileSync(new URL('fredoka.woff2', import.meta.url)) : readFileSync(lib + u); r.writeHead(200, {'content-type': u === '/' ? 'text/html' : u === '/font' ? 'font/woff2' : 'text/javascript'}); r.end(b) } catch (e) { r.writeHead(404); r.end() } }).listen(0);
const {chromium} = createRequire(process.env.PLAYWRIGHT || import.meta.url)('playwright'), b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
await Promise.all((parts.length ? parts : ['cars', 'drive', 'things', 'props', 'train', 'town', 'cover']).map(async name => {
  const p = await b.newPage(); p.on('pageerror', e => console.error(name, e.message)); p.on('console', m => m.type() === 'error' && console.error(name, m.text())); await p.goto('http://localhost:' + srv.address().port + '/'); await p.waitForFunction('self.make', null, {timeout: 60000});
  const data = Buffer.from((await p.evaluate(n => make(n), name)).split(',')[1], 'base64'); writeFileSync(out + name + '.webp', data); console.log(name, Math.round(data.length / 1024) + ' KB');
}));
await b.close(); srv.close();
