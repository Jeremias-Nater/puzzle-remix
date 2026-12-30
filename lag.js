// Lost frames, for the anonymous statistics (report.js): how smoothly the games and the tower move on real phones.
// Asks for no frame of its own: it looks at the times of the frames that a game asks for anyway, so a still board costs nothing and
// counts nothing. The numbers stay in memory until the level or the tower is left. No screen in here, so stats/test.mjs can check it.
//
// Each run of FEW frames is judged against the phone's own rhythm, which its shorter gaps show (60, 90, 120 a second). A phone may
// change it at any time. Slower than 60 is lag, except a steady 30: that is mostly an iPhone saving power, and is counted apart.
export const L = ['seconds', 'frames', 'lost', 'jerks', 'thirty', 'rough']; // of moving pictures: seconds; frames there should have been; lost of these; stops of JERK and longer; seconds at a steady 30; seconds in runs that lost every tenth frame or more
const FEW = 64, JERK = 84, GONE = 1500, WARM = 1000, SIXTY = 1000 / 60; // ms. GONE: longer is no lag but a phone doing something else. WARM: loading and the first pictures don't count
export function meter() {
  const gaps = new Float32Array(FEW), own = new Uint8Array(FEW), sum = [0, 0, 0, 0, 0, 0]; let n = 0, last = 0, from = 0, work = 0, beat = SIXTY;
  function judge() {
    const free = gaps.slice(0, n).filter((_, i) => own[i]).sort(); let thirty = false;
    if (free.length > 15) { const q = free[free.length >> 2]; thirty = q > 30 && q < 37 && free.filter(g => g > 30 && g < 37).length > free.length * .85; beat = thirty ? q : Math.max(4, Math.min(SIXTY, q)) }
    let ms = 0, frames = 0, lost = 0;
    for (let i = 0; i < n; i++) {
      const g = gaps[i], calm = g < 18 && (i && Math.abs(gaps[i - 1] - g) < 2 || i < n - 1 && Math.abs(gaps[i + 1] - g) < 2), k = calm ? 1 : Math.max(1, Math.round(g / beat)); // calm: a fast screen that has slowed down to 60 on its own
      ms += Math.max(beat, g); frames += k; lost += k - 1; if (g >= JERK) sum[3]++
    }
    sum[0] += ms; sum[1] += frames; sum[2] += lost; if (thirty) sum[4] += ms; if (lost >= frames * .1) sum[5] += ms; n = 0;
  }
  return {
    // t: the frame's time. asked: when it was asked for, or -1 if during the frame before, so that the movement went on
    frame(t, asked = -1) {
      if (t === last) return; if (!from) from = t; const gap = asked < 0 ? t - last : Math.max(0, t - asked, work); // a finger moves the board: only the wait and the drawing before it are known
      if (last && t - from > WARM && gap < GONE) { gaps[n] = gap; own[n++] = +(asked < 0); if (n === FEW) judge() } last = t; work = 0;
    },
    worked(ms) { work += ms },
    still() { last = 0 }, // nothing moves: the next frame begins anew
    stop() { last = from = work = 0 }, // left, or covered
    // the sums since the last time, once there is enough to tell
    take() { if (n > 15) judge(); n = 0; if (sum[0] < 3000) return null; const r = sum.map((x, i) => Math.round([0, 4, 5].includes(i) ? x / 1000 : x)); sum.fill(0); return r },
  };
}
// looks at the frames that a game's window asks for. of(): the meter they belong to. on(): whether they count now
export function watch(win, of, on) {
  if (win.watched) return; win.watched = true; const raw = win.requestAnimationFrame, clock = win.performance; let inside = false;
  win.requestAnimationFrame = f => { const asked = inside ? -1 : clock.now(); return raw.call(win, t => {
    const m = of(), count = on(), a = count && clock.now(); if (count) m.frame(t, asked); else m.stop(); inside = true;
    try { f(t) } finally { inside = false; if (count) m.worked(clock.now() - a) }
  }) };
}
// The version that really runs in a window, as tools/site-build.mjs marks it: 'f0acb82'. 'mix': a script came from another version, which happens
// right after an update or with a slow network. '': not marked, e.g. on a computer
export function version(win) {
  const r = win.release, ran = win.ran || {}; if (!/^[0-9a-f]{7}$/.test(r?.v)) return ''; for (const f in ran) if (f in r.files && r.files[f] !== ran[f]) return 'mix'; return r.v;
}
// only roughly which kind of phone: i iPhone or iPad, a2 a4 a8 Android with about so many GB of memory (a: not told), d anything else
export function kind(nav) {
  if (/iPhone|iPad|iPod/.test(nav.userAgent) || /Mac/.test(nav.userAgent) && nav.maxTouchPoints > 1) return 'i'; if (!/Android/.test(nav.userAgent)) return 'd';
  const gb = nav.deviceMemory; return !gb ? 'a' : gb <= 2 ? 'a2' : gb <= 4 ? 'a4' : 'a8';
}
export const towerSize = n => [1000, 500, 200, 50, 0].find(x => n >= x); // the tower's size: this many rooms or more
