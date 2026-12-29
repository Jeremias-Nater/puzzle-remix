// Draws the app icons and the favicon: a photo of the skyline (skyline/) by day. Usage: node tools/make-icons.mjs (needs playwright)
// node tools/make-icons.mjs dev: the ones of the dev app, in tools/dev/: by night, with a yellow band that says DEV
// Installed apps take a new icon only when its address in the manifest changes: after new pictures raise the number behind the ? in both
// manifest.webmanifest files and in index.html
import {readFileSync} from 'node:fs'; import {createRequire} from 'node:module'; import {createServer} from 'node:http';
const {chromium} = createRequire(import.meta.url)('playwright'), root = new URL('..', import.meta.url).pathname, dev = process.argv[2] === 'dev', out = root + (dev ? 'tools/dev/' : '');
const page = `<style>body{margin:0;overflow:hidden}canvas,#hands{position:fixed;inset:0;width:100%;height:100%}</style><canvas id="c"></canvas><div id="hands"></div><script type="module">
import {createSkyline} from './skyline/skyline.js';
const games = await Promise.all((await (await fetch('games.json')).json()).map(async path => ({...await (await fetch(path + '/game.json')).json(), path})));
const s = self.s = await createSkyline({canvas: c, hands, games, sound: () => false, vib: () => false, on: {say() {}, people() {}, coin() {}, night() {}}});
const rooms = Array.from({length: 31}, (_, i) => games[(i * 5 + (i / 12 | 0)) % games.length].id);
Object.assign(rooms, {30: 'snake', 29: 'piggy', 19: 'parking', 18: 'hole', 17: 'screw', 7: 'munch', 6: 'bus', 5: 'hexa'}); // the ones at the front
s.set(rooms); s.setTime(${dev ? 0 : 12}); s.menu(0, 0); self.ready = 1</script>`;
const srv = createServer((q, r) => { const p = q.url.split('?')[0].slice(1); try { r.writeHead(200, {'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.json') ? 'application/json' : 'text/html'}); r.end(p ? readFileSync(root + p) : page) } catch (e) { r.end() } }); await new Promise(ok => srv.listen(0, ok));
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}), p = await b.newPage({viewport: {width: 512, height: 512}, deviceScaleFactor: 2, reducedMotion: 'reduce'});
await p.goto('http://localhost:' + srv.address().port + '/'); await p.waitForFunction(() => self.ready);
// d: how far away the camera is, without the crane, which would be cut off
const photo = async (d, y, tilt, x = 0) => { await p.evaluate(([d, y, tilt, x]) => { const {P, Q, towers: [T]} = s.T; T.crane.removeFromParent(); Object.assign(Q, {x: T.g.position.x + x, y, z: T.g.position.z, d, p: tilt}); Object.assign(P, Q); s.wake() }, [d, y, tilt, x]); await p.waitForTimeout(4000); return (await p.screenshot()).toString('base64') };
// Android cuts the maskable ones to a circle or another shape, so the tower is smaller there
const near = await photo(10.5, 3.1, .24), far = await photo(13, 3, .2, .05);
const band = (s, n) => { const top = n.includes('maskable') ? .62 : .7; return `<div style="position:absolute;left:0;top:${s * top}px;width:${s}px;height:${s * .24}px;background:#ffd23f;color:#2b2140;font:900 ${s * .22}px/${s * .24}px Arial,sans-serif;letter-spacing:${s * .02}px;text-align:center">DEV</div>` };
const small = await (await b.newContext()).newPage();
for (const [n, s, photo, zoom] of [['icon-192', 192, near, 1], ['icon-512', 512, near, 1], ['icon-maskable-192', 192, far, 1], ['icon-maskable-512', 512, far, 1], ['apple-touch-icon', 180, near, 1], ['favicon-32', 32, near, 1.1]]) {
  await small.setViewportSize({width: s, height: s}); await small.setContent(`<style>body{margin:0;overflow:hidden}img{display:block;width:${s}px;height:${s}px;transform-origin:48% 62%;transform:scale(${zoom})}</style><img src="data:image/png;base64,${photo}">${dev ? band(s, n) : ''}`); await small.waitForTimeout(100);
  await small.screenshot({path: out + n + '.png'});
}
await b.close(); srv.close();
