// A simulated player: reads the wishes one after the other, seats people where it looks right now, and moves somebody when it doesn't work out.
// How many moves it needs says how hard a level is; a level can't be lost.
import {judge, mood, taken, won} from './rules.js';
export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
export function moves(s, seed, most = 400) {
  const r = rng(seed), n = s.who.length, at = Array(n).fill(-1); let k = 0, last = -1;
  while (!won(s, at) && k < most) {
    const sit = taken(s, at), free = at.flatMap((q, g) => q < 0 ? [g] : []), bad = at.flatMap((q, g) => q >= 0 && g !== last && mood(s, g, at, sit) < 1 ? [g] : []), pool = free.length ? free : bad.length ? bad : [...at.keys()], g = pool[r() * pool.length | 0];
    // looks at every seat; what it would do to the others is noticed three times out of four
    let best = [], top = -99; for (let q = 0; q < sit.length; q++) { if (q === at[g]) continue; const b = [...at], o = sit[q]; if (o >= 0) { if (free.length) continue; b[o] = at[g] } b[g] = q; const t = taken(s, b); let v = 0; for (let h = 0; h < n; h++) if (b[h] >= 0 && (h === g || r() < .75)) for (const w of s.wish[h]) v += (h === g ? 1.3 : 1) * judge(s, h, w, b, t); if (v > top + 1e-9) { top = v; best = [q] } else if (v > top - 1e-9) best.push(q) }
    const q = r() < .12 ? r() * sit.length | 0 : best[r() * best.length | 0], o = sit[q]; if (o === g) { last = g; k++; continue } if (o >= 0) at[o] = at[g]; at[g] = q; last = g; k++;
  }
  return k;
}
export const effort = (s, seed = 1, tries = 40) => { const l = Array.from({length: tries}, (_, i) => moves(s, seed * 97 + i)).sort((a, b) => a - b); return l[tries >> 1] / s.who.length }; // the middle one, in moves per guest
