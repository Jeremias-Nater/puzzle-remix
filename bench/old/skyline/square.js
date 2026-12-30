// The foot of a tower: a round lobby with lit doors on a paved square with lamps, planters and benches, and a path to the front; the
// crane that stands on a tower as long as it grows; the trees. The square does not turn with its tower.
import * as THREE from './three.js';
import {mergeGeometries} from './three.js';
import {BASE,paint,at,sph,cyl,rbox} from './rooms.js';
const CREAM='#f6e7cf',STONE='#e2cdb0',WOOD='#b9794a',IRON='#4a4266',GREEN=['#58b866','#74cf74'],BLOOM=['#ff8fb8','#ffd34f','#ffffff','#ff7a5c'];
const V=p=>p.map(q=>new THREE.Vector2(...q)),lathe=(p,n=48)=>new THREE.LatheGeometry(V(p),n),TURN=Math.PI*2;
// moves g, which stands at the middle and looks to the front, out to radius r and round by a
const out=(g,r,a,y=0)=>at(g,Math.sin(a)*r,y,Math.cos(a)*r,0,a,0);
const arch=(w,h,d)=>{const s=new THREE.Shape();s.moveTo(-w,0);s.lineTo(w,0);s.lineTo(w,h);for(let i=1;i<10;i++)s.lineTo(Math.cos(i/10*Math.PI)*w,h+Math.sin(i/10*Math.PI)*w);s.lineTo(-w,h);return new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false})};
const WALL=2.44,EDGE=3.72,LAMPS=[.62,1.4,2.2,Math.PI,-2.2,-1.4,-.62];

const stone=[paint(lathe([[EDGE,0],[EDGE,.05],[3.66,.07],[0,.07]],64),STONE),paint(lathe([[2.84,.07],[2.84,.13],[2.8,.16],[2.62,.16],[2.62,.22],[2.58,.25],[WALL,.25],[WALL,.98],[0,.98]]),CREAM)];
// tiles
for(let i=0;i<28;i++)if(i%2)stone.push(paint(new THREE.LatheGeometry(V([[3.42,.075],[3.12,.075]]),2,i/28*TURN,TURN/28),'#f3dfc2'));
const glass=[],pools=[];
const pool=(x,z,r,c,y=.085)=>{const g=lathe([[r,0],[0,0]],20).toNonIndexed(),p=g.attributes.position,a=new Float32Array(p.count*3),k=new THREE.Color(c);for(let i=0;i<p.count;i++)if(Math.hypot(p.getX(i),p.getZ(i))<.01)k.toArray(a,i*3);g.deleteAttribute('uv');g.setAttribute('color',new THREE.BufferAttribute(a,3));pools.push(at(g,x,y,z))};
for(let i=0;i<12;i++){const a=i*TURN/12,door=!i,w=door?.4:.24,h=door?.3:.34,y=door?.25:.33;
 stone.push(paint(out(arch(w+.055,h,.05),WALL-.02,a,y),'#ffffff'));glass.push(paint(out(arch(w,h,.03),WALL+.012,a,y+(door?0:.05)),'#ffffff'));
 stone.push(paint(out(at(rbox(.03,h+w-.02,.02,.004),0,(h+w)/2,.05),WALL,a,y),'#ffffff'));if(!door)stone.push(paint(out(at(rbox(w*2,.03,.02,.004),0,h*.8,.05),WALL,a,y),'#ffffff'));
 pool(Math.sin(a)*2.95,Math.cos(a)*2.95,door?1:.62,door?'#ff9c3c':'#c06a22')}
for(const a of LAMPS){const x=Math.sin(a)*3.5,z=Math.cos(a)*3.5;stone.push(paint(at(cyl(.07,.09,.08,8),x,.1,z),IRON),paint(at(cyl(.022,.03,.95,6),x,.55,z),IRON),paint(at(cyl(.02,.1,.06,8),x,1.19,z),IRON));glass.push(paint(at(sph(.095,10,7),x,1.09,z),'#ffffff'));pool(x,z,1.35,'#e8872e',.09)}
[1.01,1.8,-1.01,-1.8,2.67,-2.67].forEach((a,i)=>{stone.push(paint(out(rbox(.92,.16,.3,.04),3.48,a,.13),i%2?'#d98f6a':'#ffffff'));for(let j=0;j<4;j++){const u=(j-1.5)*.21;stone.push(paint(out(at(sph(.13,8,6),u,.12,0,0,0,0,[1,.8,.95]),3.48,a,.13),GREEN[j%2]));for(let q=0;q<2;q++)stone.push(paint(out(at(sph(.04,6,5),u+(q-.5)*.1,.21,.05-q*.09),3.48,a,.13),BLOOM[(i+j+q)%4]))}});
for(const a of[.36,-.36]){for(const[x,y,z,w,h,d]of[[0,.2,0,.6,.045,.2],[0,.36,-.1,.6,.12,.035]])stone.push(paint(out(at(rbox(w,h,d,.012),x,y,z),3.44,a,.07),WOOD));for(const q of[-.23,.23])stone.push(paint(out(at(rbox(.04,.2,.18,.008),q,.1,0),3.44,a,.07),IRON))}
// the path, with low hedges at its sides
for(let i=0;i<16;i++)for(const q of[-1,1]){const w=i%2===(q>0?1:0)?.74:.46;stone.push(paint(at(rbox(w,.03,.46,.012),q*(.61-w/2),.012,EDGE+.27+i*.5),(i*3+(q>0?1:0))%4?'#ecd6b8':'#dcc4a4'))}
for(let i=0;i<6;i++)for(const q of[-1,1]){const z=EDGE+.75+i*1.3;stone.push(paint(at(sph(.2,8,6),q*.98,.13,z,0,0,0,[1,.85,1.5]),GREEN[i%2]),paint(at(sph(.05,6,5),q*.9,.29,z+.1),BLOOM[(i+q+1)%4]),paint(at(sph(.05,6,5),q*1.02,.29,z-.12),BLOOM[(i+q+2)%4]))}
// a wide warm shine on the grass around it all
pool(0,0,9,'#5a3428',.012);
export const SQUARE={stone:mergeGeometries(stone),glass:mergeGeometries(glass),pools:mergeGeometries(pools),
 // in the tower's colour: the ledge below the first rooms and a canopy over the door
 trim:mergeGeometries([paint(lathe([[WALL,.9],[2.56,.93],[2.6,.98],[2.6,BASE-.05],[2.55,BASE],[0,BASE]]),'#ffffff'),paint(at(rbox(1.15,.06,.46,.025),0,.93,WALL+.2,.16),'#ffffff')])};

// the crane, in the middle of the open top (y = 0 is the terrace); its arm reaches to the front, to the place of the next room
const POLE=2,bar=[];for(let i=0;i<9;i++)bar.push(paint(at(rbox(.13,.31,.13,.02),0,-.9+i*.31+.155,0),i%2?'#fff6e6':'#ffc02e'));
export const CRANE=mergeGeometries([...bar,paint(at(rbox(.3,.26,.32,.05),0,POLE-.1,.04),'#ff7a5c'),paint(at(rbox(.2,.13,.02,.004),0,POLE-.07,.2),'#cfeaf5'),
 ...Array.from({length:6},(_,i)=>paint(at(rbox(.1,.09,.31,.015),0,POLE+.1,.05+i*.31),i%2?'#fff6e6':'#ffc02e')),paint(at(rbox(.1,.09,.7,.015),0,POLE+.1,-.42),'#ffc02e'),paint(at(rbox(.24,.26,.24,.04),0,POLE+.02,-.68),'#6d6588'),
 paint(at(cyl(.008,.008,.75,5),0,POLE-.32,1.5),IRON),paint(at(rbox(.11,.09,.11,.02),0,POLE-.7,1.5),'#ff7a5c'),paint(at(new THREE.TorusGeometry(.055,.017,5,10,Math.PI*1.4),0,POLE-.81,1.5,0,0,Math.PI*.95),IRON)]);
// flags and golden balls on the edge of the roof of a finished tower
export const FLAGS=mergeGeometries(Array.from({length:24},(_,i)=>{const a=i*TURN/24,s=new THREE.Shape();s.moveTo(-.17,0);s.lineTo(.17,0);s.lineTo(0,-.36);return[paint(out(new THREE.ExtrudeGeometry(s,{depth:.02,bevelEnabled:false}),2.17,a,.36),['#ff5d73','#ffc93c','#4fb7e8','#58c98a'][i%4]),...(i%2?[]:[paint(at(sph(.075,9,7),Math.sin(a)*2.12,.53,Math.cos(a)*2.12),'#ffc93c')])]}).flat());
export const TREE=mergeGeometries([paint(at(cyl(.13,.17,.75,7),0,.3,0),'#ffb48a'),...[[0,1.15,0,.72],[.42,.85,.12,.46],[-.4,.9,-.05,.5],[.08,1.62,-.02,.48]].map(([x,y,z,r],i)=>paint(at(sph(r,10,7),x,y,z),i%2?'#eaffd8':'#ffffff'))]);
