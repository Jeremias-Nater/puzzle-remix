// Play tests for the physics at the hole (js/body.js), without drawing: every kind of thing, several sizes, several ways to steer.
// Checks that things that fit always fall in and soon, tight ones can be worked in, big ones never go in, and nothing shakes, flies off or stays stuck.
//   node tools/test-body.mjs            all kinds, about a minute
//   node tools/test-body.mjs ant pear   only these, with the numbers of every run
import {Sim} from '../js/sim.js';
import {KINDS,KIND,FOOD} from '../js/things.js';
import {shape,upright} from '../js/body.js';
import {rng} from '../js/levels.js';
const only=process.argv.slice(2),kinds=only.length?only:FOOD,{hypot,abs,max,min,sin,cos,PI}=Math;
export function lab(items,R=1){ // an empty field with only these things
  const s=new Sim(30);s.items.length=0;s.time=1e9;s.nextBubble=1e9;s.me.x=s.me.z=0;s.me.R=R;s.size=()=>R;s.V=R**.93;s.L.arena={hw:60,hh:60,c:10};s.rain=()=>{};s.goal.list=[{kind:-1,tier:0,need:1,got:0}];s.feed=()=>{};
  for(const o of items)s.items.push({tier:0,yaw:0,hx:o.x,hz:o.z,...o});return s;
}
export function lowest(o){const {p}=shape(o.kind),b=o.b,r=o.r;let m=1e9;for(let j=0;j<p.length;j+=3)m=min(m,b.py+r*(2*(b.x*b.y+b.w*b.z)*p[j]+upright(b)*p[j+1]+2*(b.y*b.z-b.w*b.x)*p[j+2]));return m}
// how the hole is steered: towards the thing, across it, to and fro below it, or standing still under it
const WAYS={
  to:(s,o)=>{const dx=o.x-s.me.x,dz=o.z-s.me.z,d=hypot(dx,dz)||1,k=min(1,d/(s.me.R*.5));return[dx/d*k,dz/d*k]},
  across:()=>[1,.05],
  wiggle:(s,o)=>{const a=(s.t*3|0)*2.4,dx=o.x-s.me.x,dz=o.z-s.me.z,d=hypot(dx,dz);return d>s.me.R*.6?[dx/d,dz/d]:[cos(a),sin(a)]},
  rest:(s,o)=>s.t<.8?WAYS.to(s,o):[0,0],
};
export function run(kind,size,way,seed,fps=60){
  const r=rng(seed*77+kind),R=1,o={kind,r:size*R,x:R+size*1.3+.5,z:(r()-.5)*size*.8,yaw:r()*6.28},s=lab([o],R),q=s.items[0],dt=1/fps,out={eaten:0,up:0,fast:0,far:0,shake:0,over:0};
  const long=way==='across'?4:6;let px=q.x,pz=q.z,py=0,late=0;
  for(let t=0;t<long;t+=dt){
    const [x,z]=WAYS[way](s,q);s.step(dt,x,z);const b=q.b;
    if(q.gone&&!q.tip){out.eaten=t;out.forced=q.t>.6;break}
    if(!Number.isFinite(q.x+q.z+(b?b.py+b.x+b.w:0))){out.nan=1;break}
    if(!out.over&&hypot(q.x-s.me.x,q.z-s.me.z)<R-q.r*.3)out.over=t;
    if(b){out.up=max(out.up,lowest(q));out.fast=max(out.fast,hypot(q.x-px,q.z-pz)/dt);
      if(way==='rest'&&t>4){late+=abs(b.py-py)+hypot(q.x-px,q.z-pz);out.shake=late/(t-4)}py=b.py}
    px=q.x;pz=q.z;
  }
  out.far=hypot(q.x-o.x,q.z-o.z);out.end=q.b&&!q.gone?+upright(q.b).toFixed(2):1;out.moving=!!q.b?.on;if(q.b&&!q.gone)out.low=lowest(q);return out;
}
if(process.argv[1]===new URL(import.meta.url).pathname){
  let forced=0;const bad=[],q=(a,f)=>a.length?a.sort((x,y)=>x-y)[min(a.length-1,a.length*f|0)].toFixed(2):'-';
  const T0=performance.now();
  for(const [name,sizes] of [['fits',[.5,.7,.92]],['tight',[1,1.1,1.19]],['too big',[1.22,1.5,2,3]]])for(const size of sizes)for(const way of Object.keys(WAYS)){
    const all=[];for(const k of kinds)for(let seed=0;seed<(only.length?6:2);seed++){const fps=seed%2?30:60,x=run(KIND[k],size,way,seed,fps);all.push(x);const say=m=>bad.push(`${k} ${size} ${way} ${seed}: ${m}`);
      if(x.nan)say('broken numbers');if(name==='fits'&&way!=='across'&&!x.eaten)say('does not fall in');if(x.forced)forced++;if(name==='too big'&&x.eaten)say('went in');
      if(x.up>.9)say('hops '+x.up.toFixed(2));if(x.fast>15)say('fast '+x.fast.toFixed(1));if(x.shake>.25)say('shakes '+x.shake.toFixed(2));if(way==='across'&&!x.eaten&&(x.moving||x.low<-.05*size))say('does not come to rest '+x.low?.toFixed(2));if(way==='across'&&x.far>5+size&&!x.eaten)say('far '+x.far.toFixed(1));
    }
    const e=all.filter(x=>x.eaten);if(name==='tight'&&way==='wiggle'&&e.length<all.length*.7)bad.push(`all ${size} ${way} 0: hard to work in`);console.log(`${name.padEnd(8)} ${String(size).padEnd(5)}${way.padEnd(8)} in ${(e.length/all.length*100).toFixed(0).padStart(3)} %  after ${q(e.map(x=>x.eaten-(x.over||x.eaten)),.5)} / ${q(e.map(x=>x.eaten-(x.over||x.eaten)),.95)} s | hop ${q(all.map(x=>x.up),.5)} / ${q(all.map(x=>x.up),1)} | speed ${q(all.map(x=>x.fast),1)} | moved ${q(all.map(x=>x.far),1)} | shakes ${q(all.map(x=>x.shake),.5)} / ${q(all.map(x=>x.shake),1)} | fell over ${(all.filter(x=>x.end<.7).length/all.length*100).toFixed(0)} %`);
  }
  const by={};for(const b of bad){const [,size,way,,...m]=b.split(' '),k=[size,way,m.filter(x=>!/\d/.test(x)).join(' ')].join(' ');(by[k]??=[]).push(b)}
  for(const [k,l] of Object.entries(by))console.log(k,l.length,l.slice(0,4).join('; '));
  console.log('helped over the rim after 0.6 s:',forced);console.log(bad.length?bad.length+' problems':'physics ok',((performance.now()-T0)/1000).toFixed(0)+' s');process.exit(bad.length?1:0);
}
