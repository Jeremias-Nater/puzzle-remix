// Draws the app icons and the favicon from tools/icon.svg. Usage: node tools/make-icons.mjs (needs playwright)
import {readFileSync} from 'node:fs'; import {createRequire} from 'node:module';
const {chromium} = createRequire(import.meta.url)('playwright'), svg = readFileSync(new URL('icon.svg', import.meta.url), 'utf8'), b = await chromium.launch(), p = await b.newPage();
// maskable: Android cuts these to a circle or another shape, so the picture stays in the middle 78%
for (const [n, s, k] of [['icon-192', 192, 1.16], ['icon-512', 512, 1.16], ['icon-maskable-192', 192, .9], ['icon-maskable-512', 512, .9], ['apple-touch-icon', 180, 1.16], ['favicon-32', 32, 1.3]]) {
  await p.setViewportSize({width: s, height: s}); await p.setContent(`<style>body{margin:0;background:#ffc928;overflow:hidden}svg{display:block;width:${s}px;height:${s}px;transform:scale(${k})}</style>${svg}`);
  await p.screenshot({path: new URL(`../${n}.png`, import.meta.url).pathname});
}
await b.close();
