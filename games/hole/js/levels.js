// 2000 levels, each worked out from its number alone. The same number always gives the same level.
import {KIND,KINDS,height} from './things.js';
import {PAR,SIZE,SLOW,HARD,TOUGH} from './par.js';
// After the normal levels come the challenge levels, a set of its own: number COUNT is the first of them. ALL is both together
export const COUNT=2000,CHALLENGE=1000,ALL=COUNT+CHALLENGE;
// How hard a level is, the same rule as in all games of Puzzle Remix: 0 normal, 1 hard, 2 super hard. n counts from 0.
export const rank=n=>n>=COUNT?n%10===9?2:1:n<15||n%10<9?0:n%50===49?2:1;
// The share of attentive players who should win hard and super hard levels at the first try. Only the time limit depends on it,
// and js/par.js holds the times for 10 % to 90 %, so other shares need no new measuring.
export const SHARE=[1,.5,.36];
export const limitAt=(times,p)=>{const i=Math.max(0,Math.min(8,p*10-1)),k=Math.min(7,i|0);return Math.ceil(times[k]+(times[k+1]-times[k])*(i-k))};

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

export const LAYOUTS=['scatter','rings','spiral','rows','grid','clusters','star','heart','waves','spokes','checker','streets','flower','smiley','squares','zigzag'];
const LOOKALIKE=['tower tower2 tower3 controltower clocktower hospital','house bluehouse hut barn church','tree appletree','pine snowpine xmas','apple greenapple tomato cherry','orange lemon','car taxi police','van bus ambulance stall','cookie coin','bean pea seed crumb rice','pebble marble shell','hazelnut acorn walnut peanut','berry cherry','cake giantcake cupcake','crate barrel chest','bolt nail','castle temple','mountain volcano','ant ladybird','button sprinkle candy','boat ship','watermelon pumpkin','bucket mug pot','lightbulb balloon','bone match needle brush','hamster cat','kennel hut','camper foodtruck van stall','fishbowl icecube','goldfish fish','seal walrus','dinerstool stool','thermos bubbly','marshmallow icecube','easel frame','telescope microscope','ball yarn','table desk','vikinghelmet knighthelmet','teapot pot','teacup mug','chessknight chessrook','pyramid obelisk','camel llama','doubledecker bus','armchair sofa','leaningtower tower','pizzaoven oven','hotairballoon balloon parachute','cockatoo parrot','bongo drum','pepper lemon','longship boat gondola','scarab ladybird','candle lantern','phonebooth mailbox','pawn chessrook','bowlerhat piratehat','longhouse hut'].map(l=>l.split(' '));
// layouts that came later, see LATER: pictures and patches to look around in
const MORE=['patches','moon','fish','butterfly','fir','cat','hourglass','maze','sun','house','mushroom','snowflake'],EARLY=8; // up to level 1000 only the first ones turn up
export const TWISTS=['','lively','bombs','shy','party','stacks','night'];
const MOVERS=new Set('scooter llama camel mummy viking guard cockatoo koala platypus kangaroo scarab doubledecker cloud kite blimp hamster rabbit seal walrus polarbear narwhal gingerman camper foodtruck snowmobile carriage ant ladybird duck crab chicken cat dog sheep pig cow penguin frog bee ghost robot astronaut car taxi police van bus tractor boat ufo sleigh dino elephant fish jelly octopus turtle shark digger mixer skateboard luckycat raptor stego longneck mammoth owl unicorn dragon parrot wagon locomotive wheelchair ambulance snail caterpillar butterfly monkey zebra lion hippo giraffe pirateship'.split(' '));

// a place in the unit disc and the group it belongs to; things of one group look alike
// a spot inside a shape: tries until inside(x, z) says which part of the shape it is (0 is outside)
const fill=(r,inside)=>{for(let i=0;i<60;i++){const x=r()*2-1,z=r()*2-1,k=inside(x,z);if(k)return[x,z,k-1]}return[0,0,0]};
const spot={
  patches:(r,p)=>fill(r,(x,z)=>{let a=9,b=9,k=0;p.c.forEach(([u,v],i)=>{const d=Math.hypot(x-u*1.1,z-v*1.1);if(d<a){b=a;a=d;k=i+1}else if(d<b)b=d});return b-a>.09&&Math.hypot(x,z)<1.05?k:0}), // every kind has its own field
  moon:(r,p)=>fill(r,(x,z)=>Math.hypot(x,z)<1&&Math.hypot(x-.42*Math.cos(p.a),z-.42*Math.sin(p.a))>.72?1+(Math.hypot(x,z)*3|0):Math.hypot(x-.5*Math.cos(p.a),z-.5*Math.sin(p.a))<.2?2:0),
  fish:r=>fill(r,(x,z)=>(x+.62)**2+(z+.3)**2<.007?0:(x+.2)**2/.6+z*z/.3<1?1+((x+1)*4|0)%3:x>.45&&Math.abs(z)<(x-.4)*1.15?3:0),
  butterfly:r=>fill(r,(x,z)=>{const u=Math.abs(x);return u<.07&&Math.abs(z)<.7?1:((u-.52)/.42)**2+((z+.36)/.46)**2<1?((u-.55)/.18)**2+((z+.4)/.2)**2<1?3:2:((u-.42)/.32)**2+((z-.48)/.38)**2<1?4:0}),
  fir:r=>fill(r,(x,z)=>{const u=Math.abs(x);if(z>.72)return u<.13?1:0;const k=(z+1)/.58|0,t=(z+1)/.58-k;return u<.12+k*.12+t*(.32+k*.1)?2+k:0}),
  cat:r=>fill(r,(x,z)=>{const u=Math.abs(x);if(((u-.32)/.13)**2+((z-.05)/.16)**2<1)return 1;if(((u-.32)/.2)**2+((z-.05)/.24)**2<1)return 0;if((x/.8)**2+((z-.2)/.72)**2<1)return u<.12&&Math.abs(z-.4)<.08?3:2;return z<-.1&&z>-1&&Math.abs(u-.55)<(z+1)*.36?3:0}),
  hourglass:r=>fill(r,(x,z)=>Math.abs(z)>.88?1:Math.abs(x)<.06+Math.abs(z)*.8?z<0?2:3:0),
  sun:(r,p)=>fill(r,(x,z)=>{const d=Math.hypot(x,z),a=(Math.atan2(z,x)+p.a+9.42)*8/6.283%1;return d<.45?1+(d*5|0)%2:d>.56&&d<1&&Math.abs(a-.5)<.34-d*.2?3:0}),
  house:r=>fill(r,(x,z)=>{const u=Math.abs(x);if(z<-.1)return u<(z+1)*.95?1:0;if(u>.72)return 0;if(u<.17&&z>.35||Math.abs(u-.44)<.14&&Math.abs(z-.2)<.14)return 0;return 2+(z>.45?1:0)}),
  mushroom:r=>fill(r,(x,z)=>{if((x/.95)**2+((z+.1)/.8)**2<1&&z<0){for(const [a,b,c] of [[0,-.55,.17],[-.5,-.28,.13],[.5,-.28,.13]])if(Math.hypot(x-a,z-b)<c)return 2;return 1}return Math.abs(x)<.26+z*.1&&z>.06&&z<.95?3:0}),
  snowflake:(r,p)=>fill(r,(x,z)=>{const d=Math.hypot(x,z);if(d>1)return 0;const a=((Math.atan2(z,x)+p.a+12.566)%1.0472)-.5236,u=d*Math.cos(a),v=Math.abs(d*Math.sin(a));return v<.075?1:v<.32&&(Math.abs(u-.45-v*.6)<.06||Math.abs(u-.7-v*.6)<.055)?2:0}),
  maze:(r,p)=>fill(r,(x,z)=>{const d=Math.hypot(x,z)*(p.n+1),k=d|0,a=Math.atan2(z,x)+k*2.4+p.a;return d<p.n+1&&k&&d-k<.5&&Math.cos(a)<.9?k:0}), // round walls with gaps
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
const NEW=9; // how many worlds start at level 1001
const FIRST=26; // the worlds of the first version; the dealing must stay as it was
// Later additions replace the plan of single levels from 61 on, so all other levels stay as they are.
const later=(n,p)=>{
  if(n>=1000)return;
  if(n>=60&&n%4===1)p.world=FIRST+((n-61)/4|0)%9;
  if(n>=60&&n%4===3){const k=(n-63)/4|0;p.world=FIRST+9+k%9;p.layout=MORE[k%EARLY]}
};
function planAll(){
  plan=[];const seen=new Set(),deal=(len,salt)=>{ // cards dealt from shuffled decks, no card twice in short order
    const out=[];for(let d=0;out.length<COUNT;d++){let a=shuffle(Array.from({length:len},(_,i)=>i),mix(d,salt));const tail=out.slice(-(len>>1));a=[...a.filter(c=>!tail.includes(c)),...a.filter(c=>tail.includes(c))];out.push(...a)}return out};
  const worlds=deal(FIRST,1),lays=deal(LAYOUTS.length,2);
  // from level 1001 on all worlds and layouts there are, the newest ones a little more often
  const all=[...LAYOUTS,...MORE],worlds2=deal(WORLDS.length+NEW,3).map(i=>i<WORLDS.length?i:i-NEW),lays2=deal(all.length,4);
  for(let i=1;i<worlds2.length-1;i++)if(worlds2[i]===worlds2[i-1])[worlds2[i],worlds2[i+1]]=[worlds2[i+1],worlds2[i]];
  const worlds3=deal(WORLDS.length,5),lays3=deal(all.length,6),early={}; // early: what the normal levels up to 20 have shown, for the first challenge levels
  const G=['list','boss','list','list','list','list','boss','list','list','list'],T=['','stacks','lively','night','bombs','','party','stacks','shy','','lively','night','stacks'];
  for(let n=0;n<ALL;n++)for(let k=0;;k++){
    const r=mix(n,100+k),late=n>=1000,p={world:late?worlds2[n-1000]:worlds[n],layout:late?all[lays2[n-1000]]:LAYOUTS[lays[n]],goal:G[(n+(n/10|0)*3)%10],twist:T[(n*3+(n/13|0))%13]};
    if(n>=COUNT){const c=n-COUNT;
      if(c<30){early.w??=shuffle([...new Set(plan.slice(0,20).map(q=>q.world))],mix(1,7));early.l??=shuffle([...new Set(plan.slice(0,20).map(q=>q.layout))],mix(2,7));p.world=early.w[c%early.w.length];p.layout=early.l[c%early.l.length];if(!plan.slice(0,20).some(q=>q.twist===p.twist))p.twist=''}
      else{p.world=worlds3[c];p.layout=all[lays3[c]]}}
    // the first levels introduce one thing at a time
    const first=[['Picnic','scatter','list'],['Kitchen','clusters','boss'],['Beach','rings','list'],['Town','streets','boss'],['Candy land','heart','list'],['Farm','rows','list'],['Space','spiral','list'],['Winter','flower','list']][n];
    if(first){p.world=WORLDS.findIndex(w=>w.id===first[0]);p.layout=first[1];p.goal=first[2];p.twist=''}
    later(n,p);
    const total=9;
    p.n=n<3?4:n<8?5:4+(r()*4|0);p.s=n<8||r()<.6?0:r()*(total-p.n+1)|0;
    // some levels grow in small steps, others in giant leaps; the whole journey stays below 45x
    const top=Math.min(2.7,Math.pow(45,1/(p.n-1)));p.f=n<4?1.9:Math.round((1.5+(top-1.5)*r())*20)/20;
    p.eat=n<4?15:Math.round((112+r()*45+Math.min(n,1000)/25)/p.n);p.fill=.2+r()*.13;p.wide=n<4?16:19+r()*4;p.round=r()<.35?1:r()<.5?.15:.5;p.slim=r()<.3?.72+r()*.2:1;p.drift=r()*.6;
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
  // The goal is a short list of things to find, one kind per size: something small to begin with, something of the biggest size,
  // and a few in between. Kinds that look like another one in the level are only taken when there is nothing else.
  const goal={type:p.goal,list:[]},by=new Map(),here=new Set(p.kinds.flat());for(const o of items)if(!o.boss&&!o.bomb)by.set(o.kind,(by.get(o.kind)||0)+1);
  const twins=k=>LOOKALIKE.filter(l=>l.includes(k)&&l.some(x=>x!==k&&here.has(x))).length,last=N-1,middle=shuffle(Array.from({length:N-3},(_,i)=>i+2),r).filter(k=>k<last);
  const count=n<2?2:n<8?3:3+(r()<.35),low=r()<.5?0:1,sizes=[...new Set(boss?[low,...middle,last]:[last,low,...middle])].slice(0,boss?count-1:count).sort((a,b)=>a-b);
  for(const k of sizes){
    const kind=shuffle(p.kinds[k],r).filter(x=>by.get(KIND[x])&&KIND[x]!==boss?.kind).sort((a,b)=>(twins(a)+(by.get(KIND[a])<3))-(twins(b)+(by.get(KIND[b])<3)))[0];if(!kind)continue;
    const m=by.get(KIND[kind]);goal.list.push({kind:KIND[kind],tier:k,need:Math.min(m,k===last?3+(r()*6|0):5+(r()*8|0),Math.max(2,Math.round(m*(.35+.25*r())))),got:0});
  }
  if(boss)goal.list.push({kind:boss.kind,tier:N,boss:true,need:1,got:0});
  // things that walk or drive
  const share=p.twist==='lively'||p.twist==='shy'?.9:.3,names=p.kinds.flat().filter(k=>MOVERS.has(k)).map(k=>KIND[k]);
  for(const o of items)if(!o.boss&&!o.on&&p.twist!=='stacks'&&names.includes(o.kind)&&r()<share)o.walk=(.5+r()*.7)*(p.twist==='shy'?1.4:1);
  if(p.twist==='bombs')for(let k=1;k<N;k++)for(let i=0,c=0;i<60&&c<4+(Math.min(n,999)/250|0);i++){const [u,v]=spot.scatter(r),q=rad(k)*.85,x=C[k][0]+u*D[k],z=C[k][1]+v*D[k];if(inside(x,z,q)&&Math.hypot(x-start.x,z-start.z)>q*3+3&&free(x,z,q,1.05)){put({x,z,r:q,tier:k,kind:KIND.bomb,yaw:0,bomb:true});c++}}
  const par=PAR[n]||60,slack=n<10?2.6:2.2-.3*Math.min(n,100)/100;
  const hard=rank(n),easy=n>=20&&n%10===0&&n<COUNT;
  return{n,...p,arena,start,items,need,goal,r0:.5,time:TOUGH[n-COUNT]?TOUGH[n-COUNT]:hard&&HARD[n]?limitAt(HARD[n],SHARE[hard]):Math.max(n<10?60:40,Math.ceil(par*slack*(easy?1.25:1)/5)*5+5,SLOW[n]||0),hard,seed:n};
}
// distance to the edge of the ground (a rectangle with round corners), negative inside
export function edge({hw,hh,c},x,z){const a=Math.abs(x)-hw+c,b=Math.abs(z)-hh+c;return Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(Math.max(a,b),0)-c}
