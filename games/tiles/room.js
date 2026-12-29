// The room of Tile Match in the skyline: the white tiles of the game in a pile, dark ones behind, and the uppermost one hops. In a run of rooms
// the piles stand side by side. The tools come from skyline/rooms.js.
export default ({THREE, mergeGeometries, paint, at, sph, cyl, tor, rbox, sec, along, rnd, R, FULL, STEP}) => {
  const Y = .157, Z = 1.8, S = .222, D = .085;
  const flat = (pts, d, c) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); return paint(new THREE.ExtrudeGeometry(s, {depth: d, bevelEnabled: true, bevelThickness: .006, bevelSize: .005, bevelSegments: 1, curveSegments: 1}), c) };
  const round = (n, f) => Array.from({length: n}, (_, i) => f(i / n * Math.PI * 2, i)), ball = (r, x, y, z, c, s = 1, a = 10, b = 7) => paint(at(sph(r, a, b), x, y, z, 0, 0, 0, s), c);
  // the pictures, around the middle of a tile, in front of z = 0
  const P = {
    heart: () => [flat(round(22, a => [.0034 * 16 * Math.sin(a) ** 3, .0034 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) + .006]), .008, '#ff3558')],
    star: () => [flat(round(10, (a, i) => [(i % 2 ? .031 : .06) * Math.sin(a), (i % 2 ? .031 : .06) * Math.cos(a)]), .009, '#ffc81c')],
    leaf: () => [flat(round(14, a => [.03 * Math.sin(a) * (1 + .2 * Math.cos(a)), .058 * Math.cos(a)]), .006, '#43b72e').rotateZ(-.7), paint(at(cyl(.003, .004, .1, 5), 0, 0, .014, 0, 0, -.7), '#227d2a')],
    cherry: () => [...[[-.026, -.026], [.028, -.032]].map(([x, y]) => ball(.027, x, y, .008, '#e8182f', [1, 1, .7])), paint(at(cyl(.003, .003, .075, 5), -.014, .02, .01, 0, 0, -.35), '#4f8f2c'), paint(at(cyl(.003, .003, .075, 5), .018, .018, .01, 0, 0, .3), '#4f8f2c'), ball(.02, .03, .054, .01, '#4cb82e', [1.2, .6, .4])],
    gem: () => [flat([[-.056, .016], [-.034, .044], [.034, .044], [.056, .016], [0, -.054]], .01, '#36c0f4'), flat([[-.022, .016], [-.012, .04], [.012, .04], [.022, .016]], .014, '#c9f5ff')],
    drop: () => [flat(round(18, a => [.04 * Math.sin(a) * (1 - .55 * Math.max(0, Math.cos(a)) ** 1.5), Math.cos(a) > 0 ? .062 * Math.cos(a) ** 1.3 - .01 : .042 * Math.cos(a) - .01]), .009, '#2a9df5')],
    orange: () => [paint(at(cyl(.052, .052, .014, 18), 0, 0, .005, Math.PI / 2), '#ff9414'), paint(at(cyl(.043, .043, .016, 16), 0, 0, .006, Math.PI / 2), '#fff0cf'), ...round(6, a => paint(at(cyl(.014, .014, .018, 6), Math.sin(a) * .024, Math.cos(a) * .024, .007, Math.PI / 2, 0, 0), '#ffa52b'))],
    flower: () => [...round(8, a => ball(.018, Math.sin(a) * .037, Math.cos(a) * .037, .006, '#ffcf1a', [1, 1, .5], 7, 5)), ball(.022, 0, 0, .01, '#7a4420', [1, 1, .6])],
    clover: () => [...round(4, a => ball(.023, Math.sin(a + .785) * .03, Math.cos(a + .785) * .03 + .006, .006, '#35bf4c', [1, 1, .5], 8, 6)), paint(at(cyl(.004, .004, .045, 5), .008, -.04, .006, 0, 0, .3), '#249638')],
  };
  // a tile standing upright, its foot at y = 0
  const tile = (k, dark) => { const w = dark ? '#8d93ad' : '#fffefa', l = [paint(at(rbox(S, S, D * .62, .02), 0, S / 2, D * .19), w), paint(at(rbox(S * .985, S * .985, D * .5, .018), 0, S / 2, -D * .25), dark ? '#59639a' : '#93a8ec')]; return mergeGeometries([...l, ...P[k]().map(g => g.scale(1.27, 1.27, 1.15).translate(0, S / 2, D * .5))]) };
  const G = S + .008, U = a => a / STEP; // rooms, from an angle
  const stand = (k, x, h, z = Z, dark) => along(at(tile(k, dark), 0, Y + h * G, z), U(x / z));
  const SETS = [['heart', 'gem', 'leaf', 'star', 'cherry'], ['orange', 'clover', 'drop', 'flower', 'heart'], ['star', 'cherry', 'gem', 'clover', 'orange'], ['drop', 'flower', 'heart', 'leaf', 'gem']], pile = l => ({whole: true, figure: mergeGeometries([stand(l[0], -G, 0), stand(l[1], 0, 0), stand(l[2], G, 0), stand(l[3], -G / 2, 1, Z - .02), stand(l[4], -G * 1.02, 1, Z - .15, 1), stand(l[1], 0, 1, Z - .15, 1), stand(l[0], G * 1.02, 1, Z - .15, 1)])});
  // the uppermost tile sits beside the other one and hops now and then
  const TOP = ['cherry', 'star', 'heart'], draw = n => ({put, t, q, k, w}) => { if (k % 3 !== n) return; const a = (t + rnd(q) * 7) % 4.2, v = a / .55, up = v < 1 ? Math.sin(v * Math.PI) * .05 : 0; put(U(G / 2 / Z), Y + G + up, Z - .02, v < 1 ? .16 * Math.sin(v * Math.PI * 2) : 0, '#ffffff', Math.min(1, w), 1 + .02 * Math.sin(t * 2 + q)) };
  const big = (k, x, y, s, r) => at(tile(k), x, y, 0, 0, 0, r, s);
  return {wall: '#bfe0fb', solo: pile(SETS[0]), row: SETS.map(pile), alive: TOP.map((k, n) => ({shape: tile(k), most: 1, cast: true, draw: draw(n)})), figure: mergeGeometries([at(tile('heart'), -.115, 0, 0), at(tile('gem'), .115, 0, 0), at(tile('star'), 0, G, 0)]),
    decor: sec(1.45, R - .02, FULL, .03, .125, '#6fb0ea', 0, 6), roof: mergeGeometries([big('heart', -1.02, 0, 8.6, 0), big('gem', 1.02, 0, 8.6, 0), big('star', 0, 1.98, 8.9, 0)])};
};
