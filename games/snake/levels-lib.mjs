// Shared by make-levels.mjs and test.mjs: the level format, the solver, the plan and the simulated player. The game itself doesn't load it.
export const COUNT=2000,CHALLENGE=1000,ALL=COUNT+CHALLENGE,PER_FILE=250; // game.js and game.json have the same numbers
export const DIRS=[[0,-1],[1,0],[0,1],[-1,0]]; // up, right, down, left
export const ABC='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';

// One level is one string: columns, rows, then every snake as head cell (2 characters), number of steps (1 character)
// and the steps from head to tail (2 bits each, 3 per character). A snake looks away from its first step.
export function encode({c,r,snakes}){
  let s=ABC[c]+ABC[r];
  for(const cells of snakes){
    const h=cells[0];s+=ABC[h>>6]+ABC[h&63]+ABC[cells.length-1];
    const st=[];
    for(let i=1;i<cells.length;i++){const dx=cells[i]%c-cells[i-1]%c,dy=(cells[i]/c|0)-(cells[i-1]/c|0);st.push(DIRS.findIndex(d=>d[0]===dx&&d[1]===dy))}
    for(let i=0;i<st.length;i+=3)s+=ABC[st[i]|(st[i+1]||0)<<2|(st[i+2]||0)<<4];
  }
  return s;
}
export function decode(s){
  const n=i=>ABC.indexOf(s[i]),c=n(0),r=n(1),snakes=[];
  for(let i=2;i<s.length;){
    let p=n(i)<<6|n(i+1);const k=n(i+2),cells=[p];i+=3;
    for(let j=0;j<k;j++){const d=DIRS[n(i+(j/3|0))>>(j%3*2)&3];p+=d[0]+d[1]*c;cells.push(p)}
    i+=Math.ceil(k/3);snakes.push(cells);
  }
  return{c,r,snakes};
}
// the cells in front of a snake, up to the edge of the board
export function ray(cells,c,r){
  const dx=cells[0]%c-cells[1]%c,dy=(cells[0]/c|0)-(cells[1]/c|0),out=[];
  let x=cells[0]%c+dx,y=(cells[0]/c|0)+dy;
  while(x>=0&&y>=0&&x<c&&y<r){out.push(y*c+x);x+=dx;y+=dy}
  return out;
}
// Lets out every free snake, wave by wave. A snake that leaves never blocks another one, so if this empties the board,
// any order of free snakes does: a player can't get stuck. Returns the size of each wave, or null if it doesn't empty.
export function solve({c,r,snakes}){
  const g=new Int16Array(c*r).fill(-1),rays=snakes.map(s=>ray(s,c,r)),waves=[];
  snakes.forEach((s,i)=>s.forEach(p=>g[p]=i));
  let left=snakes.map((_,i)=>i);
  while(left.length){
    const free=left.filter(i=>rays[i].every(p=>g[p]<0));
    if(!free.length)return null;
    for(const i of free)for(const p of snakes[i])g[p]=-1;
    const f=new Set(free);left=left.filter(i=>!f.has(i));waves.push(free.length);
  }
  return waves;
}

// 0 normal, 1 hard, 2 super hard; n counts from 1, as players see it. Same as hard() in game.js
// The challenge levels go on after the normal ones: 2001 is the first of them. They are all hard, every 10th super hard.
export const kind=n=>n>COUNT?n%10?1:2:n<20||n%10?0:n%50?1:2;
export const rng=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// How often an attentive player wins at the first try. The player looks at snakes in any order until one seems to be free, and taps it.
// A free one is always recognised. A blocked one is taken for free in 0.5 % of the looks per clear cell in front of it (at most 4 %),
// more on boards with small cells. That 0.5 % is an assumption, not measured with people (it was 1 %, but the owner found the levels rather easy). Three wrong taps lose.
export function wins({c,r,snakes},games=40){
  const rays=snakes.map(s=>ray(s,c,r)),rnd=rng(7);let sum=0;
  for(let k=0;k<games;k++){
    const g=new Int16Array(c*r).fill(-1);snakes.forEach((s,i)=>s.forEach(p=>g[p]=i));
    let left=snakes.map((_,i)=>i),wrong=0; // wrong: how many wrong taps to expect in this game
    while(left.length){
      const free=[];let q=0;
      for(const i of left){const a=rays[i];let n=0;while(n<a.length&&g[a[n]]<0)n++;if(n===a.length)free.push(i);else q+=Math.min(8,n)*.005*c/16}
      wrong+=q/(free.length+1); // a blocked snake is looked at before all the free ones with this chance
      const f=free[rnd()*free.length|0];for(const p of snakes[f])g[p]=-1;left=left.filter(i=>i!==f);
    }
    sum+=Math.exp(-wrong)*(1+wrong+wrong*wrong/2);
  }
  return sum/games;
}
// what level n has to be like: number of snakes and share of wins, each from and to. Owner: small levels are boring, so only the first few are small
const STEPS=[[5,9],[10,22],[20,42],[50,68],[100,95]]; // snakes in a normal level: more until level 100, then no more
const usual=n=>{const i=STEPS.findIndex(s=>n<=s[0]);if(i<0)return 95;if(!i)return 9;const [a,x]=STEPS[i-1],[b,y]=STEPS[i];return x+(y-x)*(n-a)/(b-a)};
export function plan(n){
  const k=kind(n),u=usual(n);
  if(n>COUNT)return k===2?{snakes:[118,145],win:[.28,.38]}:{snakes:[105,135],win:[.43,.57]}; // at most 3 minutes, at 1.2 s a snake
  if(n<=5)return{snakes:[1,14],win:[.9,1]};
  if(k===2)return{snakes:[Math.min(125,u*1.35),160],win:[.28,.38]};
  if(k===1)return{snakes:[u*1.2,Math.min(145,u*1.6)],win:n<40?[.5,.62]:[.43,.57]};
  if(n>20&&n%10===1)return{snakes:[u*.6,u*.8],win:[.93,1]}; // easy, after a hard one
  return{snakes:[u*.82,u*1.25],win:n<=20?[.9,1]:n<=50?[.86,.99]:[.82,.96]};
}
export const fits=(n,v,w=wins(v))=>{const p=plan(n),s=v.snakes.length;return s>=p.snakes[0]&&s<=p.snakes[1]&&w>=p.win[0]&&w<=p.win[1]};
