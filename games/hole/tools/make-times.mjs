// Writes js/times.js. Run it after any change to the rules or the levels: node tools/make-times.mjs [level numbers]   (about 10 minutes for all)
// MORE: steps that make a level longer (bigger place, more to find) or shorter, until the attentive test player needs a good while.
// TIME: the time limit, so that the share of attentive players in SHARE (js/levels.js) wins.
//   --check   only prints the win rates, with other tries than the limits were made from
import {writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {runAll} from './run.mjs';
import {COUNT,SHARE,rank} from '../js/levels.js';
import * as old from '../js/times.js';
export const range=n=>n<3?[9,30]:n<9?[24,50]:rank(n)?[45,85]:[36,70];
if(process.argv[1]===new URL(import.meta.url).pathname){
  const args=process.argv.slice(2),only=args.filter(a=>/^\d+$/.test(a)).map(a=>a-1),all=only.length?only:Array.from({length:COUNT},(_,i)=>i),seeds=(from,c)=>Array.from({length:c},(_,i)=>from+i);
  const group=l=>{const g=new Map(all.map(n=>[n,[]]));for(const x of l)g.get(x.n)?.push(x);return g},at=(l,p)=>{const a=l.map(x=>x.need).sort((x,y)=>x-y);return a[Math.min(a.length-1,Math.ceil(p*a.length)-1)]};
  if(args.includes('--check')){
    const g=group(await runAll(true,'attentive',all,seeds(9001,only.length?60:20))),rates=[[],[],[]];for(const [n,l] of g)rates[rank(n)].push([l.filter(x=>x.won).length/l.length,n+1]);
    rates.forEach((r,i)=>{if(!r.length)return;r.sort((a,b)=>a[0]-b[0]);console.log(['normal','hard','super hard'][i].padEnd(11),r.length,'levels, won',(r.reduce((s,x)=>s+x[0],0)/r.length*100).toFixed(0)+' %, lowest',r.slice(0,6).map(x=>`${(x[0]*100).toFixed(0)} % (level ${x[1]})`).join(', '),'highest',(r.at(-1)[0]*100).toFixed(0)+' %')});
  }else{
    // the plan is made when levels.js loads, so every round runs in a new process
    const TIME=Array.from({length:COUNT},(_,i)=>old.TIME[i]||0),MORE=Array.from({length:COUNT},(_,i)=>old.MORE[i]||0),out=()=>writeFileSync(new URL('../js/times.js',import.meta.url),`// made by tools/make-times.mjs: the time limits in seconds, and steps that make a level longer\nexport const TIME=[${TIME}],\nMORE=[${MORE}];\n`);
    if(args.includes('--fit')){
      let again=0;const change=[];for(const [n,l] of group(await runAll(false,'attentive',all,seeds(1,9)))){const t=at(l,.5),[lo,hi]=range(n);if(t<lo||t>hi){MORE[n]+=t<lo?(t<lo*.7?2:1):-1;change.push(n+1);again++}}
      out();console.log('AGAIN',change.join(' '));
    }else if(args.includes('--limit')){
      // a quarter more for normal levels and a little more for hard ones: a real person searches less well than the test player remembers
      for(const [n,l] of group([...await runAll(false,"attentive",all,seeds(101,24)),...await runAll(false,"attentive",all.filter(rank),seeds(201,60))])){const t=at(l,SHARE[rank(n)]);TIME[n]=rank(n)?Math.ceil(t*1.03):Math.max(n<3?60:45,Math.ceil(t*1.25/5)*5)}
      out();console.log('time limits written');
    }else{
      let list=all.map(n=>n+1);for(let round=0;round<12&&list.length;round++){const r=spawnSync(process.execPath,[process.argv[1],'--fit',...list],{encoding:'utf8'});if(r.status)throw Error(r.stderr);list=r.stdout.split('AGAIN ')[1].trim().split(' ').filter(Boolean);console.log(`round ${round+1}: ${list.length} too short or too long`)}
      const r=spawnSync(process.execPath,[process.argv[1],'--limit',...all.map(n=>n+1)],{encoding:'utf8',stdio:'inherit'});process.exit(r.status);
    }
  }
}
