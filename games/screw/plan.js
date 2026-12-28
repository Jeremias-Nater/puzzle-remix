// What is easy to change: prices and which levels are hard. Nothing here touches the levels themselves.
export const COUNT = 5000, CHALLENGE = 1000, FILE = 1000; // normal levels; challenge levels, which follow them in the files as number COUNT and up; how many are in one file of levels/
export const PRICE = {undo: 5, tip: 15, drill: 40};
// 0 normal, 1 hard, 2 super hard, by the level counted from 0. Puzzle Remix's rule: 20, 30, 40 ... are hard, every 50th is super hard.
// Challenge levels are all hard, every 10th is super hard
export const grade = l => l >= COUNT ? (l - COUNT) % 10 === 9 ? 2 : 1 : l < 19 ? 0 : l % 50 === 49 ? 2 : l % 10 === 9 ? 1 : 0;
// How many of 100 attentive players should win at the first try, from and to, by grade. make-levels.mjs builds levels to this
export const WINS = [[80, 100], [40, 60], [27, 38]];
// stars by moves: 3 for the shortest way and a few more, 2 for up to half as many again
export const stars = (n, par) => n <= par + 2 + Math.floor(par / 8) ? 3 : n <= par * 1.5 + 3 ? 2 : 1;
