// Which game comes next. No screen in here, so tools/test.mjs can check it.
// state: {number: levels finished, current: id, run: levels of it in a row, want: {id: 1-5}, wins: {id: n}, paused: {id: number at which it returns}}
export const MAX_RUN = 5, PAUSE_AFTER = 3, PAUSE_FOR = 20;
export const fresh = () => ({number: 0, current: null, run: 0, want: {}, wins: {}, paused: {}, last: {}});
export const isPaused = (s, id) => (s.paused[id] ?? -1) > s.number;
export const active = (s, ids) => { const a = ids.filter(id => !isPaused(s, id)); return a.length ? a : ids };
export const canPause = (s, ids, id) => (s.wins[id] || 0) >= PAUSE_AFTER && !isPaused(s, id) && active(s, ids).length > 1;
export const canRepeat = s => s.run < MAX_RUN;
// another game: one of the two that were not on for the longest time
export function other(s, ids, rnd = Math.random) {
  const a = active(s, ids).filter(id => id !== s.current).sort((x, y) => (s.last[x] ?? -1) - (s.last[y] ?? -1)); if (!a.length) return active(s, ids)[0];
  return a[a.length > 2 ? rnd() * 2 | 0 : 0];
}
// after a finished level
export const following = (s, ids, rnd) => !isPaused(s, s.current) && ids.includes(s.current) && s.run < (s.want[s.current] || 1) ? s.current : other(s, ids, rnd);
export function finished(s, id) { s.number++; s.wins[id] = (s.wins[id] || 0) + 1; s.last[id] = s.number; s.run++ }
export function skipped(s, id) { s.number++; s.last[id] = s.number; s.run++ }
export function goTo(s, id) { if (s.current !== id) s.run = 0; s.current = id }
