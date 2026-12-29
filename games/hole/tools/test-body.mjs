// Play tests for the physics at the hole (js/body.js), without drawing: every kind of thing, several sizes, several ways to steer.
// Checks that what fits falls in soon, tight things can be worked in, big ones never go in, and that nothing cuts into the ground
// or the wall, shakes, hops, jumps or stays stuck. Lengths are hole sizes.
//   node tools/test-body.mjs            all kinds, about 3 minutes; --part=0/4 only every fourth kind
//   node tools/test-body.mjs ant pear   only these
import {Sim} from '../js/sim.js';
import {KINDS,KIND,FOOD} from '../js/things.js';
import {foot,up} from '../js/body.js';
import {shape} from '../js/shape.js';
import {rng} from '../js/levels.js';
const args=process.argv.slice(2),only=args.filter(a=>!a.startsWith('--')),[part,parts]=(args.find(a=>a.startsWith('--part='))?.slice(7)||'0/1').split('/').map(Number);
const {hypot,abs,max,min,sin,cos}=Math;
export function lab(items,R=1){ // an empty field with only these things
  const s=new Sim(30);s.show=true;s.items.length=0;s.time=1e9;s.nextBubble=1e9;s.me.x=s.me.z=0;s.me.R=R;s.size=()=>R;s.V=R**.93;s.L.arena={hw:60,hh:60,c:10};s.rain=()=>{};s.goal.list=[{kind:-1,tier:0,need:1,got:0}];s.feed=()=>{};
  for(const o of items)s.items.push({tier:0,yaw:0,hx:o.x,hz:o.z,...o});return s;
}
const turn=(b,X,Y,Z)=>{const {qx,qy,qz,qw}=b,a=2*(qy*Z-qz*Y),c=2*(qz*X-qx*Z),d=2*(qx*Y-qy*X);return[X+qw*a+qy*d-qz*c,Y+qw*c+qz*a-qx*d,Z+qw*d+qx*c-qy*a]};
// how deep the outline lies in solid ground, and how high its lowest place is
export function cut(b,me){const {p}=b.s,r=b.r*b.f;let deep=0,low=1e9;for(let j=0;j<p.length;j+=3){const [x,y,z]=turn(b,p[j]*r,p[j+1]*r,p[j+2]*r),Y=b.y+y;low=min(low,Y);if(Y<0&&Y>-1.5*me.R)deep=max(deep,min(-Y,hypot(b.x+x-me.x,b.z+z-me.z)-me.R))}return{deep:deep/me.R,low}}
// how the hole is steered: towards the thing, across it, to and fro below it, or standing still under it
const WAYS={
  to:(s,o)=>{const dx=o.x-s.me.x,dz=o.z-s.me.z,d=hypot(dx,dz)||1,k=min(1,d/(s.me.R*.5));return[dx/d*k,dz/d*k]},
  across:()=>[1,.05],
  wiggle:(s,o)=>{const a=(s.t*4|0)*2.4,dx=o.x-s.me.x,dz=o.z-s.me.z,d=hypot(dx,dz);return d>s.me.R*.6?[dx/d,dz/d]:[cos(a)*.5,sin(a)*.5]},
  rest:(s,o)=>s.t<.8?WAYS.to(s,o):[0,0],
};
export function run(kind,size,way,seed){
  const r=rng(seed*77+kind),R=1,o={kind,r:size*R,x:R+size*1.3+.5,z:(r()-.5)*size*.8,yaw:r()*6.28},s=lab([o],R),q=s.items[0],dt=seed%2?1/30:1/60,out={in:0,counted:0,up:0,cut:0,deep:0,frames:0,shake:0,small:1};
  let last=null;const long=way==='across'?7:6;
  for(let t=0;t<long;t+=dt){
    const [x,z]=WAYS[way](s,q);s.step(dt,x,z);const b=q.b;if(q.gone&&!out.counted)out.counted=t;
    if(!b){if(q.gone){out.in=t;break}continue}
    if(!Number.isFinite(b.x+b.y+b.z+b.qw)){out.nan=1;break}
    const c=cut(b,s.me);out.frames++;out.cut=max(out.cut,c.deep);if(c.deep>.08)out.deep++;out.up=max(out.up,c.low);out.small=min(out.small,b.f);
    if(way==='rest'&&t>4&&last)out.shake=max(out.shake,hypot(b.x-last[0],b.y-last[1],b.z-last[2])/dt);last=[b.x,b.y,b.z];
    if(q.gone&&!s.falling.includes(q)){out.in=t;break}
  }
  const b=q.b;out.moving=!!b?.awake;out.over=b&&!q.gone?up(b)<.7:false;out.low=b&&!q.gone?cut(b,s.me).low:0;return out;
}
if(process.argv[1]===new URL(import.meta.url).pathname){
  const kinds=(only.length?only:FOOD).filter((k,i)=>i%parts===part),bad=[],q=(a,f)=>a.length?a.sort((x,y)=>x-y)[min(a.length-1,a.length*f|0)].toFixed(2):'-',T0=performance.now();
  for(const [name,sizes] of [['fits',[.3,.6,.92]],['tight',[.95,1.02,1.09]],['too big',[1.25,2,3]]])for(const size of sizes)for(const way of Object.keys(WAYS)){
    const all=[];for(const k of kinds)for(let seed=0;seed<(only.length?6:2);seed++){const x=run(KIND[k],size,way,seed),say=m=>bad.push(`${k} ${size} ${way} ${seed}: ${m}`);all.push(x);
      if(x.nan)say('broken numbers');if(name==='fits'&&!x.in)say('does not fall in');if(name==='too big'&&x.counted)say('went in');
      if(x.cut>.3)say('cuts '+x.cut.toFixed(2));if(x.up>.6)say('hops '+x.up.toFixed(2));if(x.shake>.1&&!x.counted)say('shakes '+x.shake.toFixed(2));if(way==='across'&&!x.counted&&(x.moving||x.low<-.05*size))say('does not come to rest '+x.low.toFixed(2));
    }
    const e=all.filter(x=>x.in),f=all.reduce((a,x)=>a+x.frames,0)||1;if(name==='tight'&&way==='wiggle'&&e.length<all.length*.5)bad.push(`all ${size} ${way} 0: hard to work in`);
    console.log(`${name.padEnd(8)}${String(size).padEnd(5)}${way.padEnd(7)} in ${(e.length/all.length*100).toFixed(0).padStart(3)} %, ${q(e.map(x=>x.in-x.counted),.5)}/${q(e.map(x=>x.in-x.counted),.95)} s falling | cut half ${q(all.map(x=>x.cut),.5)} 95% ${q(all.map(x=>x.cut),.95)} worst ${q(all.map(x=>x.cut),1)}, over .08 in ${(all.reduce((a,x)=>a+x.deep,0)/f*100).toFixed(1)} % of pictures | hop ${q(all.map(x=>x.up),.95)}/${q(all.map(x=>x.up),1)} | shakes ${q(all.map(x=>x.shake),1)} | smallest ${q(all.map(x=>x.small),.05)} | fell over ${(all.filter(x=>x.over).length/all.length*100).toFixed(0)} %`);
  }
  const by={};for(const b of bad){const [,size,way,,...m]=b.split(' '),k=[size,way,m.filter(x=>!/\d/.test(x)).join(' ')].join(' ');(by[k]??=[]).push(b)}
  for(const [k,l] of Object.entries(by))console.log(k,l.length,l.slice(0,5).join('; '));
  console.log(bad.length?bad.length+' problems':'physics ok',((performance.now()-T0)/1000).toFixed(0)+' s');process.exit(bad.length?1:0);
}
