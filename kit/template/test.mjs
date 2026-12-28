export function rules() {} // check here that every level can be solved
export async function solve(page, frame, level) { for (;;) { const s = await frame.evaluate(() => self.test.next()); if (!s) break; await page.touchscreen.tap(s[0], s[1]) } } // win the level on the screen
