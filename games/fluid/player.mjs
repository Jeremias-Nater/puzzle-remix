// A simulated attentive player, to measure how hard a level is. The game does not use it.
// They see two moves ahead, like to join colours and to have empty tubes, misjudge moves a little (NOISE) and now and then make
// any other move (SLIP). They use no undo and no power-ups. A try is lost when no useful move is left, or after 150 moves.
// NOISE and SLIP are assumptions, not measured with people; between .1 and .8 for NOISE the shares of a set of levels moved by about 10 points at most.
import {CAP} from './rules.js';
export const NOISE = .45, SLIP = .03;
// a tube is packed into 16 bits: 4 bits per unit, 0 is air, the bottom unit is lowest. Everything about a tube is looked up
const N = 1 << 16, LEN = new Uint8Array(N), TOP = new Uint8Array(N), RUN = new Uint8Array(N), RUNS = new Uint8Array(N), WORTH = new Float32Array(N);
for (let v = 0; v < N; v++) {
  const u = [v & 15, v >> 4 & 15, v >> 8 & 15, v >> 12]; let n = 0; while (n < CAP && u[n]) n++;
  LEN[v] = n; if (!n) { WORTH[v] = 2; continue }
  TOP[v] = u[n - 1]; let r = 1; while (r < n && u[n - 1 - r] === TOP[v]) r++; RUN[v] = r;
  let k = 1; for (let i = 1; i < n; i++) if (u[i] !== u[i - 1]) k++; RUNS[v] = k;
  WORTH[v] = -k + (k === 1 ? .3 : 0) + (r === CAP ? .5 : 0); // few colour changes; a tube of one colour can be filled up
}
const pack = s => [...s].reduce((v, c, i) => v | c.charCodeAt(0) - 96 << 4 * i, 0);
const REP = [0, 1, 0x11, 0x111, 0x1111];
export function play(start, rnd) {
  const t = start.map(pack), n = t.length, I = [], J = [], K = [], V = [];
  for (let step = 0; step < 150; step++) {
    let m = 0, open = false;
    for (let i = 0; i < n; i++) {
      const a = t[i]; if (!a || RUN[a] === CAP) continue; if (RUNS[a] > 1 || LEN[a] < CAP) open = true; let hole = false;
      for (let j = 0; j < n; j++) {
        const b = t[j]; if (i === j || LEN[b] === CAP) continue;
        if (!b) { if (hole || RUNS[a] === 1) continue; hole = true } else if (TOP[a] !== TOP[b]) continue;
        const k = Math.min(RUN[a], CAP - LEN[b]), a2 = a & (1 << 4 * (LEN[a] - k)) - 1, b2 = b | REP[k] * TOP[a] << 4 * LEN[b];
        // the best move after this one
        t[i] = a2; t[j] = b2; let next = -9;
        for (let p = 0; p < n; p++) {
          const c = t[p]; if (!c || RUN[c] === CAP) continue; const wc = WORTH[c], tc = TOP[c], lc = LEN[c], rc = RUN[c];
          for (let q = 0; q < n; q++) {
            const d = t[q]; if (p === q || LEN[d] === CAP || (d ? TOP[d] !== tc : RUNS[c] === 1)) continue;
            const l = Math.min(rc, CAP - LEN[d]), w = WORTH[c & (1 << 4 * (lc - l)) - 1] + WORTH[d | REP[l] * tc << 4 * LEN[d]] - wc - WORTH[d]; if (w > next) next = w;
          }
        }
        if (next === -9 && t.every(v => !v || RUN[v] === CAP)) next = 9;
        t[i] = a; t[j] = b;
        I[m] = i; J[m] = j; K[m] = k; V[m++] = WORTH[a2] + WORTH[b2] - WORTH[a] - WORTH[b] + .8 * next - NOISE * Math.log(-Math.log(rnd() + 1e-12) + 1e-12);
      }
    }
    if (!open) return step; // everything sorted
    if (!m) return 0;
    let x = 0; if (rnd() < SLIP) x = rnd() * m | 0; else for (let y = 1; y < m; y++) if (V[y] > V[x]) x = y;
    const i = I[x], j = J[x], a = t[i], k = K[x]; t[j] |= REP[k] * TOP[a] << 4 * LEN[t[j]]; t[i] = a & (1 << 4 * (LEN[a] - k)) - 1;
  }
  return 0;
}
export const wins = (tubes, tries, rnd) => { let w = 0; for (let k = 0; k < tries; k++) if (play(tubes, rnd)) w++; return w / tries };
