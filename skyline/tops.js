// What stands on a finished tower: a machine that fits its most played game (machines.js). It turns with the tower and feels it.
// makeTop(id, X) returns {group, tint(colour), step(time, dt, w, a), tap(), land()}: y = 0 is the roof, w how fast the tower turns (radians per
// second), a how that changes. step returns whether it moves so fast that every picture counts. X: {fig(height, width): the game's figure, room():
// what its room is made of (see AGENTS.md), with fine shapes, tone(from, to, length, volume, when)}. Here are the parts that machines are made of
import * as THREE from './three.js';
import {FINE} from './rooms.js';
export const {mergeGeometries: merge, paint, at, sph, cyl, tor, rbox} = FINE, TAU = Math.PI * 2, GOLD = '#ffc233', RAIN = ['#ff5d6c', '#ff8b3d', '#ffc933', '#7ed957', '#2fc4a0', '#38b6ff', '#5b7cfa', '#a56bf5', '#ff74b8'], PLINK = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
export const lathe = (p, n = 72) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
export const hue = u => { const x = clamp(u, 0, .9999) * (RAIN.length - 1), i = Math.floor(x); return new THREE.Color(RAIN[i]).lerp(new THREE.Color(RAIN[i + 1]), x - i) };
// 0 by day, 1 at night
export const night = {value: 0};
// glossy like enamel: a soft light window is mirrored in it. gold: a brighter and a darker band, like polished metal. bend: a figure of jelly
export const gloss = ({shine = .5, gold = 0, bend = null, extra = null, ...o} = {}) => { const m = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .5, ...o}), u = {night, shine: {value: shine}, gold: {value: gold}, ...bend, ...extra?.uniforms}; m.onBeforeCompile = s => { Object.assign(s.uniforms, u); if (extra) { s.vertexShader = extra.head + (extra.own || '') + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + extra.vertex); s.fragmentShader = extra.head + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + extra.fragment).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (extra.normal || '')) }
  if (bend) s.vertexShader = 'uniform float twist,squash,leanX,leanZ;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat tw=twist*position.y,tc=cos(tw),ts=sin(tw);objectNormal.xz=mat2(tc,-ts,ts,tc)*objectNormal.xz;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.xz=mat2(tc,-ts,ts,tc)*transformed.xz;transformed.y*=squash;transformed.xz*=1./sqrt(squash);float up=position.y*position.y*.09;transformed.x+=leanX*up;transformed.z+=leanZ*up;');
  s.fragmentShader = 'uniform float night,shine,gold;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `vec3 eye=normalize(vViewPosition),mir=reflect(-eye,normal);
float pane=smoothstep(.8,.9,dot(mir,normalize(vec3(-.5,.72,.5)))),rim=pow(1.-clamp(dot(normal,eye),0.,1.),3.);
totalEmissiveRadiance+=diffuseColor.rgb*(.13+.13*night+rim*.3)+vec3(1.,.98,.94)*(pane*shine*.55+rim*shine*.12);
totalEmissiveRadiance+=gold*(vec3(1.,.8,.35)*smoothstep(.1,.75,mir.y)*.42-diffuseColor.rgb*smoothstep(.15,-.55,mir.y)*.3);`) }; m.customProgramCacheKey = () => 'gloss' + !!bend + (extra?.key || ''); return m };
// shadows are worked out only while the tower turns: what moves by itself takes none, so that none stands still on it
export const mesh = (g, m) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; return x };
export const glass = (tint = '#dff4ff', strong = 1) => new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {night, tint: {value: new THREE.Color(tint)}, strong: {value: strong}}, vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
  fragmentShader: `uniform float night,strong;uniform vec3 tint;varying vec3 n,v;void main(){vec3 N=normalize(n),E=normalize(v),r=reflect(-E,N);float rim=pow(1.-clamp(dot(N,E),0.,1.),2.4),a=smoothstep(.9,.925,dot(r,normalize(vec3(-.55,.62,.56))))*.75,b=smoothstep(.975,.985,dot(r,normalize(vec3(.62,-.1,.78))))*.35;
gl_FragColor=vec4(mix(tint*mix(1.,.62,night),vec3(1.),max(a,b)),clamp(.05+rim*.62*strong+a+b,0.,.92));
#include <colorspace_fragment>
}`});
export const spring = (k, c) => ({x: 0, v: 0, step(dt, to = 0, f = 0) { for (let i = 0; i < 2; i++) { const h = dt / 2; this.v += (k * (to - this.x) - c * this.v + f) * h; this.x += this.v * h } return this.x }});
export const band = (r, y, t = .045) => paint(at(tor(r, t, 10, 72), 0, y, 0, Math.PI / 2), GOLD);
// shapes and materials that are the same on every tower are made once
const kept = {}; export const once = (k, f) => kept[k] ??= f(), enamel = () => gloss(), metal = () => once('metal', () => gloss({gold: 1, shine: .8}));
// a figure of jelly on springs. soft: how much it gives
export const jelly = (g, soft) => { const u = {twist: {value: 0}, squash: {value: 1}, leanX: {value: 0}, leanZ: {value: 0}}, m = mesh(g, gloss({shine: .55, bend: u})), tw = spring(120, 4.2), sq = spring(210, 6.5), lx = spring(95, 4.5), lz = spring(95, 4.5); let hop = 0, vy = 0;
  return {m, sq, lx, jump(v) { if (!hop) vy = v }, step(t, dt, w, a, floor, thud) {
    u.twist.value = soft * clamp(tw.step(dt, clamp(-w * .085, -.42, .42), clamp(-a * .5, -30, 30)), -.6, .6); if (hop > 0 || vy > 0) { vy -= 26 * dt; hop += vy * dt; if (hop <= 0) { hop = 0; sq.v -= Math.min(7, -vy * .8); vy = 0; thud() } } m.position.y = floor + hop;
    u.squash.value = clamp(1 + sq.step(dt) + Math.min(.12, Math.max(0, vy) * .015) + Math.sin(t * 2.1) * .012, .62, 1.35); u.leanX.value = soft * lx.step(dt, Math.sin(t * 1.3) * .05); u.leanZ.value = soft * lz.step(dt, clamp(Math.abs(w) * -.05, -.3, 0));
    return hop > 0 || Math.abs(tw.v) + Math.abs(sq.v) + Math.abs(lx.v) * .5 > .12 }} };

// n times the same shape. set(i, x, y, z, [turns around x, y, z], size, height compared with width)
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ'), K = new THREE.Color();
export const many = (g, n, m, colours) => { const x = new THREE.InstancedMesh(g, m, n); x.frustumCulled = false; for (let i = 0; i < n; i++) x.setColorAt(i, K.set(colours ? colours[i % colours.length] : '#fff'));
  return {m: x, set(i, a, b, c, rx = 0, ry = 0, rz = 0, s = 1, tall = 1) { M.compose(V.set(a, b, c), Q.setFromEuler(E.set(rx, ry, rz)), S.set(s, s * tall, s)); x.setMatrixAt(i, M) }, done() { x.instanceMatrix.needsUpdate = true }} };
// a wheel that turns by itself and goes faster when the tower is turned
export const flywheel = (idle, gain, max, calm = .6) => ({v: idle, step(dt, w) { this.v += clamp(w * gain, -max * 1.5, max * 1.5) * dt; this.v += (idle - this.v) * (1 - Math.exp(-dt * calm)); this.v = clamp(this.v, -max, max); this.fast = Math.abs(this.v - idle) > max * .04; return this.v }});
// a band with the outline prof ([out, up]) and hard edges along line(u) = [angle, radius, height]. colour: one, or from u.
// round: prof is a circle around 0
export const sweep = (line, prof, n, colour, round) => { const P = [], C = [], I = [], m = prof.length, pt = (u, [x, h]) => { const [a, r, y] = line(u), c = K.set(typeof colour === 'function' ? colour(u) : colour); P.push(Math.sin(a) * (r + x), y + h, Math.cos(a) * (r + x)); C.push(c.r, c.g, c.b) };
  for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) { pt(i / n, prof[j]); pt(i / n, prof[(j + 1) % m]); if (i < n) { const a = (i * m + j) * 2, b = a + m * 2; I.push(a, b, a + 1, a + 1, b, b + 1) } }
  for (const u of [0, 1]) { const a = P.length / 3; prof.forEach(p => pt(u, p)); for (let j = 1; j < m - 1; j++) I.push(a, a + j, a + j + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 3)); g.setIndex(I); g.computeVertexNormals(); if (round) { const O = g.attributes.normal; for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) for (const k of [0, 1]) { const a = line(i / n)[0], [x, h] = prof[(j + k) % m], l = Math.hypot(x, h); O.setXYZ((i * m + j) * 2 + k, Math.sin(a) * x / l, h / l, Math.cos(a) * x / l) } } return g };
// the round base in the tower's colour, with golden hoops. r: how wide, h: how high
export const disc = (r = 1.66, h = .22) => { const k = r + ' ' + h, m = enamel(), base = mesh(once('disc' + k, () => paint(lathe([[r + .05, 0], [r + .05, .04], [r, .06], [r, h - .08], [r - .03, h - .025], [r - .09, h], [0, h]]), '#fff')), m), hoops = mesh(once('hoops' + k, () => merge([band(r - .03, h), band(r + .05, .04, .035)])), metal()); return {base, hoops, tint: c => m.color.copy(c)} };
