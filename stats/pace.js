// How often phones may report. Cloudflare's free plan writes 100,000 rows a day; a report costs two (written, and deleted once it
// is summed up), so BUDGET leaves room for the sums. With few players every phone reports about once a minute of play.
export const BUDGET = 40000, EVERY = 600, SOONEST = 60, RAREST = 6 * 3600; // EVERY: seconds between two looks (the cron trigger)
const DAY = 86400;
// was: {next, used, day}, n: reports since the last look, now: seconds. Returns the new row
export function pace(was, n, now) {
  const day = Math.floor(now / DAY), used = (was.day === day ? was.used : 0) + n, looks = Math.max(1, (DAY - now % DAY) / EVERY), may = Math.max(0, BUDGET - used) / looks; // reports that fit until the next look, if all looks until midnight UTC get the same
  const want = may ? was.next * n / may : RAREST; // twice the wait makes about half the reports
  const next = Math.round(Math.min(RAREST, Math.max(SOONEST, want, was.next / 2))); // rarer at once, more often step by step
  return {next, used, day, full: used >= BUDGET ? 1 : 0};
}
