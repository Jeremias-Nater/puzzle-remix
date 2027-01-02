// How much work the tower and the games are, measured on the device that opens /bench/. Everything is played by itself: the games by the
// solve() of their own test.mjs, with saves of their own, so nobody's levels or coins change.
//   ?only=tower,bus        only these. ?level=49: the level that is played, counted from 0
//   ?size=820x1180x2       as on a screen of that size and pixel density (not given: this one)
//   ?send                  the result goes to our own statistics, as letters of the dev address (stats/worker.js), so that nobody has to copy it
//   ?compare               about 3 minutes: the tower after dark, bus and piggy as they are now and as they were before Dec 30, 2026, 18:30 (bench/old), each as sharp as the screen
//                          and with the pixels of 2.7 million (@), and an empty canvas. As now, a canvas changes its size between moving and rest; with @ it never does.
//                          So of each four: old and new at the same size show the drawing, now with and without @ the changes of size
//   ?parts                 what a picture's time goes to: while a scene moves, one kind of its work after the other is left out for a few frames, and every
//                          picture is waited for. Result per scene: stop = the longest time the page stood still while it opened, ms per picture for each entry of LESS_WORK, and calls, triangles, KB sent and questions asked per picture
//   ?check                 is it better than what the players have? The tower and the five games in 3D as in 4bdb3e4, the version before the release of Dec 30, 21:40 (bench/old), and as they are now, all of them now
//                          twice: what is started again (+2) keeps its saves, so it starts with the step it found the first time. Orchard Jam, a flat game that nobody changed, tells whether the device itself is slow. x+short: with tools/three-light.mjs
//   For ?compare and ?check put the older version into bench/old first (git archive <commit> skyline games/{hole,piggy,bus,marble,rope} | tar x -C bench/old, and in its
//   skyline/demo.html the path '../games/' becomes '../../../games/' for the games that are not in there), and take it out again before a release
//   ?ops                   counts what games on a flat canvas (2d) draw per frame: calls, blurred shadows, megapixels of pictures. Slows them down
//   ?go                    starts without a tap. The result is also in self.result
// Per part: frames, lost (as in lag.js), script (ms per frame in the page's own code, usual and the slowest twentieth), longest, graphics
// (ms per frame on the graphics chip, only where the browser tells: Chrome on a computer), calls and triangles per frame.
// The clock of a graphics chip changes with its load. So a fixed picture is drawn along with every frame, and its time (ref) tells how fast
// the chip was: compare gpu / ref, never gpu alone.
import {meter} from '../lag.js'; import {cheaper} from '../tools/three-light.mjs'; import {levels as levelsOf} from '../skyline/rules.js';
const Q = new URLSearchParams(location.search), $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms)), now = () => performance.now();
const [W, H, D] = Q.get('size')?.split('x').map(Number) || [innerWidth, innerHeight, devicePixelRatio], LEVEL = +(Q.get('level') ?? 48), LONG = +(Q.get('sec') || (Q.has('check') ? 7 : Q.get('parts') === '3' ? 5 : Q.has('parts') ? 9 : Q.has('compare') ? 6 : 9)) * 1000;
self.process = {argv: ['', 'bench'], env: {}, exit() {}, stdout: {write() {}}, on() {}, cwd: () => '/'};
const games = (await (await fetch('../games.json')).json()).map(p => p.slice(6)), only = Q.get('only')?.split(','), LESS = Math.min(D, Math.floor(Math.sqrt(2.7e6 / W / H) * 100 - 1) / 100), COMPARE = Q.has('compare'), PARTS = Q.has('parts'), CLOSER = Q.get('parts') === '2', CHECK = Q.has('check'), parts = CHECK ? ['old/tower', 'tower', 'tower+2', 'old/tower-night', 'tower-night+2', ...['hole', 'piggy', 'bus', 'marble', 'rope'].flatMap(x => ['old/' + x, x, x + '+2']), 'gems'].filter(p => !only || only.some(o => p.split(/[/+]/).includes(o))) : PARTS ? Q.get('parts') === '3' ? ['tower', 'marble', 'bus', 'rope'].filter(p => !only || only.includes(p)).flatMap(p => (Q.get('ways')?.split(',') || (p === 'tower' || p === 'marble' ? ['now', 'half', 'nospec', 'noenv', 'noshade', 'notone', 'cheap', 'least', 'now'] : ['now', 'half', 'cheap', 'least']).filter(v => p !== 'tower' || v !== 'noenv')).map(v => p + '+' + v)) : CLOSER ? ['tower+2', 'tower-night+2', ...['bus', 'marble', 'rope', 'piggy', 'hole'].flatMap(x => [x, x + '+2'])].filter(p => !only || only.includes(p.split('+')[0])) : ['blank', 'tower', 'tower-night', 'bus', 'marble', 'piggy', 'hole', 'rope', 'bus!', 'tower-night!', 'blank', 'blank-heat'].filter(p => !only || only.includes(p)) : COMPARE ? ['blank', 'blank@' + LESS, ...['bus', 'piggy', 'tower-night'].flatMap(x => ['old/' + x, x, 'old/' + x + '@' + LESS, x + '@' + LESS]), 'old/bus', 'bus'].filter(p => !only || only.some(o => p.split(/[/@]/).includes(o))) : ['tower', 'tower-night', 'tower-300', 'tower-1700', ...games].filter(p => only ? only.includes(p) : !/\d/.test(p));
const BROWSER = (u => /EdgiOS|Edg/.test(u) ? 'EDGE' : /CriOS/.test(u) ? 'CHROME' : /FxiOS|Firefox/.test(u) ? 'FIREFOX' : /Chrome/.test(u) ? 'CHROME' : /Safari/.test(u) ? 'SAFARI' : 'APP')(navigator.userAgent);
const mid = (a, k = .5) => a.length ? +[...a].sort((x, y) => x - y)[Math.min(a.length - 1, a.length * k | 0)].toFixed(2) : null;

/* ---- the fixed picture ---- */
const heat = PARTS || COMPARE ? null : (() => {
  if (/iP(hone|ad)|Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) return null; const c = Object.assign(document.createElement('canvas'), {id: 'heat', width: 2048, height: 2048}), g = c.getContext('webgl2'), X = g?.getExtension('EXT_disjoint_timer_query_webgl2'); if (!X) return null; document.body.append(c);
  const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0,1);}'], [g.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;out vec4 o;void main(){vec2 p=gl_FragCoord.xy*.01;for(int i=0;i<200;i++)p=sin(p.yx*1.3+float(i)*.1)+p*.5;o=vec4(p,0,1);}']]) { const s0 = g.createShader(t); g.shaderSource(s0, s); g.compileShader(s0); g.attachShader(p, s0) } g.linkProgram(p); g.useProgram(p); g.bindVertexArray(g.createVertexArray());
  const open = [], list = []; return {list, draw() { const q = g.createQuery(); g.beginQuery(X.TIME_ELAPSED_EXT, q); g.drawArrays(g.TRIANGLES, 0, 3); g.endQuery(X.TIME_ELAPSED_EXT); open.push(q); while (open.length && g.getQueryParameter(open[0], g.QUERY_RESULT_AVAILABLE)) { const q = open.shift(); list.push(g.getQueryParameter(q, g.QUERY_RESULT) / 1e6); g.deleteQuery(q) } }};
})();

/* ---- ?parts ---- */
// all: as it is. still: nothing is drawn, all else stays. tiny: every shape is one triangle. dot: only one pixel is painted. main: no shadows and no glow. side: only those. sent: no new data for shapes and pictures
// ?parts=2 looks closer at the painting. flat: every pixel gets a plain colour. hidden: nothing is painted, only worked out where it would be. half, eighth: only that part of each shape's triangles,
// noenv: without the light from all around. noshade: without looking up shadows
const LESS_WORK = Q.get('parts') === '3' ? ['all'] : CLOSER ? ['all', 'flat', 'hidden', 'half', 'eighth', 'noenv', 'noshade'] : ['all', 'still', 'tiny', 'dot', 'main', 'side', 'sent'], EACH = 9, KIND = {flat: 1, noenv: 2, noshade: 3};
// ?parts=3 builds the surfaces anew without some of their work. half: numbers of half the length. nospec: no highlights. noenv, noshade as above. notone: colours straight to the screen.
// cheap: half, nospec and noenv. least: all of it
const LEAN = Q.get('parts') === '3'; let variant = '';
function lean(src) {
  if (!variant || variant === 'now' || !/#define STANDARD/.test(src)) return src; const has = (...l) => l.includes(variant), early = (re, what) => { src = src.replace(re, (m, a) => a + what) };
  if (has('nospec', 'cheap', 'least')) { early(/(vec3 BRDF_GGX(?:_Clearcoat)?\s*\([^)]*\)\s*\{)/g, ' return vec3(0.);'); early(/(void RE_IndirectSpecular_Physical\s*\([^)]*\)\s*\{)/g, ' reflectedLight.indirectDiffuse += irradiance * RECIPROCAL_PI * material.diffuseColor; return;') }
  if (has('noenv', 'cheap', 'least')) early(/(vec3 getIBL(?:Irradiance|Radiance)\s*\([^)]*\)\s*\{)/g, ' return vec3(.3);');
  if (has('noshade', 'least')) early(/(float getShadow\s*\([^)]*\)\s*\{)/g, ' return 1.;');
  if (has('notone', 'least')) early(/(vec3 toneMapping\s*\([^)]*\)\s*\{)/g, ' return color;');
  if (has('half', 'cheap', 'least')) src = src.replace(/precision highp float;/g, 'precision mediump float;').replace(/\b(uniform|varying)\s+(float|vec\d|mat\d)\b/g, '$1 highp $2').replace(/struct \w*Light\w*\s*\{[^}]*\}/g, m => m.replace(/\b(float|vec\d|mat\d)\b/g, 'highp $1')).replace(/^\s*float getShadow\(/m, m => '\nprecision highp float;\n' + m).replace(/void main\(/, m => 'precision mediump float;\n' + m);
  return src;
}
function branch(src) { // a fragment shader that can be told to leave out some of its work
  const out = /\bout\s+(?:(?:highp|mediump|lowp)\s+)?vec4\s+(\w+)\s*;/.exec(src)?.[1]; if (!out) return src; const at = src.search(/\bvoid\s+main\s*\(/);
  let t = src.slice(0, at) + src.slice(at).replace(/\{/, `{ if (benchLess == 1.) { ${out} = vec4(.5, .6, .7, 1.); return; }`);
  t = t.replace(/(vec3 getIBL(?:Irradiance|Radiance)\([^)]*\)\s*\{)/g, '$1 if (benchLess == 2.) return vec3(.3);').replace(/(float getShadow\([^)]*\)\s*\{)/g, '$1 if (benchLess == 3.) return 1.;');
  const cut = t.indexOf('\n') + 1; return t.slice(0, cut) + 'uniform highp float benchLess;\n' + t.slice(cut);
}
function dissect(g, c) {
  const S = {mode: 'all', n: 0, calls: 0, asks: 0, kb: 0, asked: {}, times: Object.fromEntries(LESS_WORK.map(m => [m, []])), js: [], count: 0}, P = Object.getPrototypeOf(g), size = new WeakMap(), bound = {}; let fb = null, view = [0, 0, 0, 0], cut = false;
  const wrap = (n, f) => { const was = P[n]; if (was) g[n] = function (...a) { S.calls++; return f(was, a) } };
  for (const n of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, n); if (typeof d.value !== 'function' || n === 'constructor') continue; const ask = /^(get|is|check|read|finish|clientWait)/.test(n); wrap(n, (was, a) => { if (ask) { S.asks++; S.asked[n] = (S.asked[n] || 0) + 1 } return was.apply(g, a) }) }
  let prog = null; const where = new Map(), told = new Map(); if (LEAN) wrap('shaderSource', (w, a) => w.apply(g, P.getShaderParameter.call(g, a[0], g.SHADER_TYPE) === g.FRAGMENT_SHADER ? [a[0], lean(a[1])] : a)); if (CLOSER) { wrap('shaderSource', (w, a) => w.apply(g, P.getShaderParameter.call(g, a[0], g.SHADER_TYPE) === g.FRAGMENT_SHADER ? [a[0], branch(a[1])] : a)); wrap('useProgram', (w, a) => { prog = a[0]; return w.apply(g, a) }) }
  const tell = m => { if (!prog) return; if (!where.has(prog)) where.set(prog, P.getUniformLocation.call(g, prog, 'benchLess')); const v = KIND[m] || 0; if (where.get(prog) && (told.get(prog) || 0) !== v) { P.uniform1f.call(g, where.get(prog), v); told.set(prog, v) } };
  wrap('bindFramebuffer', (w, a) => { fb = a[1]; return w.apply(g, a) }); wrap('viewport', (w, a) => { view = a; return w.apply(g, a) });
  for (const n of ['enable', 'disable']) wrap(n, (w, a) => { if (a[0] === g.SCISSOR_TEST) cut = n === 'enable'; return w.apply(g, a) });
  wrap('bindBuffer', (w, a) => { bound[a[0]] = a[1]; return w.apply(g, a) }); const bytes = x => x?.byteLength ?? (typeof x === 'number' ? x : 0);
  wrap('bufferData', (w, a) => { const b = bound[a[0]], n = bytes(a[1]); S.kb += n / 1024; if (S.mode === 'sent' && b && size.get(b) === n) return; if (b) size.set(b, n); return w.apply(g, a) });
  wrap('bufferSubData', (w, a) => { S.kb += bytes(a[2]) / 1024; if (S.mode !== 'sent') return w.apply(g, a) }); wrap('texSubImage2D', (w, a) => { S.kb += bytes(a.at(-1)) / 1024; if (S.mode !== 'sent') return w.apply(g, a) });
  for (const [n, i, k] of [['drawArrays', 2], ['drawElements', 1], ['drawArraysInstanced', 2, 3], ['drawElementsInstanced', 1, 4]]) wrap(n, (w, a) => {
    S.draws = (S.draws || 0) + 1; S.tris = (S.tris || 0) + a[i] / 3 * (k ? a[k] : 1); const m = S.mode, side = fb && (Math.abs(view[2] - c.width) > 2 || Math.abs(view[3] - c.height) > 2);
    if (!a[i] || k && !a[k]) return w.apply(g, a);
    if (CLOSER) { tell(m); if (m === 'half' || m === 'eighth') a[i] = Math.max(3, Math.floor(a[i] / (m === 'half' ? 6 : 24)) * 3); if (m !== 'hidden') return w.apply(g, a); P.colorMask.call(g, false, false, false, false); w.apply(g, a); P.colorMask.call(g, true, true, true, true); return }
    if (m === 'still' || m === 'main' && side || m === 'side' && !side) return; if (m === 'tiny') { a[i] = 3; if (k) a[k] = 1 } if (m !== 'dot') return w.apply(g, a); if (cut) return w.apply(g, a); P.enable.call(g, g.SCISSOR_TEST); P.scissor.call(g, 0, 0, 1, 1); w.apply(g, a); P.disable.call(g, g.SCISSOR_TEST) });
  S.begin = () => { S.mode = LESS_WORK[(S.n / EACH | 0) % LESS_WORK.length]; S.before = S.draws || 0 };
  S.end = (from, js) => { if ((S.draws || 0) === S.before) return; const px = S.px ||= new Uint8Array(4), old = fb; P.bindFramebuffer.call(g, g.FRAMEBUFFER, null); P.readPixels.call(g, 0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); P.bindFramebuffer.call(g, g.FRAMEBUFFER, old); if (S.n++ % EACH > 2) S.times[S.mode].push(now() - from); S.js.push(js); S.count++ };
  S.clear = () => { S.n = S.calls = S.asks = S.kb = S.count = S.draws = S.tris = 0; S.asked = {}; S.js = []; for (const m of LESS_WORK) S.times[m] = [] };
  S.say = () => { const k = S.count || 1, top = Object.entries(S.asked).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([n, x]) => n + ' ' + Math.round(x / k)).join(' '); return LESS_WORK.map(m => m + ' ' + Math.round(mid(S.times[m]) ?? -1)).join(' ') + ` script ${Math.round(mid(S.js) || 0)} pictures ${S.count} calls ${Math.round(S.calls / k)} draws ${Math.round(S.draws / k)} ktris ${Math.round(S.tris / k / 1000)} kb ${Math.round(S.kb / k)} asks ${Math.round(S.asks / k)} ${top} ${c.width}x${c.height}` };
  return S;
}

/* ---- a frame with a page in it that is watched ---- */
function spy(win, rec, size) { // runs in the page's window before anything else
  if (rec.hour) win.Date.prototype.getHours = () => rec.hour; // the tower opens by day or after dark, as its part says
  const own = {}, store = {getItem: k => own[k] ?? null, setItem: (k, v) => { own[k] = String(v) }, removeItem: k => { delete own[k] }, clear() {}, key: i => Object.keys(own)[i], get length() { return Object.keys(own).length }}; rec.store = store; Object.assign(own, rec.saves);
  Object.defineProperty(win, 'localStorage', {value: new Proxy(store, {get: (s, k) => k in s ? s[k] : own[k], set: (s, k, v) => { own[k] = String(v); return true }})}); if (size) Object.defineProperty(win, 'devicePixelRatio', {get: () => size});
  win.Element.prototype.setPointerCapture = function () { rec.held = this }; win.Element.prototype.releasePointerCapture = () => { rec.held = null }; win.Element.prototype.hasPointerCapture = function () { return rec.held === this };
  const raw = win.requestAnimationFrame.bind(win); let list = null, frames = 0;
  win.requestAnimationFrame = f => { if (!list) { list = []; raw(t => { const l = list; list = null; rec.frame(t, () => { for (const x of l) try { x.f && x.f(t) } catch (e) { rec.errors.push(e.message) } }) }) } const x = {f, id: ++frames}; list.push(x); return x.id }; win.cancelAnimationFrame = id => { const x = list?.find(x => x.id === id); if (x) x.f = null };
  const get = win.HTMLCanvasElement.prototype.getContext, seen = new Set(); win.HTMLCanvasElement.prototype.getContext = function (k, ...a) { if (rec.rough && /webgl/.test(k)) a[0] = {...a[0], antialias: false}; const g = get.call(this, k, ...a); if (g && /webgl/.test(k) && !seen.has(g)) { seen.add(g); rec.open(g, this) } return g };
  if (Q.has('ops')) { const P = win.CanvasRenderingContext2D.prototype, O = rec.ops; for (const n of ['fill', 'stroke', 'fillRect', 'fillText', 'strokeText', 'drawImage', 'clearRect', 'putImageData', 'createLinearGradient', 'createRadialGradient']) { const was = P[n]; P[n] = function (...a) { O[n] = (O[n] || 0) + 1; if (this.shadowBlur && !/clear|put|create/.test(n)) O.blurred = (O.blurred || 0) + 1; if (this.filter !== 'none') O.filtered = (O.filtered || 0) + 1; if (n === 'drawImage' || n === 'fillRect') { const m = this.getTransform(), l = a.length, w = n === 'fillRect' ? a[2] : l > 5 ? a[7] : l > 3 ? a[3] : a[0].width, h = n === 'fillRect' ? a[3] : l > 5 ? a[8] : l > 3 ? a[4] : a[0].height; O.Mpx = (O.Mpx || 0) + Math.min(this.canvas.width * this.canvas.height, Math.abs((m.a * m.d - m.b * m.c) * w * h)) / 1e6 } return was.apply(this, a) } } }
  win.addEventListener('error', e => rec.errors.push(e.message)); win.addEventListener('unhandledrejection', e => rec.errors.push(String(e.reason)));
}
let rough = false, hour = 0; // without smoothed edges; the time of day in the page
async function frame(path, size, saves = {}) {
  const f = document.createElement('iframe'), rec = {saves, rough, hour, ops: {}, errors: [], on: false, reset() { for (const k in rec.ops) delete rec.ops[k]; Object.assign(rec, {gaps: [], js: [], gpu: [], calls: [], tris: [], last: 0, m: meter(), lag: [0, 0, 0, 0, 0, 0], idle: 0}); if (heat) heat.list.length = 0; for (const G of rec.gls || []) G.S?.clear() }, gls: []}; rec.reset();
  rec.open = (g, c) => {
    const X = g.getExtension('EXT_disjoint_timer_query_webgl2'), G = {g, c, X, open: [], calls: 0, tris: 0}; rec.gls.push(G); if (variant === 'short') { const was = g.shaderSource; g.shaderSource = function (x, t) { was.call(g, x, cheaper(t, true).s) } } if (PARTS) { G.S = dissect(g, c); return }
    for (const [n, i, k] of [['drawArrays', 2], ['drawElements', 1], ['drawArraysInstanced', 2, 3], ['drawElementsInstanced', 1, 4]]) { const was = g[n]; if (was) g[n] = function (...a) { G.calls++; G.tris += a[i] / 3 * (k ? a[k] : 1); return was.apply(g, a) } }
  };
  rec.frame = (t, run) => {
    const T = rec.on ? rec.gls.filter(G => G.X) : []; for (const G of rec.gls) { G.calls = G.tris = 0; if (rec.on) G.S?.begin() }
    for (const G of T) { G.q = G.g.createQuery(); G.g.beginQuery(G.X.TIME_ELAPSED_EXT, G.q) } const a = now(); run(); const js = now() - a; if (PARTS && rec.on) for (const G of rec.gls) G.S.end(a, js);
    for (const G of T) { G.g.endQuery(G.X.TIME_ELAPSED_EXT); if (G.calls) G.open.push(G.q); else G.g.deleteQuery(G.q); while (G.open.length && G.g.getQueryParameter(G.open[0], G.g.QUERY_RESULT_AVAILABLE)) { const q = G.open.shift(); rec.gpu.push(G.g.getQueryParameter(q, G.g.QUERY_RESULT) / 1e6); G.g.deleteQuery(q) } }
    if (!rec.on) return; heat?.draw(); if (rec.last) rec.gaps.push(t - rec.last); rec.last = t; rec.js.push(js); rec.m.frame(t); const calls = rec.gls.reduce((s, G) => s + G.calls, 0); if (rec.gls.length) if (calls) { rec.calls.push(calls); rec.tris.push(rec.gls.reduce((s, G) => s + G.tris, 0)) } else rec.idle++;
  };
  rec.say = () => { let s = ''; for (const G of rec.gls) if (G.S.count) s += G.S.say(); return (s || 'nothing drawn') + (rec.errors.length ? ' ERR ' + rec.errors[0].slice(0, 60) : '') };
  rec.take = () => { const l = rec.m.take() || [0, 0, 0, 0, 0, 0], ref = heat && mid(heat.list), gpu = mid(rec.gpu); return {frames: rec.js.length, idle: rec.idle, fps: rec.gaps.length ? Math.round(1000 / (rec.gaps.reduce((a, b) => a + b, 0) / rec.gaps.length)) : 0, 'lost %': l[1] ? +(l[2] / l[1] * 100).toFixed(1) : null, script: mid(rec.js), 'script 95': mid(rec.js, .95), longest: rec.js.length ? Math.round(Math.max(...rec.js)) : 0, gpu, ref, 'gpu/ref': gpu && ref ? +(gpu / ref).toFixed(2) : null, 'gpu/ref 95': gpu && ref ? +(mid(rec.gpu, .95) / ref).toFixed(2) : null, calls: mid(rec.calls), 'k tris': rec.tris.length ? Math.round(mid(rec.tris) / 1000) : null, Mpx: +rec.gls.reduce((s, G) => Math.max(s, G.c.width * G.c.height / 1e6), [...f.contentDocument.querySelectorAll('canvas')].reduce((s, c) => Math.max(s, c.width * c.height / 1e6), 0)).toFixed(1), ...(Q.has('ops') ? {ops: Object.fromEntries(Object.entries(rec.ops).map(([k, v]) => [k, +(v / rec.js.length).toFixed(1)]))} : {}), ...(rec.errors.length ? {errors: [...new Set(rec.errors)].slice(0, 3)} : {})} };
  // the longest time in which the page stood still, from its loading on: also what no picture shows, such as shaders being made
  rec.stop = 0; let tick = now(); const watch = setInterval(() => { const n = now(); rec.stop = Math.max(rec.stop, Math.round(n - tick)); tick = n }, 5), stops = () => { const s = rec.stop; rec.stop = 0; return s }; rec.stops = stops;
  Object.assign(f.style, {width: W + 'px', height: H + 'px'}); const html = await (await fetch(path)).text(), name = 'spy' + Math.random().toString(36).slice(2); self[name] = win => spy(win, rec, size);
  f.srcdoc = html.replace(/<head>/, `<head><base href="${new URL(path, location.href)}"><script>parent.${name}(window)<\/script>`); document.body.append(f); await new Promise(r => f.onload = r); rec.win = f.contentWindow; rec.done = () => { clearInterval(watch); f.remove() }; return rec;
}

/* ---- a finger, in the words of playwright ---- */
function finger(rec) {
  const win = rec.win, doc = win.document; let x = 0, y = 0, down = false;
  const send = (type, e = {}) => { const at = type === 'click' ? doc.elementFromPoint(x, y) : rec.held || doc.elementFromPoint(x, y) || doc.body, o = {bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, screenX: x, screenY: y, view: win, pointerId: 1, pointerType: 'touch', isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: down ? 1 : 0, ...e}; at?.dispatchEvent(new (type === 'click' ? win.MouseEvent : win.PointerEvent)(type, o)); if (type === 'pointerup') rec.held = null };
  const mouse = {async move(a, b, {steps = 8} = {}) { if (!down) { x = a; y = b; return } const [p, q] = [x, y]; for (let i = 1; i <= steps; i++) { x = p + (a - p) * i / steps; y = q + (b - q) * i / steps; send('pointermove'); await sleep(16) } }, async down() { down = true; send('pointerdown') }, async up() { down = false; send('pointerup'); send('click') }};
  const page = {mouse, touchscreen: {async tap(a, b) { x = a; y = b; await mouse.down(); await sleep(30); await mouse.up() }}, waitForTimeout: sleep};
  const run = (f, a) => { win.arg = a; return win.eval('(' + String(f).replace(/(self\.test\.speed ?= ?)\d+/g, '$10+1') + ')(arg)') }; // no fast forward here
  return {page, frame: {evaluate: async (f, a) => run(f, a), async waitForFunction(f, a) { while (!run(f, a)) await sleep(30) }}};
}
const within = (p, ms) => Promise.race([p, sleep(ms).then(() => { throw Error('time') })]);

// as on a device that was slow last time, for a run that begins with the second start
const kept = {tower: {'remix-sharp': JSON.stringify([1, 1, Date.now(), Math.min(3, D)])}}, keep = s => Object.fromEntries(Array.from({length: s.length}, (_, i) => s.key(i)).map(k => [k, s.getItem(k)]));
async function game(id, dir = '../', size = D) {
  const {solve} = await import(`../games/${id}/test.mjs`), early = new Set(), all = e => e.data?.type === 'hello' && early.add(e.source); addEventListener('message', all); const rec = await frame(`${dir}games/${id}/index.html`, size, {...(variant === '2' && kept[id]), [`game-${id}-level`]: String(LEVEL)});

  while (!early.has(rec.win)) await sleep(20); removeEventListener('message', all); return play();
  async function play() {
    let won = false; const ear = e => { if (e.source === rec.win && e.data?.type === 'won') won = true }; addEventListener('message', ear); rec.on = true; const t0 = now(); rec.win.postMessage({remix: 1, type: 'start', coins: 500, sound: false, vib: false, insets: [0, 0, 0, 0], others: true, city: true}, '*'); await sleep(1500); const start = {...rec.take()}, stop = rec.stops(); rec.reset(); await sleep(1000); const rest = rec.take(); rec.reset();
    const {page, frame: fr} = finger(rec); let end = 'level won'; const t = now(); try { await within(solve(page, fr, rec.win.benchLevel ?? LEVEL, false), LONG); while (!won && now() - t < LONG) await sleep(50) } catch (e) { end = e.message === 'time' ? 'time up' : String(e.message) } if (!won && end === 'level won') end = 'not won';
    const r = rec.take(), said = PARTS && rec.say(); rec.on = false; removeEventListener('message', ear); kept[id] = keep(rec.store); rec.done(); if (PARTS) return {sharp: `stop=${stop} ` + said}; return {...r, 'start longest': start.longest, 'at rest: frames drawn': rest.frames - rest.idle, 'rest gpu/ref': rest['gpu/ref'], end};
  }
}
// 'blank-heat': with the context of the fixed picture beside it, as in every run before Dec 30, 19:30, which showed an empty canvas at 6 to 37 a second on an iPad
async function blank(size, heat) { if (heat) (self.warm = Object.assign(document.createElement('canvas'), {width: 2048, height: 2048})).getContext('webgl2').getExtension('EXT_disjoint_timer_query_webgl2'); const rec = await frame('blank.html', size); await sleep(500); rec.reset(); rec.on = true; await sleep(3000); const r = rec.take(); rec.done(); return PARTS ? {sharp: r.fps + ' fps'} : r }
async function tower(rooms, at, dir = '../', size = D) {
  hour = at; const rec = await frame(dir + 'skyline/demo.html', size, variant === '2' ? kept.tower : {}).finally(() => hour = 0), out = {}; while (!rec.win.skyline) await sleep(50); const city = rec.win.skyline, all = ['snake', 'hole', 'fluid', 'munch', 'hexa', 'parking', 'piggy', 'screw', 'bus', 'marble', 'goods', 'gems', 'tiles', 'rope'], {page} = finger(rec), part = async (name, f) => { rec.reset(); rec.on = true; await f(); rec.on = false; out[name] = rec.take() };
  rec.win.document.getElementById('ui').style.display = 'none'; city.setTime(at); city.set(Array.from({length: rooms}, (_, i) => all[(i * 7 + (i / 5 | 0)) % all.length])); city.menu(60, 170); await part('opening', () => sleep(2500)); for (let i = 0; i < 400 && city.T.wanted; i++) await sleep(20); await sleep(1500); const stop = rec.stops();
  const drag = async () => { for (let i = 0; i < 4; i++) { await page.mouse.move(W * .2, H * .5); await page.mouse.down(); await page.mouse.move(W * .8, H * .5, {steps: 30}); await page.mouse.up(); await sleep(250) } };
  if (PARTS) { rec.reset(); rec.on = true; await drag(); if (!LEAN) await drag(); const said = rec.say(); rec.on = false; rec.done(); return {said: `stop=${stop} ` + said} }
  if (!COMPARE) await part('rest', () => sleep(2500)); await part('turning', drag); if (COMPARE) { out.sharp = city.T.sharp.join(' x'); rec.done(); return out }
  await part('level won', async () => { const el = rec.win.document.getElementById('level'); el.style.visibility = 'visible'; await city.land(el, 'bus', 30, 60, 170, 5); await sleep(1500) });
  await part('zooming', async () => { for (let i = 0; i < 2; i++) { await page.touchscreen.tap(W / 2, H * .6); await sleep(1500) } });
  out.sharp = city.T.sharp.join(' x');
  // how long one picture takes in all, at three sizes: reading a pixel back waits for the graphics chip, and that works everywhere
  city.stop(); const ren = city.T.ren, g = ren.getContext(), px = new Uint8Array(4), one = f => { f(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px) }, cost = async f => { const l = []; for (let i = 0; i < 14; i++) { const a = now(); one(f); if (i > 3) l.push(now() - a); await sleep(4) } return Math.round(mid(l) * 10) / 10 };
  const each = {}; for (const k of [D, 1.5, 1]) { ren.setPixelRatio(k); ren.setSize(W, H, false); each['x' + k] = await cost(() => { ren.shadowMap.needsUpdate = false; city.T.draw() }) } each['x1 and shadows'] = await cost(() => { ren.shadowMap.needsUpdate = true; city.T.draw() }); ren.setPixelRatio(D); ren.setSize(W, H, false); city.T.quick(); each.rest = await cost(() => city.T.quick()); out.cost = {ms: each}; if (!dir.includes('old')) kept.tower = keep(rec.store);
  rec.done(); return out;
}

async function send(result) {
  const n = x => x == null ? '' : +x, lines = [`${result.screen} ${result.agent.slice(0, 190)} ${matchMedia('(display-mode: browser)').matches ? '' : 'installed'} ${heat ? '' : 'no timer'} awake ${result.awake}`, ...Object.entries(result.parts).map(([k, p]) => k + ' ' + (p.ms ? Object.entries(p.ms).map(x => x.join('=')).join(' ') : p.sharp || [p.fps, p['lost %'], p.script, p['script 95'], p.longest, p['start longest'], p.errors?.[0]?.slice(0, 40)].map(x => typeof x === 'string' ? x : n(x)).join('/')))];
  const texts = ['']; for (const l of lines) if (texts.at(-1).length + l.length > 280) texts.push(l); else texts[texts.length - 1] += (texts.at(-1) && '; ') + l;
  const say = document.createElement('p'); $('card').prepend(say); say.style.cssText = 'font-size:34px;font-weight:700'; say.textContent = 'Sending ...'; const id = Math.floor(Date.now() / 1000) * 2 ** 20; let ok = 0;
  for (let i = 0; i < texts.length; i++) try { const r = await fetch('../report', {method: 'POST', credentials: 'omit', cache: 'no-store', body: JSON.stringify({i: id + i, m: {w: 0, text: `SPEED ${i + 1}/${texts.length} ` + texts[i], de: 0, n: 0}})}); if ((await r.json()).got) ok++ } catch (e) {}
  say.textContent = ok === texts.length ? 'Fertig, danke! Du kannst die Seite schliessen. (Sent, thank you.)' : 'Not everything could be sent. Please take a screenshot of this page.';
}
async function run() {
  let awake = 'no'; const stay = async () => { try { await navigator.wakeLock.request('screen'); awake = 'yes' } catch (e) {} }; await stay(); document.addEventListener('visibilitychange', () => { if (document.hidden) awake += ' hidden'; else stay() }); // a browser may want a tap first: so better without ?go
  $('card').innerHTML = `<div style="font-size:64px;font-weight:700">${BROWSER}</div><h1>Bitte nicht berühren, etwa ${COMPARE || PARTS ? 3 : 5} Minuten.</h1><p>Please don't touch the screen.</p>`; await sleep(2500); $('card').hidden = true; Object.assign($('now').style, {fontSize: '30px', fontWeight: 700}); $('now').hidden = false; const result = self.result = {screen: [W, H, D].join(' x '), agent: navigator.userAgent.replace(/^Mozilla\/5\.0 /, ''), level: LEVEL + 1, parts: {}};
  for (const p of parts) { $('now').textContent = `${BROWSER}   ${parts.indexOf(p) + 1} / ${parts.length}  ${p}`; try { rough = p.endsWith('!'); variant = p.split('+')[1] || ''; const [, old, id, less] = p.match(/^(old\/)?([^@!+]+)[@!]?([^+]*)/), at = [old ? 'old/' : '../', +less || D], T = {tower: [40, 12], 'tower-night': [40, 21], 'tower-300': [300, 12], 'tower-1700': [1700, 12]}[id], r = await within(/^blank/.test(id) ? blank(at[1], id === 'blank-heat') : T ? tower(...T, ...at) : game(id, ...at), 90000); if (T) for (const k in r) result.parts[p + ' ' + k] = typeof r[k] === 'string' ? {sharp: r[k]} : r[k]; else result.parts[p in result.parts ? p + ' again' : p] = r } catch (e) { result.parts[p] = {errors: [e.message]}; document.querySelectorAll('iframe').forEach(f => f.remove()) } await sleep(300) }
  const cols = ['fps', 'lost %', 'script', 'script 95', 'longest', 'gpu/ref', 'calls', 'k tris', 'Mpx']; $('now').hidden = true; $('card').hidden = false; $('card').innerHTML = `<b style="font-size:30px">Done in ${BROWSER}.</b> <span></span><table></table>`; $('card').querySelector('span').textContent = result.screen;
  const t = $('card').querySelector('table'), row = (l, k = 'td') => { const r = t.insertRow(); for (const x of l) r.append(Object.assign(document.createElement(k), {textContent: x ?? ''})) }; row(['', ...cols], 'th'); for (const p in result.parts) row([p, ...cols.map(c => result.parts[p][c])]); result.awake = awake; result.done = true; if (Q.has('send')) await send(result);
}
self.go = run; if (Q.has('go')) run(); else { $('card').innerHTML = '<p>Plays the tower and every game by itself, about ' + (CHECK ? 5 : LEAN ? 4 : COMPARE || PARTS ? 3 : 5) + ' minutes. Please keep this page open and don\'t touch the screen. Your levels and coins stay as they are.</p><button style="font-size:32px;padding:14px 40px">Start</button>'; $('card').querySelector('button').onclick = run }
