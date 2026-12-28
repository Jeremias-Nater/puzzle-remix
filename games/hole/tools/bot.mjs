// Test players. normal: goes to the most worthwhile thing. fast: the same with perfect steering.
// casual: slower, looks up less often, and often just takes the next thing that fits.
import {Sim} from '../js/sim.js';
import {rng} from '../js/levels.js';
const STYLE={normal:{v:.8,look:.2,stray:0},fast:{v:1,look:.1,stray:0},casual:{v:.62,look:.5,stray:.4}};
export function play(n,{limit=400,timed=false,style='normal'}={}){
  const s=new Sim(n),{v,look,stray}=STYLE[style],r=rng(n+99),bonus=s.goal.type==='bonus';if(!timed&&!bonus)s.time=1e9;let aim=null,think=0,frenzy=0,rain=0,swallowed=0;const sizes=[];
  while(!s.over&&s.t<limit){
    if((think-=1/30)<=0||!aim||aim.gone){aim=s.target();think=look;
      if(stray&&r()<stray){let b=1e9;for(const o of s.items){if(o.bomb||o.on||o.drop>0||!s.fits(o))continue;const d=Math.hypot(o.x-s.me.x,o.z-s.me.z)*(1+r());if(d<b){b=d;aim=o}}}}
    let dx=0,dz=0;if(aim){dx=aim.x-s.me.x;dz=aim.z-s.me.z;const d=Math.hypot(dx,dz)||1,k=Math.min(1,d/(s.me.R*.5))*v;dx=dx/d*k;dz=dz/d*k}
    s.step(1/30,dx,dz);for(const e of s.events){if(e.type==='size')sizes.push(+s.t.toFixed(1));if(e.type==='power'&&e.power==='frenzy')frenzy++;if(e.type==='rain')rain++;if(e.type==='swallowed')swallowed++}s.events.length=0;
  }
  return{won:s.over==='won',t:s.t+(timed?0:s.lost||0),sizes,s,frenzy,rain,swallowed};
}
