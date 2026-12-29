// The room of Hexa Hive in the skyline: a bee on a stack of hexagon tiles, honeycomb on the wall. See AGENTS.md, "A room in the skyline".
export default ({THREE, mergeGeometries, paint, at, sph, cyl, tor, sec, along, R, FLOOR, FULL}) => {
  const TILES = ['#2e8df2', '#f0424c', '#9152e6'], INK = '#4a240a', YELLOW = '#ffcf2e';
  const hex = (r, h, y, c) => paint(at(cyl(r, r, h, 6), 0, y + h / 2, 0), c);
  // a bee that looks forward, standing on y = 0, about .24 high
  const bee = (n = 1) => [
    paint(at(sph(.105, 12 * n, 9 * n), 0, .1, 0, 0, 0, 0, [1.12, .95, 1]), YELLOW),
    ...[-.058, .058].map(x => paint(at(sph(.1, 14 * n, 9 * n), x, .1, 0, 0, 0, 0, [.13, .93, .98]), INK)), // stripes, as on the cover
    ...[-1, 1].map(q => paint(at(sph(.0155, 7, 6), q * .024, .118, .101), INK)), paint(at(new THREE.TorusGeometry(.018, .005, 5, 9, Math.PI), 0, .09, .104, 0, 0, Math.PI), INK),
    ...[-1, 1].map(q => paint(at(sph(.07, 7, 5), q * .075, .215, -.02, .2, 0, -q * .55, [.62, 1, .3]), '#ffffff'))];
  const lift = (list, y, s = 1) => list.map(g => at(g, 0, y, 0, 0, 0, 0, s));
  // cells on the back wall: middle of the wall at (0, y, 1.5)
  const cell = (x, y, c) => { const a = x / 1.52; return paint(at(cyl(.088, .088, .05, 6), Math.sin(a) * 1.53, y, Math.cos(a) * 1.53, Math.PI / 2, a, 0), c) };
  const comb = []; for (let row = 0; row < 3; row++) for (let i = -2; i <= 2; i++) { const x = (i + (row % 2 ? .5 : 0)) * .165; if (Math.abs(x) < .32) comb.push(cell(x, .3 + row * .143, ['#f7a81b', '#ffc93c', '#e8920c'][(i + row * 2 + 6) % 3])) }
  // the roof: a beehive of straw rings with a door and a big bee on top
  const ring = [[1.45, .3], [1.5, .75], [1.4, 1.2], [1.2, 1.62], [.9, 2], [.5, 2.28]];
  // several levels in a row: stacks of hexagon tiles side by side through all rooms, low and high like hills, and the bee sits at their end
  const TWO = [['#1f9d4d', '#9152e6'], ['#c22f45', '#ff7fc0'], ['#6a35b8', '#2e8df2'], ['#d97b16', '#ffc93c']], Y = .155, Z = R - .175, tall = u => Math.round(4.2 - 2.2 * Math.cos(u * Math.PI * 2));
  const pile = (u, n, r, z, [a, b]) => along(at(mergeGeometries([...Array.from({length: n}, (_, i) => hex(r, .05, i * .055, i < n / 3 ? a : b)), paint(at(cyl(r * .62, r * .62, .006, 6), 0, n * .055 - .003, 0), '#' + new THREE.Color(b).lerp(new THREE.Color('#fff'), .3).getHexString())]), 0, Y, z), u);
  const hills = to => [-.375, -.125, .125, .375].flatMap((u, i) => u < to ? [pile(u, tall(u), .112, Z, TWO[i]), ...(i === 3 ? [] : [pile(u + .125, tall(u + .125) + 2, .1, Z - .17, TWO[(i + 2) % 4])])] : []);
  const row = [0, 1, 2].map(i => ({whole: true, figure: mergeGeometries([...hills(1)])}));
  const last = {whole: true, figure: mergeGeometries([...hills(-.1), pile(.14, 4, .17, Z - .03, TWO[2])])}, S = 1.76;
  const solo = {whole: true, figure: mergeGeometries(TILES.map((c, i) => at(hex(.215, .062, i * .068, c), 0, Y, S, 0, 0, 0, .93)))};
  // the bees hover a little above their stacks (`alive`): one at the end of a run and one in every third room
  const draw = ({put, t, q, l, e, k}) => { if (q !== e && k % 3 !== 1) return; const x = t * 1.9 + q * 2.4, up = .017 + .014 * Math.sin(x), turn = .09 * Math.sin(x * .63), du = .018 * Math.sin(x * .41);
    if (l === e) put(du, Y + .186 + up, S, turn, '#fff', 1.07); else if (q === e) put(.14 + du, Y + .22 + up, Z - .03, turn, '#fff', 1.15); else put(-.125 + du, Y + tall(-.125) * .055 + up, Z, turn, '#fff', .75) };
  return {
    solo, row, last, alive: {shape: mergeGeometries(bee()), most: 1, cast: true, draw}, wall: '#ffe3a0',
    figure: mergeGeometries([...TILES.map((c, i) => hex(.215, .062, i * .068, c)), ...lift(bee(), .2, 1.15)]),
    decor: mergeGeometries([sec(1.45, R - .02, FULL, .03, .125, '#f5b944', 0, 6), ...comb]),
    roof: mergeGeometries([paint(at(cyl(1.6, 1.7, .16, 6), 0, .08, 0), '#b5651d'), paint(at(sph(1.35, 20, 12), 0, .9, 0, 0, 0, 0, [1, 1.08, 1]), '#f0a01e'),
      ...ring.map(([r, y], i) => paint(at(tor(r - .12, .25, 8, 26), 0, y, 0, Math.PI / 2), i % 2 ? '#ffc93c' : '#f7a81b')),
      paint(at(cyl(.42, .42, .2, 18), 0, .62, 1.58, Math.PI / 2), INK), ...lift(bee(2), 2.35, 6.4)]),
  };
};
