// A small WebGL 2 renderer: instanced shapes, one light with soft shadows.
import {flat} from './flat.js';
export const PER = 12; // numbers per instance: x y z turn, width height depth tilt, r g b glow (glow below 0: fades into the ground)
const HEAD = `#version 300 es
precision highp float;
layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec4 c;layout(location=3) in vec4 A;layout(location=4) in vec4 B;layout(location=5) in vec4 T;
uniform mat4 M,S;uniform float hull;
vec3 turn(vec3 v){float s=sin(B.w),k=cos(B.w);v.yz=vec2(v.y*k-v.z*s,v.y*s+v.z*k);s=sin(A.w);k=cos(A.w);return vec3(v.x*k+v.z*s,v.y,v.z*k-v.x*s);}
`;
const VS = HEAD + `out vec3 N,P;out vec4 C,X,Q;void main(){vec3 w=turn(p*B.xyz)+A.xyz;N=turn(n/B.xyz)*(length(n)/max(length(n/B.xyz),1e-5));w+=normalize(N)*hull;P=w;C=c;X=T;Q=S*vec4(w+normalize(N)*.05,1);gl_Position=M*vec4(w,1);}`;
const FS = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 N,P;in vec4 C,X,Q;uniform sampler2DShadow Z;uniform vec3 eye,L,ground;uniform float move,flat_;uniform vec2 soft;out vec4 o;
float lit(){vec3 q=Q.xyz*.5+.5;if(any(lessThan(q,vec3(.001)))||any(greaterThan(q,vec3(.999))))return 1.; // outside the shadow map; its edge would stretch on for ever
  float s=0.;for(int i=0;i<4;i++)s+=texture(Z,vec3(q.xy+(vec2(i&1,i>>1)-.5)*soft,q.z-.0012));return s*.25;}
void main(){
  float sh=lit();if(flat_>.5){vec3 g=ground*(1.12-.34*smoothstep(3.,15.,length(P.xz*vec2(1.,.72)-vec2(0.,2.))));o=vec4(mix(g*vec3(.62,.62,.74),g,sh),1);return;}
  if(flat_<-.5){o=vec4(mix(X.rgb*.2,ground,X.a<0.?-X.a:0.),1);return;} // the outline
  vec3 c;float gloss=1.;
  if(C.a<0.){ // the belt with its arrows, one per unit
    float a=fract((C.x-move)*.8+abs(C.y)*.32),w=fwidth(C.x)*1.2+.01,ar=(smoothstep(.0,w,a)-smoothstep(.26,.26+w,a))*(1.-smoothstep(.55,.6,abs(C.y)));c=X.rgb*mix(.0,.1,ar)+ground*vec3(.98,.98,1.06);gloss=.25;
  }else c=mix(C.rgb,X.rgb,C.a);
  c*=c;vec3 n=normalize(N),v=normalize(eye-P),h=normalize(L+v);float ao=length(N),d=max(dot(n,L),0.)*sh;
  vec3 k=c*(vec3(.46,.48,.6)*(.62+.38*n.y)*ao+vec3(1.02,.97,.88)*d*mix(1.,ao,.4));
  k+=gloss*(pow(max(dot(n,h),0.),55.)*.42*sh+pow(1.-max(dot(n,v),0.),4.)*.10*ao);
  k=sqrt(k);k+=max(X.a,0.)*vec3(.34,.3,.16);if(X.a<0.)k=mix(k,ground,-X.a);o=vec4(k,1);
}`;
const link = (g, vs, fs) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS) && !g.isContextLost()) throw Error(g.getShaderInfoLog(x)); g.attachShader(p, x) } g.linkProgram(p); const u = {}; for (const n of ['M', 'S', 'Z', 'eye', 'L', 'ground', 'move', 'flat_', 'hull', 'soft']) u[n] = g.getUniformLocation(p, n); return {p, u} };
export const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[i * 4 + j] += a[k * 4 + j] * b[i * 4 + k]; return o };
const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function look(eye, to, up) { const z = norm(eye.map((x, i) => x - to[i])), x = norm(cross(up, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]) }
const LIGHT = norm([-.42, 1, .3]);
export function renderer(canvas) {
  const g = canvas.getContext('webgl2', {antialias: true, alpha: false, powerPreference: 'low-power'}); if (!g) return null;
  const main = link(g, VS, FS), dark = link(g, HEAD + 'void main(){gl_Position=S*vec4(turn(p*B.xyz)+A.xyz,1);}', '#version 300 es\nprecision lowp float;void main(){}'), shapes = {};
  const fb = g.createFramebuffer(), WIDE = 1472, HIGH = 2048; let tex = null, fine = 0, wide = 0, high = 0;
  const shadows = f => { // f: how fine, 1 is WIDE x HIGH
    if (f === fine) return; fine = f; wide = WIDE * f; high = HIGH * f; g.deleteTexture(tex); tex = g.createTexture(); g.bindTexture(g.TEXTURE_2D, tex); g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT16, wide, high);
    for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
    g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, tex, 0); g.drawBuffers([g.NONE]); g.readBuffer(g.NONE); g.bindFramebuffer(g.FRAMEBUFFER, null);
  };
  g.enable(g.DEPTH_TEST); g.enable(g.CULL_FACE);
  const set = (name, o) => { // o from meshes.js
    const v = (i, k) => o.v[i * 10 + k]; for (let t = 0; t < o.i.length; t += 3) { // every triangle faces the way its normals point
      const [a, b, c] = [o.i[t], o.i[t + 1], o.i[t + 2]], e = [0, 1, 2].map(k => v(b, k) - v(a, k)), f = [0, 1, 2].map(k => v(c, k) - v(a, k)), m = [0, 1, 2].map(k => v(a, k + 3) + v(b, k + 3) + v(c, k + 3)); if (dot(cross(e, f), m) < 0) { o.i[t + 1] = c; o.i[t + 2] = b }
    }
    const old = shapes[name]; if (old) { g.deleteBuffer(old.vb); g.deleteBuffer(old.ib); g.deleteBuffer(old.inst); g.deleteVertexArray(old.vao) }
    const s = shapes[name] = {vao: g.createVertexArray(), vb: g.createBuffer(), ib: g.createBuffer(), inst: g.createBuffer(), n: o.i.length, count: 0}; g.bindVertexArray(s.vao);
    g.bindBuffer(g.ARRAY_BUFFER, s.vb); g.bufferData(g.ARRAY_BUFFER, new Float32Array(o.v), g.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 4, 24]].forEach(([l, n, at]) => { g.enableVertexAttribArray(l); g.vertexAttribPointer(l, n, g.FLOAT, false, 40, at) });
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, s.ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(o.i), g.STATIC_DRAW);
    g.bindBuffer(g.ARRAY_BUFFER, s.inst); [3, 4, 5].forEach((l, k) => { g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 4, g.FLOAT, false, PER * 4, k * 16); g.vertexAttribDivisor(l, 1) }); g.bindVertexArray(null);
  };
  set('ground', {v: [[-1, -1], [-1, 1], [1, -1], [1, 1]].flatMap(([x, z]) => [x * 60, 0, z * 60, 0, 1, 0, 1, 1, 1, 0]), i: [0, 1, 2, 1, 3, 2]});
  // things: [shape, numbers of all its instances, casts a shadow ('only': is nothing but a shadow; 'line': is nothing but the pigs' outline)]
  function draw({things, view, eye, center, reach, ground, move, shade = 1}) {
    shadows(shade);
    for (const [name, data] of [...things, ['ground', [0, 0, 0, 0, 1, 1, 1, 0, 1, 1, 1, 0]]]) { const s = shapes[name]; s.count = data.length / PER; g.bindBuffer(g.ARRAY_BUFFER, s.inst); g.bufferData(g.ARRAY_BUFFER, new Float32Array(data), g.DYNAMIC_DRAW) }
    const lv = look(center.map((x, i) => x + LIGHT[i] * 30), center, [0, 0, -1]), across = reach * WIDE / HIGH, S = mul(new Float32Array([1 / across, 0, 0, 0, 0, 1 / reach, 0, 0, 0, 0, -1 / 30, 0, -.85 / across, 0, -1, 1]), lv);
    const all = (skip) => { for (const [name, , casts] of things) { const s = shapes[name]; if (!s.count || (skip ? !casts || casts === 'line' : casts === 'only' || casts === 'line')) continue; g.bindVertexArray(s.vao); g.drawElementsInstanced(g.TRIANGLES, s.n, g.UNSIGNED_SHORT, 0, s.count) } };
    g.bindFramebuffer(g.FRAMEBUFFER, fb); g.viewport(0, 0, wide, high); g.clear(g.DEPTH_BUFFER_BIT); g.useProgram(dark.p); g.uniformMatrix4fv(dark.u.S, false, S); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(1.5, 3); all(true); g.disable(g.POLYGON_OFFSET_FILL);
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, canvas.width, canvas.height); g.clearColor(...ground, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    const u = main.u; g.useProgram(main.p); g.uniformMatrix4fv(u.M, false, view); g.uniformMatrix4fv(u.S, false, S); g.uniform3fv(u.eye, eye); g.uniform3fv(u.L, LIGHT); g.uniform3fv(u.ground, ground); g.uniform1f(u.move, move); g.uniform1i(u.Z, 0); { const s = Math.max(1, 1.8 * shade); g.uniform2f(u.soft, s / wide, s / high) } g.bindTexture(g.TEXTURE_2D, tex);
    g.uniform1f(u.flat_, 0); all(false);
    g.uniform1f(u.flat_, -1); g.uniform1f(u.hull, .05); g.cullFace(g.FRONT); { const s = shapes.line; if (s.count) { g.bindVertexArray(s.vao); g.drawElementsInstanced(g.TRIANGLES, s.n, g.UNSIGNED_SHORT, 0, s.count) } } g.cullFace(g.BACK); g.uniform1f(u.hull, 0);
    g.uniform1f(u.flat_, 1); g.bindVertexArray(shapes.ground.vao); g.drawElementsInstanced(g.TRIANGLES, 6, g.UNSIGNED_SHORT, 0, 1); g.bindVertexArray(null); // last: most of it is hidden by then
  }
  return {set, draw, flat: flat(g)};
}
