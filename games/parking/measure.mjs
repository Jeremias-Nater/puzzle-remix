// node games/parking/measure.mjs [every nth level]   how often simulated players win the levels at the first try, by kind of level.
// The players are in players.mjs. make.mjs aims at the mean of careful and thinking; this uses other random numbers, so it is a check.
import {readFileSync} from 'node:fs'; import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads'; import {cpus} from 'node:os';
import * as R from './rules.js'; import {PLAYERS, wins, kind} from './players.mjs';
const level = n => R.read(JSON.parse(readFileSync(new URL(`levels/${n / R.CHUNK | 0}.json`, import.meta.url)))[n % R.CHUNK]);
if (isMainThread) {
  const step = +process.argv[2] || 1, list = []; for (let n = 0; n < R.COUNT; n++) if (step === 1 || n < 120 || n % step === 0 || (n + 1) % (step * 10) === 0 || (n + 1) % 50 === 0 && n % 3 === 0) list.push(n);
  const N = cpus().length, res = (await Promise.all(Array.from({length: N}, (_, k) => new Promise((ok, no) => new Worker(new URL(import.meta.url), {workerData: list.filter((_, i) => i % N === k)}).on('message', ok).on('error', no))))).flat();
  const pc = x => (100 * x).toFixed(0).padStart(4) + '%', groups = {}; for (const x of res) { const from = x.n < 19 ? '1-19' : x.n < 100 ? '20-100' : x.n < 1000 ? '101-1000' : '1001-5000'; (groups[kind(x.n).padEnd(11) + from] ||= []).push(x) }
  for (const g of Object.keys(groups).sort()) { const l = groups[g], avg = f => l.reduce((s, x) => s + f(x), 0) / l.length; console.log(g.padEnd(21), String(l.length).padStart(5), 'levels  mean' + pc(avg(x => x.mean)), '(lowest' + pc(Math.min(...l.map(x => x.mean))) + ', highest' + pc(Math.max(...l.map(x => x.mean))) + ')  careful' + pc(avg(x => x.careful)) + '  hasty' + pc(avg(x => x.hasty)) + '  thinking' + pc(avg(x => x.thinking)) + '  cars', Math.min(...l.map(x => x.cars)) + '-' + Math.max(...l.map(x => x.cars))) }
} else parentPort.postMessage(workerData.map(n => { const s = level(n), r = R.rng(n * 31 + 99), out = {n, cars: R.left(s)}; for (const k in PLAYERS) { out[k] = wins(s, k, r, k === 'careful' ? 200 : 100) } out.mean = (out.careful + out.thinking) / 2; return out }));
