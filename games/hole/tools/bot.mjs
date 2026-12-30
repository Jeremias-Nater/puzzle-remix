// Test players. normal: goes to the most worthwhile thing. fast: the same with perfect steering.
// casual: slower, looks up less often, and often just takes the next thing that fits.
// attentive: a person who pays attention but reacts late, steers a little off, is distracted now and then and does not
// always pick the best thing. Every seed is another try. The win rates of the levels are measured with this one.
import {Sim} from '../js/sim.js';
import {rng} from '../js/levels.js';
const STYLE={normal:{v:.8,look:.2,stray:0},fast:{v:1,look:.1,stray:0},casual:{v:.62,look:.5,stray:.4},attentive:{v:.88,look:.35,stray:.25,late:.22,off:.3,pause:.05}};
export function play(n,{limit=400,timed=false,style='normal',seed=0,time=0,each}={}){
  const s=new Sim(n),{v,look,stray,late=0,off=0,pause=0}=STYLE[style],r=rng(n+99+seed*7907);if(!timed)s.time=1e9;if(time)s.time=time;const had=s.time;
  let aim=null,think=0,frenzy=0,rain=0,least=0,turn=0,rest=0,gone=0,last=[0,0];const sizes=[],dt=1/30;
  while(!s.over&&s.t<limit){
    if(late&&aim?.gone&&!gone)gone=late*(.6+.8*r()); // notices a moment later that the thing is gone, and drifts on until then
    if(gone>0&&(gone-=dt)<=0){gone=0;aim=null}
    if(!gone&&((think-=dt)<=0||!aim||aim.gone)){aim=s.target();think=late?look*(.6+.8*r()):look;turn=(r()+r()-1)*off;if(pause&&r()<pause)rest=.3+.5*r();
      if(stray&&r()<stray){let b=1e9;for(const o of s.items){if(o.bomb||o.on||o.drop>0||!s.fits(o))continue;const d=Math.hypot(o.x-s.me.x,o.z-s.me.z)*(1+r());if(d<b){b=d;aim=o}}}}
    let dx=0,dz=0;if(gone)[dx,dz]=last;else if(rest>0)rest-=dt;else if(aim){dx=aim.x-s.me.x;dz=aim.z-s.me.z;const d=Math.hypot(dx,dz)||1,k=Math.min(1,d/(s.me.R*.5))*v,c=Math.cos(turn),q=Math.sin(turn);[dx,dz]=[(dx*c-dz*q)/d*k,(dx*q+dz*c)/d*k]}
    last=[dx,dz];each?.(s);s.step(dt,dx,dz);least=Math.max(least,s.t-(s.time-had));for(const e of s.events){if(e.type==='size')sizes.push(+s.t.toFixed(1));if(e.type==='power'&&e.power==='frenzy')frenzy++;if(e.type==='rain')rain++;}s.events.length=0;
  }
  // need: the time limit that would just have been enough, with the seconds won by clocks (only those picked up before the time was over) and lost by bombs
  return{won:s.over==='won',t:s.t+(timed?0:s.lost||0),need:s.over==='won'?least:1e9,sizes,s,frenzy,rain};
}
