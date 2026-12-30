// The room of All Aboard in the skyline: an open bus full of passengers in its colour, and one long bus when several levels are in a row.
// The tools come from skyline/rooms.js, see AGENTS.md, "A room in the skyline".
export default ({THREE, mergeGeometries, paint, at, sph, cyl, rbox, sec, loft, hang, along, rnd, R, FULL, STEP}) => {
  const W = '#ffffff', INK = '#1c2747', PANE = '#22406b', Y = .155, Z = R - .2;
  const strip = (u, half, h, y, c, out = 0) => along(sec(Z + .09, Z + .129 + out, half, h, y, c, 0, 3), u);
  const rail = (from, to, y, z) => loft(() => [Z + z, y, .007, .007], {from, to, c: W, n: 6, m: 5}), pole = (u, z) => along(at(paint(cyl(.007, .007, .12, 5), W), 0, Y + .34, Z + z), u);
  const wheel = u => [along(at(paint(cyl(.062, .062, .05, 16), INK), 0, Y + .062, Z + .118, Math.PI / 2), u), along(at(paint(cyl(.03, .03, .055, 10), '#e4e9f4'), 0, Y + .062, Z + .12, Math.PI / 2), u)];
  // a passenger as in the game: a round head with big eyes
  const person = u => along(mergeGeometries([paint(at(sph(.068, 14, 10), 0, Y + .435, Z + .01), W), paint(at(cyl(.034, .046, .1, 10), 0, Y + .33, Z + .01), W), ...[-1, 1].map(q => paint(at(sph(.02, 7, 5), q * .052, Y + .35, Z + .035), W))]), u);
  const look = u => along(mergeGeometries([...[-1, 1].flatMap(q => [paint(at(sph(.023, 10, 7), q * .025, Y + .438, Z + .062, 0, 0, 0, [.85, 1.1, .6]), W), paint(at(sph(.012, 7, 5), q * .023, Y + .436, Z + .076), INK)]), paint(at(sph(.03, 8, 4), 0, Y + .492, Z + .005, 0, 0, 0, [1, .5, 1]), W)]), u);
  // the bus from u to u, drawn from its left side. Where it ends inside the room it has a round tail (red lamps, luggage) or a round nose (lamps,
  // windscreen, mirror and a driver with a cap); there windows, stripe and bumper go around the corner
  const V = .055, bus = (from, to, seats, wheels, panes, door) => { const tail = from > -.5, front = to < .5, near = u => Math.min(tail ? u - from : 9, front ? to - u : 9), round = u => { const d = near(u); return d < V ? Math.sqrt(Math.max(0, 1 - (1 - d / V) ** 2)) : 1 }, shut = u => near(u) < .002 ? .01 : 1;
    const part = (a, b, n) => loft(u => [Z, Y + .17, .125 * (.62 + .38 * round(u)) * shut(u), .125 * (.88 + .12 * round(u)) * shut(u), .28], {from: a, to: b, n, m: 20}), A = tail ? from + V : from, B = front ? to - V : to;
    // a band around an end: y, half height, how far it stands out, how far it reaches
    const band = (q, y, h, out, len, c) => { const e = q < 0 ? from : to, k = out / STEP / Z; return loft(u => { const r = round(Math.min(front ? to : 9, Math.max(tail ? from : -9, u))); return [Z, y, (.125 * (.62 + .38 * r) + out) * (Math.abs(u - e - q * k) < .001 ? .01 : 1), h, .3] }, {from: q < 0 ? e - k : e - len, to: q < 0 ? e + len : e + k, c, n: 10, m: 12}) };
    const ends = [...(tail ? [-1] : []), ...(front ? [1] : [])], inner = u => (!tail || u > from + .09) && (!front || u < to - .09), a = tail ? from + .02 : from, b = front ? to - .215 : to;
    const lamp = (e, q, c, g) => [-1, 1].map(w => along(at(paint(sph(.027, 11, 7), c), 0, Y + .105, Z + w * .083, 0, 0, 0, g), e - q * .003)), D = to - .14;
    return {whole: true, skin: mergeGeometries([part(A, B, 14), ...(tail ? [part(from, A, 7)] : []), ...(front ? [part(B, to, 7), along(at(paint(rbox(.075, .09, .21, .03), W), 0, Y + .315, Z), to - .058)] : []), ...seats.map(person)]),
      figure: mergeGeometries([...seats.map(look), ...panes.filter(inner).map(u => strip(u, .042, .075, Y + .175, PANE, .002)), strip((A + B) / 2, (B - A) * STEP / 2, .016, Y + .135, W, .003), ...(door === undefined ? [] : [strip(door, .035, .2, Y + .06, PANE, .003), strip(door, .003, .2, Y + .06, W, .005)]),
        ...ends.flatMap(q => [band(q, Y + .213, .0405, .0085, .1, PANE), band(q, Y + .143, .008, .0075, V, W), band(q, Y + .066, .017, .011, .052, '#dfe5f2')]),
        ...wheels.flatMap(wheel), rail(a, b, Y + .39, .115), rail(a, b, Y + .39, -.115), ...[-.45, -.3, -.15, 0, .15, .3, .45].filter(u => u > a + .02 && u < b - .02).map(u => pole(u, .115)),
        ...(tail ? [pole(a, .115), pole(a, -.115), along(at(paint(cyl(.007, .007, .23, 5), W), 0, Y + .39, Z, Math.PI / 2), a), ...lamp(from, -1, '#ff3d4a', [.62, 1.15, .8]),
          along(at(paint(rbox(.052, .075, .12, .014), '#b9713c'), 0, Y + .33, Z + .035), from + .062), along(at(paint(rbox(.055, .079, .014, .005), '#f0c98c'), 0, Y + .33, Z + .062), from + .062), along(at(paint(rbox(.046, .042, .09, .012), '#5fc7c0'), 0, Y + .388, Z + .035), from + .062)] : []),
        ...(front ? [pole(b, .115), pole(b, -.115), ...lamp(to, 1, '#fff0a6', [.62, 1, 1]),
          along(at(paint(rbox(.016, .15, .215, .007), W), 0, Y + .415, Z, 0, 0, .2), to - .05), along(at(paint(rbox(.02, .12, .185, .007), '#a9e2f5'), 0, Y + .417, Z, 0, 0, .2), to - .05),
          along(at(paint(cyl(.004, .004, .05, 5), W), 0, Y + .4, Z + .118, Math.PI / 2 - .3), to - .045), along(at(paint(rbox(.022, .05, .03, .009), INK), 0, Y + .405, Z + .14), to - .045), along(at(paint(new THREE.TorusGeometry(.03, .0065, 6, 14), INK), 0, Y + .357, Z + .07, 0, 1.05, 0), to - .088),
          along(at(paint(new THREE.SphereGeometry(.073, 14, 6, 0, Math.PI * 2, 0, Math.PI * .5), INK), 0, Y + .474, Z, -.16, 0, 0, [1, .74, 1]), D), along(at(paint(cyl(.0765, .0765, .013, 18), W), 0, Y + .477, Z, -.16), D), along(at(paint(sph(.055, 10, 5), INK), 0, Y + .478, Z + .062, .16, 0, 0, [1, .13, .7]), D)] : [])])} };
  const SEATS = {solo: [-.265, -.085, .095, .27], first: [-.24, 0, .25], row: [-.375, -.125, .125, .375], last: [-.375, -.125, .085, .27]}; // the driver sits in front
  const solo = bus(-.41, .41, SEATS.solo, [-.265, .265], [-.29, -.17, .09, .24], -.05), first = bus(-.41, .5, SEATS.first, [-.265, .3], [-.29, -.14, .14, .28, .42], 0), last = bus(-.5, .41, SEATS.last, [-.3, .265], [-.42, -.28, -.14, .12, .26], -.01);
  const row = [bus(-.5, .5, SEATS.row, [-.25, .25], [-.42, -.28, -.14, 0, .14, .28, .42])];
  const town = [[-.32, .15, .3], [-.19, .11, .42], [-.07, .13, .26], [.06, .13, .36], [.18, .12, .24], [.31, .14, .44]].map(([x, w, h], i) => paint(hang(new THREE.BoxGeometry(w, h, .02), x, .15 + h / 2), i % 2 ? '#8ed0f2' : '#a8def8'));
  // now and then a passenger blinks (`alive`): lids in the colour of the bus close over the eyes
  const lids = mergeGeometries([-1, 1].map(q => paint(at(sph(.026, 9, 6), q * .025, 0, 0, 0, 0, 0, [.92, 1.12, 1.2]), W)));
  const draw = ({put, t, q, l, e, lod, colour}) => { if (lod > 2) return; (l === e ? SEATS.solo : q === e ? SEATS.last : q === l ? SEATS.first : SEATS.row).forEach((u, i) => { const x = (t + rnd(q * 5 + i) * 9) % (3.4 + rnd(q * 9 + i) * 3); if (x < .16) put(u, Y + .438, Z + .062, 0, colour, 1, Math.min(1, x / .04)) }) };
  const decor = mergeGeometries([sec(1.45, R - .02, FULL, .03, .125, '#7f8fc4', 0, 6), sec(R - .06, R - .035, FULL, .034, .125, W, 0, 6), ...town]);
  const red = g => { const k = g.attributes.color, c = new THREE.Color('#ff4b55'); for (let i = 0; i < k.count; i++) k.setXYZ(i, k.getX(i) * c.r, k.getY(i) * c.g, k.getZ(i) * c.b); return g };
  return {wall: '#c9ecff', colours: ['#ff4b55', '#3f7bff', '#ff6bb5', '#2fc04a', '#ff8a2b', '#8b52f0', '#ffc928'], perRun: true, alive: {shape: lids, most: 4, draw}, solo, first, row, last, decor, roof: at(mergeGeometries([red(solo.skin.clone()), solo.figure.clone()]).translate(0, -Y, -Z), 0, 0, 0, 0, 0, 0, 4.6)};
};
