// How much work the tower and the games are, measured on the device that opens /bench/. Everything is played by itself: the games by the
// solve() of their own test.mjs, with saves of their own, so nobody's levels or coins change.
//   ?only=tower,bus        only these. ?level=49: the level that is played, counted from 0
//   ?size=820x1180x2       as on a screen of that size and pixel density (not given: this one)
//   ?send                  the result goes to our own statistics, as letters of the dev address (stats/worker.js), so that nobody has to copy it
//   ?compare               about 3 minutes: the tower after dark, bus and piggy as they are now and as they were before Dec 30, 2026, 18:30 (bench/old), each as sharp as the screen
//                          and with the pixels of 2.7 million (@), and an empty canvas. As now, a canvas changes its size between moving and rest; with @ it never does.
//                          So of each four: old and new at the same size show the drawing, now with and without @ the changes of size
//   ?ops                   counts what games on a flat canvas (2d) draw per frame: calls, blurred shadows, megapixels of pictures. Slows them down
//   ?go                    starts without a tap. The result is also in self.result
// Per part: frames, lost (as in lag.js), script (ms per frame in the page's own code, usual and the slowest twentieth), longest, graphics
// (ms per frame on the graphics chip, only where the browser tells: Chrome on a computer), calls and triangles per frame.
// The clock of a graphics chip changes with its load. So a fixed picture is drawn along with every frame, and its time (ref) tells how fast
// the chip was: compare gpu / ref, never gpu alone.
import {meter} from '../lag.js'; import {levels as levelsOf} from '../skyline/rules.js';
const Q = new URLSearchParams(location.search), $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms)), now = () => performance.now();
const [W, H, D] = Q.get('size')?.split('x').map(Number) || [innerWidth, innerHeight, devicePixelRatio], LEVEL = +(Q.get('level') ?? 48), LONG = +(Q.get('sec') || (Q.has('compare') ? 6 : 9)) * 1000;
self.process = {argv: ['', 'bench'], env: {}, exit() {}, stdout: {write() {}}, on() {}, cwd: () => '/'};
const games = (await (await fetch('../games.json')).json()).map(p => p.slice(6)), only = Q.get('only')?.split(','), LESS = Math.min(D, Math.floor(Math.sqrt(2.7e6 / W / H) * 100 - 1) / 100), COMPARE = Q.has('compare'), parts = COMPARE ? ['blank', 'blank@' + LESS, ...['bus', 'piggy', 'tower-night'].flatMap(x => ['old/' + x, x, 'old/' + x + '@' + LESS, x + '@' + LESS]), 'old/bus', 'bus'].filter(p => !only || only.some(o => p.split(/[/@]/).includes(o))) : ['tower', 'tower-night', 'tower-300', 'tower-1700', ...games].filter(p => only ? only.includes(p) : !/\d/.test(p));
const mid = (a, k = .5) => a.length ? +[...a].sort((x, y) => x - y)[Math.min(a.length - 1, a.length * k | 0)].toFixed(2) : null;

/* ---- the fixed picture ---- */
const heat = (() => {
  const c = Object.assign(document.createElement('canvas'), {id: 'heat', width: 2048, height: 2048}), g = c.getContext('webgl2'), X = g?.getExtension('EXT_disjoint_timer_query_webgl2'); if (!X) return null; document.body.append(c);
  const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0,1);}'], [g.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;out vec4 o;void main(){vec2 p=gl_FragCoord.xy*.01;for(int i=0;i<200;i++)p=sin(p.yx*1.3+float(i)*.1)+p*.5;o=vec4(p,0,1);}']]) { const s0 = g.createShader(t); g.shaderSource(s0, s); g.compileShader(s0); g.attachShader(p, s0) } g.linkProgram(p); g.useProgram(p); g.bindVertexArray(g.createVertexArray());
  const open = [], list = []; return {list, draw() { const q = g.createQuery(); g.beginQuery(X.TIME_ELAPSED_EXT, q); g.drawArrays(g.TRIANGLES, 0, 3); g.endQuery(X.TIME_ELAPSED_EXT); open.push(q); while (open.length && g.getQueryParameter(open[0], g.QUERY_RESULT_AVAILABLE)) { const q = open.shift(); list.push(g.getQueryParameter(q, g.QUERY_RESULT) / 1e6); g.deleteQuery(q) } }};
})();

/* ---- a frame with a page in it that is watched ---- */
function spy(win, rec, size) { // runs in the page's window before anything else
  const own = {}, store = {getItem: k => own[k] ?? null, setItem: (k, v) => { own[k] = String(v) }, removeItem: k => { delete own[k] }, clear() {}, key: i => Object.keys(own)[i], get length() { return Object.keys(own).length }}; rec.store = store; Object.assign(own, rec.saves);
  Object.defineProperty(win, 'localStorage', {value: new Proxy(store, {get: (s, k) => k in s ? s[k] : own[k], set: (s, k, v) => { own[k] = String(v); return true }})}); if (size) Object.defineProperty(win, 'devicePixelRatio', {get: () => size});
  win.Element.prototype.setPointerCapture = function () { rec.held = this }; win.Element.prototype.releasePointerCapture = () => { rec.held = null }; win.Element.prototype.hasPointerCapture = function () { return rec.held === this };
  const raw = win.requestAnimationFrame.bind(win); let list = null, frames = 0;
  win.requestAnimationFrame = f => { if (!list) { list = []; raw(t => { const l = list; list = null; rec.frame(t, () => { for (const x of l) try { x.f && x.f(t) } catch (e) { rec.errors.push(e.message) } }) }) } const x = {f, id: ++frames}; list.push(x); return x.id }; win.cancelAnimationFrame = id => { const x = list?.find(x => x.id === id); if (x) x.f = null };
  const get = win.HTMLCanvasElement.prototype.getContext, seen = new Set(); win.HTMLCanvasElement.prototype.getContext = function (k, ...a) { const g = get.call(this, k, ...a); if (g && /webgl/.test(k) && !seen.has(g)) { seen.add(g); rec.open(g, this) } return g };
  if (Q.has('ops')) { const P = win.CanvasRenderingContext2D.prototype, O = rec.ops; for (const n of ['fill', 'stroke', 'fillRect', 'fillText', 'strokeText', 'drawImage', 'clearRect', 'putImageData', 'createLinearGradient', 'createRadialGradient']) { const was = P[n]; P[n] = function (...a) { O[n] = (O[n] || 0) + 1; if (this.shadowBlur && !/clear|put|create/.test(n)) O.blurred = (O.blurred || 0) + 1; if (this.filter !== 'none') O.filtered = (O.filtered || 0) + 1; if (n === 'drawImage' || n === 'fillRect') { const m = this.getTransform(), l = a.length, w = n === 'fillRect' ? a[2] : l > 5 ? a[7] : l > 3 ? a[3] : a[0].width, h = n === 'fillRect' ? a[3] : l > 5 ? a[8] : l > 3 ? a[4] : a[0].height; O.Mpx = (O.Mpx || 0) + Math.min(this.canvas.width * this.canvas.height, Math.abs((m.a * m.d - m.b * m.c) * w * h)) / 1e6 } return was.apply(this, a) } } }
  win.addEventListener('error', e => rec.errors.push(e.message)); win.addEventListener('unhandledrejection', e => rec.errors.push(String(e.reason)));
}
async function frame(path, size, saves = {}) {
  const f = document.createElement('iframe'), rec = {saves, ops: {}, errors: [], on: false, reset() { for (const k in rec.ops) delete rec.ops[k]; Object.assign(rec, {gaps: [], js: [], gpu: [], calls: [], tris: [], last: 0, m: meter(), lag: [0, 0, 0, 0, 0, 0], idle: 0}); if (heat) heat.list.length = 0 }, gls: []}; rec.reset();
  rec.open = (g, c) => {
    const X = g.getExtension('EXT_disjoint_timer_query_webgl2'), G = {g, c, X, open: [], calls: 0, tris: 0}; rec.gls.push(G);
    for (const [n, i, k] of [['drawArrays', 2], ['drawElements', 1], ['drawArraysInstanced', 2, 3], ['drawElementsInstanced', 1, 4]]) { const was = g[n]; if (was) g[n] = function (...a) { G.calls++; G.tris += a[i] / 3 * (k ? a[k] : 1); return was.apply(g, a) } }
  };
  rec.frame = (t, run) => {
    const T = rec.on ? rec.gls.filter(G => G.X) : []; for (const G of rec.gls) G.calls = G.tris = 0;
    for (const G of T) { G.q = G.g.createQuery(); G.g.beginQuery(G.X.TIME_ELAPSED_EXT, G.q) } const a = now(); run(); const js = now() - a;
    for (const G of T) { G.g.endQuery(G.X.TIME_ELAPSED_EXT); if (G.calls) G.open.push(G.q); else G.g.deleteQuery(G.q); while (G.open.length && G.g.getQueryParameter(G.open[0], G.g.QUERY_RESULT_AVAILABLE)) { const q = G.open.shift(); rec.gpu.push(G.g.getQueryParameter(q, G.g.QUERY_RESULT) / 1e6); G.g.deleteQuery(q) } }
    if (!rec.on) return; heat?.draw(); if (rec.last) rec.gaps.push(t - rec.last); rec.last = t; rec.js.push(js); rec.m.frame(t); const calls = rec.gls.reduce((s, G) => s + G.calls, 0); if (rec.gls.length) if (calls) { rec.calls.push(calls); rec.tris.push(rec.gls.reduce((s, G) => s + G.tris, 0)) } else rec.idle++;
  };
  rec.take = () => { const l = rec.m.take() || [0, 0, 0, 0, 0, 0], ref = heat && mid(heat.list), gpu = mid(rec.gpu); return {frames: rec.js.length, idle: rec.idle, fps: rec.gaps.length ? Math.round(1000 / (rec.gaps.reduce((a, b) => a + b, 0) / rec.gaps.length)) : 0, 'lost %': l[1] ? +(l[2] / l[1] * 100).toFixed(1) : null, script: mid(rec.js), 'script 95': mid(rec.js, .95), longest: rec.js.length ? Math.round(Math.max(...rec.js)) : 0, gpu, ref, 'gpu/ref': gpu && ref ? +(gpu / ref).toFixed(2) : null, 'gpu/ref 95': gpu && ref ? +(mid(rec.gpu, .95) / ref).toFixed(2) : null, calls: mid(rec.calls), 'k tris': rec.tris.length ? Math.round(mid(rec.tris) / 1000) : null, Mpx: +rec.gls.reduce((s, G) => Math.max(s, G.c.width * G.c.height / 1e6), [...f.contentDocument.querySelectorAll('canvas')].reduce((s, c) => Math.max(s, c.width * c.height / 1e6), 0)).toFixed(1), ...(Q.has('ops') ? {ops: Object.fromEntries(Object.entries(rec.ops).map(([k, v]) => [k, +(v / rec.js.length).toFixed(1)]))} : {}), ...(rec.errors.length ? {errors: [...new Set(rec.errors)].slice(0, 3)} : {})} };
  Object.assign(f.style, {width: W + 'px', height: H + 'px'}); const html = await (await fetch(path)).text(), name = 'spy' + Math.random().toString(36).slice(2); self[name] = win => spy(win, rec, size);
  f.srcdoc = html.replace(/<head>/, `<head><base href="${new URL(path, location.href)}"><script>parent.${name}(window)<\/script>`); document.body.append(f); await new Promise(r => f.onload = r); rec.win = f.contentWindow; rec.done = () => f.remove(); return rec;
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

async function game(id, dir = '../', size = D) {
  const {solve} = await import(`../games/${id}/test.mjs`), early = new Set(), all = e => e.data?.type === 'hello' && early.add(e.source); addEventListener('message', all); const rec = await frame(`${dir}games/${id}/index.html`, size, {[`game-${id}-level`]: String(LEVEL)});

  while (!early.has(rec.win)) await sleep(20); removeEventListener('message', all); return play();
  async function play() {
    let won = false; const ear = e => { if (e.source === rec.win && e.data?.type === 'won') won = true }; addEventListener('message', ear); rec.on = true; const t0 = now(); rec.win.postMessage({remix: 1, type: 'start', coins: 500, sound: false, vib: false, insets: [0, 0, 0, 0], others: true, city: true}, '*'); await sleep(1500); const start = {...rec.take()}; rec.reset(); await sleep(1000); const rest = rec.take(); rec.reset();
    const {page, frame: fr} = finger(rec); let end = 'level won'; const t = now(); try { await within(solve(page, fr, rec.win.benchLevel ?? LEVEL, false), LONG); while (!won && now() - t < LONG) await sleep(50) } catch (e) { end = e.message === 'time' ? 'time up' : String(e.message) } if (!won && end === 'level won') end = 'not won';
    const r = rec.take(); rec.on = false; removeEventListener('message', ear); rec.done(); return {...r, 'start longest': start.longest, 'at rest: frames drawn': rest.frames - rest.idle, 'rest gpu/ref': rest['gpu/ref'], end};
  }
}
async function blank(size) { const rec = await frame('blank.html', size); await sleep(500); rec.reset(); rec.on = true; await sleep(3000); const r = rec.take(); rec.done(); return r }
async function tower(rooms, hour, dir = '../', size = D) {
  const rec = await frame(dir + 'skyline/demo.html', size), out = {}; while (!rec.win.skyline) await sleep(50); const city = rec.win.skyline, all = ['snake', 'hole', 'fluid', 'munch', 'hexa', 'parking', 'piggy', 'screw', 'bus', 'marble', 'goods', 'gems', 'tiles', 'rope'], {page} = finger(rec), part = async (name, f) => { rec.reset(); rec.on = true; await f(); rec.on = false; out[name] = rec.take() };
  rec.win.document.getElementById('ui').style.display = 'none'; city.setTime(hour); city.set(Array.from({length: rooms}, (_, i) => all[(i * 7 + (i / 5 | 0)) % all.length])); city.menu(60, 170); await part('opening', () => sleep(2500)); for (let i = 0; i < 400 && city.T.wanted; i++) await sleep(20); await sleep(1500);
  const drag = async () => { for (let i = 0; i < 4; i++) { await page.mouse.move(W * .2, H * .5); await page.mouse.down(); await page.mouse.move(W * .8, H * .5, {steps: 30}); await page.mouse.up(); await sleep(250) } };
  if (!COMPARE) await part('rest', () => sleep(2500)); await part('turning', drag); if (COMPARE) { out.sharp = city.T.sharp.join(' x'); rec.done(); return out }
  await part('level won', async () => { const el = rec.win.document.getElementById('level'); el.style.visibility = 'visible'; await city.land(el, 'bus', 30, 60, 170, 5); await sleep(1500) });
  await part('zooming', async () => { for (let i = 0; i < 2; i++) { await page.touchscreen.tap(W / 2, H * .6); await sleep(1500) } });
  out.sharp = city.T.sharp.join(' x');
  // how long one picture takes in all, at three sizes: reading a pixel back waits for the graphics chip, and that works everywhere
  city.stop(); const ren = city.T.ren, g = ren.getContext(), px = new Uint8Array(4), one = f => { f(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px) }, cost = async f => { const l = []; for (let i = 0; i < 14; i++) { const a = now(); one(f); if (i > 3) l.push(now() - a); await sleep(4) } return Math.round(mid(l) * 10) / 10 };
  const each = {}; for (const k of [D, 1.5, 1]) { ren.setPixelRatio(k); ren.setSize(W, H, false); each['x' + k] = await cost(() => { ren.shadowMap.needsUpdate = false; city.T.draw() }) } each['x1 and shadows'] = await cost(() => { ren.shadowMap.needsUpdate = true; city.T.draw() }); ren.setPixelRatio(D); ren.setSize(W, H, false); city.T.quick(); each.rest = await cost(() => city.T.quick()); out.cost = {ms: each};
  rec.done(); return out;
}

async function send(result) {
  const n = x => x == null ? '' : +x, lines = [`${result.screen} ${result.agent.slice(0, 190)} ${matchMedia('(display-mode: browser)').matches ? '' : 'installed'} ${heat ? '' : 'no timer'}`, ...Object.entries(result.parts).map(([k, p]) => k + ' ' + (p.ms ? Object.entries(p.ms).map(x => x.join('=')).join(' ') : p.sharp || [p.fps, p['lost %'], p.script, p['script 95'], p.longest, p['start longest'], p.errors?.[0]?.slice(0, 40)].map(x => typeof x === 'string' ? x : n(x)).join('/')))];
  const texts = ['']; for (const l of lines) if (texts.at(-1).length + l.length > 280) texts.push(l); else texts[texts.length - 1] += (texts.at(-1) && '; ') + l;
  const say = document.createElement('p'); $('card').prepend(say); say.textContent = 'Sending ...'; const id = Math.floor(Date.now() / 1000) * 2 ** 20; let ok = 0;
  for (let i = 0; i < texts.length; i++) try { const r = await fetch('../report', {method: 'POST', credentials: 'omit', cache: 'no-store', body: JSON.stringify({i: id + i, m: {w: 0, text: `SPEED ${i + 1}/${texts.length} ` + texts[i], de: 0, n: 0}})}); if ((await r.json()).got) ok++ } catch (e) {}
  say.textContent = ok === texts.length ? 'Sent. Thank you, you can close this page.' : 'Not everything could be sent. Please take a screenshot of this page.';
}
async function run() {
  try { await navigator.wakeLock?.request('screen') } catch (e) {}
  $('card').hidden = true; $('now').hidden = false; const result = self.result = {screen: [W, H, D].join(' x '), agent: navigator.userAgent.replace(/^Mozilla\/5\.0 /, ''), level: LEVEL + 1, parts: {}};
  for (const p of parts) { $('now').textContent = `${parts.indexOf(p) + 1} / ${parts.length}  ${p}`; try { const [, old, id, less] = p.match(/^(old\/)?([^@]+)@?(.*)/), at = [old ? 'old/' : '../', +less || D], T = {tower: [40, 12], 'tower-night': [40, 21], 'tower-300': [300, 12], 'tower-1700': [1700, 12]}[id], r = await within(id === 'blank' ? blank(at[1]) : T ? tower(...T, ...at) : game(id, ...at), 90000); if (T) for (const k in r) result.parts[p + ' ' + k] = typeof r[k] === 'string' ? {sharp: r[k]} : r[k]; else result.parts[p in result.parts ? p + ' again' : p] = r } catch (e) { result.parts[p] = {errors: [e.message]}; document.querySelectorAll('iframe').forEach(f => f.remove()) } await sleep(300) }
  const cols = ['fps', 'lost %', 'script', 'script 95', 'longest', 'gpu/ref', 'calls', 'k tris', 'Mpx']; $('now').hidden = true; $('card').hidden = false; $('card').innerHTML = `<b>Done.</b> <span></span><table></table>`; $('card').querySelector('span').textContent = result.screen;
  const t = $('card').querySelector('table'), row = (l, k = 'td') => { const r = t.insertRow(); for (const x of l) r.append(Object.assign(document.createElement(k), {textContent: x ?? ''})) }; row(['', ...cols], 'th'); for (const p in result.parts) row([p, ...cols.map(c => result.parts[p][c])]); result.done = true; if (Q.has('send')) await send(result);
}
self.go = run; if (Q.has('go')) run(); else { $('card').innerHTML = '<p>Plays the tower and every game by itself, about ' + (COMPARE ? 3 : 5) + ' minutes. Please keep this page open and don\'t touch the screen. Your levels and coins stay as they are.</p><button>Start</button>'; $('card').querySelector('button').onclick = run }
