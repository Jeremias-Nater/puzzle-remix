// Looks for figures, signs and awnings in the skyline that poke through floors, walls, posts or into the next room: for every kind of room, on
// wide and narrow floors, alone and in a run. Every corner of every figure is measured. Returns {kind: {"what where": how deep}}
import {readFileSync, existsSync} from 'node:fs';
import * as THREE from '../skyline/three.js'; import * as S from '../skyline/rooms.js'; import {PER, opens} from '../skyline/rules.js';
export async function clips(ids, most = .03) {
  const {R, STEP, RISE, BASE, FH, G, FLOOR, LINTEL, wide} = S, names = [...S.KINDS], out = {}, TOP = FH - LINTEL - .01;
  for (const id of ids) { const f = JSON.parse(readFileSync(new URL(`../games/${id}/game.json`, import.meta.url))).room, u = new URL(`../games/${id}/${f}`, import.meta.url); if (/\.js$/.test(f || '') && existsSync(u)) names[S.addRoom((await import(u)).default(S.TOOLS))] = id }
  names[S.addRoom(S.arcade('#888888'))] = 'arcade';
  names.forEach((name, a) => { for (const picture of S.PICS[a] ? [true, false] : [false]) {
    const found = {}, balcony = (p => { let r = 0; for (let i = 0; i < p.count; i++) if (p.getY(i) < .2) r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i))); return r })(G['dec' + a].attributes.position);
    for (let t = 0; t < 5; t++) for (const [l, e] of [[24, 24], [25, 30], [240, 240], [241, 246], [470, 470], [471, 476], [59, 59], [56, 59]]) {
      const put = (T, k, turn, rad, y, s, c, sy = s, sx = s) => {
        if (k === 'pic' || k === 'pipe') return; // the pipe goes through the walls on purpose
        const p = G[k].attributes.position, cs = Math.cos(turn), sn = Math.sin(turn), mid = Math.round(turn / STEP), hit = (where, deep) => { const n = k + ' ' + where; if (deep > most && deep > (found[n] || 0)) found[n] = +deep.toFixed(3) };
        for (let i = 0; i < p.count; i++) {
          const X = p.getX(i) * sx, Y = p.getY(i) * sy + y, Z = p.getZ(i) * s + rad, x = X * cs + Z * sn, z = Z * cs - X * sn, r = Math.hypot(x, z);
          let d = (Math.atan2(x, z) - mid * STEP) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
          const q = mid + Math.round(d / STEP), side = d - (q - mid) * STEP, y0 = BASE + q * RISE, w = wide(t, y0), h = Y - y0 - side / STEP * RISE, shop = opens(t * PER + q + 1), edge = STEP / 2 - .094;
          if (h > TOP && h < FH) hit('lintel', Math.min(h - TOP, (R + .05) * w - r));
          if (h < FLOOR) hit('floor', Math.min(FLOOR - h, R * w - r)); else if (h < FLOOR + .05) hit('balcony', Math.min(FLOOR + .05 - h, balcony * w - r));
          hit('back wall', 1.5 * w - r); if (h > FH + .07) hit('floor above', Math.min(h - FH - .07, (R + .33) * w - r));
          if ((q === l && !(S.LONG.test(k) && r < (R + .025) * w) && side < -edge || q === e && side > edge) && h < TOP) hit('post', Math.min((Math.abs(side) - edge) * r, (R + .025) * w - r));
          if (q < l || q > e) hit('next room', Math.min((R + .05) * w - r, (STEP / 2 - Math.abs(side)) * r));
          if (shop && r > (R + .03) * w && h < FH) hit('awning', Math.min(h - .675, (R + .22) * w - r));
        }
      };
      S.figures({put, T: {lo: 0, hi: PER}, C: new THREE.Color(), a, l, e, n: e + 3, o: t * PER, t, pop: 1, white: '#fff', steel: '#fff', pic: () => picture ? new THREE.Color(1, 1, 1) : null});
    }
    if (Object.keys(found).length) out[name + (picture ? ' with a picture' : '')] = found;
  } });
  return out;
}
