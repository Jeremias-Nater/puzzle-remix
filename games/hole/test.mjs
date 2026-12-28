import assert from 'node:assert'; import {play} from './tools/bot.mjs';
// the test player wins a selection of levels in time and not too soon; tools/test-levels.mjs checks all 1000
export function rules() { for (const n of [0, 1, 2, 3, 9, 14, 40, 77, 200, 455, 999]) { const {won, t, s} = play(n, {timed: true}); assert(won, 'hole ' + (n + 1)); assert(s.goal.type === 'bonus' || t > 12, `hole ${n + 1}: over after ${t} s`) } }
export async function solve(page, frame) { await frame.evaluate(() => { self.autoplay = true; self.test.go() }) }
