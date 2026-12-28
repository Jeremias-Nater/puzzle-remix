// The room in Puzzle Remix's skyline: a pig between cubes, and pigs in other colours before it when several levels are in a row. Gets the building tools (TOOLS in skyline/rooms.js).
export default ({THREE, at, paint, sph, cyl, rbox, sec, mergeGeometries, R, FLOOR, FULL}) => {
  const box = (w, h, d, x, y, z, c, rx = 0) => paint(at(new THREE.BoxGeometry(w, h, d), x, y, z, rx), c), INK = '#2a2238';
  const pig = (P, D, L) => ({figure: mergeGeometries([
    paint(at(rbox(.42, .34, .4, .1), 0, .25, 0), P), ...[-1, 1].flatMap(q => [box(.1, .1, .1, q * .12, .05, .11, D), box(.1, .1, .1, q * .12, .05, -.11, D), box(.1, .13, .05, q * .13, .45, .1, P, -.2), box(.055, .08, .02, q * .13, .45, .13, L, -.2),
      paint(at(sph(.032, 6, 5), q * .12, .32, .2), INK), box(.02, .035, .01, q * .035, .23, .285, INK)]),
    paint(at(cyl(.09, .1, .09, 10), 0, .23, .24, Math.PI / 2), L)]),
    low: mergeGeometries([box(.42, .36, .4, 0, .25, 0, P), box(.18, .15, .1, 0, .23, .24, L), box(.3, .1, .05, 0, .46, .1, P)])});
  const cube = (x, y, z, c) => paint(at(new THREE.BoxGeometry(.105, .105, .105), x, y, z, 0, x / R), c), rows = ['ryyr', 'yjjy', 'ryyr'], C = {r: '#ea2f3d', y: '#ffd326', j: '#58c7f7'}, wall = [];
  rows.forEach((s, j) => { for (const q of [-1, 1]) for (let i = 0; i < 2; i++) wall.push(cube(q * (.33 + i * .11), .3 + (2 - j) * .11, 1.62, C[s[i]])) });
  return {
    wall: '#7a70c4', ...pig('#ff5fae', '#d63c8b', '#ffc1de'), row: [pig('#58c7f7', '#2b93cf', '#c4ecff'), pig('#ffd326', '#dd9f10', '#fff0a8'), pig('#6fd35a', '#3f9f35', '#cdf5c0')],
    decor: mergeGeometries([sec(1.45, R + .3, FULL, .09, FLOOR - .03, '#3f3a68', 0, 6), sec(R + .26, R + .33, FULL, .13, FLOOR - .04, '#a6b4e8', 0, 6), sec(1.5, 1.56, FULL, .13, FLOOR - .03, '#a6b4e8', 0, 6), ...wall]),
  };
};
