// Draws the app icons and the favicon: a photo of the skyline (skyline/) by day. Usage: node tools/make-icons.mjs (needs playwright)
// node tools/make-icons.mjs dev: the ones of the dev app, in tools/dev/: by night, with a yellow band that says DEV
import {readFileSync} from 'node:fs'; import {createRequire} from 'node:module'; import {createServer} from 'node:http';
const {chromium} = createRequire(import.meta.url)('playwright'), root = new URL('..', import.meta.url).pathname, dev = process.argv[2] === 'dev', out = root + (dev ? 'tools/dev/' : '');
const page = `<style>body{margin:0;overflow:hidden}canvas,#hands{position:fixed;inset:0;width:100%;height:100%}</style><canvas id="c"></canvas><div id="hands"></div><script type="module">
import {createSkyline} from './skyline/skyline.js';
const games = await Promise.all((await (await fetch('games.json')).json()).map(async path => ({...await (await fetch(path + '/game.json')).json(), path})));
const s = self.s = await createSkyline({canvas: c, hands, games, sound: () => false, vib: () => false, on: {say() {}, people() {}, coin() {}, night() {}}});
s.set(Array.from({length: 31}, (_, i) => games[(i * 5 + (i / 12 | 0)) % games.length].id)); s.setTime(${dev ? 0 : 12}); s.menu(0, 0); self.ready = 1</script>`;
const srv = createServer((q, r) => { const p = q.url.split('?')[0].slice(1); try { r.writeHead(200, {'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.json') ? 'application/json' : 'text/html'}); r.end(p ? readFileSync(root + p) : page) } catch (e) { r.end() } }); await new Promise(ok => srv.listen(0, ok));
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}), p = await b.newPage({viewport: {width: 512, height: 512}, deviceScaleFactor: 2, reducedMotion: 'reduce'});
await p.goto('http://localhost:' + srv.address().port + '/'); await p.waitForFunction(() => self.ready);
await p.evaluate(() => { const {P, Q, towers} = s.T; Object.assign(Q, {x: towers[0].g.position.x, y: 3.1, z: towers[0].g.position.z, d: 18, p: .24}); Object.assign(P, Q); s.wake() }); await p.waitForTimeout(4000); const photo = (await p.screenshot()).toString('base64');
const band = (s, n) => { const top = n.includes('maskable') ? .62 : .7; return `<div style="position:absolute;left:0;top:${s * top}px;width:${s}px;height:${s * .24}px;background:#ffd23f;color:#2b2140;font:900 ${s * .22}px/${s * .24}px Arial,sans-serif;letter-spacing:${s * .02}px;text-align:center">DEV</div>` };
const small = await (await b.newContext()).newPage();
// zoom: maskable ones are cut to a circle or another shape by Android, so the tower is smaller there; in the tiny one it fills the picture
for (const [n, s, zoom] of [['icon-192', 192, 1.3], ['icon-512', 512, 1.3], ['icon-maskable-192', 192, 1], ['icon-maskable-512', 512, 1], ['apple-touch-icon', 180, 1.3], ['favicon-32', 32, 1.75]]) {
  await small.setViewportSize({width: s, height: s}); await small.setContent(`<style>body{margin:0;overflow:hidden}img{display:block;width:${s}px;height:${s}px;transform-origin:48% 62%;transform:scale(${zoom})}</style><img src="data:image/png;base64,${photo}">${dev ? band(s, n) : ''}`); await small.waitForTimeout(100);
  await small.screenshot({path: out + n + '.png'});
}
await b.close(); srv.close();
