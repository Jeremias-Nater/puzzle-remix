// The room of Gummy Munch in the skyline: a monster about to eat a gummy. The tools come from skyline/rooms.js.
export default ({THREE, mergeGeometries, paint, at, sph, cyl, tor, rbox, dome, sec, loft, hang, along, R, FLOOR, FULL}) => {
  const box = (x, y, z, w, h, d, c) => paint(at(new THREE.BoxGeometry(w, h, d), x, y, z), c), RED = '#ff4a5c', DARK = '#b51f3a';
  const figure = mergeGeometries([
    paint(at(rbox(.52, .46, .3, .09), 0, .27, 0), RED), box(0, .15, .145, .42, .13, .03, '#3a0d22'),
    ...[-.21, .21].map(x => paint(at(cyl(0, .06, .13, 5), x, .53, 0, 0, 0, -x), DARK)), // horns
    ...[-.158, -.053, .053, .158].map(x => paint(at(cyl(.05, 0, .075, 3), x, .18, .165), '#ffffff')), // teeth
    ...[-.115, .115].flatMap(x => [paint(at(sph(.088, 9, 6), x, .36, .13), '#ffffff'), paint(at(sph(.045, 6, 5), x * .93, .345, .2), '#1d1433')]),
    paint(at(rbox(.2, .11, .12, .035), .02, .055, .27, 0, .25), '#ff8b95')]); // its gummy
  const low = mergeGeometries([box(0, .27, 0, .52, .46, .3, RED), box(0, .15, .152, .42, .11, .01, '#3a0d22'), box(-.115, .36, .155, .13, .13, .03, '#ffffff'), box(.115, .36, .155, .13, .13, .03, '#ffffff')]);
  // a sweet shop: lollipops, a jar, gummies on the floor
  const lolly = (x, y, c, d) => [paint(hang(cyl(.011, .011, .34, 6), x, y - .19, .1), '#ffffff'), paint(hang(cyl(.092, .092, .03, 18).rotateX(Math.PI / 2), x, y, .1), c), paint(hang(tor(.05, .014, 5, 16), x, y, .117), d), paint(hang(cyl(.02, .02, .036, 8).rotateX(Math.PI / 2), x, y, .1), d)];
  const decor = mergeGeometries([sec(1.45, R + .07, FULL, .08, FLOOR - .02, '#cfe0ff', 0, 6), ...[-.42, -.28, -.14, 0, .14, .28, .42].map(x => paint(hang(new THREE.BoxGeometry(.07, .34, .012), x, .53), '#a9c8ff')),
    ...lolly(-.31, .56, '#ff7fc0', '#ffffff'), ...lolly(.33, .6, '#ffd23f', '#ff7a45'), dome(-.4, FLOOR + .05, 1.8, .08, '#43c451', .9), dome(.41, FLOOR + .05, 1.8, .085, '#9a5cf5', .9), dome(.32, FLOOR + .05, 1.68, .07, '#ff962b', .9)]);
  // several levels in a row: one long gummy worm, red and yellow, and the monster eats its end
  const red = new THREE.Color('#ff4a62'), yellow = new THREE.Color('#ffc53a'), body = (from, to, simple) => loft(u => { const k = Math.min(1, (u - to) / -.06 + .3), h = (.19 + .022 * Math.cos(u * Math.PI * 4)) * (to < .5 ? k : 1); return [R - .16, FLOOR + .065 + h, .15, h, .7] },
    {from, to, n: simple ? 4 : 16, m: simple ? 6 : 16, tint: (u, v) => new THREE.Color().copy(red).lerp(yellow, .5 - .5 * Math.cos(u * Math.PI * 2)).multiplyScalar(Math.abs(Math.cos(v)) < .8 && Math.sin(v) > 0 ? 1.12 : 1)});
  const face = u => [...[-1, 1].flatMap(q => [paint(at(sph(.045, 10, 7), q * .085, .45, R - .035), '#ffffff'), paint(at(sph(.026, 8, 6), q * .08, .445, R + .002), '#1d1433')]), paint(at(new THREE.TorusGeometry(.04, .012, 5, 10, Math.PI), 0, .37, R - .008, 0, 0, Math.PI), '#1d1433'), ...[-1, 1].map(q => paint(at(sph(.024, 7, 5), q * .15, .375, R - .03, 0, 0, 0, [1, .7, .5]), '#ff9fae'))].map(g => along(g, u));
  const row = [{whole: true, figure: mergeGeometries([body(-.5, .5), ...face(0)]), low: body(-.5, .5, true)}], eater = g => along(at(g.clone(), 0, FLOOR + .065, R - .16, 0, 0, 0, .86), .09);
  const last = {whole: true, figure: mergeGeometries([body(-.5, -.13), eater(figure)]), low: mergeGeometries([body(-.5, -.13, true), eater(low)])};
  return {row, last, wall: '#86aef0', figure, low, decor, roof: at(figure.clone(), 0, 0, 0, 0, 0, 0, 6.4)};
};
