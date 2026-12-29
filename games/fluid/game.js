// Fluid Sort: tap a tube, tap another one, until every tube holds one colour. From the Fluid Sort project.
import {play,now,tone,buzz,calm} from './kit.js';
import {COUNT,CHALLENGE,CAP,parse,isDone,amount,move,solved,solve,deadEnd,hard} from './rules.js';

// the first eight are the easiest to tell apart; small levels only use those
const COLORS=['#ff7fbf','#3fa9ff','#ffdf3d','#23a455','#9a55f5','#ff8a1f','#f4efe6','#e5303c','#2be0c8','#2f49d1','#a8632f','#b9e84a'];
const INK='#241335',GOLD='#ffd23f';
const ICON = {
  undo: '<svg viewBox="0 0 40 40"><path d="M14 8L5 17l9 9M6 17h17a10 10 0 0 1 0 19h-6" fill="none" stroke="#ffd23f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" transform="translate(1 -2)"/></svg>',
  hint: '<svg viewBox="0 0 40 40"><path d="M20 3a12 12 0 0 0-7 21.700c1.500 1.200 2 2.300 2 4.300h10c0-2 .5-3.100 2-4.300A12 12 0 0 0 20 3z" fill="#ffd23f"/><path d="M15.500 33h9M17.500 37h5" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>',
  tube: '<svg viewBox="0 0 40 40"><path d="M12 5v23a8 8 0 0 0 16 0V5" fill="#ffffff30" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/><path d="M14 20h12v8a6 6 0 0 1-12 0z" fill="#ff7fbf"/><path d="M32 6v10M27 11h10" stroke="#ffd23f" stroke-width="4" stroke-linecap="round"/></svg>',
};
const kit=play({
  id:'fluid',name:{en:'Fluid Sort',de:'Fluid Sort'},levels:COUNT,challenge:CHALLENGE,start,resize,hard,
  powers:[
    {id:'undo',name:{en:'Undo',de:'Zurück'},icon:ICON.undo,price:5},
    {id:'hint',name:{en:'Show the next moves',de:'Nächste Züge zeigen'},icon:ICON.hint,price:15},
    {id:'tube',name:{en:'Extra tube',de:'Extra Glas'},icon:ICON.tube,price:40},
  ],
  power(id){ // false: nothing happened, so it costs nothing
    if(!tubes.length||wonAt)return false;
    if(id==='undo')return undo();
    if(id==='tube')return addTube();
    if(tip)return false; // it still shows
    guided=GUIDED;guide();if(!tip){guided=0;kit.hint(STUCK);return false}
    settleAll();if(sel>=0)select(-1);keep();dirty();return true;
  },
});
// one shown move hardly helps (measured with player.mjs: hard levels are won 3 points more often), five do (14 points)
const GUIDED=5;let guided=0; // how many moves are still to be shown
function guide(){tip=null;if(guided&&!solved(tubes))tip=solve(tubes,20000)?.[0]||null}
const STUCK={en:'No way on from here. Undo, take an extra tube or start again.',de:'Hier geht es nicht weiter. Geh zurück, nimm ein Extra-Glas oder fang neu an.'};

/* ---------- the level ---------- */
const sets={};
function levelText(l,file){ // all levels of a set are one small file
  if(!sets[file]){sets[file]=fetch(file).then(r=>{if(!r.ok)throw Error(r.status);return r.text()}).then(x=>x.trim().split('\n'));sets[file].catch(()=>{delete sets[file]})}
  return sets[file].then(a=>a[l]);
}
let extra=false; // a challenge level
let lv=0,par=0,first=0,tubes=[],log=[],sel=-1,tip=null,wonAt=0,round=0,stuck=false; // log: [from, to, how much]
let pours=[],looks=[],sparks=[]; // what is moving; looks: one per tube
let shift=0,palette=8;
const paint=c=>COLORS[(c.charCodeAt(0)-97+shift)%palette]; // other colours in every level
const look=()=>({y:0,t:0,from:0,happy:-1e9,cork:-1e9,no:-1e9,wave:-1e9});
async function start(l,challenge){
  const own=++round;let text;tubes=[];wonAt=0;
  for(;;){
    try{text=await levelText(l,challenge?'challenge.txt':'levels.txt');break}catch(e){kit.hint({en:'Waiting for the internet …',de:'Warte auf Internet …'});await new Promise(r=>setTimeout(r,2000))}
    if(own!==round)return;
  }
  if(own!==round)return;
  lv=l;extra=!!challenge;const d=parse(text);tubes=d.tubes;par=d.par;first=tubes.length;shift=l;palette=Math.max(8,tubes.filter(t=>t).length);
  log=[];sel=-1;tip=null;guided=0;stuck=false;pours=[];sparks=[];looks=tubes.map(look);
  if(fresh)resume(l);else keep();
  fresh=false;help();layout();dirty();
}
// the open level survives closing the app: phones often close it while it is in the background
let fresh=true; // only the first level after opening goes on; every later start is a new try
const KEY=()=>'game-fluid-open'+(extra?'-challenge':'');
function keep(){try{localStorage.setItem(KEY(),JSON.stringify({l:lv,extra:tubes.length-first,guided,log:wonAt?[]:log}))}catch(e){}}
function resume(l){
  let s=null;try{s=JSON.parse(localStorage.getItem(KEY()))}catch(e){}
  if(!s||s.l!==l||!Array.isArray(s.log))return;
  for(let i=0;i<Math.min(2,s.extra|0);i++){tubes=[...tubes,''];looks.push(look())}
  for(const [a,b,n] of s.log){if(!(tubes[a]&&tubes[b]!==undefined&&a!==b&&amount(tubes[a],tubes[b])===n))break;const next=move(tubes,a,b,n);if(solved(next))break;tubes=next;log.push([a,b,n])}
  guided=Math.max(0,Math.min(GUIDED,s.guided|0));guide();
}
function help(){
  const was=stuck;stuck=!wonAt&&deadEnd(tubes);
  if(stuck)kit.hint(STUCK);
  else if(lv===0&&!extra)kit.hint(wonAt?'':log.length?{en:'Fill each tube with a single colour.',de:'Fülle jedes Glas mit nur einer Farbe.'}:sel<0?{en:'Tap a tube.',de:'Tippe auf ein Glas.'}:{en:'Now tap where to pour it.',de:'Tippe jetzt auf das Ziel.'});
  else kit.hint(lv===1&&!extra&&!wonAt?{en:'You can pour onto the same colour or into an empty tube.',de:'Du kannst auf die gleiche Farbe oder in ein leeres Glas giessen.'}:'');
  if(was!==stuck)layout(); // the hint takes room
}
// the game itself never waits for the pictures: a tap counts at once, and an animation it touches jumps to its end
function select(i){
  if(sel>=0)lift(sel,0);
  sel=i;if(i>=0){settle(i);lift(i,1)}
}
function lift(i,y){const o=looks[i];o.from=liftNow(i);o.y=y;o.t=now()}
function tap(i){
  if(!kit.playing||wonAt)return;
  const a=tubes[i];
  if(sel===i){select(-1);sfx('down')}
  else if(sel<0||!amount(tubes[sel],a)){
    if(a.length&&!isDone(a)){const other=sel>=0;select(i);sfx(other?'swap':'up');buzz(6)}
    else{looks[i].no=now();if(sel>=0)select(-1);sfx('no')}
  }else{
    const from=sel,n=amount(tubes[from],a),q=now();
    settle(from);settle(i);
    const p={a:from,b:i,n,col:tubes[from].slice(-1),t0:q,before:tubes[from],target:a,y:liftNow(from)};
    sel=-1;looks[from].y=0;looks[from].from=0;
    tubes=move(tubes,from,i,n);log.push([from,i,n]);
    if(tip&&tip[0]===from&&tip[1]===i)guided--; // another move uses none up
    guide();keep();
    looks[i].happy=q;
    if(!calm)pours.push(p);
    if(isDone(tubes[i])){
      sfx('full');buzz([12,40,22]);looks[i].cork=q+(calm?0:pourTime(p)-RETURN);p.full=true;
      if(calm)burst(i);
    }else{sfx('pour');buzz(10)}
    if(solved(tubes)){wonAt=q+(calm?0:pourTime(p));finish()}
  }
  help();dirty();
}
function settleAll(){for(let i=0;i<tubes.length;i++)settle(i)}
function undo(){
  if(!log.length)return false;
  settleAll();if(sel>=0)select(-1);
  const [a,b,n]=log.pop();tubes=move(tubes,b,a,n);guide();looks[a].wave=looks[b].wave=now();looks[b].cork=-1e9;
  keep();sfx('down');help();dirty();return true;
}
function addTube(){
  if(tubes.length>=first+2){kit.hint({en:'There are only two extra tubes per level.',de:'Mehr als zwei Extra-Gläser gibt es nicht.'},2600);return false}
  settleAll();tubes=[...tubes,''];looks.push(look());guide();keep();help();layout();dirty();return true;
}
function finish(){
  const own=round,steps=log.length,stars=steps<=par+2?3:steps<=par*1.35+3?2:1;
  setTimeout(()=>{if(own===round)kit.win(stars)},Math.max(0,wonAt-now()-RETURN));
}

/* ---------- where the tubes stand ---------- */
let g=null,W=0,H=0;
// sizes in tube widths: a unit of liquid is UNIT high, a tube TALL
const UNIT=.9,TALL=CAP*UNIT+.5,GAP=.42,HEAD=1;
let size=40,spots=[]; // px per tube width; middle of each tube's mouth
function resize(){g=kit.fit2d();W=innerWidth;H=innerHeight;layout();dirty()}
function layout(){
  if(!g||!tubes.length)return;
  const {x,y,w,h}=kit.area(),n=tubes.length;let rows=1;size=0;
  for(let r=1;r<=4;r++){const c=Math.ceil(n/r),s=Math.min(w/(c+(c-1)*GAP+.3),h/(r*(TALL+HEAD)),Math.max(66,Math.min(W,H)*.11));if(s>size+.5){size=s;rows=r}}
  spots=[];
  const pitch=Math.min(h/rows,size*(TALL+HEAD)*1.18),y0=y+(h-pitch*rows)/2+(pitch-size*TALL)-size*.1;
  for(let r=0;r<rows;r++){
    const c=Math.floor(n/rows)+(r<n%rows?1:0),step=size*Math.min(1+GAP*2.2,(w/size-1.3)/Math.max(1,c-1));
    for(let k=0;k<c;k++)spots.push([x+w/2+(k-(c-1)/2)*step,y0+r*pitch]);
  }
}
kit.canvas.addEventListener('pointerdown',e=>{
  if(e.button||!kit.playing||!tubes.length)return;
  const x=e.clientX,y=e.clientY;let b=-1,bd=1e9;
  spots.forEach(([sx,sy],i)=>{const dx=Math.max(0,Math.abs(x-sx)-size/2),dy=Math.max(0,sy-y,y-sy-size*TALL),d=Math.hypot(dx,dy*.8);if(d<bd){bd=d;b=i}});
  if(bd<Math.max(16,size*.5))tap(b);else if(sel>=0){select(-1);help();dirty()}
});

/* ---------- pouring ---------- */
const TRAVEL=170,PER_UNIT=130,RETURN=190;
const pourTime=p=>TRAVEL+60+p.n*PER_UNIT+RETURN;
function settle(i){pours=pours.filter(p=>{if(p.a!==i&&p.b!==i)return true;if(p.full){looks[p.b].cork=Math.min(looks[p.b].cork,now());burst(p.b)}return false})}
const ease=k=>k<0?0:k>1?1:k*k*(3-2*k);
const liftNow=i=>{const o=looks[i],k=Math.min(1,(now()-o.t)/110);return calm?o.y:o.from+(o.y-o.from)*(1-(1-k)**3)};
// tan of the angle at which a tube with v units is just about to spill
function spill(v){const full=TALL*.97,a=v*UNIT;return a>=full/2?2*(full-a):full*full/(2*Math.max(a,.012))}
function burst(i){
  const [x,y]=spots[i],q=now();if(calm)return;
  for(let k=0;k<14;k++){const a=-Math.PI*(.08+.84*Math.random()),v=size*(2.5+Math.random()*4);sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:q,r:size*(.05+Math.random()*.07),c:paint(tubes[i][0])})}
}

/* ---------- drawing (units: a tube is 1 wide, its mouth in the middle of the top edge is 0,0) ---------- */
const GLASS=new Path2D(),INNER=new Path2D();
GLASS.moveTo(-.5,0);GLASS.lineTo(-.5,TALL-.5);GLASS.arc(0,TALL-.5,.5,Math.PI,0,true);GLASS.lineTo(.5,0);
INNER.moveTo(-.44,0);INNER.lineTo(-.44,TALL-.5);INNER.arc(0,TALL-.5,.44,Math.PI,0,true);INNER.lineTo(.44,0);INNER.closePath();
// layers: [colour, units] from bottom to top. o.tan: slope of the liquid (0 upright), o.dir: 1 pours to the right, o.wave: height of a ripple
function drawTube(c,layers,o={}){
  const {tan=0,dir=1,wave=0,phase=0,face=0,glow='',cork=0}=o;
  c.fillStyle='rgba(255,255,255,.055)';c.fill(GLASS);
  c.save();c.clip(INNER);
  const levels=[];let v=0;for(const [col,n] of layers){v+=n;levels.push([col,v])}
  const base=TALL-.06; // the floor
  for(let i=levels.length-1;i>=0;i--){
    const a=levels[i][1]*UNIT,top=i===levels.length-1;if(a<=.001)continue;
    // the line that has this much liquid below it, for the current slope
    const off=a>=tan/2?a-tan/2:Math.sqrt(2*tan*a)-tan,y0=base-off,y1=y0-tan; // at the far wall, at the wall it pours over
    const w=top?wave:wave*.35;
    c.fillStyle=paint(levels[i][0]);c.beginPath();c.moveTo(-.5*dir,y0);
    if(w)c.bezierCurveTo(-.17*dir,y0-tan/3+w*Math.sin(phase),.17*dir,y0-tan*2/3-w*Math.sin(phase),.5*dir,y1);else c.lineTo(.5*dir,y1);
    c.lineTo(.5*dir,TALL+9);c.lineTo(-.5*dir,TALL+9);c.fill();
    if(top&&!tan){c.fillStyle='rgba(255,255,255,.34)';c.fillRect(-.5,y0,1,.07)}
  }
  c.restore();
  // glass
  c.fillStyle='rgba(255,255,255,.2)';c.beginPath();c.roundRect(-.33,.42,.1,TALL-1.25,.05);c.fill();
  c.strokeStyle=glow||'#a793bd';c.lineWidth=.075;c.lineJoin=c.lineCap='round';c.stroke(GLASS);
  if(face&&v>.75)drawFace(c,o.fy??base-v*UNIT+.46,face);
  if(cork>0){
    const y=-(1-cork)*1.1;c.globalAlpha*=Math.min(1,cork*3);
    c.fillStyle='#d9a066';c.beginPath();c.roundRect(-.36,y-.3,.72,.56,.1);c.fill();
    c.fillStyle='#b87d45';for(const [x,z] of [[-.16,-.12],[.12,-.02],[-.05,.1]]){c.beginPath();c.arc(x,y+z,.04,0,7);c.fill()}
    c.globalAlpha/=Math.min(1,cork*3);
  }
  c.strokeStyle=glow||'#c9b8dc';c.lineWidth=.13;c.beginPath();c.moveTo(-.56,0);c.lineTo(.56,0);c.stroke();
}
function drawFace(c,y,mood){ // mood 1: looking, 2: happy
  c.strokeStyle=c.fillStyle=INK;c.lineWidth=.07;c.lineCap='round';
  if(mood===1){c.beginPath();c.arc(-.18,y-.03,.075,0,7);c.arc(.18,y-.03,.075,0,7);c.fill();c.beginPath();c.moveTo(-.06,y+.13);c.quadraticCurveTo(0,y+.18,.06,y+.13);c.stroke()}
  else{
    c.beginPath();for(const x of [-.19,.19]){c.moveTo(x-.1,y+.02);c.quadraticCurveTo(x,y-.16,x+.1,y+.02)}c.stroke();
    c.beginPath();c.moveTo(-.1,y+.08);c.quadraticCurveTo(0,y+.3,.1,y+.08);c.closePath();c.fill();
  }
}
const layersOf=a=>[...a].map(c=>[c,1]);
// shows where to pour from (up) and where to (down)
function arrow(x,y,dir){
  g.strokeStyle=GOLD;g.lineWidth=size*.15;g.lineCap=g.lineJoin='round';g.beginPath();const u=size*dir;
  g.moveTo(x,y-u*.28);g.lineTo(x,y+u*.25);g.moveTo(x-size*.22,y+u*.03);g.lineTo(x,y+u*.25);g.lineTo(x+size*.22,y+u*.03);g.stroke();
}
let queued=false;
const dirty=()=>{if(!queued){queued=true;requestAnimationFrame(frame)}}; // draws only when something changed: saves battery
function frame(){
  queued=false;const n=now();let more=false;
  if(!g)return;g.clearRect(0,0,W,H);if(!tubes.length)return;
  for(const p of pours)if(n-p.t0>=pourTime(p)){p.over=true;looks[p.a].wave=n;if(p.full)burst(p.b)}
  pours=pours.filter(p=>!p.over);
  const air=new Map(pours.map(p=>[p.a,p])),into=new Map(pours.map(p=>[p.b,p]));
  const poured=p=>Math.max(0,Math.min(1,(n-p.t0-TRAVEL)/(60+p.n*PER_UNIT)));
  const put=(x,y,a=0)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(size,size)};
  tubes.forEach((a,i)=>{
    if(air.has(i))return;
    const o=looks[i],p=into.get(i);let [x,y]=spots[i],layers,wave=0;
    if(p){const f=poured(p);layers=[...layersOf(p.target),[p.col,p.n*f]];wave=f>0?.09:0;more=true;if(f>0)o.wave=n}
    else layers=layersOf(a);
    const dw=n-o.wave;if(!p&&dw<700&&!calm){wave=.09*(1-dw/700)**2;more=true}
    const up=liftNow(i);if(n-o.t<120)more=true;y-=up*size*.5;
    const no=n-o.no;if(no<260&&!calm){x+=Math.sin(no/22)*size*.09*(1-no/260);more=true}
    if(wonAt&&!calm){const d=n-wonAt-i*45;if(d>0&&d<420)y-=Math.sin(d/420*Math.PI)*size*.55;if(d<420)more=true} // all sorted: the tubes hop one after the other
    const full=isDone(a),ck=n-o.cork;let cork=0,face=0,fy;
    if(full){cork=o.cork<0?1:ck<0?0:calm?1:Math.min(1,ck/170);if(cork<1)more=true}
    if(full&&(!p||n-o.happy>0)){face=2;fy=p?undefined:TALL-.06-CAP*UNIT+.75}
    else if(sel===i)face=1;
    else if(n-o.happy<1300){face=2;more=true}
    put(x,y);drawTube(g,layers,{wave,phase:n/70,face,fy,glow:tip&&tip.includes(i)?GOLD:sel===i?'#fff':'',cork});g.restore();
    if(tip&&tip.includes(i)&&sel!==i){arrow(x,y-size*.75+(calm?0:Math.sin(n/140)*size*.1),tip[0]===i?-1:1);more=!calm||more}
  });
  for(const p of pours){
    const dt=n-p.t0,f=poured(p),[sx,sy]=spots[p.a],[tx,ty]=spots[p.b],k=ease(dt/TRAVEL),back=ease((dt-(pourTime(p)-RETURN))/RETURN),dir=tx>W/2?1:-1;
    const held=p.before.length-p.n*f,tan=spill(held)*(back?1-back:1),ang=Math.atan(tan)*k;
    // the edge it pours over ends up just above the middle of the other tube's mouth
    const c=Math.cos(ang),s=Math.sin(ang),ex=tx-dir*size*.1,ey=ty-size*.42,mx=ex-dir*c*.5*size,my=ey-s*.5*size,far=Math.min(k,1-back);
    const x=sx+(mx-sx)*far,y=sy-p.y*size*.5*(1-k)+(my-sy)*far;
    const keep=p.before.slice(0,p.before.length-p.n),layers=[...layersOf(keep),[p.col,p.n*(1-f)]];
    if(f>0&&f<1){
      const lvl=ty+(TALL-.06-(p.target.length+p.n*f)*UNIT)*size;
      g.fillStyle=paint(p.col);g.beginPath();g.roundRect(tx-size*.09,ey-size*.03,size*.18,lvl-ey+size*.1,size*.08);g.fill();
    }
    put(x,y,ang*dir);drawTube(g,layers,{tan:Math.tan(ang),dir,face:f<1&&k<.4?1:0,glow:f<1?'#fff':''});g.restore();more=true;
  }
  sparks=sparks.filter(s=>n-s.t<650);
  for(const s of sparks){const d=(n-s.t)/1000,k=1-d/.65;g.fillStyle=s.c;g.beginPath();g.arc(s.x+s.vx*d,s.y+s.vy*d+size*9*d*d,s.r*(.3+k),0,7);g.fill();more=true}
  if(more)dirty();
}

/* ---------- sound ---------- */
let combo=0,comboT=0;
function sfx(k){
  const n=now();
  if(k==='pour'||k==='full'){ // quick pours climb a scale
    combo=n-comboT<4000?Math.min(combo+1,12):0;comboT=n;const f=330*Math.pow(2,[0,2,4,7,9,12,14,16,19,21,24,26,28][combo]/12);
    tone(f,f*1.5,0,.16,.16);
    for(let i=0;i<4;i++)tone(300+i*70,480+i*90,.17+i*.06,.05,.05); // glug
    if(k==='full')[659,880,1175].forEach((x,i)=>tone(x,x,.1+i*.07,.22,.12,'triangle'));
  }
  else if(k==='up'||k==='swap')tone(420,620,0,.08,.12);
  else if(k==='down')tone(520,360,0,.09,.1);
  else tone(170,120,0,.12,.16,'triangle');
}
self.test={spot:i=>[spots[i][0],spots[i][1]+size*2]}; // for test.mjs
