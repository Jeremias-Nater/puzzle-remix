// Black Hole: steer a hole that swallows everything and grows. The rules are in js/, tools/ checks and tunes the levels (see README.md).
import {play, say, el, now, tone, buzz, calm} from './kit.js';
import {Sim, LASTS, HOT} from './js/sim.js';
import {COUNT, WORLDS, rank} from './js/levels.js';
import {KINDS, KIND, bit} from './js/things.js';
import {renderer, view} from './js/gl.js';
import {SKINS, SHAPES} from './js/skins.js';

const D = (en, de) => ({en, de}), $ = id => document.getElementById(id);
const NAMES = {magnet: D('Magnet', 'Magnet'), giant: D('Giant', 'Riese'), speed: D('Speed', 'Tempo'), freeze: D('Freeze time', 'Zeit anhalten'), double: D('Double growth', 'Doppeltes Wachstum'), clock: D('+10 seconds', '+10 Sekunden'), frenzy: D('Frenzy!', 'Fressrausch!')};
const GOAL = {grow: D('Grow to the biggest size', 'Wachse bis zur grössten Grösse'), collect: D('Eat all of these', 'Friss diese Sachen'), boss: D('Eat the giant with the crown', 'Friss den Riesen mit der Krone'), feast: D('Eat {0} things', 'Friss {0} Sachen'), gold: D('Eat the golden things', 'Friss die goldenen Sachen'), rivals: D('Eat the other holes', 'Friss die anderen Löcher'), bonus: D('Bonus: eat all you can', 'Bonus: Friss, so viel du kannst'), order: D('Eat these in order', 'Friss diese Sachen der Reihe nach'), streak: D('Reach the biggest size and eat {0} in a row without a break', 'Erreiche die grösste Grösse und friss {0} Sachen ohne Pause')};
const NOTE = {bombs: D('Bombs cost 5 seconds each', 'Bomben kosten je 5 Sekunden'), ice: D('It’s slippery here', 'Hier ist es rutschig'), shy: D('They run away', 'Sie rennen davon'), lively: D('Everything is on the move', 'Hier ist alles unterwegs'), party: D('Lots of power-ups', 'Ganz viele Power-ups'), stacks: D('Eat the piles from below', 'Friss die Stapel von unten weg'), night: D('It’s dark out here', 'Hier ist es dunkel'), bonus: D('Everything fits', 'Alles passt rein'), wind: D('The wind blows everything around', 'Der Wind bläst alles herum'), portals: D('The two gates are linked', 'Die zwei Tore sind verbunden'), shower: D('It’s raining food', 'Es regnet Futter'), rivals: D('They start bigger. Grow first', 'Sie sind grösser. Wachse zuerst'), first: D('Drag to steer the hole', 'Zieh, um das Loch zu steuern')};
const RIVAL = ['#ff5a6e', '#35c4c9', '#ff9f43'];

let gl = null, sim = null, waiting = true, stick = null, W = 0, H = 0, DPR = 1, sharp = 2, slow = 0, last = 0, paused = false;
let stars = 0; try { stars = +localStorage.getItem('game-hole-stars') || 0 } catch (e) {} // all stars ever won: they unlock new looks for the hole
const newest = () => SKINS.findLastIndex(k => k.stars <= stars); let skin = newest();
const pics = {}, img = (name, gold = 0) => `<img src="${pics[name + gold] ||= gl.picture(name, gold)}" alt="">`;
const BOUGHT = {freeze: 10}; // seconds, where a bought power-up lasts longer than a found one
const powers = [['magnet', 25], ['giant', 25], ['freeze', 25]].map(([id, price]) => ({id, price, name: NAMES[id], get icon() { return gl ? img(id) : '<i></i>' }}));
const kit = play({
  id: 'hole', name: D('Black Hole', 'Black Hole'), levels: COUNT, hard: rank, start, resize, powers,
  power(id) { if (!sim || sim.over || sim.fx[id] > 0) return false; begin(); sim.start(id, BOUGHT[id]); return true },
  pause(on) { paused = on; stick = null; keys.clear() },
  revive: {name: D('20 more seconds', '20 Sekunden mehr'), price: 40, go() { sim.over = null; sim.time += 20; waiting = false }},
});
gl = renderer(kit.canvas);
kit.slot.innerHTML = '<div id="clock"></div><div id="goals"></div><div id="steps" aria-hidden="true"></div><div id="heat" aria-hidden="true"><u></u></div>';
document.body.insertBefore(el('div', {id: 'arrow', hidden: ''}, '<svg viewBox="0 0 24 24" width="44" height="44"><path fill="#ffd23f" stroke="#2b2200" stroke-width="1.200" stroke-linejoin="round" d="M12 4l8 9h-5v7H9v-7H4z"/></svg>'), $('top'));
document.body.insertBefore(el('div', {id: 'stick', hidden: ''}, '<i></i>'), $('top'));
document.body.insertBefore(el('div', {id: 'shout', 'aria-live': 'polite'}), $('card')); document.body.insertBefore(el('div', {id: 'power'}), $('card'));
document.body.insertBefore(el('div', {id: 'wild', 'aria-hidden': 'true'}), $('top')); document.body.insertBefore(el('div', {id: 'combo', 'aria-hidden': 'true'}), $('card'));

function start(n) {
  if (!gl) { kit.hint(D('This browser can’t show 3D graphics.', 'Dieser Browser kann keine 3D-Grafik zeigen.')); return }
  sim = new Sim(n); sim.V = sim.me.R ** .93; cam.x = sim.me.x; cam.z = sim.me.z; cam.V = sim.V * (calm ? 1 : 2.6); hops.clear(); balls.length = 0; aim = null; shake = gulp = gulpV = wave = finale = slowmo = 0; waiting = true; paused = false; stick = null; shown = ''; $('power').innerHTML = ''; $('shout').className = $('combo').className = '';
  const L = sim.L, type = L.goal.type, note = n < 2 ? NOTE.first : NOTE[type === 'rivals' || type === 'bonus' ? type : L.twist];
  $('goals').hidden = type === 'grow'; $('steps').hidden = type === 'bonus';
  $('goals').innerHTML = L.goal.list.map(g => `<div class="chip${g.any || g.grow || g.rival || g.streak ? ' txt' : ''}"${g.grow ? ' hidden' : ''}>${g.gold ? img(KINDS[sim.items.find(o => o.gold)?.kind ?? 0], 1) : g.kind !== undefined ? img(KINDS[g.kind]) : ''}<span></span></div>`).join('');
  $('steps').innerHTML = L.kinds.map(k => `<i>${img(k[0])}</i>`).join(''); goalText(); steps();
  kit.hint(say(GOAL[type]).replace('{0}', L.goal.list.at(-1).need) + '.' + (note ? ' ' + say(note) + '.' : ''));
  if (newest() !== skin) { skin = newest(); shout(D('New hole!', 'Neues Loch!')) }
  if (!last) { last = now(); requestAnimationFrame(frame) } return {hard: L.hard > 0}; // kits from before hard(level) read this
}
const begin = () => { if (waiting) { waiting = false; kit.hint('') } }; // the clock starts with the first move
function goalText() { sim.goal.list.forEach((g, i) => { const c = $('goals').children[i], s = c.lastElementChild, l = g.need - g.got; c.classList.toggle('ok', l <= 0); if (sim.goal.type === 'order') c.classList.toggle('later', i > sim.goal.list.findIndex(g => g.got < g.need) && l > 0); const v = l > 0 ? g.any ? `${g.got} / ${g.need}` : g.streak ? `×${g.got} / ${g.need}` : g.rival ? say(GOAL.rivals) + ': ' + l : l : '✓'; if (s.textContent !== String(v)) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); s.textContent = v } }) }
const steps = () => [...$('steps').children].forEach((e, i) => e.className = i === Math.min(sim.me.tier, sim.L.n - 1) ? 'cur' : i < sim.me.tier ? 'on' : '');
let shown = '';
function clock() {
  const s = Math.max(0, Math.ceil(sim.time - sim.t)), b = $('clock'), x = (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0');
  if (b.textContent !== x) { b.textContent = x; if (kit.playing && !waiting && s <= 5 && s > 0) tone(880, 860, 0, .07, .09) } b.className = sim.fx.freeze > 0 ? 'ice' : s <= 10 ? 'low' : '';
  const wild = sim.fx.frenzy > 0; $('heat').firstChild.style.transform = `scaleX(${wild ? sim.fx.frenzy / LASTS.frenzy : Math.min(1, sim.heat / HOT)})`; $('wild').className = wild && !sim.over ? 'on' : '';
  const on = Object.keys(LASTS).filter(k => sim.fx[k] > 0), key = on.join(); if (key !== shown) { shown = key; $('power').innerHTML = on.map(k => `<div>${img(k)}<i><u></u></i></div>`).join('') }
  on.forEach((k, i) => $('power').children[i].querySelector('u').style.transform = `scaleX(${Math.min(1, sim.fx[k] / Math.max(LASTS[k], BOUGHT[k] || 0))})`);
}
function shout(text, pictures = '') { const s = $('shout'); s.className = ''; s.innerHTML = `<span></span><div>${pictures}</div>`; s.firstChild.textContent = say(text); void s.offsetWidth; s.className = 'go' }

/* ---------- what happened in the last step ---------- */
const hops = new Map(), balls = []; let shake = 0, eatT = 0, gulp = 0, gulpV = 0, wave = 0, finale = 0, slowmo = 0;
function spray(o, n, up = 1) { // little balls in the colour of what was eaten; without a thing: all colours
  if (calm || balls.length > 90) return; const h = sim.me, R = h.R;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = R * (1.5 + Math.random() * 3); balls.push({c: o ? bit(KINDS[o.kind]) : i % 8, x: h.x + Math.cos(a) * R * .8, z: h.z + Math.sin(a) * R * .8, y: 0, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: R * (4 + Math.random() * 5) * up, r: R * (.05 + Math.random() * .07), t: 0, g: R * 17}) }
}
function moveBalls(dt) { let k = 0; for (const b of balls) { b.t += dt; b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < 0 && b.vy < 0) { b.y = 0; b.vy *= -.35; b.vx *= .5; b.vz *= .5 } if (b.t < .9) balls[k++] = b } balls.length = k }
function combo(n) { if (n < 7) return; const c = $('combo'); c.textContent = '×' + (n + 1); c.style.color = ['#fff', '#ffe066', '#ffa23e', '#ff6b6b', '#ff86c8'][Math.min(4, (n - 7) / 9 | 0)]; c.style.fontSize = Math.min(58, 28 + n * .8) + 'px'; c.className = ''; void c.offsetWidth; c.className = 'go' }
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const CHEER = {25: D('Super!', 'Super!'), 50: D('Awesome!', 'Stark!'), 100: D('Unbelievable!', 'Unglaublich!'), 200: D('Unstoppable!', 'Nicht zu stoppen!')};
const METAL = new Set('bolt nail coin key hammer toolbox trophy dumbbell anchor compass cannon cannonball pan pot bucket car taxi van bus police wagon locomotive tractor digger mixer crane barrel hydrant signal filmreel camera syringe rocket sub heli plane'.split(' '));
const boom = () => tone(150, 38, 0, .5, .32, 'triangle'), jingle = () => [660, 880, 1320].forEach((f, i) => tone(f, f * 1.02, i * .06, .18, .1));
function react() {
  for (const e of sim.events) {
    if (e.type === 'eat') { const n = now(), b = e.o.r / sim.me.R; gulpV += b * b * 2.2; if (b > .3) spray(e.o, b > .65 ? 6 : 3); combo(e.combo); if (CHEER[e.combo + 1]) { shout(CHEER[e.combo + 1]); wave = .01; jingle() } if (n - eatT > 38) { eatT = n; const f = 300 * 2 ** (SCALE[Math.min(e.combo, 10)] / 12) * (1.15 - .4 * Math.min(1, b)); const k = KINDS[e.o.kind]; if (METAL.has(k)) { tone(f * 3, f * 2.96, 0, .16, .07, 'triangle'); tone(f * 4.5, f * 4.4, .01, .1, .03) } else if (e.o.walk) tone(f, f * 2.1, 0, .11, .12); else tone(f * 1.5, f * .75, 0, .09, .12); if (b > .7) tone(120, 45, 0, .18, .2, 'triangle') } if (e.goal) goalText(); if (b > .6) buzz(7); if (e.o.boss) { shake = 1; spray(e.o, 30, 1.5); slowmo = .7; buzz([30, 30, 60]) } }
    else if (e.type === 'size') { const L = sim.L; steps(); goalText(); hop(); wave = .01; gulpV += 2.5; spray(null, 18); [0, 4, 7, 12].forEach((s, i) => tone(330 * 2 ** ((s + e.tier) / 12), 330 * 2 ** ((s + e.tier) / 12), i * .055, .2, .11, 'triangle')); buzz(20); if (e.tier < L.n) shout(e.tier >= L.n - 1 ? D('Huge!', 'Riesig!') : D('Bigger!', 'Grösser!'), L.kinds[e.tier].slice(0, 3).map(k => img(k)).join('')); else shout(D('Biggest size!', 'Maximale Grösse!')) }
    else if (e.type === 'power') { if (e.power === 'frenzy') { wave = .01; shake = .5 } shout(NAMES[e.power], img(e.power)); jingle() }
    else if (e.type === 'bomb') { shout(D('−5 seconds', '−5 Sekunden'), img('bomb')); shake = 1; boom(); buzz([50, 30, 80]) }
    else if (e.type === 'rival') { goalText(); shout(D('Yum!', 'Mjam!')); shake = .6; jingle(); buzz(40) }
    else if (e.type === 'swallowed') { shout(D('Phew, spat out!', 'Uff, ausgespuckt!')); shake = 1; boom(); buzz(80) }
    else if (e.type === 'gate') { wave = .01; spray(null, 18); tone(300, 1200, 0, .25, .14); tone(1200, 500, .2, .25, .1); buzz(25) }
    else if (e.type === 'rain') shout(D('Food from the sky!', 'Futter vom Himmel!'));
  }
  sim.events.length = 0;
}
const hop = () => { const R = sim.me.R, q = sim.size(sim.me); for (const o of sim.items) if (!o.bomb && o.r > R * .92 && o.r <= q * .92) hops.set(o, sim.t + Math.random() * .15) }; // things that just became food jump up

/* ---------- the end of a level: what is left whirls into the hole, then the card comes ---------- */
function finish() {
  const own = sim, left = (sim.time - sim.t) / sim.time, share = sim.eaten / sim.goal.list[0].need, tight = sim.L.hard ? [.2, .08] : [.5, .3], got = sim.goal.type === 'bonus' ? share >= .6 ? 3 : share >= .35 ? 2 : 1 : left >= tight[0] ? 3 : left >= tight[1] ? 2 : 1, wait = slowmo > 0 ? 600 : 250;
  setTimeout(() => { if (sim === own) whirl() }, wait);
  setTimeout(() => { if (sim !== own || !kit.playing) return; stars += got; try { localStorage.setItem('game-hole-stars', stars) } catch (e) {} kit.win(got) }, wait + 850);
}
function whirl() {
  sim.fx = {}; sim.heat = 0; finale = .001; wave = .01; tone(90, 420, 0, 1.2, .12, 'triangle'); tone(240, 1500, .1, 1, .05); const {me} = sim;
  for (const o of sim.items) { const dx = o.x - me.x, dz = o.z - me.z; o.d = Math.hypot(dx, dz); o.a = Math.atan2(dz, dx) } const far = Math.max(1, ...sim.items.map(o => o.d)); for (const o of sim.items) o.wait = o.d / far * .65;
  const own = sim, all = sim.eaten + sim.items.length, t0 = now(); shout(''); const box = $('shout').firstChild; // everything eaten is counted up
  (function count() { if (sim !== own) return; const u = Math.min(1, (now() - t0) / 800); box.textContent = say(D('{0} eaten!', '{0} gefressen!')).replace('{0}', Math.round(all * u * (2 - u))); if (u < 1) requestAnimationFrame(count) })();
}

/* ---------- what is in the air: snow, leaves, bubbles, fireflies ---------- */
// per world: colours of the little balls, falling speed (negative rises), size
const AIR = {Winter: [[8], 1, .05], Forest: [[3, 1], .6, .045], Orchard: [[7, 8], .6, .045], Garden: [[7, 2, 8], .5, .045], Jungle: [[2], -.12, .035], Spooky: [[3], -.25, .04], 'Magic school': [[2, 6], -.3, .04], 'Coral reef': [[8, 5], -.9, .06], Bathroom: [[8, 5], -.5, .06], 'Candy land': [[7, 2, 5], .8, .04], 'Music hall': [[2, 7], -.3, .035], 'Sushi bar': [[7], .6, .045], Railway: [[8], -.3, .04], Funfair: [[0, 2, 5, 7], .7, .045], 'Sports day': [[0, 2, 5], .7, .045]};
const air = Array.from({length: 34}, (_, i) => ({x: Math.random(), y: Math.random(), z: Math.random(), p: i * 2.4}));
function drawAir(dt, V, T) {
  if (calm) return; const a = AIR[WORLDS[sim.L.world].id], w = sim.wind, A = w || a; if (!A) return; const [colors, fall, size] = a || [[8], .3, .035];
  for (const b of air) {
    b.y = (b.y - fall * .16 * dt + 1) % 1; if (w) { b.x = (b.x + w.x * .5 * dt + 1) % 1; b.z = (b.z + w.z * .5 * dt + 1) % 1 }
    const X = 12 * V, x = ((b.x * X - cam.x) % X + X) % X - X / 2, z = ((b.z * X * 1.6 - cam.z) % (X * 1.6) + X * 1.6) % (X * 1.6) - X * .8, edge = Math.min(1, b.y * 8, (1 - b.y) * 8);
    gl.add(KIND['bit' + colors[b.p * 10 % colors.length | 0]], cam.x + x + Math.sin(T * .9 + b.p) * V * .25, b.y * 5 * V, cam.z + z, size * V * edge, 0, 0, 0, 0, .3);
  }
}

/* ---------- steering: drag anywhere, or arrow keys / WASD ---------- */
const keys = new Set(), REACH = 46, KEYS = {ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd'};
kit.canvas.addEventListener('pointerdown', e => { if (!kit.playing || stick || e.button) return; try { kit.canvas.setPointerCapture(e.pointerId) } catch (x) {} stick = {id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0} });
kit.canvas.addEventListener('pointermove', e => {
  if (!stick || e.pointerId !== stick.id) return; let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const d = Math.hypot(dx, dy);
  if (d > REACH) { stick.x += dx * (1 - REACH / d); stick.y += dy * (1 - REACH / d); dx *= REACH / d; dy *= REACH / d } stick.dx = dx / REACH; stick.dy = dy / REACH; if (d > 4) begin(); // the stick follows the finger
});
const up = e => { if (stick && e.pointerId === stick.id) stick = null }; kit.canvas.addEventListener('pointerup', up); kit.canvas.addEventListener('pointercancel', up);
addEventListener('keydown', e => { const k = KEYS[e.code]; if (!k || !kit.playing) return; e.preventDefault(); keys.add(k); begin() }); addEventListener('keyup', e => keys.delete(KEYS[e.code])); addEventListener('blur', () => { keys.clear(); stick = null });
let aim = null, aimT = 0;
function steer() {
  if (self.autoplay) { if (--aimT <= 0 || !aim || aim.gone) { aim = sim.target(); aimT = 12 } const a = aim; if (!a) return [0, 0]; const dx = a.x - sim.me.x, dz = a.z - sim.me.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, d / sim.me.R); return [dx / d * k, dz / d * k] } // for tests
  if (keys.size) { const x = keys.has('r') - keys.has('l'), y = keys.has('d') - keys.has('u'), d = Math.hypot(x, y) || 1; return [x / d, y / d] }
  if (!stick) return [0, 0]; const d = Math.hypot(stick.dx, stick.dy); if (d < .12) return [0, 0]; const k = Math.min(1, d * 1.25) / d; return [stick.dx * k, stick.dy * k];
}

/* ---------- drawing ---------- */
const cam = {x: 0, z: 0, V: 1}, FOV = .68; let arrowT = 0, arrowTo = null;
function resize() { W = innerWidth; H = innerHeight; DPR = Math.min(sharp, devicePixelRatio || 1); kit.canvas.width = Math.round(W * DPR); kit.canvas.height = Math.round(H * DPR) }
function draw(dt) {
  const {me, L, holes} = sim, q = k => 1 - Math.exp(-k * dt), T = now() / 1000; cam.x += (me.x - cam.x) * q(9); cam.z += (me.z - cam.z) * q(9); cam.V += (sim.V * (finale ? 1.45 : 1) - cam.V) * q(4); shake = Math.max(0, shake - dt * 2.2);
  const V = cam.V, asp = W / H, tan = Math.tan(FOV / 2), dist = V * Math.max(5.2 / (tan * Math.min(asp, 1.5)), 6.8 / tan), tilt = 1.07, s = calm ? 0 : shake * shake * V * .35;
  const cx = cam.x + Math.sin(T * 61) * s, cz = cam.z + Math.cos(T * 53) * s + dist * .015, eye = [cx, dist * Math.sin(tilt), cz + dist * Math.cos(tilt)], M = view(eye, [cx, 0, cz], FOV, asp);
  const px = H / (2 * dist * tan), hw = dist * tan * asp * 1.45, hu = dist * 1.25, hd = dist * .62; // what can be in the picture
  if (finale) finale += dt; if (wave) { wave += dt * 1.6; if (wave > 1) wave = 0 }
  gulpV += (-gulp * 260 - gulpV * 16) * dt; gulp = Math.max(-.12, Math.min(.2, gulp + gulpV * dt)); moveBalls(dt);
  for (const b of balls) gl.add(KIND['bit' + b.c], b.x, b.y, b.z, b.r * Math.min(1, (.9 - b.t) * 4), 0, 0, 0, 0, .15);
  drawAir(dt, V, T); if (!finale) for (const p of L.portals) gl.add(KIND.portal, p.x, .01, p.z, me.R * (1.02 + .06 * Math.sin(T * 4)), T * 1.4, 0, 0, 0, .3 + .2 * Math.sin(T * 4));
  for (const o of sim.items) {
    if (o.r * px < 1.1) continue;
    if (finale) { const u = (finale - o.wait) / .6; if (u > 1) continue; if (u > 0) { const d = o.d * (1 - u * u), a = o.a + u * u * 2.6; gl.add(o.kind + (o.r * px < 13 ? KINDS.length : 0), me.x + Math.cos(a) * d, (o.y || 0) * (1 - u) + Math.sin(u * Math.PI) * o.r * 1.5 - (u > .85 ? (u - .85) * me.R * 6 : 0), me.z + Math.sin(a) * d, o.r * (1 - u * .75), o.yaw + u * 5, u * 1.5, o.a, o.gold ? 1 : 0, 0); continue } }
    const x = o.x - cx, z = o.z - cz, r = o.r * 3; if (x < -hw - r || x > hw + r || z < -hu - r || z > hd + r) continue;
    let y = o.y || 0; const lean = (o.lean || 0) * .4, h = hops.get(o), k = o.kind + (o.r * px < 13 ? KINDS.length : 0); if (h !== undefined) { const u = (sim.t - h) / .45; if (u > 1) hops.delete(o); else if (u > 0) y += Math.sin(u * Math.PI) * o.r * .55 }
    const wob = o.shake > 0 ? Math.sin(T * 50) * .05 : o.walk ? Math.sin(T * 9 + o.hx) * .06 : 0, want = o.gold || o.boss || L.goal.type === 'collect' && sim.want(o);
    gl.add(k, o.x, y, o.z, o.r, o.yaw, lean + wob, lean ? o.la : o.yaw + 1.57, o.gold ? 1 : 0, want ? .25 + .25 * Math.sin(T * 5) : 0);
    if (o.boss) gl.add(KIND.crown, o.x, (gl.height(o.kind) + .12 + Math.sin(T * 3) * .06) * o.r, o.z, o.r * .42, T, 0, 0, 0, 0);
  }
  for (const o of sim.falling) { const w = o.t * 4, c = Math.cos(w), n = Math.sin(w); gl.add(o.kind, o.by.x + o.ox * c - o.oz * n, o.y, o.by.z + o.ox * n + o.oz * c, o.r * Math.max(.55, 1 - o.t * .6), o.yaw - w, Math.min(2.4, o.t * 5.5), Math.atan2(-o.ox, -o.oz), o.gold ? 1 : 0, 0) }
  for (const b of sim.bubbles) { const e = Math.min(1, b.t * 3, b.left * 2) * (b.left < 3 ? .9 + .1 * Math.sin(T * 14) : 1); gl.add(KIND[b.power], b.x, b.r * (.45 + .2 * Math.sin(T * 4)), b.z, b.r * 1.25 * e, Math.sin(T * 2) * .6, 0, 0, 0, .35) }
  const S = SKINS[skin], blink = h => h.safe > 0 && (!h.me || sim.t > 4) ? .92 + .08 * Math.sin(T * 16) : 1;
  gl.draw({M, eye, at: [cx, cz], V, holes: holes.map(h => ({x: h.x, z: h.z, R: h.R * blink(h) * (h.me ? 1 + gulp : 1), me: h.me, color: h.me ? S.ring : RIVAL[h.hue % 3], inside: h.me ? S.inside : 0})), done: me.tier >= L.n ? 1 : Math.min(1, me.pts / L.need[me.tier]), arena: L.arena, ground: WORLDS[L.world].g, time: T,
    night: L.twist === 'night' && !finale ? 1 : 0, rainbow: sim.fx.frenzy > 0 || S.rainbow ? 1 : 0, shape: SHAPES[S.shape], wave: [1 + wave * 7, wave ? .55 * (1 - wave) : 0]});
  let a = null, vis = false; if (kit.playing && !waiting && !sim.over) { if ((arrowT -= dt) <= 0) { arrowT = .25; arrowTo = sim.target() } a = arrowTo } // the arrow shows the way when nothing worth eating is in sight
  if (a && !a.gone) { const w = M[3] * a.x + M[11] * a.z + M[15], X = (M[0] * a.x + M[8] * a.z + M[12]) / w, Y = (M[1] * a.x + M[9] * a.z + M[13]) / w; if (w < 0 || Math.abs(X) > .97 || Math.abs(Y) > .97) { vis = true; const ang = Math.atan2(a.x - me.x, -(a.z - me.z)), r = Math.min(W, H) * .3; $('arrow').style.transform = `translate(${W / 2 + Math.sin(ang) * r}px,${H / 2 - Math.cos(ang) * r}px) rotate(${ang}rad)` } }
  $('arrow').hidden = !vis;
}
function frame() {
  requestAnimationFrame(frame); const n = now(), raw = (n - last) / 1000, dt = Math.min(.05, raw); last = n; if (!sim || document.hidden) return;
  if (raw < .2) { slow = slow * .97 + raw * .03; if (slow > .026 && sharp > 1) { sharp = Math.max(1, sharp - .5); slow = .016; resize() } } // a phone that can't keep up gets a less sharp picture
  if (!paused && (kit.playing && !waiting || sim.over && sim.falling.length)) {
    const st = slowmo > 0 ? dt * .3 : dt; if (slowmo > 0) slowmo -= dt; const was = sim.over, [x, z] = steer(); for (let k = dt > .02 ? 2 : 1, i = 0; i < k; i++) if (sim.over) settle(st / k); else sim.step(dt / k, x, z); react();
    if (kit.playing && sim.over && !was) { stick = null; if (sim.over === 'won') finish(); else { const g = sim.goal.list, near = g.reduce((a, x) => a + x.got / x.need, 0) / g.length > .75; kit.lose(near ? D('So close!', 'Ganz knapp!') : D('Time’s up', 'Zeit abgelaufen')) } }
  }
  clock(); draw(dt); $('stick').hidden = !stick || !kit.playing; if (stick) { $('stick').style.transform = `translate(${stick.x}px,${stick.y}px)`; $('stick').firstChild.style.transform = `translate(${stick.dx * 34}px,${stick.dy * 34}px)` }
}
function settle(dt) { sim.falling = sim.falling.filter(o => { o.vy -= o.by.R * 26 * dt; o.y += o.vy * dt; o.t += dt; return o.y > -o.by.R * 3.4 - o.r * 2 }) } // the last thing still falls to the end
self.test = {go: begin, get sim() { return sim }, // for tools/test.mjs
  ahead(seconds) { begin(); for (let i = 0; i < seconds * 60 && !sim.over; i++) { const a = sim.target(), dx = a ? a.x - sim.me.x : 0, dz = a ? a.z - sim.me.z : 0, d = Math.hypot(dx, dz) || 1; sim.step(1 / 60, dx / d, dz / d) } sim.events.length = 0; goalText(); steps() }}; // plays without drawing, because test machines draw slowly
