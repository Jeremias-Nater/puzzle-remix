// Checks all levels: the lists, what lies around, and that nobody gets swamped. node tools/test-levels.mjs   (about 2 minutes)
import {COUNT,WORLDS,build,info,rank} from '../js/levels.js';
import {KINDS} from '../js/things.js';
import {runAll} from './run.mjs';
import {range} from './make-times.mjs';
export function check(n){
  const L=build(n),p=info(n),bad=[],say=m=>bad.push(`level ${n+1}: ${m}`),list=L.goal.list;
  if(JSON.stringify(L.items.map(o=>[o.kind,o.x,o.z]))!==JSON.stringify(build(n).items.map(o=>[o.kind,o.x,o.z])))say('not the same when built twice');
  if(n&&info(n-1).world===p.world)say('same world as the level before');
  if(list.length!==L.n||new Set(list.map(g=>g.kind)).size<list.length)say('one kind to find for every size');
  if(!(L.time>=30&&L.time<=180))say('time limit '+L.time);
  list.forEach((g,k)=>{
    const there=L.items.filter(o=>o.kind===g.kind),extra=there.length-g.need;
    if(extra<0||extra>2||there.some(o=>o.tier!==k||o.on))say(`${KINDS[g.kind]}: ${there.length} there, ${g.need} asked for`);
    if(L.items.filter(o=>o.tier<=k).reduce((s,o)=>s+2**o.tier,0)<L.need[k]*1.5)say('too little to eat at size '+(k+1));
  });
  return bad;
}
if(process.argv[1]===new URL(import.meta.url).pathname){
  const bad=[];for(let n=0;n<COUNT;n++)bad.push(...check(n));for(const w of WORLDS)if(new Set(w.t.flat()).size<w.t.flat().length)bad.push(`${w.id}: the same thing in two sizes`);
  const r=await runAll(false,'attentive',undefined,[5001,5002,5003]),q=(a,f)=>a.sort((x,y)=>x-y)[a.length*f|0];
  for(let n=0;n<COUNT;n++){const l=r.filter(x=>x.n===n),t=q(l.map(x=>x.t),.5),[lo,hi]=range(n);if(l.some(x=>!x.won))bad.push(`level ${n+1}: cannot always be finished`);if(t<lo*.7||t>hi*1.4)bad.push(`level ${n+1}: takes ${t.toFixed(0)} s`)}
  console.log('seconds 5% / half / 95%',...[.05,.5,.95].map(f=>q(r.map(x=>x.t),f).toFixed(0)),'| eaten of all things',(r.reduce((s,x)=>s+x.eaten/x.all,0)/r.length*100).toFixed(0)+' %','| most swallowed in one second: half',q(r.map(x=>x.burst),.5),'95%',q(r.map(x=>x.burst),.95),'worst',q(r.map(x=>x.burst),.999),'| first growth',q(r.map(x=>x.sizes[0]??99),.5),'| arrow needed',(r.filter(x=>x.helped).length/r.length*100).toFixed(0)+' % of tries');
  console.log(bad.length?bad.join('\n'):`all ${COUNT} levels are fine`);process.exit(bad.length?1:0);
}
