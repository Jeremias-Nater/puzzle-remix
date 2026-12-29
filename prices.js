// What power-ups and skipping cost. n = levels won in total (skipped ones don't count). No screen in here, so tools/test.mjs can check it.
// Every game names a price from BASE. From 100 wins on all prices keep pace with what the shops pay for a win (skyline/rules.js), so
// that a thing always costs about as many wins as it does at 100. A new shop makes them 5 or 10 dearer at most.
import {shops} from './skyline/rules.js';
export const BASE = [5, 15, 25, 40, 50], SKIP = 60, REST = 40; // REST: how much more than a skip it costs to send a game away
const FROM = 100, LATER = 70; // LATER: the price of a skip at 100 wins
// {5: ..., 15: ..., skip, rest}: goes to the games with `start` and `pause`
export function prices(n) {
  const k = n < FROM ? 1 : shops(n) / shops(FROM), grown = p => Math.round(p * k / 5) * 5, skip = n < FROM ? SKIP : grown(LATER);
  return {...Object.fromEntries(BASE.map(p => [p, grown(p)])), skip, rest: skip + grown(REST)};
}
// to change the other game that the menu offers, this time or for longer: about what a normal win pays
export const swapPrice = n => Math.max(5, Math.round(shops(n) / 5) * 5);
