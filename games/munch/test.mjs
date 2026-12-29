import assert from 'node:assert'; import {readFileSync} from 'node:fs'; import {COUNT, CHALLENGE, LATE, hard, tough, SHAPES, parse, format, grid, fits, eater, reach, eat, clone, solved} from './rules.js'; import {times} from './player.mjs';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8').trim().split('\n'), steps = f => read(f).map(l => l.split(' ').map(m => [...m.replace('!', '').split(',').map(Number), m.endsWith('!')]));
const levels = read('levels.txt'), ways = steps('solutions.txt'), levels2 = read('challenge.txt'), ways2 = steps('challenge-solutions.txt');
// every level of a set is well formed and can be won
function play(levels, ways) {
  assert.equal(ways.length, levels.length); levels.forEach((line, l) => {
    const s = parse(line); assert.equal(format(s), line, 'format ' + l); assert(s.secs || !l, 'time ' + l); assert(s.c <= 7 && s.r <= 9, 'size ' + l);
    const used = Array(s.c * s.r).fill(0); for (const [x, y] of s.walls) used[y * s.c + x]++; for (const g of s.gums) for (const [x, y] of SHAPES[g.shape]) { assert(g.x + x < s.c && g.y + y < s.r); used[(g.y + y) * s.c + g.x + x]++ } assert(used.every(n => n < 2), 'overlap ' + l);
    for (const m of s.mons) { assert(m.at + m.len <= ('tb'.includes(m.side) ? s.c : s.r), 'rim ' + l); assert(!s.mons.some(q => q !== m && q.side === m.side && q.at < m.at + m.len && m.at < q.at + q.len), 'monsters ' + l) }
    for (const [i, x, y, bite] of ways[l]) { const a = grid(s), g = s.gums[i]; assert(!g.gone && g.ice <= s.eaten && reach(s, a, i).some(p => p[0] === x && p[1] === y), 'slide ' + l); g.x = x; g.y = y; if (bite) { assert(eater(s, a, i, x, y), 'bite ' + l); eat(s, i) } }
    assert(solved(s), 'not solved ' + l);
  });
}
// plays every level to the end by the rules of the game, without power-ups
export function rules() {
  assert.equal(levels.length, COUNT); assert.equal(levels2.length, CHALLENGE); assert.equal(new Set([...levels, ...levels2]).size, COUNT + CHALLENGE); play(levels, ways); play(levels2, ways2);
  levels2.forEach((line, l) => { // things come one at a time, and no level is longer than 3 minutes
    const s = parse(line), has = {way: s.gums.some(g => g.way), ice: s.gums.some(g => g.ice), wall: s.walls.length, inner: s.gums.some(g => g.inner), sleep: s.mons.some(m => m.sleep), cookie: s.gums.some(g => g.color === 'x')};
    for (const k in has) assert(!has[k] || l >= LATE[k], k + ' in challenge level ' + l); assert(s.secs <= 180, 'long challenge level ' + l);
  });
  // how hard: slides that don't end in a bite, and the share of simulated players that win at the first try
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length, all = [...levels.keys()], slides = (k, from) => mean(all.filter(l => l >= from && hard(l) === k && (k || l % 10)).map(l => ways[l].filter(m => !m[3]).length));
  assert(slides(0, 100) > 3 && slides(0, 100) < 4 && slides(1, 100) > 7 && slides(2, 100) > slides(1, 100) + 2, 'slides');
  for (const [k, few, many, some] of [[0, .8, 1, [33, 104, 317, 555, 742, 931, 1104, 1333, 1672, 1958]], [1, .4, .68, [29, 119, 309, 529, 759, 989, 1129, 1389, 1719, 1989]], [2, .25, .48, [49, 199, 449, 749, 999, 1249, 1499, 1849, 1999]]]) {
    const won = mean(some.map(l => { const s = parse(levels[l]); assert.equal(hard(l), k); return times(s, l + 5000, 40).filter(t => t <= s.secs).length / 40 })); assert(won >= few && won <= many, `first tries won, ${k}: ${won}`);
  }
  for (const [k, few, many, some] of [[1, .4, .62, [0, 14, 45, 120, 333, 578, 802, 998]], [2, .25, .48, [9, 29, 119, 349, 609, 799, 999]]]) {
    const won = mean(some.map(l => { const s = parse(levels2[l]); assert.equal(tough(l), k); return times(s, l + 7000, 40).filter(t => t <= s.secs).length / 40 })); assert(won >= few && won <= many, `first tries won, challenge, ${k}: ${won}`);
  }
  const s = parse('4x4;;a5@1,1| b0@0,0*1 b0@3,3;t03a l01b;60'); // the rules themselves
  assert(!eater(s, grid(s), 0, 1, 1)); assert(eater(s, grid(s), 0, 1, 0)); assert(!eater(s, grid(s), 0, 2, 0)); assert.equal(reach(s, grid(s), 1).length, 1); assert.equal(reach(s, grid(s), 0).length, 3); assert(!fits(s, grid(s), 0, 2, 2)); const t = clone(s); eat(t, 0); assert(reach(t, grid(t), 1).length > 1 && !s.gums[0].gone);
  const q = parse('3x3;1,0;b0@0,0 x0@2,0;t01b;60'); assert(eater(q, grid(q), 0, 0, 0) && !eater(q, grid(q), 1, 2, 0) && !solved(q) && !fits(q, grid(q), 0, 1, 0)); eat(q, 0); assert(solved(q)); // a cookie may stay
}
export async function solve(page, frame, level, challenge = false) { // drags the gummies along their way
  await frame.waitForFunction(([l, c]) => self.test.ready(l, c), [level, challenge]); const s = parse((challenge ? levels2 : levels)[level]);
  for (const [i, x, y, bite] of (challenge ? ways2 : ways)[level]) {
    const all = reach(s, grid(s), i), path = []; for (let k = all.findIndex(p => p[0] === x && p[1] === y); k >= 0; k = all[k][2]) path.unshift(all[k]);
    const spots = await frame.evaluate(([i, path]) => path.map(p => self.test.grip(i, p[0], p[1])), [i, path]);
    await page.mouse.move(...spots[0]); await page.mouse.down(); for (const p of spots.slice(1)) await page.mouse.move(...p); await page.mouse.up();
    s.gums[i].x = x; s.gums[i].y = y; if (bite) eat(s, i);
    const g = (await frame.evaluate(() => self.test.state()))[i]; assert.deepEqual(g, s.gums[i].gone ? null : [x, y, s.gums[i].color], 'on the screen, level ' + level); await page.waitForTimeout(30);
  }
}
