// The room of Orchard Jam in the skyline: every room is one bright colour and shows one fruit, cut open and as large as the room, with two small
// whole ones before it. All of it stands on the floor and leans on the wall, also seen from the side: round slices roll to and fro, halves rock on
// their foot. See AGENTS.md
export default ({THREE, mergeGeometries, paint, at, sph, cyl, sec, along, R, FULL, STEP}) => {
  const Y = .155, FOOT = .167, WALL = 1.565, D = .1, r = .275, LEAF = '#35a83a', STALK = '#7d5a2a', round = (n, f) => Array.from({length: n}, (_, i) => f(i * 2 * Math.PI / n, i));
  const merge = l => mergeGeometries(l.map(g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g }));
  const lat = (p, c, n = 14) => paint(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n), c), leaf = (x, y, z, turn, L = .5) => paint(at(sph(1, 7, 5), x + Math.sin(turn) * L * .5, y + Math.cos(turn) * L * .5, z, 0, 0, -turn, [L * .3, L * .55, L * .12]), LEAF);
  const disc = (q, z, c, n = 40) => paint(at(new THREE.CircleGeometry(q, n), 0, 0, z), c), seed = (x, y, z, a, c, s = .012) => paint(at(sph(s, 6, 5), x, y, z, 0, 0, a, [.75, 1.5, .4]), c), stalk = (x, y, h, q, lean = 0, c = STALK) => paint(at(cyl(q * .8, q, h, 6), x, y + h / 2, 0, 0, 0, lean), c);
  // round slices, their middle at 0, D deep behind it: back to the wall
  const rim = c => paint(at(cyl(r, r, D + .035, 40), 0, 0, (.035 - D) / 2, Math.PI / 2), c);
  const citrus = (peel, pith, meat, light, n) => merge([rim(peel), disc(r * .92, .037, pith), ...round(n, a => { const h = Math.PI / n * .86, on = (g, b, q, z) => at(g, Math.sin(a + b) * r * q, Math.cos(a + b) * r * q, z, 0, 0, -a);
    return [paint(on(new THREE.CircleGeometry(r * .76, 7, Math.PI / 2 - h, 2 * h), 0, .1, .04), meat), paint(on(new THREE.CircleGeometry(.007, 6).scale(1, 3.2, 1), 0, .5, .0425), light), paint(on(new THREE.CircleGeometry(.006, 6).scale(1, 2.6, 1), .13, .68, .0425), light)] }).flat(), disc(r * .09, .043, pith, 12)]);
  const melon = merge([rim('#1f8a3c'), disc(r * .93, .037, '#8fdc7a'), disc(r * .84, .039, '#fff3e0'), disc(r * .78, .041, '#ff4a5c'), ...round(7, a => seed(Math.sin(a) * r * .5, Math.cos(a) * r * .5, .044, -a, '#3a1418', .013))]);
  // halves: the right side of the outline, from below; cut from a sheet with soft edges
  const smooth = p => p.slice(0, -1).flatMap((b, i) => [0, .25, .5, .75].map(t => [0, 1].map(d => { const n = p.length - 1, a = p[i ? i - 1 : n - 1][d], c = p[i + 1][d], e = p[i + 2 > n ? 1 : i + 2][d]; return .5 * (2 * b[d] + (c - a) * t + (2 * a - 5 * b[d] + 4 * c - e) * t * t + (3 * b[d] - a - 3 * c + e) * t ** 3) })));
  const both = l => smooth([...l, ...l.slice(1, -1).reverse().map(([x, y]) => [-x, y]), l[0]]), cut = (o, s, z, d, c) => paint(new THREE.ExtrudeGeometry(new THREE.Shape(o.map(([x, y]) => new THREE.Vector2(x * s, y * s))), {depth: d, bevelEnabled: true, bevelThickness: .01, bevelSize: .008, bevelSegments: 2, curveSegments: 1}).translate(0, 0, z), c);
  const B = both([[0, -.25], [.09, -.2], [.19, -.03], [.215, .09], [.15, .17], [0, .18]]), P = both([[0, -.255], [.13, -.24], [.2, -.13], [.17, 0], [.1, .1], [.07, .18], [0, .215]]);
  const berry = merge([cut(B, 1, .01 - D, D + .01, '#ee1230'), cut(B, .86, .026, .004, '#ff6a72'), cut(B, .62, .032, .004, '#ff9a9c'), cut(B, .36, .038, .004, '#fff0ec'), ...[-1, 1].flatMap(q => [[.165, .06, .2], [.135, -.05, .4], [.085, -.135, .5]].map(([x, y, a]) => seed(q * x, y, .042, -q * a, '#ffe08a', .0096))), ...[-1.9, -1.2, -.4, .4, 1.2, 1.9].map(a => leaf(0, .17, .01, a, .13)), stalk(0, .18, .07, .012, 0, '#5f8a2e')]);
  const pear = merge([cut(P, 1, .01 - D, D + .01, '#74c91c'), cut(P, .88, .026, .004, '#fbf6cf'), cut(P, .36, .036, .003, '#efe3a0').translate(0, -.06, 0), ...[-1, 1].map(q => seed(q * .02, -.085, .05, -q * .25, '#5a3418')), stalk(0, .21, .05, .011), leaf(0, .222, 0, 1.2, .1)]);
  // the whole fruits, their middle at 0, about 2 high
  const WHOLE = {
    orange: () => [paint(sph(.9, 16, 12), '#ff8a10'), paint(at(cyl(.1, .14, .08, 6), 0, .9, 0), '#4f8f2c'), leaf(.05, .88, .1, 1, .6)],
    strawberry: () => [lat([[0, -.95], [.2, -.86], [.46, -.55], [.7, -.08], [.76, .22], [.62, .5], [.3, .6], [0, .6]], '#f2122e'), ...[[-.32, .22], [.05, .26], [.4, .2], [-.46, -.06], [-.14, -.08], [.22, -.08], [.5, -.04], [-.24, -.4], [.08, -.38], [.32, -.42]].map(([x, y]) => { const q = y > .1 ? .75 : y > -.2 ? .69 : .52; return paint(at(sph(.055, 5, 4), x, y, Math.sqrt(q * q - x * x), 0, Math.asin(x / q), 0, [.8, 1.4, .5]), '#ffdc6a') }),
      ...round(7, a => paint(at(sph(1, 5, 4), Math.sin(a) * .33, .6, Math.cos(a) * .33, .25 * Math.cos(a), a, 0, [.14, .06, .34]), LEAF)), stalk(0, .6, .3, .06, -.2)],
    lemon: () => [at(lat([[0, -1.02], [.13, -.96], [.22, -.84], [.55, -.6], [.74, -.26], [.76, 0], [.7, .32], [.48, .66], [.2, .86], [.12, .98], [0, 1]], '#ffd60a'), 0, -.04, 0, 0, 0, -.8), leaf(.66, .56, 0, .3)],
    pear: () => [lat([[0, -.9], [.42, -.92], [.72, -.72], [.82, -.4], [.74, -.08], [.52, .26], [.4, .54], [.28, .74], [0, .8]], '#74c91c'), stalk(0, .74, .32, .06, -.2), leaf(.06, .84, 0, 1.1)],
    melon: () => { const g = sph(.95, 20, 12).toNonIndexed(), n = g.attributes.position.count, k = new Float32Array(n * 3), c = ['#2f9e48', '#17692e'].map(x => new THREE.Color(x)), p = g.attributes.position; g.deleteAttribute('uv');
      for (let i = 0; i < n; i += 3) { const a = Math.atan2(p.getX(i) + p.getX(i + 1) + p.getX(i + 2), p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)), s = c[Math.floor((a + Math.PI) / Math.PI * 10) % 2]; for (let j = 0; j < 3; j++) s.toArray(k, (i + j) * 3) } g.setAttribute('color', new THREE.BufferAttribute(k, 3)); return [g, stalk(0, .92, .22, .06, -.3)] },
  };
  const whole = (f, s, x, z) => along(at(merge(WHOLE[f]()), 0, Y + .012 + s * .95, z, 0, 0, 0, s), x / z / STEP);
  // what is cut, does it roll, wall, floor, what lies before it. Five, so that the rooms above each other differ
  const K = [[citrus('#ff7a00', '#fff0d0', '#ff8a14', '#ffc070', 9), 1, '#ffcf5a', '#f09030', 'orange'], [berry, 0, '#ffa0b8', '#ef6a80', 'strawberry'], [citrus('#ffc800', '#fffbe0', '#ffdf30', '#fff6a8', 8), 1, '#8fe8ff', '#4fb8d0', 'lemon'], [pear, 0, '#c6f57c', '#7cc050', 'pear'], [melon, 1, '#7cf0c0', '#3fae88', 'melon']];
  const row = K.map(([, , wall, floor, f]) => ({whole: true, figure: merge([sec(1.515, 1.565, FULL, .57, .156, wall, 0, 5), sec(1.52, R - .03, FULL, .012, .156, floor, 0, 5), whole(f, .062, -.33, 1.86), whole(f, .05, .345, 1.87)])}));
  // the halves turn around their foot, the round ones around their middle
  const alive = K.map(([shape, rolls], n) => { const g = shape.clone(); g.computeBoundingBox(); const foot = -g.boundingBox.min.y; if (!rolls) g.translate(0, foot, 0);
    return {shape: g, most: 1, cast: true, draw: ({put, t, q, k, w}) => { if (k % 5 !== n) return;
      // w: how wide the tower is here. A slice grows no wider than 1, so its place follows from its size: foot on the floor, back in the wall
      const s = Math.min(1, w), z = WALL + (D * s - .008) / w, x = .1 * Math.sin(t * .7 + q);
      if (rolls) put(x * s / w / z / STEP, FOOT + r * s, z, -x / r, '#fff', s); else put(0, FOOT, z, .07 * Math.sin(t * 1.4 + q), '#fff', s) }} });
  const big = (g, s, x, y, z, rz = 0) => at(g.clone(), x, y, z, 0, 0, rz, s);
  return {wall: '#fff0d2', solo: row[0], row, any: true, alive, decor: sec(1.45, R - .02, FULL, .03, .125, '#fff0d2', 0, 6),
    roof: merge([big(K[0][0], 5.6, 0, 1.6, 0), big(berry, 4, -1.35, 1.05, .45, .12), big(melon, 3.6, 1.35, 1, .5)])};
};
