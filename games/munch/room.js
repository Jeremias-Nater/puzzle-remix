// The rooms of Gummy Munch in the skyline: the board of the game on the wall with its gummies, and in front of it a hungry monster. A gummy hops into
// its mouth, it chews and swallows, and the next one comes (`alive`). Side by side every monster has another colour. The tools come from skyline/rooms.js.
export default ({THREE, mergeGeometries, paint, at, sph, cyl, rbox, sec, hang, along, R, FULL}) => {
  const COL = ['#ff4a5c', '#ffd92e', '#38a5ff', '#ff7ac6', '#ff962b', '#f6eddc'], SIGN = ['heart', 'star', 'drop', 'plus', 'ring', 'moon'], Y = .155, V = (x, y) => new THREE.Vector2(x, y);
  // a flat shape with round corners, d deep and with a soft edge; its front is at z = d
  const round = (points, r) => { const s = new THREE.Shape(), n = points.length; points.forEach((p, i) => { const a = points[(i + n - 1) % n], b = points[(i + 1) % n], to = q => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(r, l / 2) / l; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k] }, A = to(a), B = to(b); if (i) s.lineTo(...A); else s.moveTo(...A); s.quadraticCurveTo(...p, ...B) }); return s };
  const slab = (shape, d, soft, c, curve = 3) => { const g = new THREE.ExtrudeGeometry(shape, {depth: d - soft, bevelEnabled: soft > 0, bevelThickness: soft, bevelSize: soft, bevelOffset: -soft, bevelSegments: 2, curveSegments: curve}); return paint(soft ? THREE.toCreasedNormals(g, 1) : g, c) };
  const turn = (n, f) => Array.from({length: n}, (_, i) => f(i / n * Math.PI * 2, i)), poly = p => new THREE.Shape(p.map(q => V(...q)));
  // the signs of the game, about 1 wide
  const signs = {
    heart: () => poly(turn(28, t => [Math.sin(t) ** 3 * .5, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2) / 32])),
    star: () => poly(turn(10, (t, i) => [Math.sin(t) * (i % 2 ? .27 : .54), Math.cos(t) * (i % 2 ? .27 : .54)])),
    drop: () => poly(turn(24, t => [Math.sin(t) * .36 * Math.sin(t / 2) ** 1.2, Math.cos(t) * .52])),
    plus: () => { const a = .16, b = .46; return poly([[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]]) },
    ring: () => { const s = poly(turn(24, t => [Math.sin(t) * .44, Math.cos(t) * .44])); s.holes.push(new THREE.Shape(turn(20, t => V(Math.cos(t) * .2, Math.sin(t) * .2)))); return s },
    moon: () => { const n = 14, A = .5, c = .2, B = .38, x = (A * A - B * B + c * c) / 2 / c, a = Math.acos(x / A), b = Math.acos((x - c) / B), arc = (R, o, f, t) => Array.from({length: n + 1}, (_, i) => { const w = f + (t - f) * i / n; return [Math.cos(w) * R + o - .06, Math.sin(w) * R] }); return poly([...arc(A, 0, a, Math.PI * 2 - a), ...arc(B, c, Math.PI * 2 - b, b).slice(1, -1)].map(([u, v]) => [u * .8 - v * .5, u * .5 + v * .8])) }};
  const tone = (c, k) => new THREE.Color(c).multiplyScalar(k), light = (c, k) => new THREE.Color(c).lerp(new THREE.Color('#ffffff'), k);
  // a gummy as in the game: outline in cells of size s, a darker foot, a shine along its upper edge and its sign at [x, y]
  const S = .1965, gummy = (kind, points, [sx, sy], [hx, hy, hw], s = S, d = .06) => { const c = COL[kind], P = points.map(p => p.map(v => v * s)), g = .008; const shape = round(P, s * .3);
    return [at(slab(shape, d * .7, 0, tone(c, .68)), 0, -.012, 0), slab(shape, d, .02, c), at(slab(signs[SIGN[kind]](), .006, 0, kind === 5 ? '#b3a48a' : light(c, .82)), sx * s, sy * s, d - .001, 0, 0, 0, [s * .42, s * .42, 1]),
      at(paint(new THREE.CapsuleGeometry(s * .035, hw * s, 2, 6), light(c, .7)), (hx - .06) * s, hy * s, d - .001, 0, 0, Math.PI / 2, [1, 1, .4]), at(paint(sph(s * .037, 6, 4), light(c, .7)), (hx + hw / 2 + .13) * s, hy * s, d - .001, 0, 0, 0, [1, 1, .4])] };
  const e = .04, w = 1 - e, I2 = [[e, e], [w, e], [w, 1 + w], [e, 1 + w]], O = [[e, e], [w, e], [w, w], [e, w]], H2 = [[e, e], [1 + w, e], [1 + w, w], [e, w]];
  const J = [[e, e], [w, e], [w, 1 + e], [1 + w, 1 + e], [1 + w, 1 + w], [e, 1 + w]] , L = [[1 + e, e], [1 + w, e], [1 + w, 1 + w], [e, 1 + w], [e, 1 + e], [1 + e, 1 + e]];
  // the wall is the board: four cells wide, three high; a piece lies on it with its lower left corner in cell (x, y)
  const LOW = .155, UP = .186, put = (g, x, y) => g.map(p => hang(p.translate(-S, 0, 0).scale(1, UP / S, 1), (x - 1) * S, LOW + y * UP, .019)), cell = round([[.012, .012], [S - .012, .012], [S - .012, S - .012], [.012, S - .012]], .045);
  const decor = mergeGeometries([sec(1.45, R - .02, FULL, .03, .125, '#cfe0ff', 0, 6), sec(1.9, 1.955, FULL, .022, Y - .002, '#5f97f5', .008, 6), sec(1.5, 1.542, FULL, .605, .145, '#2f5fc6', 0, 6), sec(1.455, 1.5, FULL, .03, Y - .002, '#5f97f5', 0, 6),
    ...[0, 1, 2, 3].flatMap(x => [0, 1, 2].map(y => hang(slab(cell, .008, 0, '#5b95f5', 3).translate(-S / 2, 0, 0).scale(1, UP / S, 1), (x - 1.5) * S, LOW + y * UP, .019)))]);
  const boards = [
    [...put(gummy(3, J, [.5, 1.45], [.85, 1.82, .9]), 0, 1), ...put(gummy(1, I2, [.5, 1], [.45, 1.82, .3]), 3, 0)],
    [...put(gummy(0, I2, [.5, 1], [.45, 1.82, .3]), 0, 0), ...put(gummy(5, H2, [1, .48], [.85, .82, .9]), 2, 2)],
    [...put(gummy(4, H2, [1, .48], [.85, .82, .9]), 1, 2), ...put(gummy(2, I2, [.5, 1], [.45, 1.82, .3]), 3, 0)],
    [...put(gummy(3, O, [.5, .48], [.45, .82, .3]), 0, 0), ...put(gummy(0, L, [1.5, 1.45], [.85, 1.82, .9]), 2, 1)]];
  const row = boards.map(b => ({whole: true, figure: mergeGeometries(b)}));

  /* ---- the monster: the lower jaw with the open mouth, and the head, which goes up and down on it ---- */
  // [shape, how light, how white: 1 stays white in every colour]
  const shade = (g, y0, y1) => { const p = g.attributes.position, k = g.attributes.color; for (let i = 0; i < p.count; i++) { const v = .9 + .1 * Math.min(1, Math.max(0, (p.getY(i) - y0) / (y1 - y0))); k.setXYZ(i, k.getX(i) * v, k.getY(i) * v, k.getZ(i) * v) } return g };
  // a soft block: a ball with flat sides
  const soft = (w, h, d, y, a = 16, b = 11) => { const g = new THREE.SphereGeometry(1, a, b), p = g.attributes.position, f = v => Math.sign(v) * Math.abs(v) ** .5; for (let i = 0; i < p.count; i++) p.setXYZ(i, f(p.getX(i)) * w / 2, f(p.getY(i)) * h / 2 + y, f(p.getZ(i)) * d / 2); g.computeVertexNormals(); return paint(g, '#fff') };
  const two = f => [-1, 1].map(f), D = .28, B = .5, tooth = (x, y, h, z) => at(new THREE.ConeGeometry(.031, Math.abs(h), 4, 1, true).rotateY(Math.PI / 4), x, y + h / 2, z, h > 0 ? 0 : Math.PI, 0, 0, [1, 1, .5]);
  const jaw = [[shade(soft(B, .17, D, .093), -.02, .15), 0], ...two(q => [paint(at(sph(.062, 8, 5), q * .13, .034, .09, 0, 0, 0, [1.15, .55, 1.3]), '#d8d0d4'), 0]),
    ...[-.17, -.057, .057, .17].map(x => [paint(tooth(x, .158, .042, .128), '#fff'), 1])];
  const throat = [[paint(at(rbox(B - .06, .17, D - .06, .03), 0, .2, -.005), '#4a1230'), 0], [paint(at(sph(.1, 10, 6), 0, .176, .07, .15, 0, 0, [1.15, .34, .72]), '#ff7f9c'), 0]];
  const T0 = .165, head = [[shade(soft(B, .235, D, T0 + .108), T0 - .1, T0 + .16), 0], ...two(q => [paint(at(new THREE.ConeGeometry(.043, .1, 8, 1, true), q * .185, T0 + .232, -.02, 0, 0, -q * .42), '#c98fa0'), 0]),
    ...[-.19, -.095, 0, .095, .19].map(x => [paint(tooth(x, T0 + .012, -.05, Math.abs(x) > .15 ? .122 : .134), '#fff'), 1]),
    ...two(q => [paint(at(sph(.069, 13, 8), q * .098, T0 + .135, .128, 0, 0, 0, [1, 1.08, .72]), '#fff'), 1]), ...two(q => [paint(at(sph(.039, 9, 6), q * .09, T0 + .124, .166, 0, 0, 0, [1, 1.12, .55]), '#1d1433'), 0]),
    ...two(q => [paint(at(sph(.0135, 5, 4), q * .09 - .013, T0 + .143, .186), '#fff'), 1]), [at(paint(new THREE.CapsuleGeometry(.009, .13, 1, 5), '#fff'), -.07, T0 + .2065, .092, 0, 0, Math.PI / 2, [.7, 1, 1]), .75], [paint(at(sph(.0095, 5, 3), .035, T0 + .2065, .092, 0, 0, 0, [1, .7, 1]), '#fff'), .75]];
  const bite = [[soft(.135, .105, .09, 0, 10, 7), 0], [at(paint(new THREE.CapsuleGeometry(.0065, .045, 1, 5), '#fff'), -.015, .031, .04, 0, 0, Math.PI / 2, [1, 1, .5]), .75], [paint(at(sph(.007, 5, 3), .031, .031, .04), '#fff'), .75]];
  // for `alive`: one shape that takes any colour
  const join = list => { const g = mergeGeometries(list.map(x => x[0].clone())), pale = new Float32Array(g.attributes.position.count); let i = 0; for (const [p, k] of list) { pale.fill(k, i, i + p.attributes.position.count); i += p.attributes.position.count } g.setAttribute('pale', new THREE.BufferAttribute(pale, 1)); return g };
  // for the roof: in one fixed colour
  const fixed = (list, c, y = 0) => list.map(([g, k]) => { const q = g.clone(), a = q.attributes.color, C = new THREE.Color(c); for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * (C.r + (1 - C.r) * k), a.getY(i) * (C.g + (1 - C.g) * k), a.getZ(i) * (C.b + (1 - C.b) * k)); return at(q, 0, y, 0) });
  // one meal: the gummy waits, hops into the open mouth, is chewed and swallowed. o: how far the mouth is open, h: how tall the monster is
  const MEAL = 4.6, smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }, at0 = (q, t) => (t + q * 1.37) % MEAL, Z = 1.69;
  const mouth = x => x < 1.05 ? smooth((x - .55) / .4) : x < 1.5 ? 1 - smooth((x - 1.36) / .12) : x < 3.1 ? .34 * (.5 - .5 * Math.cos((x - 1.5) / 1.6 * Math.PI * 10)) : 0;
  const tall = (x, t, q) => 1 + Math.sin(t * 1.7 + q) * .008 + (x > 1.42 && x < 3.1 ? -.03 * (.5 + .5 * Math.cos((x - 1.5) / 1.6 * Math.PI * 10)) : x >= 3.1 && x < 3.6 ? Math.sin((x - 3.1) / .5 * Math.PI) * .05 : 0);
  const colour = k => COL[k % COL.length], shapes = {jaw: join(jaw), throat: join(throat), head: join(head), bite: join(bite)};
  const alive = [
    {shape: shapes.jaw, most: 1, cast: true, draw: ({put, t, q, k}) => put(0, Y, Z, 0, colour(k), 1, tall(at0(q, t), t, q))},
    {shape: shapes.throat, most: 1, draw: ({put, t, q, lod}) => lod > 2 && mouth(at0(q, t)) < .05 || put(0, Y, Z, 0, '#fff', 1, tall(at0(q, t), t, q))},
    {shape: shapes.head, most: 1, cast: true, draw: ({put, t, q, k}) => { const x = at0(q, t), h = tall(x, t, q); put(0, Y + mouth(x) * .1 * h, Z, 0, colour(k), 1, h) }},
    {shape: shapes.bite, most: 1, draw: ({put, t, q, k, lod}) => { if (lod > 2) return; const x = at0(q, t); if (x > 1.42 && x < 3.7) return; const s = x > 3.7 ? smooth((x - 3.7) / .3) : 1, j = Math.min(1, Math.max(0, (x - .98) / .42)), i = x < .98 ? -Math.max(0, Math.sin((x - .7) / .28 * Math.PI)) * (x > .7 ? .12 : 0) : 0;
      put(.14 * (1 - j), Y + .052 + j * .16 + Math.sin(j * Math.PI) * .09, 1.9 - j * .13, j * 1.2, colour(k), s * (1 - j * .35), 1 + i) }}];
  const roof = at(mergeGeometries([...fixed(jaw, COL[0]), ...fixed(throat, '#fff'), ...fixed(head, COL[0], .1)]), 0, .5, 0, 0, 0, 0, 7);
  return {wall: '#2f5fc6', solo: row[0], row, alive, decor, roof};
};
