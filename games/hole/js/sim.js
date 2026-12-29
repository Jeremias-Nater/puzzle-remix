// The rules, without any drawing: the game and tools/test-levels.mjs both run this.
import {build,edge,rng} from './levels.js';
import {KINDS,height} from './things.js';
import {NEAR,body,caught,feel,move,rest,squeeze} from './body.js';
import {shape} from './shape.js';
const still=u=>{let b=u.sb;if(!b||b.r!==u.r||b.ox!==u.x||b.oz!==u.z||b.oy!==u.yaw){b=u.sb=body(u);b.fixed=true;b.ox=u.x;b.oz=u.z;b.oy=u.yaw}return b}; // something that just stands there
const NONE={gone:true,on:null}; // the ground, for a pile whose lower part is gone
const {abs,sqrt,hypot,min,max,exp,cos,sin,atan2,PI}=Math;
export const POWERS=['magnet','giant','freeze','double'],LASTS={frenzy:5,magnet:10,giant:8,freeze:8,double:10};
const FIT=.92,SPEED=7.2;
export const HOT=36;
const TINY=.2,MANY=14; // smaller things than this many hole sizes, and more than so many at once, fall in a simpler way
const FAR=10; // the magnet fetches what is on the list from this many hole sizes away, other things only from close by

export class Sim{
  constructor(n){
    const L=this.L=build(n);this.items=L.items;this.falling=[];this.events=[];this.rnd=rng(n*31+7);
    this.goal=L.goal;this.time=L.time;this.t=0;this.over=null;this.eaten=0;this.fx={};this.bubbles=[];this.nextBubble=L.twist==='party'?3:7;
    this.me={x:L.start.x,z:L.start.z,vx:0,vz:0,tier:0,pts:0,R:0,combo:0};this.me.R=this.size(this.me);
    this.heat=0;
    for(const o of this.items){o.hx=o.x;o.hz=o.z;if(o.walk)o.dir=o.yaw}
    this.V=this.me.R;this.tick=1;this.show=false; // show: somebody is watching, so things fall in properly (the test players do without)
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
  eat(o,h){
    o.gone=true;this.falling.push(o);o.by=h;o.t=0;o.ox=o.x-h.x;o.oz=o.z-h.z;o.y=o.y||0;o.vy=0;if(this.show&&o.r>h.R*TINY&&this.falling.length<=MANY){o.b=o.b||body(o);o.b.awake=true}else o.b=null;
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
    this.things(dt);this.extras(dt);
    this.fall(dt);
    if(this.goal.list.every(g=>g.got>=g.need))this.over='won';
    else if(this.t>=this.time)this.over='lost';
  }
  fall(dt){ // what was eaten: it counted as soon as it was over the hole, now it tips over the rim and falls
    const {me}=this,R=me.R,real=this.falling.filter(o=>o.b),near=[];let k=0;
    if(real.length){const list=real.map(o=>o.b);for(const o of this.items){if(o.r<R*.3||o.y>0||o.drop>0)continue;const m=R*1.3+o.r;if(abs(o.x-me.x)>m||abs(o.z-me.z)>m)continue;if(!o.b&&o.a>.02)continue;near.push(o.b||still(o))}
      for(const o of real){const b=o.b;if(o.t>.16&&b.y>-.25*R)b.f=max(.5,b.f-1.1*dt); // held up: it squeezes through
        move(b,me,dt,true,this.rim,b.y>-1.5*R&&o.t<.7?[...list,...near]:null)}}
    for(const o of this.falling){o.t+=dt;
      if(o.b){if(o.b.y>-R*3.2&&o.t<2)this.falling[k++]=o;continue}
      const ball=o.r*.7,w=max(0,R-o.r*.9);o.vy-=R*30*dt;o.y+=o.vy*dt;let d=hypot(o.ox,o.oz);const q=d>w?max(w/d,1-12*dt):1;o.ox*=q;o.oz*=q;d*=q;
      const gap=R-d,low=gap<ball&&o.y>-ball?sqrt(max(0,ball*ball-gap*gap))-ball:-1e9;if(o.y<low){o.y=low;o.vy=max(o.vy,-R*2);o.tip=max(o.tip||0,Math.acos(max(-1,min(1,1+low/ball))))}else o.tip=(o.tip||0)+6*dt // rolls over the rim like a ball
      o.x=me.x+o.ox;o.z=me.z+o.oz;if(o.y>-R*3.2-o.r*2)this.falling[k++]=o}
    this.falling.length=k;
  }
  move(h,ix,iz,v,dt,grip){
    const l=hypot(ix,iz),s=l>1?v/l:v,k=1-exp(-grip*dt);h.vx+=(ix*s-h.vx)*k;h.vz+=(iz*s-h.vz)*k;
    h.x+=h.vx*dt;h.z+=h.vz*dt;this.keep(h,h.R*.35);
  }
  keep(h,m){ // push back onto the ground along the shortest way
    const A=this.L.arena,d=edge(A,h.x,h.z)+m;if(d<=0)return;const e=.01*A.hh,gx=edge(A,h.x+e,h.z)-edge(A,h.x-e,h.z),gz=edge(A,h.x,h.z+e)-edge(A,h.x,h.z-e),l=hypot(gx,gz)||1;h.x-=gx/l*d;h.z-=gz/l*d;
  }
  things(dt){
    this.tick++;const {L,me,fx}=this,shy=L.twist==='shy';this.food=0;let kept=0;const all=this.items;
    for(let i=0;i<all.length;i++){
      const o=all[i];if(o.gone)continue;all[kept++]=o;
      if(o.drop>0){o.drop-=dt;o.y=max(0,o.drop)**2*o.r*30;if(o.drop>0)continue;o.y=0}
      if(o.on){ // part of a pile: stays on the one below and drops when that is gone
        while(o.on&&o.on.gone)o.on=o.on.on||null;const b=o.on,y=b?(b.y||0)+height(KINDS[b.kind])*b.r*.97:0;if(b){o.x=b.x;o.z=b.z;b.load=this.tick}
        if(o.y>y){o.vy=(o.vy||0)-o.r*90*dt;o.y=max(y,o.y+o.vy*dt)}else{o.y=y;o.vy=0}
        if(b||o.y>0){if(!b&&o.y>0)o.on=NONE;if(o.r<=me.R*FIT)this.food++;continue}o.on=null;
      }
      const ok=o.r<=me.R*FIT;if(ok&&!o.bomb)this.food++;
      if(o.walk&&!o.b){
        const v=o.walk*o.r;let dx=me.x-o.x,dz=me.z-o.z;
        if(shy&&ok&&hypot(dx,dz)<me.R*4){o.dir=atan2(-dx,-dz);o.x+=sin(o.dir)*me.R*2.6*dt;o.z+=cos(o.dir)*me.R*2.6*dt}
        else{const hx=o.hx-o.x,hz=o.hz-o.z;if(hypot(hx,hz)>o.r*4){const a=atan2(hx,hz);o.dir+=atan2(sin(a-o.dir),cos(a-o.dir))*min(1,dt*3)}else o.dir+=sin(this.t*1.3+o.hx)*dt*.9;o.x+=sin(o.dir)*v*dt;o.z+=cos(o.dir)*v*dt}
        o.yaw+=atan2(sin(o.dir-o.yaw),cos(o.dir-o.yaw))*min(1,dt*8);if(edge(L.arena,o.x,o.z)>-o.r){this.keep(o,o.r);o.dir+=2*dt}
      }
      const dx=me.x-o.x,dz=me.z-o.z,R=me.R,d=hypot(dx,dz),reach=o.bomb||!(fx.magnet>0||fx.frenzy>0)?R+o.r*.3:R*(fx.magnet>0?d<R*FAR&&this.want(o)?FAR:3.4:2.2);
      if(o.b?.awake||!ok&&(d<R+o.r*1.2||o.a||o.dip||o.b)){const load=o.load>=this.tick-1; // a thing that carries a pile stands still
        if(o.b||o.r<=R*NEAR&&!load&&!o.bomb&&d<R+o.r){this.tight(o,dt);if(o.gone)kept--;continue}
        if(this.show)feel(o,me,dt,load);
      }else if(o.a||o.dip){o.a=o.dip=0}
      if(d<=reach){
        if(!ok){}
        else if(d<R-o.r*.3){this.eat(o,me);kept--;continue}
        else{ // pulled in: gently at the rim, from far away with the magnet
          const v=(d>R+o.r*.3?reach>R*4?R*10:R*7*(1.25-d/reach):R*2.2)*dt/d;const m=min(1,v);if(d>R+o.r*.3||o.r<R*.25||!this.blocked(o,dx*m,dz*m)){o.x+=dx*m;o.z+=dz*m}if(o.b){o.b.x=o.x;o.b.z=o.z}
        }
      }
    }
    all.length=kept;
    // never leave the player without food: a few more fall from the sky
    if(this.food<3&&me.tier<L.n)this.rain(6);
  }
  blocked(o,mx,mz){ // would this way take it into something that stands there?
    for(const u of this.items){if(u===o||u.gone||u.on||u.r<o.r*.4||u.drop>0)continue;const dx=u.x-o.x,dz=u.z-o.z,m=(u.r+o.r)*.93;if(abs(dx)<m+abs(mx)&&abs(dz)<m+abs(mz)&&dx*mx+dz*mz>0&&hypot(dx-mx,dz-mz)<m)return true}return false;
  }
  tight(o,dt){ // just too big: a real body that can be wiggled in
    const {me}=this,b=o.b||(o.b=body(o)),near=[];o.a=o.dip=0;const d=hypot(me.x-b.x,me.z-b.z),by=d<me.R+o.r;if(by&&!b.awake){b.awake=true;b.still=0}if(!b.awake)return;
    for(const u of this.items){const m=(o.r+u.r)*1.3;if(u===o||u.gone||u.r<o.r*.3||u.y>0||u.drop>0||abs(u.x-o.x)>m||abs(u.z-o.z)>m)continue;near.push(u.b||still(u))}
    if(by)b.out=0;squeeze(b,me,dt);move(b,me,dt,false,null,near);o.x=b.x;o.z=b.z;
    if(caught(b,me,dt)||b.y<-.1*me.R&&hypot(me.x-b.x,me.z-b.z)<me.R||this.fits(o)&&hypot(me.x-b.x,me.z-b.z)<me.R-o.r*.3){this.eat(o,me);return}
    if(!by)rest(o,b,dt);
    const e=edge(this.L.arena,o.x,o.z)+o.r*.3;if(e>0&&o.b){this.keep(o,o.r*.3);b.x=o.x;b.z=o.z}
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
