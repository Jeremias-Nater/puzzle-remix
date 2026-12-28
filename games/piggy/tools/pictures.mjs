// Pixel pictures in the colours of the game: a subject (an emoji of Noto Color Emoji, which must be installed) with an outline,
// in front of a scene that is drawn pixel by pixel. Needs playwright.
import {createRequire} from 'node:module'; import {COLORS} from '../js/colors.js';
// what goes in front of which scenes
export const SUBJECTS = {
  first: '❤',
  meadow: '🐶🐱🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🐔🐤🦉🦄🐝🐛🦋🐌🐞🐢🐿🦔🐓🦒🐎🐑🐈🐕🦖🦕🦜🦚🦨🐘🦓🏠🏰🎄🌲🌳🍄🌷🌻🎈🚜⛺🐭🐹🐴🐺🦝',
  sea: '🐙🦀🐠🐬🐳🦈🐚🦞🦑🦭🐟🐧⚓⛵',
  space: '🚀🛸🪐🌍👽🤖🌙👾',
  food: '🍎🍓🍒🍋🍊🍉🍌🍐🍑🥝🍍🥥🥑🍅🥕🌽🍆🥦🥨🧀🍔🍟🍕🌭🌮🍿🍩🍪🎂🧁🍫🍬🍭🍦🥞🍣🍙🍜🍰🍯🍇🥐🍞🥚',
  things: '⭐🎁🎀🏆⚽🏀🏈🎱🎯🎲🎮🎸🎺🥁🎨👑💎🎩👟👗🧢🎒⏰📷📺💡📚🔑🔒🔔🧸🧲🎧☎🕹🧩',
  faces: '😀😎😍🤠🥳😴🤡👻💀🎃🤩😜🤓🥰😇😈👹',
  road: '🚗🚕🚌🚒🚓🚂🛵🚑🚚',
  snow: '⛄🐧🐻‍❄🧦🎅',
};
// The levels were made in batches: [how many levels, their subjects]. To add levels, add a batch with new subjects here, raise COUNT in
// js/rules.js by as many and run make-levels.mjs: it only makes what levels.txt doesn't have yet. Batches that are out must stay as they are.
export const BATCHES = [
  [400, SUBJECTS],
  [600, {
    meadow: '🐅🐆🦏🦛🐪🐫🦙🦘🦥🦦🦡🐁🐀🐇🦫🦌🐂🐃🐄🐖🐏🐐🦃🕊🦢🦩🦅🦆🐣🐥🐦🐗🐲🐉🐍🦎🕷🪲🐜🦬🦣🦍🦧🐒🐩🦮🐕‍🦺🐈‍⬛🫏🫎🪿🐦‍⬛🌵🌴🌱🌿🍀🍁🍂🌹🌺🌸🌼💐🪴🌾🪻🪷🏡🏚🏢🏥🏦🏨🏪🏫🏭🛖🏛🏟🎠🎢🎪⛲🗼🗽🗿🌈🔥🪵🪨🧺🚁🪂🏕🌞🌋⛰🏔🗻🐾🪹🪱🌧⛈🌤⛅🌦☀🚲🛴🏘',
    sea: '🐡🦐🦪🪼🪸🚢🛥🚤🛶🤿🏖🏝🌊🧜‍♀️🧜‍♂️🛟🏄🚣',
    space: '🌎🌏🌓🌜🌛🌝🌚🌟🌠☄🛰🔭👩‍🚀📡🔮',
    food: '🍏🫐🍈🫒🥭🧄🧅🥔🍠🌶🫑🥒🥬🫛🫘🌰🥜🥖🥯🧇🥓🥩🍗🍖🥪🌯🫔🥙🧆🥘🍲🫕🥣🥗🧈🧂🥫🍘🍚🍛🍝🍤🍥🥮🍡🥟🥠🥡🍨🍧🍮🥧☕🫖🍵🥤🧋🧃🧉🥛🍼🧊🍴🥄🍳🏺🍽🫙🫓🫜🍄‍🟫🍋‍🟩',
    things: '⚾🥎🎾🏐🏉🥏🎳🏏🏒🥍🏓🏸🥊🥋⛳⛸🎽🛷🥌🪀🎖🥇🥈🥉🎫🖼🧵🧶🪡👓🕶🥽🥼🦺👔👕👖🧣🧤🧥👘🩳👚👛👜👝🛍👞🥾👠👢👒🎓🪖⛑💄💍💼🌂☂☔⏱⌚⌛⏳🕰🧭🗺🧱💈🎰🪆🪩🏮🎉🎇🧨✨📢📣📯🎵🎶🎤📻🎷🪗🎹🎻🪕🪘🪇📱📞🔋🔌💻🖥🖨🖱💾💿🧮🎬📸📹📼🔍🕯🔦📕📖📘📙📓📜📰🔖🏷💰🪙💵💳✉📦📫📮🗳✏✒🖋🖌🖍📝📁📅📆📈📊📋📌📍📎📏📐✂🗑🗝🔨🪓⛏⚒🛠🏹🛡🪃🪚🔧🪛🔩⚙⚖🔗🪝🧰🪜🧪🔬🩺🌡🪞🪟🛏🛋🪑🚽🪠🚿🛁🧴🧷🧹🧻🪣🧼🪥🧽🧯🚩🏁🏴‍☠️♟🃏🪄🕳💣🧿🪭🛎🧳🚦🚥🚧⛽🛞♻⚜🔰💯♠♦♣🩷🧡💚💜🖤💖💝💘💔❣💕💗✔❌❓❗💤💬💥🦴🦷👣👀🧠👂👃👄👅🦾✋✌🤘🤙👍👊🙏💪🦶',
    faces: '😃😁😆😅😂🤣🙂🙃😉😘🥲😋😝🤑🤗🤔🤐😐😏🙄😬😪🤤😷🤒🤕🤢🤧🥵🥶😵🤯🥸🧐😲🥺😨😢😭😱😣😞🥱😤😡🤬😹😻😼😽🙀😿😾👺👿☠👶🧒👧👩🧔👴👵👮🕵💂🥷👷🤴👸👲🧕🤵👰🧙🧚🧛🧝🧟👼🤶👨‍🍳👩‍🌾👨‍🔬👩‍🎨👨‍🚒👩‍✈️👨‍⚕️👩‍🎓👨‍🔧👩‍🏫👨‍🎤🏇🏂🧘💃🕺🫠👩‍🦰👨‍🦱👨‍🦳👨‍🦲',
    road: '🚃🚄🚅🚉🚝🚞🚋🚍🚎🚐🚔🚖🚘🚙🛻🚛🏎🏍🛺🛤✈🛩💺🚠🚡🌉🌃🛹🛼',
    snow: '❄☃',
  }],
];
export const SCENES = { // scenes for each kind of subject; the first ones suit it best
  first: ['burst'], meadow: ['day', 'hills', 'burst', 'sunset', 'frame', 'dots'], sea: ['sea', 'deep', 'burst', 'sea'], space: ['night', 'galaxy', 'night'], food: ['burst', 'check', 'dots', 'frame', 'stripes'],
  things: ['burst', 'stripes', 'frame', 'dots', 'check'], faces: ['burst', 'night', 'dots', 'stripes', 'day'], road: ['street', 'sunset', 'street'], snow: ['winter', 'winter', 'night'],
};
// two tones that go together, for patterns
const PAIRS = ['ef', 'hu', 'cw', 'st', 'od', 'gu', 'qh', 'ej', 'bc', 'sd', 'qw', 'fp', 'gt', 'ew', 'am', 'su'];
// a scene is a function (x, y) => colour, for a square with n pixels on a side
export function scene(name, n, r, avoid) {
  const pair = [...PAIRS].map(p => [p, r() * .5 + [...p].reduce((a, c) => a + (avoid[c] || 0) * 4, 0)]).sort((a, b) => a[1] - b[1])[0][0], [A, B] = pair, m = (n - 1) / 2, turn = r() * 6, hill = r() * 6, side = r() < .5 ? 1 : 0;
  const puffs = Array.from({length: 3}, (_, i) => [n * (.12 + i * .36 + r() * .1), n * (.1 + r() * .16), n * (.09 + r() * .04)]), cloud = (x, y) => puffs.some(([a, b, s]) => y <= b + s * .5 && (Math.hypot((x - a) / 1.7, y - b) < s || Math.hypot(x - a - s, y - b + s * .4) < s * .8));
  const stars = Array.from({length: Math.round(n * .8)}, () => [r() * n | 0, r() * n | 0]), star = (x, y) => stars.some(([a, b], i) => i % 4 ? a === x && b === y : Math.abs(a - x) + Math.abs(b - y) < 2);
  const round = (x, y, a, b, s) => Math.hypot(x - a, y - b) < s, sx = side ? n * .84 : n * .16, wave = (x, k, a) => Math.sin(x / n * k + hill) * a;
  return {
    day: (x, y) => y > n * .72 + wave(x, 4, n * .04) ? y > n * .82 + wave(x + 5, 5, n * .04) ? 'd' : 'o' : round(x, y, sx, n * .16, n * .13) ? 'c' : cloud(x, y) ? 'j' : 'e',
    hills: (x, y) => y > n * .8 + wave(x, 3, n * .05) ? 'o' : y > n * .6 + wave(x + n * .4, 7, n * .09) ? 'd' : y > n * .45 + wave(x, 9, n * .12) ? 's' : cloud(x, y) ? 'j' : 'e',
    sunset: (x, y) => y > n * .78 + wave(x, 4, n * .03) ? 'g' : round(x, y, m, n * .62, n * .3) ? 'c' : y > n * .52 ? 'b' : y > n * .27 ? 'h' : 'u',
    sea: (x, y) => y > n * .85 + wave(x, 6, n * .03) ? 'w' : y > n * .3 + (Math.sin(x * 1.1) > 0 ? 1 : 0) ? 'f' : y > n * .22 + (Math.sin(x * 1.1) > 0 ? 1 : 0) ? 'e' : round(x, y, sx, n * .02, n * .15) ? 'c' : 'w',
    deep: (x, y) => y > n * .86 + wave(x, 6, n * .04) ? 'r' : star(x, y) ? 'j' : (Math.abs(x - n * .1 - wave(y, 14, 1.2)) < 1.1 || Math.abs(x - n * .9 - wave(y, 14, 1.2)) < 1.1) && y > n * .45 ? 'd' : y > n * .5 + wave(x, 7, 1) ? 'f' : 'e',
    night: (x, y) => y > n * .84 + wave(x, 5, n * .05) ? 'g' : round(x, y, sx, n * .17, n * .12) && !round(x, y, sx + n * .07, n * .13, n * .1) ? 'c' : star(x, y) ? 'j' : 'p',
    galaxy: (x, y) => star(x, y) ? 'j' : Math.abs(y - x * .7 - n * .15 + wave(x, 8, n * .06)) < n * .13 ? 'g' : Math.abs(y - x * .7 - n * .15 + wave(x, 8, n * .06)) < n * .24 ? 'f' : 'p',
    winter: (x, y) => y > n * .76 + wave(x, 4, n * .05) ? 'j' : star(x, y) ? 'j' : y > n * .6 + wave(x, 8, n * .1) ? 'f' : 'e',
    street: (x, y) => y > n * .7 ? y > n * .82 && y < n * .87 && x % 6 < 3 ? 'c' : 'v' : y > n * .64 ? 'l' : round(x, y, sx, n * .14, n * .11) ? 'c' : y > n * .3 + ((x * 7 / n | 0) * 5 % 7) * n * .035 ? ((x + y) % 4 === 0 && x % 2 ? 'w' : 'u') : 'e',
    burst: (x, y) => Math.floor((Math.atan2(y - m, x - m) + turn) / Math.PI * 7 + 14) % 2 ? A : B,
    stripes: (x, y) => Math.floor((x + (side ? y : n - y)) / Math.max(3, n / 7)) % 2 ? A : B,
    check: (x, y) => { const s = Math.max(3, Math.round(n / 7)); return ((x / s | 0) + (y / s | 0)) % 2 ? A : B },
    dots: (x, y) => { const s = Math.max(5, Math.round(n / 4.5)), k = y / s | 0; return Math.hypot((x + (k % 2) * s / 2) % s - (s - 1) / 2, y % s - (s - 1) / 2) < s * .27 ? B : A },
    frame: (x, y) => { const d = Math.min(x, y, n - 1 - x, n - 1 - y); return d < 1 ? 'k' : d < 3 ? B : d < 4 ? 'k' : A },
  }[name];
}
const split = s => [...new Intl.Segmenter().segment(s)].map(x => x.segment);
export const list = subjects => Object.entries(subjects).flatMap(([kind, s]) => split(s).map(e => [e, kind]));
// subjects in every size: {emoji: {size: [width, cells]}}
export async function subjects(emojis, sizes) {
  const {chromium} = createRequire(import.meta.url)('playwright'), b = await chromium.launch(), p = await b.newPage();
  const r = await p.evaluate(({COLORS, list, sizes}) => {
    const lab = (r, g, b) => { [r, g, b] = [r, g, b].map(v => (v /= 255) > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92); const f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, x = f((.4124 * r + .3576 * g + .1805 * b) / .9505), y = f(.2126 * r + .7152 * g + .0722 * b), z = f((.0193 * r + .1192 * g + .9505 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)] };
    const pal = Object.entries(COLORS).map(([k, v]) => [k, lab(...[1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16)))]), dist = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    const S = 192, c = Object.assign(document.createElement('canvas'), {width: S, height: S}).getContext('2d', {willReadFrequently: true}), out = {};
    c.font = '150px "Noto Color Emoji"'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const e of list) {
      c.clearRect(0, 0, S, S); c.fillText(e.includes('\u200d') ? e : e + '\ufe0f', S / 2, S / 2 + 8); const d = c.getImageData(0, 0, S, S).data, near = new Map(); let x0 = S, y0 = S, x1 = 0, y1 = 0;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (d[(y * S + x) * 4 + 3] > 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1) }
      const name = (r, g, b) => { const k = (r >> 2) << 12 | (g >> 2) << 6 | b >> 2; if (!near.has(k)) { const l = lab(r, g, b); near.set(k, pal.reduce((a, q) => { const z = dist(l, q[1]); return z < a[1] ? [q[0], z] : a }, ['', 1e9])[0]) } return near.get(k) };
      out[e] = {};
      for (const size of sizes) {
        const u = Math.max(x1 - x0, y1 - y0) / size, w = Math.max(1, Math.round((x1 - x0) / u)), h = Math.max(1, Math.round((y1 - y0) / u)), ux = (x1 - x0) / w, uy = (y1 - y0) / h; let cells = '';
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
          const n = {}; let all = 0, on = 0;
          for (let y = Math.floor(y0 + j * uy); y < y0 + (j + 1) * uy; y++) for (let x = Math.floor(x0 + i * ux); x < x0 + (i + 1) * ux; x++) { all++; const q = (y * S + x) * 4; if (d[q + 3] > 128) { on++; const k = name(d[q], d[q + 1], d[q + 2]); n[k] = (n[k] || 0) + (k === 'k' || k === 'x' ? 1.5 : 1) } } // thin dark lines stay
          cells += on < all * .5 ? '.' : Object.entries(n).sort((a, b) => b[1] - a[1])[0][0];
        }
        out[e][size] = [w, cells];
      }
    }
    return out;
  }, {COLORS, list: emojis, sizes});
  await b.close(); return r;
}
export const count = cells => { const n = {}; for (const c of cells) if (c !== '.') n[c] = (n[c] || 0) + 1; return n };
// colours that take up too little room are taken over by their neighbours; `only` leaves other cells alone
export function calm(w, s, most, least, keep = () => true) {
  const cells = [...s];
  for (;;) {
    const n = Object.entries(count(cells.filter((c, i) => keep(i)))).sort((a, b) => a[1] - b[1]); if (n.length < 2 || n.length <= most && n[0][1] >= least) return cells;
    const c = n[0][0], swap = []; cells.forEach((x, i) => { if (x !== c || !keep(i)) return; const near = {}; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const X = i % w + dx, k = ((i / w | 0) + dy) * w + X, y = cells[k]; if (X >= 0 && X < w && y && keep(k) && y !== '.' && y !== c) near[y] = (near[y] || 0) + 1 } const best = Object.entries(near).sort((a, b) => b[1] - a[1])[0]; swap.push([i, best ? best[0] : n[n.length - 1][0]]) });
    for (const [i, x] of swap) cells[i] = x;
  }
}
// the whole picture: n pixels on a side (or, without a scene, only the subject with its own outline)
export function compose([w, s], n, name, most, r) {
  const h = s.length / w, front = calm(w, s, most, Math.max(3, n * n / 160)), c = count(front), sum = front.filter(x => x !== '.').length, dark = ((c.k || 0) + (c.x || 0) + (c.p || 0)) / sum > .45;
  if (!name) return [w, front];
  const avoid = {}; for (const k in c) avoid[k] = c[k] / sum;
  const f = scene(name, n, r, avoid), ox = Math.round((n - w) / 2), oy = Math.min(n - h - 1, Math.round((n - h) * (['day', 'hills', 'street', 'winter', 'sunset'].includes(name) ? .72 : .5))), at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? '.' : front[y * w + x];
  const edge = name === 'night' || name === 'galaxy' || dark ? 'j' : 'k', cells = [], mine = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = x - ox, b = y - oy, q = at(a, b), line = q === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => at(a + i, b + j) !== '.'); mine.push(q !== '.' || line); cells.push(q !== '.' ? q : line ? edge : f(x, y)) }
  return [n, calm(n, cells, most + 4, Math.max(4, n * n / 150))];
}
// recolours a few pixels at the borders so that every colour has a full number of tens; what is left over goes to the biggest colour
export function tens(w, s) {
  const cells = [...s], h = cells.length / w, order = Object.entries(count(cells)).sort((a, b) => a[1] - b[1]).map(x => x[0]), open = new Set(order), near = i => [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w].map(k => cells[k]);
  for (const c of order.slice(0, -1)) {
    open.delete(c); const n = cells.filter(x => x === c).length; let d = n < 8 ? 0 : Math.max(10, Math.round(n / 10) * 10) - n; // small details such as eyes stay as they are
    while (d) { let best = null, top = 0; cells.forEach((x, i) => { if (d > 0 ? !open.has(x) : x !== c) return; const a = near(i); for (const t of d > 0 ? [c] : new Set(a.filter(y => open.has(y)))) { const v = a.filter(y => y === t).length * 2 - a.filter(y => y === x).length + 5; if (a.includes(t) && v > top) { top = v; best = [i, t] } } }); if (!best) break; cells[best[0]] = best[1]; d -= Math.sign(d) }
  }
  return cells;
}
