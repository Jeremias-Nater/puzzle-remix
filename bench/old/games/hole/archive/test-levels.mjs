// Checks all levels: every one is different, neighbours don't look alike, there is food at the start, and the test player wins in time.
import {COUNT,ALL,WORLDS,build,info,rank} from '../js/levels.js';
import {runAll} from './run.mjs';
import {range} from './make-par.mjs';
const bad=[],sigs=new Set(),maps=new Set(),tally={};
for(const w of WORLDS)if(new Set(w.t.flat()).size<w.t.flat().length)bad.push(`${w.id}: the same thing in two sizes`);
for(let n=0;n<ALL;n++){
  const L=build(n),p=info(n),say=m=>bad.push(`level ${n+1}: ${m}`);
  if(sigs.has(p.sig))say('same recipe as another level');sigs.add(p.sig);
  const map=L.items.map(o=>`${o.kind},${o.x.toFixed(2)},${o.z.toFixed(2)}`).join();if(maps.has(map))say('same map as another level');maps.add(map);
  if(JSON.stringify(L.items)!==JSON.stringify(build(n).items))say('not the same when built twice');
  if(n&&n!==COUNT&&(info(n-1).world===p.world||info(n-1).layout===p.layout))say('same world or layout as the level before');
  if(L.items.filter(o=>o.tier===0&&!o.bomb).length<8)say('too little food at the start');
  for(let k=0;k<L.n;k++)if(L.items.filter(o=>o.tier===k&&!o.bomb&&!o.boss).length<4)say('hardly anything of size '+(k+1));
  if(L.time>180||n>=COUNT&&L.time<15)say('time limit '+L.time);
  if(L.items.some(o=>!Number.isFinite(o.x+o.z+o.r)||o.kind===undefined))say('broken thing');
  const list=L.goal.list;if(list.length<2||list.length>4||new Set(list.map(g=>g.kind)).size<list.length)say('the list needs 2 to 4 different things');
  if(!list.some(g=>g.tier<2))say('nothing on the list for a small hole');if(!list.some(g=>g.tier>=L.n-1))say('nothing big on the list');
  for(const g of list)if(L.items.filter(o=>o.kind===g.kind&&o.tier===g.tier).length<g.need)say('the list asks for more than there is');
  for(const k of ['goal','layout','twist','n','f'])(tally[k]=tally[k]||{})[p[k]]=(tally[k][p[k]]||0)+1;
}
const r=await runAll(true);for(const x of r){
  if(!x.won&&!rank(x.n))bad.push(`level ${x.n+1}: not won in ${x.time} s`);const [lo,hi]=range(x.n);
  if(x.t<lo*.75||x.t>hi*1.15)bad.push(`level ${x.n+1}: over after ${x.t.toFixed(0)} s, should be ${lo} to ${hi}`);
  if(x.won&&x.n0-x.tier>=3)bad.push(`level ${x.n+1}: over at size ${x.tier+1} of ${x.n0}`);
}
const q=(a,f)=>a.sort((x,y)=>x-y)[a.length*f|0];
console.log(tally);console.log('test player seconds: 5% / half / 95%',...[.05,.5,.95].map(f=>q(r.map(x=>x.t),f).toFixed(0)),'| time limit',...[.05,.5,.95].map(f=>q(r.map(x=>x.time),f)),'| first growth',q(r.map(x=>x.sizes[0]??99),.5),'worst',q(r.map(x=>x.sizes[0]??99),.999));
console.log(bad.length?bad.join('\n'):`all ${ALL} levels are fine`);process.exit(bad.length?1:0);
