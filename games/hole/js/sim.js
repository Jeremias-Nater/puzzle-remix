// The rules, without any drawing: the game and tools/test-levels.mjs both run this.
import {build,edge,rng} from './levels.js';
import {TINY,body,foot,run,up} from './body.js';
import {shape} from './shape.js';
const {abs,sqrt,hypot,min,max,exp,cos,sin,atan2,PI}=Math;
export const POWERS=['magnet','giant','freeze','double'],LASTS={frenzy:5,magnet:10,giant:8,freeze:8,double:10};
const FIT=.92,SPEED=7.2;
export const HOT=36;
const MANY=16; // with more bodies than this only the bigger ones keep their real outline
const FAR=10; // the magnet fetches what is on the list from this many hole sizes away, other things only from close by

export class Sim{
  constructor(n){
    const L=this.L=build(n);this.items=L.items;this.falling=[];this.events=[];this.rnd=rng(n*31+7);
    this.goal=L.goal;this.time=L.time;this.t=0;this.over=null;this.eaten=0;this.fx={};this.bubbles=[];this.nextBubble=L.twist==='party'?3:7;
    this.me={x:L.start.x,z:L.start.z,vx:0,vz:0,tier:0,pts:0,R:0,combo:0};this.me.R=this.size(this.me);
    this.heat=0;
    for(const o of this.items){o.hx=o.x;o.hz=o.z;if(o.walk)o.dir=o.yaw}
    this.V=this.me.R;this.awake=[]; // the bodies that move
    this.rim=null;for(const o of this.items)if(!o.bomb)shape(o.kind); // worked out now, not in the middle of the game
  }
  // how big a hole is: a jump for every new size, and a little growth on the way there
  size(h){const {L}=this,k=h.tier,p=k<L.n?min(1,h.pts/L.need[k]):0;return L.r0*Math.pow(L.f,min(k,L.n-1))*(k<L.n?1.3*(1+.2*p):1.95)}
  fits(o,h=this.me){return o.r<=h.R*FIT}
  start(power,seconds=LASTS[power]){this.fx[power]=(this.fx[power]||0)+seconds;this.events.push({type:'power',power})}
  tell(type,o){this.events.push({type,...o})}
  want(o){ // is this one of the things the level asks for?
    for(const g of this.goal.list)if(g.got<g.need&&g.kind===o.kind&&!g.boss===!o.boss)return g;return null;
  }
  eat(o,h){ // it has really dropped below the ground
    o.gone=true;o.by=h;o.t=0;this.falling.push(o);
    if(o.bomb){this.time=max(this.t+1,this.time-5);this.lost=(this.lost||0)+5;h.stun=.5;h.pts=max(0,h.pts-this.L.need[min(h.tier,this.L.n-1)]*.25);this.tell('bomb',{o});return}
    this.eaten++;h.combo=this.t-(h.last||-9)<.7?h.combo+1:0;h.last=this.t;
    const g=this.want(o);if(g)g.got++;
    // eating fast heats the hole up until it goes wild for a moment
    if(!(this.fx.frenzy>0)&&(this.heat+=o.r>h.R*.25?1:.3)>=HOT){this.heat=0;this.start('frenzy')}
    this.tell('eat',{o,goal:g,combo:h.combo});this.feed(h,o.tier,this.fx.double>0?2:1);
  }
  feed(h,tier,k){
    const {L}=this;if(h.tier>=L.n)return;
    h.pts+=k*2**min(tier,h.tier)*(tier>h.tier?1.4:1);
    while(h.tier<L.n&&h.pts>=L.need[h.tier]){h.pts-=L.need[h.tier];h.tier++;this.tell('size',{tier:h.tier})}
    if(h.tier>=L.n)h.pts=0;
  }
  step(dt,ix,iz){
    if(this.over)return;
    const {L,me,fx}=this;for(const k in fx)if(fx[k]>0&&(fx[k]-=dt)<=0){fx[k]=0;this.tell('end',{power:k})}
    if(!(fx.freeze>0))this.t+=dt;
    this.V+=(Math.pow(me.R,.93)-this.V)*(1-exp(-3*dt));
    if(this.t-(me.last||0)>.8)this.heat=max(0,this.heat-dt*9);
    if(me.stun>0){me.stun-=dt;ix=iz=0}
    this.move(me,ix,iz,SPEED*this.V*(fx.frenzy>0?1.3:1),dt,16);
    me.R+=(this.size(me)*(fx.giant>0?1.65:1)-me.R)*(1-exp(-7*dt));
    this.things(dt);this.extras(dt);this.physics(dt);
    if(this.goal.list.every(g=>g.got>=g.need))this.over='won';
    else if(this.t>=this.time)this.over='lost';
  }
  wake(o){ // from now on it is a body: a small one a ball, everything else with its real outline
    const b=o.b||(o.b=body(o,o.r<this.me.R*(this.awake.length>MANY?TINY*1.7:TINY)));if(!b.awake){b.awake=true;b.still=0;b.look=0;this.awake.push(b)}return b;
  }
  physics(dt,over){
    const {me,items}=this,R=me.R,list=this.awake,pairs=[],fast=hypot(me.vx,me.vz)>.03*R;
    // the hole takes the ground away from below them
    if(!over)for(const o of items){if(o.drop>0||o.on||o.b?.awake)continue;const s=o.b?.s||shape(o.kind),d=hypot(o.x-me.x,o.z-me.z);if(d<R+o.r*s.wide&&(fast||!o.b))this.wake(o)}
    // piles: what stands on something that moves comes along by itself
    for(const o of items)if(o.on&&!(o.drop>0)&&(o.on.gone||o.on.b)){o.on=null;this.wake(o)}
    for(let i=0;i<list.length;i++){const b=list[i],m=b.r*b.s.size;
      if(!(b.look-->0)){b.look=6;b.near=items.filter(o=>{const k=(m+o.r*1.25)*1.05+R*.9;return abs(o.x-b.x)<k&&abs(o.z-b.z)<k&&o!==b.o})} // looks around ten times a second
      for(const o of b.near){const c=o.b;if(o.gone||o.drop>0||c&&c.awake&&c.n<i)continue;const k=(m+o.r*1.25)*1.05;if(abs(o.x-b.x)>k||abs(o.z-b.z)>k)continue;if(b.ball&&o.r<b.r)continue;const u=c||(o.b0?.x0===o.x&&o.b0.z0===o.z&&o.b0.y0===o.yaw?o.b0:this.ghost(o));if(u.awake&&u.n<i)continue;pairs.push(b,u)}
      b.n=i;if(b.o.gone&&b.y>-2*R)for(let j=i+1;j<list.length;j++)if(list[j].o.gone&&list[j].y>-2*R)pairs.push(b,list[j]);
    }
    run(list,pairs,me,dt,this.rim);
    for(let i=1;i<pairs.length;i+=2){const u=pairs[i];if(u.bump&&!u.awake&&!u.o.gone){u.bump=0;this.wake(u.o)}}
    let k=0;for(const b of list){const o=b.o,d=hypot(b.x-me.x,b.z-me.z);
      if(o.gone){o.t+=dt;if(b.y>-R*3.2&&o.t<3){list[k++]=b;continue}o.done=true;continue}
      const e=edge(this.L.arena,b.x,b.z)+min(o.r,R)*.4;if(e>0){const x=b.x,z=b.z;this.keep(b,min(o.r,R)*.4);if(b.x!==x)b.vx=0;if(b.z!==z)b.vz=0}
      const f=foot(b);o.x=b.x;o.z=b.z;o.y=0;
      if(b.y<-.12*R&&d<R*1.05){this.eat(o,me);list[k++]=b;continue}
      const near=d<R+o.r*b.s.wide,fits=this.fits(o);
      // what fits must not stay stuck, and what is just too big and hangs in the hole must not plug it for good: it squeezes through
      if(near&&d<R&&(fits||o.r<R*1.45&&b.low<-.05*R)){b.jam+=dt;if(b.jam>(fits?.5:1.5))b.f=max(min(b.jam>3?.5:.72,.78*R/o.r),b.f-.5*dt)}else{b.jam=0;if(b.f<1)b.f=min(1,b.f+.5*dt)}
      b.still+=dt;if(b.still>.35){const l=b.last,rest=l&&!(near&&fast)&&b.f===1&&!b.jam&&hypot(b.x-l[0],b.y-l[1],b.z-l[2])<(d>5*R?.12:.03)*R&&abs(b.qx*l[3]+b.qy*l[4]+b.qz*l[5]+b.qw*l[6])>(d>5*R?.997:.9995);if(!rest){b.last=[b.x,b.y,b.z,b.qx,b.qy,b.qz,b.qw];b.still=0}}
      if(b.still>.35){b.still=0;b.last=null;b.awake=false;b.vx=b.vy=b.vz=b.ax=b.ay=b.az=0;if(!near&&up(b)>.9995&&abs(f[1])<.02*o.r){o.yaw=2*atan2(b.qy,b.qw);o.x=f[0];o.z=f[2];o.b=null}continue}
      list[k++]=b}
    list.length=k;this.falling=this.falling.filter(o=>!o.done);
  }
  ghost(o){const b=o.b0=body(o);b.x0=o.x;b.z0=o.z;b.y0=o.yaw;o.b=null;return b} // something that just stands there
  move(h,ix,iz,v,dt,grip){
    const l=hypot(ix,iz),s=l>1?v/l:v,k=1-exp(-grip*dt);h.vx+=(ix*s-h.vx)*k;h.vz+=(iz*s-h.vz)*k;
    h.x+=h.vx*dt;h.z+=h.vz*dt;this.keep(h,h.R*.35);
  }
  keep(h,m){ // push back onto the ground along the shortest way
    const A=this.L.arena,d=edge(A,h.x,h.z)+m;if(d<=0)return;const e=.01*A.hh,gx=edge(A,h.x+e,h.z)-edge(A,h.x-e,h.z),gz=edge(A,h.x,h.z+e)-edge(A,h.x,h.z-e),l=hypot(gx,gz)||1;h.x-=gx/l*d;h.z-=gz/l*d;
  }
  things(dt){
    this.tick=(this.tick||0)+1;const {L,me,fx}=this,shy=L.twist==='shy';this.food=0;let kept=0;const all=this.items;
    for(let i=0;i<all.length;i++){
      const o=all[i];if(o.gone)continue;all[kept++]=o;
      if(o.drop>0){o.drop-=dt;o.y=max(0,o.drop)**2*o.r*30;if(o.drop>0)continue;o.y=0}
      if(o.on){if(o.r<=me.R*FIT)this.food++;continue} // part of a pile
      const ok=o.r<=me.R*FIT;if(ok&&!o.bomb)this.food++;
      if(o.walk&&!o.b){
        const v=o.walk*o.r;let dx=me.x-o.x,dz=me.z-o.z;
        if(shy&&ok&&hypot(dx,dz)<me.R*4){o.dir=atan2(-dx,-dz);o.x+=sin(o.dir)*me.R*2.6*dt;o.z+=cos(o.dir)*me.R*2.6*dt}
        else{const hx=o.hx-o.x,hz=o.hz-o.z;if(hypot(hx,hz)>o.r*4){const a=atan2(hx,hz);o.dir+=atan2(sin(a-o.dir),cos(a-o.dir))*min(1,dt*3)}else o.dir+=sin(this.t*1.3+o.hx)*dt*.9;o.x+=sin(o.dir)*v*dt;o.z+=cos(o.dir)*v*dt}
        o.yaw+=atan2(sin(o.dir-o.yaw),cos(o.dir-o.yaw))*min(1,dt*8);if(edge(L.arena,o.x,o.z)>-o.r){this.keep(o,o.r);o.dir+=2*dt}
        if((i+this.tick)%6===0)for(const u of all){if(u===o||u.gone||u.on||u.r<o.r*.3)continue;const ux=u.x-o.x,uz=u.z-o.z,m=(u.r+o.r)*.95;if(abs(ux)<m&&abs(uz)<m&&hypot(ux,uz)<m&&ux*sin(o.dir)+uz*cos(o.dir)>0){o.dir=atan2(-ux,-uz)+(i%2?.6:-.6);break}} // they don't walk through each other
      }
      if(ok&&!o.bomb&&(fx.magnet>0||fx.frenzy>0)){ // the magnet pulls them over the ground
        const dx=me.x-o.x,dz=me.z-o.z,R=me.R,d=hypot(dx,dz),reach=R*(fx.magnet>0?d<R*FAR&&this.want(o)?FAR:3.4:2.2);if(d<reach&&d>R*.3){const v=d>R+o.r?reach>R*4?R*10:R*7*(1.25-d/reach):R*3,b=o.b;
          if(b?.awake){const k=min(1,14*dt);b.vx+=(dx/d*v-b.vx)*k;b.vz+=(dz/d*v-b.vz)*k}else if(b)this.wake(o);else{const m=min(1,v*dt/d);o.x+=dx*m;o.z+=dz*m;if(d<R*1.6+o.r){const w=this.wake(o);w.vx=dx/d*v;w.vz=dz/d*v}}}
      }
    }
    all.length=kept;
    // never leave the player without food: a few more fall from the sky
    if(this.food<3&&me.tier<L.n)this.rain(6);
  }
  rain(c){
    const {L,me}=this,k=me.tier,kinds=L.items0||(L.items0=this.pool());
    for(let i=0;i<c;i++){const a=this.rnd()*2*PI,d=me.R*(2+3.5*this.rnd()),r=L.r0*Math.pow(L.f,k)*(.86+this.rnd()*.2),o={r,tier:k,kind:kinds[k][this.rnd()*kinds[k].length|0],yaw:a,drop:.6+i*.09,x:me.x+cos(a)*d,z:me.z+sin(a)*d};
      this.keep(o,r);o.hx=o.x;o.hz=o.z;this.items.push(o)}
    this.tell('rain',{});
  }
  pool(){const p=[];for(const o of this.L.items.concat(this.falling))if(!o.boss&&!o.bomb)(p[o.tier]=p[o.tier]||[]).push(o.kind);for(let k=0;k<this.L.n;k++)p[k]=p[k]||p[k-1]||p.find(Boolean);return p}
  extras(dt){ // power-ups float in close by, whatever size the hole has
    const {L,me}=this;if((this.nextBubble-=dt)<=0){
      this.nextBubble=L.twist==='party'?5:10+this.rnd()*4;
      const list=['magnet','giant','clock','double','freeze'],a=this.rnd()*2*PI,b={power:list[this.rnd()*list.length|0],x:me.x+cos(a)*me.R*5,z:me.z+sin(a)*me.R*5,r:me.R*.75,left:13,t:0};
      this.keep(b,b.r);this.bubbles.push(b);
    }
    this.bubbles=this.bubbles.filter(b=>{
      b.t+=dt;if((b.left-=dt)<=0)return false;b.r=max(b.r,me.R*.6);if(hypot(b.x-me.x,b.z-me.z)>me.R+b.r*.5)return true;
      if(b.power==='clock'){this.time+=10;this.tell('power',{power:'clock'})}else this.start(b.power);return false;
    });
  }
  // the best thing to go to for the test player
  target(){
    const {me,L}=this,full=me.tier>=L.n;let best=null,bs=1e9;
    for(const o of this.items){
      if(o.bomb||o.r>me.R*FIT||o.drop>0||o.on)continue;const g=this.want(o);if(full&&!g)continue;
      const s=(hypot(o.x-me.x,o.z-me.z)+me.R*.4)/(g?6:(o.r/me.R)**1.5+.02);if(s<bs){bs=s;best=o}
    }
    return best;
  }
  // for the arrow at the edge of the screen: the nearest thing on the list that fits
  seek(){
    const {me}=this;let best=null,bs=1e9;for(const o of this.items)if(!o.bomb&&this.fits(o)&&!(o.drop>0)&&this.want(o)){const d=hypot(o.x-me.x,o.z-me.z);if(d<bs){bs=d;best=o}}
    return best;
  }
}
