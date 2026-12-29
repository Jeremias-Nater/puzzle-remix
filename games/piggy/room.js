// The room in Puzzle Remix's skyline: the picture of the level and a pig, and pigs in other colours before it when several levels are in a row. Gets the building tools (TOOLS in skyline/rooms.js).
import {COLORS} from './js/colors.js';
export default ({THREE, at, paint, sph, cyl, rbox, sec, mergeGeometries, R, FLOOR, FULL}) => {
  const box = (w, h, d, x, y, z, c, rx = 0) => paint(at(new THREE.BoxGeometry(w, h, d), x, y, z, rx), c), INK = '#2a2238';
  const pig = (P, D, L) => ({figure: mergeGeometries([
    paint(at(rbox(.42, .34, .4, .1), 0, .25, 0), P), ...[-1, 1].flatMap(q => [box(.1, .1, .1, q * .12, .05, .11, D), box(.1, .1, .1, q * .12, .05, -.11, D), box(.1, .13, .05, q * .13, .45, .1, P, -.2), box(.055, .08, .02, q * .13, .45, .13, L, -.2),
      paint(at(sph(.032, 6, 5), q * .12, .32, .2), INK), box(.02, .035, .01, q * .035, .23, .285, INK)]),
    paint(at(cyl(.09, .1, .09, 10), 0, .23, .24, Math.PI / 2), L)]),
    low: mergeGeometries([box(.42, .36, .4, 0, .25, 0, P), box(.18, .15, .1, 0, .23, .24, L), box(.3, .1, .05, 0, .46, .1, P)])});
  return {
    wall: '#7a70c4', ...pig('#ff5fae', '#d63c8b', '#ffc1de'), row: [pig('#58c7f7', '#2b93cf', '#c4ecff'), pig('#ffd326', '#dd9f10', '#fff0a8'), pig('#6fd35a', '#3f9f35', '#cdf5c0')],
    // a small gallery: a light wall that stands further forward, a wooden floor and a lamp over the picture
    decor: mergeGeometries([sec(1.5, 1.685, FULL, .62, .13, '#f1ecff', 0, 6), sec(1.5, 1.7, FULL, .035, .155, '#b9a8e0', 0, 6), sec(1.45, R - .02, FULL, .03, .125, '#c98f58', 0, 6), ...[1.76, 1.83, 1.9].map(r => sec(r, r + .008, FULL, .0315, .125, '#a87040', 0, 6)),
      box(.012, .012, .1, 0, .715, 1.735, '#d9a441'), paint(at(cyl(.017, .017, .2, 8), 0, .708, 1.785, 0, 0, Math.PI / 2), '#e3ad45')]), lowDecor: '#c98f58',
    pictures: async challenge => (await (await fetch(new URL(challenge ? 'challenge.txt' : 'levels.txt', import.meta.url))).text()).trim().split('\n').map(l => { const [w, cells] = l.split(' '); return {w: +w, cells, colors: COLORS} }),
  };
};
