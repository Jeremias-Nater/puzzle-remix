// Shapes, built in code. A vertex has 10 numbers: position, normal (its length is how much light gets there), colour, and how much of
// the colour comes from the instance (-1: the belt, then the colour holds how far along and how far across it is).
const push = (o, p, n, c, a, ao = 1) => { const l = Math.hypot(...n) || 1; o.v.push(...p, n[0] / l * ao, n[1] / l * ao, n[2] / l * ao, ...c, a); return o.v.length / 10 - 1 };
export const shape = () => ({v: [], i: []});
const grid = (o, nu, nv, f) => { const s = []; for (let u = 0; u <= nu; u++) for (let v = 0; v <= nv; v++) s.push(f(u / nu, v / nv)); for (let u = 0; u < nu; u++) for (let v = 0; v < nv; v++) { const a = s[u * (nv + 1) + v], b = s[u * (nv + 1) + v + 1], c = s[(u + 1) * (nv + 1) + v], d = s[(u + 1) * (nv + 1) + v + 1]; o.i.push(a, b, c, b, d, c) } };
export function ball(o, [x, y, z], [a, b, c], col = [1, 1, 1], tint = 1, turn = 0, nu = 14, nv = 9) {
  const s = Math.sin(turn), k = Math.cos(turn), rot = (p, q) => [p * k - q * s, p * s + q * k]; // turned around z
  grid(o, nu, nv, (u, v) => { const t = u * Math.PI * 2, f = v * Math.PI, d = [Math.cos(t) * Math.sin(f), Math.cos(f), Math.sin(t) * Math.sin(f)], [px, py] = rot(d[0] * a, d[1] * b), [nx, ny] = rot(d[0] / a, d[1] / b), wy = y + py; return push(o, [x + px, wy, z + d[2] * c], [nx, ny, d[2] / c], col, tint, Math.min(1, .62 + wy * .75)) });
  return o;
}
// a cube from y 0 to 1 with round edges; the bottom is left out
export function cube(r = .25, n = 5, back = true) {
  const o = shape(), h = .5 - r;
  for (const [N, U, V] of [[[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]]].filter(f => back || f[0][2] >= 0)) // back: also the side that the camera never sees unless the cube turns
    grid(o, n, n, (u, v) => {
      const t = x => { const k = [-.5, -.5 + r * .45, -h, h, .5 - r * .45, .5]; return n === 5 ? k[Math.round(x * 5)] : x - .5 }, p = [0, 1, 2].map(k => N[k] * .5 + U[k] * t(u) + V[k] * t(v)), q = p.map(x => Math.max(-h, Math.min(h, x))), d = p.map((x, k) => x - q[k]), l = Math.hypot(...d) || 1, w = q.map((x, k) => x + d[k] / l * r);
      return push(o, [w[0], w[1] + .5, w[2]], d, [1, 1, 1], 1, N[1] ? 1 : .45 + .55 * (w[1] + .5));
    });
  return o;
}
// a flat plate with round corners and a soft edge, its top at y = height
export function slab(w, d, r, height, edge, seg = 7) {
  const o = shape(), ring = (inset, y, n) => { const s = []; for (let c = 0; c < 4; c++) for (let k = 0; k <= seg; k++) { const a = (c + k / seg) * Math.PI / 2, x = Math.cos(a), z = Math.sin(a), R = r - inset; s.push(push(o, [(c === 0 || c === 3 ? 1 : -1) * (w / 2 - r) + x * R, y, (c < 2 ? 1 : -1) * (d / 2 - r) + z * R], [x * n[0], n[1], z * n[0]], [1, 1, 1], 1)) } return s };
  const rows = [ring(0, 0, [1, 0]), ring(0, height - edge, [1, 0]), ring(edge * .3, height - edge * .3, [1, 1]), ring(edge, height, [0, 1])], n = rows[0].length;
  for (let k = 0; k < 3; k++) for (let j = 0; j < n; j++) { const a = rows[k][j], b = rows[k][(j + 1) % n], c = rows[k + 1][j], e = rows[k + 1][(j + 1) % n]; o.i.push(a, c, b, b, c, e) }
  const m = push(o, [0, height, 0], [0, 1, 0], [1, 1, 1], 1); for (let j = 0; j < n; j++) o.i.push(m, rows[3][(j + 1) % n], rows[3][j]);
  return o;
}
// the conveyor: a profile led around the picture. at(s) gives [x, z, nx, nz] (n points outwards)
export function belt(at, len, half) {
  const o = shape(), R = [1, 1, 1], D = [0, 0, 0], steps = Math.max(90, Math.round(len * 4)), rim = .24;
  const P = [ // across, height, normal across, normal up, colour (none: the moving belt)
    [-half - rim, 0, -1, 0, D], [-half - rim, .36, -1, .2, R], [-half - rim * .75, .48, -.6, 1, R], [-half - rim * .25, .48, .6, 1, R], [-half, .3, 1, .3, R], [-half, .2, 1, 0, D], [-half, .2, 0, 1, null], [half, .2, 0, 1, null], [half, .2, -1, 0, D], [half, .3, -1, .3, R], [half + rim * .25, .48, -.6, 1, R], [half + rim * .75, .48, .6, 1, R], [half + rim, .36, 1, .2, R], [half + rim, 0, 1, 0, D]];
  const rows = Array.from({length: steps + 1}, (_, k) => { const s = k / steps * len, [x, z, nx, nz] = at(s); return P.map(([d, y, a, b, c]) => push(o, [x + nx * d, y, z + nz * d], [nx * a, b, nz * a], c || [s, d / half, 0], c ? (c === R ? 1 : .7) : -1)) });
  for (let k = 0; k < steps; k++) for (let j = 0; j < P.length - 1; j++) { const a = rows[k][j], b = rows[k][j + 1], c = rows[k + 1][j], d = rows[k + 1][j + 1]; o.i.push(a, c, b, b, c, d) }
  return o;
}
// a block with round edges of radius r; half its size in a, b, c
function block(o, [x, y, z], [a, b, c], r, col = [1, 1, 1], tint = 1, turn = 0, nu = 24, nv = 15) {
  const s = Math.sin(turn), k = Math.cos(turn), g = v => Math.sign(v) || 1;
  grid(o, nu, nv, (u, v) => { const t = (u + .5 / nu) * Math.PI * 2, f = v * Math.PI, d = [Math.cos(t) * Math.sin(f), Math.cos(f), Math.sin(t) * Math.sin(f)], q = [g(d[0]) * (a - r) + d[0] * r, g(d[1]) * (b - r) + d[1] * r, g(d[2]) * (c - r) + d[2] * r]; if (v === 0 || v === 1) { q[0] = q[2] = 0 } const wy = y + q[0] * s + q[1] * k; return push(o, [x + q[0] * k - q[1] * s, wy, z + q[2]], [d[0] * k - d[1] * s, d[0] * s + d[1] * k, d[2]], col, tint, Math.min(1, .55 + wy * .6)) });
}
// chunky, looks along +z, about 1 wide. plain 1: without what is inside the outline, for drawing that. 2: just the rough shape, for the shadow
export function pig(plain = 0) {
  if (plain > 1) { const o = shape(), c = [1, 1, 1]; for (const x of [-1, 1]) { for (const z of [-.3, .3]) block(o, [x * .27, .13, z], [.15, .17, .15], .08, c, 1, 0, 8, 5); block(o, [x * .26, .92, .5], [.14, .2, .1], .07, c, 1, -x * .22, 8, 5) } block(o, [0, .56, 0], [.5, .42, .56], .25, c, 1, 0, 16, 9); ball(o, [0, .52, .62], [.27, .2, .16], c, 1, 0, 10, 6); ball(o, [0, .7, -.67], [.07, .13, .1], c, 1, 0, 6, 5); return o }
  const o = shape(), dark = [.13, .1, .16], pale = [1, .93, .9], shade = [0, 0, 0];
  for (const x of [-1, 1]) for (const z of [-.3, .3]) block(o, [x * .27, .13, z], [.15, .17, .15], .08, shade, .8, 0, 12, 7);
  block(o, [0, .56, 0], [.5, .42, .56], .25);
  for (const x of [-1, 1]) { block(o, [x * .26, .92, .5], [.14, .2, .1], .07, undefined, 1, -x * .22, 12, 9); if (!plain) block(o, [x * .26, .93, .57], [.08, .13, .05], .04, shade, .62, -x * .22, 12, 7) }
  ball(o, [0, .52, .62], [.27, .2, .16], pale, .72, 0, 18, 10);
  if (!plain) for (const x of [-1, 1]) { ball(o, [x * .1, .54, .768], [.045, .07, .025], dark, 0, 0, 8, 6); ball(o, [x * .29, .76, .545], [.085, .11, .05], dark, 0, 0, 10, 8); ball(o, [x * .29 - .02, .805, .59], [.03, .036, .02], [1, 1, 1], 0, 0, 7, 5) }
  for (const [x, y, z, r] of [[0, .62, -.6, .075], [.06, .7, -.66, .065], [.02, .77, -.7, .055], [-.04, .73, -.74, .045]]) ball(o, [x, y, z], [r, r, r], undefined, 1, 0, 8, 6); // a curly tail
  return o;
}
export const sphere = () => ball(shape(), [0, 0, 0], [.5, .5, .5], undefined, 1, 0, 12, 8);
