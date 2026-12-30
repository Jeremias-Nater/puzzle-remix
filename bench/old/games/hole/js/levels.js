// 100 levels, each worked out from its number alone. The same number always gives the same level.
// A level is a place with groups of things in it (rows, rings, trails, blocks, piles). Every size of the hole has one kind of thing to
// find, only a few more of them than needed, hidden among the rest. The 3000 older levels are in archive/.
import {KIND,KINDS,height} from './things.js';
import {TIME,MORE} from './times.js';
export const COUNT=100;
// How hard a level is, the same rule as in all games of Puzzle Tower: 0 normal, 1 hard, 2 super hard. n counts from 0.
export const rank=n=>n<15||n%10<9?0:n%50===49?2:1;
// The share of attentive players who should win at the first try. Only the time limit depends on it, see tools/make-times.mjs
export const SHARE=[.9,.5,.33];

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
  {id:'Sewing room',g:[2,'#f6e4ef','#e3b7cf','#8a5f86'],t:['button needle bean','thimble coin marble','spool cookie shell','yarn scissors mug book','sock beanie gift teddy','chair stool cat plant','sewingmachine mannequin table','fridge sofa bed','bluehouse hut']},
  {id:'Pet shop',g:[1,'#e6f6ea','#b9e2c4','#5b9a86'],t:['seed crumb pea','bone peanut acorn','carrot goldfish shell','hamster snail book','fishbowl rabbit bucket','birdcage cat turtle parrot','kennel aquarium cattree','stall van taxi','bluehouse church']},
  {id:'Camping',g:[4,'#5f9d63','#54905a','#3a5f48'],t:['ant ladybird match','acorn berry marshmallow','mushroom apple cookie','torch thermos mug frog','boot backpack lantern owl','campfire barrel rocks','tent canoe pine','camper hut','mountain lighthouse']},
  {id:'Diner',g:[1,'#fbf3ee','#e98e8e','#4f8f94'],t:['crumb bean sprinkle','cherry peanut coin','ketchup donut egg','hotdog taco pretzel fries','sodacup milkshake burger pizza','dinerstool cone hydrant','table jukebox fridge','foodtruck taxi bus','diner cinema']},
  {id:'Art studio',g:[3,'#e9d9c3','#dcc8ad','#6f86b0'],t:['button pea bolt','crayon marble dice','brush painttube apple','palette book mug','frame gift plant','stool chair teddy','easel statue lamp','sofa table piano','gallery temple']},
  {id:'Fairy tale',g:[9,'#9fd977','#8fcd68','#b583c9'],t:['pea bean seed','coin gem key','apple tulip potion','slipper gingerman frog','mirror knighthelmet chest crystalball','throne cauldron owl','unicorn carriage tree','gingerhouse wizardtower dragon','beanstalk castle']},
  {id:'Laboratory',g:[8,'#dfeaf3','#c3d5e4','#5c7a99'],t:['pill bolt button','coin marble pebble','battery lightbulb syringe','flask testtube gear mug','microscope globe book laptop','stool monitor robot','telescope washer desk','ufo rocket van','observatory hospital']},
  {id:'Party',g:[5,'#4a3a86','#423378','#241b4d'],t:['sprinkle button crumb','candy coin cherry','cupcake cookie lollipop','partyhat streamer popcorn','balloon bubbly gift','discoball speaker guitar','firework djdesk table','stage bus stall','giantcake wheel']},
  {id:'Polar sea',g:[0,'#e4f4fb','#cbe7f5','#4a93bd'],t:['flake pea bolt','icecube shell pebble','fish starfish egg','mitten beanie lantern','penguin seal barrel','walrus polarbear rocks','narwhal snowmobile snowpine','igloo sleigh hut','iceberg icebreaker whale']},
  // these worlds start at level 1001
  {id:'Trattoria',g:[2,'#f3f7ec','#a9cf9b','#a8563c'],t:['seed crumb bean','olive walnut hazelnut','farfalle tomato mushroom egg','cheese pepper salami mug','pizza pot pan baguette','stool chair cat','scooter pizzaoven table','gondola stall van','colosseum leaningtower']},
  {id:'Fiesta',g:[8,'#ffd98a','#ffc65c','#d8623f'],t:['bean seed sprinkle','peanut candy cherry','chili avocado lemon','maraca taco pineapple gift','sombrero bongo guitar','cactus pinata parasol','llama stall tent','cantina hut','pyramid castle']},
  {id:'Game table',g:[3,'#8a5a44','#7d503c','#3f6b52'],t:['bolt button pill','dice marble coin','domino jigsaw candy','pawn cube spintop gem','chessknight chessrook teddy','chessboard robot stool','pinball arcade table','sofa car','castle bluehouse']},
  {id:'Above the clouds',g:[0,'#bfe4fb','#a5d6f6','#7fb4e6'],t:['flake seed sprinkle','feather berry button','paperplane butterfly apple','star bee owl','kite balloon parrot','cloud parachute teddy','hotairballoon ufo tent','blimp heli','rainbow plane moon']},
  {id:'Ancient Egypt',g:[1,'#ecd3a0','#dfbf83','#b98a4e'],t:['seed ant bean','coin gem pebble','scarab ankh key','amphora lantern pot','mummy cat chest','sarcophagus palm rocks','camel obelisk tent','sphinx hut','pyramid temple']},
  {id:'Viking village',g:[4,'#8ab87a','#7dac6e','#4f7f9a'],t:['ant seed pea','acorn berry coin','rune fish mushroom','axe mug lantern bucket','vikinghelmet shield barrel','viking campfire rocks','cow pine boat','longship longhouse','mountain castle']},
  {id:'Outback',g:[5,'#e8a468','#dc9254','#b5633a'],t:['ant seed bean','pebble acorn bone','boomerang egg lemon','cockatoo frog snail hotdog','koala platypus bush','kangaroo rocks campfire','acacia camper tractor','hut stall','operahouse mountain']},
  {id:'Living room',g:[3,'#d9b48c','#cfa77c','#7f9aa8'],t:['crumb button pea','coin key candy','remote candle apple','alarmclock vase book mug','cushion fishbowl teddy','vacuum plant lamp stool','armchair tv fridge','fireplace sofa bed','bluehouse gingerhouse']},
  {id:'London',g:[7,'#a9c48f','#6a7280','#8f9db0'],t:['bolt crumb button','coin key candy','teacup cookie bowlerhat','teapot book mug suitcase','umbrella dog mailbox','guard bench lamp','phonebooth taxi car','doubledecker house church','towerbridge clocktower castle']},
].map(w=>({...w,t:w.t.map(s=>s.split(' '))}));

const LOOKALIKE=['tower tower2 tower3 controltower clocktower hospital','house bluehouse hut barn church gingerhouse','tent pyramid','tree appletree','pine snowpine xmas','apple greenapple tomato cherry','orange lemon','car taxi police','van bus ambulance stall','cookie coin','bean pea seed crumb rice','pebble marble shell','hazelnut acorn walnut peanut','berry cherry','cake giantcake cupcake','crate barrel chest','bolt nail','castle temple','mountain volcano','ant ladybird','button sprinkle candy','boat ship','watermelon pumpkin','bucket mug pot','lightbulb balloon','bone match needle brush','hamster cat','kennel hut','camper foodtruck van stall','fishbowl icecube','goldfish fish','seal walrus','dinerstool stool','thermos bubbly','marshmallow icecube','easel frame','telescope microscope','ball yarn','table desk','vikinghelmet knighthelmet','teapot pot','teacup mug','chessknight chessrook','pyramid obelisk','camel llama','doubledecker bus','armchair sofa','leaningtower tower','pizzaoven oven','hotairballoon balloon parachute','cockatoo parrot','bongo drum','pepper lemon','longship boat gondola','scarab ladybird','candle lantern','phonebooth mailbox','pawn chessrook','bowlerhat piratehat','longhouse hut'].map(l=>l.split(' '));
const MOVERS=new Set('scooter llama camel mummy viking guard cockatoo koala platypus kangaroo scarab doubledecker cloud kite blimp hamster rabbit seal walrus polarbear narwhal gingerman camper foodtruck snowmobile carriage ant ladybird duck crab chicken cat dog sheep pig cow penguin frog bee ghost robot astronaut car taxi police van bus tractor boat ufo sleigh dino elephant fish jelly octopus turtle shark digger mixer skateboard luckycat raptor stego longneck mammoth owl unicorn dragon parrot wagon locomotive wheelchair ambulance snail caterpillar butterfly monkey zebra lion hippo giraffe pirateship'.split(' '));

// too plain to be looked for: these only lie around
const DULL=new Set('crumb pea bean seed rice sprinkle flake pill pebble marble bolt nail bone rocks bush plant barrel crate hay table desk pine tree house hut bluehouse tower tower2 tower3 van stall mountain candy'.split(' '));
const START=['Picnic','Kitchen','Beach','Town','Candy land','Farm','Space','Winter'];
const like=(a,b)=>LOOKALIKE.some(l=>l.includes(a)&&l.includes(b));
// which world, sizes, things and groups a level gets, planned once for all, so that levels close to each other never look alike
let plan=null;
function planAll(){
  plan=[];const id=w=>WORLDS.findIndex(x=>x.id===w),first=START.map(id),rest=WORLDS.map((_,i)=>i).filter(i=>!first.includes(i));
  const order=[...first,...shuffle(rest,mix(1,1)),...shuffle(first,mix(2,1)),...shuffle(rest,mix(3,1))],been={};
  for(let n=0;n<COUNT;n++){
    const r=mix(n,40),W=WORLDS[order[n]].t,hard=rank(n),N=n<2?3:n<9?4:hard===2?5:hard?4+(r()<.5):r()<.6?4:5;
    // the second level of a world is about other sizes than the first
    const free=9-N,from=been[order[n]],s=n<8?[1,1,1,1,0,2,1,1][n]:from===undefined?r()*(free+1)|0:(from+(free>>1)+1)%(free+1);been[order[n]]=s;
    const kinds=[],used=[];
    for(let t=0;t<N;t++){
      const all=shuffle(W[s+t],r),odd=k=>(DULL.has(k)?4:0)+used.filter(u=>like(u,k)).length*2+all.filter(u=>u!==k&&like(u,k)).length;
      const find=[...all].sort((a,b)=>odd(a)-odd(b))[0],fill=all.filter(k=>k!==find&&!like(k,find)).slice(0,n<2?1:3);
      if(!fill.length)fill.push(all.find(k=>k!==find));kinds.push({find,fill});used.push(find,...fill);
    }
    const groups=shuffle(['rows','ring','trail','block','heap','around','piles','fence'],r).slice(0,n<3?2:3);if(n===0){groups[0]='rows';groups[1]='ring'}
    plan.push({n,world:order[n],s,N,f:n<4?1.55:Math.round((1.42+r()*(N>4?.2:.33))*50)/50,kinds,groups,hard,twist:n>10&&n%17===5?'night':'',wide:n<3?14:n<9?17:19.5+r()*3.5+hard*1.5,slim:r()<.45?.7+r()*.2:1,round:r()<.35?1:r()<.5?.15:.5,drift:.35+r()*.5,
      need:kinds.map((_,k)=>n===0?[3,2,1][k]:k===N-1?1+(r()*2.4|0)+(hard?1:0):k===0?3+(r()*3|0):2+(r()*3|0)+(hard?1:0))});
    const p=plan[n],m=MORE[n]||0;p.wide*=1+.06*m;for(let i=0;i<Math.abs(m);i++){const k=(n+i)%N;p.need[k]=Math.max(1,p.need[k]+Math.sign(m))} // from tools/make-times.mjs: longer or shorter
  }
}
export function info(n){if(!plan)planAll();return plan[n]}

// groups of things: places in item sizes, and which of the kinds stands there; hole: a free place in the middle for something to find
const wave=(r,c,gap)=>{const a=r()*6.283,b=(r()-.5)*.5;let x=0,z=0,w=a;const l=[];for(let i=0;i<c;i++){l.push([x,z,-w,0]);x+=Math.cos(w)*gap;z+=Math.sin(w)*gap;w+=b}return l.map(p=>[p[0]-x/2,p[1]-z/2,p[2],p[3]])};
const GROUP={
  rows(r){const a=2+(r()*2|0),b=3+(r()*3|0),w=(r()*4|0)*1.5708,l=[];for(let i=0;i<a;i++)for(let j=0;j<b;j++)l.push([(i-(a-1)/2)*2.7,(j-(b-1)/2)*2.5,w,i]);return{l}},
  ring(r){const c=6+(r()*4|0),d=c*2.35/6.283,a=r()*6.283;return{l:Array.from({length:c},(_,i)=>{const w=a+i/c*6.283;return[Math.cos(w)*d,Math.sin(w)*d,-w,i%2]}),hole:d>2.1}},
  trail:r=>({l:wave(r,6+(r()*5|0),2.6)}),
  block(r){const a=3+(r()*2|0),l=[];for(let i=0;i<a;i++)for(let j=0;j<a;j++)l.push([(i-(a-1)/2)*2.12,(j-(a-1)/2)*2.12,0,(i+j)%2]);return{l}},
  heap(r){const w=r()*6.283,c=4+(r()*3|0);return{l:[[0,0,w,0],...Array.from({length:c},(_,i)=>{const a=w+i/6*6.283;return[Math.cos(a)*2.2,Math.sin(a)*2.2,r()*6.283,1]})]}},
  around(r){const c=5+(r()*3|0),a=r()*6.283;return{big:true,l:Array.from({length:c},(_,i)=>{const w=a+i/c*6.283;return[Math.cos(w),Math.sin(w),-w,0]})}},
  piles(r){const c=2+(r()*2|0);return{pile:true,l:Array.from({length:c},(_,i)=>[(i-(c-1)/2)*2.8,(i%2-.5)*1.2,r()*6.283,i])}},
  fence(r){ // three sides of a yard, one is open
    const a=3+(r()*2|0),o=r()*4|0,l=[];for(let s=0;s<4;s++)if(s!==o)for(let i=0;i<a;i++){const u=(i-(a-1)/2)*2.3,d=(a+.6)*1.15;l.push(s%2?[s>1?d:-d,u,1.5708,0]:[u,s?d:-d,0,0])}return{l,hole:true}},
  loose:r=>({l:[[0,0,r()*6.283,r()*3|0]]}),
};

export function build(n){
  const p=info(n),r=mix(n,5000),{f,N,kinds}=p,rad=k=>.5*f**k,items=[],top=rad(N-1),A=p.wide*top,hw=A*p.slim,hh=A,arena={hw,hh,c:Math.min(hw,hh)*p.round};
  const inside=(x,z,m)=>edge(arena,x,z)<-m,D=[],C=[];
  // where a size is at home: small things around the start, bigger ones further out, so a level is a journey
  for(let k=N-1;k>=0;k--){D[k]=k===N-1?A:Math.min(A*.85,p.wide*rad(k)*1.05);if(k===N-1)C[k]=[0,0];else{const a=r()*6.283,d=p.drift*(D[k+1]-D[k]*.7);C[k]=[C[k+1][0]+Math.cos(a)*d*p.slim,C[k+1][1]+Math.sin(a)*d]}}
  const start={x:C[0][0],z:C[0][1]},cell=new Map(),S=top*1.3,keyOf=(x,z)=>Math.floor(x/S)*4096+Math.floor(z/S);
  const free=(x,z,q,gap)=>{const i=Math.floor(x/S),j=Math.floor(z/S);for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const l=cell.get((i+a)*4096+j+b);if(l)for(const o of l)if(Math.hypot(o.x-x,o.z-z)<(o.r+q)*gap)return false}return true};
  const put=o=>{const k=keyOf(o.x,o.z);cell.has(k)||cell.set(k,[]);cell.get(k).push(o);items.push(o);return o};
  const ok=(x,z,q,k)=>inside(x,z,q*1.1)&&Math.hypot(x-start.x,z-start.z)>q+(k?1.6+q*.6:1.2)&&free(x,z,q,1.02);
  const spots=kinds.map(()=>[]);
  for(let k=N-1;k>=0;k--){
    const q=rad(k),names=kinds[k].fill,want=Math.round((k===N-1?.13*p.slim:N<4?.15:[.1,.12,.15,.17][k])*(D[k]/q)**2*(.9+.25*r()));let got=0;const seen=[];
    for(let i=0;i<500&&got<want;i++){
      const type=i>330||r()<.16?'loose':p.groups[(k+(r()<.35?1:0)+(i>120?1:0))%p.groups.length],g=GROUP[type](r),far=k<N-1&&r()<.18?k+1:k; // some lie further out
      const a=r()*6.283,d=Math.sqrt(r())*D[far],x=C[far][0]+Math.cos(a)*d*(far===N-1?p.slim:1),z=C[far][1]+Math.sin(a)*d,gap=q*(type==='loose'?2.6:7-Math.min(3,i/60));
      if(!inside(x,z,q*2)||seen.some(s=>Math.hypot(s[0]-x,s[1]-z)<gap))continue;
      let at=1,big=null;if(g.big){if(k===N-1)continue;const Q=rad(k+1)*.98,b=kinds[k+1].fill[r()*kinds[k+1].fill.length|0];if(!ok(x,z,Q,k+1))continue;big=put({x,z,r:Q,tier:k+1,kind:KIND[b],yaw:r()*6.283});at=Q+q*1.15}
      const base=names[r()*names.length|0],turn=type==='loose'||type==='ring'||type==='trail'?0:(r()*2|0)*1.5708,c=Math.cos(turn),s=Math.sin(turn);let here=0;
      for(const [u,v,yaw,m] of g.l){const w=q*(.9+r()*.12),U=g.big?u*at:u*q,V=g.big?v*at:v*q,X=x+U*c-V*s,Z=z+U*s+V*c,name=type==='loose'?base:m%2&&names.length>1?names[(names.indexOf(base)+1)%names.length]:base;
        if(!ok(X,Z,w,k))continue;const o=put({x:X,z:Z,r:w,tier:k,kind:KIND[name],yaw:yaw+turn});got++;here++;
        if(g.pile&&height(name)<1.7)for(let e=1+(r()*2|0);e>0;e--){const on=items.at(-1);items.push({...on,yaw:r()*6.283,on,y:(on.y||0)+height(name)*on.r*.97});got++}
        else if(here>1&&(type==='rows'||type==='block'||type==='trail'))spots[k].push({x:X,z:Z,swap:o})}
      if(here){seen.push([x,z]);if(g.hole)spots[k].push({x,z})}
    }
  }
  // what is to be found: one kind per size, far from each other, in the middle of a group, among others of its size, or beside something big
  const goal={list:[]};
  for(let k=0;k<N;k++){
    const need=p.need[k],there=need+(need<3?1:2),q=rad(k),kind=KIND[kinds[k].find],put0=[],all=[...spots[k]];
    for(const o of items)if(o.tier>k&&!o.on&&r()<.5){const a=r()*6.283,d=o.r+q*1.15;all.push({x:o.x+Math.cos(a)*d,z:o.z+Math.sin(a)*d})}
    for(let i=0;i<160;i++){const a=r()*6.283,d=Math.sqrt(r())*D[k];all.push({x:C[k][0]+Math.cos(a)*d*(k===N-1?p.slim:1),z:C[k][1]+Math.sin(a)*d,late:1})}
    for(let round=0;put0.length<there&&round<60;round++){
      let best=null,bs=0;for(let i=0;i<14;i++){const s=all[r()*all.length|0],d=Math.hypot(s.x-C[k][0],s.z-C[k][1]);if(d>D[k]*(k===N-1?1.5:1.05)||Math.hypot(s.x-start.x,s.z-start.z)<(k?5:3.4)*q+1||s.swap?.on||s.swap?.gone||!s.swap&&!ok(s.x,s.z,q,k))continue;
        const m=Math.min(D[k],...put0.map(o=>Math.hypot(o.x-s.x,o.z-s.z)))*(s.late?.7:1)*(.7+.3*r());if(m>bs){bs=m;best=s}}
      if(!best)continue;if(best.swap){const o=best.swap;o.kind=kind;o.r=q;o.gone=true;put0.push(o)}else put0.push(put({x:best.x,z:best.z,r:q,tier:k,kind,yaw:r()*6.283}));
    }
    for(const o of put0)delete o.gone;goal.list.push({kind,tier:k,need:Math.min(need,put0.length),got:0});
  }
  const names=new Set(kinds.flatMap(k=>[k.find,...k.fill]).filter(k=>MOVERS.has(k)).map(k=>KIND[k])),under=new Set(items.map(o=>o.on).filter(Boolean));
  for(const o of items)if(!o.on&&!under.has(o)&&names.has(o.kind)&&r()<.3)o.walk=.5+r()*.6;
  // how much charges the hole up to the next size, if the things to find are not found first
  const need=kinds.map((_,k)=>Math.min([11,14,17][Math.min(k,2)]+(r()*4|0),Math.floor(items.filter(o=>o.tier===k).length*.5))*2**k);
  return{...p,n:N,number:n,arena,start,items,need,goal,r0:.5,time:TIME[n]||120};
}
// distance to the edge of the ground (a rectangle with round corners), negative inside
export function edge({hw,hh,c},x,z){const a=Math.abs(x)-hw+c,b=Math.abs(z)-hh+c;return Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(Math.max(a,b),0)-c}
