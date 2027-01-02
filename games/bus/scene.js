// Draws All Aboard in 3D. game.js says where everybody is; this file knows camera, light and materials, not the rules.
import * as T from './three.js';
import * as L from './light.js'; import {createLean, SUN, SKYLIGHT} from './lean.js';
import * as M from './models.js';
export const ROAD = -3.95, WAIT = -1.72, CURB = -2.72; // depth of the road, the waiting places and the kerb; the crowd's first row is at 0
const MAX = 72, SKY = 24, UP = SUN.up; // people, field of view, how steep the camera looks down
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };

export function createScene(canvas) {
  // how slow this device was last time (see "Slow devices" below), good for two days. In the last step it starts without smoothed edges, which can't be changed later, and keeps more pixels instead
  const KEY = 'game-bus-speed', LAST = 2; let step = 0; try { const [s, at] = JSON.parse(localStorage.getItem(KEY)); if (Date.now() - at < 1728e5) step = Math.min(LAST, s) } catch (e) {} const plain = step === LAST;
  const ren = new T.WebGLRenderer({canvas, antialias: !plain, powerPreference: 'high-performance'}); ren.toneMapping = T.NeutralToneMapping; ren.toneMappingExposure = 1.02; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false; ren.debug.checkShaderErrors = false; ren.localClippingEnabled = true;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(SKY, 1, 1, 120), sun = new T.DirectionalLight(SUN.color, SUN.power), hemi = new T.HemisphereLight(...SKYLIGHT); scene.add(sun, sun.target, hemi);
  sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.radius = 4; sun.shadow.bias = -.0005; sun.shadow.normalBias = .03;
  const lean = createLean(T, L), dress = () => { scene.traverse(o => o.material && lean(o.material)); for (const k in padMat) lean(padMat[k]) }; // the cheap light, on everything there is
  const mat = (o = {}) => new T.MeshStandardMaterial({vertexColors: true, roughness: .3, ...o}), skin = mat({roughness: .24}), dull = mat({roughness: .75}), paint = mat({roughness: .26, metalness: .02}), flat = (color, o) => new T.MeshStandardMaterial({color, roughness: .8, ...o});

  // shapes with a simpler part for the shadow (cast() in models.js)
  const shade = q => { const u = q.geometry.userData; if (u.cast) { q.onBeforeShadow = () => q.geometry.setDrawRange(...u.cast); q.onAfterShadow = () => q.geometry.setDrawRange(0, u.seen) } return q };

  /* people, as instances of a few parts */
  const inst = (g, m, n = MAX, shadow = true) => { const q = new T.InstancedMesh(g, m, n); q.frustumCulled = false; q.castShadow = shadow; q.count = 0; scene.add(q); return shade(q) };
  const ink = new T.MeshBasicMaterial({color: '#1d2547', side: 1}); // side 1: the inside
  const P = {body: inst(M.BODY, skin), legL: inst(M.LEGS, skin), legR: inst(M.LEGS, skin), armL: inst(M.ARM, skin), armR: inst(M.ARM, skin), face: inst(M.FACE, skin, MAX, false), hull: inst(M.HULL.body, ink, MAX, false), hullLeg: inst(M.HULL.leg, ink, MAX * 2, false), hullArm: inst(M.HULL.arm, ink, MAX * 2, false), shadow: inst(M.SHADOW, new T.MeshBasicMaterial({color: '#2b3563', transparent: true, opacity: .2, depthWrite: false}), MAX, false)};
  const signs = Object.fromEntries(Object.keys(M.COLOR).map(k => [k, inst(M.SIGN[k], skin, MAX, false)])), all = [...Object.values(P), ...Object.values(signs)];
  const root = new T.Matrix4(), joint = new T.Matrix4(), out = new T.Matrix4(), pos = new T.Vector3(), quat = new T.Quaternion(), eul = new T.Euler(0, 0, 0, 'YXZ'), size = new T.Vector3(), one = new T.Vector3(1, 1, 1), tint = new T.Color(), GREY = new T.Color('#8a94ad');
  const part = (mesh, c, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { joint.compose(pos.set(x, y, z), quat.setFromEuler(eul.set(rx, 0, rz)), one); out.multiplyMatrices(root, joint); const i = mesh.count++; mesh.setMatrixAt(i, out); if (c) mesh.setColorAt(i, c) };
  // list: {x, y, z, yaw, color, dim, out, hidden, step (0 to 1 how much they run), phase, sit, s: size, sq: squash, tilt}
  function people(list) {
    for (const m of all) m.count = 0;
    for (const p of list) {
      const s = p.s ?? 1, q = p.sq || 0; root.compose(pos.set(p.x, p.y, p.z), quat.setFromEuler(eul.set(p.tilt || 0, p.yaw || 0, 0)), size.set(s * (1 + q * .5), s * (1 - q), s * (1 + q * .5))); if (p.hidden) tint.copy(GREY); else tint.set(M.COLOR[p.color]); if (p.dim) tint.multiplyScalar(.74);
      const a = Math.sin(p.phase || 0) * (p.step || 0), [lx, ly] = M.JOINT.leg, [ax, ay] = M.JOINT.arm, swing = a * 1.0, sit = p.sit ? -1.35 : 0, raise = p.fly || 0;
      const limbs = (leg1, leg2, arm1, arm2, c) => { part(leg1, c, -lx, ly, 0, swing + sit); part(leg2, c, lx, ly, 0, -swing + sit); part(arm1, c, -ax, ay, 0, -swing * .9 + (p.sit ? -.7 : 0), -.32 - raise * 2.1); part(arm2, c, ax, ay, 0, swing * .9 + (p.sit ? -.7 : 0), .32 + raise * 2.1) };
      part(P.body, tint); limbs(P.legL, P.legR, P.armL, P.armR, tint); if (p.out) { part(P.hull); limbs(P.hullLeg, P.hullLeg, P.hullArm, P.hullArm) }
      if (!p.hidden) { part(P.face); part(signs[p.color]) } if (!p.sit) { out.compose(pos.set(p.x, (p.floor ?? 0) + .045, p.z), quat.identity(), size.setScalar(Math.max(.3, 1 - (p.y - (p.floor ?? 0)) * .4))); P.shadow.setMatrixAt(P.shadow.count++, out) }
    }
    for (const m of all) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.visible = m.count > 0 }
  }

  /* small round labels that look at the camera */
  const texts = {}, plane = new T.PlaneGeometry(1, 1);
  function label(text, bg, fg = '#fff') {
    const key = text + bg; if (!texts[key]) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 128; if (bg) { g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(64, 64, 48, 0, 7); g.fillStyle = bg; g.fill() } g.font = `700 ${bg ? String(text).length > 1 ? 58 : 72 : 118}px Fredoka,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (!bg) { g.lineWidth = 16; g.lineJoin = 'round'; g.strokeStyle = '#3d4663'; g.strokeText(text, 64, 70) } g.fillStyle = fg; g.fillText(text, 64, 69); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; texts[key] = new T.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, depthTest: false, toneMapped: false}) }
    return texts[key];
  }
  const tags = []; // [x, y, z, size, material]
  function labels(list) { list.forEach(([x, y, z, s, m], i) => { const q = tags[i] ||= scene.add(new T.Mesh(plane, m)) && scene.children[scene.children.length - 1]; q.visible = true; q.material = m; q.position.set(x, y, z); q.scale.set(s, s, 1); q.quaternion.copy(cam.quaternion); q.renderOrder = 3 }); for (let i = list.length; i < tags.length; i++) tags[i].visible = false }

  /* sparks and smoke */
  const bits = inst(M.PUFF, new T.MeshStandardMaterial({roughness: .5}), 160, false), live = []; bits.setColorAt(0, tint); // so that its shader is the right one from the start
  function burst(x, y, z, n, color, o = {}) { for (let i = 0; i < n && live.length < 160; i++) { const a = Math.random() * 6.3, v = (o.v || 1.6) * (.5 + Math.random()); live.push({x, y, z, vx: Math.cos(a) * v + (o.vx || 0), vy: (o.up ?? 2.4) * (.5 + Math.random()), vz: Math.sin(a) * v, g: o.g ?? 7, r: (o.r || .07) * (.6 + Math.random() * .8), t: 0, life: (o.life || .6) * (.7 + Math.random() * .6), c: new T.Color(Array.isArray(color) ? color[i % color.length] : color), grow: o.grow || 0}) } }
  function sparks(dt) { bits.count = 0; for (let i = live.length; i--;) { const b = live[i]; b.t += dt; if (b.t > b.life) { live.splice(i, 1); continue } b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const f = b.t / b.life; size.setScalar(b.r * (1 + b.grow * f) * Math.min(1, (1 - f) * 2.5)); out.compose(pos.set(b.x, b.y, b.z), quat.identity(), size); bits.setMatrixAt(bits.count, out); bits.setColorAt(bits.count++, b.c) } bits.visible = bits.count > 0; bits.instanceMatrix.needsUpdate = true; if (bits.instanceColor) bits.instanceColor.needsUpdate = true; return live.length > 0 }

  /* the level: square, road, town, buses */
  let set = null, buses = [], pads = [], W = null; const busShapes = {}, clip = {normal: new T.Vector3(1, 0, 0), constant: 99, isPlane: true};
  const tileMat = flat('#ffffff', {roughness: .5}), padMat = {free: flat('#ffffff', {roughness: .45}), extra: flat('#ffe27a', {roughness: .45}), full: flat('#ffb3a8', {roughness: .45})};
  const drop = o => { o.traverse(m => m.isMesh && m.userData.own && m.geometry.dispose()); scene.remove(o) };
  function build(w) { // w: {c, r, beds [[x, z]], tunnels [{x, z, dir, to}], buses [{color, seats}], slots, level, wide}
    W = w; if (set) drop(set); set = new T.Group(); scene.add(set); const th = M.THEMES[(w.level / 10 | 0) % M.THEMES.length], rnd = rng(w.level + 3), add = (g, m, shadow = false, own = true) => { const q = new T.Mesh(g, m); q.userData.own = own; q.castShadow = shadow; q.receiveShadow = true; set.add(q); return shade(q) };
    const ox = w.ox = w.wide ? w.c / 2 + 4.25 : 0, oz = w.oz = w.wide ? w.r / 2 + 2.1 : 0, left = w.wide ? w.c / 2 + .62 : -16, road = ROAD + oz, mid = (left + 16) / 2, len = 16 - left; scene.background = new T.Color(th.sky); clip.constant = w.wide ? -left - .1 : 99;
    const strip = (z, d, y, c, h = .3) => add(new T.BoxGeometry(len, h, d).translate(mid, y - h / 2, z), flat(c));
    add(new T.PlaneGeometry(60, 60).rotateX(-Math.PI / 2).translate(0, -.17, 0), flat(th.grass, {roughness: 1})); for (let i = 0; i < 26; i++) add(new T.CircleGeometry(.5 + rnd() * 1.3, 24).rotateX(-Math.PI / 2).translate((rnd() - .5) * 18, -.165 + i * .0002, rnd() * 18 - 5), flat(th.grass2, {roughness: 1}));
    strip(road, 2.2, -.12, th.road, .2); strip(road - 1.17, .14, .02, '#ffffff'); strip(road + 1.17, .14, .02, '#ffffff'); add(new T.BoxGeometry(M.CABIN * .86, .05, .17).translate(ox + 1.82, .02, road + 1.17), flat('#ffc928', {roughness: .5})); strip(road - 1.6, .72, 0, th.pave); strip((road + 1.24 + (w.wide ? WAIT + oz + 1.1 : -.5)) / 2, (w.wide ? WAIT + oz + 1.1 : -.5) - road - 1.24, 0, th.pave);
    for (let x = left + .6; x < 16; x += 1.5) add(new T.BoxGeometry(.75, .02, .07).translate(x, -.115, road - .82), flat('#ffffff'));
    if (w.wide) add(new T.BoxGeometry(w.c + 6, .3, 1.1).translate(w.c / 2 - w.c / 2 + 3, -.15, -.95), flat(th.pave)), add(new T.BoxGeometry(1.3, .3, WAIT + oz + 1.1).translate(w.c / 2 + 1.35, -.152, (WAIT + oz) / 2), flat(th.pave));
    add(M.slab(w.c + .62, w.r + .56, .34, .34, .07).translate(0, .012, (w.r - 1) / 2), flat('#8fa2d6', {roughness: .45}), true); add(M.slab(w.c + .34, w.r + .3, .24, .1, .03).translate(0, .026, (w.r - 1) / 2), flat('#c3cfec', {roughness: .6}));
    const free = []; for (let z = 0; z < w.r; z++) for (let x = 0; x < w.c; x++) if (!w.beds.some(b => b[0] === x && b[1] === z) && !w.tunnels.some(t => t.x === x && t.z === z)) free.push([x - (w.c - 1) / 2, z]);
    const tiles = new T.InstancedMesh(M.TILE, tileMat, free.length); free.forEach(([x, z], i) => { out.makeTranslation(x, 0, z); tiles.setMatrixAt(i, out) }); tiles.receiveShadow = true; set.add(tiles);
    const beds = {}; for (const [x, z] of w.beds) { const q = add(beds[(x + z) % 3] ||= M.planter(x + z, th), dull, true); q.position.set(x - (w.c - 1) / 2, 0, z) } for (const t of w.tunnels) { const q = add(M.subway({r: 0, u: Math.PI / 2, l: Math.PI, d: -Math.PI / 2}[t.dir]), paint, true); q.position.set(t.x - (w.c - 1) / 2, 0, t.z) }
    if (!w.wide) for (const g of M.town(th, rnd, {x0: -w.c / 2 - .5, x1: w.c / 2 + .5, z0: -.4, z1: w.r - .3, road, open: 3.0})) add(g, dull, true); else { for (const g of M.town(th, rnd, {x0: -w.c / 2 - .5, x1: 30, z0: -.4, z1: w.r + .2, road: -4.2, open: 0})) add(g, dull, true); const q = add(M.PORTAL, dull, true, false); q.position.set(left, 0, road) }
    for (const b of buses) scene.remove(b.g); paint2.clippingPlanes = w.wide ? [clip] : null; buses = w.buses.map(b => { const k = b.color, g = new T.Group(), body = new T.Mesh(busShapes[k] ||= M.bus(b.color), paint2), wheels = [-.82, .84].map(x => { const q = new T.Mesh(M.AXLE, paint2); q.position.set(x, .235, 0); g.add(q); q.castShadow = true; return q }); body.castShadow = body.receiveShadow = true; g.add(body); g.position.z = road; g.visible = false; scene.add(g); return {g, body, wheels} }); // the parts of a bus
    for (const p of pads) scene.remove(p); pads = []; dress();
  }
  const paint2 = paint.clone();
  const slotAt = (i, n) => { const p = Math.min(1.08, 6.5 / n); return [W.ox + (i - (n - 1) / 2) * p, WAIT + W.oz, Math.min(1, p * .93)] };
  function slots(n, base, full) { while (pads.length < n) { const q = new T.Mesh(M.PAD, padMat.free); q.receiveShadow = true; scene.add(q); pads.push(q) } pads.forEach((q, i) => { q.visible = i < n; if (i < n) { const [x, z, s] = slotAt(i, n); q.position.set(x, 0, z); q.scale.set(s * .95, 1, s * .95); q.material = full ? padMat.full : i >= base ? padMat.extra : padMat.free } }) }
  function moveBus(i, x, bump, lean) { const b = buses[i]; b.g.visible = Math.abs(x - W.ox) < (W.wide ? 9 : 7.5); if (!b.g.visible) return; const d = x - b.g.position.x; b.g.position.x = x; b.body.scale.set(1 + bump * .03, 1 - bump * .07, 1 + bump * .03); b.body.rotation.z = lean; for (const w of b.wheels) w.rotation.z -= d / .235 }

  /* camera: everything that matters fits into the given part of the screen */
  let light = false, vw = 1, vh = 1; const v = new T.Vector3(), look = new T.Vector3();
  const place = (d, x, z) => { look.set(x, 0, z); cam.position.set(x, Math.sin(UP) * d, z + Math.cos(UP) * d); cam.lookAt(look); cam.updateMatrixWorld() };
  const screen = (x, y, z) => { v.set(x, y, z).project(cam); return [(v.x + 1) / 2 * vw, (1 - v.y) / 2 * vh] };
  function fit(area, w, h, crowd) { // crowd: on a wide screen the part for the crowd alone
    vw = w; vh = h; ren.setPixelRatio(ratio()); ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    const c = W.c / 2 + .4, half = Math.max(c, 3.3), pts = W.wide ? [[-c, 0, -.6], [c, 0, W.r - .35], [-c, 0, W.r - .35], [W.ox + 3.6, 0, W.oz + WAIT], [W.ox + 3.6, 1.2, W.oz + ROAD - 1], [-c, 1, -.3]] : [[-half, 1.3, ROAD - .9], [half, 1.3, ROAD - .9], [-c, 0, W.r - .35], [c, 0, W.r - .35], [-half, 0, WAIT + .5], [half, 0, WAIT + .5]];
    const bounds = l => { l = l.map(p => screen(...p)); const a = Math.min(...l.map(p => p[0])), b = Math.max(...l.map(p => p[0])), t = Math.min(...l.map(p => p[1])), u = Math.max(...l.map(p => p[1])); return {w: b - a, h: u - t, x: (a + b) / 2, y: (t + u) / 2} };
    let d = 30, x = 0, z = W.r / 2 - 2; for (let k = 0; k < 16; k++) { place(d, x, z); const b = bounds(pts), q = crowd ? bounds([...pts.slice(0, 3), pts[5]]) : b, e = crowd || area, px = vh / (2 * d * Math.tan(SKY * Math.PI / 360)); x += (q.x - e.x - e.w / 2) / px; z += (q.y - e.y - e.h / 2) / px / Math.sin(UP); d *= Math.max(q.w / e.w, q.h / e.h, crowd ? (W.ox + 3.6 + c) * px / (area.x + area.w - crowd.x) : 0) } place(d, x, z);
    const k = sun.shadow.camera, s = Math.max(6, W.r * .72 + 2.4, W.wide ? W.c + 4 : 0); sun.position.set(x + SUN.from[0], SUN.from[1], z + SUN.from[2]); sun.target.position.set(x, 0, z); k.left = -s; k.right = s; k.top = s; k.bottom = -s; k.near = 1; k.far = 34; k.updateProjectionMatrix(); ren.shadowMap.needsUpdate = true;
  }
  const cell = () => { const a = screen(0, 0, 1), b = screen(1, 0, 1); return b[0] - a[0] };
  /* Slow devices. As sharp as the screen (up to 2) at rest, no more than SOME pixels while something moves. If that is slow: two steps with
     fewer pixels and new shadows only in every other picture, and only then no shadows */
  const SOME = 2.7e6, FEWER = [1, .8, .64], SLOW = 24, CRAWL = 42, gaps = []; let moving = false, before = 0, settled = false, wait = 6, odd = 0;
  const ratio = () => { const most = Math.min(2, devicePixelRatio || 1); return light ? Math.min(1, most) : step || moving ? Math.max(Math.min(1, most), Math.min(most, Math.sqrt(SOME / (vw * vh))) * (moving && !plain ? FEWER[step] : 1)) : most };
  const redo = () => { const r = ratio(); if (Math.abs(r - ren.getPixelRatio()) > .01) { ren.setPixelRatio(r); wait = 6 } gaps.length = 0 }; // the caller draws right after it
  const setStep = s => { step = s; redo(); wait = 6; try { localStorage.setItem(KEY, JSON.stringify([s, Date.now()])) } catch (e) {} };
  const move = on => { if (moving !== on) { moving = on; redo(); return true } return false };
  // ms from one moving picture to the next
  function pace(ms) {
    if (light || ms > 1000) return; if (wait > 0) { wait--; return } gaps.push(ms); if (gaps.length < 24) return; const mid = gaps.sort((a, b) => a - b).slice(0, 20).reduce((a, b) => a + b) / 20; gaps.length = 0; // the mean without the four longest
    if (before && mid > before * .92 && mid < CRAWL) { settled = true; before = 0; return setStep(step - 1) } // it didn't help, e.g. a phone that saves power and draws 30 a second: back again
    if (mid > CRAWL && step === LAST) { light = true; ren.shadowMap.enabled = false; sun.castShadow = false; return redo() }
    if (step < LAST && (mid > CRAWL || mid > SLOW && !settled)) { before = mid; setStep(step + 1) } else before = 0;
  }
  // Translating the shaders takes an older tablet more than a second in all. So the first picture waits until they are done, and they are fetched one at a
  // time: nothing stands still meanwhile. Until then the canvas has the colour of the ground
  let ready = false, job = null; const rest = ms => new Promise(r => setTimeout(r, ms));
  const prepare = () => job ||= (async () => {
    const done = new Set(), end = performance.now() + 5000, left = () => ren.info.programs.find(p => !done.has(p));
    try { for (let k = 0; k < 2; k++) { ren.compile(scene, cam); for (let p; p = left();) { while (!p.isReady() && performance.now() < end) await rest(8); p.getUniforms(); p.getAttributes(); done.add(p); await rest(0) } } } catch (e) {} // twice: a level may have been started meanwhile
    ready = true;
  })();
  const blank = () => { ren.setClearColor(scene.background); ren.clear() };
  // While the game is loaded behind another one: the shaders and the shapes that every level needs, so that the first picture comes at once.
  // In small steps, so that what is on the screen meanwhile goes on moving. free(): no level has been started yet
  function warm(free) {
    const kinds = Object.keys(M.COLOR), more = kinds.slice(1), next = () => { if (!free()) return; const k = more.pop(); if (k) { busShapes[k] ||= M.bus(k); setTimeout(next, 30) } };
    build({c: 3, r: 3, beds: [[0, 0]], tunnels: [{x: 1, z: 1, dir: 'u'}], buses: [{color: 'a'}], level: 0, wide: innerWidth > innerHeight * 1.25}); buses[0].g.visible = true; slots(1, 1, false); labels([[0, 1, 0, 1, label('?', '')]]);
    people(kinds.map((color, i) => ({x: i, y: 0, z: 0, color, out: true})).concat({x: 0, y: 0, z: 1, color: 'a', hidden: true})); burst(0, 1, 0, 1, '#ffffff'); sparks(.01); place(30, 0, 0); sun.position.set(...SUN.from); scene.updateMatrixWorld();
    prepare().then(() => { if (!free()) return; live.length = 0; ren.setPixelRatio(1); ren.setSize(16, 16, false); render(true); setTimeout(next, 30) });
  }
  const render = shadows => { if (!ready) return blank(); if (shadows && !light && (!step || odd++ % 2 === 0)) ren.shadowMap.needsUpdate = true; ren.render(scene, cam) };
  const restore = () => { ren.shadowMap.needsUpdate = true }; // after the browser took the graphics away and gave them back
  return {restore, build, fit, people, labels, label, burst, sparks, slots, slotAt, moveBus, screen, cell, render, move, pace, warm, prepare, get ready() { return ready }, get w() { return W }, get light() { return light }, forget() { for (const k in texts) delete texts[k] }};
}
