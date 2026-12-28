import assert from 'node:assert'; import {readFileSync} from 'node:fs';
export function rules() { for (let f = 0; f < 4; f++) assert.equal(JSON.parse(readFileSync(new URL(`levels/${f}.json`, import.meta.url))).length, 250) } // Snake Escape has checked that they can be solved
export async function solve(page, frame) { for (;;) { const s = await frame.evaluate(() => self.test.free()); if (!s) break; await page.touchscreen.tap(s[0], s[1]); await page.waitForTimeout(60) } }
