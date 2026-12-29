// Lets the test player play every level, spread over the processor cores.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {availableParallelism} from 'node:os';
import {play} from './bot.mjs';
import {COUNT} from '../js/levels.js';
export async function runAll(timed,style="attentive",list=Array.from({length:COUNT},(_,i)=>i),seeds=[0]){
  const k=availableParallelism(),out=[];
  await Promise.all(Array.from({length:k},(_,i)=>new Promise((ok,no)=>{const w=new Worker(new URL(import.meta.url),{workerData:{i,k,timed,style,list,seeds}});w.on('message',m=>out.push(m)).on('error',no).on('exit',ok)})));
  return out.sort((a,b)=>a.n-b.n);
}
if(!isMainThread&&workerData?.k){const {i,k,list,seeds}=workerData,jobs=list.flatMap(n=>seeds.map(seed=>[n,seed]));
  for(let j=i;j<jobs.length;j+=k){const [n,seed]=jobs[j],{s,eats,...x}=play(n,{...workerData,seed});let burst=0;for(let a=0,b=0;b<eats.length;b++){while(eats[b]-eats[a]>1)a++;burst=Math.max(burst,b-a+1)}
    parentPort.postMessage({n,seed,...x,burst,time:s.L.time,n0:s.L.n,eaten:s.eaten,all:s.L.items.length+s.eaten})}}
