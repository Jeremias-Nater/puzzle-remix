// What power-ups and skipping cost. n = levels won in total (skipped ones don't count). No screen in here, so tools/test.mjs can check it.
// All prices keep pace with what the shops pay for a win (skyline/rules.js), so that a thing goes on costing about as many wins: power-ups,
// going on after a loss, skipping and sending a game away from 30 wins on, staying in a challenge from 100 on. A new shop makes them 5 or 10 dearer at most.
import {shops} from './skyline/rules.js';
// Every game names a step from BASE for a power-up or for going on after a loss; it costs POWER times that at first
export const BASE = [5, 15, 25, 40, 50], POWER = 2, SKIP = 60, REST = 40; // REST: how much more than a skip it costs to send a game away
const EARLY = 30, FROM = 100;
const grown = (p, n, from) => Math.round(p * Math.max(1, shops(n) / shops(from)) / 5) * 5;
// {power: {5: ..., 15: ...}, skip, rest, 5: ..., 40: ...}: goes to the games with `start` and `pause`. The steps outside `power` are the
// single prices: 40 is what staying in a challenge costs, and a game with a kit from before 14, e.g. out of the offline copy, stays with them
export function prices(n) {
  const list = (times, from) => Object.fromEntries(BASE.map(p => [p, grown(p * times, n, from)]));
  return {...list(1, FROM), power: list(POWER, EARLY), skip: grown(SKIP, n, EARLY), rest: grown(SKIP + REST, n, EARLY)};
}
// to change the other game that the menu offers, this time or for longer: about what a normal win pays
export const swapPrice = n => Math.max(5, Math.round(shops(n) / 5) * 5);
