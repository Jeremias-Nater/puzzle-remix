// Plays levels to the end with everything moving, but without a screen: every play has to come to rest, whatever the speed of the player and the phone.
// node play-test.mjs [--challenge] [first level] [step]: more levels than test.mjs takes, on all processors
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads'; import {readFileSync} from 'node:fs'; import {cpus} from 'node:os';
import LEVELS from './levels.js'; import CHALLENGE from './challenge.js'; import {APART, parse, go, free, won, lost} from './rules.js'; import {createShow} from './show.js'; import {CELL, FUNNEL} from './scene.js'; import {Quaternion, Vector3} from './three.js'; import {rng} from './bot.mjs';
const ABC = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', read = file => readFileSync(new URL(file, import.meta.url), 'utf8').trim().split('\n').map(l => [...l].map(q => ABC.indexOf(q)));
const ways = [read('solutions.txt'), read('challenge-solutions.txt')], sets = [LEVELS, CHALLENGE]; // the challenge levels are numbered from APART on
export const KINDS = [[.3, 1 / 20], [.3, 1 / 60], [.8, 1 / 60], [.8, 1 / 20], [1.6, 1 / 120], [0, 1 / 30]], LIMIT = 90; // seconds from tap to tap, seconds per frame; how long the marbles may take after the last tap
const nothing = () => {};
// one play, with chance that can be repeated. wild: any box instead of the known way, which mostly loses. Returns {end: seconds after the last tap or Infinity, far: marbles that were not at the opening when they went onto the belt}
export function play(l, [pace, dt], wild = false) {
  const set = +(l >= APART), way = ways[set][l % APART], chance = Math.random, r = rng(l * 31 + pace * 1000 + dt * 1e5 + wild); Math.random = r;
  try {
    const s = parse(sets[set][l % APART]), view = {Quaternion, Vector3, burst: nothing, begin: nothing, put: nothing, label: nothing, turned: nothing, turnOf: () => 0, cellAt: (x, z) => [(x - (s.c - 1) / 2) * CELL, (z - s.r + .5) * CELL]};
    const show = createShow(view, {clink: nothing, land: nothing, full: nothing, crack: nothing}), seen = new Set; show.reset(s); let t = 0, next = .2, last = 0, k = 0, far = 0;
    for (;;) {
      show.advance(dt); show.draw(new Set, null, 0); t += dt; for (const m of show.marbles()) if (m.st === 'enter' && !seen.has(m)) { seen.add(m); if (m.z0 < FUNNEL.gate - .3) far++ }
      const over = won(s) || lost(s); if (!over && t >= next) { const f = free(s), i = wild ? f[r() * f.length | 0] : way[k++]; show.pour(i, go(s, i)); next = t + pace; last = t; continue }
      if (over && (won(s) ? show.idle() : show.stuck())) return {end: t - last, far}; if (t - last > LIMIT) return {end: Infinity, far};
    }
  } finally { Math.random = chance }
}
if (!isMainThread && workerData?.plays) parentPort.postMessage(workerData.plays.map(([l, k, wild]) => [l, k, wild, play(l, KINDS[k], wild)]));
else if (isMainThread && process.argv[1] === new URL(import.meta.url).pathname) {
  const args = process.argv.slice(2), tough = args[0] === '--challenge' && !!args.shift(), [first = 0, step = 1] = args.map(Number), base = tough ? APART : 0, all = []; for (let l = base + first; l < base + sets[+tough].length; l += step) for (let k = 0; k < KINDS.length; k++) all.push([l, k, false]), k < 2 && all.push([l, k, true]);
  const n = cpus().length, results = (await Promise.all(Array.from({length: n}, (_, i) => new Promise((ok, no) => new Worker(new URL(import.meta.url), {workerData: {plays: all.filter((_, k) => k % n === i)}}).on('message', ok).on('error', no))))).flat(), bad = results.filter(r => r[3].end === Infinity);
  console.log(results.length, 'plays,', bad.length, 'never ended, longest', Math.max(...results.filter(r => r[3].end < Infinity).map(r => r[3].end)).toFixed(1) + ' s,', results.reduce((a, r) => a + r[3].far, 0), 'marbles went onto the belt from afar'); for (const [l, k, wild] of bad.slice(0, 20)) console.log(tough ? 'challenge level' : 'level', l - base + 1, 'pace', KINDS[k].map(x => +x.toFixed(3)).join(), wild ? 'wild' : ''); process.exit(bad.length ? 1 : 0);
}
