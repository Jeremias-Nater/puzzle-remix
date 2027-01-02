// Draws Marble Run in 3D. show.js says where everything is; this file knows shapes, light, materials and camera, not the rules.
// Units: a marble is 1 wide. x to the right, y up, z towards the player; the board's lower edge is at z = 0.
import * as T from './three.js';
import {RoomEnvironment, RoundedBoxGeometry, mergeGeometries} from './three.js';
export const COLORS = ['#ee2b3b', '#ff8a12', '#ffd21c', '#2fae3e', '#19c7d6', '#2a5cf0', '#8f3be0', '#ff6fbf', '#3b4252', '#f4f1ea']; // a to j
export const CELL = 3.72, GAP = 1.02, R = .48; // from box to box, from marble to marble in a box, radius of a marble
export const TRAY = {x: [-6.15, -2.05, 2.05, 6.15], z: 11.55, step: 1.86}; // the queues of trays
export const BELT = {l: 6.2, r: 2.3, z: 7.45, y: .3}; // half the length of the straight parts, radius of the bends
// The pins stand far enough from the rails and from each other that two marbles side by side pass
export const FUNNEL = {top: .5, end: 3.7, mouth: 2.25, gate: 4.25, pin: .2, pins: half => [[-half * .36, 1.1], [half * .36, 1.1], [0, 2.1]], half: c => Math.max(5.6, c * CELL / 2 - .1)};
const LEN = 4 * BELT.l + 2 * Math.PI * BELT.r;
// the place on the belt after f (0 to 1) of a lap, from the middle of the upper part to the left
export function track(f) {
  const {l, r, z} = BELT; let d = (f - Math.floor(f)) * LEN;
  if (d < l) return [-d, z - r]; d -= l; if (d < Math.PI * r) { const a = d / r; return [-l - Math.sin(a) * r, z - Math.cos(a) * r] } d -= Math.PI * r;
  if (d < 2 * l) return [-l + d, z + r]; d -= 2 * l; if (d < Math.PI * r) { const a = d / r; return [l + Math.sin(a) * r, z + Math.cos(a) * r] } return [l - (d - Math.PI * r), z - r];
}
const THEMES = [ // table, wood of the frame, board, belt
  {sky: '#8ed8cd', wood: '#f0c98f', board: '#d79f62', belt: '#33505c'}, {sky: '#a9c9f5', wood: '#f3d3a2', board: '#c98f5a', belt: '#3a4668'}, {sky: '#f7c6a3', wood: '#f6dcb0', board: '#b97f52', belt: '#5a4450'},
  {sky: '#c9b8f0', wood: '#efcb98', board: '#c48b5c', belt: '#443f66'}, {sky: '#b6dd9a', wood: '#f4d6a4', board: '#cc9560', belt: '#3c5548'}, {sky: '#f5b8c4', wood: '#f7dcb4', board: '#c08a62', belt: '#584359'}];

/* ---------- shapes ---------- */
const round = (w, h, r) => { const s = new T.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s };
const extrude = (s, h, bevel = .06, seg = 5) => { const g = new T.ExtrudeGeometry(s, {depth: h - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: seg}); g.rotateX(-Math.PI / 2).translate(0, bevel, 0); return g };
const tinted = (g, v) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count; g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3).fill(v), 3)); return g };
// an open tray for nx by nz marbles: rim, floor and a hollow for each marble. The colour comes from the instance
function tray(w, d, h, nx, nz) {
  const s = round(w, d, .5); s.holes.push(round(w - .5, d - .5, .36)); const l = [tinted(extrude(s, h, .09), 1), tinted(extrude(round(w - .3, d - .3, .4), .16, 0), .5)];
  for (let x = 0; x < nx; x++) for (let z = 0; z < nz; z++) l.push(tinted(new T.CircleGeometry(.4, 18).rotateX(-Math.PI / 2).translate((x - (nx - 1) / 2) * GAP, .2, (z - (nz - 1) / 2) * GAP), .3)); return mergeGeometries(l);
}
const ring = (l, r, w) => { const path = (r, hole) => { const s = new T.Shape(); s.moveTo(-l, -r); s.lineTo(l, -r); s.absarc(l, 0, r, -Math.PI / 2, Math.PI / 2, false); s.lineTo(-l, r); s.absarc(-l, 0, r, Math.PI / 2, Math.PI * 1.5, false); return s }, s = path(r + w / 2); s.holes.push(path(r - w / 2)); return s };
function grain() { // wood
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 512; g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); let k = 7; const r = () => (k = k * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 150; i++) { const y = r() * 512, a = r() * 5, p = r() * 6; g.strokeStyle = `rgba(${120 + r() * 40},${60 + r() * 30},20,${.04 + r() * .1})`; g.lineWidth = .6 + r() * 3; for (const o of [-512, 0, 512]) { g.beginPath(); for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + o + Math.sin(x / 512 * Math.PI * 2 + p) * a * 2 + Math.sin(x / 256 * Math.PI * 2 + p * 2) * a); g.stroke() } }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = 1000; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.repeat.set(.09, .09); return t;
}

function felt() { // the table: lighter in the middle, with a quiet pattern
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 2048; g.scale(2, 2); const q = g.createRadialGradient(512, 512, 60, 512, 512, 330); q.addColorStop(0, '#fff'); q.addColorStop(1, '#b9b9c9'); g.fillStyle = q; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 61; y++) for (let x = 0; x < 61; x++) { g.beginPath(); g.arc(x * 17 + y % 2 * 8.5, y * 17, 3, 0, 7); g.fillStyle = 'rgba(255,255,255,.28)'; g.fill() } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}

// the light from all around as a cube picture, each of its sizes for one roughness (make-shine.mjs)
async function readShine() {
  const r = await fetch(new URL('shine.bin', import.meta.url)); if (!r.ok) throw Error('shine'); const d = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), n = 6 * 87360; if (d.length !== n * 2) throw Error('shine');
  for (let i = 1; i < d.length; i++) d[i] += d[i - 1]; const half = [], data = new Uint16Array(n); // numbers with 16 bits, as the graphics chip reads them
  const table = e => { const t = half[e] = new Uint16Array(256); for (let m = 1; m < 256; m++) { const v = m / 256 * 2 ** (e - 128), x = Math.floor(Math.log2(v)); t[m] = x < -14 ? Math.round(v * 2 ** 24) : (x + 15 << 10) + Math.min(1023, Math.round((v / 2 ** x - 1) * 1024)) } return t };
  for (let i = 0; i < n; i++) data[i] = (half[d[n + i]] || table(d[n + i]))[d[i]];
  const Texture = Object.getPrototypeOf(T.CanvasTexture), sizes = []; for (let w = 256, at = 0; w >= 8; w /= 2) sizes.push({image: Array.from({length: 6}, () => { const q = data.subarray(at, at += w * w); return {isDataTexture: true, image: {data: q, width: w, height: w}} })});
  const t = new Texture(sizes[0].image); t.isCubeTexture = true; t.mipmaps = sizes.slice(1); t.type = T.HalfFloatType; t.format = 1028; t.magFilter = 1006; t.minFilter = 1008; t.generateMipmaps = t.flipY = false; t.unpackAlignment = 2; t.needsUpdate = true; return t; // 1028: one number per pixel, 1006 and 1008: smooth, also between the sizes
}

export function createScene(canvas) {
  const ren = new T.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'}); ren.toneMapping = T.NeutralToneMapping; ren.toneMappingExposure = 1; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(20, 1, 1, 300), sun = new T.DirectionalLight('#fff1dc', 2.3), hemi = new T.HemisphereLight('#f4f8ff', '#d8b890', .5); scene.add(sun, sun.target, hemi);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3.5; sun.shadow.bias = -.0001; sun.shadow.normalBias = .012;
  // The light from all around is ready-made in shine.bin (make-shine.mjs); the phone computes it only if that can't be read
  const own = () => { const p = new T.PMREMGenerator(ren); scene.environment = p.fromScene(new RoomEnvironment(), .03).texture; scene.environmentIntensity = .5; p.dispose() };
  let cube = null; const shine = async () => { try { cube = {value: await readShine()}; const t = scene.environment = new (Object.getPrototypeOf(T.CanvasTexture))({width: 192, height: 256}); t.mapping = 306; scene.environmentIntensity = .5 } catch (e) { cube = null; own() } }; // the materials only have to know that there is one; they look into the cube
  const mirror = s => { if (!cube) return; s.uniforms.shine = cube; s.fragmentShader = s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', `uniform highp samplerCube shine;
    vec3 around(vec3 d, float size) { return vec3(textureLod(shine, inverseTransformDirection(d, viewMatrix), size).r * envMapIntensity); }
    vec3 getIBLIrradiance(const in vec3 normal) { return PI * around(normal, 5.); }
    vec3 getIBLRadiance(const in vec3 viewDir, const in vec3 normal, const in float roughness) { return around(normalize(mix(reflect(-viewDir, normal), normal, roughness * roughness)), max(0., (sqrt(roughness) - .224) / .1552)); }`)
    .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
    #ifdef MATT // the sun on wood and cloth: the short form of the same highlight (Karis, Lagarde), without powers and square roots
      void RE_Direct_Matt(const in IncidentLight sun, const in vec3 at, const in vec3 normal, const in vec3 viewDir, const in vec3 coat, const in PhysicalMaterial m, inout ReflectedLight light) {
        vec3 come = saturate(dot(normal, sun.direction)) * sun.color, between = normalize(sun.direction + viewDir); float a = m.roughness * m.roughness, nh = saturate(dot(normal, between)), lh = saturate(dot(sun.direction, between)), d = nh * nh * (a * a - 1.) + 1.;
        light.directSpecular += come * m.specularColor * (RECIPROCAL_PI * a * a / (d * d * max(.1, lh * lh) * (4. * a + 2.))); light.directDiffuse += come * RECIPROCAL_PI * m.diffuseColor; }
      #undef RE_Direct
      #define RE_Direct RE_Direct_Matt
    #endif`) };
  const shiny = m => { m.onBeforeCompile = mirror; return m }, wood = grain(), cloth = felt(), std = o => { const m = shiny(new T.MeshStandardMaterial({roughness: .5, ...o})); if (m.roughness > .4) m.defines.MATT = ''; return m }, lacquer = shiny(new T.MeshPhysicalMaterial({vertexColors: true, roughness: .34, clearcoat: .7, clearcoatRoughness: .15})), satin = std({vertexColors: true, roughness: .26}), brass = std({color: '#f3c35a', metalness: .95, roughness: .22});

  /* marbles: glass with twisted ribbons inside. The look into the glass is a short walk along the bent ray. Each is a flat disc that always faces the
     camera; every pixel works out where on the ball it lies: x and y come from the disc, the height above it from the circle. For the ball itself (vP: with
     its turn), for the normal (vN) and for the place in the shadow (vS) the flat part and the part along the height are passed on */
  const glass = new T.MeshStandardMaterial({roughness: .05, envMapIntensity: 1.7}), PASS = 'varying vec3 vD, vP, vN; flat varying vec3 vPh, vNh;\n#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0\nflat varying vec3 vSh;\n#endif';
  glass.onBeforeCompile = s => { mirror(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + PASS).replace('#include <begin_vertex>', `mat4 stand = modelMatrix * instanceMatrix; vec3 mid = stand[3].xyz; float size = length(stand[0].xyz); mat3 back = transpose(mat3(stand)) / size;
      vec3 toCam = normalize(cameraPosition - mid), sideways = normalize(cross(vec3(0., 1., 0.), toCam)), flatAt = sideways * position.x + cross(toCam, sideways) * position.y, transformed = back * flatAt;
      vP = transformed; vPh = back * toCam; vN = mat3(viewMatrix) * flatAt; vNh = mat3(viewMatrix) * toCam; vD = back * (mid + flatAt * size - cameraPosition);`)
      .replace('#include <shadowmap_vertex>', `#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      { float out1 = size + directionalLightShadows[0].shadowNormalBias; vDirectionalShadowCoord[0] = directionalShadowMatrix[0] * vec4(mid + flatAt * out1, 1.); vSh = mat3(directionalShadowMatrix[0]) * toCam * out1; }
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PASS).replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      vec4 onBall[1]; void lift(float h) { onBall[0] = vDirectionalShadowCoord[0] + vec4(vSh * h, 0.); }
      #define vDirectionalShadowCoord onBall
      #else
      void lift(float h) {}
      #endif`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vN + vNh * high), nonPerturbedNormal = normal;').replace('#include <color_fragment>', `#include <color_fragment>
      float high = sqrt(max(0., 1. - dot(vP, vP))); lift(high); vec3 pn = normalize(vP + vPh * high), dn = refract(normalize(vD), pn, .68), base = diffuseColor.rgb; float pale = smoothstep(.55, .85, min(base.r, min(base.g, base.b))), way = -2. * dot(pn, dn), sum = 0.;
      for (int i = 0; i < 6; i++) { vec3 q = pn + dn * way * (float(i) + .6) / 6.; float r = length(q.xz), b = q.y * 4.8; vec2 u = q.xz / max(r, 1e-4), t = u * (4. * u * u - 3.) * vec2(1., -1.); sum += smoothstep(.88, .98, sqrt(max(0., .5 + .5 * (t.x * cos(b) + t.y * sin(b))))) * smoothstep(.86, .7, r) * smoothstep(.0, .2, r) * smoothstep(.95, .75, abs(q.y)); }
      // t: cosine and sine of three times the angle around the axis, so that the ribbons need no atan
      float top = max(base.r, max(base.g, base.b)); vec3 rib = mix(mix(base, vec3(top * 1.15 + .04), .5), vec3(.5, .62, .8) * top, pale); diffuseColor.rgb = mix(base * mix(1., .62, way * .5), rib, clamp(sum * .3, 0., .62));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float rim = 1. - max(dot(normalize(normal), normalize(vViewPosition)), 0.); vec3 n = normalize(normal); totalEmissiveRadiance += base * (.03 + .5 * smoothstep(.15, 1., dot(n, normalize(vec3(.55, -.75, .15)))) + .06 * rim * rim); float top = max(base.r, max(base.g, base.b)); totalEmissiveRadiance += (.25 + .75 * top) * (.85 * smoothstep(.962, .985, dot(n, normalize(vec3(-.38, .62, .69)))) + .16 * smoothstep(.75, 1., dot(n, normalize(vec3(-.38, .62, .69))))); }`);
  };
  const inst = (g, m, n, shadow = true) => { const q = new T.InstancedMesh(g, m, n); q.setColorAt(0, new T.Color()); q.frustumCulled = false; q.castShadow = shadow; q.receiveShadow = true; q.count = 0; scene.add(q); return q };
  const ball = mergeGeometries([new T.CircleGeometry(1, 24), new T.SphereGeometry(1, 12, 7)]), fine = 24 * 3; // the disc, and a simple ball that only throws the shadow
  const BIG = 3.52, P = {
    marble: inst(ball, glass, 520), box: inst(tray(BIG, BIG, .74, 3, 3), lacquer, 48), tall: inst(tray(BIG, BIG, 1.5, 3, 3), lacquer, 12), tray: inst(tray(3.62, 1.66, .66, 3, 1), lacquer, 28),
    lid: inst(mergeGeometries([tinted(extrude(round(BIG, BIG, .5), .5, .12), 1), tinted(extrude(round(2.5, 2.5, .5), .06, .02).translate(0, .5, 0), 1.35)]), lacquer, 40),
    ice: inst(new RoundedBoxGeometry(3.66, 1.5, 3.66, 3, .3), shiny(new T.MeshPhysicalMaterial({color: '#c9efff', roughness: .12, transparent: true, opacity: .5, clearcoat: 1, clearcoatRoughness: .08})), 12, false),
    cup: inst(tinted(new T.CylinderGeometry(.5, .56, .09, 20), 1), std({vertexColors: true, roughness: .55}), 40, false), dent: inst(tinted(new T.CircleGeometry(.36, 18).rotateX(-Math.PI / 2), 1), std({vertexColors: true, roughness: .8}), 40, false),
    lamp: inst(tinted(new T.CylinderGeometry(.3, .34, .22, 18), 1), std({vertexColors: true, roughness: .25, emissive: '#ffffff', emissiveIntensity: 0}), 12), bit: inst(tinted(new T.SphereGeometry(1, 8, 6), 1), std({vertexColors: true, roughness: .35}), 200, false),
  };
  P.marble.onBeforeShadow = () => ball.setDrawRange(fine, 1e6); P.marble.onBeforeRender = () => ball.setDrawRange(0, fine);
  P.ice.renderOrder = 2;
  const out = new T.Matrix4(), pos = new T.Vector3(), rot = new T.Quaternion(), eul = new T.Euler(), size = new T.Vector3(), tint = new T.Color(), cols = COLORS.map(c => new T.Color(c));
  // only what changed goes to the graphics chip, and the shadows are drawn again only if something moved that throws one
  let moved = true; const write = (m, i) => { const a = m.instanceMatrix.array, e = out.elements; let other = false; i *= 16; for (let k = 0; k < 16; k++) { const was = a[i + k]; a[i + k] = e[k]; if (a[i + k] !== was) other = true } if (other) { m.instanceMatrix.needsUpdate = true; if (m.castShadow) moved = true } };
  const put = (kind, x, y, z, s, color, q, shade = 1) => { const m = P[kind], i = m.count; if (i >= m.instanceMatrix.count) return; m.count++; out.compose(pos.set(x, y, z), q || rot.identity(), typeof s === 'number' ? size.set(s, s, s) : size.set(...s)); write(m, i); if (typeof color === 'number') tint.copy(cols[color]); else tint.set(color); if (shade !== 1) tint.multiplyScalar(shade); const a = m.instanceColor.array, j = i * 3, r = a[j], g = a[j + 1], b = a[j + 2]; tint.toArray(a, j); if (a[j] !== r || a[j + 1] !== g || a[j + 2] !== b) m.instanceColor.needsUpdate = true };
  const turned = (x, y, z) => new T.Quaternion().setFromEuler(eul.set(x, y, z));
  const begin = () => { for (const k in P) P[k].count = 0; tagged = 0 }, end = () => { for (const k in P) { const m = P[k]; m.visible = m.count > 0; if (m.count !== m.before) { m.before = m.count; if (m.castShadow) moved = true } } for (let i = tagged; i < tags.length; i++) tags[i].visible = false };

  /* flat labels that lie on things */
  const texts = {}, tags = [], plane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); let tagged = 0;
  function label(text, x, y, z, s, turn = 0) {
    const m = texts[text] ||= (() => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 128; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (text === '>') { g.beginPath(); g.moveTo(44, 26); g.lineTo(90, 64); g.lineTo(44, 102); g.lineWidth = 24; g.lineCap = 'round'; g.strokeStyle = '#fff'; g.stroke() } else { g.font = `700 ${String(text).length > 1 ? 84 : 108}px Fredoka,sans-serif`; g.lineWidth = 16; g.strokeStyle = '#26415c'; g.strokeText(text, 64, 70); g.fillStyle = '#fff'; g.fillText(text, 64, 70) } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return new T.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, toneMapped: false}) })();
    let q = tags[tagged]; if (!q) { q = tags[tagged] = new T.Mesh(plane, m); q.renderOrder = 3; scene.add(q) } tagged++; q.visible = true; q.material = m; q.position.set(x, y, z); q.scale.set(s, 1, s); q.rotation.y = turn;
  }

  /* sparks */
  const live = [];
  function burst(x, y, z, n, colors, o = {}) { for (let i = 0; i < n && live.length < 200; i++) { const a = Math.random() * 6.3, v = (o.v || 5) * (.4 + Math.random()); live.push({x, y, z, vx: Math.cos(a) * v, vy: (o.up ?? 8) * (.5 + Math.random()), vz: Math.sin(a) * v, r: (o.r || .16) * (.6 + Math.random() * .8), t: 0, life: (o.life || .55) * (.7 + Math.random() * .6), c: colors[i % colors.length]}) } }
  function sparks(dt) { for (let i = live.length; i--;) { const b = live[i]; b.t += dt; if (b.t > b.life) { live.splice(i, 1); continue } b.vy -= 24 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; put('bit', b.x, b.y, b.z, b.r * Math.min(1, (1 - b.t / b.life) * 2.5), b.c) } }

  /* the level: everything that stands still. The materials stay, only their colours change with the level */
  const M = {sky: std({map: cloth, roughness: 1}), wood: std({map: wood, roughness: .46}), rail: std({map: wood, roughness: .35}), board: std({map: wood, roughness: .6}), hollow: std({map: wood, roughness: .7}), slot: std({map: wood, roughness: .7}), belt: std({roughness: .75}), chute: std({color: '#2f7d8c', roughness: .35}), gate: std({color: '#173f4a', roughness: .8})};
  let set = null, W = {c: 3, r: 1};
  function build(w) { // w: {c, r, level, blocks: [[x, z]], chutes: [{x, z, dir}]} in cells
    W = w; if (set) { for (const m of set.children) m.geometry.dispose(); scene.remove(set) } set = new T.Group(); scene.add(set); const parts = new Map;
    const th = THEMES[(w.level / 10 | 0) % THEMES.length], add = (g, m, shadow = true) => { const key = m.id + ' ' + shadow; if (!parts.has(key)) parts.set(key, {m, shadow, l: []}); parts.get(key).l.push(g.index ? g.toNonIndexed() : g) };
    M.sky.color.set(th.sky); M.wood.color.set(th.wood); M.rail.color.set(th.wood); M.board.color.set(th.board); M.hollow.color.set(th.board).multiplyScalar(.74); M.slot.color.set(th.board).multiplyScalar(.8); M.belt.color.set(th.belt);
    scene.background = new T.Color(th.sky).multiplyScalar(.6); add(new T.PlaneGeometry(150, 150).rotateX(-Math.PI / 2).translate(0, -1.2, 0), M.sky, false);
    // the big wooden body: board, funnel, belt and trays in one piece
    const half = FUNNEL.half(w.c), top = -w.r * CELL - .55, bw = Math.max(w.c * CELL + 1.1, 2 * half + 1), low = TRAY.z + TRAY.step * 3 + 1.25, wide = 2 * (BELT.l + BELT.r) + 2.9, body = new T.Shape(), x0 = bw / 2, x1 = wide / 2, q = 1.1;
    body.moveTo(-x0 + q, -top); body.lineTo(x0 - q, -top); body.quadraticCurveTo(x0, -top, x0, -top - q); body.lineTo(x0, -1.2); body.bezierCurveTo(x0, -3, x1, -2.2, x1, -4.6); body.lineTo(x1, -low + q); body.quadraticCurveTo(x1, -low, x1 - q, -low); body.lineTo(-x1 + q, -low); body.quadraticCurveTo(-x1, -low, -x1, -low + q); body.lineTo(-x1, -4.6); body.bezierCurveTo(-x1, -2.2, -x0, -3, -x0, -1.2); body.lineTo(-x0, -top - q); body.quadraticCurveTo(-x0, -top, -x0 + q, -top);
    add(extrude(body, 1.2, .2, 10).translate(0, -1.2, 0), M.wood);
    // the board with a hollow for every box
    const deep = M.board, cells = []; for (let z = 0; z < w.r; z++) for (let x = 0; x < w.c; x++) if (!w.blocks.some(b => b[0] === x && b[1] === z)) cells.push([x, z]);
    add(extrude(round(w.c * CELL + .3, w.r * CELL + .3, .6), .06, .02).translate(0, 0, -w.r * CELL / 2), deep, false); const dents = cells.map(([x, z]) => { const [px, pz] = cellAt(x, z); return extrude(round(CELL - .34, CELL - .34, .5), .03, 0).translate(px, .05, pz) }); add(mergeGeometries(dents), M.hollow, false);
    { const s = round(w.c * CELL + .9, w.r * CELL + .9, .85), e = round(w.c * CELL + .26, w.r * CELL + .26, .6); s.holes.push(e); const g = extrude(s, .5, .1, 6).translate(0, 0, -w.r * CELL / 2); add(g, M.wood) }
    for (const [x, z] of w.blocks) if (!w.chutes.some(t => t.x === x && t.z === z)) { const [px, pz] = cellAt(x, z); add(extrude(round(CELL - .2, CELL - .2, .45), .95, .14).translate(px, 0, pz), M.wood); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(new T.SphereGeometry(.2, 12, 8).scale(1, .5, 1).translate(px + a * 1.15, .95, pz + b * 1.15), brass) }
    for (const t of w.chutes) { const [px, pz] = cellAt(t.x, t.z), a = turnOf(t.dir); add(extrude(round(CELL - .2, CELL - .2, .6), 1.7, .2).translate(px, 0, pz), M.chute); add(new RoundedBoxGeometry(.3, 1.1, 2.9, 2, .12).rotateY(a).translate(px + Math.cos(a) * 1.72, .75, pz - Math.sin(a) * 1.72), M.gate) }
    // funnel: a smooth floor, two rails, brass pins
    const {top: ft, end: fe, mouth: m, pins, pin} = FUNNEL, floor = new T.Shape(); floor.moveTo(-half, -ft); floor.lineTo(half, -ft); floor.lineTo(m, -fe); floor.lineTo(m, -fe - 1.1); floor.lineTo(-m, -fe - 1.1); floor.lineTo(-m, -fe); add(extrude(floor, .05, 0), deep, false);
    for (const k of [-1, 1]) { const dx = half - m, dz = fe - ft, n = Math.hypot(dx, dz); add(new T.CapsuleGeometry(.27, n + .3, 6, 14).rotateZ(Math.PI / 2).rotateY(k * Math.atan2(dz, dx)).translate(k * (half + m) / 2 + k * .27 * dz / n, .4, (ft + fe) / 2 + .27 * dx / n), M.rail); add(new T.CapsuleGeometry(.2, .55, 6, 12).translate(k * (m + .2), .3, fe + .55), brass) }
    for (const [x, z] of pins(half)) { add(new T.CylinderGeometry(pin, pin, .8, 16).translate(x, .4, z), brass); add(new T.SphereGeometry(pin * 1.25, 14, 10).scale(1, .6, 1).translate(x, .82, z), brass) }
    // belt: a dark band between two brass rails, and an island with lamps
    const shift = g => g.translate(0, 0, BELT.z); add(shift(extrude(ring(BELT.l, BELT.r, 1.5), .2, .03, 20)), M.belt, false); add(shift(extrude(ring(BELT.l, BELT.r - .82, .2), .5, .08, 20)), brass); // the outer rail is open where the marbles come in
    { const l = BELT.l, a = BELT.r + .92, b = BELT.r + .72, g = FUNNEL.mouth + .12, s = new T.Shape(); s.moveTo(g, a); s.lineTo(l, a); s.absarc(l, 0, a, Math.PI / 2, -Math.PI / 2, true); s.lineTo(-l, -a); s.absarc(-l, 0, a, -Math.PI / 2, -Math.PI * 1.5, true); s.lineTo(-g, a); s.lineTo(-g, b); s.lineTo(-l, b); s.absarc(-l, 0, b, Math.PI / 2, Math.PI * 1.5, false); s.lineTo(l, -b); s.absarc(l, 0, b, -Math.PI / 2, Math.PI / 2, false); s.lineTo(g, b); s.lineTo(g, a); add(shift(extrude(s, .5, .08, 20)), brass) }
    { const s = new T.Shape(), r = BELT.r - 1.15, l = BELT.l; s.moveTo(-l, -r); s.lineTo(l, -r); s.absarc(l, 0, r, -Math.PI / 2, Math.PI / 2, false); s.lineTo(-l, r); s.absarc(-l, 0, r, Math.PI / 2, Math.PI * 1.5, false); add(shift(extrude(s, .42, .12, 16)), M.wood) }
    for (const x of TRAY.x) add(extrude(round(3.9, TRAY.step * 4 + .2, .5), .05, 0).translate(x, 0, TRAY.z + TRAY.step * 1.5), M.slot, false);
    for (const {m, shadow, l} of parts.values()) { const q = new T.Mesh(l.length > 1 ? mergeGeometries(l) : l[0], m); q.castShadow = shadow; q.receiveShadow = true; q.renderOrder = m === M.sky ? 1 : m === M.wood ? .5 : 0; set.add(q) } // the big ones last: what is hidden behind the others costs nothing then
    moved = true; dark.set(th.belt).multiplyScalar(1.5); hole.set(th.belt).multiplyScalar(.55); box3 = [top - .2, low, Math.max(bw, wide) / 2];
  }
  const dark = new T.Color(), hole = new T.Color(); let box3 = [0, 0, 0];
  const cellAt = (x, z) => [(x - (W.c - 1) / 2) * CELL, (z - W.r + .5) * CELL], turnOf = dir => ({r: 0, u: Math.PI / 2, l: Math.PI, d: -Math.PI / 2})[dir];

  /* camera: the wooden body fits into the given part of the screen */
  // Sharpness in steps: all the screen has (2 at most), about 2.7 million pixels, and less for slow devices. It starts at 1
  let light = false, step = 1; const FEW = 2.7e6, SHARE = [0, 1, .8, .64], sharp = (n = step) => { const all = Math.min(2, devicePixelRatio || 1); return n ? Math.min(all, Math.max(1, Math.min(all, Math.sqrt(FEW / (vw * vh))) * SHARE[n])) : all };
  const pixels = by => { for (let n = step + by; SHARE[n] !== undefined; n += by) if (Math.abs(sharp(n) - sharp()) > .02) { step = n; return true } return false }; // by 1: fewer, -1: more. False if there is no such step
  // Slow devices get simpler materials while the player plays. Each change needs new programs for the graphics chip, and to wait for all of them within one
  // picture stops the game. So the browser makes them in the background while the old ones go on drawing, then each is used for the first time on a single
  // pixel, one per picture, and only then everything changes. on and off: switch to the new materials and back
  let first = [], after = null, work = Promise.resolve(); const none = new T.Group(), back = off => { off(); ren.compile(none, cam, scene) }; // three only looks at the lights again when it draws or compiles, and would make the shadow programs anew for the wrong ones
  const change = (on, off) => { work = work.then(async () => {
    const had = new Set(ren.info.programs), fresh = new Map, all = new Map; on(); scene.traverse(m => { if (m.isMesh) all.set(m.material, m) }); off();
    for (const [material, m] of all) { on(); try { ren.compile(m, cam, scene); const p = ren.properties.get(material).currentProgram; if (!had.has(p)) { had.add(p); fresh.set(p, m) } } finally { back(off) } await new Promise(ok => setTimeout(ok, 20)) }
    for (let t = 0; t < 100 && [...fresh.keys()].some(p => !p.isReady()); t++) await new Promise(ok => setTimeout(ok, 50));
    await new Promise(ok => { first = [...fresh.values()]; after = () => { on(); moved = true; ok() }; first.on = on; first.off = off })
  }).catch(() => on()) };
  function tryOne() { // a part of the scene alone, into the corner that the picture covers right afterwards
    const m = first.pop(), {on, off} = first, seen = []; if (!m) { const done = after; after = null; done(); return } let top = m; while (top.parent) top = top.parent; if (top !== scene) return;
    scene.traverse(q => { if (q.isMesh) { seen.push([q, q.visible]); q.visible = q === m } }); const n = m.count; if (m.isInstancedMesh) m.count = Math.max(1, n); on(); ren.setScissor(0, 0, 1, 1); ren.setScissorTest(true);
    try { ren.render(scene, cam) } finally { ren.setScissorTest(false); back(off); m.count = n; for (const [q, was] of seen) q.visible = was }
  }
  // first: boxes and trays without their second layer of gloss, which is hard to see
  let bare = false; const swap = (from = lacquer, to = satin) => { for (const k in P) if (P[k].material === from) P[k].material = to };
  const plain = () => { if (bare) return false; bare = true; change(() => swap(), () => swap(satin, lacquer)); return true };
  const state = () => [+bare, step, +light], recall = l => { if (l[0]) { bare = true; swap() } if (SHARE[l[1]]) step = l[1]; if (l[2]) { light = true; shadows(false) } }; // what the device needed last time
  let vw = 1, vh = 1; const v = new T.Vector3(), UP = 1.13;
  const place = (d, x, z) => { cam.position.set(x, Math.sin(UP) * d, z + Math.cos(UP) * d); cam.lookAt(x, 0, z); cam.updateMatrixWorld() }, screen = (x, y, z) => { v.set(x, y, z).project(cam); return [(v.x + 1) / 2 * vw, (1 - v.y) / 2 * vh] };
  function fit(area, w, h) {
    vw = w; vh = h; ren.setPixelRatio(sharp()); ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    const [top, low, half] = box3, pts = [[-half, 0, top], [half, 0, top], [-half, 0, low], [half, 0, low], [-half, 0, 4], [half, 0, 4]]; let d = 90, x = 0, z = (top + low) / 2;
    for (let k = 0; k < 18; k++) { place(d, x, z); const l = pts.map(p => screen(...p)), a = Math.min(...l.map(p => p[0])), b = Math.max(...l.map(p => p[0])), t = Math.min(...l.map(p => p[1])), u = Math.max(...l.map(p => p[1])), px = vh / (2 * d * Math.tan(10 * Math.PI / 180)); x += ((a + b) / 2 - area.x - area.w / 2) / px; z += ((t + u) / 2 - area.y - area.h / 2) / px / Math.sin(UP); d *= Math.max((b - a) / (area.w + 12), (u - t) / area.h) } place(d, x, z);
    // the shadow picture: seen from the sun, its rows along the board's (edges between rows look like stairs), and just big enough for every corner of it with all that stands on it
    const k = sun.shadow.camera, mid = (top + low) / 2; sun.position.set(-13, 34, mid - 12); sun.target.position.set(0, 0, mid); k.up.set(1, 0, 0).cross(v.copy(sun.target.position).sub(sun.position)); k.position.copy(sun.position); k.lookAt(sun.target.position); k.updateMatrixWorld();
    const seen = [-half, half].flatMap(x => [top, low].flatMap(z => [-1.2, 3].map(y => new T.Vector3(x, y, z).applyMatrix4(k.matrixWorldInverse)))), of = c => seen.map(p => p[c]); k.left = Math.min(...of('x')) - .5; k.right = Math.max(...of('x')) + .5; k.bottom = Math.min(...of('y')) - .5; k.top = Math.max(...of('y')) + .5; k.near = 5; k.far = 70; k.updateProjectionMatrix(); moved = true; cam.far = d + 120; cam.near = Math.max(1, d - 40); cam.updateProjectionMatrix();
  }
  const ray = (x, y, h = .6) => { v.set(x / vw * 2 - 1, 1 - y / vh * 2, .5).unproject(cam).sub(cam.position); const k = (h - cam.position.y) / v.y; return [cam.position.x + v.x * k, cam.position.z + v.z * k] }; // the point on the board under a finger
  const render = () => { if (after) tryOne(); if (sun.castShadow && moved) ren.shadowMap.needsUpdate = true; moved = false; ren.render(scene, cam) };
  const shadows = on => { ren.shadowMap.enabled = sun.castShadow = on }, simple = () => { if (light) return false; light = true; change(() => shadows(false), () => shadows(true)); return true }; // without shadows, for very slow phones
  const restore = () => { if (!cube) own(); moved = true }; // after the browser took the graphics away and gave them back
  // Everything that takes long is prepared before the first picture, next to the rest of the page: the light, and the programs of the graphics chip for all materials
  const prepare = async () => { await shine(); build({c: 3, r: 1, level: 0, blocks: [], chutes: []}); begin(); label('?', 0, 0, 0, 1); end(); await ren.compileAsync(scene, cam) };
  return {prepare: () => Promise.race([prepare().catch(() => {}), new Promise(ok => setTimeout(ok, 4000))]), pixels, plain, state, recall, restore, build, fit, put, begin, end, label, burst, sparks, cellAt, turnOf, turned, screen, ray, render, simple, dark, hole, live, Quaternion: T.Quaternion, Vector3: T.Vector3, forget() { for (const k in texts) { texts[k].map.dispose(); delete texts[k] } }};
}
