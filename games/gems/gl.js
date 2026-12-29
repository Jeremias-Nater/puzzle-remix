// Draws pictures out of one sheet, all in one go. Every picture can turn, take a colour, shine (add = 1: only adds light), flash white, and have a gleam run over it
const VS = `attribute vec2 p,u;attribute vec4 c;attribute vec4 e;uniform vec2 r;varying vec2 v;varying vec4 k,f;void main(){v=u;k=c;f=e;gl_Position=vec4(p.x*r.x-1.,1.-p.y*r.y,0.,1.);}`;
// e: add, flash, gleam (place on the diagonal), how strong the gleam is
const FS = `precision mediump float;uniform sampler2D t;varying vec2 v;varying vec4 k,f;void main(){vec4 q=texture2D(t,v);vec4 o=vec4(q.rgb*k.rgb,q.a)*k.a;o.rgb+=(q.a*k.a-o.rgb)*f.y;float g=f.w*exp(-f.z*f.z*26.);o.rgb+=o.rgb*g*1.6+q.a*k.a*g*.28;o.a*=1.-f.x;gl_FragColor=o;}`;
export function painter(canvas) {
  const MAX = 3000, F = 12; let gl, prog, buf, idx, sheet, back, res, n = 0, W = 1, H = 1; const data = new Float32Array(MAX * 4 * F);
  function setup() {
    gl = canvas.getContext('webgl', {alpha: false, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance'}); if (!gl) return false; const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); ['p', 'u', 'c', 'e'].forEach((a, i) => gl.bindAttribLocation(prog, i, a)); gl.linkProgram(prog); gl.useProgram(prog); res = gl.getUniformLocation(prog, 'r');
    buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); [[2, 0], [2, 2], [4, 4], [4, 8]].forEach(([s, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, F * 4, o * 4) });
    const q = new Uint16Array(MAX * 6); for (let i = 0; i < MAX; i++) q.set([0, 1, 2, 2, 1, 3].map(k => k + i * 4), i * 6); idx = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, q, gl.STATIC_DRAW); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); sheet = back = null; return true;
  }
  const texture = (old, pic, mip) => { if (old) gl.deleteTexture(old); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t };
  function flush(t) { if (!n) return; gl.bindTexture(gl.TEXTURE_2D, t); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, n * 4 * F)); gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, 0); n = 0 }
  let ox = 0, oy = 0;
  function quad(u0, v0, u1, v1, x, y, w, h, rot, r, g, b, a, add, flash, gleam, power) {
    if (n >= MAX) flush(sheet); const c = rot ? Math.cos(rot) : 1, s = rot ? Math.sin(rot) : 0, hw = w / 2, hh = h / 2; let o = n * 4 * F;
    for (let k = 0; k < 4; k++) { const dx = k & 1 ? hw : -hw, dy = k & 2 ? hh : -hh; data[o] = x + dx * c - dy * s + ox; data[o + 1] = y + dx * s + dy * c + oy; data[o + 2] = k & 1 ? u1 : u0; data[o + 3] = k & 2 ? v1 : v0; data[o + 4] = r; data[o + 5] = g; data[o + 6] = b; data[o + 7] = a; data[o + 8] = add; data[o + 9] = flash; data[o + 10] = (k & 1 ? .5 : -.5) + (k & 2 ? .35 : -.35) - gleam; data[o + 11] = power; o += F } n++;
  }
  if (!setup()) return null; canvas.addEventListener('webglcontextlost', e => e.preventDefault()); let fresh = false; canvas.addEventListener('webglcontextrestored', () => { setup(); fresh = true; canvas.dispatchEvent(new Event('contextrestored')) });
  return {
    quad, get lost() { const f = fresh; fresh = false; return f }, shift(x, y) { ox = x; oy = y }, sheet(pic) { sheet = texture(sheet, pic, true) }, back(pic) { back = texture(back, pic, false) },
    size(w, h, k) { W = w; H = h; canvas.width = Math.round(w * k); canvas.height = Math.round(h * k) },
    begin() { gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(res, 2 / W, 2 / H); n = 0; if (back) { gl.disable(gl.BLEND); const x = ox, y = oy; quad(0, 0, 1, 1, W / 2 - 0, H / 2, W, H, 0, 1, 1, 1, 1, 0, 0, 9, 0); ox = x; oy = y; flush(back); gl.enable(gl.BLEND) } else { gl.clearColor(.08, .04, .16, 1); gl.clear(gl.COLOR_BUFFER_BIT) } },
    end() { flush(sheet) },
  };
}
