// The rooms of the games that have no room.js of their own: Snake Escape, Black Hole, Fluid Sort, Car Parking Jam, Wood Screws. Written like a
// room.js (see AGENTS.md): each gets the building tools and returns the same things. Everything looks as it does in its game and stays inside the room.
// Heights: the floor is at FLOOR + .025, the ceiling at .75. Depths: the back wall is at 1.53, the front edge at R.
const Y = .155;

// the path of the snake: how far from the middle, and how high, u: -.5 to .5 through a room
export const THICK = .108, wave = u => [1.745 + .03 * Math.sin(u * Math.PI * 2), .39 + .115 * Math.cos(u * Math.PI * 2)], TAIL = -.37, HEAD = .13;
export const snake = ({THREE, mergeGeometries, paint, at, sph, sec, loft, hang, along, dome, stick, rnd, R, FULL}) => {
  const body = (tail, head, simple) => mergeGeometries([
    loft(u => { const [r, y] = wave(u), k = tail ? Math.sqrt(Math.min(1, Math.max(0, (u - TAIL + .002) / .16))) : 1; return [r, y, THICK * k, THICK * k] }, {from: tail ? TAIL : -.5, to: head ? HEAD : .5, n: simple ? 6 : 26, m: simple ? 5 : 16}),
    ...(simple ? [] : [-.4375, -.3125, -.1875, -.0625, .0625, .1875, .3125, .4375].filter(u => (!tail || u > TAIL + .06) && (!head || u < HEAD - .08)).map(u => { const [r, y] = wave(u), v = .55; return along(paint(at(sph(.021, 8, 5), 0, y + Math.sin(v) * THICK * .985, r + Math.cos(v) * THICK * .985, -v, 0, 0, [1, 1, .3]), '#a9a9a9'), u) }))]);
  const part = (tail, head) => ({whole: true, skin: body(tail, head), skinLow: body(tail, head, true)}), leaf = '#5fb765';
  return {
    wall: '#8fd3a0', colours: ['#ffe066', '#ff6b6b', '#4db2ff', '#ffa23e', '#9d8bff', '#ff86c8', '#2fd0b5', '#7bd84f'], perRun: true, solo: part(1, 1), first: part(1, 0), row: [part(0, 0)], last: part(0, 1),
    // a garden: lawn, hedge and flowers
    decor: mergeGeometries([sec(1.45, R - .02, FULL, .045, .11, '#79cc6b', 0, 6), ...[[-.28, .11], [-.13, .14], [.03, .12], [.17, .14], [.29, .1]].map(([x, q], i) => paint(hang(sph(q, 10, 6).scale(1, 1, .32), x, .2), i % 2 ? leaf : '#4fa85a')),
      ...[[-.31, .3, '#ff86c8'], [-.1, .28, '#fff'], [.09, .31, '#ffe066'], [.29, .29, '#ff86c8']].map(([x, y, c]) => paint(hang(sph(.026, 7, 5), x, y, .06), c)),
      ...Array.from({length: 9}, (_, i) => paint(at(new THREE.ConeGeometry(.018, .06, 4), -.42 + i * .105, Y + .025, 1.93 - rnd(i) * .03), i % 2 ? '#5db253' : '#93dc82')),
      ...[[-.24, .64, .05], [-.17, .655, .065], [-.09, .64, .045]].map(([x, y, q]) => paint(hang(sph(q, 9, 5).scale(1.2, .8, .25), x, y), '#ffffff'))]),
    lowDecor: '#79cc6b',
  };
};

export const hole = ({THREE, mergeGeometries, paint, at, sph, cyl, tor, sec, along, R, FULL, STEP, RISE}) => {
  // the picnic cloth lies on the floor and goes up at the back, so that one looks down on it as in the game
  const slope = s => [R - .05 - .42 * s, Y + .012 + .34 * s ** 1.25], TILT = .68, on = (g, u, s, up = 0) => { const [r, y] = slope(s); return along(g.rotateX(TILT).translate(0, y + up * Math.cos(TILT), r + up * Math.sin(TILT)), u) };
  const cloth = (nx, ny) => { const P = [], K = [], N = [], c = ['#fffaf2', '#ffb0ad', '#ff7f83'].map(x => new THREE.Color(x)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const k = c[(i % 2) + (j % 2)], p = (a, b) => { const u = -.5 + (i + a) / nx, [r, y] = slope((j + b) / ny); return [Math.sin(u * STEP) * r, y + u * RISE, Math.cos(u * STEP) * r] };
    for (const q of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const v = p(...q), l = Math.hypot(v[0], v[2]); P.push(...v); K.push(k.r, k.g, k.b); N.push(v[0] / l * .62, .78, v[2] / l * .62) } }
    const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', P], ['normal', N], ['color', K]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), 3)); return g };
  const berry = q => [paint(new THREE.LatheGeometry([[0, -1], [.32, -.82], [.72, -.3], [.9, .2], [.78, .58], [.4, .78], [0, .82]].map(p => new THREE.Vector2(p[0] * q, p[1] * q)), 14), '#f23a52'),
    ...[0, 1, 2, 3, 4].map(i => paint(at(sph(q * .42, 7, 5), Math.sin(i * 1.257) * q * .4, q * .8, Math.cos(i * 1.257) * q * .4, 0, i * 1.257, 0, [.42, .22, 1]), '#3fae4e')),
    ...Array.from({length: 9}, (_, i) => { const a = i * 2.4, y = -.35 + (i % 3) * .32, r = [.71, .84, .87][i % 3]; return paint(at(sph(q * .06, 5, 4), Math.sin(a) * q * r, y * q, Math.cos(a) * q * r), '#ffe08a') })];
  const blue = q => [paint(sph(q, 14, 10), '#4a63dd'), paint(at(tor(q * .34, q * .12, 6, 12), 0, q * .86, 0, Math.PI / 2), '#2f43a8')], choc = q => [paint(sph(q, 14, 10), '#9a5a2c')];
  const bug = () => [paint(at(sph(.036, 10, 6), 0, .008, 0, 0, 0, 0, [1, .75, 1.2]), '#ef3340'), paint(at(sph(.02, 7, 5), 0, .01, .04), '#241a2e'), ...[-1, 1].map(q => paint(at(sph(.009, 5, 4), q * .017, .034, -.004), '#241a2e'))];
  const lay = (list, u, s, up, turn = 0) => list.map(g => on(turn ? g.rotateZ(turn) : g, u, s, up)), gap = list => mergeGeometries(list);
  const pit = (u, s, q) => [on(paint(cyl(q, q, .012, 30), '#0d0718'), u, s, .012), on(paint(tor(q, .016, 7, 32).rotateX(Math.PI / 2), '#8a63ff'), u, s, .012), on(paint(at(new THREE.CylinderGeometry(q * .985, q * .8, .012, 30, 1, true), 0, .004, 0), '#4b2f9e'), u, s, .014)];
  const low = pits => gap([cloth(4, 2), ...(pits ? [on(paint(cyl(.17, .17, .03, 12), '#0d0718'), .02, .5, .012)] : []), ...lay([paint(sph(.11, 7, 5), '#f23a52')], -.27, .4, .08), ...lay([paint(sph(.07, 6, 4), '#4a63dd')], .31, .3, .06)]);
  const full = () => ({whole: true, figure: gap([cloth(8, 4), ...pit(.02, .47, .175), ...lay(berry(.115), -.29, .4, .1, .35), ...lay(blue(.066), .3, .25, .06), ...lay(choc(.055), .36, .72, .05), ...lay(blue(.05), -.13, .93, .045), ...lay(bug(), .23, .84, .01, .5)]), low: low(1)});
  // several levels in a row: the picnic goes on through all rooms, and the hole waits in the last one
  const more = [[berry(.115), .02, .45, .1, blue(.066), -.3, .3, choc(.06), .31, .55], [choc(.075), -.08, .4, .07, berry(.09), .27, .5, blue(.055), -.34, .7], [blue(.09), .05, .42, .085, choc(.055), -.29, .35, berry(.085), .33, .62]].map(([a, u, s, up, b, v, t, c, w, x]) => ({whole: true, low: low(0), figure: gap([cloth(8, 4), ...lay(a, u, s, up, .25), ...lay(b, v, t, .07, -.3), ...lay(c, w, x, .06), ...lay(bug(), -.16, .8, .01, -.6), ...lay(bug(), .17, .12, .01, 1.1)])}));
  return {wall: '#bfe6f5', solo: full(), last: full(), row: more, decor: sec(1.45, R - .02, FULL, .03, .125, '#86d46b', 0, 6), lowDecor: '#ffb0ad'};
};

export const fluid = ({THREE, mergeGeometries, paint, at, sph, cyl, tor, rbox, sec, loft, hang, along, R, FULL}) => {
  const INK = '#2b1638', GLASS = '#cbb9e6', Q = .064, C = ['#ff7fbf', '#3fa9ff', '#ffdf3d', '#23a455', '#9a55f5', '#ff8a1f', '#e5303c', '#2be0c8'];
  // one glass of the game, standing on y = 0 and .47 high: layers of liquid, a rim, and when it is sorted a cork and a happy face
  const glass = (layers, done) => { const H = .085, out = [], r = Q; // four layers, the lowest one is round
    layers.forEach((c, i) => out.push(paint(i ? at(cyl(r, r, H, 14), 0, r + H * i + H / 2 - .001, 0) : at(new THREE.LatheGeometry([...Array.from({length: 6}, (_, j) => new THREE.Vector2(Math.sin(j / 5 * Math.PI / 2) * r, r - Math.cos(j / 5 * Math.PI / 2) * r)), new THREE.Vector2(r, r + H)], 14)), C[c])));
    const top = r + H * layers.length; out.push(paint(at(new THREE.CircleGeometry(r, 14), 0, top, 0, -Math.PI / 2), '#ffffff'));
    // the glass itself: only its far side is drawn, so it is an outline around the liquid
    const shell = new THREE.LatheGeometry([...Array.from({length: 6}, (_, j) => { const a = j / 5 * Math.PI / 2; return new THREE.Vector2(Math.sin(a) * (r + .012), r - Math.cos(a) * (r + .012)) }), new THREE.Vector2(r + .012, .455)].reverse(), 14).toNonIndexed(); out.push(paint(shell, GLASS));
    out.push(paint(at(tor(r + .012, .011, 6, 20), 0, .458, 0, Math.PI / 2), '#f3ecff'), paint(at(rbox(.013, .2, .008, .003), -.034, .27, .054, 0, -.5, 0), '#ffffff'));
    if (done) { const y = .285; out.push(paint(at(cyl(.052, .046, .075, 14), 0, .47, 0), '#d9a066'), ...[-1, 1].map(q => paint(at(new THREE.TorusGeometry(.0135, .0045, 5, 10, Math.PI), q * .026, y, .0605, 0, q * .4, 0), INK)), paint(at(new THREE.CircleGeometry(.017, 12, Math.PI, Math.PI), 0, y - .022, .0655), INK)) }
    return out };
  const small = (layers, u) => layers.map((c, i) => along(paint(at(cyl(Q, i ? Q : Q * .6, .085, 6), 0, Y + .09 + i * .085, 1.77), C[c]), u));
  const X = 1 / 3, place = (g, u) => along(at(g, 0, Y + .045, 1.77), u);
  // the rack goes on from room to room
  const rack = simple => [loft(() => [1.77, Y + .03, .12, .03, .35], {c: '#8f6fd0', n: simple ? 2 : 6, m: simple ? 4 : 12}), ...(simple ? [] : [loft(() => [1.665, Y + .33, .012, .016, .5], {c: '#8f6fd0', n: 6, m: 6})])];
  const set = [[[0, 4, 1, 5], 0, [2, 2, 3]], [[3, 6, 2], 1, [4, 0, 5, 1]], [[5, 5, 7, 6], 2, [1, 4]], [[7, 1, 0], 4, [3, 5, 5, 2]], [[6, 2, 4, 3], 5, [0, 0, 7]]].map(([a, b, c]) => ({whole: true,
    figure: mergeGeometries([...rack(), ...[[a, -X], [[b, b, b, b], 0, true], [c, X]].flatMap(([l, u, done]) => glass(l, done).map(g => place(g, u)))]), low: mergeGeometries([...rack(true), ...small(a, -X), ...small([b, b, b, b], 0), ...small(c, X)])}));
  return {wall: '#7b57b8', solo: set[0], row: set, any: true,
    decor: mergeGeometries([sec(1.45, R - .02, FULL, .03, .125, '#e6dbf8', 0, 6), ...[[-.24, .52, .13], [.1, .36, .17], [.29, .62, .09]].map(([x, y, q]) => paint(hang(new THREE.CircleGeometry(q, 24), x, y, .006), '#8d69ca'))]), lowDecor: '#e6dbf8'};
};

// a car of the game: short, round, with its eyes on the windscreen; it looks forward, .38 wide, standing on y = 0
export const toy = ({THREE, mergeGeometries, paint, at, sph, cyl, rbox}) => {
  const W = '#ffffff', INK = '#1b1e3c', eye = q => [paint(at(sph(.056, 12, 9), q * .068, .285, .052, 0, 0, 0, [.95, 1.1, .45]), W), paint(at(sph(.03, 9, 7), q * .06, .277, .074, 0, 0, 0, [1, 1.15, .4]), INK), paint(at(sph(.011, 6, 4), q * .06 + .012, .294, .085), W)];
  return {
    skin: mergeGeometries([paint(at(rbox(.38, .15, .38, .06), 0, .135, .0), W), paint(at(rbox(.33, .1, .2, .05), 0, .19, .07), W), paint(at(rbox(.32, .19, .2, .065), 0, .29, -.07), W), ...[-.155, .155].map(x => paint(at(sph(.05, 9, 7), x, .165, .1, 0, 0, 0, [.8, .9, 1.4]), W))]),
    figure: mergeGeometries([paint(at(rbox(.27, .125, .03, .014), 0, .29, .03, -.12), '#24306b'), ...eye(-1), ...eye(1),
      ...[-.125, .125].flatMap(x => [paint(at(sph(.034, 10, 7), x, .165, .178, 0, 0, 0, [1, 1, .6]), '#fff3b8')]), paint(at(new THREE.TorusGeometry(.036, .009, 5, 12, Math.PI), 0, .16, .192, 0, 0, Math.PI), INK), paint(at(rbox(.3, .035, .03, .012), 0, .085, .185), '#e9edf7'),
      paint(at(cyl(.052, .052, .012, 18), 0, .386, -.07), W), ...[-.165, .165].flatMap(x => [-.11, .12].map(z => paint(at(cyl(.062, .062, .06, 14), x, .062, z, 0, 0, Math.PI / 2), INK)))])};
};
export const car = T => {
  const {THREE, mergeGeometries, paint, at, rbox, sec, hang, along, dome, R, FULL} = T, car = toy(T), W = '#ffffff';
  const park = (list, s) => { const all = part => mergeGeometries(list.map(u => along(at(car[part].clone(), 0, Y, 1.765, 0, 0, 0, s), u))), box = (w, h, d, y, z, c) => mergeGeometries(list.map(u => along(paint(at(new THREE.BoxGeometry(w * s, h * s, d * s), 0, Y + y * s, 1.765 + z * s), c), u)));
    return {whole: true, skin: all('skin'), figure: all('figure'), skinLow: mergeGeometries([box(.38, .17, .38, .15, 0, W), box(.3, .17, .2, .3, -.07, W)]), low: mergeGeometries([box(.26, .11, .03, .29, .05, '#ffffff'), box(.3, .03, .03, .09, .19, '#1b1e3c')])} };
  const line = u => along(paint(at(new THREE.BoxGeometry(.022, .008, .36), 0, Y + .004, 1.76), W), u), brick = [];
  for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) { const a = Math.max(-.4, -.4 + i * .2 - (j % 2) * .1) + .008, b = Math.min(.4, -.4 + (i + 1) * .2 - (j % 2) * .1) - .008, x = (a + b) / 2; if (b > a) brick.push(paint(hang(new THREE.PlaneGeometry(b - a, .066), x, .2 + j * .08, .004), (i * 3 + j * 5) % 4 ? '#d9ab98' : '#cd9a88')) }
  // several levels in a row: a full car park, two cars in every room
  return {wall: '#b98876', colours: ['#25c9d0', '#f0384f', '#3566ea', '#ffc21f', '#ff6fb1', '#8a4df0', '#35b84b', '#f4f4f8', '#ff8428'], solo: park([0], 1.12), row: [park([-.25, .25], .98)], last: park([-.25, .25], .98),
    decor: mergeGeometries([sec(1.45, R - .02, FULL, .03, .125, '#48558f', 0, 6), line(-.492), line(0), line(.492), ...brick]), lowDecor: '#48558f'};
};

export const screw = ({THREE, mergeGeometries, paint, at, sph, cyl, rbox, sec, loft, hang, along, R, FULL, STEP}) => {
  const steel = q => [paint(at(cyl(q, q, .03, 22), 0, 0, .012, Math.PI / 2), '#7f8aa0'), paint(at(new THREE.SphereGeometry(q * .92, 18, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0, .024, Math.PI / 2, 0, 0, [1, .42, 1]), '#dfe5f0'), paint(at(rbox(q * 1.15, q * .27, .02, .006), 0, 0, .024 + q * .36, 0, 0, .5), '#4d566b'), paint(at(rbox(q * .27, q * 1.15, .02, .006), 0, 0, .0242 + q * .36, 0, 0, .5), '#4d566b')];
  const Z = 1.72, H = .125, EDGE = .39, y = .45, on = (list, u, s = 0) => list.map(g => along(at(g, 0, y, Z + .035 + s), u));
  // a coloured strip with round ends; through several rooms it is one long strip
  const strip = (from, to, simple) => loft(u => { const d = Math.min(from > -.5 ? (u - from) * STEP * Z : 9, to < .5 ? (to - u) * STEP * Z : 9), k = d < H ? Math.sqrt(Math.max(0, 1 - (1 - d / H) ** 2)) : 1; return [Z, y, .035, Math.max(.001, H * k), .3] }, {from, to, n: simple ? 5 : 30, m: simple ? 4 : 14});
  const pit = q => [paint(at(cyl(q, q, .006, 20), 0, 0, 0, Math.PI / 2), '#2a1710'), paint(at(new THREE.TorusGeometry(q, .01, 5, 22), 0, 0, 0), '#cfcfd6')];
  const part = (from, to) => ({whole: true, skin: strip(from, to), skinLow: strip(from, to, true), figure: mergeGeometries([...on(steel(.092), -.25), ...on(steel(.092), .25), ...on(pit(.05), 0, .002)]), low: mergeGeometries([-.25, .25].map(u => along(paint(at(cyl(.085, .085, .05, 8), 0, y, Z + .045, Math.PI / 2), '#dfe5f0'), u)))});
  const plank = [.155, .305, .455, .605].map((h, i) => sec(1.5, 1.56, FULL, .143, h, ['#d3a06c', '#c9955f', '#d8a873', '#cc9964'][i], 0, 5)), grain = [[-.24, .2, .22], [.2, .26, .3], [-.1, .36, .2], [.27, .42, .18], [-.2, .5, .3], [.12, .56, .24], [-.15, .65, .26], [.26, .7, .2]].map(([x, h, w]) => paint(hang(new THREE.BoxGeometry(w, .008, .006), x, h, .036), '#b07f4d'));
  // loose screws on the bench and an empty hole in the wood
  const bench = [[-.33, 1.86, .5], [.3, 1.88, -.7]].flatMap(([x, z, a]) => [paint(at(cyl(.034, .034, .014, 14), x, Y + .06, z), '#dfe5f0'), paint(at(cyl(.014, .008, .055, 8), x, Y + .027, z), '#9aa4b8')]);
  return {wall: '#c9955f', colours: ['#ee5a4f', '#4f86dd', '#ffc04a', '#46b98a', '#a06fe0'], perRun: true, solo: part(-EDGE, EDGE), first: part(-EDGE, .5), row: [part(-.5, .5)], last: part(-.5, EDGE),
    decor: mergeGeometries([sec(1.45, R - .02, FULL, .03, .125, '#a86f3d', 0, 6), ...plank, ...grain, ...bench]), lowDecor: '#c9955f'};
};
