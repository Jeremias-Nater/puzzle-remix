// The piles: symmetrical figures in layers, made by chance from a few outlines. Only make-levels.mjs uses this
import {E, cover} from './rules.js';
const abs = Math.abs, M = { // u and v from -1 to 1
  full: () => true, disc: (u, v) => u * u + v * v < 1.08, diamond: (u, v) => abs(u) + abs(v) < 1.12, ring: (u, v) => { const d = Math.max(abs(u), abs(v)); return d > .5 }, hoop: (u, v) => { const d = u * u + v * v; return d < 1.15 && d > .3 },
  cross: (u, v) => abs(u) < .38 || abs(v) < .34, ex: (u, v) => abs(abs(u) - abs(v)) < .42, heart: (u, v) => { const y = -v * 1.15 + .12, x = u * 1.15; return (x * x + y * y - .9) ** 3 - 2.2 * x * x * y * y * y < .05 }, glass: (u, v) => abs(u) < .32 + abs(v) * .75, vase: (u, v) => abs(u) < 1.02 - abs(v) * .7 + .25 * Math.cos(v * 6),
  up: (u, v) => abs(u) < (v + 1.25) / 2, down: (u, v) => abs(u) < (1.25 - v) / 2, wings: (u, v) => abs(u) > .3 && abs(v) < .45 + abs(u) * .55 || abs(u) < .2 && abs(v) < .7, H: (u, v) => abs(u) > .5 || abs(v) < .25, U: (u, v) => abs(u) > .5 || v > .45, crown: (u, v) => v > -.05 || abs((abs(u) * 2.5 + .25) % 1 - .25) < .28, tree: (u, v) => v > .7 ? abs(u) < .3 : abs(u) < ((v + 1) * 1.6 % .95) * .55 + (v + 1) * .3 + .1,
  isles: (u, v) => abs(u) > .25 && abs(v) > .22, rows: (u, v) => abs((v + 1) * 2 % 1 - .5) < .4, cols: (u, v) => abs(u) > .66 || abs(u) < .3, star: (u, v) => abs(u) + abs(v) < .85 || abs(u) < .2 || abs(v) < .18, S: (u, v) => abs(v) > .6 || abs(v) < .2 || (v < 0 ? u < -.4 : u > .4), key: (u, v) => v < -.05 ? u * u + (v + .5) ** 2 * 3 < .8 : abs(u) < .28,
};
export const NAMES = Object.keys(M);
// tiles: about how many; wide, high: at most, in tiles; layers; piles: strips in which each tile lies on the one before
export function pile(r, {tiles, wide = 7, high = 8.5, layers = 3, piles = 0, only}) {
  const names = only || NAMES, W = wide - (r() < .3 ? 1 : 0), strip = piles ? 1.35 : 0, H = Math.min(high - strip, Math.max(3, Math.round((high - strip) * (.72 + .28 * r()) * 2) / 2)), t = [], X = (wide - 1) / 2 * E, name = names[r() * names.length | 0], point = name === 'S'; let f = M[name];
  const at = (z, x, y) => t.some(q => q.z === z && abs(q.x - x) < E && abs(q.y - y) < E); let shift = [0, 0];
  for (let z = 0; z < layers; z++) {
    if (z) { const o = [[4, 4], [4, 0], [0, 4], [4, 4], [0, 0], [4, 4]][r() * 6 | 0]; shift = [(shift[0] + o[0]) % 8, (shift[1] + o[1]) % 8]; if (r() < .35) f = M[names[r() * names.length | 0]] }
    const k = z ? 1 - .1 * z - .1 * r() : 1, cols = W - (shift[0] ? 1 : 0), rows = Math.floor(H - (shift[1] ? .5 : 0)), keep = z ? .62 + .38 * r() : 1, x0 = X - (cols - 1) / 2 * E, w = W / 2, h = H / 2;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = x0 + i * E, y = shift[1] + j * E, u = (x - X) / E / Math.max(.5, w - .5) / k, v = (y / E - (H - 1) / 2) / Math.max(.5, h - .5) / k; if (!f(u, v) || abs(u) > 1.05 || abs(v) > 1.08) continue; if (x > X && !point) continue;
      if (z && !t.some(q => q.z < z && abs(q.x - x) < E && abs(q.y - y) < E)) continue; if (r() > keep) continue; t.push({x, y, z}); if (!point && x < X) t.push({x: 2 * X - x, y, z});
    }
  }
  // down to the wanted number, from the top layers, both sides alike
  const pairs = q => t.filter(p => p === q || !point && p.z === q.z && p.y === q.y && p.x === 2 * X - q.x), body = tiles - piles * 6; for (let n = 0; t.length > body && n < 400; n++) { const top = cover(t).on, l = t.filter((_, i) => !top[i].length); const p = pairs(l[r() * l.length | 0]); if (t.length - p.length < body - 1) { if (n > 380) break; if (p.length > 1) continue } for (const q of p) t.splice(t.indexOf(q), 1) }
  if (piles) { // below the figure: strips to the left and right
    const y = Math.max(...t.map(q => q.y)) + E + 3, n = 3 * piles; for (let i = 0; i < n; i++) t.push({x: i * 2, y, z: i}, {x: 2 * X - i * 2, y, z: i}); if (n * 2 > X - 5) return null }
  for (let n = 0; t.length % 3 && n < 60; n++) { const on = cover(t).on, l = t.filter((q, i) => !on[i].length && q.y <= H * E); if (!l.length) return null; const m = t.length % 3, c = l.filter(q => pairs(q).length === m); const q = c.length ? c[r() * c.length | 0] : l[r() * l.length | 0]; for (const p of pairs(q)) t.splice(t.indexOf(p), 1) }
  if (t.length % 3 || t.length < 9) return null; const x0 = Math.min(...t.map(q => q.x)), y0 = Math.min(...t.map(q => q.y)); for (const q of t) { q.x -= x0; q.y -= y0 } if (Math.max(...t.map(q => q.x)) > (wide - 1) * E || Math.max(...t.map(q => q.y)) > 60) return null;
  const zs = [...new Set(t.map(q => q.z))].sort((a, b) => a - b); for (const q of t) q.z = zs.indexOf(q.z); return t.sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x);
}
