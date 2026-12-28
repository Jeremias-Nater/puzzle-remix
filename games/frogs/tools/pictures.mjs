// Turns emoji (Noto Color Emoji, must be installed) into pixel pictures in the colours of the game. Needs playwright.
import {createRequire} from 'node:module';
export const COLORS = {a: '#e8323c', b: '#ff8a1f', c: '#ffd92e', d: '#35b04a', e: '#4cc9f0', f: '#2c5be0', g: '#9148e0', h: '#ff86c0', i: '#99572b', j: '#f7f3ea', k: '#3a3547', l: '#a3a9b8'};
export const EMOJI = [...new Set([...'❤⭐🍎🍓🍒🍋🍊🍉🍇🍌🍐🍑🥝🍍🥥🥑🍅🥕🌽🍆🥦🍄🥚🍞🥐🥨🧀🍔🍟🍕🌭🌮🍿🍩🍪🎂🧁🍫🍬🍭🍦🍨🍼🥛🍵🍷🍹🍺🐶🐱🐭🐹🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🐔🐧🐤🦉🦄🐝🐛🦋🐌🐞🐢🐍🐙🦀🐠🐡🐬🐳🦈🐘🐿🦔🌵🎄🌲🌴🍀🍁🌷🌹🌻🌼🌸🌈🔥💧⛄❄⚡🌙🌞🌍🪐🚀🛸🚁⛵🚗🚕🚌🚒🚓🚜🚲🚂🏠🏰🗼⛺🎈🎁🎀🏆⚽🏀🏈⚾🎾🎱🎯🎲🧩🎮🎸🎺🥁🎨👑💎💍🎩👒👟👢🧦👕👗👙🧢🎒👓⏰📷📺💡🔦📚✏🔑🔒🔔⚓☂🧸🤖👻👽🎃💀😀😎😍🤠🥳😴🤡🐲🦖🦕🦩🦜🦚🐓🦢🐇🦓🦒🐫🐄🐎🐑🐈🐕🥞🍣🍙🍜🥪🍰🍯🫐🍈🥭🥒🌶🧄🧅🥜🌰🎻🪀🪁🛴🛵🚤✈🚦⛲🎡🎪🧲🔨🪓🧪🔭🩺💊🧬🦠🧊🪵🪴🌾🪺🐚🦞🦐🦑🦭🐊🐆🦧🦥🦦🦨🦘🦃'].filter(c => c !== '\ufe0f'))];
export async function pictures(sizes) { // {emoji: {size: [width, cells]}}
  const {chromium} = createRequire(import.meta.url)('playwright'), b = await chromium.launch(), p = await b.newPage();
  const r = await p.evaluate(({COLORS, EMOJI, sizes}) => {
    const lab = (r, g, b) => { [r, g, b] = [r, g, b].map(v => (v /= 255) > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92); const f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, x = f((.4124 * r + .3576 * g + .1805 * b) / .9505), y = f(.2126 * r + .7152 * g + .0722 * b), z = f((.0193 * r + .1192 * g + .9505 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)] };
    const pal = Object.entries(COLORS).map(([k, v]) => [k, lab(...[1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16)))]), dist = (a, b) => (a[0] - b[0]) ** 2 * .7 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    const S = 192, c = Object.assign(document.createElement('canvas'), {width: S, height: S}).getContext('2d', {willReadFrequently: true}), out = {};
    c.font = '150px "Noto Color Emoji"'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const e of EMOJI) {
      c.clearRect(0, 0, S, S); c.fillText(e + '\ufe0f', S / 2, S / 2 + 8); const d = c.getImageData(0, 0, S, S).data, near = new Map(); let x0 = S, y0 = S, x1 = 0, y1 = 0;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (d[(y * S + x) * 4 + 3] > 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1) }
      if (x1 <= x0) continue;
      const name = (r, g, b) => { const k = (r >> 2) << 12 | (g >> 2) << 6 | b >> 2; if (!near.has(k)) { const l = lab(r, g, b); near.set(k, pal.reduce((a, q) => { const z = dist(l, q[1]); return z < a[1] ? [q[0], z] : a }, ['', 1e9])[0]) } return near.get(k) };
      out[e] = {};
      for (const size of sizes) {
        const u = Math.max(x1 - x0, y1 - y0) / size, w = Math.max(1, Math.round((x1 - x0) / u)), h = Math.max(1, Math.round((y1 - y0) / u)), ux = (x1 - x0) / w, uy = (y1 - y0) / h; let cells = '';
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
          const n = {}; let all = 0, on = 0;
          for (let y = Math.floor(y0 + j * uy); y < y0 + (j + 1) * uy; y++) for (let x = Math.floor(x0 + i * ux); x < x0 + (i + 1) * ux; x++) { all++; const q = (y * S + x) * 4; if (d[q + 3] > 128) { on++; const k = name(d[q], d[q + 1], d[q + 2]); n[k] = (n[k] || 0) + 1 } }
          cells += on < all * .5 ? '.' : Object.entries(n).sort((a, b) => b[1] - a[1])[0][0];
        }
        out[e][size] = [w, cells];
      }
    }
    return out;
  }, {COLORS, EMOJI, sizes});
  await b.close(); return r;
}
