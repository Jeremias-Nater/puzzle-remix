import assert from 'node:assert'; import {build, COUNT, pour, solve as way, solved} from './rules.js';
export function rules() { for (let n = 0; n < COUNT; n++) { const {tubes} = build(n), ts = tubes.map(t => [...t]); for (const [i, j] of way(tubes)) assert(pour(ts, i, j)); assert(solved(ts), 'fluid ' + n) } }
export async function solve(page, frame, level) { for (const [i, j] of way(build(level).tubes)) for (const q of [i, j]) { const s = await frame.evaluate(q => self.test.spot(q), q); await page.touchscreen.tap(s[0], s[1]); await page.waitForTimeout(q === j ? 1150 : 60) } }
