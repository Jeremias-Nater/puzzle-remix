// The rooms of Marble Run in the skyline: a wooden marble run with the violet, gold-rimmed track of the game, glass marbles and coloured trays.
// In a run of rooms the track goes on from room to room. The tools come from skyline/rooms.js.
export default ({THREE, mergeGeometries, paint, at, sph, cyl, tor, rbox, sec, hang, along, R, FULL, STEP, RISE}) => {
  const COL = ['#ee2b3b', '#ff8a12', '#ffd21c', '#2fae3e', '#19c7d6', '#2a5cf0', '#8f3be0', '#ff6fbf'], WOOD = '#f0c98f', DARK = '#c98f5a', BELT = '#4b4483', GOLD = '#e9b53c', Y = .155, Q = .056, white = new THREE.Color('#ffffff');
  // a glass marble: ribbons of a lighter colour wind around it, and a little light shines on it
  const marble = (c, u, y, r, turn = 0, simple) => {
    if (simple) return [along(paint(at(sph(Q * 1.05, 6, 4), 0, y, r), COL[c]), u)];
    const g = paint(sph(Q, 16, 11), COL[c]), p = g.attributes.position, k = g.attributes.color, base = new THREE.Color(COL[c]), mix = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / Q, h = p.getY(i) / Q, z = p.getZ(i) / Q, a = Math.atan2(z, x) * 1.5 - h * 2.2, s = Math.max(0, Math.abs(Math.cos(a)) - .62) / .38 * Math.min(1, Math.hypot(x, z) * 1.4); mix.copy(base).lerp(white, s * .5); k.setXYZ(i, mix.r, mix.g, mix.b) }
    g.rotateZ(turn).rotateX(turn * .7);
    return [along(at(g, 0, y, r), u), along(paint(at(sph(Q * .2, 6, 4), -Q * .36, y + Q * .6, r + Q * .68, -.7, -.5, 0, [1.3, .8, .45]), '#ffffff'), u)];
  };
  // the track: a half pipe along y(u) from one side to the other; its inside is violet, its edges are golden
  const pipe = (y, r, from, to, n, simple) => {
    const E = .42, q = .068, o = .084, arc = (R1, a, b, m) => Array.from({length: m + 1}, (_, i) => { const w = a + (b - a) * i / m; return [Math.cos(w) * R1, Math.sin(w) * R1] }), P = Math.PI, m = simple ? 2 : 7;
    const strip = (line, c) => { const V = [], I = [], w = line.length; for (let i = 0; i <= n; i++) { const u = from + (to - from) * i / n, a = u * STEP; for (const [d, h] of line) V.push(Math.sin(a) * (r + d), y(u) + u * RISE + h, Math.cos(a) * (r + d)) } for (let i = 0; i < n; i++) for (let j = 0; j < w - 1; j++) { const k = i * w + j; I.push(k, k + w, k + 1, k + 1, k + w, k + w + 1) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V), 3)); g.setIndex(I); g.computeVertexNormals(); return paint(g, c) };
    const rim = s => arc(.0135, s > 0 ? -.4 : 0, s > 0 ? P : P + .4, simple ? 2 : 5).map(([d, h]) => [s * .07 + d, h - .028]);
    return [strip(arc(q, -E, E - P, m), BELT), strip(arc(o, E - P, -E, m), WOOD), strip(rim(1), GOLD), strip(rim(-1), GOLD)];
  };
  const caps = (y, r, u) => { const s = new THREE.Shape(); s.absarc(0, 0, .086, Math.PI + .42, -.42, false); return along(paint(at(new THREE.ExtrudeGeometry(s, {depth: .02, bevelEnabled: false, curveSegments: 8}), 0, y, r, 0, Math.PI / 2, 0).translate(-.01, 0, 0), DARK), u) };
  const leg = (u, y, r) => [along(paint(at(cyl(.02, .024, y - .08 - Y, 8), 0, (y - .08 + Y) / 2, r), DARK), u), along(paint(at(cyl(.045, .05, .02, 10), 0, Y + .01, r), DARK), u)];
  // a coloured tray for three marbles, as at the lower edge of the game
  const tray = (c, u, full, r = 1.875) => { const k = COL[c], w = .37; return [along(paint(at(rbox(w, .035, .15, .015), 0, Y + .018, r), k), u), ...[-1, 1].flatMap(q => [along(paint(at(rbox(w, .075, .022, .01), 0, Y + .04, r + q * .068), k), u), along(paint(at(rbox(.022, .075, .15, .01), q * (w / 2 - .011), Y + .04, r), k), u)]),
    ...[-1, 0, 1].flatMap((q, i) => { const v = u + q * .114 / (r * STEP); return i < full ? marble(c, v, Y + .036 + Q, r, i * 1.3 + c) : [along(paint(at(cyl(.042, .042, .004, 12), 0, Y + .038, r), new THREE.Color(k).multiplyScalar(.45)), v)] })] };
  const flat = (c, u) => along(paint(at(new THREE.BoxGeometry(.37, .12, .15), 0, Y + .06, 1.875), COL[c]), u);
  const pin = (x, y) => hang(paint(at(sph(.02, 8, 6), 0, 0, .02), GOLD), x, y);

  // one level: two tracks, one above the other, and the marbles roll down into their tray
  const top = u => .625 - .13 * (u + .42) / .58, mid = u => .335 + .11 * (u + .14) / .56;
  const solo = {whole: true, figure: mergeGeometries([...pipe(top, 1.68, -.42, .16, 8), caps(top(-.42), 1.68, -.42), caps(top(.16), 1.68, .16), ...pipe(mid, 1.7, -.14, .42, 8), caps(mid(-.14), 1.7, -.14), caps(mid(.42), 1.7, .42),
    ...leg(-.36, top(-.36), 1.64), ...leg(.36, mid(.36), 1.7), ...leg(-.02, mid(-.02), 1.7), ...[-.31, -.19, -.02].flatMap((u, i) => marble([5, 5, 2][i], u, top(u) - .01, 1.68, i * 1.7)), ...marble(0, .27, .53, 1.7, .6), ...[.3, .16].flatMap((u, i) => marble([2, 0][i], u, mid(u) - .01, 1.7, 2 + i)),
    ...tray(0, -.24, 2), ...tray(2, .2, 1)]),
    low: mergeGeometries([...pipe(top, 1.68, -.42, .16, 2, true), ...pipe(mid, 1.7, -.14, .42, 2, true), flat(0, -.24), flat(2, .2), ...[[5, -.3, 1], [2, 0, 1], [0, .2, 0]].flatMap(([c, u, a]) => marble(c, u, (a ? top : mid)(u), 1.7, 0, true))])};
  // several levels: one long track over hill and valley; from room to room it is as high as before
  const hill = u => .5 + .075 * Math.cos(u * Math.PI * 2), roll = list => list.flatMap(([c, u]) => marble(c, u, hill(u) - .01, 1.69, u * 9 + c));
  const part = (from, to, list, trays, more = []) => ({whole: true, figure: mergeGeometries([...pipe(hill, 1.69, from, to, 16), ...[-.25, .25].flatMap(u => leg(u, hill(u), 1.69)), ...roll(list), ...trays.flatMap(([c, u, n]) => tray(c, u, n)), ...more]),
    low: mergeGeometries([...pipe(hill, 1.69, from, to, 5, true), ...list.filter((_, i) => i % 2 === 0).flatMap(([c, u]) => marble(c, u, hill(u), 1.69, 0, true)), ...trays.map(([c, u]) => flat(c, u))])});
  const three = (c, u) => [[c, u], [c, u + .125], [c, u + .25]];
  const row = [part(-.5, .5, [...three(6, -.42), ...three(3, .06)], [[4, -.24, 3], [7, .22, 2]]), part(-.5, .5, [...three(2, -.2), [0, .3]], [[5, -.24, 1], [2, .22, 3]]), part(-.5, .5, [...three(4, -.38), ...three(7, .12)], [[1, -.24, 3], [3, .22, 0]]), part(-.5, .5, [...three(0, -.32), ...three(5, .1)], [[6, -.24, 2], [0, .22, 3]])];
  // the first room: a box pours its marbles onto the track; the last one: they drop into their tray
  const first = part(-.3, .5, [[1, -.1], ...three(1, .06)], [[1, -.24, 2], [5, .22, 3]], [caps(hill(-.3), 1.69, -.3)]), last = part(-.5, .18, [...three(4, -.4)], [[2, -.26, 3], [4, .2, 1]], [caps(hill(.18), 1.69, .18), ...marble(4, .3, .42, 1.78, 1)]);
  const giant = c => { const k = marble(c, 0, 0, 0, c); return at(mergeGeometries(k), 0, 0, 0, 0, 0, 0, .5 / Q) };
  const roof = mergeGeometries([paint(at(rbox(3.3, .5, 3.3, .2), 0, .3, 0), COL[5]), ...[-1, 1].flatMap(q => [paint(at(rbox(3.3, .75, .25, .1), 0, .6, q * 1.55), COL[5]), paint(at(rbox(.25, .75, 3.3, .1), q * 1.55, .6, 0), COL[5])]),
    ...[-1, 0, 1].flatMap(x => [-1, 0, 1].map(z => giant((x * 3 + z + 4) % 8).translate(x, 1.02, z))), ...[-.5, .5].flatMap((x, i) => [-.5, .5].map((z, j) => giant([0, 2, 3, 7][i * 2 + j]).translate(x, 1.72, z))), giant(1).translate(0, 2.42, 0)]);
  return {wall: '#b4efe5', solo, first, row, last, roof, lowDecor: DARK,
    decor: mergeGeometries([sec(1.45, R - .02, FULL, .03, .125, '#dba566', 0, 6), ...[1.62, 1.76, 1.9].map(r => sec(r, r + .008, FULL, .003, .154, '#b97f4a', 0, 6)), ...[[-.36, .3], [-.12, .3], [.12, .3], [.36, .3], [-.24, .66], [0, .66], [.24, .66]].map(([x, y]) => pin(x, y))])};
};
