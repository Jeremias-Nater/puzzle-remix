// Replaces the levels that don't fit the plan in levels-lib.mjs by new ones with the same number and makes those that are missing; all others stay as they are.
// So a second run changes nothing. Usage: node make-levels.mjs (a few minutes on 4 cores)
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {Worker,isMainThread,parentPort} from 'node:worker_threads';
import {availableParallelism} from 'node:os';
import {COUNT,DIRS,PER_FILE,decode,encode,fits,kind,plan,ray,rng,solve,wins} from './levels-lib.mjs';
let rnd;
const pick=a=>a[rnd()*a.length|0];

// u and v run from -1 to 1 across the board
const SHAPES={
  circle:(u,v)=>u*u+v*v<=1.03,
  diamond:(u,v)=>Math.abs(u)+Math.abs(v)<=1.08,
  heart:(u,v)=>{const x=u*1.15,y=-v*1.12+.12,a=x*x+y*y-1;return a*a*a-x*x*y*y*y<=0},
  ring:(u,v)=>{const d=u*u+v*v;return d<=1.03&&d>=.13},
  cross:(u,v)=>Math.abs(u)<=.45||Math.abs(v)<=.45,
  hourglass:(u,v)=>Math.abs(u)<=.35+.65*Math.abs(v),
  frame:(u,v)=>Math.abs(u)>.36||Math.abs(v)>.36,
  steps:(u,v)=>Math.abs(u+v)<=1.15,
  star:(u,v)=>{const a=Math.atan2(u,-v),k=Math.PI/5,b=Math.abs(((a%(2*k))+3*k)%(2*k)-k)/k;return Math.hypot(u,v)<=.5+.6*b},
  hexagon:(u,v)=>Math.abs(u)<=1&&Math.abs(v)+Math.abs(u)*.5<=1.03,
  triangle:(u,v)=>Math.abs(u)<=(v+1.15)/2.05,
  moon:(u,v)=>u*u+v*v<=1.03&&(u-.55)**2+v*v>=.42,
  arrow:(u,v)=>v<0?Math.abs(u)<=v+1.08:Math.abs(u)<=.42,
  windows:(u,v)=>Math.abs(Math.abs(u)-.5)>.2||Math.abs(Math.abs(v)-.5)>.2,
  zigzag:(u,v)=>Math.abs(u-.38*Math.sin(v*5))<=.62,
};
Object.assign(SHAPES,{
  butterfly:(u,v)=>Math.abs(u)<=.14&&Math.abs(v)<=.8||((Math.abs(u)-.52)/.48)**2+((v+.42)/.55)**2<=1||((Math.abs(u)-.42)/.4)**2+((v-.55)/.45)**2<=1,
  flower:(u,v)=>Math.hypot(u,v)<=.72+.28*Math.cos(6*Math.atan2(u,v)),
  clover:(u,v)=>Math.hypot(Math.abs(u)-.47,Math.abs(v)-.47)<=.53||Math.abs(u)+Math.abs(v)<=.6,
  house:(u,v)=>v<-.15?Math.abs(u)<=(v+1.05)/.9:Math.abs(u)<=.82&&!(Math.abs(u)<=.2&&v>.45),
  tree:(u,v)=>v>.7?Math.abs(u)<=.25:v>.1?Math.abs(u)<=.35+(v-.1)*1.08:v>-.45?Math.abs(u)<=.22+(v+.45)*1.05:Math.abs(u)<=(v+1.08)*.95,
  fish:(u,v)=>((u+.25)/.75)**2+(v/.75)**2<=1||u>.3&&Math.abs(v)<=(u-.2)*1.15,
  mushroom:(u,v)=>v<=.1?u*u+((v-.1)/1.1)**2<=1.03:Math.abs(u)<=.42+.1*v,
  crown:(u,v)=>v>-.05?Math.abs(u)<=1:v>=.05-1.05*Math.abs(Math.cos(u*Math.PI)),
  bolt:(u,v)=>v<.12?Math.abs(u-.12+v*.45)<=.5:Math.abs(u+.05+(v-.12)*.35)<=.62*(1.12-v)+.1,
  eight:(u,v)=>{const d=Math.hypot(u,(Math.abs(v)-.48)*1.55);return d<=.85&&d>=.24},
  cat:(u,v)=>u*u+((v-.2)/.8)**2<=1.02||v<0&&v>=-1+Math.abs(Math.abs(u)-.68)*2.1&&Math.abs(u)<=.98,
  apple:(u,v)=>((Math.abs(u)-.4)/.6)**2+((v-.2)/.8)**2<=1||Math.abs(u)<=.4&&v>-.42&&v<.85||Math.abs(u-.08)<=.12&&v<0,
  letterS:(u,v)=>Math.abs(v)>.62||Math.abs(v)<.2||(v<0?u<-.4:u>.4),
  wave:(u,v)=>Math.abs(v-.3*Math.sin(u*4.5))<=.68,
  pinwheel:(u,v)=>{const a=Math.atan2(v,u)+Math.PI,k=a/(Math.PI/2)%1;return Math.hypot(u,v)<=1.15-.75*k},
});

// Built backwards: each new snake has a clear way out past the ones already there, and later ones may fill that way.
function build(c,r,mask,maxLen){
  const N=c*r,g=new Int16Array(N).fill(-1),snakes=[],inB=(x,y)=>x>=0&&y>=0&&x<c&&y<r;
  const open=(x,y)=>inB(x,y)&&mask[y*c+x]&&g[y*c+x]<0;
  const way=(x,y,d)=>{const o=[];for(x+=d[0],y+=d[1];inB(x,y);x+=d[0],y+=d[1]){if(g[y*c+x]>=0)return null;o.push(y*c+x)}return o};
  const depth=(x,y)=>Math.min(x,y,c-1-x,r-1-y);
  const dead=new Set();
  for(;;){
    let best=null,bs=-1;
    for(let p=0;p<N;p++)if(mask[p]&&g[p]<0&&!dead.has(p)){const s=depth(p%c,p/c|0)+rnd()*2.5;if(s>bs){bs=s;best=p}}
    if(best===null)break;
    const x=best%c,y=best/c|0,opts=[];
    for(const d of DIRS)if(open(x-d[0],y-d[1])){const w=way(x,y,d);if(w)opts.push([d,w,(w.length+1)*(.4+rnd())])}
    if(!opts.length){dead.add(best);continue}
    opts.sort((a,b)=>b[2]-a[2]);
    const [d,w]=opts[0],own=new Set(w),cells=[best,(y-d[1])*c+x-d[0]],used=new Set(cells);
    const len=3+Math.floor(Math.pow(rnd(),1.25)*(maxLen-2));
    let last=d.map(v=>-v);
    while(cells.length<len){
      const q=cells[cells.length-1],qx=q%c,qy=q/c|0;let nb=null,ns=1e9;
      for(const e of DIRS){
        const nx=qx+e[0],ny=qy+e[1],n=ny*c+nx;
        if(!open(nx,ny)||used.has(n)||own.has(n))continue;
        let ex=0;for(const f of DIRS){const m=(ny+f[1])*c+nx+f[0];if(open(nx+f[0],ny+f[1])&&!used.has(m))ex++}
        const s=ex*.9+depth(nx,ny)*-.15+rnd()*1.8+(e[0]===last[0]&&e[1]===last[1]?-.35:0);
        if(s<ns){ns=s;nb=[n,e]}
      }
      if(!nb)break;
      cells.push(nb[0]);used.add(nb[0]);last=nb[1];
    }
    for(const p of cells)g[p]=snakes.length;
    snakes.push(cells);
  }
  // holes that are left: lengthen a tail into them wherever the level stays solvable
  for(let again=true;again;){
    again=false;
    for(let i=0;i<snakes.length;i++){
      const s=snakes[i];if(s.length>=maxLen+4)continue;
      const q=s[s.length-1],own=new Set(ray(s,c,r));
      for(const e of DIRS){
        const nx=q%c+e[0],ny=(q/c|0)+e[1],n=ny*c+nx;
        if(!open(nx,ny)||own.has(n))continue;
        s.push(n);
        if(solve({c,r,snakes})){g[n]=i;again=true;break}
        s.pop();
      }
    }
  }
  return snakes;
}


// Makes a board harder without more snakes: turns snakes round, head to tail, as long as that brings the share of wins down to `aim`.
function tangle(v,aim){
  let w=wins(v,8);
  for(let i=0;i<700&&w>aim;i++){
    const at=rnd()*v.snakes.length|0,old=v.snakes[at];v.snakes[at]=[...old].reverse();
    const x=solve(v)?wins(v,8):1;if(x<=w&&x>aim-.06)w=x;else v.snakes[at]=old;
  }
}

const names=Object.keys(SHAPES),NEW=15,order=[...names.slice(NEW),...names.slice(0,NEW)];
// half the levels are pictures, from level 10 on; the same one comes back after 60 levels
const picture=n=>n>=10&&(n%5<2||n%10===3)?order[((n/10|0)*5+[0,1,3,5,6].indexOf(n%10))*7%order.length]:null;
const maskOf=(shape,c,r)=>Array.from({length:c*r},(_,q)=>!shape||SHAPES[shape]((q%c+.5)/c*2-1,((q/c|0)+.5)/r*2-1));
// is the level the picture it should be? Nothing outside, hardly a hole inside
const shown=(n,v)=>{const p=picture(n);if(!p)return true;const m=maskOf(p,v.c,v.r),cells=v.snakes.flat();return cells.every(q=>m[q])&&cells.length>=m.filter(Boolean).length*.85};
const TRIES=400,GOOD=6;
// boards are built until GOOD of them fit; the fullest one is taken
function make(n){
  rnd=rng(n*7919);
  const p=plan(n),k=kind(n),easy=!k&&n%10===1,mid=(p.win[0]+p.win[1])/2;
  const shape=picture(n);
  let best=null,bs=-1e9,good=0,scale=1;
  for(let i=0;i<TRIES&&good<GOOD;i++){
    const want=p.snakes[0]+(p.snakes[1]-p.snakes[0])*(.2+.6*rnd());
    const area=(u,v)=>!shape||SHAPES[shape](u,v);
    let part=0;for(let y=0;y<20;y++)for(let x=0;x<20;x++)if(area((x+.5)/10-1,(y+.5)/10-1))part++;part/=400;
    const tall=shape?1.12:1.3+rnd()*.15,ideal=Math.sqrt(want*7.2*scale/part/tall),c=Math.max(6,Math.min(27,Math.round(ideal))),r=Math.round(c*tall);
    const maxLen=Math.round((5+(c*Math.sqrt(part)-5)/21*15+rnd()*3)*Math.min(1,(27/ideal)**3)); // no room for a wider board: shorter snakes
    const mask=maskOf(shape,c,r);
    const v={c,r,snakes:build(c,r,mask,maxLen)};if(!solve(v))throw Error('unsolvable '+n);
    const s=v.snakes.length;scale*=Math.max(.9,Math.min(1.1,want/s))**.5;
    if(s<p.snakes[0]||s>p.snakes[1])continue;
    tangle(v,k?mid:easy?.98:p.win[0]+(p.win[1]-p.win[0])*(.4+.5*rnd()));
    const w=wins(v);if(!fits(n,v,w)||!shown(n,v))continue;
    good++;const score=v.snakes.reduce((a,s)=>a+s.length,0)/mask.filter(Boolean).length*4-(k?Math.abs(w-mid)*2:0);
    if(score>bs){bs=score;best=encode(v)}
  }
  return best;
}

if(!isMainThread)parentPort.on('message',n=>parentPort.postMessage([n,make(n)]));
else{
  const file=f=>new URL(`levels/${f}.json`,import.meta.url),levels=[];
  for(let f=0;f<COUNT/PER_FILE;f++)levels.push(...(existsSync(file(f))?JSON.parse(readFileSync(file(f),'utf8')):Array(PER_FILE).fill('')));
  const todo=levels.flatMap((s,i)=>s&&fits(i+1,decode(s))&&shown(i+1,decode(s))?[]:[i+1]),all=todo.length,failed=[];console.log(all,'levels to replace');
  await Promise.all(Array.from({length:availableParallelism()},()=>new Promise((done,bad)=>{
    const w=new Worker(new URL(import.meta.url)),next=()=>{if(todo.length)w.postMessage(todo.shift());else{w.terminate();done()}};
    w.on('error',bad);w.on('message',([n,s])=>{if(s)levels[n-1]=s;else failed.push(n);next()});next();
  })));
  for(let f=0;f<COUNT/PER_FILE;f++)writeFileSync(file(f),'['+levels.slice(f*PER_FILE,(f+1)*PER_FILE).map(s=>JSON.stringify(s)).join(',\n')+']');
  console.log(all-failed.length,'replaced',failed.length?'nothing found for '+failed:'');if(failed.length)process.exitCode=1;
}
