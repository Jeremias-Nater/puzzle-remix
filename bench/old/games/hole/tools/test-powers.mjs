// How much each power-up helps: the attentive test player plays the hard levels without one, and with one used early, in the
// middle and late. A power-up at the same price should help about as much. node tools/test-powers.mjs [tries], about 10 minutes for 6
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {availableParallelism} from 'node:os';
import {play} from './bot.mjs';
import {LASTS,POWERS} from '../js/sim.js';
import {build,rank} from '../js/levels.js';
const SECONDS={...LASTS,freeze:10}; // as bought, see BOUGHT in game.js
if(isMainThread){
  const jobs=[['nothing',0],...POWERS.filter(p=>p!=='double').flatMap(p=>[.02,.35,.7].map(at=>[p,at]))],sum={},k=availableParallelism();
  await Promise.all(Array.from({length:k},(_,i)=>new Promise((ok,no)=>new Worker(new URL(import.meta.url),{workerData:{i,k,jobs,tries:+process.argv[2]||6}}).on('message',([name,won,all])=>{const s=sum[name]??=[0,0];s[0]+=won;s[1]+=all}).on('error',no).on('exit',ok))));
  for(const [name,at] of jobs){const [won,all]=sum[name+at];console.log(`${name.padEnd(8)} after ${String(Math.round(at*100)).padStart(2)} % of the time: ${(won/all*100).toFixed(0)} % won`)}
}else{
  const {i,k,jobs,tries}=workerData,hard=Array.from({length:100},(_,n)=>n).filter(rank);
  for(const [name,at] of jobs){let won=0,all=0;for(let j=i;j<hard.length;j+=k)for(let seed=5000;seed<5000+tries;seed++){
    let used=name==='nothing';const n=hard[j],from=build(n).time*at;
    won+=play(n,{timed:true,style:'attentive',seed,each(s){if(!used&&s.t>=from){used=true;s.start(name,SECONDS[name])}}}).won;all++;
  }parentPort.postMessage([name+at,won,all])}
}
