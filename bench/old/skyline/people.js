// The residents of the skyline: round, cosy grown-ups with everyday clothes, all sorts of hair, hats, glasses and beards. PARTS holds one shape for
// every piece, drawn for everybody at once; person(id) says which pieces somebody has and in which colour. Feet at 0, the face looks along +z.
import * as THREE from './three.js';
import {rnd, paint, at, sph, cyl, tor, TOOLS} from './rooms.js';
const M=TOOLS.mergeGeometries,W='#fff',pick=(l,id,k)=>l[Math.floor(rnd(id*k+k)*l.length)],two=f=>[-1,1].map(f);
const lathe=(p,c=W,n=16,z=1)=>paint(new THREE.LatheGeometry([...p].reverse().map(q=>new THREE.Vector2(...q)),n).scale(1,1,z),c),cap=(r,l,c=W,n=9)=>paint(new THREE.CapsuleGeometry(r,l,3,n),c);
const on=(g,y,[a,b,c],x,h,out=0)=>{const z=c*Math.sqrt(Math.max(.05,1-(x/a)**2-(h/b)**2)),n=new THREE.Vector3(x/a/a,h/b/b,z/c/c).normalize();return at(g,x+n.x*out,y+h+n.y*out,z+n.z*out,-Math.asin(n.y),Math.atan2(n.x,n.z),0)};
const TONES=['#f6d3b6','#e9b993','#cf9468','#a86f48','#7d4f33','#5d3a28'],LOCKS=['#2a1c17','#3f2a1f','#6b4327','#a9743c','#d8b06a','#8f3f22','#8d8a8c','#dcdad8'];
const BRIGHT=['#e8574f','#f0b53a','#3f93cf','#5aa65a','#e487a6','#8a70c4','#ee8b45','#38a596','#f4efe4'],JEANS=['#3f5f92','#2f3f5e','#6a5546','#4a4a55','#8a8f9c','#c2ad8a'];
// b: hip, s: shoulder, h: middle of the head, A: half axes of the head, m and f: half widths of shoulder, waist and hip of a man and a woman, z: how
// deep a body is, l: thickness of a leg, arm: where an arm hangs, its angle, thickness and length
const b=.13,s=.268,h=.362,A=[.066,.066,.064],m=[.076,.084,.079],f=[.066,.067,.074],z=.86,l=.031,arm={x:.073,y:.25,a:.3,r:.0235,n:.068},eye=.0082;
export const PARTS={},ARM=[arm.x,arm.y,arm.a];const neck=s-.012,add=(k,...g)=>{PARTS[k]=M(g.flat())};
const torso=([sw,ww,hw],o=0,to=b-.012)=>[[0,s+.012+o],[.026+o,s+.01+o],[sw*.72+o,s-.002+o],[sw+o,s-.03],[(sw+ww)/2+o,s-.07],[ww+o,b+.045],[hw+o,b+.006],[hw+o-.004,to],[0,to]],body=(x,c=W,o=0,to)=>lathe(torso(x,o,to),c,16,z);
const front=(x,y,o=0)=>{const p=torso(x,o);for(let i=0;i<p.length-1;i++)if(y<=p[i][1]&&y>=p[i+1][1]){const k=(p[i][1]-y)/((p[i][1]-p[i+1][1])||1);return(p[i][0]+(p[i+1][0]-p[i][0])*k)*z}return m[0]*z};
// a head that gets narrower towards the chin
const skull=()=>{const g=sph(1,18,11),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),t=Math.max(0,-y);p.setXYZ(i,p.getX(i)*(1-.2*t*t),y*(1+.07*t),p.getZ(i)*(1-.08*t*t))}g.computeVertexNormals();return paint(at(g,0,h,0,0,0,0,A),W)};
// skin: head, ears, neck, nose
add('skin',skull(),two(q=>paint(at(sph(A[0]*.2,7,5),q*A[0]*.98,h-A[1]*.08,-.002,0,0,0,[.5,1.1,.8]),'#efdcd6')),paint(at(cyl(.02,.023,h-A[1]*.6-neck+.02,10),0,(h-A[1]*.6+neck)/2,-.002),'#ecdcd6'),[paint(at(sph(A[0]*.13,7,5),0,h-A[1]*.14,A[2]*1.0,.2,0,0,[.85,1.15,.9]),'#f4e2dc')]);
add('face',two(q=>on(paint(at(sph(eye,8,6),0,0,0,0,0,0,[1,1.3,.4]),'#2b2126'),h,A,q*A[0]*.38,A[1]*.04)),on(paint(at(tor(A[0]*.2,.0032,4,9,Math.PI*.7),0,0,0,0,0,Math.PI*1.15),'#8a4a40'),h,[A[0]*.9,A[1],A[2]*.99],0,-A[1]*.36,.0015),two(q=>on(paint(at(sph(A[0]*.17,8,5),0,0,0,0,0,0,[1,.7,.15]),'#ef9d8a'),h,A,q*A[0]*.55,-A[1]*.2)));
const brows=two(q=>on(paint(at(cyl(.0024,.0024,A[0]*.3,5),0,0,0,0,0,Math.PI/2-q*.02),W),h,A,q*A[0]*.39,A[1]*.27,.001));
// hair: a shell that leaves the forehead free
const shell=(k=1.1,len=.54,tilt=-.5,y=.06)=>paint(at(new THREE.SphereGeometry(1,16,8,0,Math.PI*2,0,Math.PI*len),0,h+A[1]*y,-A[2]*.06,tilt,0,0,[A[0]*k,A[1]*k,A[2]*k]),W),blob=(x,y,q,r,g=[1,1,1])=>paint(at(sph(r*A[0],9,6),x*A[0],h+y*A[1],q*A[2],0,0,0,g),W);
add('short',shell(1.08,.52,-.6),blob(.18,.86,.5,.42,[1.5,.55,.8]),brows);
add('side',shell(1.08,.52,-.6),paint(at(sph(1,14,8),A[0]*.12,h+A[1]*.82,A[2]*.34,.35,0,-.18,[A[0]*.86,A[1]*.3,A[2]*.62]),W),brows);
add('curly',shell(1.1,.5,-.45),Array.from({length:12},(_,i)=>{const a=i*2.4,y=.35+(i%5)*.17,r=Math.sqrt(Math.max(.05,1.05-y*y));return blob(Math.sin(a)*r*.95,y,Math.cos(a)*r*.9-.12,.36)}),brows);
const curtain=()=>two(q=>paint(at(sph(1,10,7),q*A[0]*.5,h+A[1]*.66,A[2]*.6,.5,q*.35,-q*.62,[A[0]*.62,A[1]*.3,A[2]*.34]),W));
add('bob',shell(1.12,.5,-.6),curtain(),paint(at(sph(1,14,9),0,h-A[1]*.22,-A[2]*.38,0,0,0,[A[0]*1.16,A[1]*.82,A[2]*.82]),W),two(q=>blob(q*.93,-.28,.14,.34,[.6,1.7,1])),brows);
add('under',shell(1.08,.5,-.42),paint(at(sph(1,14,9),0,h-A[1]*.2,-A[2]*.4,0,0,0,[A[0]*1.12,A[1]*.8,A[2]*.8]),W),two(q=>blob(q*.93,-.28,.1,.32,[.6,1.7,1])),brows);
add('long',shell(1.12,.5,-.6),curtain(),paint(at(sph(1,14,9),0,h-A[1]*.75,-A[2]*.56,-.1,0,0,[A[0]*1.08,A[1]*1.35,A[2]*.62]),W),two(q=>blob(q*.95,-.5,.05,.3,[.6,2.6,.9])),brows);
add('bun',shell(1.09,.52,-.62),blob(0,.86,-.72,.46),brows);
add('tail',shell(1.09,.52,-.62),paint(at(cap(A[0]*.27,A[1]*.95),0,h-A[1]*.25,-A[2]*1.35,.22),W),brows);
add('bald',two(q=>blob(q*.88,.02,-.25,.3,[.5,1,1.5])),paint(at(sph(1,12,7),0,h-A[1]*.05,-A[2]*.3,0,0,0,[A[0]*1.07,A[1]*.46,A[2]*.86]),W),brows);
add('beard',(()=>{const g=new THREE.SphereGeometry(1,20,8,0,Math.PI,0,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=Math.PI*(i%21)/20,v=Math.floor(i/21)/8,c=Math.abs(a-Math.PI/2)/(Math.PI/2),e=2.1-.62*c**2.4,t=e+(Math.PI-e)*v,y=Math.cos(t),q=Math.max(0,-y),o=.985+.085*Math.min(1,v*8)*Math.min(1,(1-c)*6);p.setXYZ(i,-Math.cos(a)*Math.sin(t)*(1-.2*q*q)*o,y*(1+.07*q)*o,Math.sin(a)*Math.sin(t)*(1-.08*q*q)*o)}g.computeVertexNormals();return paint(at(g,0,h,0,0,0,0,A),W)})(),two(q=>on(paint(at(sph(A[0]*.17,8,5),0,0,0,0,0,q*-.35,[1.15,.42,.5]),W),h,A,q*A[0]*.15,-A[1]*.25,.0005)));
add('glasses',two(q=>on(paint(tor(A[0]*.26,.0033,4,14),'#3a2f3a'),h,A,q*A[0]*.39,A[1]*.03,.006)),paint(at(cyl(.0026,.0026,A[0]*.26,4),0,h+A[1]*.05,A[2]*1.05,0,0,Math.PI/2),'#3a2f3a'),two(q=>paint(at(cyl(.0025,.0025,A[2]*.95,4),q*A[0]*.86,h+A[1]*.05,A[2]*.38,Math.PI/2,0,q*.0),'#3a2f3a')));
add('cap',paint(at(new THREE.SphereGeometry(1,16,7,0,Math.PI*2,0,Math.PI*.5),0,h+A[1]*.3,-.002,-.1,0,0,[A[0]*1.2,A[1]*.9,A[2]*1.21]),W),paint(at(sph(1,14,6),0,h+A[1]*.36,A[2]*1.05,.12,0,0,[A[0]*.92,.006,A[2]*.85]),'#c4c4c4'));
add('beanie',paint(at(new THREE.SphereGeometry(1,16,8,0,Math.PI*2,0,Math.PI*.5),0,h+A[1]*.24,-.004,-.22,0,0,[A[0]*1.2,A[1]*1.04,A[2]*1.22]),W),paint(at(tor(1.13,.16,6,20),0,h+A[1]*.29,-.004,Math.PI/2-.22,0,0,[A[0],A[2],A[0]]),'#dedede'));
// from the hip down
const legs=(c=W,k=1)=>two(q=>paint(at(cyl(l*k,l*.82*k,b-.02,10),q*l*1.12,(b-.02)/2+.022,0),c)),shoes=c=>two(q=>paint(at(sph(1,10,6),q*l*1.15,.015,.012,0,0,0,[l*.98,.0165,l*1.75]),c));
add('trousersM',lathe([[0,b],[m[2]-.012,b],[m[2]-.008,b-.012],[m[2]-.006,b-.03],[m[2]*.8,b-.046],[0,b-.046]],W,16,z),legs());
add('trousersF',lathe([[0,b],[f[2]-.012,b],[f[2]-.008,b-.012],[f[2]-.005,b-.028],[f[2]*.8,b-.046],[0,b-.046]],W,16,z),legs(W,.92));
const hem=Math.max(.07,b*.42);add('skirt',lathe([[0,b],[f[2]-.012,b],[f[2]-.006,b-.012],[f[2]+.004,b-.034],[f[2]+.02,hem+.004],[f[2]+.014,hem],[0,hem]],W,18,z));
add('legs',legs(W,.72));add('shoes',shoes(W));
// the clothes; what is painted light grey becomes a darker shade of the colour
const shirt=(x,o=0)=>[body(x,W,o),paint(at(tor(.027+o,.0062,5,14),0,s+.009+o,.002,Math.PI/2-.12),'#dddddd')],waist=x=>paint(at(tor(x[2]-.001,.0065,4,16),0,b-.004,0,Math.PI/2,0,0,[1,z,1]),'#d6d6d6');
for(const[k,x]of[['M',m],['F',f]]){add('tee'+k,shirt(x));add('sweater'+k,shirt(x,.004),waist(x),paint(at(tor(.029,.0095,5,12),0,s+.013,.001,Math.PI/2-.1),'#e2e2e2'));
 add('hoodie'+k,shirt(x,.005),waist(x),paint(at(tor(.034,.0155,6,12),0,s+.012,-.012,Math.PI/2+.42),'#e4e4e4'),paint(at(TOOLS.rbox(x[1]*1.05,.034,.014,.006),0,b+.03,front(x,b+.03)-.001),'#e0e0e0'),two(q=>paint(at(cyl(.0022,.0022,.04,4),q*.011,s-.03,front(x,s-.03)+.006,-.12),'#ffffff')));
 const V=(w,y0,y1,c,out)=>{const g=new THREE.BufferGeometry(),n=6,p=[];for(let i=0;i<n;i++){const a=y0+(y1-y0)*i/n,d=y0+(y1-y0)*(i+1)/n,u=w*(1-i/n),v=w*(1-(i+1)/n),A1=front(x,a,.006)+out,B1=front(x,d,.006)+out,e=1.2;p.push(-u,a,A1-u*u*e*4,-v,d,B1-v*v*e*4,u,a,A1-u*u*e*4, u,a,A1-u*u*e*4,-v,d,B1-v*v*e*4,v,d,B1-v*v*e*4)}g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.computeVertexNormals();return paint(g,c)};
 add('jacket'+k,body(x,W,.006,b-.045),two(q=>paint(at(sph(1,8,6),q*.0165,s-.034,front(x,s-.036,.006)+.0015,-.1,0,-q*.42,[.0085,.036,.004]),'#d2d2d2')),...[.0,.026].map(d=>paint(at(sph(.0042,6,4),0,b+.044-d,front(x,b+.044-d,.006)+.001),'#8d8d8d')));add('inner'+k,V(.024,s+.006,b+.052,'#fbfaf6',.0014),paint(at(tor(.0265,.0055,5,14),0,s+.013,.002,Math.PI/2-.14),'#fbfaf6'))}
add('tie',paint(at(new THREE.ConeGeometry(.0075,.055,4).rotateX(Math.PI),0,s-.034,front(m,s-.034,.006)+.005,-.14,0,0,[1,1,.45]),W),paint(at(sph(.0062,6,5),0,s-.003,front(m,s-.004,.006)+.005),W));
add('arm',paint(at(cap(arm.r,arm.n,W,8),0,-arm.n/2-arm.r*.3,0),W));add('hand',paint(at(sph(arm.r*.92,8,6),0,-arm.n-arm.r*1.15,.001,0,0,0,[.9,1.2,.9]),W));
const MEN=['short','side','curly','short','bald','side'],WOMEN=['bob','long','bun','tail','curly','bob'],known=new Map(),dye=c=>new THREE.Color(c);
// {wears: [[part, colour], ...], sleeve, hand}; always the same for the same id
export const person=id=>{let p=known.get(id);if(p)return p;if(known.size>5000)known.clear();
 const w=rnd(id*11+5)<.5,k=w?'F':'M',tone=pick(TONES,id,5),hair=pick(LOCKS,id,13),style=pick(w?WOMEN:MEN,id,7),top=pick(BRIGHT,id,3),low=pick(JEANS,id,17),kind=pick(['tee','sweater','hoodie','jacket','tee','sweater'],id,19),out=[['skin',tone],['face',W],[kind+k,top]];
 if(kind==='jacket'){out.push(['inner'+k,W]);if(!w&&rnd(id*31)<.6)out.push(['tie',pick(['#b8443c','#2f5d8a','#d9a13a'],id,37)])}
 if(w&&rnd(id*23+1)<.45)out.push(['skirt',rnd(id*29)<.5&&kind!=='jacket'?top:low],['legs',tone]);else out.push(['trousers'+k,low]);out.push(['shoes',pick(['#3a3036','#6b4a35','#f1ece2','#8c3a34'],id,43)]);
 if(rnd(id*47)<.18)out.push([pick(['cap','beanie'],id,53),pick(BRIGHT,id,59)],[w?style==='tail'?'tail':'under':'bald',hair]);else out.push([style,hair]);
 if(!w&&rnd(id*61+2)<.6)out.push(['beard',hair]);if(rnd(id*67+3)<.24)out.push(['glasses',W]);
 known.set(id,p={wears:out.map(([a,c])=>[a,dye(c)]),sleeve:dye(top),hand:dye(tone)});return p};
