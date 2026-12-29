// Makes levels.txt (about 10 minutes on 4 cores), or with the word challenge challenge.txt (about 9 minutes).
// The same code gives the same levels. Usage: node make-levels.mjs [challenge]
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {writeFileSync} from 'node:fs';
import {cpus} from 'node:os';
import {COUNT,CHALLENGE,CAP,parse,isDone,solve,hard,target,tough} from './rules.js';
import {wins} from './player.mjs';
const rng=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const STEPS=[[5,3],[12,4],[30,5],[55,6],[100,7]],MIX=[7,8,6,9,7,8,5,8,7,9];
// colours and empty tubes. After level 100 the size changes from level to level, but does not grow
function plan(l){
  const h=hard(l),k=l%10;
  if(h===2)return[l<100?8:9+(l/50|0)%4,2];
  if(h)return[l<35?6:l<100?7:8+(l/10|0)%4,2];
  if(l>=60&&k===6)return[4,1]; // now and then a small one with a single empty tube
  if(l>15&&hard(l-1))return[l<50?4:5+(l/10|0)%2,2];
  const s=STEPS.find(s=>l<s[0]);return[s?s[1]:MIX[(k+(l/10|0)*3)%10],2];
}
// the challenge levels: all hard. The first 30 use only what the normal levels up to 20 have shown, then the size changes, but does not grow
function toughPlan(l){
  if(l<30)return[l%10===9||l%2||l===28?6:5,2];
  if(tough(l)===2)return[8+(l/10|0)%5,2];
  return l%10===4?[5+(l/10|0)%2,1]:[[8,10,7,9,0,11,8,10,9][l%10],2]; // now and then a small one with a single empty tube
}
// tries levels until an attentive player wins the wanted share: first roughly, then with more and more new tries to be sure
function make(l,extra){
  if(!l&&!extra)return'1aabbbbaa '+solve(parse('1aabbbbaa').tubes).length;
  const [n,e]=extra?toughPlan(l):plan(l),[lo,hi]=target(l,extra),r=rng(l*7919+(extra?1e8:13));
  for(;;){
    const u=[...'abcdefghijkl'.slice(0,n).repeat(CAP)];
    for(let i=u.length-1;i;i--){const j=r()*(i+1)|0;[u[i],u[j]]=[u[j],u[i]]}
    const line=e+u.join(''),t=parse(line).tubes;if(t.some(isDone))continue;
    const a=wins(t,40,r);if(a<lo-.05||a>hi+.05)continue;
    const b=wins(t,250,r);if(b<lo||b>hi)continue;
    const c=wins(t,600,r);if(c<lo-.01||c>hi+.01)continue;
    if(extra&&tough(l)===2&&wins(t,2000,r)<.265)continue; // never under .25
    const s=solve(t);if(s)return line+' '+s.length;
  }
}
if(isMainThread){
  const out=[],n=cpus().length,extra=process.argv[2]==='challenge';
  await Promise.all(Array.from({length:n},(_,w)=>new Promise((ok,no)=>new Worker(new URL(import.meta.url),{workerData:{w,n,extra}}).on('message',([l,s])=>out[l]=s).on('error',no).on('exit',ok))));
  writeFileSync(new URL(extra?'challenge.txt':'levels.txt',import.meta.url),out.join('\n')+'\n');
}else for(let l=workerData.w;l<(workerData.extra?CHALLENGE:COUNT);l+=workerData.n)parentPort.postMessage([l,make(l,workerData.extra)]);
