// The 3D models behind pics/*.webp, see make-art.mjs. x is right, y is up, z comes towards the viewer. One unit is the width of a cell.
import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
await document.fonts.load('700 40px Fredoka', '?');
const COLORS = ['#ea0f22', '#ffcc00', '#0a55f0', '#25a818', '#7424e6', '#ff7300', '#ff3f9f', '#00b4c0', '#eef1f8'];
const gl = new T.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true}); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.NeutralToneMapping; gl.toneMappingExposure = .92;
const env = new T.PMREMGenerator(gl).fromScene(new RoomEnvironment(), .03).texture;

/* ---------- materials and shapes ---------- */
const paint = (color, more) => new T.MeshPhysicalMaterial({color, roughness: .34, clearcoat: 1, emissive: color, emissiveIntensity: color === COLORS[1] || color === COLORS[5] ? .24 : .1, clearcoatRoughness: .06, envMapIntensity: .75, ...more});
const matt = (color, more) => new T.MeshStandardMaterial({color, roughness: .75, envMapIntensity: .6, ...more});
const glass = () => new T.MeshPhysicalMaterial({color: '#1d2b4d', roughness: .12, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.1});
const chrome = () => new T.MeshStandardMaterial({color: '#dfe6f2', roughness: .18, metalness: .9});
const shade = (color, k) => new T.Color(color).multiplyScalar(k);
// a box with round edges that can be bent: bend(p, up 0..1)
function soft(w, h, d, r, bend, n = 22) {
  let g = new T.BoxGeometry(w, h, d, n, n, n); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4); const p = g.attributes.position, v = new T.Vector3(), c = new T.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(T.MathUtils.clamp(v.x, r - w / 2, w / 2 - r), T.MathUtils.clamp(v.y, r - h / 2, h / 2 - r), T.MathUtils.clamp(v.z, r - d / 2, d / 2 - r)); v.sub(c); if (v.lengthSq()) v.normalize().multiplyScalar(r); v.add(c); bend?.(v, v.y / h + .5); p.setXYZ(i, v.x, v.y, v.z) }
  g.computeVertexNormals(); return g;
}
const put = (to, geo, mat, x = 0, y = 0, z = 0, f) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; f?.(m); to.add(m); return m };
const ball = (r, n = 32) => new T.SphereGeometry(r, n, n), rod = (r, h, r2 = r, n = 32) => new T.CylinderGeometry(r2, r, h, n);
const slab = (shape, depth, bevel = .012) => { const g = new T.ExtrudeGeometry(shape, {depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 24}); return g };
const shape = pts => new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));
const disc = (r, hole) => { const s = new T.Shape(); s.absarc(0, 0, r, 0, 2 * Math.PI); if (hole) { const h = new T.Path(); h.absarc(0, 0, hole, 0, 2 * Math.PI); s.holes.push(h) } return s };
const rect = (x, y, w, h) => shape([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
// a flat picture, drawn with a 2D canvas
function decal(w, h, draw, k = 256) { const c = new OffscreenCanvas(w * k, h * k), x = c.getContext('2d'); x.scale(k, k); draw(x); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t }

/* ---------- cars ---------- */
const heart = () => { const s = new T.Shape(); s.moveTo(0, -.15); s.bezierCurveTo(-.3, .06, -.13, .24, 0, .08); s.bezierCurveTo(.13, .24, .3, .06, 0, -.15); return s };
const SIGN = [
  () => [shape(Array.from({length: 10}, (_, i) => { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .078 : .17; return [Math.cos(a) * r, Math.sin(a) * r] }))], () => [rect(-.15, .035, .3, .08), rect(-.15, -.115, .3, .08)], () => [disc(.135)],
  () => [shape([[0, .16], [-.16, -.11], [.16, -.11]])], () => [shape([[0, .17], [-.14, 0], [0, -.17], [.14, 0]])], () => [shape([[-.05, .15], [-.05, .05], [-.15, .05], [-.15, -.05], [-.05, -.05], [-.05, -.15], [.05, -.15], [.05, -.05], [.15, -.05], [.15, .05], [.05, .05], [.05, .15]])],
  () => [heart()], () => [disc(.155, .075)], () => [rect(-.125, -.125, .25, .25)],
];
function car(k, asleep) {
  const g = new T.Group(), col = COLORS[k], type = k % 3, body = paint(col), dark = paint(shade(col, .5)), w = [.9, .94, .92][type], r = [.17, .15, .21][type], tall = [0, .06, .03][type];
  for (const x of [-1, 1]) for (const z of [-.36, .36]) { put(g, rod(.165, .17), matt('#1b1f2c'), x * (w / 2 - .055), .165, z, m => m.rotation.z = Math.PI / 2); put(g, rod(.09, .19), chrome(), x * (w / 2 - .05), .165, z, m => m.rotation.z = Math.PI / 2) }
  // lower body: the bonnet falls towards the front, the sides bulge over the wheels
  put(g, soft(w, .4, 1.2, r, (p, t) => { const f = T.MathUtils.smoothstep(p.z, .02, .6); p.y -= f * .1 * t; p.x *= 1 + .035 * Math.cos(p.z * 8.700) - .05 * f * t; if (t > .5) p.y += .03 * Math.cos(p.x * 3.200) * f }), body, 0, .33, 0);
  put(g, soft(w * .97, .13, 1.23, .06), dark, 0, .165, 0);
  // cabin of dark glass with a painted roof
  const lean = p => p.z > 0 ? 1 : .35, ch = .4 + tall;
  put(g, soft(w * .84, ch, .74, .11, (p, t) => { p.x *= 1 - .17 * t; p.z -= t * .2 * lean(p) - (p.z < 0 ? t * .12 : 0) }), glass(), 0, .47 + ch / 2, -.1);
  put(g, soft(w * .735, .13, .52, .062, p => { p.y += .035 * Math.cos(p.x * 4) }), body, 0, .465 + ch, -.2);
  for (const x of [-1, 1]) put(g, soft(.055, ch + .04, .07, .025, (p, t) => { p.x -= x * t * .062; p.z -= t * .19 }), body, x * w * .4, .47 + ch / 2, .245);
  const sign = matt(k === 1 || k === 8 ? '#26304a' : '#ffffff', {roughness: .4}); for (const s of SIGN[k]()) put(g, slab(s, .02, .008), sign, 0, .555 + ch, -.2, m => { m.rotation.x = -Math.PI / 2; m.scale.setScalar(1.08) });
  // the face: eyes in the windscreen, a smile below the bonnet
  const eyes = new T.Group(); eyes.position.set(0, .655 + tall * .6, .165 - tall * .2); eyes.rotation.x = -.55; g.add(eyes);
  for (const x of [-1, 1]) {
    const e = new T.Group(); e.position.x = x * .148; eyes.add(e);
    if (asleep) { put(e, ball(.142), dark, 0, -.02, 0, m => m.scale.set(1, .95, .5)); put(e, new T.TorusGeometry(.095, .017, 12, 32, Math.PI * .8), matt('#141a2c'), 0, .02, .062, m => m.rotation.z = Math.PI * 1.1) }
    else { put(e, ball(.148), new T.MeshPhysicalMaterial({color: '#ffffff', roughness: .15, clearcoat: 1, envMapIntensity: .9, emissive: '#ffffff', emissiveIntensity: .22}), 0, 0, 0, m => m.scale.set(1, 1.16, .5));
      put(e, ball(.082), new T.MeshPhysicalMaterial({color: '#0d1122', roughness: .1, clearcoat: 1}), -x * .03, -.022, .052, m => m.scale.set(1, 1.12, .4)); put(e, ball(.028), new T.MeshBasicMaterial({color: '#fff'}), -x * .03 + .03, .026, .088);
      const lid = [[.1, .3], [.12, -.12], [.13, 0]][type]; put(e, new T.SphereGeometry(.16, 32, 16, 0, 2 * Math.PI, 0, Math.PI * .34), body, 0, .012, 0, m => { m.scale.set(.97, 1.1, .56); m.rotation.z = -x * lid[1]; m.rotation.x = .12 }) }
  }
  const smile = [.115, .14, .1][type]; put(g, new T.TorusGeometry(smile, .027, 12, 40, Math.PI * .84), matt('#1c1424'), 0, .36, .592, m => { m.rotation.z = Math.PI * 1.08; m.scale.set(1.25, .8, .8) });
  for (const x of [-1, 1]) { put(g, ball(.108), chrome(), x * (w / 2 - .15), .385, .5, m => m.scale.set(1, .95, .8)); put(g, ball(.088), new T.MeshPhysicalMaterial({color: '#fff8da', roughness: .1, clearcoat: 1, emissive: '#ffedb0', emissiveIntensity: .45}), x * (w / 2 - .15), .395, .54, m => m.scale.set(1, .95, .8));
    put(g, soft(.17, .08, .05, .02), new T.MeshPhysicalMaterial({color: '#ff2a3a', roughness: .2, emissive: '#a00010', emissiveIntensity: .5}), x * (w / 2 - .17), .4, -.6); put(g, soft(.1, .09, .07, .03), body, x * (w / 2 + .02), .56, .2) }
  put(g, soft(w * .9, .1, .1, .045), type === 1 ? chrome() : dark, 0, .19, .6);
  if (type === 0) { put(g, soft(w * .98, .055, .19, .025), body, 0, .75, -.6); for (const x of [-1, 1]) put(g, soft(.05, .2, .1, .02), dark, x * .27, .64, -.57) }
  if (type === 1) for (const x of [-1, 1]) put(g, soft(.045, .05, .46, .02), chrome(), x * .275, .57 + ch, -.2);
  g.scale.setScalar(1.08); return g;
}
/* ---------- things in the lot ---------- */
const WOOD = ['#c9772c', '#d98836', '#b9661f'];
function crate() {
  const g = new T.Group(), w = .92, d = 1.12, h = .56; put(g, soft(w * .93, h * .95, d * .93, .03), matt('#a85a1c'), 0, h / 2, 0);
  for (let i = 0; i < 4; i++) { put(g, soft(w * .86, .05, d * .19, .018), matt(WOOD[i % 3], {roughness: .55}), 0, h - .005, (i - 1.5) * d * .205); if (i < 3) put(g, soft(w * .86, h * .24, .05, .018), matt(WOOD[(i + 1) % 3], {roughness: .55}), 0, .13 + i * h * .29, d / 2 - .03) }
  const beam = matt('#f0a54a', {roughness: .45}); for (const x of [-1, 1]) { put(g, soft(.13, .11, d, .035), beam, x * (w / 2 - .065), h, 0); put(g, soft(.13, h, .11, .035), beam, x * (w / 2 - .065), h / 2 + .02, d / 2 - .02) }
  for (const z of [-1, 1]) put(g, soft(w, .11, .13, .035), beam, 0, h, z * (d / 2 - .065)); put(g, soft(w, .13, .11, .035), beam, 0, .07, d / 2 - .02);
  for (const x of [-1, 1]) for (const z of [-1, 1]) put(g, ball(.034), chrome(), x * (w / 2 - .065), h + .055, z * (d / 2 - .065));
  // the question mark lies on the lid, thick and white
  const q = new T.Path(); q.absarc(0, .14, .13, Math.PI * .98, -Math.PI * .28, true); q.quadraticCurveTo(.0, -.0, 0, -.09); const pts = q.getSpacedPoints(40).map(p => new T.Vector3(p.x, p.y, 0)), tube = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, .052, 16), white = paint('#fffdf2', {emissive: '#fff3cf', emissiveIntensity: .25});
  const m = new T.Group(); m.position.set(0, h + .07, .0); m.rotation.x = -Math.PI / 2; m.scale.set(1.08, 1.25, 1); put(m, tube, white); put(m, ball(.052), white, pts[0].x, pts[0].y); put(m, ball(.052), white, pts[40].x, pts[40].y); put(m, ball(.066), white, 0, -.235); g.add(m); return g;
}
function leaves(to, R, n, seed, tones, squash = 1) { // a crown of many small balls
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, mats = tones.map(c => matt(c, {roughness: .6})); put(to, ball(R * .84), mats[0], 0, 0, 0, m => m.scale.y = squash);
  for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996 + r() * .3, q = Math.sqrt(1 - y * y), b = R * (.27 + r() * .1); put(to, ball(b, 14), mats[Math.min(tones.length - 1, Math.max(0, Math.round((y + .6) * tones.length * .6 + r() - .5)))], Math.cos(a) * q * R * .8, y * R * .8 * squash, Math.sin(a) * q * R * .8) }
}
const GREEN = ['#0f6a22', '#1a8429', '#2f9c2c', '#57b833'];
function tree(seed = 7) {
  const g = new T.Group(), p = matt('#e2603a', {roughness: .5}); put(g, soft(.86, .26, 1.06, .07, (p, t) => { p.x *= .93 + .07 * t; p.z *= .93 + .07 * t }), p, 0, .13, 0); put(g, soft(.92, .09, 1.12, .04), matt('#f58a5c', {roughness: .45}), 0, .27, 0); put(g, soft(.74, .04, .94, .02), matt('#5a3a26'), 0, .31, 0);
  put(g, rod(.08, .3, .06), matt('#7a4a28'), 0, .42, 0); const c = new T.Group(); c.position.set(0, .74, 0); leaves(c, .44, 60, seed, GREEN, .98); g.add(c); return g;
}
function tunnel(turn) { // an underpass: a stone portal at the back, and a ramp with walls that goes down into it
  const g = new T.Group(), a = new T.Group(); a.rotation.y = turn; g.add(a); const long = turn ? .96 : 1.16, wide = turn ? 1.12 : .94, stone = matt('#7f8cb4', {roughness: .5}), light = matt('#c3cde8', {roughness: .4}), H = .62, back = long * .36, R = wide * .36;
  const s = rect(-wide / 2, 0, wide, H), hole = new T.Path(); hole.moveTo(-R, 0); hole.lineTo(-R, .16); hole.absarc(0, .16, R, Math.PI, 0, true); hole.lineTo(R, 0); hole.lineTo(-R, 0); s.holes.push(hole);
  put(a, slab(s, back - .04, .02), stone, 0, 0, -long / 2 + .02); put(a, soft(wide + .03, .11, back + .08, .045), light, 0, H + .03, -long / 2 + back / 2);
  put(a, new T.PlaneGeometry(wide * .9, H), new T.MeshBasicMaterial({color: '#04050f'}), 0, H / 2, -long / 2 + back * .55);
  const rim = new T.Shape(); rim.moveTo(-R - .07, 0); rim.lineTo(-R - .07, .16); rim.absarc(0, .16, R + .07, Math.PI, 0, true); rim.lineTo(R + .07, 0); rim.lineTo(R, 0); rim.lineTo(R, .16); rim.absarc(0, .16, R, 0, Math.PI, false); rim.lineTo(-R, 0); put(a, slab(rim, .04, .014), paint('#ffb400'), 0, 0, -long / 2 + back + .02);
  const len = long - back, road = decal(1, 1, x => { const q = x.createLinearGradient(0, 0, 0, 1); q.addColorStop(0, '#04050f'); q.addColorStop(.35, '#151a30'); q.addColorStop(1, '#4b5679'); x.fillStyle = q; x.fillRect(0, 0, 1, 1); x.fillStyle = '#ffc21a'; for (const y of [.28, .58]) { x.beginPath(); x.moveTo(.22, y); x.lineTo(.5, y + .2); x.lineTo(.78, y); x.lineTo(.78, y + .14); x.lineTo(.5, y + .34); x.lineTo(.22, y + .14); x.fill() } });
  put(a, new T.PlaneGeometry(R * 2 + .06, len), new T.MeshBasicMaterial({map: road}), 0, .012, long / 2 - len / 2, m => { m.rotation.x = -Math.PI / 2; m.castShadow = false });
  for (const x of [-1, 1]) { put(a, soft(.11, .22, len, .04), stone, x * (wide / 2 - .06), .1, long / 2 - len / 2); put(a, soft(.13, .06, len + .01, .028), light, x * (wide / 2 - .06), .22, long / 2 - len / 2) } return g;
}
function gate() {
  const g = new T.Group(), stripes = decal(1, .25, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 1, .25); x.fillStyle = '#f0202f'; for (let i = -1; i < 6; i++) { x.beginPath(); x.moveTo(i * .22, .25); x.lineTo(i * .22 + .11, .25); x.lineTo(i * .22 + .23, 0); x.lineTo(i * .22 + .12, 0); x.fill() } });
  const steel = matt('#5b6788', {roughness: .35, metalness: .3}); for (const x of [-1, 1]) { put(g, soft(.09, .72, .09, .03), steel, x * .34, .36, 0); put(g, soft(.13, .07, .56, .03), steel, x * .34, .05, 0); put(g, ball(.095), paint('#ffa51f', {emissive: '#ff8a00', emissiveIntensity: .7}), x * .34, .79, 0) }
  for (const y of [.26, .56]) { put(g, soft(.98, .2, .09, .04), paint('#d41626'), 0, y, .05); put(g, new T.PlaneGeometry(.92, .165), paint('#fff', {map: stripes}), 0, y, .0965) } return g;
}
/* ---------- the town ---------- */
const SEED = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
function lamp() { const g = new T.Group(), ink = matt('#2b3a63', {roughness: .35, metalness: .3}); put(g, rod(.13, .1, .09), ink, 0, .05, 0); put(g, rod(.035, 1.5), ink, 0, .75, 0); put(g, ball(.055), ink, 0, .5, 0); put(g, soft(.5, .045, .045, .02), ink, 0, 1.42, 0); for (const x of [-1, 1]) { put(g, ball(.125), paint('#fff1b8', {emissive: '#ffcf5a', emissiveIntensity: .75}), x * .24, 1.56, 0); put(g, rod(.1, .06, .05), ink, x * .24, 1.69, 0) } return g }
function bench() { const g = new T.Group(), ink = matt('#2b3a63'), w = matt('#d08038', {roughness: .5}); for (const x of [-1, 1]) put(g, soft(.07, .3, .34, .03), ink, x * .4, .15, 0); for (let i = 0; i < 3; i++) { put(g, soft(1.05, .05, .1, .02), w, 0, .32, -.12 + i * .12); if (i < 2) put(g, soft(1.05, .11, .05, .02), w, 0, .48 + i * .14, -.2) } return g }
function flowers(seed, colours) { const g = new T.Group(), r = SEED(seed); put(g, soft(1.3, .24, .62, .07), matt('#c3cde8', {roughness: .45}), 0, .12, 0); const c = new T.Group(); c.position.y = .27; g.add(c); for (let i = 0; i < 26; i++) put(c, ball(.13, 12), matt(GREEN[1 + (r() * 3 | 0)]), (r() - .5) * 1.1, r() * .08, (r() - .5) * .42); for (let i = 0; i < 20; i++) { const x = (r() - .5) * 1.12, z = (r() - .5) * .46, col = matt(colours[i % colours.length], {roughness: .5}); put(c, ball(.075, 12), col, x, .17 + r() * .06, z, m => m.scale.y = .7); put(c, ball(.028, 8), matt('#ffd23f'), x, .245, z + .02) } return g }
function parasol(col) { const g = new T.Group(); put(g, rod(.25, .04), matt('#ffffff'), 0, .42, 0); put(g, rod(.03, 1.1), matt('#e8ecf6'), 0, .55, 0); for (let i = 0; i < 10; i++) put(g, new T.ConeGeometry(.62, .34, 6, 1, false, i * Math.PI / 5, Math.PI / 5), matt(i % 2 ? '#ffffff' : col, {roughness: .5, side: T.DoubleSide}), 0, 1.12, 0); put(g, ball(.05), matt(col), 0, 1.31, 0); for (const x of [-1, 1]) { put(g, soft(.24, .05, .24, .02), matt('#d08038'), x * .42, .26, .1); put(g, soft(.05, .3, .22, .02), matt('#d08038'), x * .53, .4, .1); put(g, rod(.03, .24), matt('#2b3a63'), x * .42, .12, .1) } return g }
function house(w, h, wall, roof, cloth, kind) {
  const g = new T.Group(), W = matt(wall, {roughness: .6}), trim = matt('#fff3df', {roughness: .5}), d = 1.6, F = d / 2, wood = matt('#7b4526', {roughness: .5});
  put(g, soft(w, h, d, .05), W, 0, h / 2, 0); put(g, soft(w + .08, .22, d + .08, .04), matt(shade(wall, .55)), 0, .11, 0); put(g, soft(w + .16, .13, d + .16, .05), trim, 0, h, 0);
  put(g, soft(w + .3, .62, d + .34, .1, (p, t) => { p.x *= 1 - .16 * t; p.z *= 1 - .45 * t }), matt(roof, {roughness: .55}), 0, h + .34, 0); for (let i = 0; i < 4; i++) put(g, soft(w + .3 - i * .1, .05, .06, .02), matt(shade(roof, .7)), 0, h + .1 + i * .14, F + .15 - i * .1);
  const n = Math.max(2, Math.round(w / .85)), win = (x, y, ww, hh) => { put(g, soft(ww + .14, hh + .14, .1, .035), trim, x, y, F); put(g, soft(ww, hh, .1, .02), new T.MeshPhysicalMaterial({color: '#ffc75e', roughness: .15, clearcoat: 1, emissive: '#ff9d2e', emissiveIntensity: .35}), x, y, F + .025); put(g, soft(.045, hh, .1, .01), trim, x, y, F + .045); put(g, soft(ww, .045, .1, .01), trim, x, y + .02, F + .045) };
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w / n; win(x, h - .5, .38, .5); put(g, soft(.56, .13, .2, .04), wood, x, h - .84, F + .1); for (let k = 0; k < 5; k++) put(g, ball(.075, 10), matt(k % 2 ? '#ff4d7d' : GREEN[2]), x - .2 + k * .1, h - .74, F + .14) }
  const door = kind ? -w * .3 : w * .3; put(g, soft(.52, .98, .1, .04), trim, door, .49, F); put(g, soft(.4, .88, .1, .03), wood, door, .46, F + .03); put(g, soft(.26, .34, .1, .02), glass(), door, .64, F + .045); put(g, ball(.035), chrome(), door + .13, .42, F + .1); win(-door * .45, .62, w * .42, .58);
  // the striped awning
  const N = Math.round(w / .19); for (let i = 0; i < N; i++) put(g, soft(w / N * 1.005, .08, .62, .03, p => { p.y -= (p.z + .31) * .55 }), matt(i % 2 ? '#fff8ee' : cloth, {roughness: .5}), (i - (N - 1) / 2) * w / N, 1.34, F + .3), put(g, rod(w / N / 2, .07), matt(i % 2 ? '#fff8ee' : cloth, {roughness: .5}), (i - (N - 1) / 2) * w / N, .97, F + .59, m => m.rotation.x = Math.PI / 2);
  return g;
}
function town() { // 8 wide; the left and the right edge fit together
  const g = new T.Group(), at = (m, x, z, k = 1) => { m.position.set(x, 0, z); m.scale.setScalar(k); g.add(m) };
  at(house(2.5, 2.3, '#ff9d6b', '#c2342e', '#f0303c', 0), -2.35, -1); at(house(2.1, 2.7, '#ffd45e', '#2c6fc4', '#1f7ae8', 1), .3, -1); at(house(2.2, 2.1, '#8fd4c4', '#7a4bc2', '#8a45e0', 0), 2.68, -1);
  put(g, soft(8.2, .16, .3, .04), matt('#f3d9b0'), 0, .06, 1.72);
  at(lamp(), -3.8, 1.15); at(lamp(), -.92, 1.15); at(lamp(), 1.55, 1.15); at(parasol('#f0303c'), -2.9, .95, .8); at(parasol('#1f7ae8'), .1, .95, .8); at(flowers(5, ['#ff4d7d', '#ffffff']), -1.75, .95, .75); at(flowers(9, ['#ffb400', '#ff5a3c']), 2.4, .95, .75); at(flowers(3, ['#a45cff', '#ffffff']), 3.45, .95, .6);
  return g;
}
/* ---------- trains, seen from the side ---------- */
const wheels = (g, xs, r, col) => { for (const x of xs) { put(g, rod(r, .1), matt('#20263a'), x, r, .4, m => m.rotation.x = Math.PI / 2); put(g, rod(r * .62, .12), paint(col), x, r, .4, m => m.rotation.x = Math.PI / 2); put(g, rod(r * .22, .15), chrome(), x, r, .4, m => m.rotation.x = Math.PI / 2) } };
function wagon(k) {
  const g = new T.Group(), c = paint(COLORS[k]), d = paint(shade(COLORS[k], .5)); wheels(g, [-.3, .3], .13, COLORS[k]); put(g, soft(1.04, .1, .84, .04), d, 0, .23, 0);
  for (const z of [-1, 1]) put(g, soft(1.04, .28, .09, .04), c, 0, .4, z * .39); for (const x of [-1, 1]) put(g, soft(.09, .28, .84, .04), c, x * .48, .4, 0); put(g, soft(.9, .04, .72, .015), matt(shade(COLORS[k], .72)), 0, .3, 0);
  put(g, rod(.115, .03), paint('#ffffff'), 0, .4, .445, m => m.rotation.x = Math.PI / 2); put(g, soft(.2, .06, .07, .02), matt('#20263a'), .6, .24, 0); return g;
}
function engine(k) {
  const g = new T.Group(), col = COLORS[k], c = paint(col), d = paint(shade(col, .5)), ink = paint('#262d44'), gold = new T.MeshStandardMaterial({color: '#ffc93c', roughness: .22, metalness: .55}); wheels(g, [-.42], .2, col); wheels(g, [.02, .34], .14, col);
  put(g, soft(1.3, .13, .74, .05), d, 0, .3, 0); put(g, rod(.29, .84), c, .2, .62, 0, m => m.rotation.z = Math.PI / 2); for (const x of [-.02, .34]) put(g, new T.TorusGeometry(.292, .025, 12, 40), gold, x, .62, 0, m => m.rotation.y = Math.PI / 2); put(g, rod(.3, .08), ink, .63, .62, 0, m => m.rotation.z = Math.PI / 2); put(g, ball(.1), paint('#fff6cf', {emissive: '#ffe9a0', emissiveIntensity: .8}), .68, .64, 0, m => m.scale.x = .6);
  put(g, soft(.46, .72, .72, .06), c, -.4, .7, 0); put(g, soft(.3, .28, .74, .05), glass(), -.4, .82, 0); put(g, soft(.62, .1, .86, .045, p => { p.y += .05 * Math.cos(p.z * 3) }), ink, -.4, 1.09, 0);
  put(g, rod(.08, .3, .1), ink, .42, 1, 0); put(g, rod(.12, .09, .15), gold, .42, 1.18, 0); put(g, ball(.11), gold, .1, .92, 0); put(g, soft(.2, .2, .7, .04, (p, t) => { p.x += (1 - t) * .14 }), gold, .66, .2, 0); return g;
}

/* ---------- taking the pictures ---------- */
const TILT = 50 * Math.PI / 180;
function studio(size, tilt = TILT, floor = .34) {
  const s = new T.Scene(); s.environment = env; s.environmentIntensity = .55; const sun = new T.DirectionalLight('#fff3de', 2.300); sun.position.set(-1.1, 5, 1.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.normalBias = .02; Object.assign(sun.shadow.camera, {left: -size, right: size, top: size, bottom: -size, near: .1, far: 30}); s.add(sun);
  const fill = new T.DirectionalLight('#bcd4ff', .7); fill.position.set(3, 2, 4); s.add(fill);
  if (floor) { const m = new T.Mesh(new T.PlaneGeometry(50, 50), new T.ShadowMaterial({color: '#0c1230', opacity: floor})); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; s.add(m) }
  return s;
}
const blob = (w, d) => { const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({transparent: true, depthWrite: false, map: decal(1, 1, x => { const g = x.createRadialGradient(.5, .5, .2, .5, .5, .5); g.addColorStop(0, 'rgba(8,12,34,.62)'); g.addColorStop(1, 'rgba(8,12,34,0)'); x.fillStyle = g; x.fillRect(0, 0, 1, 1) })})); m.rotation.x = -Math.PI / 2; m.position.y = .004; return m };
// w, h: size in cells. The point 0, 0, 0 lands at (w / 2, h * base). px: pixels per cell
function shoot(scene, w, h, base, px, tilt = TILT) {
  const cam = new T.OrthographicCamera(-w / 2, w / 2, h * base, -h * (1 - base), .1, 100); cam.position.set(0, Math.sin(tilt) * 20, Math.cos(tilt) * 20); cam.lookAt(0, 0, 0); gl.setSize(Math.round(w * px) * 2, Math.round(h * px) * 2, false); gl.render(scene, cam); return gl.domElement;
}
function sheet(cols, rows, w, h, px, draw) { const c = document.createElement('canvas'); c.width = cols * w * px; c.height = rows * h * px; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; draw((i, j, im) => x.drawImage(im, i * w * px, j * h * px, w * px, h * px)); return c.toDataURL('image/webp', .9) }
const one = (thing, shadow) => { const s = studio(1.6); if (shadow) s.add(blob(...shadow)); s.add(thing); return s };
const PICS = {
  cars: () => sheet(9, 2, 1.7, 1.7, 180, at => { for (let k = 0; k < 9; k++) for (const z of [0, 1]) at(k, z, shoot(one(car(k, z), [1.25, 1.65]), 1.7, 1.7, .68, 180)) }),
  drive: () => sheet(9, 9, 1.7, 1.7, 100, at => { for (let k = 0; k < 9; k++) for (let a = 0; a < 9; a++) { const g = new T.Group(); g.add(blob(1.25, 1.65), car(k)); g.rotation.y = a * Math.PI / 8; at(k, a, shoot(one(g), 1.7, 1.7, .68, 100)) } }),
  things: () => sheet(7, 1, 1.6, 2, 180, at => [crate(), tree(7), tree(4242), tunnel(Math.PI / 2), tunnel(0), tunnel(-Math.PI / 2), gate()].forEach((m, i) => at(i, 0, shoot(one(m, i === 6 ? [1.1, .7] : [1.3, 1.6]), 1.6, 2, .7, 180)))),
  props: () => sheet(5, 1, 1.6, 2, 150, at => [lamp(), bench(), flowers(5, ['#ff4d7d', '#ffffff']), flowers(9, ['#ffb400', '#ff5a3c']), parasol('#f0303c')].forEach((m, i) => at(i, 0, shoot(one(m), 1.6, 2, .8, 150, .8)))),
  town: () => { const s = studio(6, .5); s.add(town()); return sheet(1, 1, 8, 4.6, 150, at => at(0, 0, shoot(s, 8, 4.6, .77, 150, .5))) },
  cover: () => { const s = studio(4, TILT, .45), at = (m, x, z, k = 1) => { m.position.set(x, 0, z); m.scale.multiplyScalar(k); s.add(m) }; put(s, soft(9, .1, 9, .04), matt('#5f6da0', {roughness: .9}), 0, -.055, 0); for (const x of [-.55, .55]) put(s, soft(.05, .02, 9, .01), matt('#a9b6dd'), x, 0, 0);
    [[crate, -1.1, -2.7], [() => car(5), 0, -2.7], [crate, 1.1, -2.7], [() => car(3), -1.1, -1.3], [() => tunnel(0), 0, -1.35], [() => car(4), 1.1, -1.3], [() => car(2), -1.1, .15], [() => car(1), 1.1, .15], [crate, -1.1, 1.6], [() => car(6), 1.1, 1.65]].forEach(([m, x, z]) => at(m(), x, z)); at(car(0), 0, .75, 1.35); return sheet(1, 1, 3.3, 4.4, 130, at => at(0, 0, shoot(s, 3.3, 4.4, .55, 130))) },
  train: () => sheet(9, 2, 1.8, 1.6, 130, at => { for (let k = 0; k < 9; k++) { at(k, 0, shoot(one(wagon(k)), 1.8, 1.6, .75, 130, .6)); at(k, 1, shoot(one(engine(k)), 1.8, 1.6, .75, 130, .6)) } }),
};
self.make = n => PICS[n]();
self.T = T;
