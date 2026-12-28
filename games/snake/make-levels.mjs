// Replaces the levels that don't fit the plan in levels-lib.mjs by new ones with the same number and makes those that are missing; all others stay as they are.
// So a second run changes nothing. Usage: node make-levels.mjs (a few minutes on 4 cores)
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {Worker,isMainThread,parentPort} from 'node:worker_threads';
import {availableParallelism} from 'node:os';
import {COUNT,DIRS,PER_FILE,decode,encode,fits,kind,plan,ray,rng,solve,wins} from './levels-lib.mjs';
import {maskOf,picture,shown} from './pictures.mjs';
let rnd;
const pick=a=>a[rnd()*a.length|0];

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

// The other way round: gaps inside a picture make it easy to misjudge a way, so snakes are turned until enough players win.
function ease(v,aim){
  let w=wins(v,8);
  for(let i=0;i<500&&w<aim;i++){
    const at=rnd()*v.snakes.length|0,old=v.snakes[at];v.snakes[at]=[...old].reverse();
    const x=solve(v)?wins(v,8):0;if(x>w)w=x;else v.snakes[at]=old;
    if(i===120&&w<aim*.5)return; // hopeless: rather another board
  }
}

const TRIES=[400,60],GOOD=[6,3]; // for formulas and plain boards, for drawings
// boards are built until GOOD of them fit; the fullest one is taken. If none is found for a drawing, it needs another one: too many gaps
function make(n){
  rnd=rng(n*7919);
  const p=plan(n),k=kind(n),easy=!k&&n%10===1,mid=(p.win[0]+p.win[1])/2;
  const pic=picture(n),full=maskOf(pic,27,pic?Math.round(27*pic.tall):0).filter(Boolean).length;
  const d=pic?.fine?1:0;let best=null,bs=-1e9,good=0,scale=1;
  for(let i=0;i<TRIES[d]&&good<GOOD[d];i++){
    const want=p.snakes[0]+(p.snakes[1]-p.snakes[0])*(.2+.6*rnd()*(d?Math.max(0,1-i/20):1));let c,r,maxLen;
    if(pic?.fine){ // a drawing needs the widest board to be recognised: only the length of the snakes fits the number of them
      c=27;r=pic.h;maxLen=Math.max(4,Math.min(26,Math.round((full/want/scale-2.4)/.4+2+rnd()*2)));
    }else{
      const part=pic?full/(27*Math.round(27*pic.tall)):1,tall=pic?pic.tall:1.3+rnd()*.15,ideal=Math.sqrt(want*7.2*scale/part/tall);
      c=Math.max(6,Math.min(27,Math.round(ideal)));r=Math.round(c*tall);
      maxLen=Math.round((5+(c*Math.sqrt(part)-5)/21*15+rnd()*3)*Math.min(1,(27/ideal)**3)); // no room for a wider board: shorter snakes
    }
    const mask=maskOf(pic,c,r);
    const v={c,r,snakes:build(c,r,mask,maxLen)};if(!solve(v))throw Error('unsolvable '+n);
    const s=v.snakes.length;scale*=Math.max(.9,Math.min(1.1,want/s))**.5;
    if(s<p.snakes[0]||s>p.snakes[1])continue;
    if(pic)ease(v,k?mid:easy?.95:p.win[0]+.03);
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
