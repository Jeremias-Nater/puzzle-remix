// The room in Puzzle Tower's skyline: the picture of the level and a pig, and pigs in other colours before it when several levels are in a row. A
// win in the challenge builds two rooms: in the second one stands a golden pig, in the colours of the picture. Gets the building tools (TOOLS in skyline/rooms.js).
import {COLORS} from './js/colors.js';
export default ({THREE, at, paint, sph, cyl, rbox, sec, along, mergeGeometries, rnd, R, FULL}) => {
  const box = (w, h, d, x, y, z, c, rx = 0) => paint(at(new THREE.BoxGeometry(w, h, d), x, y, z, rx), c), INK = '#2a2238';
  const pig = (P, D, L) => [
    paint(at(rbox(.42, .34, .4, .1), 0, .25, 0), P), ...[-1, 1].flatMap(q => [box(.1, .1, .1, q * .12, .05, .11, D), box(.1, .1, .1, q * .12, .05, -.11, D), box(.1, .13, .05, q * .13, .45, .1, P, -.2), box(.055, .08, .02, q * .13, .45, .13, L, -.2),
      paint(at(sph(.032, 6, 5), q * .12, .32, .2), INK), box(.02, .035, .01, q * .035, .23, .285, INK)]),
    paint(at(cyl(.09, .1, .09, 10), 0, .23, .24, Math.PI / 2), L)];
  // the pigs stand there and breathe, and now and then one hops for joy (`alive`): pink alone and at the end of a run, before it in turn
  const PIGS = [pig('#58c7f7', '#2b93cf', '#c4ecff'), pig('#ffd326', '#dd9f10', '#fff0a8'), pig('#6fd35a', '#3f9f35', '#cdf5c0'), pig('#ff5fae', '#d63c8b', '#ffc1de')].map(p => mergeGeometries(p));
  const hop = (t, n) => { const x = (t + rnd(n * 3 + 1) * 8) % (4.2 + rnd(n) * 3); return x < .84 ? [Math.sin(x / .42 * Math.PI) ** 2, .12 * Math.sin(x / .42 * Math.PI)] : [0, 0] };
  const draw = me => ({put, t, q, k, e, w, pic, second}) => { if (second || (q === e ? 3 : k % 3) !== me) return; const s = pic ? .36 : .82 * Math.min(1, w), [h, lean] = hop(t, q);
    put(pic ? .363 : 0, .157 + h * .16 * Math.min(s, .5), pic ? R - .13 : 1.72, .05 * Math.sin(t * 1.3 + q) + lean, '#ffffff', s, 1 + .02 * Math.sin(t * 2.1 + q * 2) + h * .08) };
  // a small gallery: a light wall that stands further forward, a wooden floor and a lamp over the picture
  const gallery = [sec(1.5, 1.685, FULL, .62, .13, '#f1ecff', 0, 6), sec(1.5, 1.7, FULL, .035, .155, '#b9a8e0', 0, 6), sec(1.45, R - .02, FULL, .03, .125, '#c98f58', 0, 6), ...[1.76, 1.83, 1.9].map(r => sec(r, r + .008, FULL, .0315, .125, '#a87040', 0, 6))];
  const lamp = [box(.012, .012, .1, 0, .715, 1.735, '#d9a441'), paint(at(cyl(.017, .017, .2, 8), 0, .708, 1.785, 0, 0, Math.PI / 2), '#e3ad45')];

  // the golden pig on its stand, behind ropes and under bunting. What takes the colours of the picture is white in `tints`
  const Z = 1.8, F = .157, W = '#ffffff', GOLD = '#ffd640', disc = (r, h, y, c, n = 28) => paint(at(cyl(r, r, h, n), 0, y, Z), c);
  const post = (u, r) => along(mergeGeometries([paint(at(cyl(.036, .04, .016, 12), 0, F + .008, r), '#e3ad45'), paint(at(cyl(.009, .009, .18, 7), 0, F + .1, r), '#e3ad45'), paint(at(sph(.02, 9, 7), 0, F + .2, r), GOLD)]), u);
  const flag = (i, n) => { const u = -.42 + .84 * i / (n - 1), y = .69 - .045 * Math.sin((i * 3 / (n - 1) % 1) * Math.PI); return along(at(paint(new THREE.CircleGeometry(.04, 3, -Math.PI / 2), W), 0, y, 1.692, 0, 0, 0, [.95, 1.2, 1]), u) };
  const rope = q => Array.from({length: 11}, (_, i) => along(paint(at(sph(.0145, 7, 5), 0, F + .175 - .055 * Math.sin(i / 10 * Math.PI), 1.86 + .028 * i / 10), W), q * (.42 - .2 * i / 10)));
  const bits = Array.from({length: 27}, (_, i) => [i % 3, along(at(paint(new THREE.CircleGeometry(.012, 6), W), 0, .1588, 1.72 + rnd(i + 9) * .23, -Math.PI / 2), rnd(i + 40) * .84 - .42)]), flags = Array.from({length: 11}, (_, i) => [i % 3, flag(i, 11)]);
  const own = [[at(cyl(.128, .128, .075, 28), 0, F + .078, Z)].map(g => paint(g, W)), [...rope(-1), ...rope(1)], []];
  const statue = at(mergeGeometries(pig(GOLD, '#eda31c', '#fff3bd')), 0, F + .13, Z, 0, .3, 0, .64);
  const second = {
    decor: mergeGeometries(gallery),
    figure: mergeGeometries([disc(.155, .055, F + .0165, W), disc(.14, .018, F + .122, W), statue, post(-.42, 1.86), post(-.22, 1.888), post(.22, 1.888), post(.42, 1.86)]),
    tints: own.map((g, c) => mergeGeometries([...g, ...[...flags, ...bits].filter(x => x[0] === c).map(x => x[1])])),
  };
  // two small pigs in the colours of the picture look up to it; their snouts stay paler
  const fan = mergeGeometries(pig('#ffffff', '#aeaeae', '#fffffe')), a = fan.attributes.color, pale = new Float32Array(a.count), light = new THREE.Color('#fffffe').b;
  for (let i = 0; i < a.count; i++) if (a.getX(i) === 1 && Math.abs(a.getZ(i) - light) < 1e-6) pale[i] = .6;
  const fans = [-1, 1].map(s => { const g = at(fan.clone(), 0, 0, 0, 0, -.8 * s, 0); g.setAttribute('pale', new THREE.BufferAttribute(pale, 1)); return {shape: g, most: 1, cast: true, draw: ({put, t, k, w, second: tones}) => { if (!tones) return; const n = k * 2 + (s > 0), [h, lean] = hop(t, n), z = .4 * Math.min(1, w);
    put(s * .325, F + h * .05, 1.785, .04 * Math.sin(t * 1.3 + n) + lean, tones[(s < 0 ? 1 : 2) % tones.length], z, 1 + .02 * Math.sin(t * 2.1 + n * 2) + h * .08) }} });
  // now and then a spark on the gold
  const star = mergeGeometries([0, 1].map(i => paint(at(new THREE.CircleGeometry(.03, 4), 0, 0, i * .001, 0, 0, i * Math.PI / 2, [.28, 1.25, 1]), '#fffbe0'))), SPOTS = [[-.1, .60, 1.93], [.115, .47, 1.96], [-.06, .43, 1.955], [.045, .665, 1.9]];
  const spark = {shape: star, most: 1, draw: ({put, t, k, second: tones, lod}) => { if (!tones || lod > 3) return; const x = t * .55 + rnd(k) * 4, i = Math.floor(x), f = (x - i) * 2.2; if (f >= 1) return; const [px, y, r] = SPOTS[i % 4]; put(Math.atan2(px, r) * 12 / 2 / Math.PI, y, r, f * 1.2, '#ffffff', Math.sin(f * Math.PI)) }};
  return {
    wall: '#7a70c4', solo: {whole: true}, roof: at(PIGS[3].clone(), 0, 0, 0, 0, 0, 0, 5), second, alive: [...PIGS.map((shape, i) => ({shape, most: 1, cast: true, draw: draw(i)})), ...fans, spark],
    decor: mergeGeometries([...gallery, ...lamp]),
    pictures: async challenge => (await (await fetch(new URL(challenge ? 'challenge.txt' : 'levels.txt', import.meta.url))).text()).trim().split('\n').map(l => { const [w, cells] = l.split(' '); return {w: +w, cells, colors: COLORS} }),
  };
};
