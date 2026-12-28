// Writes js/par.js. Run it after any change to the rules or the level maker: node tools/make-par.mjs
// SIZE: how much there is to eat before a hole grows, in tenths. A level that the test player ends too soon gets more, one that drags on gets less.
// With names of worlds or level numbers it only does those: node tools/make-par.mjs 1 2 Farm "Sushi bar"
// PAR: the seconds the test player then needs. The time limits are based on it.
import {writeFileSync} from 'node:fs';
import {runAll} from './run.mjs';
import {COUNT,WORLDS,info} from '../js/levels.js';
import * as old from '../js/par.js';
export const range=(n,type)=>type==='bonus'?[0,99]:n<4?[17,32]:n<10?[23,48]:[24,68];
if(process.argv[1]===new URL(import.meta.url).pathname){
  const only=process.argv.slice(2),list0=Array.from({length:COUNT},(_,i)=>i).filter(n=>!only.length||only.includes(String(n+1))||only.includes(WORLDS[info(n).world].id));
  const PAR=Array.from({length:COUNT},(_,i)=>old.PAR[i]||0),SIZE=Array.from({length:COUNT},(_,i)=>old.SIZE[i]||10);for(const n of list0)SIZE[n]=10;const out=()=>writeFileSync(new URL('../js/par.js',import.meta.url),`// made by tools/make-par.mjs\nexport const PAR=[${PAR}],\nSIZE=[${SIZE}];\n`);
  let list=list0;out();
  for(let round=0;round<9&&list.length;round++){
    const again=[];
    for(const x of await runAll(false,'normal',list)){
      if(!x.won)throw Error('not winnable: level '+(x.n+1));PAR[x.n]=Math.ceil(x.t);const [lo,hi]=range(x.n,x.type);
      if(x.t<lo){SIZE[x.n]+=x.t<lo*.7?4:2;again.push(x.n)}else if(x.t>hi){SIZE[x.n]-=x.t>hi*1.4?3:1;again.push(x.n)}
    }
    out();console.log(`round ${round+1}: ${again.length} too short or too long`);list=again;
  }
}
