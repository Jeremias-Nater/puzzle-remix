// The rules, without any drawing: the game and tools/test-levels.mjs both run this.
import {build,edge,rng} from './levels.js';
import {KINDS,height} from './things.js';
const NONE={gone:true,on:null}; // the ground, for a pile whose lower part is gone
const {hypot,min,max,exp,cos,sin,atan2,PI}=Math;
export const POWERS=['magnet','giant','speed','freeze','double'],LASTS={frenzy:5,magnet:9,giant:8,speed:8,freeze:8,double:10};
const FIT=.92,SPEED=7.2;
export const HOT=36;

export class Sim{
  constructor(n){
    const L=this.L=build(n);this.items=L.items;this.falling=[];this.events=[];this.rnd=rng(n*31+7);
    this.goal=L.goal;this.time=L.time;this.t=0;this.over=null;this.eaten=0;this.fx={};this.bubbles=[];this.nextBubble=L.twist==='party'?3:7;
    this.me={x:L.start.x,z:L.start.z,vx:0,vz:0,tier:0,pts:0,R:0,me:true,safe:4,combo:0};this.me.R=this.size(this.me);
    if(L.goal.type==='bonus'){this.me.tier=L.n;this.me.R=this.size(this.me)}
    this.holes=[this.me];this.heat=0;
    if(L.goal.type==='rivals')for(let i=0;i<L.goal.list[0].need;i++){
      // they start bigger than the player, further out: grow first, then turn the tables
      const h={vx:0,vz:0,tier:L.n-2,pts:0,R:.7,hue:i,think:0,safe:0};h.R=this.size(h);
      let far=-1;for(let k=0;k<12;k++){const a=this.rnd()*2*PI,d=h.R*(7+6*this.rnd()),q={x:L.start.x+cos(a)*d,z:L.start.z+sin(a)*d,R:h.R};this.keep(q,h.R);const f=min(...this.holes.map(o=>hypot(o.x-q.x,o.z-q.z)));if(f>far){far=f;h.x=q.x;h.z=q.z}}
      this.holes.push(h);
    }
    for(const o of this.items){o.hx=o.x;o.hz=o.z;if(o.walk)o.dir=o.yaw}
    this.V=this.me.R;
  }
  // how big a hole is: a jump for every new size, and a little growth on the way there
  size(h){const {L}=this,k=h.tier,p=k<L.n?min(1,h.pts/L.need[k]):0;return L.r0*Math.pow(L.f,min(k,L.n-1))*(k<L.n?1.3*(1+.2*p):1.95)}
  fits(o,h=this.me){return o.r<=h.R*FIT}
  start(power,seconds=LASTS[power]){this.fx[power]=(this.fx[power]||0)+seconds;this.events.push({type:'power',power})}
  tell(type,o){this.events.push({type,...o})}
  want(o){ // is this one of the things the level asks for?
    const order=this.goal.type==='order';
    for(const g of this.goal.list){if(order&&g.got<g.need)return g.kind===o.kind&&g.tier===o.tier?g:null;if(g.got<g.need&&(g.gold?o.gold:g.any?true:o.boss?this.goal.type==='boss':g.kind===o.kind&&g.tier===o.tier))return g}return null;
  }
  eat(o,h){
    o.gone=true;this.falling.push(o);o.by=h;o.t=0;o.ox=o.x-h.x;o.oz=o.z-h.z;o.y=o.y||0;o.vy=0;
    if(!h.me){this.feed(h,o.tier,.4);return}
    if(o.bomb){this.time=max(this.t+1,this.time-5);this.lost=(this.lost||0)+5;h.stun=.5;h.pts=max(0,h.pts-this.L.need[min(h.tier,this.L.n-1)]*.25);this.tell('bomb',{o});return}
    this.eaten++;h.combo=this.t-(h.last||-9)<.7?h.combo+1:0;h.last=this.t;
    let g=this.want(o);if(g)g.got++;
    if(this.goal.type==='streak'){const s=this.goal.list[1];if(h.combo+1>s.got&&s.got<s.need){s.got=h.combo+1;g=s}}
    // eating fast heats the hole up until it goes wild for a moment
    if(!(this.fx.frenzy>0)&&(this.heat+=o.r>h.R*.25?1:.3)>=HOT){this.heat=0;this.start('frenzy')}
    this.tell('eat',{o,goal:g,combo:h.combo});this.feed(h,o.tier,this.fx.double>0?2:1);
  }
  feed(h,tier,k){
    const {L}=this;if(h.tier>=L.n||!h.me&&h.tier>=L.n-1)return; // rivals never reach the last size, so they can always be beaten
    h.pts+=k*2**min(tier,h.tier)*(tier>h.tier?1.4:1);
    while(h.tier<L.n&&h.pts>=L.need[h.tier]){h.pts-=L.need[h.tier];h.tier++;if(h.me){const g=this.goal.list[0];if(g.grow)g.got=h.tier;this.tell('size',{tier:h.tier})}}
    if(h.tier>=L.n)h.pts=0;
  }
  step(dt,ix,iz){
    if(this.over)return;
    const {L,me,fx}=this;for(const k in fx)if(fx[k]>0&&(fx[k]-=dt)<=0){fx[k]=0;this.tell('end',{power:k})}
    if(!(fx.freeze>0))this.t+=dt;
    this.V+=(Math.pow(me.R,.93)-this.V)*(1-exp(-3*dt));
    if(this.t-(me.last||0)>.8)this.heat=max(0,this.heat-dt*9);
    if(me.stun>0){me.stun-=dt;ix=iz=0}
    if(L.twist==='wind'){const a=L.seed+this.t*.22,k=max(0,sin(this.t*.9))**.7;this.wind={x:cos(a)*k,z:sin(a)*k};ix+=this.wind.x*.3;iz+=this.wind.z*.3}
    this.move(me,ix,iz,SPEED*this.V*(fx.speed>0?1.55:fx.frenzy>0?1.3:1),dt,L.twist==='ice'?2.6:16);
    for(const h of this.holes)if(!h.me)this.rival(h,dt);
    for(const h of this.holes){
      let want=this.size(h);if(h.me&&fx.giant>0)want*=1.65;h.R+=(want-h.R)*(1-exp(-7*dt));if(h.safe>0)h.safe-=dt;
    }
    this.things(dt);this.meet();this.extras(dt);this.gates(dt);this.supply(dt);
    let k=0;for(const o of this.falling){o.t+=dt;const R=o.by.R;o.vy-=R*26*dt;o.y+=o.vy*dt;const d=hypot(o.ox,o.oz),m=max(0,R-o.r*.9);if(d>m){const q=max(m/d,1-9*dt);o.ox*=q;o.oz*=q}o.x=o.by.x+o.ox;o.z=o.by.z+o.oz;if(o.y>-R*3.4-o.r*2)this.falling[k++]=o}
    this.falling.length=k;
    if(this.goal.list.every(g=>g.got>=g.need))this.over='won';
    else if(this.t>=this.time)this.over=this.goal.type==='bonus'?'won':'lost';
  }
  move(h,ix,iz,v,dt,grip){
    const l=hypot(ix,iz),s=l>1?v/l:v,k=1-exp(-grip*dt);h.vx+=(ix*s-h.vx)*k;h.vz+=(iz*s-h.vz)*k;
    h.x+=h.vx*dt;h.z+=h.vz*dt;this.keep(h,h.R*.35);
  }
  keep(h,m){ // push back onto the ground along the shortest way
    const A=this.L.arena,d=edge(A,h.x,h.z)+m;if(d<=0)return;const e=.01*A.hh,gx=edge(A,h.x+e,h.z)-edge(A,h.x-e,h.z),gz=edge(A,h.x,h.z+e)-edge(A,h.x,h.z-e),l=hypot(gx,gz)||1;h.x-=gx/l*d;h.z-=gz/l*d;
  }
  things(dt){
    const {L,me,fx,holes}=this,shy=L.twist==='shy';this.food=0;let kept=0;const all=this.items;
    for(let i=0;i<all.length;i++){
      const o=all[i];if(o.gone)continue;all[kept++]=o;
      if(o.drop>0){o.drop-=dt;o.y=max(0,o.drop)**2*o.r*30;if(o.drop>0)continue;o.y=0}
      if(o.on){ // part of a pile: stays on the one below and drops when that is gone
        while(o.on&&o.on.gone)o.on=o.on.on||null;const b=o.on,y=b?(b.y||0)+height(KINDS[b.kind])*b.r*.97:0;if(b){o.x=b.x;o.z=b.z}
        if(o.y>y){o.vy=(o.vy||0)-o.r*90*dt;o.y=max(y,o.y+o.vy*dt)}else{o.y=y;o.vy=0}
        if(b||o.y>0){if(!b&&o.y>0)o.on=NONE;if(o.r<=me.R*FIT)this.food++;continue}o.on=null;
      }
      const ok=o.r<=me.R*FIT;if(ok&&!o.bomb)this.food++;
      if(o.walk){
        const v=o.walk*o.r;let dx=me.x-o.x,dz=me.z-o.z;
        if(shy&&ok&&hypot(dx,dz)<me.R*4){o.dir=atan2(-dx,-dz);o.x+=sin(o.dir)*me.R*2.6*dt;o.z+=cos(o.dir)*me.R*2.6*dt}
        else{const hx=o.hx-o.x,hz=o.hz-o.z;if(hypot(hx,hz)>o.r*4){const a=atan2(hx,hz);o.dir+=atan2(sin(a-o.dir),cos(a-o.dir))*min(1,dt*3)}else o.dir+=sin(this.t*1.3+o.hx)*dt*.9;o.x+=sin(o.dir)*v*dt;o.z+=cos(o.dir)*v*dt}
        o.yaw+=atan2(sin(o.dir-o.yaw),cos(o.dir-o.yaw))*min(1,dt*8);if(edge(L.arena,o.x,o.z)>-o.r){this.keep(o,o.r);o.dir+=2*dt}
      }
      if(this.wind&&!o.boss&&!o.bomb){o.x+=this.wind.x*o.r*.9*dt;o.z+=this.wind.z*o.r*.9*dt;if(edge(L.arena,o.x,o.z)>-o.r)this.keep(o,o.r)}
      o.lean=0;
      for(const h of holes){
        const dx=h.x-o.x,dz=h.z-o.z,R=h.R,reach=h.me&&!o.bomb&&(fx.magnet>0||fx.frenzy>0)?R*(fx.magnet>0?3.4:2.2):R+o.r*.3;
        if(dx>reach||dx<-reach||dz>reach||dz<-reach)continue;
        const d=hypot(dx,dz);if(d>reach)continue;
        if(o.r>R*FIT){if(d<R)o.shake=.25;continue}
        if(d<R-o.r*.3){this.eat(o,h);kept--;break}
        // pulled in: gently at the rim, from far away with the magnet
        const v=(d>R+o.r*.3?R*7*(1.25-d/reach):R*2.2)*dt/d;o.x+=dx*min(1,v);o.z+=dz*min(1,v);o.lean=max(0,1-(d-R+o.r*.3)/(o.r*.6));o.la=atan2(dx,dz);
      }
      if(o.shake>0)o.shake-=dt;
    }
    all.length=kept;
    // never leave the player without food: a few more fall from the sky
    if(this.food<3&&me.tier<L.n)this.rain(6);
  }
  gates(dt){ // through one gate and out of the other
    const {me,L}=this;this.gate=max(0,(this.gate||0)-dt);const P=L.portals;if(!P.length||me.tier>=L.n&&this.goal.type==='grow')return;
    const near=P.findIndex(p=>hypot(p.x-me.x,p.z-me.z)<me.R*.6);if(near<0){this.left=true;return}
    if(!this.left||this.gate>0)return;const q=P[1-near];this.left=false;this.gate=3;me.x=q.x;me.z=q.z;me.safe=max(me.safe,1.5);this.tell('gate',{});
  }
  supply(dt){ // more food from the sky where a level needs it
    const {me,L,goal}=this;if((this.next=(this.next??2.5)-dt)>0)return;this.next=2.5;
    if(goal.type==='order'){const g=goal.list.find(g=>g.got<g.need);if(g&&this.items.filter(o=>o.kind===g.kind&&o.tier===g.tier).length<g.need-g.got)this.rain(g.need-g.got,g)}
    if(L.twist==='shower'&&me.tier<L.n)this.rain(4,null,true);
    if(goal.type==='streak'&&me.tier>=L.n&&this.food<goal.list[1].need*1.5)this.rain(12);
  }
  rain(c,only=null,quiet=false){
    const {L,me}=this,k=only?only.tier:min(me.tier,L.n-1),kinds=L.items0||(L.items0=this.pool());
    for(let i=0;i<c;i++){const a=this.rnd()*2*PI,d=me.R*(2+3.5*this.rnd()),r=L.r0*Math.pow(L.f,k)*(.86+this.rnd()*.2),o={r,tier:k,kind:only?only.kind:kinds[k][this.rnd()*kinds[k].length|0],yaw:a,drop:.6+i*.09,x:me.x+cos(a)*d,z:me.z+sin(a)*d};
      this.keep(o,r);o.hx=o.x;o.hz=o.z;this.items.push(o)}
    if(!quiet)this.tell('rain',{});
  }
  pool(){const p=[];for(const o of this.L.items.concat(this.falling))if(!o.boss&&!o.bomb)(p[o.tier]=p[o.tier]||[]).push(o.kind);for(let k=0;k<this.L.n;k++)p[k]=p[k]||p[k-1]||p.find(Boolean);return p}
  rival(h,dt){
    const {me}=this;if((h.think-=dt)<=0){
      h.think=.35;let best=null,bs=1e9;for(const o of this.items){if(o.bomb||o.on||o.r>h.R*FIT||o.r<h.R*.42)continue;const s=hypot(o.x-h.x,o.z-h.z)/(o.r+h.R*.3);if(s<bs){bs=s;best=o}}
      const dx=me.x-h.x,dz=me.z-h.z,d=hypot(dx,dz);
      h.aim=me.R>h.R*1.12&&d<me.R*3.5?{x:h.x-dx,z:h.z-dz}:h.R>me.R*1.12&&d<h.R*3.2&&!(me.safe>0)&&(this.t+h.hue*3)%8<2.5?me:best; // hunts in short bursts
    }
    const a=h.aim,dx=a?a.x-h.x:0,dz=a?a.z-h.z:0,d=hypot(dx,dz)||1;this.move(h,dx/d,dz/d,SPEED*.55*Math.pow(h.R,.93),dt,8);
  }
  meet(){
    const {me,L}=this;for(let i=this.holes.length-1;i>0;i--){
      const h=this.holes[i],d=hypot(h.x-me.x,h.z-me.z);
      if(me.R>h.R*1.1&&d<me.R-h.R*.3){this.holes.splice(i,1);this.goal.list[0].got++;for(const o of this.falling)if(o.by===h)o.by=me;this.tell('rival',{h});this.feed(me,min(me.tier,L.n-1),3)}
      else if(h.R>me.R*1.1&&d<h.R-me.R*.3&&!(me.safe>0)){ // swallowed: spat out where the level began, or at least far away
        me.pts*=.6;me.safe=5;const a=atan2(L.start.x-h.x,L.start.z-h.z),far=max(h.R*5,hypot(L.start.x-h.x,L.start.z-h.z));me.x=h.x+sin(a)*far;me.z=h.z+cos(a)*far;this.keep(me,me.R);me.vx=me.vz=0;this.tell('swallowed',{});
      }
    }
  }
  extras(dt){ // power-ups float in close by, whatever size the hole has
    const {L,me}=this;if((this.nextBubble-=dt)<=0){
      this.nextBubble=L.twist==='party'?5:10+this.rnd()*4;
      const list=['magnet','giant','speed','clock','double','freeze'],a=this.rnd()*2*PI,b={power:list[this.rnd()*list.length|0],x:me.x+cos(a)*me.R*5,z:me.z+sin(a)*me.R*5,r:me.R*.75,left:13,t:0};
      this.keep(b,b.r);this.bubbles.push(b);
    }
    this.bubbles=this.bubbles.filter(b=>{
      b.t+=dt;if((b.left-=dt)<=0)return false;b.r=max(b.r,me.R*.6);if(hypot(b.x-me.x,b.z-me.z)>me.R+b.r*.5)return true;
      if(b.power==='clock'){this.time+=10;this.tell('power',{power:'clock'})}else this.start(b.power);return false;
    });
  }
  // the nearest thing worth going to, for the arrow at the edge of the screen (and for the test player)
  target(){
    const {me,L}=this,any=['feast','bonus','streak'].includes(this.goal.type);let best=null,bs=1e9;const full=me.tier>=L.n;
    if(this.goal.type==='rivals')for(const h of this.holes)if(!h.me&&me.R>h.R*1.1){const s=hypot(h.x-me.x,h.z-me.z)/3;if(s<bs){bs=s;best=h}}
    for(const o of this.items){
      if(o.bomb||o.r>me.R*FIT||o.drop>0||o.on)continue;const g=any?null:this.want(o);if(full&&!g&&!any)continue;
      const s=(hypot(o.x-me.x,o.z-me.z)+me.R*.4)/(g?6:any&&full?1:(o.r/me.R)**1.5+.02);if(s<bs){bs=s;best=o}
    }
    return best;
  }
}
