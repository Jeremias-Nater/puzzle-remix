// Makes light.js, the tables for lean.js: how a ball looks under the lights of the game. Usage: node make-light.mjs
// (needs playwright; only again if ROUGH, SIZE or the lights in lean.js change)
import {createRequire} from 'node:module'; import {readFileSync, writeFileSync} from 'node:fs'; import {ROUGH, SIZE, SUN, SKYLIGHT, GLOW} from './lean.js';
const {chromium} = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}), p = await b.newPage();
await p.route('**/*', r => r.fulfill(r.request().url().endsWith('.js') ? {contentType: 'text/javascript', body: readFileSync(new URL('three.js', import.meta.url), 'utf8')} : {contentType: 'text/html', body: ''})); await p.goto('http://bus.test/');
/* the tables for lean.js: a ball per roughness, drawn with three's own materials and the lights of scene.js */
const tables = await p.evaluate(async ([ROUGH, S, SUN, SKY, GLOW]) => {
  const T = await import('/three.js'), ren = new T.WebGLRenderer(), scene = new T.Scene(), cam = new T.PerspectiveCamera(2 * Math.atan(1 / 500) * 180 / Math.PI, 1, 400, 600), up = SUN.up, v = new T.Vector3(0, Math.sin(up), Math.cos(up)), sun = new T.DirectionalLight(SUN.color, SUN.power);
  scene.environment = new T.PMREMGenerator(ren).fromScene(new T.RoomEnvironment(), .04).texture; scene.environmentIntensity = GLOW; const hemi = new T.HemisphereLight(...SKY); sun.position.set(...SUN.from); cam.position.copy(v).multiplyScalar(500); cam.lookAt(0, 0, 0); scene.add(hemi, sun);
  const m = new T.MeshStandardMaterial(), ball = new T.Mesh(new T.SphereGeometry(1, 256, 192), m), rt = new T.WebGLRenderTarget(S, S, {type: 1015}); scene.add(ball); cam.updateMatrixWorld();
  const take = (color, light) => { m.color.set(color); sun.visible = light; ren.setRenderTarget(rt); ren.clear(); ren.render(scene, cam); const a = new Float32Array(S * S * 4); ren.readRenderTargetPixels(rt, 0, 0, S, S, a); return [...a] }, x = new T.Vector3(1, 0, 0), y = new T.Vector3().crossVectors(v, x);
  return {axes: [x, y, v].map(q => q.toArray()), list: ROUGH.map(r => { m.roughness = r; return {black: take('#000', false), lit: take('#000', true), white: take('#fff', false)} })};
}, [ROUGH, SIZE, SUN, SKYLIGHT, GLOW]); await b.close();
const S = SIZE, at = k => { let x = (k % S + .5) / S * 2 - 1, y = ((k / S | 0) + .5) / S * 2 - 1; const d = Math.hypot(x, y); return {x, y, d, in: d < 1 - 2.2 / S} }, near = k => { const q = at(k); if (q.in) return k; const f = (1 - 3 / S) / q.d; return Math.floor((q.y * f + 1) / 2 * S) * S + Math.floor((q.x * f + 1) / 2 * S) }; // outside the ball: the closest point inside
const gloss = [], ambient = []; let most = [0, 0];
for (const {black, lit} of tables.list) for (let k = 0; k < S * S; k++) { const n = near(k) * 4, c = [black[n], black[n + 1], black[n + 2], Math.max(0, lit[n] - black[n])]; gloss.push(...c); most = [Math.max(most[0], c[0], c[1], c[2]), Math.max(most[1], c[3])] }
const bytes = Buffer.from(gloss.map((c, i) => Math.round(255 * Math.sqrt(c / most[i % 4 === 3 ? 1 : 0])))); // square roots, for more steps in the dark
// the light on a matt surface from sky and room, by its direction: 1, x, y, z, xy, yz, xz, x2 - y2, 3z2 - 1 (least squares)
const basis = ([x, y, z]) => [1, x, y, z, x * y, y * z, x * z, x * x - y * y, 3 * z * z - 1];
for (const {black, white} of tables.list) {
  const A = Array.from({length: 9}, () => Array(12).fill(0)); let off = 0, n = 0; const all = []; for (let k = 0; k < S * S; k++) { const q = at(k); if (!q.in) continue; const z = Math.sqrt(1 - q.d * q.d), N = [0, 1, 2].map(i => tables.axes[0][i] * q.x + tables.axes[1][i] * q.y + tables.axes[2][i] * z), f = basis(N), c = [0, 1, 2].map(i => white[k * 4 + i] - black[k * 4 + i]); all.push([f, c]); for (let i = 0; i < 9; i++) { for (let j = 0; j < 9; j++) A[i][j] += f[i] * f[j]; for (let j = 0; j < 3; j++) A[i][9 + j] += f[i] * c[j] } }
  for (let i = 0; i < 9; i++) { const p = A.slice(i).reduce((b, r, j) => Math.abs(r[i]) > Math.abs(A[b][i]) ? i + j : b, i); [A[i], A[p]] = [A[p], A[i]]; const d = A[i][i]; A[i] = A[i].map(x => x / d); for (let j = 0; j < 9; j++) if (j !== i) { const g = A[j][i]; A[j] = A[j].map((x, m) => x - g * A[i][m]) } }
  const F = A.map(r => r.slice(9).map(x => +x.toFixed(4))); for (const [f, c] of all) for (let j = 0; j < 3; j++) { const e = Math.abs(f.reduce((s, x, i) => s + x * F[i][j], 0) - c[j]); off = Math.max(off, e); n = Math.max(n, c[j]) } console.log('matt light: off by', off.toFixed(4), 'of', n.toFixed(2)); ambient.push(F);
}
writeFileSync(new URL('light.js', import.meta.url), `// made by make-light.mjs\nexport const MOST = ${JSON.stringify(most.map(x => +x.toFixed(4)))}, AMBIENT = ${JSON.stringify(ambient)}, GLOSS = '${bytes.toString('base64')}';\n`);
