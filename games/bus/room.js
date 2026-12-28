// The room of All Aboard in the skyline: a passenger looking out of a little bus. The tools come from skyline/rooms.js.
export default ({THREE, mergeGeometries, paint, at, sph, cyl, rbox, sec, loft, hang, along, R, FLOOR, FULL}) => {
  const box = (x, y, z, w, h, d, c) => paint(at(new THREE.BoxGeometry(w, h, d), x, y, z), c), RED = '#f03e4d', GLASS = '#d8f2fa', INK = '#1c2730';
  const wheel = x => [paint(at(cyl(.065, .065, .05, 10), x, .065, .13, Math.PI / 2), INK), paint(at(cyl(.028, .028, .02, 6), x, .065, .162, Math.PI / 2), '#ffffff')];
  const figure = mergeGeometries([paint(at(rbox(.56, .32, .28, .06), 0, .22, 0), RED), box(-.09, .275, .141, .3, .12, .01, GLASS), box(.18, .21, .141, .1, .25, .01, '#20404a'), box(0, .11, .143, .54, .025, .01, '#ffffff'), ...wheel(-.16), ...wheel(.17),
    paint(at(sph(.09, 9, 7), -.09, .43, 0, 0, 0, 0, [1, 1.15, 1]), '#ffc61a'), ...[-.03, .03].map(q => paint(at(sph(.016, 5, 4), -.09 + q, .45, .085), INK))]);
  const low = mergeGeometries([box(0, .22, 0, .56, .34, .28, RED), box(-.09, .28, .143, .3, .13, .01, GLASS), box(-.09, .43, 0, .15, .16, .15, '#ffc61a')]);
  const sign = [paint(at(cyl(.014, .014, .5, 6), .4, FLOOR + .25, 1.74), '#8c979d'), paint(at(cyl(.09, .09, .025, 14), .4, FLOOR + .5, 1.75, Math.PI / 2), '#ffd23f'), paint(at(cyl(.05, .05, .03, 14), .4, FLOOR + .5, 1.755, Math.PI / 2), '#35a04a')];
  const town = [[-.42, .16, .3], [-.27, .13, .42], [-.13, .14, .26], [.02, .15, .36], [.17, .13, .24], [.3, .13, .44], [.43, .14, .3]].map(([x, w, h], i) => paint(hang(new THREE.BoxGeometry(w, h, .02), x, .17 + h / 2), i % 2 ? '#86c3d2' : '#97d0dc'));
  const bench = [paint(at(new THREE.BoxGeometry(.24, .025, .09), -.3, .3, 1.68), '#c98a4d'), paint(at(new THREE.BoxGeometry(.24, .07, .02), -.3, .39, 1.64), '#c98a4d'), ...[-.39, -.21].map(x => paint(at(new THREE.BoxGeometry(.02, .12, .08), x, .24, 1.68), INK))];
  const decor = mergeGeometries([sec(1.45, R + .07, FULL, .08, FLOOR - .02, '#7b8a94', 0, 6), ...town, ...bench, ...sign]);
  // several levels in a row: one long bus through all rooms, a passenger at every window, the driver in front
  const Y = FLOOR + .06, Z = R - .13, car = (to, simple) => loft(u => { const k = to < .5 ? Math.sqrt(Math.min(1, Math.max(.05, (to - u) / .07))) : 1; return [Z, Y + .27, .135, .2 * (.7 + .3 * k), .3] }, {to, c: RED, n: simple ? 3 : 14, m: simple ? 8 : 20});
  const pane = (u, half, h, y, c, out = 0) => along(sec(Z + .1, Z + .139 + out, half, h, y, c, 0, 3), u), SKIN = ['#ffc61a', '#58c7f7', '#ff8ad0', '#6fd35a'];
  const rider = (u, c) => [along(at(paint(sph(.062, 9, 7), c), 0, Y + .325, Z + .125, 0, 0, 0, [1, 1.1, .5]), u), ...[-.02, .02].map(q => along(at(paint(sph(.011, 5, 4), INK), q, Y + .335, Z + .157), u))];
  const wheels = u => [along(at(paint(cyl(.07, .07, .06, 14), INK), 0, Y + .07, Z + .13, Math.PI / 2), u), along(at(paint(cyl(.032, .032, .065, 8), '#ffffff'), 0, Y + .07, Z + .132, Math.PI / 2), u)];
  const fold = [-.485, -.455, .455, .485].map(u => pane(u, .005, .4, Y + .07, '#20404a', .012));
  const coach = i => ({whole: true, figure: mergeGeometries([car(.5), ...[-.31, -.1, .11, .32].flatMap((u, j) => [pane(u, .047, .15, Y + .24, GLASS), ...((i + j) % 4 === 3 ? [] : rider(u, SKIN[(i * 3 + j) % 4]))]), pane(0, .225, .022, Y + .17, '#ffffff', .004), ...wheels(-.25), ...wheels(.25), ...fold]), low: mergeGeometries([car(.5, true), pane(0, .22, .15, Y + .24, GLASS, .01)])});
  const last = {whole: true, figure: mergeGeometries([car(.3), ...[-.31, -.12].flatMap((u, j) => [pane(u, .047, .15, Y + .24, GLASS), ...rider(u, SKIN[j * 2 + 1])]), pane(.04, .035, .29, Y + .1, '#20404a'), pane(.2, .04, .16, Y + .23, GLASS), ...rider(.2, SKIN[0]), pane(-.21, .11, .022, Y + .17, '#ffffff', .004), along(at(paint(sph(.03, 7, 5), '#fff2a8'), 0, Y + .15, Z + .125), .26), ...wheels(-.27), ...wheels(.17), ...fold.slice(0, 2).map(g => g.clone())]), low: mergeGeometries([car(.3, true), pane(-.05, .2, .15, Y + .24, GLASS, .01)])};
  return {row: [0, 1, 2, 3].map(coach), last, wall: '#a9dfe8', figure, low, decor, roof: at(figure.clone(), 0, 0, 0, 0, 0, 0, 7.6)};
};
