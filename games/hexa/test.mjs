import assert from 'node:assert'; import {readFileSync} from 'node:fs';
import {NEED, parse, begin, place, isFree, won, full, face, bees, stackAt, dealFitting} from './rules.js'; import {LEVELS} from './levels.js'; import {LEVELS as TOUGH} from './challenge.js';
// plays the known solution of every level by the rules, without power-ups
export function rules() {
  fitting(); assert(LEVELS.length >= 2000 && TOUGH.length >= 1000); const all = [...LEVELS, ...TOUGH]; assert.equal(new Set(all.map(l => l.split('|').slice(0, 5).join('|'))).size, all.length, 'a level twice');
  for (const l of TOUGH.slice(0, 30)) assert(!/[2MNfw]/.test(l.split('|')[4]), 'the first 30 challenge levels only use what levels 1 to 20 show');
  all.forEach((line, l) => {
    assert(/^\d+\|[2-8]\|\d\|([a-z]\d+)*\|[ .s12LMNfw/]+\|([0-2][0-9a-z])+$/.test(line), 'format ' + l); const L = parse(line), s = begin(L); assert(Object.keys(L.goals).length + (bees(s) ? 1 : 0) <= 3, 'more than three goals ' + l);
    const seen = [0]; for (const a of seen) for (const j of L.near[a]) if (!seen.includes(j)) seen.push(j); assert.equal(seen.length, L.cells.length, 'comb in pieces ' + l);
    const tidy = () => s.st.forEach((t, i) => { if (face(s, i)) for (const j of L.near[i]) assert(face(s, j) !== face(s, i), 'neighbours should have slid ' + l) }); tidy(); assert(!won(L, s));
    let tiles = s.st.join('').length;
    for (const [k, i] of L.way) {
      assert(!won(L, s) && s.tray[k] && isFree(L, s, i), 'move ' + l); tiles += s.tray[k].length; const steps = []; place(L, s, k, i, steps); tidy();
      for (const x of steps) if (x.k === 'clear') { assert(x.n >= NEED); tiles -= x.n } assert.equal(s.st.join('').length, tiles, 'tiles lost ' + l); assert(won(L, s) || !full(L, s), 'full ' + l);
    }
    assert(won(L, s), 'no solution ' + l);
  });
}
// the three stacks of the power-up meet their colour on the comb wherever the next twelve stacks allow it
export function fitting() {
  LEVELS.slice(0, 200).forEach((line, l) => {
    const L = parse(line), s = begin(L); for (const [k, i] of L.way.slice(0, L.way.length >> 1)) place(L, s, k, i);
    const meets = t => s.st.some((_, i) => isFree(L, s, i) && L.near[i].some(j => face(s, j) === t[t.length - 1])), could = Array.from({length: 12}, (_, n) => stackAt(L, s.drawn + n)).some(meets);
    dealFitting(L, s); assert(s.tray.length === 3 && s.tray.every(t => t)); assert.equal(meets(s.tray[0]), could, 'stacks do not fit ' + l);
  });
}
export async function solve(page, frame, level, challenge) {
  for (const [k, i] of parse((challenge ? TOUGH : LEVELS)[level]).way) for (const [f, n] of [['slot', k], ['cell', i]]) { const p = await frame.evaluate(([f, n]) => self.test[f](n), [f, n]); await page.touchscreen.tap(p[0], p[1]); await page.waitForTimeout(60) }
}
