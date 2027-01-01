// Makes light.js: the light from all around (three's RoomEnvironment, softened by its PMREMGenerator) as a small ready-made picture, because making
// it on the phone holds up the first level. Usage: node make-light.mjs   (needs playwright; only again if the light should change)
// Of three's picture only the part for a roughness of .21 and more is kept, faces of 16 x 16 and smaller. No material here is smoother than that.
import {createRequire} from 'node:module'; import {readFileSync, writeFileSync} from 'node:fs';
const {chromium} = createRequire(import.meta.url)('playwright');
const W = 336, H = 32, b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}), p = await b.newPage();
await p.route('**/*', r => r.fulfill(r.request().url().endsWith('.js') ? {contentType: 'text/javascript', body: readFileSync(new URL('three.js', import.meta.url), 'utf8')} : {contentType: 'text/html', body: ''})); await p.goto('http://bus.test/');
const half = await p.evaluate(async ([W, H]) => {
  const T = await import('/three.js'), ren = new T.WebGLRenderer(), t = new T.PMREMGenerator(ren).fromScene(new T.RoomEnvironment(), .04), a = new Uint16Array(W * H * 4); if (t.width !== 768 || t.height !== 1024) throw Error('another layout');
  ren.readRenderTargetPixels(t, 0, 4 * (256 - 16), W, H, a); return [...a];
}, [W, H]); await b.close();
const float = h => { const e = h >> 10 & 31, m = h & 1023; return e ? 2 ** (e - 15) * (1 + m / 1024) : 2 ** -24 * m }, out = new Uint32Array(W * H);
for (let i = 0; i < out.length; i++) { // three numbers of 9 bits with one exponent (RGB9_E5)
  const c = [0, 1, 2].map(k => float(half[i * 4 + k])), e = Math.max(-16, Math.floor(Math.log2(Math.max(...c, 1e-9))) ) + 16, q = c.map(x => Math.min(511, Math.round(x / 2 ** (e - 24)))); out[i] = (q[0] | q[1] << 9 | q[2] << 18 | e << 27) >>> 0;
}
writeFileSync(new URL('light.js', import.meta.url), `// made by make-light.mjs\nexport const W = ${W}, H = ${H}, LIGHT = '${Buffer.from(out.buffer).toString('base64')}';\n`);
