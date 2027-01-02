// Every shape of All Aboard. A cell is 1 wide; people look to +z, buses drive to +x. White parts of people take the passenger's colour.
import * as T from './three.js';
import {mergeGeometries, RoundedBoxGeometry} from './three.js'; import {SEATS} from './rules.js';
export const COLOR = {a: '#f5273d', b: '#1c7dff', c: '#ffdd00', d: '#1fb53c', e: '#8b3dff', f: '#ff7600', g: '#ff62bd', h: '#7d4426'};
export const CABIN = 2.72, DECK = .98; // length of a bus, height of its upper deck

const paint = (g, c) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count, k = new T.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g };
const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s)));
const sph = (r, a = 18, b = 14) => new T.SphereGeometry(r, a, b), cyl = (a, b, h, n = 18) => new T.CylinderGeometry(a, b, h, n), cap = (r, l, k = 10) => new T.CapsuleGeometry(r, l, 3, k);
// a box with round edges. All of them have the same corners for the same k, so three's own shape is worked out once and then only pulled to size
const round = {}, rbox = (x, y, z, r, k = 1) => {
  const m = round[k] ||= new RoundedBoxGeometry(2, 2, 2, k, .5), p = m.attributes.position.array, n = m.attributes.normal.array, P = new Float32Array(p.length), g = new T.BufferGeometry(); r = Math.min(x / 2, y / 2, z / 2, r); const half = [x / 2 - r, y / 2 - r, z / 2 - r];
  for (let i = 0; i < P.length; i++) P[i] = Math.sign(p[i]) * half[i % 3] + n[i] * r; g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(n.slice(), 3)); return g;
};
const shade = (c, f) => { const k = new T.Color(c); return f < 0 ? k.multiplyScalar(1 + f) : k.lerp(new T.Color('#fff'), f) };
const bar = (x0, y0, z0, x1, y1, z1, r, c) => { const a = new T.Vector3(x0, y0, z0), b = new T.Vector3(x1, y1, z1), d = b.clone().sub(a), g = cyl(r, r, d.length(), 8); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); return paint(g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), c) };
const poly = l => { const s = new T.Shape(); l.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); return s };
export function slab(w, d, r, h, bev = .05, fine = true) { // a plate with round corners, its top at y = 0
  const s = new T.Shape(), a = w / 2 - bev, b = d / 2 - bev; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5);
  return new T.ExtrudeGeometry(s, {depth: h - bev, bevelSize: bev, bevelThickness: bev, bevelSegments: fine ? 3 : 2, curveSegments: fine ? 8 : 5}).rotateX(-Math.PI / 2).translate(0, -h, 0);
}

// only the triangles with a corner that faces a way that can be seen: test(x, y, z) of its normal
const keep = (g, test) => { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position.array, n = g.attributes.normal.array, P = [], N = []; for (let i = 0; i < n.length; i += 9) if ([0, 3, 6].some(k => test(n[i + k], n[i + k + 1], n[i + k + 2]))) { P.push(...p.slice(i, i + 9)); N.push(...n.slice(i, i + 9)) } g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); return g };
// one shape with two parts: what is drawn and what throws the shadow, because a shadow needs fewer corners. seen: only drawn, both, dark: only for the shadow
const count = l => l.reduce((s, g) => s + g.attributes.position.count, 0);
const cast = (seen, both, dark = []) => { const g = mergeGeometries([...seen, ...both, ...dark]); g.userData = {seen: count(seen) + count(both), cast: [count(seen), count(both) + count(dark)]}; g.setDrawRange(0, g.userData.seen); return g };

/* ---------- people ---------- */
const HIP = .33;
const lathe = (l, n) => new T.LatheGeometry(l.map(p => new T.Vector2(...p)), n), torso = lathe([[0, .27], [.12, .275], [.205, .33], [.225, .42], [.2, .55], [.15, .67], [.09, .74], [0, .76]], 16);
const head = at(sph(.262, 20, 14), 0, .945, 0, 0, 0, 0, [1, .97, .98]);
export const HEAD = .945;
export const BODY = cast([paint(torso.clone(), '#fff'), paint(head.clone(), '#fff')], [], [paint(lathe([[0, .27], [.21, .33], [.225, .42], [.15, .67], [0, .76]], 9), '#fff'), paint(at(sph(.266, 12, 8), 0, .945, 0, 0, 0, 0, [1, .97, .98]), '#fff')]);
export const LEG = paint(at(cap(.088, .15, 8), 0, -.12, 0), '#fff'); { const foot = paint(at(sph(.1, 10, 6), 0, -.255, .045, 0, 0, 0, [.95, .72, 1.4]), '#fff'); LEG.foot = foot }
const limb = (r, h, y) => paint(at(cyl(r, r, h, 6), 0, y, 0), '#fff'); // for shadows
export const LEGS = cast([LEG], [LEG.foot], [limb(.09, .3, -.12)]), arm = paint(at(cap(.066, .2, 8), 0, -.12, 0), '#fff'), ARM = cast([arm], [], [limb(.068, .31, -.12)]), JOINT = {leg: [.105, HIP, 0], arm: [.172, .66, 0]};
// eyes and smile sit high on the head because one looks down on it
const face = (el, az, g) => { g = keep(g, (x, y, z) => z > -.05); // without the back, which is inside the head
  const e = new T.Euler(-el, az, 0, 'YXZ'), q = new T.Quaternion().setFromEuler(e); g.translate(0, 0, .25); g.applyQuaternion(q); return g.translate(0, .945, 0) };
export const FACE = mergeGeometries([...[-1, 1].flatMap(q => [paint(face(.42, q * .36, at(sph(.074, 12, 7), 0, 0, 0, 0, 0, 0, [.88, 1.12, .42])), '#ffffff'), paint(face(.42, q * .34, at(sph(.045, 10, 6), 0, 0, .023, 0, 0, 0, [.9, 1.1, .4])), '#1a1a33'), paint(face(.47, q * .31, at(sph(.014, 5, 4), 0, 0, .042)), '#ffffff')]),
  paint(face(.05, 0, at(new T.TorusGeometry(.055, .013, 5, 9, Math.PI * .8), 0, .03, .008, 0, 0, Math.PI * 1.1)), '#1a1a33')]);
// the dark line around those who can go: the same parts, a little fatter, seen from inside
const fatter = list => { const g = mergeGeometries(list.map(g => { g = g.index ? g.toNonIndexed() : g.clone(); for (const k of ['uv', 'color']) if (g.attributes[k]) g.deleteAttribute(k); return g })), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * .034, p.getY(i) + n.getY(i) * .034, p.getZ(i) + n.getZ(i) * .034); return g };
export const HULL = {body: fatter([torso, head]), leg: fatter([LEG, LEG.foot]), arm: fatter([arm])};

// every colour has its sign, so that nobody has to tell the colours apart: on the head of the passengers and on the roof of the bus
const star = Array.from({length: 10}, (_, i) => { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? .48 : 1.1; return [Math.cos(a) * q, Math.sin(a) * q] });
const SHAPE = {
  a: () => { const s = new T.Shape(); s.moveTo(0, -.95); s.bezierCurveTo(-1.7, .2, -.85, 1.35, 0, .5); s.bezierCurveTo(.85, 1.35, 1.7, .2, 0, -.95); return s }, b: () => { const s = new T.Shape(); s.absarc(0, 0, .88, 0, Math.PI * 2); return s },
  c: () => poly(star), d: () => poly([[0, 1], [-1.05, -.8], [1.05, -.8]]), e: () => poly([[0, 1.1], [-.85, 0], [0, -1.1], [.85, 0]]), f: () => poly([[-.8, -.8], [.8, -.8], [.8, .8], [-.8, .8]]),
  g: () => { const s = new T.Shape(); s.absarc(-.1, 0, 1, .75, Math.PI * 2 - .75); s.absarc(.42, 0, .72, Math.PI * 2 - 1.2, 1.2, true); return s }, h: () => poly([[-.36, -1], [.36, -1], [.36, -.36], [1, -.36], [1, .36], [.36, .36], [.36, 1], [-.36, 1], [-.36, .36], [-1, .36], [-1, -.36], [-.36, -.36]]),
};
const sign = (k, s, c) => paint(at(new T.ExtrudeGeometry(SHAPE[k](), {depth: .16, bevelEnabled: false, curveSegments: 6}), 0, 0, 0, 0, 0, 0, s), c);
export const SIGN = Object.fromEntries(Object.keys(COLOR).map(k => { // bent to the round head
  const g = sign(k, .1, k === 'c' ? '#6b4300' : '#ffffff').translate(0, 0, .264), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) - (x * x + y * y) * 1.9) } g.rotateX(-1.2); g.computeVertexNormals(); return [k, g.translate(0, .945, 0)] }));

/* ---------- buses ---------- */
export const seat = k => [.42 - k * .66, DECK - .1, .04]; // where passenger k sits
// All buses are the same but for their colours and the sign on the roof, so the shape is made once. OWN: the parts in the bus's own colours, filled in for each
const OWN = {own: C => C, dark: C => shade(C, -.32), deep: C => shade(C, -.45), light: C => shade(C, .28)}; let plain = null;
export function bus(color) {
  plain ||= plainBus(); const C = COLOR[color], s = sign(color, .135, C).rotateX(-Math.PI / 2).translate(CABIN / 2 - .4, DECK + .28, 0), g = mergeGeometries([plain.g, s]), a = g.attributes.color.array, k = new T.Color();
  for (const [tone, from, to] of plain.parts) { k.set(OWN[tone](C)); for (let i = from; i < to; i++) k.toArray(a, i * 3) } return g;
}
function plainBus() {
  const C = 'own', dark = 'dark', light = 'light', L = CABIN, parts = [], glass = '#123a57', steel = '#eef4fa', list = [], add = (g, c, ...p) => { const from = count(list); list.push(paint(p.length ? at(g, ...p) : g, OWN[c] ? '#fff' : c)); if (OWN[c]) parts.push([c, from, count(list)]) };
  add(rbox(L, .84, 1.3, .17, 4), C, 0, .6, 0); add(rbox(L - .06, .2, 1.34, .09, 2), dark, 0, .27, 0); add(rbox(L - .5, .07, 1.33, .03), '#ffffff', -.05, .5, 0); // body, skirt, stripe
  add(rbox(L - .22, .12, 1.12, .05), dark, -.05, DECK - .02, 0); add(rbox(L - .32, .05, 1.0, .02), 'deep', -.05, DECK + .035, 0); // upper deck
  for (const z of [-1, 1]) { for (const x of [-1.02, -.55, .55]) { add(rbox(.4, .3, .05, .05), glass, x, .76, z * .64); add(rbox(.1, .25, .02, .01), '#5d9cc0', x - .06, .77, z * .664, 0, 0, -.35) } }
  add(rbox(.5, .7, .05, .06), light, -.02, .55, .645); add(rbox(.2, .56, .05, .04), glass, -.13, .56, .665); add(rbox(.2, .56, .05, .04), glass, .09, .56, .665); // the doors
  add(rbox(.1, .4, 1.06, .05), glass, L / 2 - .035, .75, 0); add(rbox(.06, .1, .8, .03), steel, L / 2, .42, 0); add(rbox(.1, .13, 1.2, .05), '#46536b', L / 2 - .02, .24, 0); // the front
  for (const z of [-.46, .46]) { add(sph(.1, 12, 8), '#fff6c2', L / 2 - .02, .42, z, 0, 0, 0, [.5, 1, 1]); add(sph(.065, 10, 6), '#ff5148', -L / 2 + .01, .45, z, 0, 0, 0, [.5, 1, 1]); add(rbox(.05, .16, .08, .02), dark, L / 2 - .02, .86, z * 1.46) }
  add(rbox(.52, .3, 1.16, .12, 4), C, L / 2 - .34, DECK + .12, 0); add(rbox(.06, .3, 1.0, .03), '#8fd3ee', L / 2 - .15, DECK + .32, 0, 0, 0, -.3); // the roof of the driver, with the sign on it, and a windscreen
  add(cyl(.225, .225, .03, 28), '#ffffff', L / 2 - .4, DECK + .275, 0);
  const y = DECK + .36, x0 = -L / 2 + .1, x1 = L / 2 - .6; for (const z of [-.58, .58]) { list.push(bar(x0 + .08, y, z, x1, y, z, .032, steel)); for (const x of [x0 + .1, (x0 + x1) / 2, x1]) list.push(bar(x, DECK, z, x, y, z, .024, steel)) } list.push(bar(x0 + .02, y, -.54, x0 + .02, y, .54, .032, steel)); for (const z of [-.58, .58]) add(sph(.034, 8, 6), steel, x0 + .06, y, z);
  for (let k = 0; k < SEATS; k++) { const [x, , z] = seat(k), w = .6; add(rbox(.36, .13, w, .05), '#8fa0c4', x + .02, DECK + .11, z); add(rbox(.12, .38, w, .055), '#a9b8d8', x - .2, DECK + .25, z, 0, 0, .16) }
  return {g: mergeGeometries(list), parts};
}
export const AXLE = mergeGeometries([-.56, .56].flatMap(z => [paint(at(cyl(.235, .235, .2, 22), 0, 0, z, Math.PI / 2), '#232a3b'), paint(at(cyl(.135, .135, .22, 14), 0, 0, z, Math.PI / 2), '#d9e2ee'), ...[0, 1, 2, 3, 4].map(i => paint(at(cyl(.025, .025, .235, 6), Math.sin(i * 1.257) * .085, Math.cos(i * 1.257) * .085, z, Math.PI / 2), '#8494ad'))]));

/* ---------- square and town ---------- */
// there are many of these and they cast no shadow, so they have fewer corners and no underside
const upper = g => keep(g, (x, y) => y > -.9);
export const TILE = upper(at(slab(.93, .93, .15, .06, .025, false), 0, .035, 0)), PAD = upper(at(slab(1, 1, .2, .09, .035, false), 0, .045, 0));
const blob = (x, y, z, r, c, s = [1, .85, 1]) => paint(at(sph(r, ...(r < .08 ? [6, 4] : [12, 8])), x, y, z, 0, 0, 0, s), c);
export function planter(k, th) {
  const green = th.wood === tree ? {leaf: '#43a94a', leaf2: '#63c153'} : th, f = [['#ffffff', '#ffd23f'], ['#ff7fb4', '#fff3b0'], ['#ffd84a', '#ff9a3d']][k % 3], l = [paint(at(rbox(.96, .34, .96, .12, 3), 0, .14, 0), '#e9b98a'), paint(at(rbox(.8, .1, .8, .05), 0, .3, 0), '#8a5a3c'), blob(-.17, .42, -.13, .25, green.leaf), blob(.2, .4, -.1, .23, green.leaf2), blob(.02, .4, .2, .26, green.leaf)], flowers = [];
  for (const [x, y, z] of [[-.2, .62, -.02], [.2, .6, 0], [.02, .6, .28], [-.26, .5, .24], [.3, .48, .25]]) { for (let i = 0; i < 5; i++) flowers.push(blob(x + Math.sin(i * 1.257) * .058, y, z + Math.cos(i * 1.257) * .058, .04, f[0], [1, .6, 1])); flowers.push(blob(x, y + .015, z, .036, f[1])) } return cast(flowers, l);
}
export function subway(dir) { // stairs going down; the way out is towards dir
  const l = [paint(at(rbox(1, .1, 1, .04), 0, .03, 0), '#7c8bab')]; for (let i = 0; i < 4; i++) l.push(paint(new T.BoxGeometry(.21, .02 + i * .012, .7).translate(-.32 + i * .21, .09, 0), ['#1b2338', '#33405f', '#536389', '#7f90b6'][i]));
  for (const z of [-.43, .43]) l.push(paint(at(rbox(.98, .34, .13, .05), 0, .2, z), '#2f6bd8')); l.push(paint(at(rbox(.15, .62, .98, .06), -.43, .33, 0), '#2f6bd8'), paint(at(rbox(.17, .1, 1, .04), -.43, .66, 0), '#ffffff')); return mergeGeometries(l).rotateY(dir);
}
const tree = (x, z, s, th) => [paint(at(cyl(.07, .1, .6, 8), x, .2 * s, z, 0, 0, 0, s), '#a8714a'), ...[[0, .95, 0, .5, th.leaf], [-.3, .72, .12, .36, th.leaf2], [.32, .75, .05, .36, th.leaf], [.05, 1.25, -.05, .34, th.leaf2]].map(([a, y, b, r, c]) => blob(x + a * s, y * s, z + b * s, r * s, c, [1, .92, 1]))];
const fir = (x, z, s, th) => [paint(at(cyl(.08, .1, .4, 8), x, .1 * s, z, 0, 0, 0, s), '#8f6045'), ...[[.55, .62, .45], [.44, .55, .85], [.3, .48, 1.2]].map(([r, h, y], i) => paint(at(cyl(.03, r, h, 14), x, y * s, z, 0, 0, 0, s), i % 2 ? th.leaf2 : th.leaf))];
const house = (x, z, w, h, c, roof, th) => { const l = [paint(at(rbox(w, h, 1.5, .08), x, h / 2 - .15, z), c), paint(at(rbox(w + .16, .2, 1.7, .08), x, h - .12, z), roof), paint(at(rbox(w - .3, .7, .06, .05), x, .5, z + .75), '#2d5673'), paint(at(rbox(w - .2, .08, .1, .03), x, .1, z + .76), '#ffffff')], n = Math.round(w / .3); for (let i = 0; i < n; i++) l.push(paint(at(rbox(w / n, .06, .6, .02), x - w / 2 + (i + .5) * w / n, 1.02, z + 1, .5), i % 2 ? '#ffffff' : roof)); return l };
const lamp = (x, z) => [bar(x, -.1, z, x, 1.7, z, .04, '#4b5b80'), paint(at(sph(.15, 12, 9), x, 1.8, z), '#fff4c4'), paint(at(cyl(.05, .13, .1, 12), x, 1.95, z), '#4b5b80'), paint(at(cyl(.12, .14, .08, 12), x, -.02, z), '#4b5b80')];
const stop = (x, z) => [bar(x, -.1, z, x, 1.55, z, .038, '#5a6a8c'), paint(at(cyl(.27, .27, .06, 24), x, 1.62, z, Math.PI / 2 - .5), '#ffc928'), paint(at(rbox(.27, .17, .05, .04), x, 1.655, z + .045, -.5), '#24304f'), ...[-.07, .07].map(q => paint(at(sph(.03, 8, 6), x + q, 1.57, z + .09), '#24304f'))];
export const THEMES = [
  {grass: '#8ccb5c', grass2: '#7fc04f', leaf: '#3fa943', leaf2: '#5fc24b', pave: '#b4c1e2', road: '#66749f', sky: '#8ccb5c', wood: tree}, // park
  {grass: '#efcf8a', grass2: '#e6c176', leaf: '#2fb58a', leaf2: '#55cfa0', pave: '#dcbfa6', road: '#7480a8', sky: '#efcf8a', wood: tree}, // seaside
  {grass: '#e7c36b', grass2: '#dcb159', leaf: '#ee7b2d', leaf2: '#f9a13a', pave: '#cdb9c4', road: '#736d93', sky: '#e7c36b', wood: tree}, // autumn
  {grass: '#dbe8f8', grass2: '#cbdcf1', leaf: '#3f9d86', leaf2: '#f4fafe', pave: '#a9bbdf', road: '#65769f', sky: '#dbe8f8', wood: fir}, // winter
];
// what stands around: behind the road and beside the crowd. x0 to x1 and z1: the part that has to stay free
export function town(th, rnd, {x0, x1, z0, z1, road, open}) {
  const l = [], back = road - 1.7, HOUSE = [['#ffd9c2', '#f0645a'], ['#fff0c4', '#3aa6d8'], ['#d6ecff', '#f29a36'], ['#ffd6e6', '#7d5fd6'], ['#d9f3dc', '#2fa889']];
  let x = -13, k = rnd() * 5 | 0; while (x < 14) { const w = 1.9 + rnd() * .9; l.push(...house(x + w / 2, back - 1.7, w, 1.9 + rnd() * .8, ...HOUSE[k++ % 5], th)); x += w + .35; if (rnd() < .4) { l.push(...th.wood(x + .4, back - 1.4, 1, th)); x += 1.1 } }
  for (let i = -6; i < 7; i++) l.push(...(i % 2 ? lamp(i * 2.1 + .4, back + .38) : [blob(i * 2.1 - .3, .05, back + .3, .3, th.leaf), blob(i * 2.1 + .12, .02, back + .34, .24, th.leaf2)]));
  if (open) l.push(...stop(open, road - 1.45));
  const free = (x, z, r) => x + r < x0 || x - r > x1 || z - r > z1, put = []; for (let i = 0; i < 150 && put.length < 34; i++) { const x = (rnd() - .5) * 17, z = z0 + rnd() * (z1 - z0 + 4), s = .75 + rnd() * .5, r = i < 60 ? .75 * s : .3; if (!free(x, z, r) || z < z0 + r || put.some(p => Math.hypot(p[0] - x, p[1] - z) < p[2] + r)) continue; put.push([x, z, r]);
    if (i < 60) l.push(...th.wood(x, z, s, th)); else if (rnd() < .5) l.push(blob(x, .0, z, .26, th.leaf), blob(x + .2, -.03, z + .08, .18, th.leaf2)); else for (let j = 0; j < 3; j++) l.push(blob(x + (rnd() - .5) * .5, -.09, z + (rnd() - .5) * .5, .055, ['#fff', '#ff8ab8', '#ffd84a'][j])) }
  // in strips from left to right, so that what is off the screen isn't drawn
  const strips = {}; for (const g of l) { g.computeBoundingBox(); (strips[Math.floor((g.boundingBox.min.x + g.boundingBox.max.x) / 6)] ||= []).push(g.index ? g.toNonIndexed() : g) } return Object.values(strips).map(q => mergeGeometries(q));
}
export const PUFF = sph(1, 10, 8), RING = new T.TorusGeometry(.42, .035, 6, 28).rotateX(Math.PI / 2), SHADOW = new T.CircleGeometry(.36, 20).rotateX(-Math.PI / 2);
export const PORTAL = mergeGeometries([paint(at(rbox(.5, 2.1, .4, .1), 0, .9, -1.35), '#8b9bc0'), paint(at(rbox(.5, 2.1, .4, .1), 0, .9, 1.0), '#8b9bc0'), paint(at(rbox(.6, .5, 2.9, .12), 0, 2, -.15), '#ffffff'), paint(new T.BoxGeometry(.05, 1.9, 2).translate(-.2, .85, -.15), '#1a2138')]);
