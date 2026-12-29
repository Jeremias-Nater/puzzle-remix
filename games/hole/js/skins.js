// The holes to choose from: ring colour, inner colour, outline, and the stars they cost.
const N=48,ring=f=>new Float32Array(N).map((_,i)=>f(i/N*2*Math.PI)); // angle 0 is right, a quarter turn is towards the player
const polar=pts=>ring(a=>{ // outline through points, measured from the middle
  const dx=Math.cos(a),dy=Math.sin(a);let best=.5;
  pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length],ex=q[0]-p[0],ey=q[1]-p[1],d=dx*ey-dy*ex;if(Math.abs(d)<1e-9)return;const t=(p[0]*ey-p[1]*ex)/d,u=(p[0]*dy-p[1]*dx)/d;if(t>0&&u>=-1e-6&&u<=1.000001)best=Math.max(best,t)});return best});
const heart=polar(Array.from({length:60},(_,i)=>{const t=i/60*2*Math.PI;return[Math.sin(t)**3*1.13,-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/16*1.13+.06]}));
export const SHAPES={
  circle:ring(()=>1),heart,flower:ring(a=>1+.13*Math.cos(6*a)),
  star:ring(a=>{const k=Math.abs(((a+Math.PI/2)/(2*Math.PI)*5%1+1)%1-.5)*2;return .82+.36*k**1.6}),
  cat:ring(a=>{const e=c=>Math.max(0,1-Math.abs(Math.atan2(Math.sin(a-c),Math.cos(a-c)))/.33);return 1+.42*Math.max(e(-2.2),e(-.94))}),
  clover:ring(a=>.9+.22*Math.abs(Math.cos(2*a))),square:ring(a=>.96/(Math.abs(Math.cos(a))**5+Math.abs(Math.sin(a))**5)**.2),
  gear:ring(a=>1+.09*Math.tanh(4*Math.cos(10*a))),
};
// nowhere much narrower than a circle: what falls in needs the room
for(const s of Object.values(SHAPES))s.forEach((v,i)=>{if(v<1)s[i]=1-(1-v)*.8});
export const SKINS=[
  {ring:'#ffd23f',inside:'#8c5cf2',shape:'circle',stars:0},{ring:'#4db2ff',inside:'#2a6fd6',shape:'circle',stars:5},{ring:'#ff86c8',inside:'#e0408f',shape:'heart',stars:12},
  {ring:'#7bd84f',inside:'#2f9e54',shape:'clover',stars:25},{ring:'#ff9f43',inside:'#d94f2a',shape:'cat',stars:45},{ring:'#ffffff',inside:'#6f86ad',shape:'square',stars:70},
  {ring:'#ffe066',inside:'#e59a12',shape:'star',stars:100},{ring:'#ff8fd8',inside:'#a04bd6',shape:'flower',stars:150},{ring:'#aab4c3',inside:'#4a5164',shape:'gear',stars:220},
  {ring:'#ff5a5f',inside:'#ff7a29',shape:'circle',stars:320},{ring:'#2fd0b5',inside:'#117a8c',shape:'flower',stars:450},{ring:'#9be4ff',inside:'#3f9fe0',shape:'star',stars:650},
  {ring:'#ff4d6d',inside:'#c01f3f',shape:'heart',stars:900},{ring:'#2b2536',inside:'#ffc933',shape:'cat',stars:1200},{ring:'#ffffff',inside:'#c08bff',shape:'circle',rainbow:1,stars:1600},{ring:'#ffffff',inside:'#ff86c8',shape:'heart',rainbow:1,stars:2200},
];
export function picture(s){ // the same hole as a small drawing
  const p=Array.from(SHAPES[s.shape],(r,i)=>{const a=i/N*2*Math.PI;return[Math.cos(a)*r,Math.sin(a)*r]}),d=k=>'M'+p.map(([x,y])=>(x*k).toFixed(1)+' '+(y*k).toFixed(1)).join('L')+'Z',id='g'+SKINS.indexOf(s);
  return`<svg viewBox="-50 -50 100 100" style="stroke:none"><defs><linearGradient id="${id}" x2="1" y2="1">${(s.rainbow?['#ff6b6b','#ffd23f','#7bd84f','#4db2ff','#c08bff']:[s.ring]).map((c,i,a)=>`<stop offset="${a.length>1?i/(a.length-1):0}" stop-color="${c}"/>`).join('')}</linearGradient></defs><path d="${d(38)}" fill="url(#${id})"/><path d="${d(33)}" fill="${s.inside}"/><path d="${d(27)}" transform="translate(0 4)" fill="#0b0616"/></svg>`;
}
