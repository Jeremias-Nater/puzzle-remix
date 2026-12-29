// A small WebGL 2 renderer: the ground with real holes in it, everything else as instanced meshes with flat shadows.
import {KINDS,KIND,mesh} from './things.js';
const F=10; // numbers per instance: position, size, turn (quaternion), gold, glow
const VS=`#version 300 es
layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec3 c;
layout(location=3) in vec4 a;layout(location=4) in vec4 q;layout(location=5) in vec2 m;
uniform mat4 M;uniform float shadow;out vec3 N,C,P;out vec2 X;
vec3 turn(vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){vec3 w=turn(p)*a.w+a.xyz;N=turn(n);C=c;X=m;if(shadow>0.){w.xz+=vec2(.38,-.3)*max(w.y,0.);w.y=0.;}P=w;gl_Position=M*vec4(w,1);}`;
const FS=`#version 300 es
precision highp float;in vec3 N,C,P;in vec2 X;uniform float shadow,depth,night,V;uniform vec4 H[4];uniform vec3 eye;out vec4 o;
void main(){
  if(shadow>0.){for(int i=0;i<4;i++)if(H[i].z>0.&&distance(P.xz,H[i].xy)<H[i].z)discard;o=vec4(.05,.03,.12,.26);return;}
  vec3 n=normalize(N),l=normalize(vec3(-.45,.85,.5)),v=normalize(eye-P);float d=dot(n,l)*.5+.5;
  vec3 c=C*C;c=mix(c,vec3(1.,.62,.06)*(.55+.6*dot(c,vec3(.4))),X.x);
  c*=mix(vec3(.36,.33,.52),vec3(1.12,1.06,.96),d*d)+vec3(.1,.13,.16)*max(n.y,0.);
  c+=pow(max(dot(reflect(-l,n),v),0.),24.)*(.12+.5*X.x)+pow(1.-max(dot(n,v),0.),3.)*.1;
  c=sqrt(c);if(night>0.)c*=mix(vec3(1),mix(vec3(1.08,1.,.9),vec3(.13,.13,.3),smoothstep(2.2,5.6,distance(P.xz,H[0].xy)/V)),night*(1.-min(1.,X.y*1.5)));c+=X.y*vec3(.3,.26,.12);
  if(P.y<0.)c*=mix(1.,.1,clamp(-P.y/depth,0.,1.));o=vec4(c,1);}`;
const GV=`#version 300 es
layout(location=0) in vec3 p;uniform mat4 M;uniform vec4 at;out vec2 P;void main(){P=at.xy+p.xz*at.z;gl_Position=M*vec4(P.x,0,P.y,1);}`;
const GF=`#version 300 es
precision highp float;in vec2 P;uniform vec4 H[4];uniform vec3 A,B,O,T[4];uniform vec4 E;uniform float pat,V,done,time,over,night,rainbow,S[48];uniform vec2 wave;out vec4 o;
float shape(vec2 v){float a=fract(atan(v.y,v.x)/6.2831853)*48.;int i=int(a)%48;return mix(S[i],S[(i+1)%48],fract(a));}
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
  float s=log2(V)+.4,k=floor(s),f=smoothstep(.25,.75,s-k);vec2 q=P+917.;
  vec3 c=mix(A,B,mix(pt(q/exp2(k)),pt(q/exp2(k+1.)),f));
  vec2 e=abs(P)-E.xy+E.z;float d=length(max(e,0.))+min(max(e.x,e.y),0.)-E.z;
  if(d>0.){c=O*(1.-.13*exp(-d/V*1.2))*(.97+.05*sin((P.x+P.y)/V*1.3+time));if(d<V*.28)c=mix(A,vec3(1),.55);}else c*=1.-.1*smoothstep(-V*1.2,0.,d);
  if(night>0.)c*=mix(vec3(1),mix(vec3(1.08,1.,.9),vec3(.13,.13,.3),smoothstep(2.2,5.6,distance(P,H[0].xy)/V)),night);
  for(int i=0;i<4;i++){vec4 h=H[i];if(h.z<=0.)continue;vec2 v=P-h.xy;float r=length(v)/h.z,w=fwidth(r);if(i==0&&r<2.5)r/=shape(v);if(r<1.){if(over<.5)discard;continue;}
    c*=1.-.28*exp(-(r-1.)*7.);
    float ring=1.-smoothstep(1.11-w,1.11+w,r);vec3 rc=T[i];
    if(i==0){float a=fract(atan(v.x,-v.y)/6.28318);if(rainbow>0.)rc=.6+.4*cos(6.28318*(a*2.-time*.8+vec3(0.,.33,.67)));rc=mix(vec3(.16,.1,.26),rc,step(a,done));if(wave.y>0.)c=mix(c,vec3(1),wave.y*(1.-smoothstep(0.,.35,abs(r-wave.x)/max(1.,wave.x*.35))));}
    c=mix(c,rc,ring);if(over>.5){if(ring<.5)discard;o=vec4(rc,.4);return;}}
  if(over>.5)discard;
  o=vec4(c,1);}`;
const WV=`#version 300 es
layout(location=0) in vec3 p;uniform mat4 M;uniform vec4 at;uniform float S[48];out float y;out vec3 n;void main(){y=p.y;n=p;float k=at.w>0.?S[int(fract(atan(p.z,p.x)/6.2831853+1e-4)*48.)%48]:1.;gl_Position=M*vec4(at.x+p.x*at.z*k,p.y*at.z*2.6,at.y+p.z*at.z*k,1);}`;
const WF=`#version 300 es
precision highp float;in float y;in vec3 n;uniform vec3 tint;out vec4 o;void main(){float t=clamp(-y,0.,1.);o=vec4(mix(tint*.62+.04,vec3(.035,.02,.07),smoothstep(0.,.62,t))*(.8+.2*n.x),1);}`;
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);

export function renderer(cv){
  const g=cv.getContext('webgl2',{antialias:true,alpha:false,stencil:true,powerPreference:'high-performance'});if(!g)return null;
  let progs,bufs,meshes,data=new Float32Array(F*900);
  const prog=(v,f)=>{const p=g.createProgram();for(const [t,s] of [[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS)&&!g.isContextLost())console.error(g.getShaderInfoLog(x));g.attachShader(p,x)}
    g.linkProgram(p);const u={};for(let i=0,n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS)||0;i<n;i++){const {name}=g.getActiveUniform(p,i);u[name.replace('[0]','')]=g.getUniformLocation(p,name)}return{p,u}};
  function init(){
    progs={thing:prog(VS,FS),ground:prog(GV,GF),wall:prog(WV,WF)};meshes=[];bufs={inst:g.createBuffer()};
    const flat=(pts)=>{const a=g.createVertexArray(),b=g.createBuffer();g.bindVertexArray(a);g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array(pts),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.FLOAT,false,0,0);return{a,n:pts.length/3}};
    bufs.quad=flat([-1,0,-1,-1,0,1,1,0,-1,1,0,-1,-1,0,1,1,0,1]);
    const w=[];for(let i=0;i<48;i++){const a=i/48*2*Math.PI,b=(i+1)/48*2*Math.PI,x=Math.cos(a),z=Math.sin(a),X=Math.cos(b),Z=Math.sin(b);w.push(x,0,z,x,-1,z,X,0,Z,X,0,Z,x,-1,z,X,-1,Z,0,-1,0,X,-1,Z,x,-1,z)}bufs.wall=flat(w);
  }
  function getMesh(k){ // made when first needed
    if(meshes[k])return meshes[k];const m=mesh(KINDS[k%KINDS.length],k>=KINDS.length),a=g.createVertexArray();g.bindVertexArray(a);
    [m.P,m.N,m.C].forEach((d,i)=>{g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,d,g.STATIC_DRAW);g.enableVertexAttribArray(i);g.vertexAttribPointer(i,3,g.FLOAT,false,0,0)});
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ELEMENT_ARRAY_BUFFER,m.I,g.STATIC_DRAW);
    for(const i of [3,4,5]){g.enableVertexAttribArray(i);g.vertexAttribDivisor(i,1)}
    return meshes[k]={a,n:m.I.length,h:m.h};
  }
  const lists=[...KINDS,...KINDS].map(()=>[]);let runs=[],front=[];
  // kind (plus KINDS.length for the simple version), then x, y, z, size, yaw, lean angle, lean direction, gold, glow
  const add=(kind,...v)=>lists[kind].push(v),later=[...lists].map(()=>[]);
  // a thing in the hole: with its turn as a quaternion, and drawn after the rim that shines through, so that no line crosses it
  const tip=(kind,x,y,z,s,qx,qy,qz,qw,glow=0)=>later[kind].push([x,y,z,s,qx,qy,qz,qw,glow]);
  function upload(){
    let n=0;for(const l of lists)n+=l.length;for(const l of later)n+=l.length;if(n*F>data.length)data=new Float32Array(n*F*1.5|0);
    runs=[];let i=0;
    lists.forEach((l,k)=>{if(!l.length)return;runs.push([k,i,l.length]);
      for(const [x,y,z,s,yaw,lean,dir,gold,glow] of l){
        const cy=Math.cos(yaw/2),sy=Math.sin(yaw/2),c=Math.cos(lean/2),e=Math.sin(lean/2),ax=Math.cos(dir)*e,az=-Math.sin(dir)*e,o=i++*F; // tips over towards (sin dir, cos dir)
        data[o]=x;data[o+1]=y;data[o+2]=z;data[o+3]=s;data[o+4]=ax*cy-az*sy;data[o+5]=c*sy;data[o+6]=az*cy+ax*sy;data[o+7]=c*cy;data[o+8]=gold;data[o+9]=glow;
      }l.length=0});
    front=[];later.forEach((l,k)=>{if(!l.length)return;front.push([k,i,l.length]);for(const v of l){const o=i++*F;for(let j=0;j<8;j++)data[o+j]=v[j];data[o+8]=0;data[o+9]=v[8]}l.length=0});
    g.bindBuffer(g.ARRAY_BUFFER,bufs.inst);g.bufferData(g.ARRAY_BUFFER,data.subarray(0,i*F),g.DYNAMIC_DRAW);
  }
  function things(M,eye,holes,depth,shadow,night=0,V=1,list=runs){
    const {p,u}=progs.thing;g.useProgram(p);g.uniformMatrix4fv(u.M,false,M);g.uniform1f(u.shadow,shadow);g.uniform1f(u.depth,depth);g.uniform1f(u.night,night);g.uniform1f(u.V,V);g.uniform3fv(u.eye,eye);g.uniform4fv(u.H,holes);
    for(const [k,at,n] of list){const m=getMesh(k);g.bindVertexArray(m.a);g.bindBuffer(g.ARRAY_BUFFER,bufs.inst);const o=at*F*4;
      g.vertexAttribPointer(3,4,g.FLOAT,false,F*4,o);g.vertexAttribPointer(4,4,g.FLOAT,false,F*4,o+16);g.vertexAttribPointer(5,2,g.FLOAT,false,F*4,o+32);
      g.drawElementsInstanced(g.TRIANGLES,m.n,g.UNSIGNED_SHORT,0,n)}
  }
  init();cv.addEventListener('webglcontextlost',e=>e.preventDefault());cv.addEventListener('webglcontextrestored',init);
  return{
    add,tip,height:k=>getMesh(k).h,
    // s: {M, eye, at:[x,z], V, holes:[{x,z,R,color}], done, arena, ground, time, night, rainbow, shape: 48 radii, wave:[radius, strength]}
    draw(s){
      if(g.isContextLost())return;
      const H=new Float32Array(16),T=new Float32Array(12);s.holes.slice(0,4).forEach((h,i)=>{H.set([h.x,h.z,h.R,0],i*4);T.set(rgb(h.color),i*3)});
      const O=rgb(s.ground[3]);g.viewport(0,0,cv.width,cv.height);g.clearColor(...O,1);g.clearStencil(0);g.depthMask(true);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT|g.STENCIL_BUFFER_BIT);
      g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.disable(g.CULL_FACE);g.disable(g.BLEND);upload();
      const ground=over=>{const {p,u}=progs.ground;g.useProgram(p);g.uniformMatrix4fv(u.M,false,s.M);g.uniform4f(u.at,...s.at,s.V*60,0);g.uniform4fv(u.H,H);g.uniform3fv(u.T,T);g.uniform3fv(u.A,rgb(s.ground[1]));g.uniform3fv(u.B,rgb(s.ground[2]));g.uniform3fv(u.O,O);
        g.uniform4f(u.E,s.arena.hw,s.arena.hh,s.arena.c,0);g.uniform1f(u.pat,s.ground[0]);g.uniform1f(u.V,s.V);g.uniform1f(u.done,s.done);g.uniform1f(u.time,s.time);g.uniform1f(u.over,over);g.uniform1f(u.night,s.night);g.uniform1f(u.rainbow,s.rainbow);g.uniform1fv(u.S,s.shape);g.uniform2f(u.wave,...s.wave);g.bindVertexArray(bufs.quad.a);g.drawArrays(g.TRIANGLES,0,6)};
      ground(0);
      {const {p,u}=progs.wall;g.useProgram(p);g.uniformMatrix4fv(u.M,false,s.M);g.uniform1fv(u.S,s.shape);g.bindVertexArray(bufs.wall.a);s.holes.forEach((h,i)=>{g.uniform4f(u.at,h.x,h.z,h.R,h.me?1:0);g.uniform3fv(u.tint,rgb(h.inside||h.color));g.drawArrays(g.TRIANGLES,0,bufs.wall.n)})}
      const depth=s.holes[0].R*2.4;
      g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);g.enable(g.STENCIL_TEST);g.stencilFunc(g.EQUAL,0,255);g.stencilOp(g.KEEP,g.KEEP,g.INCR);g.disable(g.DEPTH_TEST);
      things(s.M,s.eye,H,depth,1);things(s.M,s.eye,H,depth,1,0,1,front);g.disable(g.STENCIL_TEST);g.disable(g.BLEND);g.enable(g.DEPTH_TEST);
      things(s.M,s.eye,H,depth,0,s.night,s.V);
      g.enable(g.BLEND);g.depthMask(false);g.depthFunc(g.GREATER);ground(1);g.depthFunc(g.LEQUAL);g.depthMask(true);g.disable(g.BLEND); // the rim shines through what stands in front of it
      if(front.length)things(s.M,s.eye,H,depth,0,s.night,s.V,front);
    },
    picture(name,gold=0,size=112){ // a small picture of one thing, for the buttons and goals
      const S=size*2,fb=g.createFramebuffer(),t=g.createRenderbuffer(),d=g.createRenderbuffer();g.bindFramebuffer(g.FRAMEBUFFER,fb);
      g.bindRenderbuffer(g.RENDERBUFFER,t);g.renderbufferStorage(g.RENDERBUFFER,g.RGBA8,S,S);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.RENDERBUFFER,t);
      g.bindRenderbuffer(g.RENDERBUFFER,d);g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT16,S,S);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,d);
      const k=KIND[name],h=getMesh(k).h,r=Math.max(1,h*.56),D=r*5.2,eye=[0,h/2+D*.42,D];
      g.viewport(0,0,S,S);g.clearColor(0,0,0,0);g.clearDepth(1);g.enable(g.DEPTH_TEST);g.depthMask(true);g.disable(g.BLEND);g.disable(g.STENCIL_TEST);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
      const keep=lists.map(l=>l.splice(0));add(k,0,0,0,1,.5,0,0,gold,0);upload();things(view(eye,[0,h/2,0],.41,1),eye,new Float32Array(16),1,0);keep.forEach((l,i)=>lists[i].push(...l));
      const px=new Uint8Array(S*S*4);g.readPixels(0,0,S,S,g.RGBA,g.UNSIGNED_BYTE,px);g.bindFramebuffer(g.FRAMEBUFFER,null);g.deleteFramebuffer(fb);g.deleteRenderbuffer(t);g.deleteRenderbuffer(d);
      const a=document.createElement('canvas');a.width=a.height=S;const im=new ImageData(S,S);for(let y=0;y<S;y++)im.data.set(px.subarray((S-1-y)*S*4,(S-y)*S*4),y*S*4);a.getContext('2d').putImageData(im,0,0);
      const b=document.createElement('canvas');b.width=b.height=size;const c=b.getContext('2d');c.imageSmoothingQuality='high';
      // as big as fits, with a light edge so that dark things show on the dark panels
      let x0=S,y0=S,x1=0,y1=0;for(let y=0;y<S;y++)for(let x=0;x<S;x++)if(im.data[(y*S+x)*4+3]>40){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
      const q=Math.max(x1-x0,y1-y0,8)*1.14,m=size/q;c.shadowColor='rgba(255,255,255,.6)';c.shadowBlur=size*.035;c.drawImage(a,x0,y0,x1-x0+1,y1-y0+1,(size-(x1-x0+1)*m)/2,(size-(y1-y0+1)*m)/2,(x1-x0+1)*m,(y1-y0+1)*m);return b.toDataURL();
    },
  };
}
// projection times view
export function view(eye,at,fov,aspect){
  let z=eye.map((v,i)=>v-at[i]),l=Math.hypot(...z);z=z.map(v=>v/l);const near=l*.12,far=l*6;
  let x=[z[2],0,-z[0]];l=Math.hypot(...x);x=x.map(v=>v/l);const y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];
  const f=1/Math.tan(fov/2),dot=a=>-(a[0]*eye[0]+a[1]*eye[1]+a[2]*eye[2]),tx=dot(x),ty=dot(y),tz=dot(z),a=(far+near)/(near-far),b=2*far*near/(near-far),q=f/aspect;
  return new Float32Array([x[0]*q,y[0]*f,z[0]*a,-z[0],x[1]*q,y[1]*f,z[1]*a,-z[1],x[2]*q,y[2]*f,z[2]*a,-z[2],tx*q,ty*f,tz*a+b,-tz]);
}
