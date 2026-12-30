// Everything that has a shape: the room of every game, roofs, shops and people, and the colours by time of day.
// Rooms are drawn as instances: one geometry (G) for all rooms of a tower. skyline.js makes simpler ones for smaller sizes by itself.
import * as THREE from './three.js';
import {mergeGeometries,toCreasedNormals,RoundedBoxGeometry} from './three.js';
import {PER,RING,opens} from './rules.js';
import * as BUILT from './kinds.js';
export const rnd=n=>{let x=Math.imul(n+11,2654435761)>>>0;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;return((x^x>>>13)>>>0)/2**32};
export const FH=.86,STEP=Math.PI*2/RING,R=2,RISE=FH/RING,HT=PER*RISE+FH,BASE=1.08;
const SHAPE=[h=>1.12-.3*h,h=>1+.13*Math.cos(h*Math.PI*2),h=>.86+.3*Math.sin(h*Math.PI*.92+.15),h=>1.02,h=>1.18-.42*h*h];
export const wide=(t,y)=>SHAPE[t%5](Math.min(1,Math.max(0,y/HT)));

/* ---- looks ---- */
export const LOOK={
 clay:{sky:['#79c6ea','#d9eef0','#ffe6c9'],ground:'#a9d69b',far:'#dcd3dc',fog:'#ffe6c9',sun:['#fff0d8',2.5],hemi:['#eaf6ff','#e9b99a',1.55],tower:['#f0826a','#f4bd4f','#5db5a4','#5f97db','#b583d1'],leaf:'#5fae6c',core:.72,exp:1,puff:'#fff6ea'},
 dusk:{sky:['#9b98e0','#f3a3a3','#ffd09a'],ground:'#8fae7a',far:'#c98f9b',fog:'#ffc08c',sun:['#ffab6b',2.5],hemi:['#e2d6ff','#e59a80',1.75],tower:['#d8604f','#dc9a3f','#4a9a92','#4f7ccc','#9a68c4'],leaf:'#4c8a62',core:.6,exp:1,puff:'#ffe3c2'},
 night:{sky:['#090524','#251063','#b13c8f'],ground:'#1c2358',far:'#1b1050',fog:'#7a2c86',sun:['#d0d4ff',1.75],hemi:['#b3aef5','#b8688f',1.95],tower:['#b9566e','#bd8546','#37908c','#4470c4','#8d5bbd'],leaf:'#1d3a66',core:.4,exp:1.05,puff:'#ffd98a'}};

/* ---- shapes ---- */
export const paint=(g,c)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const n=g.attributes.position.count,k=new THREE.Color(c),a=new Float32Array(n*3);for(let i=0;i<n;i++)k.toArray(a,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
export const at=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1)=>g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),Array.isArray(s)?new THREE.Vector3(...s):new THREE.Vector3(s,s,s)));
export const sph=(r,a=14,b=10)=>new THREE.SphereGeometry(r,a,b),cyl=(a,b,h,n=16)=>new THREE.CylinderGeometry(a,b,h,n),tor=(r,t,a=8,b=26,arc=Math.PI*2)=>new THREE.TorusGeometry(r,t,a,b,arc),rbox=(x,y,z,r)=>new RoundedBoxGeometry(x,y,z,1,r);
const slope=g=>{const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+Math.atan2(p.getX(i),p.getZ(i))/STEP*RISE);return g};
export const sector=(r0,r1,half,h,bev,n=5)=>{const s=[];for(let i=0;i<=n;i++){const a=-half+2*half*i/n;s.push(new THREE.Vector2(Math.sin(a)*r1,-Math.cos(a)*r1))}for(let i=n;i>=0;i--){const a=-half+2*half*i/n;s.push(new THREE.Vector2(Math.sin(a)*r0,-Math.cos(a)*r0))}
 let g=new THREE.ExtrudeGeometry(new THREE.Shape(s),{depth:h-2*bev,bevelEnabled:bev>0,bevelSize:bev,bevelThickness:bev,bevelOffset:-bev,bevelSegments:2,curveSegments:1});g.translate(0,0,bev);g.rotateX(-Math.PI/2);g=toCreasedNormals(g,.75);return slope(paint(g,'#fff'))};
const eyes=(x,y,z,s,gap)=>[-1,1].flatMap(q=>[paint(at(sph(.085*s,10,8),x+q*gap,y,z),'#fff'),paint(at(sph(.05*s,8,6),x+q*gap+.012*s,y,z+.052*s),'#1d1430')]);
// a block is an open room: a piece of the floor and of the ceiling, a wall only where another game's room begins, back wall, furniture. The pieces
// meet without a gap or an edge, so that the tower is one building
const sec=(r0,r1,half,h,y,c='#fff',bev=.03,n=5)=>paint(sector(r0,r1,half,h,bev,n).translate(0,y,0),c);
export const FULL=STEP/2+.001,FLOOR=.13,LINTEL=.11,TOP=FH-LINTEL,WALL=.021;const shade=g=>{const p=g.attributes.position,c=g.attributes.color;for(let i=0;i<p.count;i++){const y=p.getY(i)/FH,v=.66+.34*Math.min(1,Math.max(0,1.25-Math.abs(y-.45)*1.3));c.setXYZ(i,c.getX(i)*v,c.getY(i)*v,c.getZ(i)*v)}return g};
// a ring around the tower with the outline p ([distance, height], from below outwards and up), one room wide
const band=(p,n=6,c='#fff',ends=true)=>{const P=[],N=[],nor=p.slice(1).map((q,i)=>{const x=q[0]-p[i][0],y=q[1]-p[i][1],l=Math.hypot(x,y);return[y/l,-x/l]}),mean=(a,b)=>{if(!a||!b||a[0]*b[0]+a[1]*b[1]<.6)return null;const x=a[0]+b[0],y=a[1]+b[1],l=Math.hypot(x,y);return[x/l,y/l]};
 const add=(i,j,m)=>{const t=-FULL+2*FULL*i/n,[r,y]=p[j];P.push(Math.sin(t)*r,y+t/STEP*RISE,Math.cos(t)*r);N.push(Math.sin(t)*m[0],m[1],Math.cos(t)*m[0])};
 for(let j=0;j<p.length-1;j++){const a=mean(nor[j-1],nor[j])||nor[j],b=mean(nor[j],nor[j+1])||nor[j];for(let i=0;i<n;i++){add(i,j,a);add(i+1,j,a);add(i+1,j+1,b);add(i,j,a);add(i+1,j+1,b);add(i,j+1,b)}}
 if(ends)for(const q of[0,n]){const t=q?FULL:-FULL,m=[Math.sin(t),Math.cos(t)];/* lit like the front, so that where two floors differ by a hair no line shows */for(let j=1;j<p.length-1;j++)for(const k of q?[0,j+1,j]:[0,j,j+1]){add(q,k,[0,0]);N.splice(-3,3,m[0],0,m[1])}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N),3));return paint(g,c)};
const CEIL=[[1.05,TOP],[R+.02,TOP],[R+.043,TOP+.009],[R+.052,TOP+.032],[R+.052,FH],[1.05,FH],[1.05,TOP]],BASEMENT=[[1.05,0],[R+.052,0],[R+.052,FLOOR-.032],[R+.043,FLOOR-.009],[R+.02,FLOOR],[1.05,FLOOR],[1.05,0]];
// without the faces that lie at the distance r and that nobody can see
const without=(g,r)=>{const p=g.attributes.position,keep=[];for(let i=0;i<p.count;i+=3)if([0,1,2].some(j=>Math.abs(Math.hypot(p.getX(i+j),p.getZ(i+j))-r)>.01))keep.push(i,i+1,i+2);for(const k in g.attributes){const a=g.attributes[k];g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(keep.flatMap(i=>[a.getX(i),a.getY(i),a.getZ(i)])),3))}return g};
// the side walls between two games
const post=(d,n=0)=>{const a=d*(STEP/2-n);return without(sec(1.4,R+.03,WALL,TOP-FLOOR+.03,FLOOR-.015,'#fff',n?0:.012,2),1.4).rotateY(a).translate(0,a/STEP*RISE,0)};
// where the building is open: a side wall, and floor, wall and ceiling cut off in one flat face, lit from the side. The cut lies END behind the
// last room, because edges of what stands right behind a face shine through it as thin lines
const END=.012,open=d=>{const A=FULL+END,L=[[1.05,0],[R+.052,0],[R+.052,FLOOR-.032],[R+.043,FLOOR-.009],[R+.03,FLOOR-.003],[R+.03,TOP+.003],[R+.043,TOP+.009],[R+.052,TOP+.032],[R+.052,FH],[1.05,FH],[1.05,0]],P=[],N=[];
 const add=(a,[r,y],n)=>{P.push(Math.sin(a)*r,y+a/STEP*RISE,Math.cos(a)*r);N.push(...n)},side=[d*Math.cos(A),0,-Math.sin(A)],from=d>0?FULL-.001:-A,to=d>0?A:.001-FULL;
 for(let i=1;i<L.length;i++){const p=L[i-1],q=L[i],x=q[0]-p[0],y=q[1]-p[1],l=Math.hypot(x,y),n=a=>[Math.sin(a)*y/l,-x/l,Math.cos(a)*y/l];for(const[a,v]of[[from,p],[to,p],[to,q],[from,p],[to,q],[from,q]])add(a,v,n(a));
  if(i>1&&i<9){const o=[1.05,p[1]],u=[1.05,q[1]];for(const v of d>0?[o,q,p,o,u,q]:[o,p,q,o,q,u])add(d*A,v,side)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N),3));return mergeGeometries([post(d,WALL+.003),inside(paint(g,'#fff'))])};
// what faces the open middle of the tower is dark
const inside=g=>{const p=g.attributes.position,c=g.attributes.color;for(let i=0;i<p.count;i+=3){let o=1;for(let j=i;j<i+3;j++)if(Math.hypot(p.getX(j),p.getZ(j))>1.06)o=0;if(o)for(let j=i;j<i+3;j++)c.setXYZ(j,.319,.319,.319)}return g};
const frame=inside(mergeGeometries([band(BASEMENT),band(CEIL),without(sec(1.05,1.5,FULL,TOP-FLOOR,FLOOR,'#fff',0),1.5)]));
const dome=(x,y,z,r,c,sq=1,n=9)=>paint(at(sph(r,n,7),x,y,z,0,0,0,[1,sq,1]),c),stick=(x,y,z,r,h,c)=>paint(at(cyl(r,r,h,8),x,y+h/2,z),c);
// something long that runs along the rooms, e.g. a snake: f(u) gives [distance from the middle of the tower, height, half depth, half height,
// corners: 1 round, .4 a soft box] for u from -.5 to .5, the left and right border of a room. Where f fits at the borders, room follows room without a seam.
// tint(u, a): how bright, or a colour; a: the angle around it, 0 is the front, PI/2 the top
export const loft=(f,{from=-.5,to=.5,n=14,m=10,c='#fff',tint}={})=>{const P=[],I=[],K=[],k=new THREE.Color(c);for(let i=-1;i<=n+1;i++){const u=from+(to-from)*i/n,[r,y,a,b,e=1]=f(Math.min(to>.49?1:to,Math.max(from<-.49?-1:from,u)));for(let j=0;j<=m;j++){const v=j/m*Math.PI*2,q=Math.cos(v),h=Math.sin(v),R1=r+a*Math.sign(q)*Math.abs(q)**e,t=tint?tint(u,v):1,[x,z,q2]=t.isColor?[t.r,t.g,t.b]:[k.r*t,k.g*t,k.b*t];P.push(Math.sin(u*STEP)*R1,y+u*RISE+b*Math.sign(h)*Math.abs(h)**e,Math.cos(u*STEP)*R1);K.push(x,z,q2)}}
 const w=m+1;for(let i=0;i<n+2;i++)for(let j=0;j<m;j++){const o=i*w+j;I.push(o,o+w,o+1,o+1,o+w,o+w+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(K),3));g.setIndex(I);g.computeVertexNormals();const N=g.attributes.normal;for(let i=0;i<n+3;i++){const x=i*w,y=x+m,v=new THREE.Vector3(N.getX(x)+N.getX(y),N.getY(x)+N.getY(y),N.getZ(x)+N.getZ(y)).normalize();N.setXYZ(x,v.x,v.y,v.z);N.setXYZ(y,v.x,v.y,v.z)}
 g.setIndex(I.slice(m*6,-m*6));return g.toNonIndexed()};
// moves something that stands in the middle of the room, at its distance, along the floor to u (-.5 to .5)
const along=(g,u)=>g.rotateY(u*STEP).translate(0,u*RISE,0);
// flat things on the back wall
const hang=(g,x,y,out=0)=>{const a=x/1.53;return at(g,Math.sin(a)*(1.525+out),y+x/(R*STEP)*RISE,Math.cos(a)*(1.525+out),0,a,0)};
const wall=mergeGeometries([shade(sec(1.5,1.5+.02,FULL,TOP-FLOOR+.02,FLOOR-.01,'#fff',0,5)),sec(1.5,1.535,FULL,.028,.33,'#fff',0,5),sec(1.5,1.525,FULL,.17,.155,'#d6cfdc',0,5)]);
// one stripe of an awning: a short roof in front of the lintel, so that it hides nothing of the room, with a round flap
const strip=q=>{const a=q*STEP*.17,g=sector(R+.03,R+.19,STEP*.085,.04,.01,2),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)-Math.max(0,Math.hypot(p.getX(i),p.getZ(i))-R-.03)*.5);
 const flap=at(new THREE.CylinderGeometry(.095,.095,.03,8,1,false,Math.PI/2,Math.PI).rotateX(-Math.PI/2),0,-.055,R+.17,0,0,0,[1,.7,1]);const h=mergeGeometries([paint(g,'#fff'),paint(flap,'#e9e9e9')]);h.rotateY(a);h.translate(0,a/STEP*RISE,0);h.computeVertexNormals();return h};
const pz=(g,x,y,c,s=1,z=.015,rx=0,rz=0)=>paint(at(g,x,y,z,rx,0,rz,s),c),B=(w,h,d=.04)=>new THREE.BoxGeometry(w,h,d);
// the signs, in the order of the shops in rules.js: bakery, flowers, cinema, books, ice cream, toys, cafe, records, pizza, barber, tea, bikes
const SIGN=[
 [pz(sph(.09,10,6),0,0,'#e2a04c',[1.15,.7,.5]),...[-.04,0,.04].map(x=>pz(B(.012,.07),x,.01,'#b8742c',1,.045,0,.4))],
 [...[0,1,2,3,4].map(i=>pz(sph(.04,8,6),Math.sin(i*1.257)*.058,Math.cos(i*1.257)*.058,'#ff6fa5',[1,1,.6])),pz(sph(.035,8,6),0,0,'#ffd23f',1,.03)],
 [pz(B(.18,.11),0,-.02,'#2f2b45'),pz(B(.18,.035),0,.062,'#fff',1,.015,0,.18),pz(new THREE.CircleGeometry(.035,3),0,-.02,'#ffd23f',1,.04)],
 [pz(B(.085,.13),-.045,0,'#4a90e2',1,.015,0,.05),pz(B(.085,.13),.045,0,'#5fa5f2',1,.015,0,-.05),pz(B(.014,.13,.05),0,0,'#fff')],
 [pz(new THREE.ConeGeometry(.05,.12,9),0,-.05,'#e0a458',1,.02,0,Math.PI),pz(sph(.056,10,7),0,.03,'#ff9ac2',1,.02),pz(sph(.018,6,5),0,.09,'#e0364f',1,.02)],
 [pz(sph(.072,10,7),0,-.01,'#c08552',[1,1,.6]),pz(sph(.032,7,5),-.06,.055,'#c08552'),pz(sph(.032,7,5),.06,.055,'#c08552'),pz(sph(.03,7,5),0,-.03,'#f0d2ac',1,.045),pz(sph(.011,5,4),-.028,.012,'#241335',1,.055),pz(sph(.011,5,4),.028,.012,'#241335',1,.055)],
 [pz(cyl(.06,.045,.09,12),-.01,-.01,'#e2466b',1,.02),pz(tor(.03,.011,5,10),.058,-.005,'#e2466b',1,.02),pz(cyl(.052,.052,.01,12),-.01,.036,'#5a3420',1,.02)],
 [pz(cyl(.1,.1,.02,20),0,0,'#241f33',1,.01,Math.PI/2),pz(cyl(.036,.036,.025,14),0,0,'#ff8a3d',1,.012,Math.PI/2)],
 [pz(new THREE.CircleGeometry(.12,8,Math.PI*1.32,.56*Math.PI/1.6),-.0,.075,'#ffcf52',1,.02),pz(tor(.112,.014,5,8,.35*Math.PI),0,.075,'#c9813a',1,.02,0,Math.PI*1.325),pz(sph(.017,6,5),-.012,-.005,'#e0364f',1,.025),pz(sph(.014,6,5),.018,.025,'#e0364f',1,.025)],
 [...[0,1,2,3].map(i=>pz(cyl(.034,.034,.045,10),0,-.068+i*.045,['#e2466b','#fff','#3f7fe0','#fff'][i],1,.02)),pz(sph(.036,8,6),0,.095,'#d8dde8',1,.02)],
 [pz(sph(.062,10,7),0,-.015,'#4fb3a2',[1.1,.9,.7]),pz(sph(.016,6,5),0,.055,'#2f8375',1,.02),pz(tor(.032,.01,5,10),-.075,-.01,'#4fb3a2',1,.02),pz(cyl(.01,.018,.06,7),.078,.005,'#4fb3a2',1,.02,0,-.8)],
 [...[-.052,.052].map(x=>pz(tor(.038,.009,5,14),x,-.025,'#2f2b45',1,.02)),pz(B(.075,.013,.013),0,.012,'#ff7a45',1,.02,0,.25),pz(B(.06,.013,.013),.0,-.02,'#ff7a45',1,.02),pz(B(.04,.012,.012),.045,.045,'#2f2b45',1,.02)]];
export const G={
 frame,postL:post(-1),openL:open(-1),openR:open(1),wall,
 bead:paint(sph(1,12,8),'#fff'),
 // the snake's head: round, with two big eyes
 head:paint(sph(.168,20,14).scale(1.04,.94,.98),'#fff'),eyes:mergeGeometries([-1,1].flatMap(q=>[paint(at(sph(.069,14,10),q*.083,.072,.122),'#fff'),paint(at(sph(.041,10,8),q*.079,.078,.162),'#14201e'),paint(at(sph(.013,6,5),q*.079+.014,.095,.196),'#fff')])),
 berry:mergeGeometries([paint(at(cyl(.2,.03,.34,14),0,.17,0),'#f0394f'),paint(at(sph(.2,14,8),0,.33,0,0,0,0,[1,.5,1]),'#f0394f'),paint(at(new THREE.ConeGeometry(.17,.13,5),0,.45,0),'#3fa355')]),
 // a pixel picture on its board; the plane takes its picture from skyline.js
 board:mergeGeometries([paint(at(rbox(.66,.66,.06,.022),0,0,-.03),'#e3ad45'),paint(at(rbox(.6,.6,.03,.01),0,0,-.012),'#fff6df'),paint(at(new THREE.BoxGeometry(.555,.555,.01),0,0,.001),'#17112e')]),pic:(()=>{const g=new THREE.PlaneGeometry(.54,.54).toNonIndexed(),uv=g.attributes.uv.clone();return at(paint(g,'#fff').setAttribute('uv',uv),0,0,.014)})(),
 // shops: an awning in the shop's colour with white stripes, and a round sign at the side
 awnC:mergeGeometries([-2,0,2].map(q=>strip(q))),awnW:mergeGeometries([-1,1].map(q=>strip(q))),deck:sec(1.2,1.84,FULL,.03,FH-.015,'#fff',0,4),
 // the garden ledge around every tenth floor: a hedge with blossoms and small lamps
 belt:mergeGeometries([sec(R+.02,R+.2,FULL,.06,.005,'#fff1da',0,3),...[-.36,-.12,.12,.36].flatMap((q,i)=>[paint(at(sph(.1,8,5),Math.sin(q*STEP)*(R+.11),.09+q*RISE,Math.cos(q*STEP)*(R+.11),0,q*STEP,0,[1.3,.62,.72]),i%2?'#74cf74':'#58b866'),paint(at(sph(.027,6,4),Math.sin((q+.03)*STEP)*(R+.17),.14+q*RISE,Math.cos((q+.03)*STEP)*(R+.17)),['#ff8fb8','#ffd34f','#ffffff','#ff7a5c'][i])]),...[-.24,.24].map(q=>paint(at(sph(.035,7,5),Math.sin(q*STEP)*(R+.225),.03+q*RISE,Math.cos(q*STEP)*(R+.225)),'#ffe9a8'))]),
 pot:mergeGeometries([paint(at(cyl(.11,.085,.13,10),0,.065,0),'#f3e3cf'),dome(0,.2,0,.125,'#58b866'),dome(.07,.25,.03,.07,'#74cf74'),dome(-.05,.28,.03,.035,'#ff8fb8'),dome(.05,.3,-.02,.03,'#ffd34f')]),
 ...Object.fromEntries(SIGN.map((g,i)=>['sign'+i,mergeGeometries([stick(0,.13,-.02,.012,.1,'#5b4a68'),paint(at(cyl(.15,.15,.035,22),0,0,-.03,Math.PI/2),'#fffaf0'),paint(at(tor(.15,.018,6,24),0,0,-.015),'#5b4a68'),...g])]))};
export const CAST=/^(frame|bead|head|awnC|awnW|fig\w+)$/;
export const SIGNS=SIGN.length,AWN=['#f0506e','#3fa7e0','#ffb52e','#46b98a','#9a6fe0','#ff7f4d','#e868a8'];
export const CAP={belt:RING*5,board:PER,pic:PER,awnC:60,awnW:60,deck:RING,pot:RING,...Object.fromEntries(SIGN.map((_,i)=>['sign'+i,20])),frame:PER+1,postL:PER+1,openL:3,openR:3,wall:PER+1,bead:60,head:PER,eyes:PER};
// roofs stand on y=0, about 4 high. They are the figures of the rooms, seven times as large: so they are built a second time from FINE, with more
// corners, and only when a tower needs one. ROOFS: how each kind makes its own
const swap={SphereGeometry:(r=1,a=32,b=16,...x)=>[r,more(a),more(b),...x],CylinderGeometry:(a=1,b=1,h=1,n=32,...x)=>[a,b,h,more(n),...x],ConeGeometry:(r=1,h=1,n=32,...x)=>[r,h,n<6?n:more(n),...x],TorusGeometry:(r=1,t=.4,a=12,b=48,...x)=>[r,t,more(a,22),more(b,72),...x],CircleGeometry:(r=1,n=32,...x)=>[r,n<4?n:more(n),...x],CapsuleGeometry:(r=1,l=1,c=4,n=8)=>[r,l,10,more(n)],LatheGeometry:(p,n=12,...x)=>[p,more(n,72),...x],ExtrudeGeometry:(p,o={})=>[p,{...o,curveSegments:Math.max(o.curveSegments||12,24),bevelSegments:o.bevelEnabled===false?0:Math.max(o.bevelSegments||3,6)}]};
const more=(n,max=44)=>n<=6?n:Math.max(n,Math.min(max,Math.round(n*2.6))),FT={...THREE};for(const k in swap)if(THREE[k])FT[k]=class extends THREE[k]{constructor(...a){super(...swap[k](...a))}};
export const FINE={THREE:FT,mergeGeometries,paint,at,sph:(r,a=14,b=10)=>new FT.SphereGeometry(r,a,b),cyl:(a,b,h,n=16)=>new FT.CylinderGeometry(a,b,h,n),tor:(r,t,a=8,b=26,arc=Math.PI*2)=>new FT.TorusGeometry(r,t,a,b,arc),rbox:(x,y,z,r)=>new RoundedBoxGeometry(x,y,z,6,r)};
const merge=mergeGeometries,ROOFS=[
 // the snake, coiled up: one smooth body
 ({sph,at,paint})=>{const n=260,m=22,P=[],K=[],I=[],A=new THREE.Color('#8fdc4e'),B=new THREE.Color('#ffd23f'),thick=u=>(.42-.1*u)*Math.sqrt(Math.max(0,1-(1-Math.min(1,u*14))**2)),pt=u=>{/* it lies on the roof, then winds up and ends in the middle of the head */const a=u*Math.PI*5.2,r=1.35*(1-u*.72),x=u-.15,k=Math.min(1,Math.max(0,(u-.84)/.16)),e=k*k*(3-2*k);return new THREE.Vector3(Math.sin(a)*r,thick(u)+1.35*(x+Math.sqrt(x*x+.002)),Math.cos(a)*r).lerp(HEAD,e)},HEAD=new THREE.Vector3(0,3.05,.35),up=new THREE.Vector3(0,1,0);
  for(let i=0;i<=n;i++){const u=i/n,c=pt(u),d=pt(u+.002).sub(pt(u-.002)).normalize(),x=new THREE.Vector3().crossVectors(up,d).normalize(),y=new THREE.Vector3().crossVectors(d,x),t=thick(u),k=(Math.cos(u*Math.PI*17.5)+.12)*9,q=A.clone().lerp(B,Math.min(1,Math.max(0,.5-k/2)));for(let j=0;j<=m;j++){const v=j/m*Math.PI*2;P.push(...c.clone().addScaledVector(x,Math.cos(v)*t).addScaledVector(y,Math.sin(v)*t));K.push(q.r,q.g,q.b)}}
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const o=i*(m+1)+j;I.push(o,o+1,o+m+1,o+1,o+m+2,o+m+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(K),3));g.setIndex(I);g.computeVertexNormals();
  // the seam: both of its rows get the same normal
  const N=g.attributes.normal;for(let i=0;i<=n;i++){const a=i*(m+1),b=a+m,v=new THREE.Vector3(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize();N.setXYZ(a,v.x,v.y,v.z);N.setXYZ(b,v.x,v.y,v.z)}
  const e=[-1,1].flatMap(q=>[paint(at(sph(.0935,10,8),q*.12,.09,.2),'#fff'),paint(at(sph(.055,8,6),q*.12+.013,.09,.257),'#1d1430'),paint(at(sph(.018,6,7),q*.12+.03,.115,.303),'#fff')]);return merge([g.toNonIndexed(),at(merge([paint(sph(.27,18,14),'#8fdc4e'),...e]),0,3.05,.35,0,0,0,2.2)])},
 ({sph,cyl,tor,at,paint})=>merge([paint(at(cyl(.16,.3,1.74,14),0,.87,0),'#8a63e6'),paint(at(tor(1.65,.3,14,44),0,1.8,0,Math.PI/2-.32),'#ffcf3f'),paint(at(cyl(1.6,1.2,.3,36),0,1.78,0,-.32),'#12082a'),paint(at(tor(1.05,.09,8,36),0,1.92,.05,Math.PI/2-.32),'#7a4be0'),
  at(merge([paint(at(cyl(.2,.03,.34,14),0,.17,0),'#f0394f'),paint(at(sph(.2,14,8),0,.33,0,0,0,0,[1,.5,1]),'#f0394f'),paint(at(new THREE.ConeGeometry(.17,.13,5),0,.45,0),'#3fa355')]),.1,1.95,0,0,0,.3,2.6)]),
 // the glasses of Fluid Sort: a sorted one with cork and face between two others
 ({THREE,sph,cyl,tor,at,paint})=>merge([[-1.15,[['#23a455',.5,.75],['#9a55f5',1.25,.75],['#ff8a1f',2,.75]],.12],[1.15,[['#ffdf3d',.5,.95],['#3fa9ff',1.45,1.3]],-.12],[0,[['#ff7fbf',.5,2.3]],0]].flatMap(([x,l,z])=>[...l.map(([c,y,h],i)=>at(merge([paint(at(cyl(.5,.5,h,20),0,y+h/2,0),c),...(i?[]:[paint(at(sph(.5,20,10),0,.5,0),c)])]),x,0,x?-.35:0,0,0,z)),at(merge([paint(at(cyl(.54,.54,.5,20),0,2.95,0),'#cbb9e6'),paint(at(tor(.54,.1,8,26),0,3.25,0,Math.PI/2),'#f3ecff')]),x,0,x?-.35:0,0,0,z)]).concat([paint(at(cyl(.42,.36,.6,18),0,3.45,0),'#d9a066'),...[-1,1].map(q=>paint(at(new THREE.TorusGeometry(.11,.035,7,12,Math.PI),q*.2,2.1,.47,0,q*.4,0),'#2b1638')),paint(at(new THREE.CircleGeometry(.14,14,Math.PI,Math.PI),0,1.95,.515),'#2b1638'),paint(at(cyl(1.75,1.75,.12,30),0,.06,0),'#8f6fd0')])),
 T=>{const c=BUILT.toy(T);return T.at(merge([T.paint(c.skin,'#f0384f'),c.figure]),0,0,0,0,.4,0,7.5)},
 ({THREE,cyl,tor,at,paint})=>merge([paint(at(cyl(.62,.5,2.4,20),0,1.2,0),'#c5cedd'),...[.35,.85,1.35,1.85].map(y=>paint(at(tor(.62,.1,8,26),0,y,0,Math.PI/2+.12),'#eef2f8')),paint(at(cyl(1.5,.7,.6,30),0,2.65,0),'#f4f6fb'),paint(at(new THREE.BoxGeometry(2,.12,.4),0,2.95,0),'#6b7488'),paint(at(new THREE.BoxGeometry(.4,.12,2),0,2.951,0),'#6b7488')])],roofs=[];
export const roofOf=a=>roofs[a]??=(()=>{const g=ROOFS[a](FINE);g.computeBoundingSphere();return g})();
export const CONFETTI=['#ff6b6b','#ffd23f','#5cc4ff','#8be04e','#ff9ad5','#ffffff'];

/* ---- which room belongs to which game ---- */
export const KINDS=['snake','hole','fluid','car','screw']; // the rooms of kinds.js, in the order of their numbers
export const ALIAS={parking:'car'}; // games whose id is not the name of their room
// what the message says when n levels of a game are in a row
export const RUN=[n=>({en:`Your snake is ${n} levels long`,de:`Deine Schlange ist ${n} Level lang`}),n=>({en:`Your picnic is ${n} levels long`,de:`Dein Picknick ist ${n} Level lang`}),n=>({en:`${n} levels in one rack`,de:`${n} Level in einem Regal`}),n=>({en:`Your car park is ${n} levels long`,de:`Dein Parkplatz ist ${n} Level lang`}),n=>({en:`${n} levels on one strip`,de:`${n} Level an einem Streifen`})];
export const ALIVE=[]; // what moves in a kind's rooms all the time, see AGENTS.md
export const SECOND={}; // kinds whose second room of a win looks different
export const ROOM=[],PICS={}; // the colours of the back walls; kinds with a picture for every level: how to load them
const made=[];export const PARTS=[]; // what a kind's room is made of, with fine shapes
const ROOMS=[]; // what each kind's figures are called and how they are used
// What a room is made of, see AGENTS.md: {wall, decor, roof, pictures, figure, skin, alive, whole, row, last, solo, first, colours, perRun}.
// Only figure is needed. again: makes the same once more, with finer shapes for the roof. It returns the room's number
export const addRoom=(x,again)=>{const a=ROOM.length,K={row:[],colours:x.colours,perRun:x.perRun,any:x.any},own={figure:x.figure,skin:x.skin,whole:x.whole};ROOM.push(x.wall||'#b9a7d6');if(x.pictures)PICS[a]=x.pictures;ALIVE[a]=x.alive&&[x.alive].flat();
 G['dec'+a]=x.decor||sec(1.45,R-.02,FULL,.03,.125,'#f3ecff',0);CAP['dec'+a]=PER+1;
 const add=(name,p)=>{if(!p)return;const f={whole:p.whole};if(p.figure){f.fixed='fig'+a+name;G[f.fixed]=p.figure;CAP[f.fixed]=PER}if(p.skin){f.skin='fig'+a+name+'_skin';G[f.skin]=p.skin;CAP[f.skin]=PER}return f};
 K.solo=add('solo',x.solo||own);K.row=(x.row||[]).map((p,i)=>add('row'+i,p));K.first=add('first',x.first);K.last=add('last',x.last);
 if(x.second){const p=x.second,f='fig'+a+'second';K.second=[f];G[f]=p.figure;CAP[f]=PER;p.tints.forEach((g,i)=>{G[f+i]=g;CAP[f+i]=PER;K.second.push(f+i)});G['dec'+a+'second']=p.decor||G['dec'+a];CAP['dec'+a+'second']=PER;SECOND[a]=true}ROOMS.push(K);
 PARTS[a]=()=>made[a]??=again?.()||x;ROOFS[a]??=()=>{const y=PARTS[a]();return y.roof||at(y.figure.clone(),0,0,0,0,0,0,5)};return a};
// the figure of room q in a run from l to e
const pick=(K,l,e,q,k)=>K.row.length&&(e>l||K.any)?q===e&&K.last||q===l&&K.first||(q===e&&!K.any?K.solo:K.row[k%K.row.length]):K.solo;
// for games without a room: an arcade machine in the colour of the game
export const arcade=color=>{const m=(w,h,d,x,y,z,c,b=.03,rx=0)=>paint(at(rbox(w,h,d,b),x,y,z,rx),c);return{wall:'#'+new THREE.Color(color).lerp(new THREE.Color('#fff'),.45).getHexString(),
 figure:mergeGeometries([m(.4,.58,.26,0,.29,0,color),m(.44,.1,.3,0,.56,.01,'#ffd23f'),m(.3,.2,.03,0,.41,.13,'#1b1238',.01,-.12),m(.09,.09,.03,0,.41,.15,'#7ef0c0',.01,-.12),m(.4,.05,.14,0,.25,.17,'#fff',.02,.2),paint(at(sph(.03,8,6),-.1,.31,.18),'#ff4d6d'),paint(at(sph(.022,8,6),.06,.285,.19),'#5cc4ff'),paint(at(sph(.022,8,6),.13,.285,.19),'#ffd23f')])}};
// what a game's own room.js gets to build with
export const TOOLS={THREE,mergeGeometries,paint,at,sph,cyl,tor,rbox,dome,stick,sec,loft,hang,along,rnd,R,FLOOR,FULL,STEP,RISE};
Object.assign(FINE,{...TOOLS,...FINE});for(const id of KINDS)addRoom(BUILT[id](TOOLS),()=>BUILT[id](FINE));

// a game's figure is made as large as fits between floor, ceiling and walls, and stands near the front edge: its size and its distance from the middle
const boxes={},fit=(f,w)=>{const b=boxes[f]??=(G[f].computeBoundingBox(),G[f].boundingBox),s=Math.min(1.1,.54/b.max.y,.4*w/Math.max(b.max.x,-b.min.x),.4*w/(b.max.z-b.min.z));return[s,(R-.04)*w-b.max.z*s]};

/* ---- the figures of a run of rooms ---- */
// seen(q): is room q on the side of the camera? a: the kind; l to e the first and last room of the run; n rooms stand; pic: the picture of a room, if it has one; o the number of the tower's first room; pop: 0 to 1 while the last one jumps out
// the colour that the rooms of a run have, or the one of room k alone
export const colourOf=(a,first,k)=>{const K=ROOMS[a];return K.colours?.[Math.floor(rnd((K.perRun?first:k)*3+a)*K.colours.length)]||'#fff'};
export const figures=({put,T,seen=()=>true,a,l,e,n,o,t,pop,pic})=>{const id=o+l,K=ROOMS[a],shade=k=>K.colours?.[Math.floor(rnd(k*3+a)*K.colours.length)],grows=a===0&&e===n-1&&pop<1;
 for(let q=Math.max(l,T.lo);q<=Math.min(e,T.hi);q++){const z=BASE+q*RISE,w=wide(t,z+.3),g=q*STEP,last=q===n-1,p=last?Math.max(.001,Math.min(1.04,pop)):1,k=o+q;if(grows&&q>=e-1||!seen(q))continue;
  const c=pic(k,last),f=pick(K,l,e,q,k);
  // the second room of a win with a picture: there is only one picture, so something else in its colours stands here
  if(c?.tones){K.second.forEach((x,i)=>put(T,x,g,0,z+.155*(1-p),w,i?c.tones[(i-1)%c.tones.length]:'#fff',p));continue}
  // a gallery: the picture hangs on the wall, which stands further forward there, and a small figure looks after it
  if(c){put(T,'board',g,1.725*w,z+.42,.72*Math.min(1,w*1.1),'#fff');put(T,'pic',g,1.725*w,z+.42,.72*Math.min(1,w*1.1),c);if(f.fixed)put(T,f.fixed,g+.19,(R-.13)*w,z+.157+.19/STEP*RISE,p*.36,'#fff');continue}
  const[s,d]=f.whole?[w,0]:fit(f.fixed,w),y=z+(f.whole?.155*(1-p):.157);if(f.skin)put(T,f.skin,g,d,y,s,shade(K.perRun?id:k),p*(f.whole?1:s));if(f.fixed)put(T,f.fixed,g,d,y,s,'#fff',p*(f.whole?1:s))}
 // the head of the snake; while the snake grows, its front end is made of beads
 if(a===0){const c=shade(id),end=grows?(e===l?l+BUILT.TAIL+.06+(BUILT.HEAD-BUILT.TAIL-.06)*pop:e-1+BUILT.HEAD+pop):e+BUILT.HEAD,pt=u=>{const y=BASE+u*RISE,[r,h]=BUILT.wave(u-Math.round(u));return[u*STEP,r*wide(t,y+.3),y+h]};
  if(grows)for(let u=e===l||e-1===l?Math.max(l,e-1)+(e===l?BUILT.TAIL:BUILT.TAIL):e-1.5,i=u;u<end;u+=.03)put(T,'bead',...pt(u),BUILT.THICK*(e-1<=l?Math.sqrt(Math.min(1,(u-i+.01)/.16)):1),c);
  if(e>=T.lo&&e<=T.hi&&seen(e)){const[g,r,y]=pt(end),s=(e===l?Math.max(.01,Math.min(1,pop*1.3)):1)*Math.min(1,wide(t,y)*1.12);put(T,'head',g,r,y+.02,s,c);put(T,'eyes',g,r,y+.02,s,'#fff')}}
};

/* ---- the umbrellas of the newcomers; the people are in people.js ---- */
export const WEAR=['#ff6b6b','#ffd23f','#5cc4ff','#8be04e','#ff9ad5','#ffffff','#b48cff','#ff9a3d'];
export const BROLLY=mergeGeometries([paint(new THREE.SphereGeometry(.27,16,6,0,Math.PI*2,0,Math.PI*.42).translate(0,.36,0),'#fff'),paint(at(cyl(.011,.011,.42,6),0,.42,0),'#8a6a4a')]);
