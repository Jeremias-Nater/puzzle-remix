import assert from 'node:assert'; import {Sim} from './js/sim.js';
// the test player wins some levels from start to end
export function rules() { for (const n of [0, 1, 2, 3, 40, 200]) { const s = new Sim(n); while (!s.over) { const a = s.target(), dx = a ? a.x - s.me.x : 0, dz = a ? a.z - s.me.z : 0, d = Math.hypot(dx, dz) || 1; s.step(1 / 60, dx / d, dz / d) } assert.equal(s.over, 'won', 'hole ' + n) } }
export async function solve(page, frame) { await frame.evaluate(() => { self.autoplay = true; self.test.go() }) }
