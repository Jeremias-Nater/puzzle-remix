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
  // the bus from u to u, drawn from its left side; it has a front where it ends inside the room
  const bus = (from, to, seats, wheels, panes, door) => { const front = to < .5, round = (u, v) => { const d = Math.min(from > -.5 ? (u - from) * STEP * Z : 9, front ? (to - u) * STEP * Z : 9); return d < v ? Math.sqrt(Math.max(.02, 1 - (1 - d / v) ** 2)) : 1 };
    const body = () => [loft(u => [Z, Y + .17, .125 * (.8 + .2 * round(u, .05)), .125 * (.75 + .25 * round(u, .05)) * (round(u, .02) > .15 ? 1 : .01), .28], {from, to, n: 24, m: 20}), ...(front ? [along(at(paint(rbox(.15, .1, .22, .03), W), 0, Y + .3, Z), to - .09)] : [])];
    const a = from > -.5 ? from + .02 : from, b = front ? to - .19 : to;
    return {whole: true, skin: mergeGeometries([...body(), ...seats.map(person)]),
      figure: mergeGeometries([...seats.map(look), ...panes.map(u => strip(u, .042, .075, Y + .175, PANE, .002)), strip((from + to) / 2, (to - from) * STEP / 2 - (from > -.5 || front ? .035 : 0), .016, Y + .135, W, .003), ...(door === undefined ? [] : [strip(door, .035, .2, Y + .06, PANE, .003), strip(door, .003, .2, Y + .06, W, .005)]),
        ...wheels.flatMap(wheel), rail(a, b, Y + .39, .115), rail(a, b, Y + .39, -.115), ...[-.45, -.3, -.15, 0, .15, .3, .45].filter(u => u > a && u < b).map(u => pole(u, .115)),
        ...(front ? [along(at(paint(sph(.02, 7, 5), '#fff2a8'), 0, Y + .1, Z + .118), to - .025), along(at(paint(new THREE.BoxGeometry(.008, .12, .2), '#a9e2f5'), 0, Y + .4, Z, 0, 0, -.25), to - .12), along(at(paint(cyl(.032, .032, .008, 16), W), 0, Y + .353, Z), to - .07)] : [])])} };
  const solo = bus(-.37, .37, [-.24, -.06, .12], [-.24, .24], [-.29, -.17, .09, .28], -.05), first = bus(-.37, .5, [-.24, 0, .25], [-.24, .3], [-.29, -.14, .14, .28, .42], 0), last = bus(-.5, .37, [-.375, -.125, .1], [-.3, .24], [-.42, -.28, -.14, .12, .28], -.01);
  const row = [bus(-.5, .5, [-.375, -.125, .125, .375], [-.25, .25], [-.42, -.28, -.14, 0, .14, .28, .42])];
  const town = [[-.32, .15, .3], [-.19, .11, .42], [-.07, .13, .26], [.06, .13, .36], [.18, .12, .24], [.31, .14, .44]].map(([x, w, h], i) => paint(hang(new THREE.BoxGeometry(w, h, .02), x, .15 + h / 2), i % 2 ? '#8ed0f2' : '#a8def8'));
  // now and then a passenger blinks (`alive`): lids in the colour of the bus close over the eyes
  const lids = mergeGeometries([-1, 1].map(q => paint(at(sph(.026, 9, 6), q * .025, 0, 0, 0, 0, 0, [.92, 1.12, 1.2]), W))), SEATS = {solo: [-.24, -.06, .12], first: [-.24, 0, .25], row: [-.375, -.125, .125, .375], last: [-.375, -.125, .1]};
  const draw = ({put, t, q, l, e, lod, colour}) => { if (lod > 2) return; (l === e ? SEATS.solo : q === e ? SEATS.last : q === l ? SEATS.first : SEATS.row).forEach((u, i) => { const x = (t + rnd(q * 5 + i) * 9) % (3.4 + rnd(q * 9 + i) * 3); if (x < .16) put(u, Y + .438, Z + .062, 0, colour, 1, Math.min(1, x / .04)) }) };
  const decor = mergeGeometries([sec(1.45, R - .02, FULL, .03, .125, '#7f8fc4', 0, 6), sec(R - .06, R - .035, FULL, .034, .125, W, 0, 6), ...town]);
  const red = g => { const k = g.attributes.color, c = new THREE.Color('#ff4b55'); for (let i = 0; i < k.count; i++) k.setXYZ(i, k.getX(i) * c.r, k.getY(i) * c.g, k.getZ(i) * c.b); return g };
  return {wall: '#c9ecff', colours: ['#ff4b55', '#3f7bff', '#ff6bb5', '#2fc04a', '#ff8a2b', '#8b52f0', '#ffc928'], perRun: true, alive: {shape: lids, most: 4, draw}, solo, first, row, last, decor, roof: at(mergeGeometries([red(solo.skin.clone()), solo.figure.clone()]).translate(0, -Y, -Z), 0, 0, 0, 0, 0, 0, 4.6)};
};
