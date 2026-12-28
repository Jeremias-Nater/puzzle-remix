// The room of Gummy Munch in the skyline: a monster about to eat a gummy. The tools come from skyline/rooms.js.
export default ({THREE, mergeGeometries, paint, at, sph, cyl, tor, rbox, dome, sec, loft, hang, along, R, FLOOR, FULL}) => {
  const box = (x, y, z, w, h, d, c) => paint(at(new THREE.BoxGeometry(w, h, d), x, y, z), c), RED = '#ff4a5c', DARK = '#b51f3a';
  const monster = [paint(at(rbox(.52, .46, .3, .09), 0, .27, 0), RED), box(0, .15, .145, .42, .13, .03, '#3a0d22'), box(-.02, .455, .135, .26, .025, .03, '#ff9aa4'),
    ...[-.21, .21].map(x => paint(at(cyl(0, .06, .13, 5), x, .53, 0, 0, 0, -x), DARK)), // horns
    ...[-.158, -.053, .053, .158].map(x => paint(at(cyl(.05, 0, .075, 3), x, .18, .165), '#ffffff')), // teeth
    ...[-.115, .115].flatMap(x => [paint(at(sph(.088, 14, 10), x, .345, .115), '#ffffff'), paint(at(sph(.047, 10, 7), x * .93, .33, .172), '#1d1433'), paint(at(sph(.015, 6, 4), x * .93 - .015, .347, .213), '#ffffff')])];
  const figure = mergeGeometries([...monster.map(g => g.clone()), paint(at(rbox(.2, .11, .12, .035), .02, .055, .24, 0, .25), '#ff8b95')]); // its gummy
  const low = mergeGeometries([box(0, .27, 0, .52, .46, .3, RED), box(0, .15, .152, .42, .11, .01, '#3a0d22'), box(-.115, .36, .155, .13, .13, .03, '#ffffff'), box(.115, .36, .155, .13, .13, .03, '#ffffff')]);
  // a sweet shop: lollipops, a jar, gummies on the floor
  const lolly = (x, y, c, d) => [paint(hang(cyl(.011, .011, .34, 6), x, y - .19, .1), '#ffffff'), paint(hang(cyl(.092, .092, .03, 18).rotateX(Math.PI / 2), x, y, .1), c), paint(hang(tor(.05, .014, 5, 16), x, y, .117), d), paint(hang(cyl(.02, .02, .036, 8).rotateX(Math.PI / 2), x, y, .1), d)];
  const decor = mergeGeometries([sec(1.45, R - .02, FULL, .03, .125, '#cfe0ff', 0, 6), ...[-.342, -.228, -.114, 0, .114, .228, .342].map(x => paint(hang(new THREE.BoxGeometry(.057, .34, .012), x, .53), '#a9c8ff')), ...lolly(-.25, .56, '#ff7fc0', '#ffffff'), ...lolly(.26, .6, '#ffd23f', '#ff7a45')]);
  // several levels in a row: one long gummy with the signs of the game on it, and the monster eats its end
  const Y = .155, Z = R - .215, H = .135, gummy = (to, simple) => [loft(u => [Z, Y + H, .115, H, .35], {to, c: RED, n: simple ? 2 : 6, m: simple ? 6 : 28}), ...(simple ? [] : [loft(() => [Z + .05, Y + H * 1.93, .028, .012, .7], {from: -.42, to: to < .5 ? to : .42, c: '#ff9aa4', n: 6, m: 6})])];
  const flat = (points, s) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(p => new THREE.Vector2(p[0] * s, p[1] * s))), {depth: .012, bevelEnabled: false}); return [paint(g, '#ffe1e5')] }, turn = (n, f) => Array.from({length: n}, (_, i) => f(i / n * Math.PI * 2, i));
  const heart = () => flat(turn(28, t => [16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2]), .0052), star = () => flat(turn(10, (t, i) => [Math.sin(t) * (i % 2 ? .5 : 1), Math.cos(t) * (i % 2 ? .5 : 1)]), .092), ring = () => [paint(at(new THREE.TorusGeometry(.055, .021, 5, 24), 0, 0, .004, 0, 0, 0, [1, 1, .4]), '#ffe1e5')];
  const row = [heart, ring, star].map(sign => ({whole: true, figure: mergeGeometries([...gummy(.5), ...sign().map(g => at(g, 0, Y + H, Z + .113))]), low: mergeGeometries(gummy(.5, true))})), eat = list => list.map(g => along(at(g.clone(), 0, Y, Z - .025, 0, -.1, 0, .92), .13));
  const last = {whole: true, figure: mergeGeometries([...gummy(0), ...eat(monster)]), low: mergeGeometries([...gummy(0, true), ...eat([low])])};
  return {row, last, wall: '#86aef0', figure, low, decor, roof: at(figure.clone(), 0, 0, 0, 0, 0, 0, 6.4)};
};
