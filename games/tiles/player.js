// A person who plays: sees what is free, what lies in the tray and the darkened pictures below, looks one or two steps ahead, and slips now and then. To find out how hard a level is.
import {clone, take, won, lost, free, canTake} from './rules.js';
export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
const SLIP = .035, NOISE = 2.6, MISS = .1; // takes any tile; how far off a judgement is; does not see a tile at all this time
export function play(level, r) { // the number of tiles taken until it is won, or 0
  const s = clone(level), n = s.t.length, kinds = new Int32Array(64), have = new Int32Array(64); let steps = 0;
  for (;;) {
    const open = []; kinds.fill(0); have.fill(0); for (let i = 0; i < n; i++) if (canTake(s, i)) open.push(i); for (const i of s.tray) have[s.kind[i]]++;
    if (!open.length) return 0; const seen = open.filter(() => r() > MISS), l = seen.length ? seen : open; for (const i of l) kinds[s.kind[i]]++;
    let best = l[0], v = -1e9; const full = s.tray.length, pairs = {}; let room = 0;
    if (r() < SLIP) best = open[r() * open.length | 0];
    else for (const i of l) {
      const k = s.kind[i], c = have[k], need = 3 - c; let q = 0;
      if (kinds[k] >= need) q += full + need - 1 < 7 ? 34 - 6 * need : need === 1 ? 40 : -20; else q += c === 2 ? 30 : c === 1 ? 3.5 - (full > 4 ? 4 : 0) : -1.6 * full;
      for (const u of s.under[i]) if (s.load[u] === 1 && !s.gone[u]) { const m = s.kind[u]; q += .9; if (!s.hidden[u]) { const g = have[m] + (m === k ? 1 : 0); q += g === 2 ? 7 : g === 1 ? 2.5 : 0; if (kinds[m] + g >= 2) q += 1.5 } } else if (!s.gone[u]) q += .25;
      q += NOISE * (r() + r() + r() - 1.5) * 1.6; if (q > v) { v = q; best = i }
    }
    take(s, best); steps++; if (won(s)) return steps; if (lost(s)) return 0;
  }
}
export function chance(level, seed, n = 100) { const r = rng(seed * 101 + 5); let w = 0; for (let i = 0; i < n; i++) if (play(level, r)) w++; return w / n }
