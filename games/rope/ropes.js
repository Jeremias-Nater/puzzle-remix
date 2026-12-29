// The ropes: how they lie, pull tight and slide off each other. No screen in here; the same code runs in the game, in the tests and when levels are made.
// Units: the slots are 1 apart, x to the right, y down the screen, z up from the board. Only + - * / and sqrt, so every device calculates the same.
// A rope is a chain of points that pulls itself together; its pins stand on the board. A pin is always lifted over everything, so
// whatever it does can be undone by carrying it back: nobody can get stuck.
export const R = .125, D = 2 * R, HIGH = 1.5, N = 28; // radius and thickness of a rope, how high a pin is carried, points from pin to pin
const PULL = .5, KEEP = .86, SINK = .0035, MAX = .045, SPEED = .075, POST = .2, HILL = .32, STEEP = .8; // MAX: the furthest a point moves in a step, well below R so that no rope ever gets through another
export const STEPS = 8; // steps in a frame of 1/60 s

export function rope(pins, color) { // pins: [[x, y], [x, y]] or three of them; lies straight
  const parts = pins.length - 1, n = parts * N + 1, p = new Float64Array(n * 3), v = new Float64Array(n * 3);
  for (let i = 0; i < n; i++) { const k = Math.min(parts - 1, i / N | 0), f = i / N - k, a = pins[k], b = pins[k + 1]; p[i * 3] = a[0] + (b[0] - a[0]) * f; p[i * 3 + 1] = a[1] + (b[1] - a[1]) * f; p[i * 3 + 2] = R }
  return {color, n, p, v, pins: pins.map((q, k) => ({i: k * N, x: q[0], y: q[1], z: R, to: null, up: false})), box: new Float64Array(6)};
}
export const copy = r => ({...r, p: r.p.slice(), v: r.v.slice(), pins: r.pins.map(q => ({...q, to: q.to && q.to.slice()})), box: r.box.slice(), parts: null});

// a pin on its way: straight up, across, down. `up` keeps it in the air (it is in the hand of the player)
function carry(q) {
  if (!q.to) return false; if (q.wait) { q.wait = 0; if ((q.waited = (q.waited || 0) + 1) < 60) return true } const dx = q.to[0] - q.x, dy = q.to[1] - q.y, d = Math.sqrt(dx * dx + dy * dy);
  if (d > 1e-9) { const h = q.high || HIGH; if (q.z < h) q.z = Math.min(h, q.z + SPEED * .6); if (q.z > h * .55) { const s = Math.min(d, SPEED * (q.fast || 1)); q.x += dx / d * s; q.y += dy / d * s; if (s === d) { q.x = q.to[0]; q.y = q.to[1] } } return true }
  if (q.up) { if (q.z < (q.high || HIGH)) q.z = Math.min(q.high || HIGH, q.z + SPEED * .6); return true }
  q.z = Math.max(R, q.z - SPEED * .5); if (q.z === R) { q.to = null; q.waited = 0 } return true;
}

// one step of everything; returns how far the quickest point moved
// heat: 1, or less to bring ropes to rest that would tremble on for ever
export function step(ropes, heat = 1) {
  let most = 0;
  for (const r of ropes) {
    const {p, v, n, pins, box} = r; for (const q of pins) if (carry(q)) most = 1;
    let k = 0, lx = 0, ly = 0, lz = 0; // where the point before was, so that both neighbours count from the same moment
    for (let i = 0; i < n; i++) {
      const a = i * 3; if (k < pins.length && pins[k].i === i) { const q = pins[k++]; p[a] = q.x; p[a + 1] = q.y; p[a + 2] = q.z; v[a] = v[a + 1] = v[a + 2] = 0; lx = q.x; ly = q.y; lz = q.z; continue }
      let x = v[a] * KEEP + ((lx + p[a + 3]) / 2 - p[a]) * PULL, y = v[a + 1] * KEEP + ((ly + p[a + 4]) / 2 - p[a + 1]) * PULL, z = v[a + 2] * KEEP + ((lz + p[a + 5]) / 2 - p[a + 2]) * PULL - SINK;
      const d = Math.sqrt(x * x + y * y + z * z); if (d > MAX || heat < 1) { const f = (d > MAX ? MAX / d : 1) * heat; x *= f; y *= f; z *= f }
      lx = v[a] = p[a]; ly = v[a + 1] = p[a + 1]; lz = v[a + 2] = p[a + 2]; p[a] += x; p[a + 1] += y; p[a + 2] += z; if (p[a + 2] < R) p[a + 2] = R;
    }
  }
  for (const r of ropes) bounds(r); search(ropes);
  for (let turn = 0; turn < 3; turn++) {
    touch(ropes);
    for (const r of ropes) { posts(r, ropes); const {p, n} = r; for (let i = 2; i < n * 3; i += 3) if (p[i] < R) p[i] = R; for (const q of r.pins) { const a = q.i * 3; p[a] = q.x; p[a + 1] = q.y; p[a + 2] = q.z } }
  }
  for (const r of ropes) { const {p, v, n, pins} = r; let k = 0; for (let i = 0; i < n; i++) { const a = i * 3; if (k < pins.length && pins[k].i === i) { k++; continue } const x = p[a] - v[a], y = p[a + 1] - v[a + 1], z = p[a + 2] - v[a + 2], d = x * x + y * y + z * z; if (d > most) most = d; v[a] = x; v[a + 1] = y; v[a + 2] = z } }
  return Math.sqrt(most);
}
export function bounds(r) { const {p, n, box} = r; let a = 1e9, b = 1e9, c = 1e9, d = -1e9, e = -1e9, f = -1e9; for (let i = 0; i < n * 3; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2]; if (x < a) a = x; if (x > d) d = x; if (y < b) b = y; if (y > e) e = y; if (z < c) c = z; if (z > f) f = z } box[0] = a; box[1] = b; box[2] = c; box[3] = d; box[4] = e; box[5] = f }

// two ropes keep their thickness apart: the closest points of every two pieces. Which pieces are close enough is looked up once per step
const PART = 7, NEAR = D + .06; let list = new Int32Array(4096), found = 0;
function parts(r) { const {p, n} = r, m = Math.ceil((n - 1) / PART), b = r.parts ||= new Float64Array(m * 6); for (let k = 0; k < m; k++) { let x = 1e9, y = 1e9, z = 1e9, u = -1e9, v = -1e9, w = -1e9; for (let i = k * PART, e = Math.min(n - 1, i + PART); i <= e; i++) { const a = p[i * 3], c = p[i * 3 + 1], d = p[i * 3 + 2]; if (a < x) x = a; if (a > u) u = a; if (c < y) y = c; if (c > v) v = c; if (d < z) z = d; if (d > w) w = d } const o = k * 6; b[o] = x; b[o + 1] = y; b[o + 2] = z; b[o + 3] = u; b[o + 4] = v; b[o + 5] = w } }
function search(ropes) {
  found = 0; for (const r of ropes) parts(r);
  for (let a = 0; a < ropes.length; a++) for (let b = a + 1; b < ropes.length; b++) {
    const A = ropes[a], B = ropes[b], S = A.parts, T = B.parts, P = A.p, Q = B.p, G = NEAR;
    for (let s = 0; s < S.length; s += 6) for (let t = 0; t < T.length; t += 6) {
      if (S[s] > T[t + 3] + G || T[t] > S[s + 3] + G || S[s + 1] > T[t + 4] + G || T[t + 1] > S[s + 4] + G || S[s + 2] > T[t + 5] + G || T[t + 2] > S[s + 5] + G) continue;
      const i1 = Math.min(A.n - 1, (s / 6 + 1) * PART), j1 = Math.min(B.n - 1, (t / 6 + 1) * PART);
      for (let i = s / 6 * PART; i < i1; i++) { const o = i * 3, ax = P[o], bx = P[o + 3], ay = P[o + 1], by = P[o + 4], x0 = (ax < bx ? ax : bx) - G, x1 = (ax > bx ? ax : bx) + G, y0 = (ay < by ? ay : by) - G, y1 = (ay > by ? ay : by) + G;
        for (let j = t / 6 * PART; j < j1; j++) { const m = j * 3, cx = Q[m], dx = Q[m + 3]; if (cx < x0 && dx < x0 || cx > x1 && dx > x1) continue; const cy = Q[m + 1], dy = Q[m + 4]; if (cy < y0 && dy < y0 || cy > y1 && dy > y1) continue;
          if (found + 4 > list.length) { const l = new Int32Array(list.length * 2); l.set(list); list = l } list[found++] = a; list[found++] = o; list[found++] = b; list[found++] = m } }
    }
  }
}
function touch(ropes) {
  for (let k = 0; k < found; k += 4) {
    const P = ropes[list[k]].p, o = list[k + 1], Q = ropes[list[k + 2]].p, m = list[k + 3], cx = Q[m], cy = Q[m + 1], cz = Q[m + 2], ux = P[o + 3] - P[o], uy = P[o + 4] - P[o + 1], uz = P[o + 5] - P[o + 2], uu = ux * ux + uy * uy + uz * uz + 1e-12;
    const wx = Q[m + 3] - cx, wy = Q[m + 4] - cy, wz = Q[m + 5] - cz, rx = P[o] - cx, ry = P[o + 1] - cy, rz = P[o + 2] - cz, ww = wx * wx + wy * wy + wz * wz + 1e-12, uw = ux * wx + uy * wy + uz * wz, ur = ux * rx + uy * ry + uz * rz, wr = wx * rx + wy * ry + wz * rz, det = uu * ww - uw * uw;
    let s = det > 1e-9 * uu * ww ? (uw * wr - ur * ww) / det : .5; s = s < 0 ? 0 : s > 1 ? 1 : s; let t = (uw * s + wr) / ww; if (t < 0) { t = 0; s = -ur / uu; s = s < 0 ? 0 : s > 1 ? 1 : s } else if (t > 1) { t = 1; s = (uw - ur) / uu; s = s < 0 ? 0 : s > 1 ? 1 : s }
    const x = rx + ux * s - wx * t, y = ry + uy * s - wy * t, z = rz + uz * s - wz * t, q = x * x + y * y + z * z; if (q >= D * D || q < 1e-14) continue;
    const l = Math.sqrt(q), f = (D - l) / l / 2, e = f / ((1 - s) * (1 - s) + s * s), g = f / ((1 - t) * (1 - t) + t * t);
    P[o] += x * e * (1 - s); P[o + 1] += y * e * (1 - s); P[o + 2] += z * e * (1 - s); P[o + 3] += x * e * s; P[o + 4] += y * e * s; P[o + 5] += z * e * s;
    Q[m] -= x * g * (1 - t); Q[m + 1] -= y * g * (1 - t); Q[m + 2] -= z * g * (1 - t); Q[m + 3] -= x * g * t; Q[m + 4] -= y * g * t; Q[m + 5] -= z * g * t;
  }
}
// Near the pin of another rope: what lies under that rope can't get past the pin and goes around it. Everything else slides over the pin as over
// a small hill. A pin on its way up or down first moves aside what lies over or under it (`wait`), so that it never drags along or squeezes anything
function posts(r, ropes) {
  const {p, n, box} = r;
  for (const o of ropes) if (o !== r) for (const q of o.pins) {
    if (q.x < box[0] - HILL || q.x > box[3] + HILL || q.y < box[1] - HILL || q.y > box[4] + HILL) continue;
    const goes = q.to && (q.to[0] === q.x && q.to[1] === q.y || q.z < R * 3), rises = goes && (q.up || q.to[0] !== q.x || q.to[1] !== q.y), side = q.i ? q.i - 4 : 4;
    for (let i = 1; i < n - 1; i++) {
      if (i % PART === 0 || i === 1) { const b = (i / PART | 0) * 6, B = r.parts, H = HILL + .15; if (q.x < B[b] - H || q.x > B[b + 3] + H || q.y < B[b + 1] - H || q.y > B[b + 4] + H) { i = (i / PART | 0) * PART + PART - 1; continue } }
      const a = i * 3, x = p[a] - q.x; if (x > HILL || x < -HILL) continue; const y = p[a + 1] - q.y, d = x * x + y * y; if (d >= HILL * HILL) continue; const l = Math.sqrt(d);
      if (goes && l < POST && (rises ? p[a + 2] > q.z : p[a + 2] < q.z)) { // aside, square to its own direction, to the far side of the pin: it doesn't cross the pin's rope then
        let tx = p[a + 3] - p[a - 3], ty = p[a + 4] - p[a - 2]; const w = Math.sqrt(tx * tx + ty * ty) + 1e-9; tx /= w; ty /= w; const g = ty * (o.p[side * 3] - q.x) - tx * (o.p[side * 3 + 1] - q.y); const f = g < 0 ? -.02 : .02; p[a] -= ty * f; p[a + 1] += tx * f; q.wait = 1; continue }
      let near = 1e9, z = 0; for (let k = Math.max(0, q.i - 5); k <= Math.min(o.n - 1, q.i + 5); k++) { const u = o.p[k * 3] - p[a], w = o.p[k * 3 + 1] - p[a + 1], e = u * u + w * w; if (e < near) { near = e; z = o.p[k * 3 + 2] } }
      if (z > p[a + 2] + R * .5) { if (l < POST) { if (l < 1e-5) p[a] += .001; else { const f = Math.min(.03, POST - l) / l; p[a] += x * f; p[a + 1] += y * f } } }
      else if (q.z < R * 2) { const h = R + (HILL - l) * STEEP; if (p[a + 2] < h) p[a + 2] = Math.min(h, p[a + 2] + .03) }
    }
  }
}

// how often each two ropes cross, seen from above: a list of [rope, rope, x, y]
export function crossings(ropes) {
  const out = [];
  for (let a = 0; a < ropes.length; a++) for (let b = a + 1; b < ropes.length; b++) {
    const P = ropes[a].p, Q = ropes[b].p, m = ropes[b].n - 1, B = ropes[b].box, A = ropes[a].box; if (A[0] > B[3] || B[0] > A[3] || A[1] > B[4] || B[1] > A[4]) continue;
    for (let i = 0; i < ropes[a].n - 1; i++) { const o = i * 3, x = P[o], y = P[o + 1], ux = P[o + 3] - x, uy = P[o + 4] - y, lo = Math.min(x, x + ux), hi = Math.max(x, x + ux); if (lo > B[3] || hi < B[0]) continue;
      for (let j = 0; j < m; j++) { const e = j * 3, cx = Q[e], dx = Q[e + 3]; if (cx < lo && dx < lo || cx > hi && dx > hi) continue; const cy = Q[e + 1], wx = dx - cx, wy = Q[e + 4] - cy, det = ux * wy - uy * wx; if (det === 0) continue; const rx = cx - x, ry = cy - y, s = (rx * wy - ry * wx) / det, t = (rx * uy - ry * ux) / det; if (s >= 0 && s < 1 && t >= 0 && t < 1) out.push([a, b, x + ux * s, y + uy * s, i, j]) } }
  }
  return out;
}
// how hot it is k steps after the last pin came down
export const heat = k => k < 360 ? 1 : k < 900 ? (900 - k) / 540 : 0;
// lets everything come to rest; returns the number of steps
export function settle(ropes) { let calm = 0, k = 0, since = 0; while (calm < 24 && since < 960) { k++; since = ropes.some(r => r.pins.some(q => q.to)) ? 0 : since + 1; calm = step(ropes, heat(since)) < 4e-4 ? calm + 1 : 0 } return k }
