// A much cheaper light than three's own that looks almost the same: on an older iPad three's light took most of the time. The camera always looks down at the same angle and the lights never move, so how a
// surface shines depends only on where it faces. make-light.mjs has drawn that beforehand with three's own materials: GLOSS (what shines, one square
// per roughness) and AMBIENT (light from sky and room on a matt surface). Per pixel one look into that picture and the shadow are left; the rest is
// worked out per corner. three's own material takes four looks into the surroundings and the full formula for each pixel instead.
export const ROUGH = [.25, .47, .77, 1], SIZE = 48, GLOW = .55, SUN = {color: '#fff3df', power: 2.35, from: [-5, 13, 3.5], up: .97}, SKYLIGHT = ['#eef4ff', '#c9b8d8', 1.15]; // the lights of scene.js; up: how steep the camera looks down

const VERTEX = `
#include <common>
#include <shadowmap_pars_vertex>
#include <clipping_planes_pars_vertex>
uniform vec3 diffuse, sunFrom, sunColor, ambient[9]; uniform float row;
varying mediump vec3 vBase, vSunny; varying mediump vec2 vGloss;
void main() {
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  #include <worldpos_vertex>
  #include <shadowmap_vertex>
  #include <clipping_planes_vertex>
  vec3 n = normalize(transformedNormal), w = inverseTransformDirection(n, viewMatrix), eye = normalize(-mvPosition.xyz), c = diffuse;
  #ifdef USE_COLOR
    c *= color;
  #endif
  #ifdef USE_INSTANCING_COLOR
    c *= instanceColor;
  #endif
  vBase = c * (ambient[0] + ambient[1] * w.x + ambient[2] * w.y + ambient[3] * w.z + ambient[4] * w.x * w.y + ambient[5] * w.y * w.z + ambient[6] * w.x * w.z + ambient[7] * (w.x * w.x - w.y * w.y) + ambient[8] * (3. * w.z * w.z - 1.));
  vSunny = c * sunColor * max(0., dot(w, sunFrom));
  vec2 h = normalize(2. * max(.25, dot(n, eye)) * n - eye + vec3(0., 0., 1.)).xy; // the direction that shines like this one, seen from straight ahead
  vGloss = vec2((h.x * ${(.5 - 1 / SIZE).toFixed(4)} + .5 + row) / ${ROUGH.length}., h.y * ${(.5 - 1 / SIZE).toFixed(4)} + .5);
}`;
const FRAGMENT = `
#include <common>
#include <packing>
uniform bool receiveShadow; uniform mediump sampler2D gloss; uniform mediump vec2 most; uniform mediump vec3 sunTint; uniform float opacity;
varying mediump vec3 vBase, vSunny; varying mediump vec2 vGloss;
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
  vec4 diffuseColor = vec4(1., 1., 1., opacity);
  #include <clipping_planes_fragment>
  mediump vec4 g = texture2D(gloss, vGloss); g *= g; mediump float shadow = getShadowMask();
  gl_FragColor = vec4(vBase + g.rgb * most.x + (vSunny + g.a * most.y * sunTint) * shadow, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// T: three, L: light.js. Returns lean(material)
export function createLean(T, L) {
  const S = SIZE, R = ROUGH.length, raw = Uint8Array.from(atob(L.GLOSS), c => c.charCodeAt(0)), data = new Uint8Array(raw.length); // the squares go side by side
  for (let r = 0; r < R; r++) for (let y = 0; y < S; y++) data.set(raw.subarray((r * S + y) * S * 4, (r * S + y + 1) * S * 4), (y * R + r) * S * 4);
  const gloss = Object.assign(new T.DataTexture(data, S * R, S), {magFilter: T.LinearFilter, minFilter: T.LinearFilter, needsUpdate: true}), c = new T.Color(SUN.color);
  const shared = {gloss: {value: gloss}, most: {value: new T.Vector2(...L.MOST)}, sunFrom: {value: new T.Vector3(...SUN.from).normalize()}, sunColor: {value: c.clone().multiplyScalar(SUN.power / Math.PI)}, sunTint: {value: c.clone().multiplyScalar(1 / c.r)}};
  return m => {
    if (!m.isMeshStandardMaterial || m.lean) return; m.lean = true;
    const row = ROUGH.reduce((b, r, i) => Math.abs(r - m.roughness) < Math.abs(ROUGH[b] - m.roughness) ? i : b, 0);
    m.onBeforeCompile = s => { s.vertexShader = VERTEX; s.fragmentShader = FRAGMENT; Object.assign(s.uniforms, shared, {row: {value: row}, ambient: {value: L.AMBIENT[row].map(q => new T.Vector3(...q))}}) }; m.customProgramCacheKey = () => 'lean';
  };
}
