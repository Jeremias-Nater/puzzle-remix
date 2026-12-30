// A small WebGL 2 renderer: the ground with real holes in it, everything else as instanced meshes with flat shadows.
import {KINDS,KIND,mesh} from './things.js';
// How big a thing may be on the screen for each version of its mesh, in pixels from the middle to the edge. Every version has only the corners that can be seen at
// that size; what is bigger gets the first one too.
const FINE=[200,90,60,40,28,19,13,9];
const fine=r=>{let v=FINE.length-1;while(v&&FINE[v]<r)v--;return v};
const F=10; // numbers per instance: position, size, turn (quaternion), gold, glow
// Shaders without "discard" let the graphics chips of phones and tablets skip whatever is hidden. So shadows have a shader of their own, and only
// a small square around the hole is cut out; the rest of the ground is drawn around it.
const VS=`#version 300 es
layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec3 c;
layout(location=3) in vec4 a;layout(location=4) in vec4 q;layout(location=5) in vec2 m;
uniform mat4 M;out vec3 P;out mediump vec3 N,C;out mediump vec2 X;
vec3 turn(vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){P=turn(p)*a.w+a.xyz;N=turn(n);X=m;C=c*c;C=mix(C,vec3(1.,.62,.06)*(.55+.6*dot(C,vec3(.4))),m.x);gl_Position=M*vec4(P,1);}`;
const FS=`#version 300 es
precision mediump float;in highp vec3 P;in vec3 N,C;in vec2 X;uniform highp float depth,night,V;uniform highp vec4 H;uniform highp vec3 eye;out vec4 o;
void main(){
  const vec3 l=vec3(-.415142,.784157,.461268);vec3 n=normalize(N);highp vec3 e=normalize(eye-P);vec3 v=e;float d=dot(n,l)*.5+.5;
  vec3 c=C*(mix(vec3(.36,.33,.52),vec3(1.12,1.06,.96),d*d)+vec3(.1,.13,.16)*max(n.y,0.));
  float r=1.-max(dot(n,v),0.);c+=pow(max(dot(reflect(-l,n),v),0.),24.)*(.12+.5*X.x)+r*r*r*.1;
  c=sqrt(c);if(night>0.)c*=mix(vec3(1),mix(vec3(1.08,1.,.9),vec3(.13,.13,.3),smoothstep(2.2,5.6,distance(P.xz,H.xy)/V)),night*(1.-min(1.,X.y*1.5)));c+=X.y*vec3(.3,.26,.12);
  if(P.y<0.)c*=mix(1.,.1,clamp(-P.y/depth,0.,1.));o=vec4(c,1);}`;
const SV=`#version 300 es
layout(location=0) in vec3 p;layout(location=3) in vec4 a;layout(location=4) in vec4 q;uniform mat4 M;
void main(){vec3 w=p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);w=w*a.w+a.xyz;w.xz+=vec2(.38,-.3)*max(w.y,0.);gl_Position=M*vec4(w.x,0,w.z,1);}`;
const SF=`#version 300 es
precision mediump float;out vec4 o;void main(){o=vec4(.05,.03,.12,.26);}`; // the shadow
// the ground is a net of 4 x 4 corners: the middle field is the square around the hole
const GV=`#version 300 es
layout(location=0) in vec3 p;uniform mat4 M;uniform vec4 X,Z;out highp vec2 P;invariant gl_Position;void main(){P=vec2(X[int(p.x)],Z[int(p.z)]);gl_Position=M*vec4(P.x,0,P.y,1);}`;
const RIM=`float a=fract(atan(v.x,-v.y)/6.28318);vec3 rc=T;if(rainbow>0.)rc=.6+.4*cos(6.28318*(a*2.-time*.8+vec3(0.,.33,.67)));rc=mix(vec3(.16,.1,.26),rc,step(a,done));`;
const GF=(pat,near)=>`#version 300 es
precision highp float;in vec2 P;uniform vec4 H;uniform vec3 A,B,O,T;uniform vec4 E;uniform vec3 K;uniform float V,done,time,night,rainbow;uniform vec2 wave;out vec4 o;const float pat=${pat.toFixed(1)};
float h2(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float st(float x){float w=fwidth(x)+1e-4,f=abs(fract(x)-.5)*2.;return clamp((f-.5)/w*.5+.5,0.,1.);}
float ln(float x,float w){float f=.5-abs(fract(x)-.5);return 1.-smoothstep(w,w+fwidth(x)*1.5,f);}
float pt(vec2 p){
  if(pat<.5)return vn(p*.7)*.8;
  if(pat<1.5){float a=st(p.x*.5),b=st(p.y*.5);return a*(1.-b)+b*(1.-a);}
  if(pat<2.5)return st(p.x*.5)*.5+st(p.y*.5)*.5;
  if(pat<3.5){float r=floor(p.y);return max(h2(vec2(r,floor(p.x*.22+r*.37)))*.8,ln(p.y,.03)*1.5);}
  if(pat<4.5){float b=vn(p*.6);vec2 c=floor(p*1.1),f=fract(p*1.1)-.5-(vec2(h2(c),h2(c+7.))-.5)*.6;return smoothstep(.35,.65,b)*.75+(h2(c+3.)>.6?1.-smoothstep(.05,.09,length(f*vec2(2.2,1))):0.);}
  if(pat<5.5)return smoothstep(-.4,.9,sin(p.y*2.4+sin(p.x*.9)*1.3+vn(p*.5)*3.));
  if(pat<6.5){vec2 c=floor(p),f=fract(p)-.2-vec2(h2(c),h2(c+9.))*.6;return vn(p*.4)+(h2(c+4.)>.62?3.*(1.-smoothstep(.02,.06,length(f))):0.);}
  if(pat<7.5)return max(ln(p.x*.16,.075),ln(p.y*.16,.075));
  if(pat>8.5)return st(p.x*.3)*.8+ln(p.x*.15,.012);
  vec2 f=fract(p*.6)-.5;return 1.-smoothstep(.24,.26,length(f));}
void main(){
  vec2 q=P+917.;float g=K.z<=0.?pt(q*K.x):K.z>=1.?pt(q*K.y):mix(pt(q*K.x),pt(q*K.y),K.z);vec3 c=mix(A,B,g); // two sizes of the pattern only while one turns into the other
  vec2 e=abs(P)-E.xy+E.z;float d=length(max(e,0.))+min(max(e.x,e.y),0.)-E.z;
  if(d>0.){c=O*(1.-.13*exp(-d/V*1.2))*(.97+.05*sin((P.x+P.y)/V*1.3+time));if(d<V*.28)c=mix(A,vec3(1),.55);}else c*=1.-.1*smoothstep(-V*1.2,0.,d);
  if(night>0.)c*=mix(vec3(1),mix(vec3(1.08,1.,.9),vec3(.13,.13,.3),smoothstep(2.2,5.6,distance(P,H.xy)/V)),night);
  vec2 v=P-H.xy;float r=length(v)/H.z;
  ${near?'float w=fwidth(r);if(r<1.)discard;':''}
  c*=1.-.28*exp(-(r-1.)*7.);
  if(wave.y>0.)c=mix(c,vec3(1),wave.y*(1.-smoothstep(0.,.35,abs(r-wave.x)/max(1.,wave.x*.35))));
  ${near?RIM+'c=mix(c,rc,1.-smoothstep(1.11-w,1.11+w,r));':''}
  o=vec4(c,1);}`;
const OF=`#version 300 es
precision highp float;in vec2 P;uniform vec4 H;uniform vec3 T;uniform float done,time,rainbow;out vec4 o;
void main(){vec2 v=P-H.xy;float r=length(v)/H.z,w=fwidth(r);if(r<1.||1.-smoothstep(1.11-w,1.11+w,r)<.5)discard;${RIM}o=vec4(rc,.4);}`;
const WV=`#version 300 es
layout(location=0) in vec3 p;uniform mat4 M;uniform vec4 at;out float y;out vec3 n;void main(){y=p.y;n=p;gl_Position=M*vec4(at.x+p.x*at.z,p.y*at.z*2.6,at.y+p.z*at.z,1);}`;
const WF=`#version 300 es
precision highp float;in float y;in vec3 n;uniform vec3 tint;out vec4 o;void main(){float t=clamp(-y,0.,1.);o=vec4(mix(tint*.62+.04,vec3(.035,.02,.07),smoothstep(0.,.62,t))*(.8+.2*n.x),1);}`;
const seen={},rgb=h=>seen[h]??=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);

export function renderer(cv){
  const g=cv.getContext('webgl2',{antialias:true,alpha:false,stencil:true,powerPreference:'high-performance'});if(!g)return null;
  const L=KINDS.length;let progs,bufs,meshes,data=new Float32Array(F*900);
  const prog=(v,f)=>{const p=g.createProgram();for(const [t,s] of [[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS)&&!g.isContextLost())console.error(g.getShaderInfoLog(x));g.attachShader(p,x)}
    g.linkProgram(p);const u={};for(let i=0,n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS)||0;i<n;i++){const {name}=g.getActiveUniform(p,i);u[name.replace('[0]','')]=g.getUniformLocation(p,name)}return{p,u}};
  function init(){
    progs={thing:prog(VS,FS),shadow:prog(SV,SF),over:prog(GV,OF),wall:prog(WV,WF)};meshes=[];bufs={inst:g.createBuffer()};
    const flat=(pts)=>{const a=g.createVertexArray(),b=g.createBuffer();g.bindVertexArray(a);g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array(pts),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.FLOAT,false,0,0);return{a,n:pts.length/3}};
    const net=[];for(const [x,z] of [[1,1],[0,0],[1,0],[2,0],[0,1],[2,1],[0,2],[1,2],[2,2]])net.push(x,0,z,x,0,z+1,x+1,0,z,x+1,0,z,x,0,z+1,x+1,0,z+1);bufs.net=flat(net);
    const w=[];for(let i=0;i<48;i++){const a=i/48*2*Math.PI,b=(i+1)/48*2*Math.PI,x=Math.cos(a),z=Math.sin(a),X=Math.cos(b),Z=Math.sin(b);w.push(x,0,z,x,-1,z,X,0,Z,X,0,Z,x,-1,z,X,-1,Z,0,-1,0,X,-1,Z,x,-1,z)}bufs.wall=flat(w);
  }
  const ground=(pat,near)=>progs[pat+near]||=prog(GV,GF(pat,near));
  function getMesh(k){ // made when first needed
    if(meshes[k])return meshes[k];const m=mesh(KINDS[k%L],false,FINE[k/L|0]),a=g.createVertexArray(),I=outside(m);g.bindVertexArray(a);
    [m.P,m.N,m.C].forEach((d,i)=>{g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,d,g.STATIC_DRAW);g.enableVertexAttribArray(i);g.vertexAttribPointer(i,3,g.FLOAT,false,0,0)});
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ELEMENT_ARRAY_BUFFER,I,g.STATIC_DRAW);
    for(const i of [3,4,5]){g.enableVertexAttribArray(i);g.vertexAttribDivisor(i,1)}
    return meshes[k]={a,n:I.length,h:m.h,open:m.open};
  }
  // what is to be drawn, per kind: the numbers of the instances, how many, and the biggest size
  const some=()=>Array.from({length:L*FINE.length},()=>({d:null,n:0,big:0}));let lists=some(),runs=[],front=[];const later=some();
  const put=(l,x,y,z,s,a,b,c,d,gold,glow)=>{let o=l.n++*F,t=l.d;if(!t||o+F>t.length){t=new Float32Array(Math.max(F*8,o*2));if(l.d)t.set(l.d);l.d=t}if(s>l.big)l.big=s;t[o]=x;t[o+1]=y;t[o+2]=z;t[o+3]=s;t[o+4]=a;t[o+5]=b;t[o+6]=c;t[o+7]=d;t[o+8]=gold;t[o+9]=glow};
  // kind, then x, y, z, size, yaw, lean angle, lean direction, gold, glow; it tips over towards (sin dir, cos dir)
  const add=(kind,x,y,z,s,yaw,lean,dir,gold,glow)=>{const cy=Math.cos(yaw/2),sy=Math.sin(yaw/2),c=Math.cos(lean/2),e=Math.sin(lean/2),ax=e&&Math.cos(dir)*e,az=e&&-Math.sin(dir)*e;put(lists[kind],x,y,z,s,ax*cy-az*sy,c*sy,az*cy+ax*sy,c*cy,gold,glow)};
  // a thing in the hole: with its turn as a quaternion, and drawn after the rim that shines through, so that no line crosses it
  const tip=(kind,x,y,z,s,qx,qy,qz,qw,glow=0)=>put(later[kind],x,y,z,s,qx,qy,qz,qw,0,glow);
  function upload(){
    let n=0;for(const l of lists)n+=l.n;for(const l of later)n+=l.n;if(n*F>data.length)data=new Float32Array(n*F*1.5|0);
    let i=0;const take=ls=>{const r=[];ls.forEach((l,k)=>{if(!l.n)return;r.push([k,i,l.n,l.big]);data.set(l.d.subarray(0,l.n*F),i*F);i+=l.n;l.n=l.big=0});return r};runs=take(lists);front=take(later);
    g.bindBuffer(g.ARRAY_BUFFER,bufs.inst);g.bufferData(g.ARRAY_BUFFER,data.subarray(0,i*F),g.DYNAMIC_DRAW);
  }
  function batch(list,px=0){ // px: for shadows, half as fine as things of that size
    for(const [k,at,n,big] of list){const m=getMesh(px?Math.max(k,k%L+fine(big*px*.5)*L):k);if(m.open)g.disable(g.CULL_FACE);else g.enable(g.CULL_FACE);g.bindVertexArray(m.a);g.bindBuffer(g.ARRAY_BUFFER,bufs.inst);const o=at*F*4;
      g.vertexAttribPointer(3,4,g.FLOAT,false,F*4,o);g.vertexAttribPointer(4,4,g.FLOAT,false,F*4,o+16);g.vertexAttribPointer(5,2,g.FLOAT,false,F*4,o+32);
      g.drawElementsInstanced(g.TRIANGLES,m.n,g.UNSIGNED_SHORT,0,n)}
  }
  function things(M,eye,H,depth,night,V,list){const {p,u}=progs.thing;g.useProgram(p);g.uniformMatrix4fv(u.M,false,M);g.uniform1f(u.depth,depth);g.uniform1f(u.night,night);g.uniform1f(u.V,V);g.uniform3fv(u.eye,eye);g.uniform4fv(u.H,H);batch(list)}
  init();cv.addEventListener('webglcontextlost',e=>e.preventDefault());cv.addEventListener('webglcontextrestored',init);
  return{
    add,tip,of:(kind,r)=>kind+fine(r)*L, // a kind in the version for a thing that is r pixels big
    ready:(kinds,pat)=>{for(const n of [0,1])ground(pat,n);const l=kinds.flatMap(k=>FINE.map((_,v)=>k+v*L)).filter(k=>!meshes[k]);return()=>{if(l.length)getMesh(l.pop())}}, // the answer makes one mesh per call, so that none has to be made while playing
    // s: {M, eye, at:[x,z], V, px (pixels per unit), hole:{x,z,R,color,inside}, done, arena, ground, time, night, rainbow, wave:[radius, strength]}
    draw(s){
      if(g.isContextLost())return;
      const {M,hole:h}=s,H=[h.x,h.z,h.R,0],O=rgb(s.ground[3]),pat=s.ground[0],far=s.V*60,near=h.R*1.3,depth=h.R*2.4;
      g.viewport(0,0,cv.width,cv.height);g.clearColor(...O,1);g.clearStencil(0);g.depthMask(true);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT|g.STENCIL_BUFFER_BIT);
      g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.enable(g.CULL_FACE);g.disable(g.BLEND);upload();
      // things first, so that the ground is only worked out where it can be seen. The stencil keeps the places that get no shadow: 1 = a thing or the hole
      g.enable(g.STENCIL_TEST);g.stencilOp(g.KEEP,g.KEEP,g.REPLACE);g.stencilFunc(g.ALWAYS,1,255);
      things(M,s.eye,H,depth,s.night,s.V,runs);g.disable(g.CULL_FACE);
      {const {p,u}=progs.wall;g.useProgram(p);g.uniformMatrix4fv(u.M,false,M);g.bindVertexArray(bufs.wall.a);g.uniform4f(u.at,h.x,h.z,h.R,1);g.uniform3fv(u.tint,rgb(h.inside||h.color));g.drawArrays(g.TRIANGLES,0,bufs.wall.n)}
      g.stencilFunc(g.ALWAYS,0,255);
      const f=Math.log2(s.V)+.4,k=Math.floor(f),t=Math.max(0,Math.min(1,(f-k-.25)*2)),K=[2**-k,2**-(k+1),t*t*(3-2*t)],land=({p,u},at,n)=>{g.useProgram(p);g.uniformMatrix4fv(u.M,false,M);
        g.uniform4f(u.X,s.at[0]-far,h.x-near,h.x+near,s.at[0]+far);g.uniform4f(u.Z,s.at[1]-far,h.z-near,h.z+near,s.at[1]+far);g.uniform4fv(u.H,H);g.uniform3fv(u.T,rgb(h.color));g.uniform3fv(u.A,rgb(s.ground[1]));g.uniform3fv(u.B,rgb(s.ground[2]));g.uniform3fv(u.O,O);g.uniform3fv(u.K,K);
        g.uniform4f(u.E,s.arena.hw,s.arena.hh,s.arena.c,0);g.uniform1f(u.V,s.V);g.uniform1f(u.done,s.done);g.uniform1f(u.time,s.time);g.uniform1f(u.night,s.night);g.uniform1f(u.rainbow,s.rainbow);g.uniform2f(u.wave,...s.wave);g.bindVertexArray(bufs.net.a);g.drawArrays(g.TRIANGLES,at,n)};
      land(ground(pat,0),6,48);land(ground(pat,1),0,6);
      g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);g.stencilFunc(g.EQUAL,0,255);g.stencilOp(g.KEEP,g.KEEP,g.INCR);g.disable(g.DEPTH_TEST);
      g.useProgram(progs.shadow.p);g.uniformMatrix4fv(progs.shadow.u.M,false,M);g.enable(g.CULL_FACE);batch(runs,s.px);batch(front,s.px);g.disable(g.CULL_FACE);g.disable(g.STENCIL_TEST);g.enable(g.DEPTH_TEST);
      g.depthMask(false);g.depthFunc(g.GREATER);land(progs.over,0,6);g.depthFunc(g.LEQUAL);g.depthMask(true);g.disable(g.BLEND); // the rim shines through what stands in front of it
      if(front.length){g.enable(g.CULL_FACE);things(M,s.eye,H,depth,s.night,s.V,front)}
      g.invalidateFramebuffer(g.FRAMEBUFFER,[g.DEPTH,g.STENCIL]);
    },
    picture(name,gold=0,size=112){ // a small picture of one thing, for the buttons and goals
      const S=size*2,fb=g.createFramebuffer(),t=g.createRenderbuffer(),d=g.createRenderbuffer();g.bindFramebuffer(g.FRAMEBUFFER,fb);
      g.bindRenderbuffer(g.RENDERBUFFER,t);g.renderbufferStorage(g.RENDERBUFFER,g.RGBA8,S,S);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.RENDERBUFFER,t);
      g.bindRenderbuffer(g.RENDERBUFFER,d);g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT16,S,S);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,d);
      const k=KIND[name],h=getMesh(k).h,r=Math.max(1,h*.56),D=r*5.2,eye=[0,h/2+D*.42,D];
      g.viewport(0,0,S,S);g.clearColor(0,0,0,0);g.clearDepth(1);g.enable(g.DEPTH_TEST);g.depthMask(true);g.disable(g.BLEND);g.disable(g.STENCIL_TEST);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
      const keep=lists;lists=some();add(k,0,0,0,1,.5,0,0,gold,0);const [d1]=[lists[k].d.slice(0,F)];lists=keep;g.enable(g.CULL_FACE);g.bindBuffer(g.ARRAY_BUFFER,bufs.inst);g.bufferData(g.ARRAY_BUFFER,d1,g.DYNAMIC_DRAW);things(view(eye,[0,h/2,0],.41,1),eye,[0,0,1,0],1,0,1,[[k,0,1,1]]);
      const px=new Uint8Array(S*S*4);g.readPixels(0,0,S,S,g.RGBA,g.UNSIGNED_BYTE,px);g.bindFramebuffer(g.FRAMEBUFFER,null);g.deleteFramebuffer(fb);g.deleteRenderbuffer(t);g.deleteRenderbuffer(d);
      const a=document.createElement('canvas');a.width=a.height=S;const im=new ImageData(S,S);for(let y=0;y<S;y++)im.data.set(px.subarray((S-1-y)*S*4,(S-y)*S*4),y*S*4);a.getContext('2d').putImageData(im,0,0);
      const b=document.createElement('canvas');b.width=b.height=size;const c=b.getContext('2d');c.imageSmoothingQuality='high';
      // as big as fits, with a light edge so that dark things show on the dark panels
      let x0=S,y0=S,x1=0,y1=0;for(let y=0;y<S;y++)for(let x=0;x<S;x++)if(im.data[(y*S+x)*4+3]>40){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
      const q=Math.max(x1-x0,y1-y0,8)*1.14,m=size/q;c.shadowColor='rgba(255,255,255,.6)';c.shadowBlur=size*.035;c.drawImage(a,x0,y0,x1-x0+1,y1-y0+1,(size-(x1-x0+1)*m)/2,(size-(y1-y0+1)*m)/2,(x1-x0+1)*m,(y1-y0+1)*m);return b.toDataURL();
    },
  };
}
// the triangles with their outer side to the front, and without those that have no area (at the tips of balls and cones)
function outside({P,N,I}){
  const out=[];for(let i=0;i<I.length;i+=3){const [a,b,c]=[I[i]*3,I[i+1]*3,I[i+2]*3],x=P[b]-P[a],y=P[b+1]-P[a+1],z=P[b+2]-P[a+2],X=P[c]-P[a],Y=P[c+1]-P[a+1],Z=P[c+2]-P[a+2],p=y*Z-z*Y,q=z*X-x*Z,r=x*Y-y*X;if(p*p+q*q+r*r<1e-14)continue;
    const d=p*(N[a]+N[b]+N[c])+q*(N[a+1]+N[b+1]+N[c+1])+r*(N[a+2]+N[b+2]+N[c+2]);out.push(I[i],I[d<0?i+2:i+1],I[d<0?i+1:i+2])}
  return new Uint16Array(out);
}
// projection times view
export function view(eye,at,fov,aspect){
  let z=eye.map((v,i)=>v-at[i]),l=Math.hypot(...z);z=z.map(v=>v/l);const near=l*.12,far=l*6;
  let x=[z[2],0,-z[0]];l=Math.hypot(...x);x=x.map(v=>v/l);const y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];
  const f=1/Math.tan(fov/2),dot=a=>-(a[0]*eye[0]+a[1]*eye[1]+a[2]*eye[2]),tx=dot(x),ty=dot(y),tz=dot(z),a=(far+near)/(near-far),b=2*far*near/(near-far),q=f/aspect;
  return new Float32Array([x[0]*q,y[0]*f,z[0]*a,-z[0],x[1]*q,y[1]*f,z[1]*a,-z[1],x[2]*q,y[2]*f,z[2]*a,-z[2],tx*q,ty*f,tz*a+b,-tz]);
}
