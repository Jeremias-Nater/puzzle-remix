// How finely a device can draw while something moves. Starts at step 0 (the finest) and goes down when pictures come slowly. If even the
// last step doesn't help, the pixels are not to blame (a phone that saves power shows 30 a second, whatever is drawn): back to the finest.
const FEW = 24, SKIP = 5, SLOW = 21, VERY = 30, DAY = 864e5; // pictures that are judged; left out after a change; ms per picture that are too many
export function pace(steps, store = {load() {}, save() {}}, today = Date.now()) {
  const [was, when] = String(store.load() || '').split(' ').map(Number), last = steps - 1; let step = was > 0 && was <= last ? today - when < DAY ? was : was - 1 : 0, first = 0, off = false, before = 0, skip = SKIP, gaps = []; // after a day it tries one step finer again
  return {
    get step() { return step },
    still() { before = 0 },
    frame(t) { // t: when a picture of a movement was drawn
      const gap = t - before, run = before; before = t; if (off || !run || gap > 500) return; if (skip) { skip--; return } gaps.push(gap); if (gaps.length < FEW) return;
      const ms = gaps.sort((a, b) => a - b).slice(0, -2).reduce((a, b) => a + b) / (FEW - 2); gaps = []; if (ms <= SLOW) { first = 0; return }
      if (step < last) { first ||= ms; step = Math.min(last, step + (ms > VERY ? 2 : 1)); skip = SKIP; store.save(step + ' ' + today) } // two single jerks don't count
      else if (first && ms > first * .9) { step = 0; off = true; store.save('') } else first = 0;
    },
  };
}
