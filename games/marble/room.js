// The room of Marble Run in the skyline: a box of marbles on a little slide. The tools come from skyline/rooms.js.
export default ({THREE, mergeGeometries, paint, at, sph, cyl, rbox, sec, R, FLOOR, FULL}) => {
  const box = (x, y, z, w, h, d, c, rx = 0) => paint(at(new THREE.BoxGeometry(w, h, d), x, y, z, rx), c), COL = ['#ee2b3b', '#ffd21c', '#2a5cf0', '#2fae3e', '#ff8a12'];
  const make = k => { const c = i => COL[(i + k) % 5]; return {
    figure: mergeGeometries([box(0, .06, 0, .56, .12, .34, '#e0b274'), box(0, .2, -.1, .52, .3, .06, c(0)), box(-.24, .19, .02, .05, .24, .24, c(0)), box(.24, .19, .02, .05, .24, .24, c(0)), box(0, .15, .14, .52, .1, .04, c(0)),
      ...[-1, 0, 1].map(x => paint(at(sph(.082, 8, 6), x * .145, .22, .04), c(2 + x))), ...[-1, 1].map(x => paint(at(sph(.082, 8, 6), x * .076, .355, 0), c(x < 0 ? 4 : 2)))]),
    low: mergeGeometries([box(0, .06, 0, .56, .12, .34, '#e0b274'), box(0, .2, 0, .52, .2, .28, c(0)), box(0, .34, 0, .3, .12, .16, c(1))])} };
  const {figure, low} = make(0);
  return {wall: '#9edcd2', figure, low, row: [make(1), make(2), make(3)], decor: mergeGeometries([sec(1.45, R + .07, FULL, .08, FLOOR - .02, '#c98f5a', 0, 6)]), roof: at(figure.clone(), 0, 0, 0, 0, 0, 0, 7.4)};
};
