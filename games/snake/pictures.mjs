// Which picture a level shows, for make-levels.mjs and test.mjs. The game itself doesn't load it.
// The first 30 pictures are formulas, simple enough for small boards. All others are drawings in pictures.json, in the order of the
// levels: name, rows, and the cells as run lengths (empty first), 27 in a row. Where they come from: pictures-license.txt
import {readFileSync} from 'node:fs';
import {ABC,COUNT} from './levels-lib.mjs';
// u and v run from -1 to 1 across the board
const SHAPES={
  circle:(u,v)=>u*u+v*v<=1.03,
  diamond:(u,v)=>Math.abs(u)+Math.abs(v)<=1.08,
  heart:(u,v)=>{const x=u*1.15,y=-v*1.12+.12,a=x*x+y*y-1;return a*a*a-x*x*y*y*y<=0},
  ring:(u,v)=>{const d=u*u+v*v;return d<=1.03&&d>=.13},
  cross:(u,v)=>Math.abs(u)<=.45||Math.abs(v)<=.45,
  hourglass:(u,v)=>Math.abs(u)<=.35+.65*Math.abs(v),
  frame:(u,v)=>Math.abs(u)>.36||Math.abs(v)>.36,
  steps:(u,v)=>Math.abs(u+v)<=1.15,
  star:(u,v)=>{const a=Math.atan2(u,-v),k=Math.PI/5,b=Math.abs(((a%(2*k))+3*k)%(2*k)-k)/k;return Math.hypot(u,v)<=.5+.6*b},
  hexagon:(u,v)=>Math.abs(u)<=1&&Math.abs(v)+Math.abs(u)*.5<=1.03,
  triangle:(u,v)=>Math.abs(u)<=(v+1.15)/2.05,
  moon:(u,v)=>u*u+v*v<=1.03&&(u-.55)**2+v*v>=.42,
  arrow:(u,v)=>v<0?Math.abs(u)<=v+1.08:Math.abs(u)<=.42,
  windows:(u,v)=>Math.abs(Math.abs(u)-.5)>.2||Math.abs(Math.abs(v)-.5)>.2,
  zigzag:(u,v)=>Math.abs(u-.38*Math.sin(v*5))<=.62,
};
Object.assign(SHAPES,{
  butterfly:(u,v)=>Math.abs(u)<=.14&&Math.abs(v)<=.8||((Math.abs(u)-.52)/.48)**2+((v+.42)/.55)**2<=1||((Math.abs(u)-.42)/.4)**2+((v-.55)/.45)**2<=1,
  flower:(u,v)=>Math.hypot(u,v)<=.72+.28*Math.cos(6*Math.atan2(u,v)),
  clover:(u,v)=>Math.hypot(Math.abs(u)-.47,Math.abs(v)-.47)<=.53||Math.abs(u)+Math.abs(v)<=.6,
  house:(u,v)=>v<-.15?Math.abs(u)<=(v+1.05)/.9:Math.abs(u)<=.82&&!(Math.abs(u)<=.2&&v>.45),
  tree:(u,v)=>v>.7?Math.abs(u)<=.25:v>.1?Math.abs(u)<=.35+(v-.1)*1.08:v>-.45?Math.abs(u)<=.22+(v+.45)*1.05:Math.abs(u)<=(v+1.08)*.95,
  fish:(u,v)=>((u+.25)/.75)**2+(v/.75)**2<=1||u>.3&&Math.abs(v)<=(u-.2)*1.15,
  mushroom:(u,v)=>v<=.1?u*u+((v-.1)/1.1)**2<=1.03:Math.abs(u)<=.42+.1*v,
  crown:(u,v)=>v>-.05?Math.abs(u)<=1:v>=.05-1.05*Math.abs(Math.cos(u*Math.PI)),
  bolt:(u,v)=>v<.12?Math.abs(u-.12+v*.45)<=.5:Math.abs(u+.05+(v-.12)*.35)<=.62*(1.12-v)+.1,
  eight:(u,v)=>{const d=Math.hypot(u,(Math.abs(v)-.48)*1.55);return d<=.85&&d>=.24},
  cat:(u,v)=>u*u+((v-.2)/.8)**2<=1.02||v<0&&v>=-1+Math.abs(Math.abs(u)-.68)*2.1&&Math.abs(u)<=.98,
  apple:(u,v)=>((Math.abs(u)-.4)/.6)**2+((v-.2)/.8)**2<=1||Math.abs(u)<=.4&&v>-.42&&v<.85||Math.abs(u-.08)<=.12&&v<0,
  letterS:(u,v)=>Math.abs(v)>.62||Math.abs(v)<.2||(v<0?u<-.4:u>.4),
  wave:(u,v)=>Math.abs(v-.3*Math.sin(u*4.5))<=.68,
  pinwheel:(u,v)=>{const a=Math.atan2(v,u)+Math.PI,k=a/(Math.PI/2)%1;return Math.hypot(u,v)<=1.15-.75*k},
});
const NEW=15,names=Object.keys(SHAPES),FORMULAS=[...names.slice(NEW),...names.slice(0,NEW)].map((_,i,a)=>({name:a[i*7%a.length],tall:1.12,at:SHAPES[a[i*7%a.length]]}));
const WIDE=27,DRAWINGS=JSON.parse(readFileSync(new URL('pictures.json',import.meta.url),'utf8')).map(([name,h,runs])=>{let v=1,fine='';for(const x of runs){v=1-v;fine+=String(v).repeat(ABC.indexOf(x))}return{name,h,tall:h/WIDE,fine}});
export const PICTURES=[...FORMULAS,...DRAWINGS];
// half the levels are pictures, from level 10 on, and a quarter of the challenge levels. No picture comes twice
const NORMAL=996,AT=[2,6,13,16,19];
export const pictureNumber=n=>n>COUNT?AT.includes((n-COUNT)%20)?NORMAL+((n-COUNT)/20|0)*5+AT.indexOf((n-COUNT)%20):-1:n>=10&&(n%5<2||n%10===3)?((n/10|0)-1)*5+[0,1,3,5,6].indexOf(n%10):-1;
export const picture=n=>PICTURES[pictureNumber(n)]??null;
// the cells of a board that belong to the picture
export function maskOf(p,c,r){
  if(!p)return Array(c*r).fill(true);
  if(p.at)return Array.from({length:c*r},(_,q)=>p.at((q%c+.5)/c*2-1,((q/c|0)+.5)/r*2-1));
  return[...p.fine].map(x=>x==='1'); // a drawing has one size
}
// is the level the picture it should be? Nothing outside, hardly a hole inside
export function shown(n,v){
  const p=picture(n);if(!p)return true;if(p.fine&&(v.c!==WIDE||v.r!==p.h))return false;
  const m=maskOf(p,v.c,v.r),cells=v.snakes.flat();return cells.every(q=>m[q])&&cells.length>=m.filter(Boolean).length*(p.fine?.9:.85);
}
