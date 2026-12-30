// A simulated player: reads the wishes one after the other, seats people where it looks right now, and moves somebody when it doesn't work out.
// How many moves it needs says how hard a level is. Only hard levels and challenge levels can be lost: when their moves are used up.
import {judge, mood, taken, won} from './rules.js';
export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
// ahead: also looks whether those who still wait would find a seat (two times out of three); so an attentive person plays
export function moves(s, seed, most = 400, ahead = false) {
  const r = rng(seed), n = s.who.length, at = [...s.start || s.fixed], awake = g => s.fixed[g] < 0; let k = 0, last = -1;
  while (!won(s, at) && k < most) {
    const sit = taken(s, at), free = at.flatMap((q, g) => q < 0 ? [g] : []), bad = at.flatMap((q, g) => q >= 0 && awake(g) && g !== last && mood(s, g, at, sit) < 1 ? [g] : []), pool = free.length ? free : bad.length ? bad : [...at.keys()].filter(awake), g = pool[r() * pool.length | 0];
    // looks at every seat; what it would do to the others is noticed three times out of four
    let best = [], top = -99; for (let q = 0; q < sit.length; q++) { const o = sit[q]; if (q === at[g] || s.seats[q].cat || o >= 0 && !awake(o)) continue; const b = [...at]; if (o >= 0) { if (free.length) continue; b[o] = at[g] } b[g] = q; const t = taken(s, b); let v = 0; for (let h = 0; h < n; h++) if (b[h] >= 0 && (h === g || r() < .75)) for (const w of s.wish[h]) v += (h === g ? 1.3 : 1) * judge(s, h, w, b, t); if (ahead) for (let h = 0; h < n; h++) if (b[h] < 0 && r() < .67 && !finds(s, h, b, t)) v -= 1.5; if (v > top + 1e-9) { top = v; best = [q] } else if (v > top - 1e-9) best.push(q) }
    const q = r() < .12 ? r() * sit.length | 0 : best[r() * best.length | 0], o = sit[q]; if (q === undefined || s.seats[q].cat || o >= 0 && !awake(o) || o === g) { last = g; k++; continue } if (o >= 0) at[o] = at[g]; at[g] = q; last = g; k++;
  }
  return k;
}
// is there a free seat where nothing speaks against somebody
function finds(s, h, b, t) { for (let q = 0; q < t.length; q++) if (t[q] < 0 && !s.seats[q].cat) { b[h] = q; t[q] = h; const ok = mood(s, h, b, t) >= 0; b[h] = t[q] = -1; if (ok) return true } return false }
// so many moves that this share of attentive players gets there
export const enough = (s, share, seed = 1, tries = 200) => Array.from({length: tries}, (_, i) => moves(s, seed * 131 + i, 99, true)).sort((a, b) => a - b)[Math.ceil(share * tries) - 1];
export const share = (s, limit, seed = 7, tries = 300) => { let n = 0; for (let i = 0; i < tries; i++) if (moves(s, seed * 7717 + i, limit + 1, true) <= limit) n++; return n / tries };
export const effort = (s, seed = 1, tries = 40) => { const l = Array.from({length: tries}, (_, i) => moves(s, seed * 97 + i)).sort((a, b) => a - b); return l[tries >> 1] / s.fixed.filter(q => q < 0).length }; // the middle one, in moves per guest
