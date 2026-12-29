// The rooms of Gummy Munch in the skyline: the board of the game as the back wall, and on its lower rim a muncher, of which one sees as much as in the
// game: eyes, sign, ears and teeth. A gummy in one of the game's shapes slides in from above, waits, slides into the mouth and is chewed; the next one
// has another shape (`alive`). Side by side every muncher has another colour. The tools come from skyline/rooms.js.
export default ({THREE, mergeGeometries, paint, at, sph, sec, hang, FULL}) => {
  const COL = ['#ff4a5c', '#ffd92e', '#38a5ff', '#ff7ac6', '#ff962b', '#f6eddc'], SIGN = ['heart', 'star', 'drop', 'plus', 'ring', 'moon'], BROWN = '#a08d6e', V = (x, y) => new THREE.Vector2(x, y);
  const S = .209, A = .2003, RIM = 1.655, LOW = .313, TOP = .75, FLOOR = .155; // a cell, its width for hang(), where the board's surface is, the board's lower edge, ceiling and floor
  const two = f => [-1, 1].map(f), HOT = new THREE.Color(1.22, 1.22, 1.22), ink = kind => kind === 5 ? BROWN : '#ffffff';
  const turn = (n, f) => Array.from({length: n}, (_, i) => f(i / n * Math.PI * 2, i)), poly = p => new THREE.Shape(p.map(q => V(...q)));
  // the signs of the game, about 1 wide
  const signs = {
    heart: () => poly(turn(28, t => [Math.sin(t) ** 3 * .5, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2) / 32])),
    star: () => poly(turn(10, (t, i) => [Math.sin(t) * (i % 2 ? .27 : .54), Math.cos(t) * (i % 2 ? .27 : .54)])),
    drop: () => poly(turn(24, t => [Math.sin(t) * .36 * Math.sin(t / 2) ** 1.2, Math.cos(t) * .52])),
    plus: () => { const a = .16, b = .46; return poly([[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]]) },
    ring: () => { const s = poly(turn(24, t => [Math.sin(t) * .44, Math.cos(t) * .44])); s.holes.push(new THREE.Shape(turn(20, t => V(Math.cos(t) * .2, Math.sin(t) * .2)))); return s },
    moon: () => { const n = 14, A = .5, c = .2, B = .38, x = (A * A - B * B + c * c) / 2 / c, a = Math.acos(x / A), b = Math.acos((x - c) / B), arc = (R, o, f, t) => Array.from({length: n + 1}, (_, i) => { const w = f + (t - f) * i / n; return [Math.cos(w) * R + o - .06, Math.sin(w) * R] }); return poly([...arc(A, 0, a, Math.PI * 2 - a), ...arc(B, c, Math.PI * 2 - b, b).slice(1, -1)].map(([u, v]) => [u * .8 - v * .5, u * .5 + v * .8])) }};
  const sign = (kind, c = '#fff') => paint(new THREE.ExtrudeGeometry(signs[SIGN[kind]](), {depth: .05, bevelEnabled: false, curveSegments: 1}), c); // to be scaled
  // a flat shape with round corners, d deep and puffy at the edge; its front is at z = d
  const round = (points, r) => { const s = new THREE.Shape(), n = points.length; points.forEach((p, i) => { const a = points[(i + n - 1) % n], b = points[(i + 1) % n], inner = (p[0] - a[0]) * (b[1] - p[1]) < (p[1] - a[1]) * (b[0] - p[0]), to = q => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(inner ? r * .7 : r, l / 2) / l; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k] }, A = to(a), B = to(b); if (i) s.lineTo(...A); else s.moveTo(...A); s.quadraticCurveTo(...p, ...B) }); return s };
  const slab = (shape, d, soft, c, curve, seg = 3) => { const g = new THREE.ExtrudeGeometry(shape, {depth: d - soft, bevelEnabled: soft > 0, bevelThickness: soft, bevelSize: soft, bevelOffset: -soft, bevelSegments: seg, curveSegments: curve}); return paint(soft ? THREE.toCreasedNormals(g, 1.1) : g, c) };

  /* ---- gummies. Parts are [shape, how white: 1 stays white in every colour] ---- */
  const e = .035, w = 1 - e, OUT = { // corners in cells, y upwards; shines [x, y, length]; size; cell with the sign
    bar: {p: [[e, e], [1 + w, e], [1 + w, w], [e, w]], s: [[.3, .82, 1.15]], w: 2, h: 1, at: [1, .46]}, angle: {p: [[e, e], [w, e], [w, 1 + e], [1 + w, 1 + e], [1 + w, 1 + w], [e, 1 + w]], s: [[.3, 1.82, 1.15]], w: 2, h: 2, at: [.5, 1.46]},
    square: {p: [[e, e], [1 + w, e], [1 + w, 1 + w], [e, 1 + w]], s: [[.3, 1.82, 1.15]], w: 2, h: 2, at: [1, .95]}, tall: {p: [[e, e], [w, e], [w, 1 + w], [e, 1 + w]], s: [[.28, 1.82, .22]], w: 1, h: 2, at: [.5, .96]}, dot: {p: [[e, e], [w, e], [w, w], [e, w]], s: [[.28, .82, .22]], w: 1, h: 1, at: [.5, .46]}};
  const D = .07, gummy = o => { const P = o.p.map(p => [(p[0] - o.w / 2) * S, p[1] * S]), shape = round(P, S * .42), c = 4;
    return [[at(slab(shape, D * .62, 0, '#c0c0c0', c), 0, -.012, 0), 0], [slab(shape, D, .032, HOT, c, 2), 0], ...o.s.flatMap(([x, y, l]) => [[paint(at(new THREE.CapsuleGeometry(S * .038, l * S, 2, 6), (x + l / 2 - o.w / 2) * S, (y - .06) * S, D - .0005, 0, 0, Math.PI / 2, [1, 1, .4]), '#fff'), .72], [paint(at(sph(S * .04, 6, 4), (x + l + .19 - o.w / 2) * S, (y - .06) * S, D - .0005, 0, 0, 0, [1, 1, .4]), '#fff'), .72]])] };

  /* ---- the muncher, its foot at y = 0, its back at the board ---- */
  const N = 3.1, H = .17, B = .15; // how square, height, depth
  const soft = (w, a = 22, b = 11) => { const g = new THREE.SphereGeometry(1, a, b, -Math.PI / 2), p = g.attributes.position, n = g.attributes.normal, f = v => Math.sign(v) * Math.abs(v) ** (2 / N), m = v => Math.sign(v) * Math.abs(v) ** (N - 1); for (let i = 0; i < p.count; i++) { const x = f(p.getX(i)), y = f(p.getY(i)), z = f(p.getZ(i)), u = m(x) / w * 2, v = m(y) / H * 2, q = m(z) / B * 2, l = Math.hypot(u, v, q) || 1; p.setXYZ(i, x * w / 2, (y + 1) * H / 2, (z + 1) * B / 2); n.setXYZ(i, u / l, v / l, q / l) } return paint(g, '#fff') };
  const face = (w, x, y) => B / 2 * (1 + Math.max(0, 1 - Math.abs(x / w * 2) ** N - Math.abs(y / H * 2 - 1) ** N) ** (1 / N)); // z of its front
  const shade = g => { const p = g.attributes.position, k = g.attributes.color; for (let i = 0; i < p.count; i++) { const v = .92 + .3 * Math.min(1, p.getY(i) / H * 1.5); k.setXYZ(i, v, v, v) } return g };
  const tooth = (x, y, z, s) => paint(at(new THREE.LatheGeometry([V(.0001, .05), V(.007, .0475), V(.0135, .038), V(.0225, .012), V(.026, -.012)].reverse(), 7), x, y, z, .1, 0, 0, [s, s, s * .75]), '#fff');
  const EY = .079, EX = .087, ER = .047, W2 = .415;
  const eye = (w, x) => paint(at(sph(ER, 13, 8), x, EY, face(w, x, EY) - .008, 0, 0, 0, [1, 1.05, .5]), '#fff');
  const head = (w, eyes, n) => [[shade(soft(w)), 0], ...two(q => [paint(at(new THREE.LatheGeometry([V(.0001, .062), V(.009, .055), V(.02, .03), V(.034, -.01)].reverse(), 9), q * (w / 2 - .024), .044, .075, 0, 0, -q * 1.95, [1, .95, .8]), '#b4b4b4'), 0]),
    ...Array.from({length: n}, (_, i) => { const x = (i - (n - 1) / 2) * .0615; return [tooth(x, H - .012 - Math.abs(x / w * 2) ** 4 * .03, .1, 1 - Math.abs(x / w) * .3), 1] }), ...eyes.map(x => [eye(w, x), 1])];
  const pupil = [[paint(at(sph(.0265, 11, 7), 0, 0, 0, 0, 0, 0, [1, 1.08, .4]), '#1d1433'), 0], [paint(at(sph(.0092, 6, 4), -.009, .011, .009, 0, 0, 0, [1, 1, .5]), '#fff'), 1], [paint(at(sph(.0045, 5, 3), .009, -.01, .0095, 0, 0, 0, [1, 1, .5]), '#fff'), 1]];
  // an eye that is shut with joy: a cover in the muncher's colour with a curved line
  const lid = [[paint(at(sph(ER * 1.09, 13, 8), 0, 0, 0, 0, 0, 0, [1, 1.05, .57]), new THREE.Color(1.12, 1.12, 1.12)), 0], [paint(at(new THREE.TorusGeometry(.024, .0048, 5, 12, Math.PI * .84), 0, -.011, ER * .56 - .003, 0, 0, Math.PI * .08), '#1d1433'), 0]];
  // for `alive`: one shape that takes any colour; dyed: in one fixed colour
  const join = list => { const g = mergeGeometries(list.map(x => x[0].clone())), pale = new Float32Array(g.attributes.position.count); let i = 0; for (const [p, k] of list) { pale.fill(k, i, i + p.attributes.position.count); i += p.attributes.position.count } g.setAttribute('pale', new THREE.BufferAttribute(pale, 1)); return g };
  const dyed = (list, c) => list.map(([g, k]) => { const q = g.clone(), a = q.attributes.color, C = new THREE.Color(c); for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * (C.r + (1 - C.r) * k), a.getY(i) * (C.g + (1 - C.g) * k), a.getZ(i) * (C.b + (1 - C.b) * k)); return q });
  const still = (name, kind) => { const o = OUT[name]; return [...dyed(gummy(o), COL[kind]), at(sign(kind, ink(kind)), (o.at[0] - o.w / 2) * S, o.at[1] * S, D - .003, 0, 0, 0, [S * .4, S * .4, .12])] };
  // a small muncher with one eye, as the game has them for one cell
  const small = kind => { const w = .176, x = -.034; return [...dyed(head(w, [x], 3), COL[kind]), ...dyed(pupil.map(([g, k]) => [at(g.clone(), x, EY + .008, face(w, x, EY) + .014), k]), '#fff'), at(sign(kind, ink(kind)), .046, EY, face(w, .046, EY) - .004, 0, 0, 0, [.05, .05, .12])] };

  /* ---- the board ---- */
  const cell = round([[-S / 2 + .007, .007], [S / 2 - .007, .007], [S / 2 - .007, S - .007], [-S / 2 + .007, S - .007]], .05), OFF = RIM - 1.525, put = (g, x, y) => g.map(p => hang(p, (x - 1.5) * A, y, OFF + .006)), gum = w => slab(round([[-w / 2, 0], [w / 2, 0], [w / 2, .078], [-w / 2, .078]], .03), .008, 0, '#4a1230', 3);
  const decor = mergeGeometries([sec(1.5, RIM, FULL, .615, .145, '#386cd6', 0, 8), sec(1.6, RIM + .016, FULL, LOW - .15, .143, '#6ea0fa', .012, 8), sec(RIM, 1.955, FULL, .022, FLOOR - .002, '#4f88ee', .008, 6),
    ...[0, 1, 2, 3].flatMap(x => [0, 1].map(y => hang(slab(cell, .008, 0, '#5f97f8', 4), (x - 1.5) * A, LOW + y * S, OFF - .002))), hang(gum(W2 - .03), 0, LOW - .03, OFF + .019)]);
  const mini = (kind, x) => [...put(small(kind), x + (x ? -.1 : .1), FLOOR), hang(gum(.155), (x - 1.5 + (x ? -.1 : .1)) * A, LOW - .03, OFF + .018)];
  const row = [[...put(still('tall', 3), 0, LOW), ...put(still('dot', 2), 3, LOW + S)], [...mini(4, 0), ...put(still('tall', 0), 3, LOW)], [...put(still('dot', 1), 0, LOW), ...put(still('tall', 5), 3, LOW)], [...put(still('tall', 2), 0, LOW), ...mini(3, 3)]].map(b => ({whole: true, figure: mergeGeometries(b)}));

  /* ---- one meal: slide in, wait, slide into the mouth, chew with shut eyes, swallow ---- */
  const MEAL = 5.4, IN = 1.25, GO = 2.3, BITE = 3.0, END = 4.45, ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10) }, hump = (x, a, b) => x <= a || x >= b ? 0 : Math.sin((x - a) / (b - a) * Math.PI) ** 2;
  const time = (q, t) => { const x = t + q * 1.63; return [x % MEAL, Math.floor(x / MEAL)] }, NAMES = ['angle', 'bar', 'square'], food = (k, n) => (k * 2 + n) % 3, CHEW = 4;
  // how tall the muncher is: it breathes, ducks before a bite, snaps, chews and gulps; and how it leans
  const tall = (x, t, q) => 1 + Math.sin(t * 1.9 + q) * .012 - .13 * ease((x - 1.95) / .5) * (1 - ease((x - BITE + .12) / .2)) + .1 * hump(x, BITE - .05, BITE + .3) - .085 * hump(x, BITE + .2, END) ** .25 * Math.sin((x - BITE - .2) / (END - BITE - .2) * Math.PI * CHEW) ** 2 + .11 * hump(x, END, END + .45);
  const lean = (x, t, q) => .045 * hump(x, BITE + .2, END) ** .5 * Math.sin((x - BITE - .2) / (END - BITE - .2) * Math.PI * CHEW) + .02 * Math.sin(t * 1.3 + q * 2) * (x < 1.9 ? 1 - ease((x - 1.3) / .6) : ease((x - END) / .8));
  const joy = x => x > BITE + .1 && x < END + .1, blink = (x, t, q) => (t + q * .77) % 3.1 < .13;
  // where the gummy is: [lower edge, height compared with its own]. It comes out of the ceiling and is squeezed into the mouth
  const gone = [0, 0], where = (x, o) => { if (x > BITE + .06) return gone; const h = o.h * S, a = LOW + .012, b = x < GO ? TOP - .02 + (a - TOP + .02) * ease(x / IN) : a - (h + .06) * ((x - GO) / (BITE + .06 - GO)) ** 2.2, wob = x > IN ? .05 * Math.exp(-(x - IN) * 5) * Math.sin((x - IN) * 17) : 0, low = Math.max(FLOOR + .015, b), up = Math.min(TOP - .008, b + h * (1 - wob)); return [low, Math.max(0, up - low) / h] };
  const colour = k => COL[k % 6], UC = 1 / (1.66 * .5236), Z = RIM + .018; // UC: a length on the board as a part of a room
  // a point of the muncher: places p on its face
  const on = (put, x, y, z, c, s, h, a) => { const X = x * Math.cos(a) - y * h * Math.sin(a), u = Math.atan2(X, Z + z) / .5236; put(u, FLOOR + y * h + x * Math.sin(a) - u * .0717, Math.hypot(X, Z + z), a, c, s, h) };
  const at0 = (q, t) => { const [x, n] = time(q, t); return {x, n, h: tall(x, t, q), a: lean(x, t, q)} };
  const alive = [
    {shape: join(head(W2, [-EX, EX], 6)), most: 1, cast: true, draw: ({put, t, q, k}) => { const m = at0(q, t); put(0, FLOOR, Z, m.a, colour(k), 1, m.h) }},
    {shape: join(pupil), most: 2, draw: ({put, t, q, k, lod}) => { if (lod > 3) return; const m = at0(q, t); if (joy(m.x) || blink(m.x, t, q)) return; const up = where(m.x, OUT.bar)[0], v = m.x > BITE ? .012 : .016 * Math.min(1, (up - .2) / .3), s = .012 * Math.sin(t * .9 + q * 2) * (m.x < BITE ? .4 : 1); for (const e of [-EX, EX]) on(put, e * .95 + s, EY + v, face(W2, e, EY) + .0135, '#fff', 1, m.h, m.a) }},
    {shape: join(lid), most: 2, draw: ({put, t, q, k, lod}) => { if (lod > 3) return; const m = at0(q, t); if (joy(m.x) || blink(m.x, t, q)) for (const e of [-EX, EX]) on(put, e, EY, face(W2, e, EY) - .008, colour(k), 1, m.h, m.a) }},
    ...NAMES.map((name, i) => ({shape: join(gummy(OUT[name])), most: 1, cast: true, draw: ({put, t, q, k}) => { const [x, n] = time(q, t); if (food(k, n) !== i) return; const [y, h] = where(x, OUT[name]); if (h > .03) put(0, y, RIM + .008, 0, colour(k), 1, h) }})),
    // the signs on the muncher and on its gummy
    ...SIGN.map((_, i) => ({shape: at(sign(i), 0, 0, 0, 0, 0, 0, [.07, .07, .12]), most: 2, draw: ({put, t, q, k, lod}) => { if (k % 6 !== i || lod > 2) return; const m = at0(q, t); on(put, 0, EY, face(W2, 0, EY) - .004, ink(i), 1, m.h, m.a);
      const o = OUT[NAMES[food(k, m.n)]], [y, h] = where(m.x, o); if (h < .25) return; const X = (o.at[0] - 1) * S, R = RIM + .005 + D, u = Math.atan2(X, R) / .5236; put(u, y + o.at[1] * S * h - u * .0717, Math.hypot(X, R), 0, ink(i), 1.2, h) }})),
    // crumbs fly at the bite
    {shape: join([[paint(sph(.013, 7, 5), '#fff'), 0]]), most: 6, draw: ({put, t, q, k, lod}) => { if (lod > 1) return; const [x] = time(q, t), s = (x - BITE) / .75; if (s <= 0 || s >= 1) return; for (let i = 0; i < 6; i++) { const v = i - 2.5; put(v * (.045 + s * .055) * UC * 1.2, .325 + (.32 + (i * 7 % 5) * .07) * s - .46 * s * s, Z + .1 + s * .05, 0, colour(k), (1.1 - .3 * (i % 3)) * (1 - s * s * s)) } }}];

  // the roof: the same muncher as on the upper rim of the board, with its teeth in a gummy
  const flip = g => at(g, 0, .37, .0, 0, 0, Math.PI), big = [...dyed(head(W2, [-EX, EX], 6), COL[0]), ...two(q => dyed(pupil.map(([g, k]) => [at(g.clone(), q * EX, EY + .012, face(W2, EX, EY) + .0135, 0, 0, Math.PI), k]), '#fff')).flat(), at(sign(0), 0, EY, face(W2, 0, EY) - .004, 0, 0, Math.PI, [.07, .07, .12])];
  const roof = at(mergeGeometries([...big.map(flip), ...dyed(gummy({...OUT.bar, s: []}), COL[0]).map(g => g.scale(.92, .9, 1.5))]), 0, 0, -.0, 0, 0, 0, 6);
  return {wall: '#2f5fc6', solo: row[0], row, alive, decor, roof};
};
