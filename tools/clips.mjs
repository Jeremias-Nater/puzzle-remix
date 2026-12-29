// Looks for things in the rooms of the skyline that poke through floors, ceilings, walls or into the next room, or reach out at the front: for every
// kind of room, on wide and narrow floors, alone and in a run, also while the last one jumps out. Every corner of every figure, of all
// furniture and of what moves (not while it lies on its side) is measured. Returns {kind: {"what where": how deep}}
import {readFileSync, existsSync} from 'node:fs';
import * as S from '../skyline/rooms.js'; import {PER, opens} from '../skyline/rules.js';
// every corner once: a shape names the same corner again for each face that meets there
const once = new WeakMap(), corners = g => { const p = g.attributes.position; let c = once.get(p); if (!c) { const m = new Map(); for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)]; m.set(v.join(), v) } once.set(p, c = [...m.values()]) } return c };
// part, parts: only every so many-th kind of room, so that several processors can share the work
export async function clips(ids, part = 0, parts = 1, most = .012) {
  const {R, STEP, RISE, BASE, G, FLOOR, TOP, WALL, wide} = S, names = [...S.KINDS], out = {};
  for (const id of ids) { const f = JSON.parse(readFileSync(new URL(`../games/${id}/game.json`, import.meta.url))).room, u = new URL(`../games/${id}/${f}`, import.meta.url); if (/\.js$/.test(f || '') && existsSync(u)) names[S.addRoom((await import(u)).default(S.TOOLS))] = id }
  names[S.addRoom(S.arcade('#888888'))] = 'arcade';
  names.forEach((name, a) => { if (a % parts === part) for (const picture of S.PICS[a] ? [true, false, ...S.SECOND[a] ? ['second'] : []] : [false]) { const tones = picture === 'second' ? ['#ffffff', '#ff0000', '#0000ff'] : null; // the second room of a win
    const found = {};
    for (let t = 0; t < 5; t++) for (const pop of [1, .3, .7, 1.15]) for (const [l, e, n = e + 3] of [[24, 24], [25, 30], [240, 240], [241, 246], [470, 470], [471, 476], [59, 59], [57, 59], [100, 100, 101], [101, 102, 103], [101, 104, 105]]) {
      const put = (T, k, turn, rad, y, s, c, sy = s, sx = s) => {
        const cs = Math.cos(turn), sn = Math.sin(turn), hit = (where, deep) => { const n = k.replace(/\d/g, '') + ' ' + where; if (deep > most && deep > (found[n] || 0)) found[n] = +deep.toFixed(3) };
        for (const [px, py, pz] of corners(G[k])) {
          const X = px * sx, Y = py * sy + y, Z = pz * s + rad, x = X * cs + Z * sn, z = Z * cs - X * sn, r = Math.hypot(x, z);
          let d = (Math.atan2(x, z) - turn) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
          const q = Math.min(e, Math.max(l, Math.round(turn / STEP + d / STEP))), side = turn + d - q * STEP, y0 = BASE + q * RISE, w = wide(t, y0), h = Y - y0 - side / STEP * RISE;
          hit('ceiling', h - TOP); if (!/^dec/.test(k)) hit('floor', FLOOR - h); hit('out at the front', r - R * w); if (!/^dec/.test(k)) hit('back wall', 1.5 * w - r);
          if (q === l) hit('left wall', (-side - STEP / 2) * r + .003); if (q === e) hit('right wall', (side - STEP / 2) * r + .003);
        }
      };
      S.figures({put, T: {lo: 0, hi: PER}, a, l, e, n, o: t * PER, t, pop, pic: () => tones ? {tones} : picture ? {} : null});
      // what moves in the rooms (`alive`), at 60 moments
      if (pop === 1) S.ALIVE[a]?.forEach((x, j) => { const id = 'alive' + j; G[id] = x.shape; for (let q = l; q <= e; q++) { const w = wide(t, BASE + q * RISE + .3); for (let i = 0; i < 60; i++) x.draw({t: 100 + i * .137, q, k: t * PER + q, l, e, w, lod: 0, born: -1e9, colour: '#fff', pic: !!picture && !tones, second: tones, put: (u, y, r, roll, c, k = 1, tall = 1) => { if (Math.abs(roll) < .2) put(0, id, (q + u) * STEP, r * w, BASE + (q + u) * RISE + y, k, c, k * tall) } }) } delete G[id] });
      if (pop === 1) put(0, 'dec' + a + (tones ? 'second' : ''), l * STEP, 0, BASE + l * RISE, wide(t, BASE + l * RISE + .3), 0, 1);
    }
    if (Object.keys(found).length) out[name + (tones ? ' second room' : picture ? ' with a picture' : '')] = found;
  } });
  return out;
}
