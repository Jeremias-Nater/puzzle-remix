// What lies flat on top of the 3D picture: numbers, and the glow of the shots. Drawn into the same canvas, because a second canvas
// as big as the screen costs a tablet about as much as the whole game. Positions are in screen pixels.
const VS = `#version 300 es
precision highp float;
layout(location=0) in vec4 A;layout(location=1) in vec4 B;layout(location=2) in vec4 T;layout(location=3) in vec4 C;uniform vec2 size;out vec2 q,uv;out vec4 c;flat out vec4 b;
void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1),e=p*2.-1.,d=normalize(A.zw);q=e;b=B;c=C;uv=mix(T.xy,T.zw,p);
  vec2 w=A.xy+A.zw*e.x+vec2(-d.y,d.x)*B.x*e.y;gl_Position=vec4(w/size*vec2(2,-2)+vec2(-1,1),0,1);}`; // A: middle, half the width as an arrow. B: half the height, kind, length of the tail
const FS = `#version 300 es
precision highp float;in vec2 q,uv;in vec4 c;flat in vec4 b;uniform sampler2D Z;uniform float px;out vec4 o;
void main(){
  if(b.y<1.5){vec4 t=texture(Z,uv);float a=c.a*(b.y<.5?t.r:t.g);o=vec4(c.rgb*a,a);return;} // 0: the outline of a digit, 1: the digit
  if(b.y<2.5){float d=length(q);vec4 k=d<.35?mix(vec4(1,.984,.902,.8),vec4(1,.914,.627,.4),d/.35):mix(vec4(1,.914,.627,.4),vec4(1,.851,.502,0),min(1.,(d-.35)/.65));o=vec4(k.rgb*k.a,k.a);return;} // 2: a glow
  float x=q.x*(b.z*.5+b.x)+b.z*.5,t=b.z>0.?clamp(x/b.z,0.,1.):1.,d=length(vec2(x-t*b.z,q.y*b.x))-b.x+.5/px,a=mix(0.,.933,t)*clamp(.5-d*px,0.,1.);o=vec4(mix(vec3(1,.953,.753),vec3(1,.992,.941),t)*a,a); // 3: a tail
}`;
const SIGNS = '0123456789+/?', FONT = s => `700 ${s}px Fredoka, sans-serif`;
export function flat(g) {
  const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS) && !g.isContextLost()) throw Error(g.getShaderInfoLog(x)); g.attachShader(p, x) } g.linkProgram(p);
  const u = n => g.getUniformLocation(p, n), U = {size: u('size'), px: u('px'), Z: u('Z')}, vao = g.createVertexArray(), vb = g.createBuffer(); g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, vb);
  for (let l = 0; l < 4; l++) { g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 4, g.FLOAT, false, 64, l * 16); g.vertexAttribDivisor(l, 1) } g.bindVertexArray(null);
  let sheets = {}, sheet = null, out = [], shots = [], px = 1;
  function make(sizes) { // all signs in the sizes that are needed, one row each: outline in red, sign in green
    const c = document.createElement('canvas'), x = c.getContext('2d'), rows = []; let y = 0, wide = 0;
    for (const s of sizes) { x.font = FONT(s); const pad = Math.ceil(s * .16) + 1, high = Math.ceil(s * .75) * 2, row = {s, pad, high, y, at: {}}; let at = 0; for (const k of SIGNS) { const w = x.measureText(k).width, full = Math.ceil(w) + 2 * pad; row.at[k] = [at, w, full]; at += full + 1 } wide = Math.max(wide, at); y += high + 1; rows.push(row) }
    c.width = wide; c.height = y; x.fillRect(0, 0, wide, y); x.globalCompositeOperation = 'lighter'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = '#f00'; x.fillStyle = '#0f0';
    for (const r of rows) { x.font = FONT(r.s); x.lineWidth = r.s * .26; for (const k of SIGNS) { const [at, , full] = r.at[k], m = r.y + r.high / 2; x.save(); x.beginPath(); x.rect(at, r.y, full, r.high); x.clip(); x.strokeText(k, at + full / 2, m + r.s * .06); x.fillText(k, at + full / 2, m); x.restore() } }
    const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, c); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
    return {t, rows, w: wide, h: y};
  }
  return {
    fresh() { for (const k in sheets) g.deleteTexture(sheets[k].t); sheets = {} }, // the font has arrived
    begin(sizes, scale) { out = []; shots = []; px = scale; const s = [...new Set(sizes.map(x => Math.round(x * scale * 2) / 2))], key = s.join(' '); if (!sheets[key]) { if (Object.keys(sheets).length > 7) this.fresh(); sheets[key] = make(s) } sheet = sheets[key] },
    text(s, x, y, size, [r, b, l] = [1, 1, 1], a = 1, left = false, still = false) { // still: exactly on the screen's pixels, which is sharper
      s = String(s); const want = size * px, row = sheet.rows.reduce((p, q) => Math.abs(q.s - want) < Math.abs(p.s - want) ? q : p), f = Math.abs(row.s - want) < .6 ? 1 : want / row.s; let at = left ? 0 : -[...s].reduce((t, k) => t + row.at[k][1], 0) / 2, over = [];
      const snap = (v, half) => still ? Math.round(v * px - half) + half : v * px;
      for (const k of s) { const [sx, w, full] = row.at[k], X = snap(x + (at + w / 2) * f / px, full / 2) / px, Y = snap(y, 0) / px, q = [sx / sheet.w, row.y / sheet.h, (sx + full) / sheet.w, (row.y + row.high) / sheet.h], h = f / px / 2; at += w;
        out.push(X, Y, full * h, 0, row.high * h, 0, 0, 0, ...q, .165, .141, .251, a); over.push(X, Y, full * h, 0, row.high * h, 1, 0, 0, ...q, r, b, l, a) }
      out.push(...over);
    },
    shot(x, y, from, to, r) { // a tail that ends at x, y and a glow around it
      const l = Math.hypot(x - from, y - to), h = r * .4, k = l > .01 ? (l / 2 + h) / l : 0; shots.push((x + from) / 2, (y + to) / 2, k ? (x - from) * k : h, (y - to) * k, h, 3, k && l, 0, 0, 0, 0, 0, 0, 0, 0, 0); // just fired: only a dot
      shots.push(x, y, r, 0, r, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    },
    end(w, h) {
      const n = shots.length / 16; g.useProgram(p); g.uniform2f(U.size, w, h); g.uniform1f(U.px, px); g.uniform1i(U.Z, 0); g.bindTexture(g.TEXTURE_2D, sheet.t); g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, vb); g.bufferData(g.ARRAY_BUFFER, new Float32Array(shots.concat(out)), g.DYNAMIC_DRAW);
      g.disable(g.DEPTH_TEST); g.disable(g.CULL_FACE); g.enable(g.BLEND); 
      const draw = (from, count, a, b) => { if (!count) return; for (let l = 0; l < 4; l++) g.vertexAttribPointer(l, 4, g.FLOAT, false, 64, from * 64 + l * 16); g.blendFunc(a, b); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, count) };
      draw(0, n, g.ZERO, g.ONE_MINUS_SRC_ALPHA); draw(0, n, g.ONE, g.ONE); draw(n, out.length / 16, g.ONE, g.ONE_MINUS_SRC_ALPHA); // shots add up to a brighter light: first they cover what is behind them, then they shine
      g.disable(g.BLEND); g.enable(g.CULL_FACE); g.enable(g.DEPTH_TEST); g.bindVertexArray(null);
    },
  };
}
