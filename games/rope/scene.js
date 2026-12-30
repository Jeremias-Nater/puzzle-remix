// Draws Loose Ends in 3D: a board with cups, glossy pins and twisted ropes. rules.js says where everything is; this file knows shapes, light, materials and the camera.
// The rules' x and y lie flat here: x to the right, z towards the player, height is y. The slots are 1 apart.
import * as T from './three.js';
import {RoomEnvironment, RoundedBoxGeometry, mergeGeometries} from './three.js';
import {R, N} from './ropes.js';
const MOST = [2.7e6, 1.9e6, 1.3e6]; // pixels of the picture while something moves: the first number, and fewer on a slow device
export const COLORS = ['#e8283c', '#2f6bf2', '#24a845', '#ffcd00', '#9a35e6', '#ff7a14', '#19bfe0', '#ff62b4', '#8a5a34', '#a2d729'];
const THEMES = [ // the table, the board, its edge
  {sky: '#2f6f8f', board: '#f1e3cf', edge: '#c98f55'}, {sky: '#4b4a8f', board: '#e4e2f2', edge: '#7d74c9'}, {sky: '#2f7a62', board: '#e9efdc', edge: '#b98a54'}, {sky: '#8a4a5e', board: '#f6e2da', edge: '#c4788a'},
  {sky: '#23324f', board: '#3d5074', edge: '#7f9cc9'}, {sky: '#a8693a', board: '#f7e8c8', edge: '#8f5a34'}];
const SUB = 3, AROUND = 14, STRANDS = 3, TWIST = 1.45; // points drawn between two of the rope, corners around it, strands, turns per length
const round = (w, h, r) => { const s = new T.Shape(), x = w / 2, y = h / 2, k = r * .4477; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.bezierCurveTo(x - k, -y, x, -y + k, x, -y + r); s.lineTo(x, y - r); s.bezierCurveTo(x, y - k, x - k, y, x - r, y); s.lineTo(-x + r, y); s.bezierCurveTo(-x + k, y, -x, y - k, -x, y - r); s.lineTo(-x, -y + r); s.bezierCurveTo(-x, -y + k, -x + k, -y, -x + r, -y); return s };
const extrude = (s, h, bevel, seg = 8) => { const g = new T.ExtrudeGeometry(s, {depth: h - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments: seg}); g.rotateX(-Math.PI / 2).translate(0, bevel, 0); return g };
// the frame of the board: a rounded edge that runs around a rectangle with round corners
function frame(w, h, r) {
  const way = [], side = [[.105, -.42]], V = [], I = []; for (const [x, z, a] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 14; i++) { const q = (a + i / 14) * Math.PI / 2; way.push([x * (w / 2 - r), z * (h / 2 - r), Math.cos(q), Math.sin(q)]) }
  for (let i = 0; i <= 12; i++) { const q = i / 12 * Math.PI; side.push([Math.cos(q) * .105, .05 + Math.sin(q) * .09]) } side.push([-.105, -.2]); const m = side.length;
  for (const [x, z, c, s] of way) for (const [d, y] of side) V.push(x + c * (r + d), y, z + s * (r + d)); for (let i = 0; i < way.length; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = (i + 1) % way.length * m + j; I.push(a, a + 1, b, b, a + 1, b + 1) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(V), 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const lathe = (l, n = 40) => new T.LatheGeometry(l.map(p => new T.Vector2(...p)), n);
const picture = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t };

export function createScene(canvas) {
  const ren = new T.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'}); ren.toneMapping = T.NeutralToneMapping; ren.toneMappingExposure = 1.02; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(20, 1, 1, 200), sun = new T.DirectionalLight('#fff0dc', 2.5), hemi = new T.HemisphereLight('#f2f6ff', '#c9b79a', .55); scene.add(sun, sun.target, hemi);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3; sun.shadow.bias = -.0005; sun.shadow.normalBias = .018;
  const shine = () => { const p = new T.PMREMGenerator(ren); scene.environment = p.fromScene(new RoomEnvironment(), .03).texture; scene.environmentIntensity = .48; p.dispose() }; shine();
  const cols = COLORS.map(c => new T.Color(c));

  /* ropes: a tube that is laid along the points in every frame. The strands and their fibres are carved by the shader, the outline by the corners too */
  const yarn = new T.MeshStandardMaterial({roughness: .62, envMapIntensity: .75});
  yarn.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 way; attribute vec3 along; varying vec2 vWay; varying vec3 vAlong;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWay = way; vAlong = normalize(normalMatrix * along);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vWay; varying vec3 vAlong; float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float q = ${STRANDS}. * (vWay.y + vWay.x * ${TWIST.toFixed(2)}), f = fract(q) - .5, deep = 1. - 4. * f * f; // f: from one edge of a strand to the other
      float grain = noise(vec2(vWay.x * 7. - f * 5., (f + .5) * 9. + floor(q) * 17.)), hair = noise(vec2(vWay.x * 16. - f * 14., (f + .5) * 26. + floor(q) * 31.)), fade = smoothstep(.55, .12, fwidth(q));
      diffuseColor.rgb *= mix(1., mix(.34, 1.1, pow(max(deep, 0.), .42)), .35 + .65 * fade) * (1. + ((grain - .5) * .3 + (hair - .5) * .26) * fade);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 t = normalize(vAlong), b = normalize(cross(normal, t)); vec3 across = normalize(b + t * .55); normal = normalize(normal + across * (f * 1.75 + (hair - .5) * .5) * fade); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float rim = 1. - max(dot(normalize(normal), normalize(vViewPosition)), 0.); totalEmissiveRadiance += diffuseColor.rgb * (.05 + .26 * rim * rim * rim); }`);
  };
  const tubes = [], P = new T.Vector3();
  function tube(k, parts) {
    let t = tubes[k]; if (t && t.parts === parts) return t; if (t) { scene.remove(t.mesh); t.mesh.geometry.dispose(); t.mesh.material.dispose() }
    const rings = parts * N * SUB + 1, n = rings * (AROUND + 1), g = new T.BufferGeometry(), at = (c) => new T.BufferAttribute(new Float32Array(n * c), c), I = []; for (let i = 0; i < rings - 1; i++) for (let j = 0; j < AROUND; j++) { const a = i * (AROUND + 1) + j, b = a + AROUND + 1; I.push(a, a + 1, b, b, a + 1, b + 1) }
    g.setIndex(I); for (const [a, c] of [['position', 3], ['normal', 3], ['along', 3], ['way', 2]]) { g.setAttribute(a, at(c)); g.attributes[a].setUsage(35048) }
    const m = yarn.clone(); m.onBeforeCompile = yarn.onBeforeCompile; const mesh = new T.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh); return tubes[k] = {parts, rings, mesh, len: 0};
  }
  const COS = [], SIN = []; for (let j = 0; j <= AROUND; j++) { COS.push(Math.cos(j / AROUND * Math.PI * 2)); SIN.push(Math.sin(j / AROUND * Math.PI * 2)) }
  // p: the points of the rope, x, y, height; thick: 1, less while it leaves; from the ends the pattern stays where it is
  function drawRope(k, p, n, color, o = {}) {
    const t = tube(k, (n - 1) / N), {position: A, normal: B, along: C, way: W} = t.mesh.geometry.attributes, a = A.array, b = B.array, c = C.array, w = W.array, thick = o.thick ?? 1; t.mesh.visible = thick > .01; if (!t.mesh.visible) return;
    t.mesh.material.color.copy(cols[color]); if (o.dim) t.mesh.material.color.lerp(FROST, o.dim); t.mesh.material.emissive.copy(cols[color]).multiplyScalar(o.glow || 0);
    if (o.pins) { bent.set(p.subarray(0, n * 3)); for (let q = 0; q <= n - 1; q += N) for (let i = Math.max(0, q - 4); i <= Math.min(n - 1, q + 4); i++) if (q && q < n - 1) bent[i * 3 + 2] += [.03, .02, .01, 0, 0][Math.abs(i - q)]; else bent[i * 3 + 2] += DIP[Math.abs(i - q)]; p = bent } // out of the hole in the pin
    let len = 0; for (let i = 3; i < n * 3; i += 3) len += Math.hypot(p[i] - p[i - 3], p[i + 1] - p[i - 2], p[i + 2] - p[i - 1]); t.len = t.fresh === o.key ? t.len + (len - t.len) * .12 : len; t.fresh = o.key; const turn = Math.max(1, t.len) / (n - 1);
    let ux = 0, uy = 1, uz = 0, v = 0;
    for (let r = 0; r < t.rings; r++) {
      const i = Math.min(n - 2, r / SUB | 0), f = r / SUB - i, e = i * 3, h = i ? e - 3 : e, g = e + 3, l = i < n - 2 ? e + 6 : g, f2 = f * f, f3 = f2 * f, k0 = (-f3 + 2 * f2 - f) / 2, k1 = (3 * f3 - 5 * f2 + 2) / 2, k2 = (-3 * f3 + 4 * f2 + f) / 2, k3 = (f3 - f2) / 2, d0 = (-3 * f2 + 4 * f - 1) / 2, d1 = (9 * f2 - 10 * f) / 2, d2 = (-9 * f2 + 8 * f + 1) / 2, d3 = (3 * f2 - 2 * f) / 2;
      const x = p[h] * k0 + p[e] * k1 + p[g] * k2 + p[l] * k3, z = p[h + 1] * k0 + p[e + 1] * k1 + p[g + 1] * k2 + p[l + 1] * k3, y = p[h + 2] * k0 + p[e + 2] * k1 + p[g + 2] * k2 + p[l + 2] * k3 + LIFT;
      let tx = p[h] * d0 + p[e] * d1 + p[g] * d2 + p[l] * d3, tz = p[h + 1] * d0 + p[e + 1] * d1 + p[g + 1] * d2 + p[l + 1] * d3, ty = p[h + 2] * d0 + p[e + 2] * d1 + p[g + 2] * d2 + p[l + 2] * d3; const q = Math.hypot(tx, ty, tz) || 1; tx /= q; ty /= q; tz /= q;
      const s = ux * tx + uy * ty + uz * tz; ux -= tx * s; uy -= ty * s; uz -= tz * s; let m = Math.hypot(ux, uy, uz); if (m < .001) { ux = 1; uy = uz = 0; m = 1 } ux /= m; uy /= m; uz /= m; const sx = ty * uz - tz * uy, sy = tz * ux - tx * uz, sz = tx * uy - ty * ux; v = r / SUB * turn;
      for (let j = 0; j <= AROUND; j++) { const o = r * (AROUND + 1) + j, a3 = o * 3, nx = ux * COS[j] + sx * SIN[j], ny = uy * COS[j] + sy * SIN[j], nz = uz * COS[j] + sz * SIN[j], d = (STRANDS * (j / AROUND + v * TWIST)) % 1 - .5, rad = R * thick * (1.05 - .5 * d * d);
        a[a3] = x + nx * rad; a[a3 + 1] = y + ny * rad; a[a3 + 2] = z + nz * rad; b[a3] = nx; b[a3 + 1] = ny; b[a3 + 2] = nz; c[a3] = tx; c[a3 + 1] = ty; c[a3 + 2] = tz; w[o * 2] = v; w[o * 2 + 1] = j / AROUND }
    }
    A.needsUpdate = B.needsUpdate = C.needsUpdate = W.needsUpdate = true;
  }
  const DIP = [-.17, .03, .1, .07, .03], bent = new Float64Array((3 * N + 1) * 3), LIFT = .05, FROST = new T.Color('#cfeeff');

  /* pins, bolts, locks, ice: many of one shape */
  const inst = (g, m, n, shadow = true) => { const q = new T.InstancedMesh(g, m, n); q.setColorAt(0, new T.Color()); q.frustumCulled = false; q.castShadow = shadow; q.receiveShadow = true; q.count = 0; scene.add(q); return q };
  const std = o => new T.MeshStandardMaterial(o), gloss = o => new T.MeshPhysicalMaterial({roughness: .22, clearcoat: 1, clearcoatRoughness: .06, ...o}), metal = std({color: '#aab4c2', metalness: .92, roughness: .3}), gold = std({color: '#ffcf4d', metalness: .85, roughness: .25});
  const dome = lathe([[.15, .16], [.17, .187], [.2, .18], [.27, .145], [.33, .08], [.355, .0], [.36, -.06], [.33, -.09], [0, -.09]].reverse());
  const S = {
    pin: inst(dome, gloss({}), 40), eye: inst(lathe([[0, .1], [.15, .1], [.165, .187]].reverse(), 28), std({roughness: .7}), 40, false),
    plate: inst(mergeGeometries([lathe([[.15, .16], [.17, .187], [.2, .19], [.3, .17], [.37, .1], [.385, 0], [.385, -.06], [0, -.06]].reverse(), 6 * 6).toNonIndexed(), ...[...Array(6)].map((_, i) => new T.CylinderGeometry(.045, .05, .06, 12).translate(Math.cos(i * Math.PI / 3) * .27, .19, Math.sin(i * Math.PI / 3) * .27).toNonIndexed())]), std({color: '#5b6675', metalness: .85, roughness: .38}), 40),
    halo: inst(lathe([[.4, .012], [.47, .03], [.5, .012]].reverse(), 48), new T.MeshBasicMaterial({transparent: true, opacity: .95, toneMapped: false}), 40, false),
    body: inst(new RoundedBoxGeometry(.4, .16, .33, 4, .06), gold, 20), bow: inst(new T.TorusGeometry(.13, .035, 10, 24, Math.PI).rotateX(-Math.PI / 2), metal, 20), hole: inst(mergeGeometries([new T.CircleGeometry(.05, 16).rotateX(-Math.PI / 2), new T.PlaneGeometry(.04, .12).rotateX(-Math.PI / 2).translate(0, 0, .06)]), std({color: '#5a3a08', roughness: .6}), 20, false),
    key: inst(mergeGeometries([new T.TorusGeometry(.1, .035, 10, 24).rotateX(Math.PI / 2), new T.CylinderGeometry(.03, .03, .3, 10).rotateX(Math.PI / 2).translate(0, 0, .24), new T.BoxGeometry(.1, .05, .045).translate(.05, 0, .34), new T.BoxGeometry(.08, .05, .045).translate(.045, 0, .26)]), gold, 20),
    ice: inst(new T.SphereGeometry(1, 14, 10), new T.MeshPhysicalMaterial({color: '#bfe9ff', roughness: .08, transparent: true, opacity: .3, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.6, depthWrite: false}), 260, false),
    bit: inst(new T.SphereGeometry(1, 8, 6), std({roughness: .4}), 220, false), ray: inst(new T.TorusGeometry(1, .06, 8, 48).rotateX(Math.PI / 2), new T.MeshBasicMaterial({transparent: true, opacity: .55, toneMapped: false}), 12, false),
  };
  S.ice.renderOrder = 3; const steel = std({color: '#c9d3df', metalness: .95, roughness: .18}), grip = gloss({color: '#e8283c'}), blade = s => { const g = new T.Group(), sh = new T.Shape(); sh.moveTo(-.05, .1); sh.lineTo(.07, .1); sh.lineTo(.03, -1.05); sh.lineTo(-.05, -.9); const b = new T.Mesh(extrude(sh, .05, .012, 2).scale(1, 1, 1), steel), h = new T.Mesh(new T.TorusGeometry(.2, .06, 12, 30).rotateX(Math.PI / 2).scale(.8, 1, 1.15).translate(.14, .02, .5), grip), a = new T.Mesh(new RoundedBoxGeometry(.11, .1, .42, 3, .04).translate(.03, .03, .16), grip); b.rotation.y = Math.PI; b.position.z = 0; for (const m of [b, h, a]) { m.castShadow = true; g.add(m) } g.scale.x = s; return g };
  const shears = new T.Group(), left = blade(1), right = blade(-1); right.position.y = .055; shears.add(left, right, new T.Mesh(new T.CylinderGeometry(.045, .045, .16, 14).translate(0, .04, .02), gold)); shears.visible = false; scene.add(shears);
  const out = new T.Matrix4(), pos = new T.Vector3(), rot = new T.Quaternion(), eul = new T.Euler(), size = new T.Vector3(), tint = new T.Color();
  const put = (kind, x, z, y, s = 1, color, turn = 0, lean = 0) => { const m = S[kind], i = m.count; if (i >= m.instanceMatrix.count) return; m.count++; m.setMatrixAt(i, out.compose(pos.set(x, y, z), rot.setFromEuler(eul.set(lean, turn, 0)), typeof s === 'number' ? size.set(s, s, s) : size.set(...s))); if (typeof color === 'number') tint.copy(color < 0 ? cols[-color - 1] : cols[color]).multiplyScalar(color < 0 ? .28 : 1); else tint.set(color || '#fff'); m.setColorAt(i, tint) };
  const begin = () => { for (const k in S) S[k].count = 0; tagged = 0; shears.visible = false }, end = used => { for (const k in S) { const m = S[k]; m.visible = m.count > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true } for (let i = tagged; i < tags.length; i++) tags[i].visible = false; tubes.forEach((t, i) => { if (!used.has(i)) t.mesh.visible = false }) };

  /* numbers that lie on things */
  const texts = {}, tags = [], plane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); let tagged = 0;
  function label(text, x, z, y, s) {
    const m = texts[text] ||= new T.MeshBasicMaterial({map: picture(128, 128, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = '700 104px Fredoka,sans-serif'; g.lineWidth = 18; g.strokeStyle = '#1d5f8c'; g.strokeText(text, 64, 70); g.fillStyle = '#fff'; g.fillText(text, 64, 70) }), transparent: true, depthWrite: false, depthTest: false, toneMapped: false});
    let q = tags[tagged]; if (!q) { q = tags[tagged] = new T.Mesh(plane, m); q.renderOrder = 5; scene.add(q) } tagged++; q.visible = true; q.material = m; q.position.set(x, y, z); q.scale.set(s, 1, s);
  }

  /* sparks */
  const live = [];
  function burst(x, z, y, n, colors, o = {}) { for (let i = 0; i < n && live.length < 220; i++) { const a = Math.random() * 6.3, v = (o.v || 2) * (.3 + Math.random()); live.push({x, y, z, vx: Math.cos(a) * v, vy: (o.up ?? 3) * (.4 + Math.random()), vz: Math.sin(a) * v, r: (o.r || .045) * (.5 + Math.random()), t: 0, life: (o.life || .6) * (.7 + Math.random() * .6), c: colors[i % colors.length]}) } }
  function sparks(dt) { for (let i = live.length; i--;) { const b = live[i]; b.t += dt; if (b.t > b.life) { live.splice(i, 1); continue } b.vy -= 9 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < .05) { b.y = .05; b.vy *= -.4 } put('bit', b.x, b.z, b.y, b.r * Math.min(1, (1 - b.t / b.life) * 2.5), b.c) } return live.length }

  /* the board */
  let set = null, W = {w: 3, h: 3}; const cloth = picture(512, 512, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); let k = 9; const r = () => (k = k * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * .06})`; g.fillRect(r() * w, r() * w, 1 + r() * 2, 1 + r() * 2) } });
  cloth.wrapS = cloth.wrapT = 1000;
  function build(w, level) {
    W = w; if (set) { set.traverse(m => { if (m.isMesh) { m.geometry.dispose(); if (m.material.map !== cloth) m.material.map?.dispose(); m.material.dispose() } }); scene.remove(set) } set = new T.Group(); scene.add(set); const th = THEMES[(level / 10 | 0) % THEMES.length], X = (w.w - 1) / 2, Z = (w.h - 1) / 2, add = (g, m, cast = true) => { const q = new T.Mesh(g, m); q.castShadow = cast; q.receiveShadow = true; set.add(q); return q };
    scene.background = new T.Color(th.sky).multiplyScalar(.75);
    const table = picture(1024, 1024, (g, n) => { const q = g.createRadialGradient(n / 2, n / 2, 60, n / 2, n / 2, n * .42); q.addColorStop(0, '#fff'); q.addColorStop(1, '#77778c'); g.fillStyle = q; g.fillRect(0, 0, n, n); g.fillStyle = 'rgba(255,255,255,.1)'; for (let y = 0; y < 33; y++) for (let x = 0; x < 33; x++) { g.beginPath(); g.arc(x * 32 + (y % 2) * 16, y * 32, 4.5, 0, 7); g.fill() } });
    add(new T.PlaneGeometry(34, 34).rotateX(-Math.PI / 2).translate(X, -.42, Z), std({color: th.sky, map: table, roughness: .95}), false);
    const face = round(w.w + .54, w.h + .54, .63), cups = [], dark = [];
    for (let s = 0; s < w.w * w.h; s++) { const x = s % w.w, y = s / w.w | 0; if (w.closed.includes(s)) { dark.push([x, y]); continue } cups.push([x, y]); const c = new T.Shape(); c.absarc(x - X, Z - y, .41, 0, Math.PI * 2); face.holes.push(c) }
    add(frame(w.w + .67, w.h + .67, .7).translate(X, 0, Z), gloss({color: th.edge, roughness: .35, clearcoat: .6}));
    { const g = new T.ExtrudeGeometry(face, {depth: .16, bevelEnabled: true, bevelThickness: .025, bevelSize: .025, bevelOffset: -.025, bevelSegments: 3, curveSegments: 22}).rotateX(-Math.PI / 2).translate(X, -.185, Z), m = std({color: th.board, map: cloth, roughness: .72}); cloth.repeat.set(.5, .5); add(g, m) }
    const cup = lathe([[0, -.125], [.3, -.12], [.375, -.09], [.41, -.045], [.43, -.02]], 36).scale(1, 1, 1); add(mergeGeometries(cups.map(([x, y]) => cup.clone().translate(x, 0, y))), std({color: new T.Color(th.board).lerp(new T.Color(th.edge), .3).multiplyScalar(.8), roughness: .6, side: T.DoubleSide}), false);
    if (dark.length) { add(mergeGeometries(dark.map(([x, y]) => lathe([[0, .07], [.3, .07], [.38, .045], [.41, .0]].reverse(), 36).translate(x, 0, y))), std({color: new T.Color(th.edge).lerp(new T.Color('#888'), .45).multiplyScalar(.85), roughness: .5})); add(mergeGeometries(dark.flatMap(([x, y]) => [1, -1].map(k => new RoundedBoxGeometry(.4, .04, .085, 2, .018).rotateY(k * Math.PI / 4).translate(x, .08, y)))), std({color: new T.Color(th.board).multiplyScalar(.95), roughness: .5})) }
  }

  /* camera: the board fits into the given part of the screen */
  let step = 0, full = 0, vw = 1, vh = 1; const UP = 1.26, v = new T.Vector3();
  const place = (d, x, z) => { cam.position.set(x, Math.sin(UP) * d, z + Math.cos(UP) * d); cam.lookAt(x, 0, z); cam.updateMatrixWorld() }, screen = (x, z, y = 0) => { v.set(x, y, z).project(cam); return [(v.x + 1) / 2 * vw, (1 - v.y) / 2 * vh] };
  function fit(area, w, h) {
    vw = w; vh = h; full = 0; sharp(true); cam.aspect = w / h; cam.near = 1; cam.far = 300; cam.updateProjectionMatrix(); const X = (W.w - 1) / 2, Z = (W.h - 1) / 2, a = W.w / 2 + .43, b = W.h / 2 + .43, pts = [[X - a, Z - b], [X + a, Z - b], [X - a, Z + b], [X + a, Z + b]]; let d = 24, x = X, z = Z;
    for (let k = 0; k < 18; k++) { place(d, x, z); const l = pts.map(p => screen(p[0], p[1], .1)), x0 = Math.min(...l.map(p => p[0])), x1 = Math.max(...l.map(p => p[0])), y0 = Math.min(...l.map(p => p[1])), y1 = Math.max(...l.map(p => p[1])), px = vh / (2 * d * Math.tan(10 * Math.PI / 180)); x += ((x0 + x1) / 2 - area.x - area.w / 2) / px; z += ((y0 + y1) / 2 - area.y - area.h / 2) / px / Math.sin(UP); d = Math.max(16, d * Math.max((x1 - x0) / area.w, (y1 - y0) / area.h)) } place(d, x, z);
    const k = sun.shadow.camera, e = Math.max(a, b) + 1.2; sun.position.set(X - 4.2, 11, Z - 4.6); sun.target.position.set(X, 0, Z); k.left = k.bottom = -e; k.right = k.top = e; k.near = 2; k.far = 24; k.updateProjectionMatrix(); cam.near = Math.max(1, d - 8); cam.far = d + 40; cam.updateProjectionMatrix();
  }
  const ray = (x, y, h = 0) => { v.set(x / vw * 2 - 1, 1 - y / vh * 2, .5).unproject(cam).sub(cam.position); const k = (h - cam.position.y) / v.y; return [cam.position.x + v.x * k, cam.position.z + v.z * k] }; // the point on the board under a finger
  const cut = (x, z, y, turn, open) => { shears.visible = true; shears.position.set(x, y, z); shears.rotation.set(0, turn, 0); left.rotation.y = open; right.rotation.y = -open };
  // at rest the picture has every pixel; while something moves only as many as the device can draw in time
  function sharp(rest) { const best = Math.min(2.5, devicePixelRatio || 1), k = rest ? best : Math.max(1, Math.min(best, Math.sqrt(MOST[Math.min(step, MOST.length - 1)] / vw / vh))); if (Math.abs(k - full) < .02) return false; full = k; ren.setPixelRatio(k); ren.setSize(vw, vh, false); return true }
  // for slow devices: fewer pixels first, then a smaller shadow picture, only for very slow ones
  const simple = very => { if (step >= MOST.length || step === MOST.length - 1 && !very) return false; if (++step === MOST.length) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null } return true };
  // the shaders of everything there is, made side by side before the first level: one after the other in the first picture they stop the game for half a second
  async function warm() {
    build({w: 3, h: 3, closed: [0]}, 0); const p = new Float64Array((N + 1) * 3); for (let i = 0; i <= N; i++) p[i * 3] = i / N; drawRope(99, p, N + 1, 0); tagged = 0; label('1', 0, 0, 0, .1); shears.visible = true; for (const k in S) S[k].visible = true;
    fit({x: 0, y: 0, w: 8, h: 8}, 8, 8); await Promise.race([ren.compileAsync(scene, cam), new Promise(ok => setTimeout(ok, 3000))]); ren.render(scene, cam); begin(); end(new Set());
    scene.remove(set); set.traverse(m => { if (m.isMesh) { m.geometry.dispose(); if (m.material.map !== cloth) m.material.map?.dispose() } }); set = null; // the materials stay: with the last one of a kind its shader would go too
  }
  return {live, build, fit, put, begin, end, label, burst, sparks, drawRope, cut, screen, ray, simple, sharp, warm, LIFT, render: () => ren.render(scene, cam), restore: shine, forget() { for (const k in texts) { texts[k].map.dispose(); delete texts[k] } }};
}
