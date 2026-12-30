// Test players. attentive: a person. Sees only what is on the screen, needs a moment to notice things, walks along what is not yet explored
// and eats on the way, reacts late, steers a little off. sharp: the same without mistakes. Every seed is another try.
import {Sim} from '../js/sim.js';
import {edge,rng} from '../js/levels.js';
const STYLE={sharp:{v:1,look:.12,notice:.9,late:0,off:0,pause:0},attentive:{v:.88,look:.35,notice:.5,late:.2,off:.3,pause:.05},careless:{v:.7,look:.5,notice:.3,late:.3,off:.4,pause:.1}};
const {hypot,max,min,cos,sin}=Math;
export function play(n,{limit=400,timed=false,style='attentive',seed=0,time=0,each}={}){
  const s=new Sim(n),me=s.me,{v,look,notice,late,off,pause}=STYLE[style],r=rng(n+99+seed*7907);if(!timed)s.time=1e9;if(time)s.time=time;const had=s.time;
  const {hw,hh}=s.L.arena,G=8,been=new Set(),seen=new Set(),out={sizes:[],finds:[],how:[],eats:[],helped:0,rain:0};
  const cells=[];for(let i=0;i<G;i++)for(let j=0;j<G;j++){const x=((i+.5)/G*2-1)*hw,z=((j+.5)/G*2-1)*hh;if(edge(s.L.arena,x,z)<0)cells.push({x,z,i:cells.length})}
  let aim=null,way=null,think=0,least=0,turn=0,rest=0,gone=0,last=[0,0],held=0,shake=0;const dt=1/30;
  while(!s.over&&s.t<limit){
    if(late&&aim?.gone&&!gone)gone=late*(.6+.8*r()); // notices a moment later that the thing is gone, and drifts on until then
    if(gone>0&&(gone-=dt)<=0){gone=0;aim=null}
    if(!gone&&((think-=dt)<=0||!aim||aim.gone)){
      think=look*(.6+.8*r());turn=(r()+r()-1)*off;if(r()<pause)rest=.3+.5*r();
      const V=s.V,on=o=>Math.abs(o.x-me.x)<4.7*V&&o.z-me.z<8*V&&o.z-me.z>-8.5*V;
      for(const c of cells)if(on(c))been.add(c.i);
      let best=null,bs=1e9,open=0;for(const o of s.items){if(o.drop>0||!s.want(o))continue;if(!seen.has(o)&&on(o)&&r()<notice)seen.add(o);if(seen.has(o)&&s.fits(o)&&!o.on){open++;const d=hypot(o.x-me.x,o.z-me.z);if(d<bs){bs=d;best=o}}}
      if(!best&&s.t-(s.found||0)>12){best=s.seek();if(best)out.helped++} // the arrow
      if(!best){ // on the way to a place not seen yet, or, when all is seen, to more food
        if(!way||been.has(way.i)){way=null;let b=1e9;for(const c of cells)if(!been.has(c.i)){const d=hypot(c.x-me.x,c.z-me.z)*(1+.3*r());if(d<b){b=d;way=c}}if(!way)been.clear()}
        const w=way||me,l=hypot(w.x-me.x,w.z-me.z)||1,full=me.tier>=s.L.n;let b=1e9;
        if(!full)for(const o of s.items){if(o.on||o.drop>0||!s.fits(o)||s.want(o))continue;const dx=o.x-me.x,dz=o.z-me.z,d=hypot(dx,dz);if(d>7*me.R)continue;const c=way?(dx*(w.x-me.x)+dz*(w.z-me.z))/((d||1)*l):0,q=(d+me.R*.5)*(1.6-c)/((o.r/me.R)**1.2+.05);if(q<b){b=q;best=o}}
        best??=way;}
      aim=best;}
    let dx=0,dz=0;if(gone)[dx,dz]=last;else if(rest>0)rest-=dt;else if(aim){dx=aim.x-me.x;dz=aim.z-me.z;const d=hypot(dx,dz)||1,k=min(1,d/(me.R*.5))*v,c=cos(turn),q=sin(turn);[dx,dz]=[(dx*c-dz*q)/d*k,(dx*q+dz*c)/d*k]}
    held=aim&&!aim.gone&&aim!==way&&hypot(aim.x-me.x,aim.z-me.z)<me.R*.7?held+dt:0;if(held>1.5){held=0;shake=.8;turn=r()*6.283} // something plugs the hole: moves off and comes back
    if(shake>0){shake-=dt;dx=cos(turn);dz=sin(turn)}
    last=[dx,dz];each?.(s,dx,dz);s.step(dt,dx,dz);least=max(least,s.t-(s.time-had));
    for(const e of s.events){if(e.type==='size')out.sizes.push(+s.t.toFixed(1));if(e.type==='eat'){out.eats.push(s.t);if(e.goal)out.finds.push(+s.t.toFixed(1))}if(e.type==='rain')out.rain++}s.events.length=0;
  }
  // need: the time limit that would just have been enough, with the seconds won by clocks
  return{won:s.over==='won',t:s.t,need:s.over==='won'?least:1e9,s,...out};
}
