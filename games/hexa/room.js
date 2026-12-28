// The room of Hexa Hive in the skyline: a bee on a stack of hexagon tiles, honeycomb on the wall. See AGENTS.md, "A room in the skyline".
export default ({THREE, mergeGeometries, paint, at, sph, cyl, tor, sec, R, FLOOR, FULL}) => {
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
  // several levels in a row: stacks of different heights, and the bee sits on the last one
  const COLOURS = ['#2e8df2', '#f0424c', '#9152e6', '#16994a', '#ff86c6', '#1cc8c8'], stack = (from, n) => Array.from({length: n}, (_, i) => hex(.215, .062, i * .068, COLOURS[(from + (i >> 1)) % 6]));
  const row = [[0, 4], [3, 6], [1, 3], [4, 7], [2, 5]].map(([from, n]) => ({figure: mergeGeometries(stack(from, n)), low: mergeGeometries([hex(.215, n * .034, 0, COLOURS[from]), hex(.215, n * .034, n * .034, COLOURS[(from + (n - 1 >> 1)) % 6])])}));
  return {
    row, wall: '#ffe3a0',
    figure: mergeGeometries([...TILES.map((c, i) => hex(.215, .062, i * .068, c)), ...lift(bee(), .2, 1.15)]),
    low: mergeGeometries([hex(.215, .2, 0, TILES[1]), paint(at(sph(.13, 5, 4), 0, .31, 0), YELLOW)]),
    decor: mergeGeometries([sec(1.45, R + .07, FULL, .08, FLOOR - .02, '#f5b944', 0, 6), ...comb]),
    roof: mergeGeometries([paint(at(cyl(1.6, 1.7, .16, 6), 0, .08, 0), '#b5651d'), paint(at(sph(1.35, 20, 12), 0, .9, 0, 0, 0, 0, [1, 1.08, 1]), '#f0a01e'),
      ...ring.map(([r, y], i) => paint(at(tor(r - .12, .25, 8, 26), 0, y, 0, Math.PI / 2), i % 2 ? '#ffc93c' : '#f7a81b')),
      paint(at(cyl(.42, .42, .2, 18), 0, .62, 1.58, Math.PI / 2), INK), ...lift(bee(2), 2.35, 6.4)]),
  };
};
