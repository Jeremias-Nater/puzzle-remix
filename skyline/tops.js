// What stands on a finished tower. Two machines take turns from tower to tower, both with the figure of its most played game: a jelly giant that
// twists, wobbles and hops, and a marble run, driven by turning the tower. makeTop(t, X) returns {group, tint(colour), step(time, dt, w, a), tap(),
// land()}: y = 0 is the roof, w how fast the tower turns (radians per second), a how that changes. step returns whether it moves so fast that every
// picture counts. X: {fig(height, width): the figure, tone(from, to, length, volume)}
import * as THREE from './three.js';
import {FINE} from './rooms.js';
const {mergeGeometries: merge, paint, at, sph, cyl, tor} = FINE, TAU = Math.PI * 2, GOLD = '#ffc233', RAIN = ['#ff5d6c', '#ff8b3d', '#ffc933', '#7ed957', '#2fc4a0', '#38b6ff', '#5b7cfa', '#a56bf5', '#ff74b8'], PLINK = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
const lathe = (p, n = 72) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const hue = u => { const x = clamp(u, 0, .9999) * (RAIN.length - 1), i = Math.floor(x); return new THREE.Color(RAIN[i]).lerp(new THREE.Color(RAIN[i + 1]), x - i) };
// 0 by day, 1 at night
export const night = {value: 0};
// glossy like enamel: a soft light window is mirrored in it. gold: a brighter and a darker band, like polished metal. bend: a figure of jelly
const gloss = ({shine = .5, gold = 0, bend = null, ...o} = {}) => { const m = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .5, ...o}), u = {night, shine: {value: shine}, gold: {value: gold}, ...bend}; m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
  if (bend) s.vertexShader = 'uniform float twist,squash,leanX,leanZ;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat tw=twist*position.y,tc=cos(tw),ts=sin(tw);objectNormal.xz=mat2(tc,-ts,ts,tc)*objectNormal.xz;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.xz=mat2(tc,-ts,ts,tc)*transformed.xz;transformed.y*=squash;transformed.xz*=1./sqrt(squash);float up=position.y*position.y*.09;transformed.x+=leanX*up;transformed.z+=leanZ*up;');
  s.fragmentShader = 'uniform float night,shine,gold;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `vec3 eye=normalize(vViewPosition),mir=reflect(-eye,normal);
float pane=smoothstep(.8,.9,dot(mir,normalize(vec3(-.5,.72,.5)))),rim=pow(1.-clamp(dot(normal,eye),0.,1.),3.);
totalEmissiveRadiance+=diffuseColor.rgb*(.13+.13*night+rim*.3)+vec3(1.,.98,.94)*(pane*shine*.55+rim*shine*.12);
totalEmissiveRadiance+=gold*(vec3(1.,.8,.35)*smoothstep(.1,.75,mir.y)*.42-diffuseColor.rgb*smoothstep(.15,-.55,mir.y)*.3);`) }; m.customProgramCacheKey = () => 'gloss' + !!bend; return m };
// shadows are worked out only while the tower turns: what moves by itself takes none, so that none stands still on it
const mesh = (g, m) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; return x };
const glass = (tint = '#dff4ff', strong = 1) => new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {night, tint: {value: new THREE.Color(tint)}, strong: {value: strong}}, vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
  fragmentShader: `uniform float night,strong;uniform vec3 tint;varying vec3 n,v;void main(){vec3 N=normalize(n),E=normalize(v),r=reflect(-E,N);float rim=pow(1.-clamp(dot(N,E),0.,1.),2.4),a=smoothstep(.9,.925,dot(r,normalize(vec3(-.55,.62,.56))))*.75,b=smoothstep(.975,.985,dot(r,normalize(vec3(.62,-.1,.78))))*.35;
gl_FragColor=vec4(mix(tint*mix(1.,.62,night),vec3(1.),max(a,b)),clamp(.05+rim*.62*strong+a+b,0.,.92));
#include <colorspace_fragment>
}`});
const spring = (k, c) => ({x: 0, v: 0, step(dt, to = 0, f = 0) { for (let i = 0; i < 2; i++) { const h = dt / 2; this.v += (k * (to - this.x) - c * this.v + f) * h; this.x += this.v * h } return this.x }});
const band = (r, y, t = .045) => paint(at(tor(r, t, 10, 72), 0, y, 0, Math.PI / 2), GOLD);
// shapes and materials that are the same on every tower are made once
const kept = {}, once = (k, f) => kept[k] ??= f(), enamel = () => gloss(), metal = () => once('metal', () => gloss({gold: 1, shine: .8}));
// a figure of jelly on springs. soft: how much it gives
const jelly = (g, soft) => { const u = {twist: {value: 0}, squash: {value: 1}, leanX: {value: 0}, leanZ: {value: 0}}, m = mesh(g, gloss({shine: .55, bend: u})), tw = spring(120, 4.2), sq = spring(210, 6.5), lx = spring(95, 4.5), lz = spring(95, 4.5); let hop = 0, vy = 0;
  return {m, sq, lx, jump(v) { if (!hop) vy = v }, step(t, dt, w, a, floor, thud) {
    u.twist.value = soft * clamp(tw.step(dt, clamp(-w * .085, -.42, .42), clamp(-a * .5, -30, 30)), -.6, .6); if (hop > 0 || vy > 0) { vy -= 26 * dt; hop += vy * dt; if (hop <= 0) { hop = 0; sq.v -= Math.min(7, -vy * .8); vy = 0; thud() } } m.position.y = floor + hop;
    u.squash.value = clamp(1 + sq.step(dt) + Math.min(.12, Math.max(0, vy) * .015) + Math.sin(t * 2.1) * .012, .62, 1.35); u.leanX.value = soft * lx.step(dt, Math.sin(t * 1.3) * .05); u.leanZ.value = soft * lz.step(dt, clamp(Math.abs(w) * -.05, -.3, 0));
    return hop > 0 || Math.abs(tw.v) + Math.abs(sq.v) + Math.abs(lx.v) * .5 > .12 }} };

const giant = X => {
  const group = new THREE.Group(), base = mesh(once('disc', () => paint(lathe([[1.71, 0], [1.71, .04], [1.66, .06], [1.66, .14], [1.63, .195], [1.57, .22], [0, .22]]), '#fff')), enamel()), J = jelly(X.fig(3.7, 3.1), 1);
  group.add(base, mesh(once('hoops', () => merge([band(1.63, .22), band(1.71, .04, .035)])), metal()), J.m);
  return {group, tint: c => base.material.color.copy(c), step: (t, dt, w, a) => J.step(t, dt, w, a, .22, () => X.tone(170, 60, .2, .3)),
    tap() { J.sq.v -= 3.4; setTimeout(() => J.jump(6.2), 110); J.lx.v += (Math.random() - .5) * 8; X.tone(240, 520, .16, .25) }, land() { J.sq.v -= 7 }} };

// the marbles go round and round: down the gutter, through the base, up the glass tube, and with a hop into the gutter again
const N = 84, B = .13, TURNS = 4.5, LOW = .42, HIGH = 3.42, OUT = 3.5, DISH = 3.98, DOWN = .8, FALL = .012, LIFT = .148;
const line = u => { const a = u * TURNS * TAU; return [a, mix(1.02, 1.5, u), mix(HIGH, LOW, u)] }, END = line(1), HOLE = [Math.sin(END[0]) * END[1], Math.cos(END[0]) * END[1]];
const gutter = () => {
  const P = [], K = [], I = [], n = 420, prof = []; for (let j = 0; j <= 12; j++) { const a = Math.PI * (1.0 + j / 12); prof.push([Math.cos(a) * .2, Math.sin(a) * .2]) } for (let j = 0; j <= 3; j++) { const a = j / 3 * Math.PI; prof.push([.182 + Math.cos(a) * .018, Math.sin(a) * .018 + .004]) } for (let j = 12; j >= 0; j--) { const a = Math.PI * (1 + j / 12); prof.push([Math.cos(a) * .163, Math.sin(a) * .163]) } for (let j = 0; j <= 3; j++) { const a = j / 3 * Math.PI; prof.push([-.182 + Math.cos(a) * .018, Math.sin(a) * .018 + .004]) }
  const m = prof.length; for (let i = 0; i <= n; i++) { const [a, r, y] = line(i / n), c = hue(i / n); prof.forEach(([x, h]) => { P.push(Math.sin(a) * (r + x), y + h, Math.cos(a) * (r + x)); K.push(c.r, c.g, c.b) }) } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; I.push(a, a + m, b, b, a + m, b + m) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(K), 3)); g.setIndex(I); g.computeVertexNormals(); return g };
const frame = () => { const rods = []; for (let i = 1; i < 18; i++) { const [a, r, y] = line((i - .35) / 18), len = r - .2; rods.push(paint(at(cyl(.022, .022, len, 8), 0, y - .21, .2 + len / 2, Math.PI / 2).rotateY(a), GOLD)) }
  return merge([...rods, band(1.75, .06, .05), paint(at(tor(.2, .035, 9, 26), HOLE[0], .3, HOLE[1], Math.PI / 2), GOLD), band(.23, .4, .05), band(.2, 1.4, .028), band(.2, 2.45, .028), band(.2, 3.32, .028), paint(lathe([[0, 3.82], [.2, 3.82], [.24, 3.86], [.46, 3.9], [.5, 3.94], [.48, 3.98], [.4, 3.98], [0, 3.98]]), GOLD)]) };
// a marble with a white ribbon round it
const marble = () => { const g = new THREE.SphereGeometry(B, 24, 18), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i) / B, y = p.getY(i) / B, z = p.getZ(i) / B, k = Math.abs(x * .8 + .35 * Math.sin(y * 3 + z * 2)) < .22 ? 2.2 : 1; c.set([k, k, k], i * 3) } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), SIDE = new THREE.Vector3(1, 0, 0), ONE = new THREE.Vector3(1, 1, 1);
const run = X => {
  const group = new THREE.Group(), base = mesh(once('drum', () => paint(lathe([[1.72, 0], [1.78, .05], [1.74, .12], [1.72, .2], [1.66, .27], [1.2, .32], [.5, .36], [0, .37]]), '#fff')), enamel()), J = jelly(X.fig(1.05, 1.15), 1.6); J.m.receiveShadow = false;
  // tube and marbles have no uv, no colour: glass is clear
  const tube = new THREE.Mesh(once('tube', () => cyl(.19, .19, 3.5, 28).translate(0, 2.1, 0)), once('glass', () => glass('#ffffff', 1.5))); tube.renderOrder = 9;
  // shadows are worked out only while the tower turns, so the marbles, which always move, throw none
  const balls = new THREE.InstancedMesh(once('marble', marble), once('shiny', () => gloss({shine: 1.3, roughness: .3})), N); balls.frustumCulled = false; for (let i = 0; i < N; i++) balls.setColorAt(i, new THREE.Color(RAIN[(i * 4) % 9]).multiplyScalar(.9));
  group.add(base, mesh(once('gutter', gutter), once('track', () => gloss({side: 2, shine: .35}))), mesh(once('frame', frame), metal()), tube, balls, J.m); let phase = 0, v = .014, last = 0; const side = spring(90, 6);
  return {group, tint: c => base.material.color.copy(c), step(t, dt, w, a) {
    v += clamp(w * .021, -.09, .09) * dt * 3; v += (.014 - v) * (1 - Math.exp(-dt * .8)); v = clamp(v, -.1, .1); phase += v * dt; const off = side.step(dt, clamp(Math.abs(v) * .9, 0, .055));
    for (let i = 0; i < N; i++) { const p = (((phase + i / N) % 1) + 1) % 1; let x, y, z, roll = 0, ang = 0;
      if (p < DOWN) { const u = p / DOWN, [A, r, h] = line(u), q = r + off; x = Math.sin(A) * q; z = Math.cos(A) * q; y = h - .163 + B + off * off * 6; roll = u * 35 / B; ang = A + Math.PI / 2 }
      else if (p < DOWN + FALL) { const k = (p - DOWN) / FALL; x = HOLE[0]; z = HOLE[1]; y = mix(LOW - .03, .1, k * k) }
      else if (p < DOWN + FALL + LIFT) { x = z = 0; y = mix(.15, OUT, (p - DOWN - FALL) / LIFT) }
      else { const k = (p - DOWN - FALL - LIFT) / (1 - DOWN - FALL - LIFT), [, r, h] = line(0); x = 0; z = r * k; y = mix(OUT, h - .163 + B, k) + .6 * k * (1 - k); roll = -(1 - k) * 4 }
      Q.setFromAxisAngle(UP, ang).multiply(Q2.setFromAxisAngle(SIDE, roll % TAU)); M.compose(V.set(x, y, z), Q, ONE); balls.setMatrixAt(i, M) } balls.instanceMatrix.needsUpdate = true;
    const k = Math.floor(phase * N); if (k !== last) { last = k; if (Math.abs(v) > .024) { const f = PLINK[((k % 9) + 9) % 9]; X.tone(f, f, .16, .07) } }
    return J.step(t, dt, w, a, DISH, () => {}) || Math.abs(v - .014) > .004 }, tap() { v += .06; J.sq.v -= 2.4; J.jump(2.6); X.tone(330, 660, .2, .15) }, land() { v += .08; J.sq.v -= 5 }} };
export const makeTop = (t, X) => (t % 2 ? run : giant)(X);
