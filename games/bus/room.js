// The room of All Aboard in the skyline: a passenger looking out of a little bus. The tools come from skyline/rooms.js.
export default ({THREE, mergeGeometries, paint, at, sph, cyl, rbox, sec, R, FLOOR, FULL}) => {
  const box = (x, y, z, w, h, d, c) => paint(at(new THREE.BoxGeometry(w, h, d), x, y, z), c), RED = '#f03e4d', GLASS = '#d8f2fa', INK = '#1c2730';
  const wheel = x => [paint(at(cyl(.065, .065, .05, 10), x, .065, .13, Math.PI / 2), INK), paint(at(cyl(.028, .028, .02, 6), x, .065, .162, Math.PI / 2), '#ffffff')];
  const figure = mergeGeometries([paint(at(rbox(.56, .32, .28, .06), 0, .22, 0), RED), box(-.09, .275, .141, .3, .12, .01, GLASS), box(.18, .21, .141, .1, .25, .01, '#20404a'), box(0, .11, .143, .54, .025, .01, '#ffffff'), ...wheel(-.16), ...wheel(.17),
    paint(at(sph(.09, 9, 7), -.09, .43, 0, 0, 0, 0, [1, 1.15, 1]), '#ffc61a'), ...[-.03, .03].map(q => paint(at(sph(.016, 5, 4), -.09 + q, .45, .085), INK))]);
  const low = mergeGeometries([box(0, .22, 0, .56, .34, .28, RED), box(-.09, .28, .143, .3, .13, .01, GLASS), box(-.09, .43, 0, .15, .16, .15, '#ffc61a')]);
  const sign = [paint(at(cyl(.014, .014, .5, 6), .4, FLOOR + .25, 1.74), '#8c979d'), paint(at(cyl(.09, .09, .025, 14), .4, FLOOR + .5, 1.75, Math.PI / 2), '#ffd23f'), paint(at(cyl(.05, .05, .03, 14), .4, FLOOR + .5, 1.755, Math.PI / 2), '#35a04a')];
  const decor = mergeGeometries([sec(1.45, R + .07, FULL, .08, FLOOR - .02, '#7b8a94', 0, 6), ...sign]);
  return {wall: '#a9dfe8', figure, low, decor, roof: at(figure.clone(), 0, 0, 0, 0, 0, 0, 7.6)};
};
