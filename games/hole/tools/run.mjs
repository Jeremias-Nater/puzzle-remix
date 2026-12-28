// Lets the test player play every level, spread over the processor cores.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {availableParallelism} from 'node:os';
import {play} from './bot.mjs';
import {COUNT} from '../js/levels.js';
export async function runAll(timed,style='normal',list=Array.from({length:COUNT},(_,i)=>i),seeds=[0]){
  const k=availableParallelism(),out=[];
  await Promise.all(Array.from({length:k},(_,i)=>new Promise((ok,no)=>{const w=new Worker(new URL(import.meta.url),{workerData:{i,k,timed,style,list,seeds}});w.on('message',m=>out.push(m)).on('error',no).on('exit',ok)})));
  return out.sort((a,b)=>a.n-b.n);
}
if(!isMainThread&&workerData?.k)for(let j=workerData.i;j<workerData.list.length;j+=workerData.k)for(const seed of workerData.seeds){const n=workerData.list[j],{won,t,need,sizes,s,frenzy,rain,swallowed}=play(n,{...workerData,seed});parentPort.postMessage({n,seed,won,t,need,sizes,eaten:s.eaten,time:s.L.time,n0:s.L.n,tier:s.me.tier,all:s.L.items.length+s.eaten,type:s.goal.type,frenzy,rain,swallowed})}
