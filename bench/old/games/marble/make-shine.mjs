// Makes shine.bin: the light from all around (three's RoomEnvironment, made soft for every roughness), so that no phone has to compute it at the start.
// The finest of its sizes is left out, because no marble is big enough on the screen to show it. Usage: node make-shine.mjs (needs playwright)
// In the file: 384 x 512 pixels, deflated; four planes (red, green, blue, shared exponent), every byte as the difference to the one before
import {createRequire} from 'node:module'; import {createServer} from 'node:http'; import {readFileSync, writeFileSync} from 'node:fs'; import {deflateSync} from 'node:zlib';
const {chromium} = createRequire(process.cwd() + '/')('playwright'), here = new URL('.', import.meta.url), srv = createServer((q, r) => { const js = q.url === '/three.js'; r.writeHead(200, {'content-type': js ? 'text/javascript' : 'text/html'}); r.end(js ? readFileSync(new URL('three.js', here)) : '<!doctype html>') }); await new Promise(ok => srv.listen(0, ok));
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}), p = await b.newPage(); await p.goto(`http://localhost:${srv.address().port}/`);
const planes = await p.evaluate(async () => {
  const T = await import('/three.js'), ren = new T.WebGLRenderer(), t = new T.PMREMGenerator(ren).fromScene(new T.RoomEnvironment(), .03), W = 384, H = 512, px = new Uint16Array(W * H * 4), out = new Uint8Array(W * H * 4); if (t.width !== 768 || t.height !== 1024) throw Error('size');
  ren.readRenderTargetPixels(t, 0, 512, W, H, px); const half = h => { const e = h >> 10 & 31, m = h & 1023; return e ? 2 ** (e - 15) * (1 + m / 1024) : m * 2 ** -24 };
  for (let i = 0; i < W * H; i++) { const c = [0, 1, 2].map(k => half(px[i * 4 + k])), top = Math.max(...c); if (top < 1e-6) continue; const e = Math.floor(Math.log2(top)) + 1; c.forEach((v, k) => { out[k * W * H + i] = Math.min(255, Math.round(v / 2 ** e * 256)) }); out[3 * W * H + i] = e + 128 } return [...out];
});
await b.close(); srv.close(); const d = Uint8Array.from(planes, (v, i) => v - (planes[i - 1] || 0)); writeFileSync(new URL('shine.bin', here), deflateSync(d, {level: 9})); console.log('shine.bin', readFileSync(new URL('shine.bin', here)).length, 'bytes');
