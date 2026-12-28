// The room of Gummy Munch in the skyline: a monster about to eat a gummy. The tools come from skyline/rooms.js.
export default ({THREE, mergeGeometries, paint, at, sph, cyl, rbox, dome, sec, R, FLOOR, FULL}) => {
  const box = (x, y, z, w, h, d, c) => paint(at(new THREE.BoxGeometry(w, h, d), x, y, z), c), RED = '#ff4a5c', DARK = '#b51f3a';
  const figure = mergeGeometries([
    paint(at(rbox(.52, .46, .3, .09), 0, .27, 0), RED), box(0, .15, .145, .42, .13, .03, '#3a0d22'),
    ...[-.21, .21].map(x => paint(at(cyl(0, .06, .13, 5), x, .53, 0, 0, 0, -x), DARK)), // horns
    ...[-.158, -.053, .053, .158].map(x => paint(at(cyl(.05, 0, .075, 3), x, .18, .165), '#ffffff')), // teeth
    ...[-.115, .115].flatMap(x => [paint(at(sph(.088, 9, 6), x, .36, .13), '#ffffff'), paint(at(sph(.045, 6, 5), x * .93, .345, .2), '#1d1433')]),
    paint(at(rbox(.2, .11, .12, .035), .02, .055, .27, 0, .25), '#ff8b95')]); // its gummy
  const low = mergeGeometries([box(0, .27, 0, .52, .46, .3, RED), box(0, .15, .152, .42, .11, .01, '#3a0d22'), box(-.115, .36, .155, .13, .13, .03, '#ffffff'), box(.115, .36, .155, .13, .13, .03, '#ffffff')]);
  const decor = mergeGeometries([sec(1.45, R + .07, FULL, .08, FLOOR - .02, '#cfe0ff', 0, 6), dome(-.38, FLOOR + .05, 1.82, .085, '#43c451', .9), dome(.4, FLOOR + .05, 1.8, .095, '#9a5cf5', .9), dome(.36, FLOOR + .19, 1.78, .06, '#ff962b', .9)]);
  // the rooms before it in a run: gummies of its colour, waiting to be eaten
  const blob = (x, y, w, h) => paint(at(rbox(w, h, .24, .07), x, y + h / 2, 0), RED), shine = (x, y, w) => box(x, y, .115, w, .022, .02, '#ffb3ba');
  const face = (x, y) => [-1, 1].map(q => paint(at(sph(.026, 7, 5), x + q * .055, y, .118), '#1d1433'));
  const wait = (parts, x, w, h) => ({figure: mergeGeometries(parts), low: mergeGeometries([box(x, h / 2, 0, w, h, .24, RED), box(x, .2, .125, .16, .05, .01, '#1d1433')])});
  const row = [wait([blob(0, 0, .44, .4), shine(-.04, .34, .24), ...face(0, .2)], 0, .44, .4),
    wait([blob(0, 0, .5, .24), blob(-.13, 0, .24, .48), shine(-.13, .42, .1), shine(.12, .19, .12), ...face(-.12, .27)], -.05, .4, .36),
    wait([blob(0, 0, .5, .24), blob(0, 0, .24, .44), shine(0, .38, .1), ...face(0, .23)], 0, .4, .34)];
  return {row, wall: '#86aef0', figure, low, decor, roof: at(figure.clone(), 0, 0, 0, 0, 0, 0, 6.4)};
};
