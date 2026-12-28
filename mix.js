// Which game comes next. No screen in here, so tools/test.mjs can check it.
export const BREAK = 30, LONGEST = 120;
// number: levels finished   current: the game that is on or comes next
// wins, last: per game, how many and when   paused: per game on a break, the number at which it returns
// breaks: per game, how long its last break was, until a level of it is won   picked: games the player chose or extended by hand, the latest first
export const fresh = () => ({number: 0, current: null, wins: {}, last: {}, paused: {}, breaks: {}, picked: []});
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
// by hand: play a level of this game now
export function pick(s, id) { delete s.paused[id]; s.current = id; s.picked = [id, ...s.picked.filter(x => x !== id)] }
export function front(s, id) { s.picked = [id, ...s.picked.filter(x => x !== id)] }
// for the menu: what was chosen by hand first, then the rest as they are in the list, games on a break last
export const order = (s, ids) => { const rank = id => (isPaused(s, id) ? 1e6 : 0) + (s.picked.includes(id) ? s.picked.indexOf(id) : 1e3 + ids.indexOf(id)); return [...ids].sort((a, b) => rank(a) - rank(b)) };
// another game: one of the two that were not on for the longest time
export function other(s, ids, rnd = Math.random) {
  const a = active(s, ids).filter(id => id !== s.current).sort((x, y) => (s.last[x] ?? -1) - (s.last[y] ?? -1)); if (!a.length) return active(s, ids)[0];
  return a[a.length > 2 ? rnd() * 2 | 0 : 0];
}
// a level is over (won or skipped): goes on to the next game and returns it
export function advance(s, ids, won, rnd) {
  s.number++; if (won) { s.wins[s.current] = (s.wins[s.current] || 0) + 1; delete s.breaks[s.current] } s.last[s.current] = s.number;
  goTo(s, other(s, ids, rnd));
  return s.current;
}
