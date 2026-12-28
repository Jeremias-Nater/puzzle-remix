// 1000 levels, each worked out from its number alone. The same number always gives the same level.
import {KIND,KINDS,height} from './things.js';
import {PAR,SIZE,SLOW,HARD} from './par.js';
export const COUNT=1000;
// How hard a level is, the same rule as in all games of Puzzle Remix: 0 normal, 1 hard, 2 super hard. n counts from 0.
export const rank=n=>n<15||n%10<9?0:n%50===49?2:1;
// The share of attentive players who should win hard and super hard levels at the first try. Only the time limit depends on it,
// and js/par.js holds the times for 10 % to 90 %, so other shares need no new measuring.
export const SHARE=[1,.5,.33];
const limitAt=(times,p)=>{const i=Math.max(0,Math.min(8,p*10-1)),k=Math.min(7,i|0);return Math.ceil(times[k]+(times[k+1]-times[k])*(i-k))};

export const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const mix=(a,b)=>rng(Math.imul(a+1,7919)^Math.imul(b+7,104729));
const shuffle=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};

// A world: its things from smallest to biggest, and its ground: pattern, two ground colours, what lies around it
// patterns: 0 plain 1 tiles 2 blanket 3 planks 4 grass 5 ripples 6 stars 7 streets 8 dots 9 mown lawn
export const WORLDS=[
  {id:'Picnic',g:[2,'#fff3e2','#ff8f8f','#7cc25e'],t:['ant ladybird crumb','hazelnut walnut peanut berry','strawberry apple cookie lemon','burger watermelon cake milk','cat dog stool','tree bench lounger','car van stall','house hut','wheel giantcake elephant']},
  {id:'Kitchen',g:[1,'#f4f1ea','#cfe3ea','#6c8fa6'],t:['crumb pea bean','walnut cherry candy hazelnut','egg lemon pear mushroom','pan mug pizza milk','pot pineapple cake burger','stool chair cat','table fridge sofa','stall van','giantcake elephant']},
  {id:'Beach',g:[5,'#f7dfa8','#eccb84','#38b3d8'],t:['seed crumb bean','shell pebble marble','starfish duck icecream lemon','crab bucket ball pineapple','sandcastle barrel penguin','parasol lounger palm','boat van stall','lighthouse hut','ship whale']},
  {id:'Farm',g:[4,'#8fce5b','#7fbf4d','#5d9c3f'],t:['seed ant pea','hazelnut berry acorn','egg pear apple mushroom','pumpkin watermelon bucket milk','chicken sheep pig dog','cow hay scarecrow appletree','tractor van stall','barn windmill house','tower2 elephant']},
  {id:'Forest',g:[4,'#6fb35a','#62a44f','#3f7a48'],t:['ant ladybird seed','acorn hazelnut berry','mushroom strawberry flower','plant pumpkin frog bee','bush barrel crate cat','tree pine rocks tent','hut boat','church house bluehouse','mountain dino']},
  {id:'Town',g:[7,'#a9cf86','#6d7486','#8fb6d8'],t:['ant bolt button','coin key candy','apple donut egg cookie','football gift plant book','hydrant cone mailbox dog','bench tree lamp bush','car taxi van','house bluehouse church','tower tower2 tower3']},
  {id:'Winter',g:[0,'#eef7ff','#dcecf8','#9cc7e6'],t:['flake bolt pea','candy walnut marble','cookie cupcake gift','ball teddy mug lantern','penguin snowman dog','snowpine xmas bench','sleigh igloo van','hut bluehouse church','mountain castle']},
  {id:'Desert',g:[5,'#f0c078','#e4ae62','#c98848'],t:['ant bone seed','pebble gem coin','lemon starfish egg','lantern pot plant','barrel crate rocks','cactus tent palm','van tractor stall','hut temple','pyramid volcano']},
  {id:'Candy land',g:[8,'#ffd9ea','#ffb8d6','#a8e4f0'],t:['sprinkle pea button','candy cherry marble','donut cupcake cookie lollipop','icecream gift cake','teddy gem ball','xmas parasol table','sleigh stall','gingerhouse hut','giantcake wheel castle']},
  {id:'Playroom',g:[3,'#e8c492','#dcb37d','#7d6fc0'],t:['button bolt pea','marble dice coin candy','duck gem lollipop','blocks teddy ball book','robot gift football','chair bed table','car bus rocket police','gingerhouse bluehouse','castle dino']},
  {id:'Spooky',g:[4,'#5d5a86','#524f7a','#2f2b4d'],t:['bone ant bean','acorn candy key','mushroom apple egg','jack lantern pot book','ghost tomb cat','deadtree lamp scarecrow','van hut','haunted church','castle volcano']},
  {id:'Harbour',g:[3,'#c9a27a','#b98f66','#2f8fc0'],t:['bolt bean seed','shell coin key','starfish duck lemon','crab bucket barrel','crate penguin cone','rocks lamp bench','boat taxi van','lighthouse house bluehouse','ship whale']},
  {id:'Space',g:[6,'#2a2f5e','#353b72','#141632'],t:['bolt sprinkle flake','gem pebble marble','starfish key coin','lantern robot mug','astronaut barrel dog','satellite crystal rocks','rocket ufo','tower3 lighthouse','moon earth ringplanet sun']},
  {id:'Jungle',g:[4,'#4fae67','#449e5b','#2b7452'],t:['ant ladybird bean','berry walnut peanut','banana mushroom pear','pineapple frog plant bee','bush pig barrel','palm tree rocks','hut boat','temple pyramid','dino elephant volcano']},
  {id:'Funfair',g:[8,'#ffe7a8','#ffd57c','#f08a7a'],t:['crumb button sprinkle','peanut candy coin','donut icecream lollipop','fries pizza teddy ball','gift cone stool penguin','parasol bench table','stall bus police','tent hut gingerhouse','wheel castle elephant']},
  {id:'Orchard',g:[4,'#a5d86a','#97cb5d','#d9a05f'],t:['ant ladybird seed','cherry berry hazelnut walnut','apple greenapple orange pear lemon','bucket watermelon pineapple bee','sheep chicken crate','appletree hay bench','tractor stall van','barn windmill','giantcake mountain']},
  {id:'Night city',g:[7,'#39406b','#262b4a','#1a1d38'],t:['bolt button bean','coin key dice','donut cookie gem','mug burger book pizza','cone hydrant mailbox robot','lamp bench sofa','taxi police bus car','bluehouse church tower2','tower tower3 ship']},
  {id:'Old kingdom',g:[1,'#d9d2c0','#c8bfa8','#7fae6a'],t:['ant bean seed','coin key acorn gem','apple egg pear','lantern pot book bucket','barrel crate chicken','rocks tent hay pine','cow hut stall','windmill church temple','castle mountain']},
  {id:'Office',g:[8,'#c8d3e6','#b9c6dd','#7486ab'],t:['bolt crumb button','coin candy key','pencil donut apple gem','stapler mug book plant','laptop chair suitcase','monitor desk sofa lamp','car taxi van','house bluehouse church','tower tower2 tower3']},
  {id:'Bathroom',g:[1,'#e8f8fa','#b5e2e8','#5fa9bd'],t:['flake button pea','marble pebble shell','soap duck toothbrush lemon','paperroll shampoo bucket mug','stool cat plant','toilet washer bathtub','boat van stall','igloo hut lighthouse','ship whale']},
  {id:'Music hall',g:[3,'#8f6fc7','#8263ba','#3d2b66'],t:['button sprinkle bean','coin candy dice','note lollipop cupcake','drum trumpet ball','speaker guitar stool','piano table sofa','bus van taxi','house church temple','stadium wheel']},
  {id:'Sushi bar',g:[3,'#d9b38c','#cda47a','#8f4a43'],t:['rice pea bean','berry peanut walnut','maki nigiri egg','onigiri ramen mug pan','luckycat stool frog','table lamp crate pine','stall van boat','torii hut temple','pagoda castle']},
  {id:'Building site',g:[0,'#e3bf83','#d3aa69','#a9b06a'],t:['nail bolt ant','pebble key coin','brick hammer apple donut','toolbox helmet bucket mug','cone barrel crate','barrow rocks bench','digger mixer van tractor','house bluehouse hut','crane tower tower2']},
  {id:'Coral reef',g:[5,'#4fc3d9','#3fb2cb','#1f6f9e'],t:['seed bean flake','shell pebble marble coin','starfish fish gem','crab jelly bucket','octopus turtle anchor chest','coral barrel rocks','sub boat rocket','lighthouse temple','shark whale ship']},
  {id:'Sports day',g:[9,'#7ccf5b','#6cc04c','#e0885a'],t:['ant pea button','tennisball coin candy','apple banana lemon cookie','basketball football pin','trophy dumbbell gift','skateboard bench table','goalnet bus car','tent house stall','stadium wheel']},
  {id:'Airport',g:[7,'#b9c3d1','#5c6679','#84b56c'],t:['bolt nail ant','coin key candy','donut apple duck book','suitcase teddy mug gift','cone barrel dog hydrant','bench lamp fridge','taxi bus van tractor','heli lighthouse hut','plane controltower tower3']},
  // from here on: worlds that came later. They only turn up from level 61 on, see LATER
  {id:'Bakery',g:[2,'#fff1dc','#f2c48d','#b97a4a'],t:['crumb seed rice','berry cherry hazelnut','croissant pretzel cookie egg','toast cupcake donut mug','baguette milk cake bucket','rollingpin stool cat','oven table fridge','stall van hut','giantcake windmill']},
  {id:'Dino valley',g:[4,'#a9c65a','#97b44c','#7a5a3c'],t:['ant seed bean','pebble bone acorn','dinoegg mushroom banana','fern skull frog','raptor bush barrel','stego palm rocks','longneck mammoth pine','hut pyramid','volcano dino mountain']},
  {id:'Magic school',g:[1,'#6d62a8','#5c5196','#2e2757'],t:['bean button seed','coin key gem','potion wand mushroom','wizardhat crystalball book lantern','owl cat cauldron','unicorn tomb deadtree','dragon sleigh stall','wizardtower house haunted','castle mountain']},
  {id:'Pirate bay',g:[5,'#f0d08c','#e3bd72','#2a9fc4'],t:['seed bean pea','coin shell pebble gem','cannonball compass starfish','parrot piratehat skull bucket','chest barrel anchor','cannon palm rocks','boat stall','lighthouse hut','pirateship island whale']},
  {id:'Railway',g:[7,'#c9b793','#7a6a58','#7fae6a'],t:['bolt crumb pebble','coin key candy','ticket apple donut','suitcase football mug teddy','cone dog mailbox','signal bench lamp','wagon car taxi','locomotive house','clocktower tower tower2']},
  {id:'Hospital',g:[1,'#eefaf5','#c5ebdd','#6fb8a4'],t:['pill button bean','candy marble coin','plaster thermometer syringe apple','medkit teddy mug','plant stool dog','wheelchair bed lamp','ambulance car taxi','heli house','hospital tower']},
  {id:'Garden',g:[9,'#8ed45f','#7fc653','#4f9a4a'],t:['ant ladybird seed','snail caterpillar butterfly berry','tomato carrot apple lemon','tulip pumpkin watermelon plant','wateringcan gnome chicken','sunflower beehive appletree','greenhouse stall hay','hut bluehouse','windmill mountain']},
  {id:'Arcade',g:[8,'#3f3570','#352b63','#1d1740'],t:['button sprinkle bean','coin candy dice','ticket cookie lollipop','popcorn gamepad camera filmreel','tv speaker robot','arcade jukebox sofa','car bus van','cinema bluehouse','tower wheel stadium']},
  {id:'Savanna',g:[0,'#f2cf7e','#e2b862','#c79a4c'],t:['ant seed bean','peanut pebble bone','banana egg pear','pineapple frog plant','monkey parrot bush','zebra lion rocks','giraffe hippo acacia','hut tent','elephant mountain']},
].map(w=>({...w,t:w.t.map(s=>s.split(' '))}));

export const LAYOUTS=['scatter','rings','spiral','rows','grid','clusters','star','heart','waves','spokes','checker','streets','flower','smiley','squares','zigzag'];
export const GOALS=['grow','collect','boss','feast','gold','rivals','bonus','order','streak'];
export const TWISTS=['','lively','bombs','ice','shy','party','stacks','night','wind','portals','shower'];
const MOVERS=new Set('ant ladybird duck crab chicken cat dog sheep pig cow penguin frog bee ghost robot astronaut car taxi police van bus tractor boat ufo sleigh dino elephant fish jelly octopus turtle shark digger mixer skateboard luckycat raptor stego longneck mammoth owl unicorn dragon parrot wagon locomotive wheelchair ambulance snail caterpillar butterfly monkey zebra lion hippo giraffe pirateship'.split(' '));

// a place in the unit disc and the group it belongs to; things of one group look alike
const spot={
  scatter:r=>{const a=r()*6.283,d=Math.sqrt(r());return[Math.cos(a)*d,Math.sin(a)*d,r()*9|0]},
  rings:(r,p)=>{const k=1+(r()*r()**.0*p.n|0),d=k/p.n,a=(r()*k*9|0)/(k*9)*6.283+p.a;return[Math.cos(a)*d,Math.sin(a)*d,k]},
  spiral:(r,p)=>{const u=Math.sqrt(r()),k=r()*p.arms|0,a=u*p.turn+k*6.283/p.arms+p.a;return[Math.cos(a)*u,Math.sin(a)*u,k+(u*3|0)]},
  rows:(r,p)=>{const k=r()*p.m|0,z=(k+.5)/p.m*2-1,x=r()*2-1,c=Math.cos(p.a),s=Math.sin(p.a);return[x*c-z*s,x*s+z*c,k]},
  grid:(r,p)=>{const i=r()*p.g|0,j=r()*p.g|0;return[(i+.5)/p.g*2-1,(j+.5)/p.g*2-1,i+j*2]},
  clusters:(r,p)=>{const k=r()*p.c.length|0,a=r()*6.283,d=Math.sqrt(r())*.3;return[p.c[k][0]+Math.cos(a)*d,p.c[k][1]+Math.sin(a)*d,k]},
  star:(r,p)=>{const k=r()*10|0,u=r(),q=[.4,.7,1][r()*3|0],P=i=>{const a=i*.6283+p.a,d=i%2?.45:1;return[Math.cos(a)*d*q,Math.sin(a)*d*q]},a=P(k),b=P(k+1);return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,q*5|0]},
  heart:(r,p)=>{const t=r()*6.283,k=r()*3|0,q=[1,.68,.36][k];return[Math.sin(t)**3*q,-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/16*q-.08,k]},
  waves:(r,p)=>{const k=r()*p.m|0,x=r()*2-1;return[x,(k+.5)/p.m*2-1+Math.sin(x*p.turn*.7+p.a)*.13,k]},
  spokes:(r,p)=>{const k=r()*p.s|0,a=k/p.s*6.283+p.a,d=.12+.88*r();return[Math.cos(a)*d,Math.sin(a)*d,k]},
  checker:(r,p)=>{let i,j;do{i=r()*p.g|0;j=r()*p.g|0}while((i+j)%2);return[(i+r())/p.g*2-1,(j+r())/p.g*2-1,i*3+j]},
  streets:(r,p)=>{const k=r()*p.m|0,e=(k+.5)/p.m*2-1+(r()<.5?-.06:.06),u=r()*2-1;return r()<.5?[u,e,k]:[e,u,k+1]},
  flower:(r,p)=>{const a=r()*6.283,k=Math.abs(Math.cos(a*p.s/2))*(.45+.55*r());return[Math.cos(a+p.a)*k,Math.sin(a+p.a)*k,k*3|0]},
  smiley:(r)=>{const k=r()*10|0,a=r()*6.283;if(k<5)return[Math.cos(a),Math.sin(a),0];if(k<8){const b=.35+r()*2.44;return[Math.cos(b)*.62,Math.sin(b)*.62,1]}const d=Math.sqrt(r())*.16;return[(k===8?-.36:.36)+Math.cos(a)*d,-.32+Math.sin(a)*d,2]},
  squares:(r,p)=>{const k=1+(r()*p.n|0),d=k/p.n*.92,u=(r()*2-1)*d,s=r()*4|0;return s<2?[u,s?d:-d,k]:[s>2?d:-d,u,k]},
  zigzag:(r,p)=>{const k=r()*p.m|0,x=r()*2-1,f=Math.abs((x*p.s/2+9)%1-.5)*2;return[x,(k+.25+f*.5)/p.m*2-1,k]},
};

// which world, layout, goal, twist and numbers a level gets: planned once for all levels, so that neighbours never look alike
let plan=null;
const FIRST=26; // the worlds of the first version; the dealing must stay as it was
// Later additions replace the plan of single levels from 61 on, so all other levels stay as they are.
const later=(n,p)=>{
  if(n<60||p.goal==='bonus')return;
  if(n%4===1)p.world=FIRST+((n-61)/4|0)%(WORLDS.length-FIRST);
  if(n%9===5)p.twist=['wind','portals','shower'][(n/9|0)%3];
  if(n%11===3)p.goal=n%2?'order':'streak';
};
function planAll(){
  plan=[];const seen=new Set(),deal=(len,salt)=>{ // cards dealt from shuffled decks, no card twice in short order
    const out=[];for(let d=0;out.length<COUNT;d++){let a=shuffle(Array.from({length:len},(_,i)=>i),mix(d,salt));const tail=out.slice(-(len>>1));a=[...a.filter(c=>!tail.includes(c)),...a.filter(c=>tail.includes(c))];out.push(...a)}return out};
  const worlds=deal(FIRST,1),lays=deal(LAYOUTS.length,2);
  const G=['collect','boss','grow','feast','collect','gold','boss','rivals','collect','feast'],T=['','stacks','lively','night','bombs','','party','stacks','shy','ice','lively','night','stacks'];
  for(let n=0;n<COUNT;n++)for(let k=0;;k++){
    const r=mix(n,100+k),p={world:worlds[n],layout:LAYOUTS[lays[n]],goal:G[(n+(n/10|0)*3)%10],twist:T[(n*3+(n/13|0))%13]};
    // the first levels introduce one thing at a time
    const first=[['Picnic','scatter','grow'],['Kitchen','clusters','boss'],['Beach','rings','collect'],['Town','streets','boss'],['Candy land','heart','feast'],['Farm','rows','collect'],['Space','spiral','gold'],['Winter','flower','rivals']][n];
    if(first){p.world=WORLDS.findIndex(w=>w.id===first[0]);p.layout=first[1];p.goal=first[2];p.twist=''}
    if(p.goal==='rivals'&&p.twist==='bombs')p.twist='';
    if(n%20===14){p.goal='bonus';p.twist=''} // now and then a round where everything fits right away
    later(n,p);
    const total=9;
    p.n=n<3?4:n<8?5:4+(r()*4|0);p.s=n<8||r()<.6?0:r()*(total-p.n+1)|0;
    // some levels grow in small steps, others in giant leaps; the whole journey stays below 45x
    const top=Math.min(2.7,Math.pow(45,1/(p.n-1)));p.f=n<4?1.9:Math.round((1.5+(top-1.5)*r())*20)/20;
    p.eat=n<4?15:Math.round((112+r()*45+n/25)/p.n);p.fill=.2+r()*.13;p.wide=n<4?16:19+r()*4;p.round=r()<.35?1:r()<.5?.15:.5;p.slim=r()<.3?.72+r()*.2:1;p.drift=r()*.6;
    if(p.goal==='bonus'){p.n=4;p.s=Math.min(p.s,5);p.f=1.5;p.wide=22;p.fill=.36;p.drift=0;p.slim=1}
    p.kinds=[];for(let t=0;t<p.n;t++){const all=WORLDS[p.world].t[Math.min(8,p.s+t)],c=2+(r()*(all.length-1)|0);p.kinds.push(shuffle(all,r).slice(0,Math.min(c,all.length)))}
    const sig=[p.world,p.goal,p.layout,p.n,p.s,p.f,p.kinds.map(a=>[...a].sort()).join('/')].join();
    if(seen.has(sig))continue;seen.add(sig);p.sig=sig;plan.push(p);break;
  }
}
export function info(n){if(!plan)planAll();return plan[n]}

export function build(n){
  const p={...info(n)},r=mix(n,5000),{f}=p,m=(SIZE[n]||10)/10;p.eat=Math.round(p.eat*m);p.wide*=Math.sqrt(m);const N=p.n,rad=k=>.5*Math.pow(f,k),items=[];
  const top=rad(N-1),A=p.wide*top*(p.goal==='boss'?1.08:1),hw=A*p.slim,hh=A,arena={hw,hh,c:Math.min(hw,hh)*p.round};
  const inside=(x,z,m)=>edge(arena,x,z)<-m;
  // the area of every size: small ones lie inside bigger ones, moved to the side, so a level is a journey
  const D=[],C=[];for(let k=N-1;k>=0;k--){D[k]=k===N-1?A:Math.min(A*.8,p.wide*rad(k)*1.06);
    if(k===N-1)C[k]=[0,0];else{const a=r()*6.283,d=p.drift*Math.max(0,D[k+1]-D[k]*.6);C[k]=[C[k+1][0]+Math.cos(a)*d*p.slim,C[k+1][1]+Math.sin(a)*d]}}
  const start={x:C[0][0],z:C[0][1]},cell=new Map(),S=top*1.3; // a coarse grid finds neighbours fast
  const keyOf=(x,z)=>Math.floor(x/S)*4096+Math.floor(z/S);
  const free=(x,z,q,gap)=>{const i=Math.floor(x/S),j=Math.floor(z/S);for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const l=cell.get((i+a)*4096+j+b);if(l)for(const o of l)if(Math.hypot(o.x-x,o.z-z)<(o.r+q)*gap)return false}return true};
  const put=o=>{const k=keyOf(o.x,o.z);cell.has(k)||cell.set(k,[]);cell.get(k).push(o);items.push(o);return o};
  let boss=null;
  if(p.goal==='boss'){const q=top*1.55;for(let i=0;i<200&&!boss;i++){const a=r()*6.283,d=A*(.35+.45*r()),x=Math.cos(a)*d,z=Math.sin(a)*d;if(inside(x,z,q*1.1)&&Math.hypot(x-start.x,z-start.z)>q*2.2+3)boss=put({x,z,r:q,tier:N,kind:KIND[p.kinds[N-1][0]],yaw:0,boss:true})}
    if(!boss)boss=put({x:-Math.sign(start.x||1)*hw*.55,z:-Math.sign(start.z||1)*hh*.55,r:q,tier:N,kind:KIND[p.kinds[N-1][0]],yaw:0,boss:true})}
  const need=[];
  for(let k=N-1;k>=0;k--){
    const q=rad(k),par={n:2+(r()*3|0),a:r()*6.283,arms:2+(r()*3|0),turn:4+r()*7,m:3+(r()*4|0),g:4+(r()*4|0),s:5+(r()*5|0),c:Array.from({length:4+(r()*4|0)},()=>{const a=r()*6.283,d=.25+.55*Math.sqrt(r());return[Math.cos(a)*d,Math.sin(a)*d]})};
    const want=Math.round(p.fill*(D[k]/q)**2*(k===N-1?.62:.95)),kinds=p.kinds[k];let got=0;
    for(let i=0;i<want*14&&got<want;i++){
      const loose=i>want*9||r()<.14,[u,v,g]=spot[loose?'scatter':p.layout](r,par),w=q*(.86+r()*.22),sx=k===N-1?p.slim:1;
      const x=C[k][0]+u*D[k]*sx,z=C[k][1]+v*D[k];
      if(!inside(x,z,w*1.05)||Math.hypot(x-start.x,z-start.z)<w+(k?q*.9+1:1.1)||!free(x,z,w,k===N-1?1.12:1.05))continue;
      put({x,z,r:w,tier:k,kind:KIND[kinds[g%kinds.length]],yaw:p.layout==='grid'||p.layout==='rows'||p.layout==='streets'?(r()*4|0)*Math.PI/2:r()*6.283});got++;
      if(p.twist==='stacks'&&r()<.45&&height(KINDS[items.at(-1).kind])<1.7){ // a pile of the same thing
        for(let c=1+(r()*3|0);c>0;c--){const on=items.at(-1);items.push({...on,yaw:r()*6.283,on,y:(on.y||0)+height(KINDS[on.kind])*on.r*.97});got++}}
    }
    need[k]=Math.max(3,Math.min((k===0?Math.ceil(p.eat*.4):k===1?Math.ceil(p.eat*.7):p.eat),Math.floor(got*.55)))*2**k;
  }
  // goals
  const goal={type:p.goal,list:[]},by=new Map();for(const o of items)if(!o.boss){const k=o.tier*1000+o.kind;by.set(k,(by.get(k)||0)+1)}
  if(p.goal==='collect'){
    const late=shuffle([...by].filter(([k,c])=>(k/1000|0)>=N-3&&c>=3),r),c=Math.min(late.length,2+(r()*3|0));
    late.sort((a,b)=>(b[0]/1000|0)-(a[0]/1000|0));const pick=[late[0],...shuffle(late.slice(1),r).slice(0,c-1)].sort((a,b)=>a[0]-b[0]);
    for(const [k,m] of pick)goal.list.push({kind:k%1000,tier:k/1000|0,need:Math.max(2,Math.min(30,Math.round(m*(.35+.3*r())))),got:0});
  }else if(p.goal==='order'){ // one kind after the other, small ones first
    const pool=shuffle([...by].filter(([k,c])=>(k/1000|0)>=N-4&&c>=3),r),pick=[];for(const e of pool)if(pick.length<4&&pick.filter(q=>(q[0]/1000|0)===(e[0]/1000|0)).length<2)pick.push(e);pick.sort((a,b)=>a[0]-b[0]);
    for(const [k,m] of pick)goal.list.push({kind:k%1000,tier:k/1000|0,need:Math.max(2,Math.min(8,Math.round(m*.4))),got:0});
  }else if(p.goal==='streak')goal.list.push({grow:true,need:N,got:0},{streak:true,need:20+5*(r()*5|0),got:0});
  else if(p.goal==='boss')goal.list.push({kind:boss.kind,need:1,got:0});
  else if(p.goal==='feast')goal.list.push({any:true,need:Math.round(items.length*(.5+.12*r())/5)*5,got:0});
  else if(p.goal==='gold'){const c=4+(r()*5|0),pool=shuffle(items.filter(o=>o.tier>=N-3&&!o.on),r);pool.sort((a,b)=>(b.tier===N-1)-(a.tier===N-1));const big=pool.filter(o=>o.tier===N-1).length;[...pool.slice(0,Math.min(big,3)),...pool.slice(big)].slice(0,c).forEach(o=>o.gold=true);goal.list.push({gold:true,need:c,got:0})}
  else if(p.goal==='bonus')goal.list.push({any:true,need:items.length,got:0});
  else if(p.goal==='rivals')goal.list.push({rival:true,need:n<10?1:1+(r()*3|0),got:0});
  else goal.list.push({grow:true,need:N,got:0});
  // things that walk or drive
  const share=p.twist==='lively'||p.twist==='shy'?.9:.3,names=p.kinds.flat().filter(k=>MOVERS.has(k)).map(k=>KIND[k]);
  for(const o of items)if(!o.boss&&!o.on&&p.twist!=='stacks'&&names.includes(o.kind)&&r()<share)o.walk=(.5+r()*.7)*(p.twist==='shy'?1.4:1);
  if(p.twist==='bombs')for(let k=1;k<N;k++)for(let i=0,c=0;i<60&&c<4+(n/250|0);i++){const [u,v]=spot.scatter(r),q=rad(k)*.85,x=C[k][0]+u*D[k],z=C[k][1]+v*D[k];if(inside(x,z,q)&&Math.hypot(x-start.x,z-start.z)>q*3+3&&free(x,z,q,1.05)){put({x,z,r:q,tier:k,kind:KIND.bomb,yaw:0,bomb:true});c++}}
  // two gates that lead to each other
  const portals=[];if(p.twist==='portals'){const a=r()*6.283;for(const s of [-1,1])portals.push({x:Math.cos(a)*hw*.58*s,z:Math.sin(a)*hh*.58*s})}
  const par=PAR[n]||60,slack=n<10?2.6:2.2-.3*Math.min(n,100)/100;
  const hard=rank(n),easy=n>=20&&n%10===0;
  return{n,...p,arena,start,items,need,goal,portals,r0:.5,time:p.goal==='bonus'?20:hard&&HARD[n]?limitAt(HARD[n],SHARE[hard]):Math.max(n<10?60:40,Math.ceil(par*slack*(easy?1.25:1)/5)*5+5,SLOW[n]||0),hard,seed:n};
}
// distance to the edge of the ground (a rectangle with round corners), negative inside
export function edge({hw,hh,c},x,z){const a=Math.abs(x)-hw+c,b=Math.abs(z)-hh+c;return Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(Math.max(a,b),0)-c}
