// Which game comes next. No screen in here, so tools/test.mjs can check it.
export const PAUSE_AFTER = 3, PAUSE_FOR = 20, MAX_MORE = 5;
// number: levels finished   current: the game that is on or comes next   more: levels of it the player still asked for
// wins, last: per game, how many and when   paused: per game, the number at which it returns
// picked: games the player chose or extended by hand, the latest first
export const fresh = () => ({number: 0, current: null, more: 0, wins: {}, last: {}, paused: {}, picked: []});
export const isPaused = (s, id) => (s.paused[id] ?? -1) > s.number;
export const active = (s, ids) => { const a = ids.filter(id => !isPaused(s, id)); return a.length ? a : ids };
export const canPause = (s, ids, id) => (s.wins[id] || 0) >= PAUSE_AFTER && !isPaused(s, id) && active(s, ids).length > 1;
export function goTo(s, id) { if (s.current !== id) s.more = 0; s.current = id }
// by hand: play this game now, n levels of it from here on
export function pick(s, id, n = 1) { delete s.paused[id]; s.current = id; s.more = Math.max(0, Math.min(MAX_MORE, n) - 1); s.picked = [id, ...s.picked.filter(x => x !== id)] }
export function front(s, id) { s.picked = [id, ...s.picked.filter(x => x !== id)] }
// for the menu: what was chosen by hand first, then the rest as they are in the list, paused ones last
export const order = (s, ids) => { const rank = id => (isPaused(s, id) ? 1e6 : 0) + (s.picked.includes(id) ? s.picked.indexOf(id) : 1e3 + ids.indexOf(id)); return [...ids].sort((a, b) => rank(a) - rank(b)) };
// another game: one of the two that were not on for the longest time
export function other(s, ids, rnd = Math.random) {
  const a = active(s, ids).filter(id => id !== s.current).sort((x, y) => (s.last[x] ?? -1) - (s.last[y] ?? -1)); if (!a.length) return active(s, ids)[0];
  return a[a.length > 2 ? rnd() * 2 | 0 : 0];
}
// a level is over (won or skipped): goes on to the next game and returns it
export function advance(s, ids, won, rnd) {
  s.number++; if (won) s.wins[s.current] = (s.wins[s.current] || 0) + 1; s.last[s.current] = s.number;
  if (s.more > 0 && !isPaused(s, s.current)) s.more--; else goTo(s, other(s, ids, rnd));
  return s.current;
}
