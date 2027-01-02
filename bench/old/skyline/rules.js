// The rules of the skyline, without any drawing, so tools/test.mjs can check them. n = levels won in total (skipped ones don't count).
export const PER = 500, RING = 12; // rooms in a tower, rooms in one turn
// Shops come in groups of 5. The groups take 10, 20, 30, 40, 50, then always 60 wins. Every shop pays 1 coin on every win, forever; nothing else pays coins.
export const shops = n => { let k = 0, m = n, z; while (m > (z = Math.min(60, 10 * (k + 1)))) { m -= z; k++ } return k * 5 + Math.floor(m / (z / 5)) };
export const TIMES = [1, 1.5, 2], TOUGH = [1, 2, 3]; // what a win pays per shop: more on a hard and a super hard level, and more again in a challenge (TOUGH)
export const pay = (n, hard = 0, tough = false) => Math.ceil(shops(n) * (tough ? TOUGH : TIMES)[hard]); // n: rooms, with the ones this win builds
export const opens = n => n > 0 && shops(n) > shops(n - 1); // win n brings a shop
const POP = [0];
export const people = n => { while (POP.length <= n) POP.push(POP[POP.length - 1] + 3 + shops(POP.length)); return POP[n] };
const RANK = [[0, 'Camp', 'Zeltplatz'], [40, 'Hamlet', 'Weiler'], [200, 'Village', 'Dorf'], [1000, 'Small town', 'Kleinstadt'], [4000, 'Town', 'Stadt'], [12000, 'City', 'Grossstadt'], [100000, 'Metropolis', 'Metropole'], [400000, 'Megacity', 'Megacity']];
export const rank = n => { const r = RANK.filter(x => people(n) >= x[0]).pop(); return {en: r[1], de: r[2]} };
const SHOP = [['The bakery', 'Die Bäckerei'], ['The flower shop', 'Der Blumenladen'], ['The cinema', 'Das Kino'], ['The bookshop', 'Der Buchladen'], ['The ice cream parlour', 'Die Eisdiele'], ['The toy shop', 'Der Spielzeugladen'], ['The café', 'Das Café'], ['The record shop', 'Der Plattenladen'], ['The pizzeria', 'Die Pizzeria'], ['The barber', 'Der Coiffeur'], ['The tea house', 'Das Teehaus'], ['The bike shop', 'Der Veloladen']];
export const shopName = n => { const s = SHOP[(shops(n) - 1) % SHOP.length]; return {en: s[0], de: s[1]} };
// The rooms in the order they were won. `list` is what was saved. Wins it doesn't know, e.g. from before there was a skyline, are
// spread evenly and come first.
export function rooms(list, wins) {
  const have = {}; for (const id of list) have[id] = (have[id] || 0) + 1;
  const rest = Object.keys(wins).flatMap(id => { const k = Math.max(0, wins[id] - (have[id] || 0)); return Array.from({length: k}, (_, i) => [(i + .5) / k, id]) });
  return [...rest.sort((a, b) => a[0] - b[0]).map(x => x[1]), ...list];
}
// A win that builds two rooms is noted twice.
export const builds = tough => tough ? 2 : 1; // rooms per win
// Is room k the second one of a win? seq: the games of the rooms, lvl: their levels, as noted. Wins from before a game built two are noted once
export const second = (seq, lvl, k) => { let i = k; if (!(lvl[k] < 0)) return false; while (i && seq[i - 1] === seq[k] && lvl[i - 1] === lvl[k]) i--; return (k - i) % 2 === 1 };
export const noted = (level, tough) => tough ? -1 - level : level; // challenge levels are noted as -1, -2, -3 ...
// The level that was won in each room, counted from 0. known: per game the levels of its last wins, {"piggy": [0, 1, 3]}. For wins
// from before levels were saved: as if none had been skipped
export function levels(list, known = {}) {
  const all = {}, at = {}; for (const id of list) all[id] = (all[id] || 0) + 1;
  return list.map(id => { const i = at[id] = (at[id] ?? -1) + 1, k = Array.isArray(known[id]) ? known[id] : []; return k[i - all[id] + k.length] ?? i });
}
// saved as {"games": ["snake", "hole"], "rooms": "0101"}: one character per room
export const pack = list => { const games = [...new Set(list)]; return JSON.stringify({games, rooms: list.map(id => String.fromCharCode(48 + games.indexOf(id))).join('')}) };
export const unpack = text => { try { const {games, rooms} = JSON.parse(text); return [...rooms].map(c => games[c.charCodeAt(0) - 48]).filter(Boolean) } catch (e) { return [] } };
// sunrise and sunset for today, for central Europe
export const sunTimes=()=>{const d=new Date(),y=d.getFullYear(),n=(d-new Date(y,0,0))/864e5,dec=-.409*Math.cos(2*Math.PI*(n+10)/365),h=Math.acos(-Math.tan(.822)*Math.tan(dec))*12/Math.PI,off=m=>new Date(y,m,1).getTimezoneOffset(),noon=12.45+(d.getTimezoneOffset()<Math.max(off(0),off(6))?1:0);return[noon-h,noon+h]};
// dark enough for the night look, .55 hours after sunset; the menu asks before the skyline is there
export const isNight = (d = new Date()) => { const h = d.getHours() + d.getMinutes() / 60, [a, b] = sunTimes(); return Math.min(h - a, b - h) < -.55 };
