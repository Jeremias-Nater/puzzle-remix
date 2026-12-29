// Win rates of the attentive test player (see bot.mjs), and the time limits made from them. Run it after make-par.mjs.
//   node tools/make-hard.mjs           measures all hard levels and writes HARD in js/par.js: the time limits at which 10 % to 90 % win
//                                      (TOUGH for the challenge levels, which are numbers 2001 to 3000 here: only the limit).
//                                      Then it tries every normal level and gives more time (SLOW) where too few win.
//   node tools/make-hard.mjs 20 50     only these levels
//   --tries=200                        more tries per level, for levels that --check finds off
//   node tools/make-hard.mjs --check   only prints the win rates, with other tries than the ones the limits were made from
import {writeFileSync} from 'node:fs';
import {runAll} from './run.mjs';
import {COUNT,CHALLENGE,ALL,SHARE,build,limitAt,rank} from '../js/levels.js';
import {PAR,SIZE,SLOW,HARD,TOUGH} from '../js/par.js';
const args=process.argv.slice(2),check=args.includes('--check'),tries=+args.find(a=>a.startsWith('--tries='))?.slice(8)||0,only=args.filter(a=>!a.startsWith('--')).map(a=>a-1),all=only.length?only:Array.from({length:ALL},(_,i)=>i);
const hard=all.filter(rank),normal=all.filter(n=>!rank(n)),seeds=(from,c)=>Array.from({length:c},(_,i)=>from+i);
const group=l=>{const g={};for(const x of l)(g[x.n]??=[]).push(x);return g},rate=l=>l.filter(x=>x.won).length/l.length,pct=x=>(x*100).toFixed(0)+' %',mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
if(check){
  const g=group([...await runAll(true,'attentive',hard,seeds(1001,tries||30)),...await runAll(true,'attentive',normal,seeds(1001,tries||6))]);
  const show=(name,f)=>{const l=Object.entries(g).filter(([n])=>f(+n));if(!l.length)return;const r=l.map(([,x])=>rate(x)).sort((a,b)=>a-b);console.log(name.padEnd(26),`${l.length} levels, won ${pct(mean(r))}, lowest ${r.slice(0,5).map(pct).join(' ')}, highest ${pct(r.at(-1))}`)};
  show('normal, 1 to 30',n=>!rank(n)&&n<30);show('normal, 31 to 100',n=>!rank(n)&&n>=30&&n<100);show('normal, 101 to 500',n=>!rank(n)&&n>=100&&n<500);show('normal, 501 to 1000',n=>!rank(n)&&n>=500&&n<1000);show('normal, 1001 to 2000',n=>!rank(n)&&n>=1000);
  show('right after a hard one',n=>n>=20&&n%10===0);show('hard',n=>rank(n)===1&&n<COUNT);show('super hard',n=>rank(n)===2&&n<COUNT);show('challenge',n=>rank(n)===1&&n>=COUNT);show('challenge, super hard',n=>rank(n)===2&&n>=COUNT);
  const low=Object.entries(g).filter(([n,l])=>rate(l)<[.8,.35,.2][rank(+n)]);console.log('below what is wanted:',low.map(([n,l])=>`${+n+1} ${l[0].type} ${pct(rate(l))}`).join(', ')||'none');
}else{
  const out=()=>writeFileSync(new URL('../js/par.js',import.meta.url),`// made by tools/make-par.mjs and tools/make-hard.mjs\nexport const PAR=[${PAR}],\nSIZE=[${SIZE}],\nSLOW=${JSON.stringify(SLOW).replace(/"/g,'')},\nHARD=${JSON.stringify(HARD).replace(/"/g,'')},
TOUGH=[${Array.from({length:CHALLENGE},(_,i)=>TOUGH[i]||0)}];\n`);
  const at=(l,p)=>{const a=l.map(x=>x.need).sort((x,y)=>x-y),i=p*(a.length-1),k=Math.min(a.length-2,i|0);return a[k]+(a[k+1]-a[k])*(i-k)};
  for(const [n,l] of Object.entries(group(await runAll(false,'attentive',hard,seeds(1,tries||60))))){const times=[.1,.2,.3,.4,.5,.6,.7,.8,.9].map(p=>+at(l,p).toFixed(1));if(n<COUNT)HARD[n]=times;else TOUGH[n-COUNT]=limitAt(times,SHARE[rank(+n)])}
  out();console.log('hard levels measured:',hard.length);
  for(const [n,l] of Object.entries(group(await runAll(false,'attentive',normal,seeds(1,tries||8))))){const limit=build(+n).time,want=Math.ceil(at(l,.95)*1.08/5)*5;if(l.filter(x=>x.need<limit).length<l.length*.95&&want>limit)SLOW[n]=want}
  out();console.log('levels with more time:',Object.keys(SLOW).length);
}
