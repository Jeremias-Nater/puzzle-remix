// Which game comes next. No screen in here, so tools/test.mjs can check it.
export const BREAK = 30, LONGEST = 120, HARD_GAP = 3, RARELY = 8; // HARD_GAP: hard levels are at least this many levels apart, if another game has a normal one
// number: levels finished   current: the game that is on or comes next
// wins, last: per game, how many rooms its wins built and when the last one was   paused: per game on a break, the number at which it returns
// breaks: per game, how long its last break was, until a level of it is won   played: the game a level was started of last   alt: the other game offered beside it
// hard: per game, how hard its next level is (0, 1, 2)   lastHard: the number of the last hard level
// tough: per game, how hard its next challenge level is, 0 without such levels   mode: per game, its challenge is on
// quiet: per game, after "not now": for how many more hard wins its challenge isn't offered
// plays: per game, how many levels of it were started (not counting the same one again)
// less: per game shown less often, {n: how many rounds it is left out, left: how many of them are still to come, at: the number when that was chosen}
export const fresh = () => ({less: {}, number: 0, current: null, wins: {}, last: {}, paused: {}, breaks: {}, hard: {}, lastHard: -99, tough: {}, mode: {}, quiet: {}});
export const QUIET = 2, inMode = (s, id) => !!(s.mode[id] && s.tough[id]), hardOf = (s, id) => (inMode(s, id) ? s.tough : s.hard)[id] || 0;
// a level of game id was won (asked before advance()): offer its challenge now?
export function offers(s, id) { if (!s.tough[id] || inMode(s, id) || !s.hard[id]) return false; if (s.quiet[id] > 0) { s.quiet[id]--; return false } return true }
export const isPaused = (s, id) => (s.paused[id] ?? -1) > s.number;
export const active = (s, ids) => { const a = ids.filter(id => !isPaused(s, id)); return a.length ? a : ids };
// "not this game for now": it stays away for a while and then turns up again by itself. Sent away again without a win in between,
// it stays away twice as long. The player is told none of this. Returns how to take it back, or null for the last game left
export function rest(s, ids, id) {
  if (isPaused(s, id) || active(s, ids).length < 2) return null;
  const was = s.breaks[id], n = Math.min(LONGEST, was ? was * 2 : BREAK); s.breaks[id] = n; s.paused[id] = s.number + n; if (s.current === id) goTo(s, other(s, ids));
  return () => { delete s.paused[id]; if (was) s.breaks[id] = was; else delete s.breaks[id] };
}
export function goTo(s, id) { s.current = id }
// for choosing a game: the most played ones first, those never played in the order of games.json
export const favourites = (s, ids) => [...ids].sort((a, b) => (s.plays?.[b] || 0) - (s.plays?.[a] || 0));
// by hand: play a level of this game now, also if it is on a break
export function pick(s, id) { delete s.paused[id]; s.current = id }
// for the menu: the game after id, round and round, games on a break last, without `but`. null if there is none
export const following = (s, ids, id, but) => { const l = [...ids.filter(x => !isPaused(s, x)), ...ids.filter(x => isPaused(s, x))], at = l.indexOf(id); return [...l.slice(at + 1), ...l.slice(0, at + 1)].find(x => x !== but) || null };
// the next game to offer in the menu, going round after id, without `but`; games shown less often are left out for some rounds. null if there is none
export function offer(s, ids, id, but) {
  for (let x = following(s, ids, id, but); ; x = following(s, ids, x, but)) { const l = x && s.less[x]; if (!l) return x; if (l.left <= 0) { l.left = l.n; return x } l.left-- }
}
// "show less often": the game is left out for 2 rounds, next time 4, at most 8. Every level of it won takes one step back. Returns how to take it back
export function less(s, id) {
  const was = s.less[id], n = Math.min(RARELY, was ? was.n * 2 : 2); s.less[id] = {n, left: n, at: s.number};
  return () => { if (was) s.less[id] = was; else delete s.less[id] };
}
// another game: one of the two that were not on for the longest time
export function other(s, ids, rnd = Math.random) {
  const at = id => Math.max(s.last[id] ?? -1, s.less[id]?.at ?? -1) + (s.less[id]?.n || 0) * ids.length; // shown less often: counts as played later
  let a = active(s, ids).filter(id => id !== s.current).sort((x, y) => at(x) - at(y)); if (!a.length) return active(s, ids)[0];
  if (s.number + 1 - s.lastHard < HARD_GAP) { const easy = a.filter(id => !hardOf(s, id)); if (easy.length) a = easy }
  else { const hard = a.filter(id => hardOf(s, id)); if (hard.length > 1) a = hard } // several are waiting: one now, so that they never pile up
  return a[a.length > 2 ? rnd() * 2 | 0 : 0];
}
// a level is over (won or skipped): goes on to the next game and returns it. hard: how hard the next level of the game just played is, tough: the next one of its challenge
export function advance(s, ids, won, rnd, hard = 0, tough = 0) {
  s.number++; if (hardOf(s, s.current)) s.lastHard = s.number; s.hard[s.current] = hard; s.tough[s.current] = tough; if (won) { s.wins[s.current] = (s.wins[s.current] || 0) + 1; delete s.breaks[s.current]; const l = s.less[s.current]; if (l && (l.n /= 2) < 2) delete s.less[s.current] } s.last[s.current] = s.number;
  goTo(s, other(s, ids, rnd));
  return s.current;
}
