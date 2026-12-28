import assert from 'node:assert'; import {readFileSync} from 'node:fs';
import {NEED, parse, begin, place, isFree, won, full, face, messy, remove} from './rules.js'; import {LEVELS} from './levels.js';
// plays the known solution of every level by the rules, without power-ups
export function rules() {
  assert(LEVELS.length >= 100); assert.equal(new Set(LEVELS.map(l => l.split('|').slice(0, 5).join('|'))).size, LEVELS.length);
  LEVELS.forEach((line, l) => {
    assert(/^\d+\|[2-8]\|\d\??\|([a-z]\d+)*\|[ .s12LMNfw/]+\|([0-2][0-9a-z])+$/.test(line), 'format ' + l); const L = parse(line), s = begin(L);
    const seen = [0]; for (const a of seen) for (const j of L.near[a]) if (!seen.includes(j)) seen.push(j); assert.equal(seen.length, L.cells.length, 'comb in pieces ' + l);
    const tidy = () => s.st.forEach((t, i) => { if (face(s, i)) for (const j of L.near[i]) assert(face(s, j) !== face(s, i), 'neighbours should have slid ' + l) }); tidy(); assert(!won(L, s));
    let tiles = s.st.join('').length;
    for (const [k, i] of L.way) {
      assert(!won(L, s) && s.tray[k] && isFree(L, s, i), 'move ' + l); tiles += s.tray[k].length; const steps = []; place(L, s, k, i, steps); tidy();
      for (const x of steps) if (x.k === 'clear') { assert(x.n >= NEED); tiles -= x.n } assert.equal(s.st.join('').length, tiles, 'tiles lost ' + l); assert(won(L, s) || !full(L, s), 'full ' + l);
    }
    assert(won(L, s), 'no solution ' + l); const m = messy(s, 2); for (const i of m) { assert(s.st[i]); remove(s, i); assert(!s.st[i] && !s.seal[i]) }
  });
}
export async function solve(page, frame, level) {
  for (const [k, i] of parse(LEVELS[level]).way) for (const [f, n] of [['slot', k], ['cell', i]]) { const p = await frame.evaluate(([f, n]) => self.test[f](n), [f, n]); await page.touchscreen.tap(p[0], p[1]); await page.waitForTimeout(60) }
}
