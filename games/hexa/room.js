// The room of Hexa Hive in the skyline: a bee on a stack of hexagon tiles, honeycomb on the wall. See AGENTS.md, "A room in the skyline".
export default ({THREE, mergeGeometries, paint, at, sph, cyl, tor, sec, along, R, FLOOR, FULL}) => {
  const TILES = ['#2e8df2', '#f0424c', '#9152e6'], INK = '#4a240a', YELLOW = '#ffcf2e';
  const hex = (r, h, y, c) => paint(at(cyl(r, r, h, 6), 0, y + h / 2, 0), c);
  // a bee that looks forward, standing on y = 0, about .24 high
  const bee = (n = 1) => [
    paint(at(sph(.105, 10 * n, 7 * n), 0, .1, 0, 0, 0, 0, [1.1, .92, 1.15]), YELLOW),
    ...[-.045, .03].map(z => paint(at(new THREE.CylinderGeometry(.112, .112, .03, 12 * n, 1, true), 0, .1, z - .02, Math.PI / 2, 0, 0, [1.05, 1, .9]), INK)),
    ...[-1, 1].map(q => paint(at(sph(.02, 6, 5), q * .042, .125, .108), INK)),
    ...[-1, 1].map(q => paint(at(sph(.07, 7, 5), q * .075, .215, -.02, .2, 0, -q * .55, [.62, 1, .3]), '#ffffff'))];
  const lift = (list, y, s = 1) => list.map(g => at(g, 0, y, 0, 0, 0, 0, s));
  // cells on the back wall: middle of the wall at (0, y, 1.5)
  const cell = (x, y, c) => { const a = x / 1.52; return paint(at(cyl(.088, .088, .05, 6), Math.sin(a) * 1.53, y, Math.cos(a) * 1.53, Math.PI / 2, a, 0), c) };
  const comb = []; for (let row = 0; row < 3; row++) for (let i = -2; i <= 2; i++) { const x = (i + (row % 2 ? .5 : 0)) * .165; if (Math.abs(x) < .37) comb.push(cell(x, .3 + row * .143, ['#f7a81b', '#ffc93c', '#e8920c'][(i + row * 2 + 6) % 3])) }
  // the roof: a beehive of straw rings with a door and a big bee on top
  const ring = [[1.45, .3], [1.5, .75], [1.4, 1.2], [1.2, 1.62], [.9, 2], [.5, 2.28]];
  // several levels in a row: hills of hexagon tiles that go up and down through all rooms, and the bee sits at their end
  const COLOURS = ['#2e8df2', '#1cc8c8', '#16b45a', '#ffc93c', '#ff8a3d', '#f0424c', '#9152e6'], Y = FLOOR + .06, tall = u => Math.round(4 - 2.4 * Math.cos(u * Math.PI * 2));
  const pile = (u, n, r, z, simple) => along(at(mergeGeometries(simple ? [hex(r, n * .058, 0, COLOURS[n - 1])] : Array.from({length: n}, (_, i) => hex(r, .053, i * .058, COLOURS[i]))), 0, Y, z), u);
  const hills = (to, simple) => [-.375, -.125, .125, .375].filter(u => u < to).flatMap(u => [pile(u, tall(u), .128, R - .11, simple), ...(simple ? [] : [pile(u + .125, Math.min(7, tall(u + .125) + 1), .118, R - .33)])]);
  const guest = u => lift(bee(), Y + tall(u) * .058, .8).map(g => along(g.translate(0, 0, R - .11), u));
  const row = [0, 1, 2].map(i => ({whole: true, figure: mergeGeometries([...hills(1), ...(i === 1 ? guest(-.125) : [])]), low: mergeGeometries(hills(1, true))}));
  const end = simple => mergeGeometries([...hills(-.2, simple), ...(simple ? [pile(.08, 4, .19, R - .16, true), along(at(paint(sph(.12, 5, 4), YELLOW), 0, Y + .33, R - .16), .08)] : [pile(.08, 4, .2, R - .17), ...lift(bee(), Y + .232, 1.1).map(g => along(g.translate(0, 0, R - .17), .08))])]);
  const last = {whole: true, figure: end(), low: end(true)};
  return {
    row, last, wall: '#ffe3a0',
    figure: mergeGeometries([...TILES.map((c, i) => hex(.215, .062, i * .068, c)), ...lift(bee(), .2, 1.15)]),
    low: mergeGeometries([hex(.215, .2, 0, TILES[1]), paint(at(sph(.13, 5, 4), 0, .31, 0), YELLOW)]),
    decor: mergeGeometries([sec(1.45, R + .07, FULL, .08, FLOOR - .02, '#f5b944', 0, 6), ...comb]),
    roof: mergeGeometries([paint(at(cyl(1.6, 1.7, .16, 6), 0, .08, 0), '#b5651d'), paint(at(sph(1.35, 20, 12), 0, .9, 0, 0, 0, 0, [1, 1.08, 1]), '#f0a01e'),
      ...ring.map(([r, y], i) => paint(at(tor(r - .12, .25, 8, 26), 0, y, 0, Math.PI / 2), i % 2 ? '#ffc93c' : '#f7a81b')),
      paint(at(cyl(.42, .42, .2, 18), 0, .62, 1.58, Math.PI / 2), INK), ...lift(bee(2), 2.35, 6.4)]),
  };
};
