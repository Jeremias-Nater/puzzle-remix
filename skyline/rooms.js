// Everything that has a shape: the room of every game, roofs, shops and people, and the colours by time of day.
// Rooms are drawn as instances: one geometry (G, or LOW when the tower is small on the screen) for all rooms of a tower.
import * as THREE from './three.js';
import {mergeGeometries,toCreasedNormals,RoundedBoxGeometry} from './three.js';
import {PER,RING,opens} from './rules.js';
export const rnd=n=>{let x=Math.imul(n+11,2654435761)>>>0;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;return((x^x>>>13)>>>0)/2**32};
export const FH=.86,STEP=Math.PI*2/RING,R=2,RISE=FH/RING,HT=PER*RISE+FH,BASE=1.08;
const SHAPE=[h=>1.12-.3*h,h=>1+.13*Math.cos(h*Math.PI*2),h=>.86+.3*Math.sin(h*Math.PI*.92+.15),h=>1.02,h=>1.18-.42*h*h];
export const wide=(t,y)=>SHAPE[t%5](Math.min(1,Math.max(0,y/HT)));

/* ---- looks ---- */
export const LOOK={
 clay:{sky:['#79c6ea','#d9eef0','#ffe6c9'],ground:'#a9d69b',far:'#dcd3dc',fog:'#ffe6c9',sun:['#fff0d8',2.5],hemi:['#eaf6ff','#e9b99a',1.55],tower:['#f0826a','#f4bd4f','#5db5a4','#5f97db','#b583d1'],leaf:'#5fae6c',core:.72,exp:1,puff:'#fff6ea'},
 dusk:{sky:['#9b98e0','#f3a3a3','#ffd09a'],ground:'#8fae7a',far:'#c98f9b',fog:'#ffc08c',sun:['#ffab6b',2.5],hemi:['#e2d6ff','#e59a80',1.75],tower:['#d8604f','#dc9a3f','#4a9a92','#4f7ccc','#9a68c4'],leaf:'#4c8a62',core:.6,exp:1,puff:'#ffe3c2'},
 night:{sky:['#090524','#251063','#b13c8f'],ground:'#150b3a',far:'#1b1050',fog:'#7a2c86',sun:['#a9b4ff',1.7],hemi:['#7a78ff','#c23f9c',1.5],tower:['#5a3fd0','#2f5fd0','#8a35b8','#2277b8','#b03a8c'],leaf:'#1d3a66',core:.4,exp:1.05,puff:'#ffd98a'}};

/* ---- shapes ---- */
export const paint=(g,c)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const n=g.attributes.position.count,k=new THREE.Color(c),a=new Float32Array(n*3);for(let i=0;i<n;i++)k.toArray(a,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
export const at=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1)=>g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),Array.isArray(s)?new THREE.Vector3(...s):new THREE.Vector3(s,s,s)));
export const sph=(r,a=14,b=10)=>new THREE.SphereGeometry(r,a,b),cyl=(a,b,h,n=16)=>new THREE.CylinderGeometry(a,b,h,n),tor=(r,t,a=8,b=26,arc=Math.PI*2)=>new THREE.TorusGeometry(r,t,a,b,arc),rbox=(x,y,z,r)=>new RoundedBoxGeometry(x,y,z,1,r);
const slope=g=>{const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+Math.atan2(p.getX(i),p.getZ(i))/STEP*RISE);return g};
export const sector=(r0,r1,half,h,bev,n=5)=>{const s=[];for(let i=0;i<=n;i++){const a=-half+2*half*i/n;s.push(new THREE.Vector2(Math.sin(a)*r1,-Math.cos(a)*r1))}for(let i=n;i>=0;i--){const a=-half+2*half*i/n;s.push(new THREE.Vector2(Math.sin(a)*r0,-Math.cos(a)*r0))}
 let g=new THREE.ExtrudeGeometry(new THREE.Shape(s),{depth:h-2*bev,bevelEnabled:bev>0,bevelSize:bev,bevelThickness:bev,bevelOffset:-bev,bevelSegments:2,curveSegments:1});g.translate(0,0,bev);g.rotateX(-Math.PI/2);g=toCreasedNormals(g,.75);return slope(paint(g,'#fff'))};
const eyes=(x,y,z,s,gap)=>[-1,1].flatMap(q=>[paint(at(sph(.085*s,10,8),x+q*gap,y,z),'#fff'),paint(at(sph(.05*s,8,6),x+q*gap+.012*s,y,z+.052*s),'#1d1430')]);
// a block is an open room: frame (floor and lintel), side posts only where a run starts or ends, back wall, furniture
const sec=(r0,r1,half,h,y,c='#fff',bev=.03,n=5)=>paint(sector(r0,r1,half,h,bev,n).translate(0,y,0),c);
export const FULL=STEP/2+.001,FLOOR=.13,LINTEL=.11;const shade=g=>{const p=g.attributes.position,c=g.attributes.color;for(let i=0;i<p.count;i++){const y=p.getY(i)/FH,v=.66+.34*Math.min(1,Math.max(0,1.25-Math.abs(y-.45)*1.3));c.setXYZ(i,c.getX(i)*v,c.getY(i)*v,c.getZ(i)*v)}return g};
const post=(d,bev=.03,n=2)=>{const a=d*(STEP/2-.05);return sec(1.5,R+.025,.044,FH-.15,.09,'#f3f3f3',bev,n).rotateY(a).translate(0,a/STEP*RISE,0)};
const onArc=(x,out=0)=>Math.sqrt((R+out)**2-x*x);
const frame=mergeGeometries([sec(1.05,R,STEP/2-.004,FLOOR,0,'#dcdcdc'),sec(1.05,R+.05,STEP/2-.004,LINTEL,FH-LINTEL-.01,'#fff',.045),sec(1.05,1.5,FULL,FH-.15,.1,'#999',0)]);
const dome=(x,y,z,r,c,sq=1,n=9)=>paint(at(sph(r,n,7),x,y,z,0,0,0,[1,sq,1]),c),stick=(x,y,z,r,h,c)=>paint(at(cyl(r,r,h,8),x,y+h/2,z),c);
const DEC=[
 mergeGeometries([...Array.from({length:11},(_,i)=>{const x=-.45+i*.09,h=.07+rnd(i+4)*.08;return paint(at(new THREE.ConeGeometry(.045,h,5),x,FLOOR+h/2-.01,onArc(x,-.05-rnd(i)*.06),0,0,(rnd(i+9)-.5)*.5),i%3?'#5dbb63':'#7ed67a')}),...[-.4,-.24,.1,.28,.43].map((x,i)=>dome(x,.68+rnd(i)*.03,onArc(x,-.1),.075+rnd(i+3)*.045,i%2?'#4fae5c':'#6cc873',.8)),stick(.37,FLOOR,1.8,.03,.1,'#fff3e0'),dome(.37,FLOOR+.11,1.8,.085,'#ff6b5e',.75),dome(.34,FLOOR+.16,1.86,.018,'#fff'),dome(.41,FLOOR+.15,1.86,.016,'#fff')]),
 mergeGeometries([sec(1.45,R+.33,FULL,.09,FLOOR-.03,'#86d46b',0,6),sec(R+.31,R+.35,FULL,.1,FLOOR-.04,'#eedfc2',0,6),...[[-.3,.56,.09],[-.2,.58,.11],[-.09,.555,.08],[.3,.47,.06],[.38,.485,.075]].map(q=>dome(q[0],q[1],1.58,q[2],'#fff',.7))]),
 mergeGeometries([sec(1.45,R+.2,FULL,.08,FLOOR-.02,'#fdf6ff',0,6),...[[-.38,'#ffd23f'],[.38,'#58c8ff']].flatMap(([x,c])=>[paint(at(cyl(.035,.105,.17,12),x,FLOOR+.145,1.83),c),stick(x,FLOOR+.22,1.83,.035,.08,'#f4fbff'),paint(at(tor(.038,.014,5,10),x,FLOOR+.3,1.83,Math.PI/2),'#fff')]),...[[-.2,.6,.035],[-.27,.5,.025],[.2,.56,.04],[.27,.63,.022],[.05,.63,.028]].map(q=>dome(q[0],q[1],1.6,q[2],'#e9dcff'))]),
 mergeGeometries([sec(1.45,R+.4,FULL,.09,FLOOR-.03,'#565d78',0,6),sec(1.5,1.56,FULL,.07,.36,'#ffd23f',0,6),sec(R+.38,R+.42,FULL,.1,FLOOR-.04,'#c3cada',0,6),...[-.27,.27].map(x=>paint(at(rbox(.26,.02,.035,.008),x,FLOOR+.066,onArc(x,.24),0,x/R),'#fff')),paint(at(rbox(.5,.045,.1,.02),0,.665,1.78),'#fff6cf')]),
 mergeGeometries([[.12,.19,1.78,'#b87a48'],[.31,.185,1.76,'#a56a3b'],[.495,.19,1.78,'#b07343']].map(([y,h,q,c])=>sec(1.45,q,FULL,h,y,c,0,4)).concat([-.36,.36].flatMap(x=>[.2,.6].map(y=>dome(x,y,1.75,.02,'#7a4b26')))))];
DEC[0]=mergeGeometries([DEC[0],sec(1.45,1.52,FULL,.02,.3,'#4c9a63',0)]);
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
// the furniture along the back walls
{const bar=(x,y,w,h,c,o=0,rz=0)=>{const g=new THREE.BoxGeometry(w,h,.025);if(rz)g.rotateZ(rz);return paint(hang(g,x,y,o),c)},disc=(x,y,q,c,o=0,h=.02,n=14)=>paint(hang(cyl(q,q,h,n).rotateX(Math.PI/2),x,y,o),c),add=(i,...l)=>{DEC[i]=mergeGeometries([DEC[i],...l.flat()])},
 flask=(x,y,z,c,q=1)=>[paint(at(cyl(.02*q,.055*q,.09*q,10),x,y+.045*q,z),c),paint(at(cyl(.017*q,.017*q,.05*q,8),x,y+.11*q,z),'#f4fbff')];
 // garden: a picket fence and the sun
 add(0,[-.42,-.3,-.18,-.06,.06,.18,.3,.42].map(x=>bar(x,.3,.06,.3,'#f6efe0',.02)),disc(-.2,.6,.075,'#ffe066'));
 // village: hills and far little houses behind the street
 add(1,[[-.36,.2,'#7ccf86'],[-.05,.26,'#69c077'],[.32,.22,'#7ccf86']].map(([x,q,c])=>paint(hang(new THREE.SphereGeometry(q,12,6,0,Math.PI*2,0,Math.PI/2).scale(1.1,.95,.3),x,.17),c)),[[-.3,.4,'#ffe3b0'],[.27,.4,'#ffd0c0']].map(([x,y,c])=>bar(x,y,.1,.09,c,.05)),[[-.3,.47],[.27,.47]].map(([x,y])=>paint(hang(new THREE.ConeGeometry(.085,.07,4).rotateY(Math.PI/4),x,y,.05),'#e8604c')));
 // laboratory: a shelf full of flasks
 add(2,sec(1.5,1.63,FULL,.025,.47,'#fff',0,5),[[-.42,'#ff7fc0'],[-.31,'#6fe08a'],[-.2,'#ffd23f'],[.2,'#ff9a3d'],[.31,'#58c8ff'],[.42,'#b48cff']].flatMap(([x,c],i)=>flask(Math.sin(x/1.57)*1.57,.495+x/(R*STEP)*RISE,Math.cos(x/1.57)*1.57,c,i%2?1.15:.95)));
 // garage: tyres, a tool chest, a round road sign and a checked stripe
 add(3,[0,1,2].map(i=>paint(at(tor(.075,.034,7,14),-.36,.235+i*.065,1.66,Math.PI/2),'#2b2638')),paint(at(rbox(.2,.2,.13,.02),.33,.28,1.67),'#e9455a'),[.23,.29,.35].map(y=>paint(at(new THREE.BoxGeometry(.12,.014,.01),.33,y,1.74),'#ffe9ec')),disc(.02,.56,.085,'#ff5a5a',.01),disc(.02,.56,.055,'#fff',.02),Array.from({length:12},(_,i)=>bar(-.44+i*.08,.44+(i%2)*.03-.015,.08,.03,i%2?'#fff':'#2b2638')));
 // workshop: tools on the wall, a crate and a tin of screws
 add(4,bar(-.33,.64,.035,.17,'#d98b4a',.02,.25),bar(-.355,.7,.13,.05,'#8f9bb0',.03,.25),bar(-.08,.65,.03,.15,'#8f9bb0',.02,-.3),paint(hang(tor(.035,.014,5,10,4.6).rotateZ(.4),-.105,.72,.02),'#8f9bb0'),bar(.22,.65,.24,.07,'#c9d2e0',.02,.12),bar(.36,.67,.07,.1,'#e9455a',.03,.12),paint(at(rbox(.2,.15,.14,.012),-.33,.24,1.64),'#e8b06a'),paint(at(cyl(.06,.055,.11,12),.34,.22,1.68),'#7fd0e8'));}
const wall=mergeGeometries([shade(sec(1.4,1.5+.02,FULL,FH-.19,.1,'#fff',0,5)),sec(1.5,1.535,FULL,.028,.33,'#fff',0,5),sec(1.5,1.525,FULL,.17,.155,'#d6cfdc',0,5)]);
const wheel=(x,z)=>[paint(at(cyl(.105,.105,.09,16),x,.1,z,Math.PI/2),'#2a2235'),paint(at(cyl(.05,.05,.1,10),x,.1,z,Math.PI/2),'#dfe5f0')];
const carG=mergeGeometries([paint(at(rbox(.74,.19,.36,.08),0,.2,0),'#fff'),paint(at(rbox(.42,.18,.31,.07),-.04,.35,0),'#3d4f72'),paint(at(rbox(.36,.05,.29,.025),-.04,.445,0),'#fff'),paint(at(rbox(.03,.17,.32,.01),-.03,.355,0),'#fff'),paint(at(rbox(.05,.05,.3,.02),.36,.14,0),'#e8ecf5'),paint(at(rbox(.05,.05,.3,.02),-.36,.14,0),'#e8ecf5'),...[-.23,.23].flatMap(x=>[...wheel(x,-.15),...wheel(x,.15)]),dome(.35,.235,.12,.04,'#fff2a8'),dome(.35,.235,-.12,.04,'#fff2a8'),dome(-.355,.235,.12,.034,'#ff5a5a')]);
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
const wave=(u,out=0)=>[R-.03+.07*Math.cos(u*Math.PI*2)*(1-out)+.29*out,FH/2+.01+.09*Math.sin(u*Math.PI*2)*(1-out)],easeOut=x=>{const k=Math.min(1,Math.max(0,x));return k*k*(3-2*k)},THICK=.158;
const skin=(u,v)=>{const top=Math.sin(v),spot=Math.cos(u*Math.PI*8)*.5+top*.75;return top<-.45?1.18:spot>.62?.74:1};
const snake=(tail,neck)=>low=>loft(u=>{const[r,y]=wave(u,neck?easeOut((u+.25)/.42):0),k=tail?Math.sqrt(Math.min(1,Math.max(0,(u+.24)/.3))):1;return[r,y,THICK*k,THICK*k]},{from:tail?-.239:-.5,to:neck?.17:.5,n:low?5:20,m:low?5:12,tint:low?0:skin});
const SNAKE={tail:snake(1,0),mid:snake(0,0),neck:snake(0,1),solo:snake(1,1)};
export const G={
 ...Object.fromEntries(Object.entries(SNAKE).map(([k,f])=>['snake_'+k,f()])),
 frame,postL:post(-1),postR:post(1),wall,dec0:DEC[0],dec1:DEC[1],dec2:DEC[2],dec3:DEC[3],dec4:DEC[4],
 gate:mergeGeometries([stick(.4,FLOOR+.06,R+.2,.035,.2,'#e9ecf4'),...[0,1,2,3].map(i=>paint(at(rbox(.085,.05,.05,.015),.4,FLOOR+.3+i*.08,R+.2,0,0,Math.PI/2),i%2?'#fff':'#ff4d6d'))]),
 bead:paint(sph(1,10,6),'#fff'),
 head:mergeGeometries([paint(at(sph(.27,18,14),0,0,0,0,0,0,[1.12,.96,.9]),'#fff'),...eyes(.05,.07,.22,1.05,.12)]),
 pipe:slope(paint((()=>{const g=new THREE.TorusGeometry(R+.02,.06,8,8,STEP);g.rotateX(Math.PI/2);g.rotateY(Math.PI/2-STEP/2);const p=g.attributes.position;let x=0,z=0;for(let i=0;i<p.count;i++){x+=p.getX(i);z+=p.getZ(i)}return g.rotateY(-Math.atan2(x,z))})(),'#fff')),
 plank:mergeGeometries([loft(()=>[R+.1,.425,.045,.135,.35],{n:6,m:16}),...[.35,.41,.49].map((y,i)=>sec(R+.1,R+.149,FULL,.01,y,i%2?'#d2c4b4':'#c4b4a2',0,6))]),
 screw:mergeGeometries([paint(at(cyl(.27,.27,.05,24),0,0,.02,Math.PI/2),'#8d97aa'),paint(at(new THREE.SphereGeometry(.24,20,8,0,Math.PI*2,0,Math.PI/2),0,0,.04,Math.PI/2,0,0,[1,.5,1]),'#f4f6fb'),paint(at(rbox(.3,.075,.05,.015),0,0,.145),'#5d6679'),paint(at(rbox(.075,.3,.05,.015),0,0,.146),'#5d6679')]),
 hole:at(mergeGeometries([paint(at(cyl(.42,.46,.16,26),0,0,-.05,Math.PI/2),'#6cbf58'),paint(at(tor(.34,.075,10,30),0,0,.05),'#ffcf3f'),paint(at(new THREE.CircleGeometry(.33,28),0,0,.05),'#12082a'),paint(at(tor(.235,.03,6,28),0,0,.055),'#7a4be0'),paint(at(tor(.14,.018,6,24),0,0,.055),'#4b2a94'),...[[.05,.2,.02],[-.17,.08,.015],[.12,-.15,.017],[-.06,-.06,.012],[.2,.03,.011]].map(([x,y,q])=>dome(x,y,.065,q,'#fff3c4',1,6))]),0,0,0,-.25),
 house:mergeGeometries([paint(at(rbox(.34,.32,.28,.03),0,.16,0),'#fff6e6'),paint(at(cyl(0,.32,.24,4),0,.43,0,0,Math.PI/4),'#ff6b4a'),paint(at(new THREE.BoxGeometry(.1,.17,.02),0,.09,.145),'#a9713f')]),
 tree:mergeGeometries([paint(at(cyl(.04,.05,.18,8),0,.09,0),'#9a6a41'),paint(at(sph(.2,12,9),0,.33,0,0,0,0,[1,1.12,1]),'#4fb56a')]),
 berry:mergeGeometries([paint(at(cyl(.2,.03,.34,14),0,.17,0),'#f0394f'),paint(at(sph(.2,14,8),0,.33,0,0,0,0,[1,.5,1]),'#f0394f'),paint(at(new THREE.ConeGeometry(.17,.13,5),0,.45,0),'#3fa355')]),
 vial:mergeGeometries([paint(at(new THREE.CapsuleGeometry(.185,.1,6,16),0,-.01,0),'#fff'),paint(at(cyl(.186,.186,.14,18),0,.13,0),'#f2fbff'),paint(at(tor(.18,.035,7,20),0,.215,0,Math.PI/2),'#fff'),...[-1,1].flatMap(q=>[dome(q*.07,-.02,.172,.034,'#241335'),dome(q*.07+.01,-.005,.2,.011,'#fff')]),paint(at(new THREE.TorusGeometry(.036,.011,5,8,Math.PI),0,-.065,.18,0,0,Math.PI),'#241335')]),
 cork:paint(at(cyl(.14,.12,.13,14),0,.27,0),'#d9a066'),
 car:carG,
 // a pixel picture on its board; the plane takes its picture from skyline.js
 board:mergeGeometries([paint(at(rbox(.62,.62,.06,.03),0,0,-.035),'#fff'),paint(at(new THREE.BoxGeometry(.565,.565,.01),0,0,-.002),'#17112e')]),pic:(()=>{const g=new THREE.PlaneGeometry(.54,.54).toNonIndexed(),uv=g.attributes.uv.clone();return at(paint(g,'#fff').setAttribute('uv',uv),0,0,.006)})(),
 // shops: an awning in the shop's colour with white stripes, and a round sign at the side
 awnC:mergeGeometries([-2,0,2].map(q=>strip(q))),awnW:mergeGeometries([-1,1].map(q=>strip(q))),deck:sec(1.2,1.84,STEP/2-.03,.03,FH-.015,'#fff',0,4),
 pot:mergeGeometries([paint(at(cyl(.11,.085,.13,10),0,.065,0),'#f3e3cf'),dome(0,.2,0,.125,'#58b866'),dome(.07,.25,.03,.07,'#74cf74'),dome(-.05,.28,.03,.035,'#ff8fb8'),dome(.05,.3,-.02,.03,'#ffd34f')]),
 ...Object.fromEntries(SIGN.map((g,i)=>['sign'+i,mergeGeometries([stick(0,.13,-.02,.012,.1,'#5b4a68'),paint(at(cyl(.15,.15,.035,22),0,0,-.03,Math.PI/2),'#fffaf0'),paint(at(tor(.15,.018,6,24),0,0,-.015),'#5b4a68'),...g])]))};
// the same pieces with few triangles, for when the tower is small on the screen
const bx=(x,y,z,w,h,d,c)=>paint(at(new THREE.BoxGeometry(w,h,d),x,y,z),c),sl=(a,b,h,y,c)=>sec(a,b,FULL,h,y,c,0,2);
export const LOW={...Object.fromEntries(Object.entries(SNAKE).map(([k,f])=>['snake_'+k,f(1)])),board:bx(0,0,-.035,.62,.62,.06,'#fff'),frame:mergeGeometries([sl(1.05,R,FLOOR,0,'#dcdcdc'),sl(1.05,R+.05,LINTEL,FH-LINTEL-.01,'#fff')]),bead:paint(sph(1,5,4),'#fff'),postL:post(-1,0,1),postR:post(1,0,1),wall:shade(sl(1.4,1.52,FH-.19,.1,'#fff')),
 dec0:mergeGeometries([sl(1.45,1.92,.09,FLOOR-.03,'#5dbb63'),sl(1.45,1.85,.06,.62,'#5dbb63')]),dec1:sl(1.45,R+.35,.1,FLOOR-.04,'#8ed376'),dec2:sl(1.45,R+.2,.08,FLOOR-.02,'#fdf6ff'),dec3:mergeGeometries([sl(1.45,R+.38,.1,FLOOR-.04,'#565d78'),sl(R+.38,R+.42,.1,FLOOR-.04,'#c3cada')]),dec4:sl(1.45,R-.03,.57,.12,'#dd9b58'),
 gate:bx(.4,.45,R+.2,.06,.5,.06,'#ff9db0'),head:mergeGeometries([paint(at(sph(.27,9,6),0,0,0,0,0,0,[1.12,.96,.9]),'#fff'),bx(-.08,.07,.25,.08,.1,.06,'#1d1430'),bx(.17,.07,.23,.08,.1,.06,'#1d1430')]),
 pipe:(()=>{const g=new THREE.TorusGeometry(R+.02,.06,4,2,STEP);g.rotateX(Math.PI/2);g.rotateY(Math.PI/2-STEP/2);const p=g.attributes.position;let x=0,z=0;for(let i=0;i<p.count;i++){x+=p.getX(i);z+=p.getZ(i)}return slope(paint(g.rotateY(-Math.atan2(x,z)),'#fff'))})(),
 plank:sl(R+.05,R+.145,.27,.29,'#fff'),
 screw:mergeGeometries([paint(at(cyl(.26,.26,.14,12),0,0,.06,Math.PI/2),'#eef1f7'),bx(0,0,.135,.3,.08,.02,'#5d6679'),bx(0,0,.136,.08,.3,.02,'#5d6679')]),
 hole:at(mergeGeometries([paint(at(cyl(.42,.46,.16,12),0,0,-.05,Math.PI/2),'#6cbf58'),paint(at(tor(.34,.08,5,16),0,0,.05),'#ffcf3f'),paint(at(new THREE.CircleGeometry(.33,14),0,0,.055),'#12082a')]),0,0,0,-.25),
 house:mergeGeometries([bx(0,.16,0,.34,.32,.28,'#fff6e6'),paint(at(new THREE.ConeGeometry(.32,.24,4),0,.43,0,0,Math.PI/4),'#ff6b4a')]),tree:mergeGeometries([bx(0,.09,0,.08,.18,.08,'#9a6a41'),paint(at(sph(.2,7,5),0,.33,0),'#4fb56a')]),
 vial:mergeGeometries([paint(at(cyl(.185,.14,.43,9),0,-.02,0),'#fff'),paint(at(cyl(.21,.21,.05,9),0,.21,0),'#fff'),bx(-.07,-.02,.17,.05,.06,.03,'#241335'),bx(.07,-.02,.17,.05,.06,.03,'#241335')]),
 car:mergeGeometries([bx(0,.2,0,.74,.19,.36,'#fff'),bx(-.04,.35,0,.4,.14,.3,'#3d4f72'),bx(-.04,.44,0,.36,.05,.29,'#fff'),bx(0,.09,0,.58,.12,.38,'#2a2235')])};
export const CAST=/^(frame|bead|snake_\w+|plank|head|house|tree|car|hole|dec1|dec3|fig\w+)$/;
export const SIGNS=SIGN.length,AWN=['#f0506e','#3fa7e0','#ffb52e','#46b98a','#9a6fe0','#ff7f4d','#e868a8'];
export const CAP={board:PER,pic:PER,awnC:60,awnW:60,deck:RING,pot:RING,plank:PER,snake_tail:PER,snake_mid:PER,snake_neck:PER,snake_solo:PER,...Object.fromEntries(SIGN.map((_,i)=>['sign'+i,20])),frame:PER+1,postL:PER+1,postR:PER+1,wall:PER+1,dec0:PER+1,dec1:PER+1,dec2:PER+1,dec3:PER+1,dec4:PER+1,gate:PER,bead:90,head:PER,pipe:PER,screw:PER,hole:PER,house:PER,tree:PER,berry:200,vial:PER,cork:200,car:PER};
// roofs stand on y=0, about 4 high
const coil=[];for(let i=0;i<70;i++){const u=i/69,a=u*Math.PI*5.2,r=1.35*(1-u*.72);coil.push(paint(at(sph(.42-.1*u,12,9),Math.sin(a)*r,.4+u*2.3,Math.cos(a)*r),i%8<4?'#8fdc4e':'#ffd23f'))}
{const h=mergeGeometries([paint(sph(.27,18,14),'#8fdc4e'),...eyes(0,.09,.2,1.1,.12)]);coil.push(at(h,0,3.05,.35,0,0,0,2.2))}
export const ROOF=[mergeGeometries(coil),
 mergeGeometries([paint(at(cyl(.16,.3,1.3,14),0,.65,0),'#8a63e6'),paint(at(tor(1.65,.3,14,44),0,1.8,0,Math.PI/2-.32),'#ffcf3f'),paint(at(new THREE.CylinderGeometry(1.6,1.2,.3,36),0,1.78,0,-.32),'#12082a'),paint(at(tor(1.05,.09,8,36),0,1.92,.05,Math.PI/2-.32),'#7a4be0'),at(G.berry.clone(),.1,1.95,0,0,0,.3,2.6)]),
 mergeGeometries([paint(at(new THREE.LatheGeometry([[0,0],[1.45,0],[1.6,.25],[1.5,.55],[.5,2.3],[.5,3.1],[.66,3.2],[.5,3.3]].map(p=>new THREE.Vector2(...p)),30),0,0,0),'#ff86c2'),paint(at(cyl(.44,.38,.55,18),0,3.45,0),'#d9a066'),...eyes(0,.95,1.18,2,.32)]),
 at(carG.clone(),0,0,0,0,.5,0,4.3),
 mergeGeometries([paint(at(cyl(.62,.5,2.4,20),0,1.2,0),'#c5cedd'),...[.35,.85,1.35,1.85].map(y=>paint(at(tor(.62,.1,8,26),0,y,0,Math.PI/2+.12),'#eef2f8')),paint(at(cyl(1.5,.7,.6,30),0,2.65,0),'#f4f6fb'),paint(at(new THREE.BoxGeometry(2,.12,.4),0,2.95,0),'#6b7488'),paint(at(new THREE.BoxGeometry(.4,.12,2),0,2.951,0),'#6b7488')])];
ROOF.forEach(g=>g.computeBoundingSphere());
export const FIG=[['#ffdf4d','#ff9a45','#ff6f86','#58c8ff'],0,['#ff7fc0','#58c8ff','#ffd23f','#6fe08a','#ff9a3d'],['#ff6b6b','#ffd23f','#5cc4ff','#8be04e','#ff9ad5','#ffffff']];
const BOARD=['#ff8674','#ffd152','#5fcdb6','#76b7ff','#c9a0ff'];
export const ROOM=['#79c97c','#a8e2fb','#b79bea','#8790ad','#c98a4d']; // the back walls

/* ---- which room belongs to which game ---- */
export const KINDS=['snake','hole','fluid','car','screw']; // the rooms drawn here; their number is used in G (dec0 to dec4), ROOM and ROOF
export const ALIAS={parking:'car'}; // games whose id is not the name of their room
// what the message says when n levels of a game are in a row
export const RUN=[n=>({en:`Your snake is ${n} levels long`,de:`Deine Schlange ist ${n} Level lang`}),n=>({en:`Your street is ${n} levels long`,de:`Deine Strasse ist ${n} Level lang`}),n=>({en:`${n} tubes on one pipe`,de:`${n} Gläser an einem Rohr`}),n=>({en:`${n} cars in the queue`,de:`${n} Autos in der Schlange`}),n=>({en:`${n} screws in one plank`,de:`${n} Schrauben in einem Brett`})];
const WHOLE={}; // figures that are as wide as the room and reach its borders
const ROWS={}; // kinds with other figures in the rooms before the last one of a run, and how many
// A game can bring its own room: {wall, decor, figure, low, roof, row, last}, see AGENTS.md. Only figure is needed. It returns the room's number
export const LONG=/^fig\d+(r\d+|end)$/; // figures of a run; the first one comes out of the wall
export const PICS={}; // kinds with a picture for every level: how to load them
export const addRoom=({wall:c='#b9a7d6',decor,figure,low,roof,row,last,pictures})=>{const a=ROOM.length;if(pictures)PICS[a]=pictures;ROOM.push(c);G['dec'+a]=decor||sl(1.45,R+.07,.08,FLOOR-.02,'#f3ecff');LOW['dec'+a]=sl(1.45,R+.07,.08,FLOOR-.02,'#f3ecff');const add=(k,x)=>{const n='fig'+a+k;G[n]=x.figure;LOW[n]=x.low||x.figure;CAP[n]=PER;if(x.whole)WHOLE[n]=1};G['fig'+a]=figure;LOW['fig'+a]=low||figure;CAP['dec'+a]=CAP['fig'+a]=PER+1;
 if(row?.length){ROWS[a]=row.length;row.forEach((x,i)=>add('r'+i,x))}
 if(last)add('end',last);


 ROOF[a]=roof||at(figure.clone(),0,0,0,0,0,0,5);ROOF[a].computeBoundingSphere();return a};
// for games without a room: an arcade machine in the colour of the game
export const arcade=color=>{const m=(w,h,d,x,y,z,c,b=.03,rx=0)=>paint(at(rbox(w,h,d,b),x,y,z,rx),c);return{wall:'#'+new THREE.Color(color).lerp(new THREE.Color('#fff'),.45).getHexString(),
 figure:mergeGeometries([m(.4,.58,.26,0,.29,0,color),m(.44,.1,.3,0,.56,.01,'#ffd23f'),m(.3,.2,.03,0,.41,.13,'#1b1238',.01,-.12),m(.09,.09,.03,0,.41,.15,'#7ef0c0',.01,-.12),m(.4,.05,.14,0,.25,.17,'#fff',.02,.2),paint(at(sph(.03,8,6),-.1,.31,.18),'#ff4d6d'),paint(at(sph(.022,8,6),.06,.285,.19),'#5cc4ff'),paint(at(sph(.022,8,6),.13,.285,.19),'#ffd23f')]),
 low:mergeGeometries([bx(0,.29,0,.4,.58,.26,color),bx(0,.41,.14,.3,.2,.02,'#1b1238'),bx(0,.56,.01,.44,.1,.3,'#ffd23f')])}};
// what a game's own room.js gets to build with
export const TOOLS={THREE,mergeGeometries,paint,at,sph,cyl,tor,rbox,dome,stick,sec,loft,hang,along,rnd,R,FLOOR,FULL};

// a game's figure is made as large as fits between floor, lintel and posts, and stands at the front edge: its size and its distance from the middle
export const SPACE={high:FH-LINTEL-.01-.23,half:.33,front:.05}; // half: of the width between the posts, on a floor of normal width
const boxes={},fit=(f,w,shop)=>{const b=boxes[f]??=(G[f].computeBoundingBox(),G[f].boundingBox),s=Math.min(1.1,(SPACE.high-(shop?.05:0))/b.max.y,SPACE.half*w/(Math.max(b.max.x,-b.min.x)+.02),(R*.24*w+SPACE.front)/(b.max.z-b.min.z));return[s,R*w+SPACE.front-b.max.z*s]};

/* ---- the figures of a run of rooms ---- */
// a: the kind; white and steel: these colours as they look at this hour; l to e the first and last room of the run; n rooms stand; pic: the picture of a room, if it has one; o the number of the tower's first room; pop: 0 to 1 while the last one jumps out
export const figures=({put,T,C,a,l,e,n,o,t,pop,white,steel,pic})=>{const id=o+l;
  if(a===0){const cs=FIG[0].filter((_,i)=>i!==[2,0,9,3,9][t%5]),col=cs[Math.floor(rnd(id)*cs.length)],shop=opens(o+e+1),grows=e===n-1&&pop<1,end=grows?(e===l?l-.2+.37*pop:e-.83+pop):e+.17;
   // the head looks out in front of the room; while the snake grows, its front end is made of beads
   const pt=u=>{const y=BASE+u*RISE,[r,h]=wave(u,easeOut((u-end+.42)/.42));return[u*STEP,(r-R)+R*wide(t,y+.3),y+h]};
   const m=grows?Math.max(l,e-1):e+1;for(let q=Math.max(l,T.lo);q<Math.min(m,T.hi+1);q++){const z=BASE+q*RISE;put(T,'snake_'+(l===e?'solo':q===l?'tail':q===e?'neck':'mid'),q*STEP,0,z,wide(t,z+.3),col,1)}
   if(grows)for(let u=m===l?l-.2:m-.5;u<end;u+=.045)put(T,'bead',...pt(u),THICK*(m===l?Math.sqrt(Math.min(1,(u-l+.24)/.3)):1),col);
   const[g,r,y]=pt(end);put(T,'head',g,r,y-(shop?.07:0),(e===l?Math.max(.01,Math.min(1,pop*1.2)):1)*(shop?.8:1),col)}
  else for(let q=Math.max(l,T.lo);q<=Math.min(e,T.hi);q++){const z=BASE+q*RISE,w=wide(t,z+.3),r=R*w,g=q*STEP,last=q===n-1,p=last?Math.max(.001,pop):1,k=o+q,shop=opens(k+1);
   if(a===1){const s=shop?.57*Math.min(1,w*1.15):.77*Math.min(1,.8+.07*(q-l));if(q===e)put(T,'hole',g,shop?r-.1:r+.07+.24*s,z+.2+.46*s,p*s,'#fff');else put(T,['house','tree','berry'][k%3],g,shop?r-.17:r+.02,z+.2,p*.93,'#fff')}
   if(a===2){const c=FIG[2][Math.floor(rnd(id)*5)],s=.88,y=z+.205+.245*s,d=shop?r-.13:r-.03;if(q>l||e>l)put(T,'pipe',g,0,z+.37,w,C.clone().set(c).lerp(white,.15),1);put(T,'vial',g,d,y,p*s,c);if(q===e)put(T,'cork',g,d,y,p*s,'#fff')}
   if(a===3){const s=.9*Math.min(1,w*1.04);put(T,'car',shop?g+.03:g,r+.05+.2*s,z+.195,p*s,FIG[3][k%6]);if(q===e)put(T,'gate',g,0,z+(shop?.03:0),w,'#fff',p*(shop?.84:1))}
   if(a===4){put(T,'plank',g,0,z,w,BOARD[id%5],p);put(T,'screw',g,r+.15,z+.425,p*.7,steel)}
   if(a>4){const f='fig'+a+(q<e&&ROWS[a]?'r'+k%ROWS[a]:q>l&&G['fig'+a+'end']?'end':''),c=pic(k,last);
    if(c){const s=shop?.74:1,h=g+(shop?.085:-.045);put(T,'board',h,r+.13,z+.19+.32*s,s,'#efe9ff');put(T,'pic',h,r+.13,z+.19+.32*s,s,c);if(!shop)put(T,f,g+.185,r+.2,z+.215,p*.5,'#fff')}
    else if(WHOLE[f])put(T,f,g,0,z,w,'#fff',p);else{const[s,d]=fit(f,w,shop);put(T,f,g,d,z+.2,p*s,'#fff')}}}
};

/* ---- people ---- */
export const WEAR=['#ff6b6b','#ffd23f','#5cc4ff','#8be04e','#ff9ad5','#ffffff','#b48cff','#ff9a3d'],SKIN=['#ffdcc0','#e8b48c','#b97a52','#7d4e34'],HAIR=['#3a2318','#1d1430','#c98a3c','#8a3f22'];
export const PERSON={body:mergeGeometries([paint(at(new THREE.CapsuleGeometry(.078,.09,4,10),0,.175,0),'#fff'),...[-1,1].flatMap(q=>[paint(at(cyl(.03,.03,.08,7),q*.036,.06,0),'#5a5670'),paint(at(sph(.036,7,5),q*.036,.022,.012,0,0,0,[1,.65,1.3]),'#3a3550')])]),
 arm:paint(new THREE.CapsuleGeometry(.025,.09,3,6).translate(0,-.06,0),'#fff'),head:paint(at(sph(.082,12,9),0,.35,0),'#fff'),
 hair:mergeGeometries([paint(at(sph(.088,12,7),0,.372,-.012,-.25,0,0,[1,.82,1]),'#fff'),...[-1,1].map(q=>paint(at(sph(.013,6,5),q*.03,.345,.078),'#555'))]),
 brolly:mergeGeometries([paint(new THREE.SphereGeometry(.27,16,6,0,Math.PI*2,0,Math.PI*.42).translate(0,.36,0),'#fff'),paint(at(cyl(.011,.011,.42,6),0,.42,0),'#8a6a4a')])};
