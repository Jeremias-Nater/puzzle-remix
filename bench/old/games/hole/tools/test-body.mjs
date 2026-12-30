// Play tests for the physics (js/body.js), without drawing: every kind of thing alone at a hole, several sizes and ways to steer.
// What fits must fall in, and nothing may cut into the ground, jump, shake, or go on moving when the hole is gone. Lengths are hole sizes.
//   node tools/test-body.mjs            all kinds, about 2 minutes; --part=0/4 only every fourth kind
//   node tools/test-body.mjs ant pear   only these
import {Sim} from '../js/sim.js';
import {up} from '../js/body.js';
import {KIND,FOOD} from '../js/things.js';
import {rng} from '../js/levels.js';
const args=process.argv.slice(2),only=args.filter(a=>!a.startsWith('--')),[part,parts]=(args.find(a=>a.startsWith('--part='))?.slice(7)||'0/1').split('/').map(Number);
const {abs,hypot,max,min}=Math;
export function lab(items,R=1){ // an empty field with only these things
  const s=new Sim(30);s.items.length=0;s.time=1e9;s.nextBubble=1e9;s.me.x=s.me.z=0;s.me.R=R;s.size=()=>R;s.V=R**.93;s.L.arena={hw:60,hh:60,c:10};s.rain=()=>{};s.goal.list=[{kind:-1,tier:0,need:1,got:0}];s.feed=()=>{};
  for(const o of items)s.items.push({tier:0,yaw:0,hx:o.x,hz:o.z,...o});return s;
}
const turn=(b,X,Y,Z)=>{const {qx,qy,qz,qw}=b,a=2*(qy*Z-qz*Y),c=2*(qz*X-qx*Z),d=2*(qx*Y-qy*X);return[X+qw*a+qy*d-qz*c,Y+qw*c+qz*a-qx*d,Z+qw*d+qx*c-qy*a]};
// how deep the outline lies in solid ground, and how high its lowest place is
export function cut(b,me){const {p}=b.s,r=b.r*b.f;let deep=0,low=1e9;for(let j=0;j<p.length;j+=3){const [x,y,z]=turn(b,p[j]*r,p[j+1]*r,p[j+2]*r),Y=b.y+y;low=min(low,Y);if(Y<0&&Y>-1.5*me.R)deep=max(deep,min(-Y,hypot(b.x+x-me.x,b.z+z-me.z)-me.R))}return{deep:deep/me.R,low}}
const to=(s,o)=>{const dx=o.x-s.me.x,dz=o.z-s.me.z,d=hypot(dx,dz)||1,k=min(1,d/(s.me.R*.5));return[dx/d*k,dz/d*k]};
const WAYS={to,across:()=>[1,.05],rest:(s,o)=>s.t<.8?to(s,o):[0,0]}; // to the thing, straight past it, or stopping under it
export function run(kind,size,way,seed){
  const r=rng(seed*77+kind),o={kind,r:size,x:1+size*1.3+.5,z:(r()-.5)*size*.8,yaw:r()*6.28},s=lab([o]),q=s.items[0],dt=seed%2?1/30:1/60,out={in:0,cut:0,up:0,shake:0,moving:false};let still=0,last=null;
  for(let t=0;t<15;t+=dt){
    const [x,z]=t>4&&way!=='rest'&&!q.gone?[-1,0]:WAYS[way](s,q);s.step(dt,x,z);const b=q.b;if(q.gone){out.in=t;if(!s.falling.length)break}
    if(!b||!b.awake&&!q.gone){last=null;continue}if(!Number.isFinite(b.x+b.y+b.z+b.qw)){out.nan=1;break}
    if(!b.ball){const c=cut(b,s.me);out.cut=max(out.cut,c.deep);if(!q.gone)out.up=max(out.up,c.low)}
    if(way==='rest'&&t>12.5&&last&&!q.gone)out.shake=max(out.shake,hypot(b.x-last[0],b.y-last[1],b.z-last[2])/dt);if(way==='rest'&&t>12.5&&t-dt<=12.5)out.up0=up(b);if(way==='rest'&&t>12.5&&abs(up(b)-out.up0)>.2)out.falls=1;last=[b.x,b.y,b.z]; // falling over slowly is not shaking
  }
  out.off=hypot(q.x-s.me.x,q.z-s.me.z);out.moving=!q.gone&&!!q.b?.awake&&hypot(q.x-s.me.x,q.z-s.me.z)>3+size;return out;
}
if(process.argv[1]===new URL(import.meta.url).pathname){
  const kinds=(only.length?only:FOOD).filter((k,i)=>i%parts===part),bad=[],q=(a,f)=>a.length?a.sort((x,y)=>x-y)[min(a.length-1,a.length*f|0)].toFixed(2):'-',T0=performance.now();
  for(const size of [.15,.4,.7,.92,1.2,1.7,3])for(const way of Object.keys(WAYS)){
    const all=[];for(const k of kinds)for(let seed=0;seed<2;seed++){const x=run(KIND[k],size,way,seed),say=m=>bad.push(`${k} ${size} ${way} ${seed}: ${m}`);all.push(x);
      if(x.nan)say('broken numbers');if(size<1&&way!=='across'&&!x.in&&x.off<1)say('does not fall in');if(x.cut>.6)say('cuts '+x.cut.toFixed(2));if(x.up>1)say('jumps '+x.up.toFixed(2));if(x.shake>.3&&!x.falls)say('shakes '+x.shake.toFixed(2));if(x.moving&&way!=='across')say('does not come to rest')}
    const e=all.filter(x=>x.in);console.log(`${String(size).padEnd(5)}${way.padEnd(7)} in ${(e.length/all.length*100).toFixed(0).padStart(3)} %, after ${q(e.map(x=>x.in),.5)}/${q(e.map(x=>x.in),.95)} s | cut 95% ${q(all.map(x=>x.cut),.95)} worst ${q(all.map(x=>x.cut),1)} | off the ground 95% ${q(all.map(x=>x.up),.95)} worst ${q(all.map(x=>x.up),1)} | shakes ${q(all.map(x=>x.shake),1)}`);
  }
  console.log(bad.length?bad.slice(0,30).join('\n')+`\n${bad.length} problems`:'physics ok',((performance.now()-T0)/1000).toFixed(0)+' s');process.exit(bad.length?1:0);
}
