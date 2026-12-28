// Makes levels.txt. The same code gives the same levels. Usage: node make-levels.mjs (about two minutes on 4 cores)
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {writeFileSync} from 'node:fs';
import {cpus} from 'node:os';
import {COUNT,CAP,parse,isDone,moves,pour,solve,solved} from './rules.js';
const rng=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const STEPS=[[5,3],[12,4],[25,5],[50,6],[90,7],[150,8],[240,9],[400,10]],MIX=[9,11,10,12,10,11,5,12,9,12];
// colours, empty tubes, and how hard among the candidates (0 easiest, 1 hardest)
function plan(l){
  const k=l%10,p=l/COUNT;
  if(l>=60&&k===6)return[l<300?4:l<1500?5:6,1,.2+.8*p]; // now and then a small one with a single empty tube
  const s=STEPS.find(s=>l<s[0]);
  return[s?s[1]:MIX[k],2,k===9?1:Math.min(1,.15+.75*Math.sqrt(p)+(l*7%10)/60)];
}
// how often a player who pours at random, but prefers matching colours, gets stuck
function hardness(t,r){
  let lost=0;const N=40;
  for(let g=0;g<N;g++){
    let s=t,i=0;
    for(;i<150&&!solved(s);i++){let m=moves(s);if(!m.length)break;const q=m.filter(x=>s[x[1]]);if(q.length&&r()<.8)m=q;s=pour(s,...m[r()*m.length|0])}
    if(!solved(s))lost++;
  }
  return lost/N;
}
function make(l){
  if(!l)return'1aabbbbaa '+solve(parse('1aabbbbaa').tubes).length;
  const [n,e,hard]=plan(l),r=rng(l*7919+13),c=[];
  while(c.length<10){
    const u=[...'abcdefghijkl'.slice(0,n).repeat(CAP)];
    for(let i=u.length-1;i;i--){const j=r()*(i+1)|0;[u[i],u[j]]=[u[j],u[i]]}
    const line=e+u.join(''),t=parse(line).tubes;if(t.some(isDone))continue;
    const s=solve(t);if(!s)continue;
    c.push([hardness(t,r)+s.length/1000,line+' '+s.length]);
  }
  return c.sort((a,b)=>a[0]-b[0])[Math.round(hard*9)][1];
}
if(isMainThread){
  const out=[],n=cpus().length;
  await Promise.all(Array.from({length:n},(_,w)=>new Promise((ok,no)=>new Worker(new URL(import.meta.url),{workerData:{w,n}}).on('message',([l,s])=>out[l]=s).on('error',no).on('exit',ok))));
  writeFileSync(new URL('levels.txt',import.meta.url),out.join('\n')+'\n');
}else for(let l=workerData.w;l<COUNT;l+=workerData.n)parentPort.postMessage([l,make(l)]);
