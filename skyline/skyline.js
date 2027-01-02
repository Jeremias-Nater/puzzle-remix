// The skyline: round towers with one room for every level won, the people in them, and the way from one level to the next.
// The menu (remix.js) knows only what createSkyline() returns, listed at the end. Rules are in rules.js, shapes and colours in rooms.js.
// While a level is played nothing here runs: stop() ends the drawing.
import * as THREE from './three.js';
import {UnrealBloomPass} from './three.js';
import {soft,far as corners} from './corner.js';
import {PER,second,RING,levels,shops,opens,people,rank,shopName,sunTimes} from './rules.js';
import {rnd,FH,STEP,R,RISE,HT,BASE,wide,LOOK,paint,at,sph,cyl,tor,rbox,sector,G,CAP,CAST,roofOf,FINE,PARTS as MADE,ROOM,CONFETTI,KINDS,ALIAS,RUN,addRoom,arcade,TOOLS,figures,WEAR,BROLLY,AWN,SIGNS,PICS,SECOND,ALIVE,colourOf} from './rooms.js';
import {PARTS,ARM,person} from './people.js';
import {night as topNight} from './tops.js';
import {makeTop} from './machines.js';
import {SQUARE,CRANE,FLAGS,TREE} from './square.js';

// canvas; hands: the element that is touched to turn the towers; games: [{id, name, color, room, path}]; sound() and vib(): switched on?
// on: {say(text), people(n), coin(x, y, value, i), night(yes), rank(name, people): a new rank}. Texts are {en, de}
export async function createSkyline({canvas,hands,games,sound,vib,on}){
// "Reduce motion" only takes away confetti, the thud and the turn around the tower; the rest shows what happens and always plays
const quiet=matchMedia('(prefers-reduced-motion:reduce)').matches,still=false;
let ren;try{ren=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}catch(e){return null}
// every game's room: one drawn in rooms.js, one the game brings itself, or the arcade machine
const kinds=new Map(),names=[],kindOf=id=>{if(!kinds.has(id)){const g=games.find(g=>g.id===id),k=addRoom(arcade(g?.color||'#8f7ab8'));kinds.set(id,k);names[k]=g?.name||{en:id,de:id}}return kinds.get(id)};
await Promise.all(games.map(async g=>{let k=KINDS.indexOf(g.room||ALIAS[g.id]||g.id);if(k<0&&/\.js$/.test(g.room||''))try{const f=(await import(new URL(g.path+'/'+g.room,document.baseURI).href)).default;k=addRoom(f(TOOLS),()=>f(FINE))}catch(e){k=-1}if(k<0||[...kinds.values()].includes(k))k=addRoom(arcade(g.color));kinds.set(g.id,k);names[k]=g.name}));
let lvl=[],seq=[],won=0; // the rooms as numbers of their kind; one more than won while a block waits in the air
let look='clay',L=LOOK.clay,nf=0,pads=[150,170];
/* ---- stage ---- */
ren.debug.checkShaderErrors=!!navigator.webdriver; // asking for errors makes the page wait for every single shader; the tests do it
ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.shadowMap.autoUpdate=false;ren.toneMapping=THREE.NeutralToneMapping;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,.5,400),sun=new THREE.DirectionalLight(),hemi=new THREE.HemisphereLight();
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.radius=5;sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;scene.add(sun,sun.target,hemi);scene.fog=new THREE.Fog('#fff',60,190);
let light=false;
// one material pair per tower; the landing wave runs down through the tower in the shader
const make=fig=>{const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8});m.userData={wt:{value:9},wy:{value:0},amp:{value:.1},gum:{value:0},glow:{value:0},pulse:{value:0},gold:{value:0}};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,m.userData);
 s.vertexShader='uniform float wt,wy,amp;varying float vW;\n'+s.vertexShader.replace('#include <project_vertex>',`vec4 q=vec4(transformed,1.);
#ifdef USE_INSTANCING
q=instanceMatrix*q;
#endif
float wd=max(0.,wy-q.y),wf=wt*17.;vW=exp(-(wd-wf)*(wd-wf)*.45)*exp(-wf*.085);q.xz*=1.+vW*amp;q.y-=vW*amp*.5;
float wo=amp*exp(-wt*3.6)*sin(wt*21.)*exp(-wd*.18);q.x+=wo*.9;
vec4 mvPosition=modelViewMatrix*q;gl_Position=projectionMatrix*mvPosition;`);
 s.fragmentShader='uniform float gum,glow,pulse,gold;varying float vW;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`float rim=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),2.);
totalEmissiveRadiance+=diffuseColor.rgb*(gum*(.04+rim*.9)+glow+vW*pulse)+vec3(1.,.62,.12)*vW*gold;`)};return soft(m)};
// the pictures of the levels: all in one texture of 32 by 32 fields with 32 by 32 pixels. A room's instance colour says which field, how many
// pixels wide, and how much of it is there already (0 to 1)
const picC=document.createElement('canvas');picC.width=picC.height=1024;const picT=new THREE.CanvasTexture(picC);picT.flipY=false;picT.colorSpace=THREE.SRGBColorSpace;picT.magFilter=1003;picT.anisotropy=4;
const albums={};let fields=0,show=1;const pic=(k,last)=>{const t=tones(k);if(t)return{tones:t};const A=albums[seq[k]];if(!A)return null;const s=A.at[lvl[k]]??=hang(seq[k],lvl[k]);return s?new THREE.Color(s[0],s[1],last?show:1):null};
// the brightest colours of the picture that was won, if k is the second room of that win and its game has something to show there; otherwise null
const toned={},tones=k=>{const a=seq[k],l=lvl[k];if(!SECOND[a]||!second(seq,lvl,k))return null;const p=albums[a]?.lists[1];if(!p?.length)return PLAIN;return(toned[a]??={})[l]??=(({cells,colors})=>{const n={},h={};for(const x of cells)if(colors[x])n[x]=(n[x]||0)+1;
 const good=Object.keys(n).filter(x=>{const v=parseInt(colors[x].slice(1),16),lum=((v>>16)*.3+(v>>8&255)*.59+(v&255)*.11)/255;h[x]=(Math.max(v>>16,v>>8&255,v&255)-Math.min(v>>16,v>>8&255,v&255))/255*(.35+lum);return lum>.19&&n[x]>=8}).sort((x,y)=>h[y]-h[x]).map(x=>colors[x]);return good.length?good:PLAIN})(p[(-1-l)%p.length])},PLAIN=['#ff5fae','#58c7f7','#6fd35a'];
// albums: per kind the lists of its normal and its challenge levels, and the fields of the pictures that hang somewhere. Levels of a challenge are -1, -2 ...
const album=async(a,tough)=>{const A=albums[a]??={lists:[],at:{}},i=tough?1:0;if(!PICS[a]||A.lists[i])return;A.lists[i]=[];try{A.lists[i]=await PICS[a](!!tough);for(const T of towers)refresh(T)}catch(e){delete A.lists[i]}};
const hang=(a,level)=>{const tough=level<0,list=albums[a].lists[tough?1:0];if(!list?.length||fields>1023)return null;const{w,cells,colors}=list[(tough?-1-level:level)%list.length],h=cells.length/w,n=Math.max(w,h),f=fields++,D=new ImageData(w,h),c=new THREE.Color(),rgb={};for(let i=0;i<cells.length;i++)if(colors[cells[i]]){const v=rgb[cells[i]]??=c.set(colors[cells[i]]).getHex();D.data.set([v>>16,v>>8&255,v&255,255],i*4)}
 picC.getContext('2d').putImageData(D,f%32*32+(n-w>>1),(f>>5)*32+(n-h>>1));picT.needsUpdate=true;return[f,n]};
const hangAll=()=>new Set(seq.map((a,k)=>lvl[k]<0?-1-a:a)).forEach(a=>a<0?album(-1-a,true):album(a));
const framed=mf=>{const m=make();m.userData={...mf.userData,gum:{value:0},glow:{value:.3}};m.roughness=.45;const was=m.onBeforeCompile;m.onBeforeCompile=s=>{was(s);s.uniforms.pics={value:picT};
 s.vertexShader='varying vec3 vP;varying vec2 vU;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=instanceColor;vU=vec2(uv.x,1.-uv.y);');
 s.fragmentShader='uniform sampler2D pics;varying vec3 vP;varying vec2 vU;\n'+s.fragmentShader.replace('#include <color_fragment>',`float field=floor(vP.r+.5);vec2 at=vU*floor(vP.g+.5),rest=fract(at),wide=fwidth(at);vec4 dot4=texture2D(pics,(vec2(mod(field,32.),floor(field/32.))*32.+at)/1024.);
float edge=min(min(rest.x,1.-rest.x),min(rest.y,1.-rest.y)),near=clamp(1.6-max(wide.x,wide.y)*3.,0.,1.);
dot4.a*=step(fract(sin(dot(floor(at),vec2(12.99,78.23)))*4375.85),vP.b-.0001);
diffuseColor.rgb=mix(vec3(.012,.008,.03),dot4.rgb*mix(1.,.5+.6*smoothstep(0.,.2,edge),near),dot4.a);`).replace('+vec3(1.,.62,.12)*vW*gold;','+vec3(1.,.62,.12)*vW*gold;diffuseColor.rgb*=.3;')};m.customProgramCacheKey=()=>'pic';return m};
const ramp=(()=>{const g=sector(1.05,R,Math.PI*.9997,1,0,72),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getX(i),p.getZ(i)),y=p.getY(i)-a/STEP*RISE;p.setY(i,y>.5?Math.max(.002,((a+Math.PI)/STEP-.5)*RISE):0)}g.computeVertexNormals();return g.rotateY(Math.PI-STEP/2)})();
// what closes the last turn below the roof: it starts at the ceilings of the rooms, so nothing of it stands in a room
const wedge=(()=>{const g=sector(1.05,R+.05,Math.PI*.9997,1,0,72),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getX(i),p.getZ(i)),y=p.getY(i)-a/STEP*RISE;p.setY(i,y>.5?.12:Math.min(.118,(.5-(Math.PI-a)/STEP)*RISE+.01))}const N=g.attributes.normal;for(let i=0;i<p.count;i+=3){let o=1;for(let j=i;j<i+3;j++)if(Math.hypot(p.getX(j),p.getZ(j))<R)o=0;if(o)for(let j=i;j<i+3;j++){const l=Math.hypot(p.getX(j),p.getZ(j));N.setXYZ(j,p.getX(j)/l,0,p.getZ(j)/l)}}return g.rotateY((PER-.5)*STEP-Math.PI)})();
const FRONT=(PER-1)*STEP-.12; // the figure on the roof looks the way of the last room, and turns with the tower
const stoneM=soft(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8})),glassM=new THREE.MeshBasicMaterial({vertexColors:true}),poolM=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:2,fog:false}),squareM={stone:stoneM,glass:glassM,pools:poolM};
const towers=[],spare=new THREE.Matrix4(),C=new THREE.Color();
const spot=t=>[t*7.4,-(t%2)*2.6];
// corners that are the same are kept once: the phone then works out about a quarter as many points
const lean=g=>{if(g.index)return g;const A=Object.values(g.attributes),w=A.map(x=>x.itemSize),n=A[0].count,W=w.reduce((a,b)=>a+b),all=new Int32Array(n*W);let o=0;A.forEach((x,i)=>{for(let v=0;v<n;v++)for(let c=0;c<w[i];c++)all[v*W+o+c]=Math.round(x.array[v*w[i]+c]*8192);o+=w[i]});
 let size=1024;while(size<n*2)size*=2;const table=new Int32Array(size).fill(-1),index=new Uint32Array(n),first=[];for(let v=0;v<n;v++){let h=0;for(let c=0;c<W;c++)h=Math.imul(h^all[v*W+c],16777619)^h>>>15;h=(h^h>>>13)&size-1;for(;;h=h+1&size-1){const k=table[h];if(k<0){table[h]=first.length;index[v]=first.length;first.push(v);break}let c=0;const u=first[k]*W;while(c<W&&all[u+c]===all[v*W+c])c++;if(c===W){index[v]=k;break}}}
 for(const k in g.attributes){const x=g.attributes[k],z=x.itemSize,a=new Float32Array(first.length*z);first.forEach((v,i)=>{for(let c=0;c<z;c++)a[i*z+c]=x.array[v*z+c]});g.setAttribute(k,new THREE.BufferAttribute(a,z))}return g.setIndex(new THREE.BufferAttribute(first.length<65536?new Uint16Array(index):index,1))};
// The same shape for smaller sizes on the screen: the simplifier leaves out corners as long as nothing moves by more than SIZES (a room is .9
// wide). All sizes share their corners, only the list of triangles differs. They are made in small portions while nothing else is to do
const SIZES=[0,.003,.007,.014,.026,.055],sizes=new Map(),wanted=[];let lod=0,simple=null;
const family=g=>{lean(g);let s=sizes.get(g);if(!s){sizes.set(g,s=[g]);wanted.push(g)}return s},fitting=(g,more=0)=>{const s=family(g);return s[Math.min(lod+more,s.length-1)]};
// made by a worker; where there is none, here, a few milliseconds at a time
let maker=null,asked=0;const make5=(g,list)=>{const s=sizes.get(g);for(const idx of list){const h=new THREE.BufferGeometry();for(const k in g.attributes)h.setAttribute(k,g.attributes[k]);h.setIndex(new THREE.BufferAttribute(idx,1));s.push(h)}},task=g=>{const A=g.attributes,c=(!g.userData.plain&&A.pale)||A.color||A.normal;return{index:g.index.array,position:A.position.array,normal:A.normal.array,colour:c.array,items:c.itemSize,sizes:SIZES.slice(1)}};
const alone=()=>{maker?.terminate?.();maker=0;import('./shrink.js').then(async m=>{const{MeshoptSimplifier:S}=await import('./meshopt.js');await S.ready;if(S.supported)simple=t=>m.simpler(S,t)}).catch(()=>{})}; // without it everything stays as fine as it is from near
const shrink=(ms=5)=>{if(!wanted.length)return;if(maker===null)try{maker=new Worker(new URL('./shrink.js',import.meta.url),{type:'module'});maker.onerror=alone;maker.onmessage=({data:{id,list}})=>{if(id<0)return alone();make5(wanted[id],list);if(++asked===wanted.length){wanted.length=asked=0;maker.terminate();maker=null;reshape()}};maker.sent=0}catch{alone()}
 if(maker){while(maker.sent<wanted.length){const id=maker.sent++;maker.postMessage({id,...task(wanted[id])})}return}
 if(!simple)return;const t0=performance.now();do{const g=wanted[0];if(sizes.get(g).length===1)make5(g,simple(task(g)));wanted.shift()}while(wanted.length&&performance.now()-t0<ms);if(!wanted.length)reshape()};
const least=m=>fitting(m.userData.full,Math.max(0,(m.userData.least||0)-lod)),sized3=(m,g=m.geometry,l=0)=>{m.userData.full=g;m.userData.least=l;m.geometry=least(m);return m}; // l: never finer than that size
const reshape=()=>{scene.traverse(m=>{if(m.userData.full)m.geometry=least(m)});rest.ok=false;dirty=true};
// the back walls lie back by their slope: seen from the edge they would shine through what stands before them as thin lines
const Tower=t=>{const g=new THREE.Group(),mb=make(),mf=make(1),mw=make(1),mp=framed(mf),I={},mesh=k=>{const m=new THREE.InstancedMesh(fitting(G[k]),k==='pic'?mp:k==='wall'?mw:/^(frame|post|open)/.test(k)?mb:mf,CAP[k]);m.userData.full=G[k];m.frustumCulled=false;m.castShadow=CAST.test(k);m.receiveShadow=true;m.count=0;m.setColorAt(0,C.set('#fff'));I[k]=m;g.add(m);return m};mw.userData=mf.userData;mw.polygonOffset=true;mw.polygonOffsetFactor=1;for(const k in G)mesh(k);
 const core=new THREE.Mesh(cyl(1,1,1,28).translate(0,.5,0),soft(new THREE.MeshStandardMaterial({roughness:.9}))),base=new THREE.Mesh(sector(.1,1,Math.PI*.9999,1,.1,48),soft(new THREE.MeshStandardMaterial({roughness:.8})));
 const foot=new THREE.Group(),plinth=new THREE.Mesh(SQUARE.trim,soft(new THREE.MeshStandardMaterial({roughness:.8}))),crane=sized3(new THREE.Mesh(CRANE,stoneM));for(const k in squareM)foot.add(sized3(new THREE.Mesh(SQUARE[k],squareM[k])));foot.add(plinth);foot.children[0].castShadow=foot.children[0].receiveShadow=crane.castShadow=true;
 const roof=new THREE.Group(),lid=new THREE.Mesh(new THREE.LatheGeometry([[0,.5],[2,.5],[2.16,.42],[2.16,.1],[2.05,0],[0,0]].reverse().map(p=>new THREE.Vector2(...p)),44),base.material);const neck=new THREE.Mesh(wedge,soft(new THREE.MeshStandardMaterial({roughness:.8})));roof.add(lid,neck,sized3(new THREE.Mesh(FLAGS,stoneM)));
 for(const m of[core,plinth,lid,neck])m.castShadow=m.receiveShadow=true;const rise=new THREE.Mesh(ramp,base.material);rise.position.y=BASE;const rw=wide(t,BASE+.4);rise.scale.set(rw,1,rw);rise.castShadow=rise.receiveShadow=true;g.add(core,rise,roof,crane);const[x,z]=spot(t);g.position.set(x,0,z);foot.position.copy(g.position);scene.add(g,foot);return towers[t]={t,g,foot,born:-1e9,crane,rise,swing:0,I,mesh,mb,mf,mw,mp,core,plinth,roof,neck,top:null,n:0,was:.4,w:0,lo:0,hi:PER,spin:.4,want:.4}};
const put=(T,k,a,rad,y,s,c,sy=s,sx=s)=>{const m=T.I[k]||T.mesh(k),i=m.count++;const cs=Math.cos(a),sn=Math.sin(a),e=spare.elements;e[0]=cs*sx;e[1]=0;e[2]=-sn*sx;e[3]=0;e[4]=0;e[5]=sy;e[6]=0;e[7]=0;e[8]=sn*s;e[9]=0;e[10]=cs*s;e[11]=0;e[12]=sn*rad;e[13]=y;e[14]=cs*rad;e[15]=1;m.setMatrixAt(i,spare);C.set(c);m.setColorAt(i,C)};
// after dark some rooms have warm light, best seen from far away
const wallCol=(t,a,l)=>{const lit=nf*(rnd(l+t*700+33)<.45?1:.15)*.5;return new THREE.Color(ROOM[a]).lerp(new THREE.Color(L.tower[t%5]),.16).multiplyScalar(1-.42*nf).lerp(new THREE.Color('#ffc168').multiplyScalar(1.1),lit*.75)};
// the angle of tower T as the camera sees it. Rooms on its far side are not drawn; every bit of a turn it is built again
const facing=T=>T.spin-Math.atan2(cam.position.x-T.g.position.x,cam.position.z-T.g.position.z);
// builds everything on tower T: n blocks stand, block n is falling at height dy, the last figure is popped out by pop (0 to 1)
const build=(T,n,{dy=0,sq=1,fall=false,pop=1}={})=>{const{t,I}=T;T.n=n;T.pop=pop;const turn=T.turn=facing(T),seen=l=>Math.cos(l*STEP+turn)>-.3;const night1=new THREE.Color(1-.55*nf,1-.58*nf,1-.4*nf),NEXT=new THREE.Color('#ffc93c'),DECK=new THREE.Color('#ffeccb').lerp(new THREE.Color(L.tower[t%5]),.25+.35*nf);T.tint=new THREE.Color(L.tower[t%5]);for(const k in I)I[k].count=0;const o=t*PER;
 for(let l=Math.max(0,T.lo);l<n+(fall?1:0)&&l<=T.hi;l++){const y=BASE+l*RISE,w=wide(t,y),f=fall&&l===n;if(!seen(l)&&l<n-RING-1)continue;const s=l===n-1&&!fall?sq:f?1.12:1;const a=seq[o+l],g=l*STEP,Y=y+(f?dy:0),X=w*(1+(1-s)*.13),c=T.tint;put(T,'frame',g,0,Y,X,c,s);if(f||!l||seq[o+l-1]!==a)put(T,f||!l?'openL':'postL',g,0,Y,X,c,s);if(f||l===n-1)put(T,'openR',g,0,Y,X,c,s);if(!seen(l))continue;put(T,'wall',g,0,Y,X,wallCol(t,a,l),s);if(!f&&l>=RING*10&&l%(RING*10)<RING&&(!opens(o+l-RING+1)||l<RING))put(T,'belt',g,0,Y,w,'#fff',s);put(T,'dec'+a+(SECOND[a]&&second(seq,lvl,o+l)?'second':''),g,0,Y,X,night1,s)}
 for(let l=0;l<n;){const a=seq[o+l];let e=l;while(e+1<n&&seq[o+e+1]===a)e++;if(e<T.lo||l>T.hi){l=e+1;continue}
  figures({put,T,seen,a,l,e,n,o,t,pop,pic});
  l=e+1}
 for(let l=Math.max(0,T.lo);l<n&&l<=T.hi;l++)if(opens(o+l+1)&&seen(l)){const z=BASE+l*RISE,w=wide(t,z+.7),p=l===n-1?Math.max(.001,pop):1,k=shops(o+l+1)-1;put(T,'awnC',l*STEP,0,z+.8,w,AWN[k%AWN.length],p);put(T,'awnW',l*STEP,0,z+.8,w,'#fff8ee',p);put(T,'sign'+k%SIGNS,(l-.42)*STEP,R*w+.2,z+.45,p*.95,'#fff')}
 // the open top is a roof terrace
 // ... and the place of the next room is marked, for the first turn on the lobby
 T.crane.visible=n<PER;if(n<PER){T.crane.position.y=BASE+n*RISE+FH;T.crane.scale.z=wide(t,T.crane.position.y);T.swing=n*STEP+(fall?1.9:0);for(let l=n;l<Math.max(n+1,RING);l++){const z=BASE+l*RISE;put(T,'deck',l*STEP,0,z-FH+.03,wide(t,z),l===n?NEXT:DECK,1)}}
 if(n<PER)for(let l=Math.max(0,n-RING+1);l<n;l++){const z=BASE+l*RISE,w=wide(t,z);put(T,'deck',l*STEP,0,z+(l===n-1?FH*(sq-1):0),w,DECK,1);if(rnd(o+l+77)<.34&&l<n-1)put(T,'pot',(l+.3)*STEP,R*w*.62,z+FH+.02,1.15,'#fff')}
 for(const k in I){I[k].instanceMatrix.needsUpdate=true;I[k].instanceColor.needsUpdate=true}
 const h=Math.max(.1,(n-RING)*RISE+FH);T.core.scale.set(1,Math.max(.1,BASE+n*RISE-.1),1);T.roof.visible=n===PER;if(n===PER){const c={};for(let i=0;i<PER;i++)c[seq[o+i]]=(c[seq[o+i]]||0)+1;T.best=+Object.keys(c).sort((x,y)=>c[y]-c[x])[0];crownTop(T);const y=BASE+(PER-1)*RISE+FH-.02,w=wide(t,y),s=Math.max(.92,w);T.roof.position.y=y;T.roof.scale.setScalar(s);T.neck.scale.set(w/s,1/s,w/s);}
 T.shot&&(T.shot.ok=false);ren.shadowMap.needsUpdate=true;dirty=true};

/* ---- what stands on a finished tower, see tops.js ---- */
const cast={},figure=(k,h,w)=>cast[k+' '+h]??=(()=>{const g=roofOf(k).clone();g.computeBoundingBox();const b=g.boundingBox,s=Math.min(h/b.max.y,w/(b.max.x-b.min.x),w/(b.max.z-b.min.z));return g.translate(-(b.max.x+b.min.x)/2,-b.min.y,-(b.max.z+b.min.z)/2).scale(s,s,s)})();
const crownTop=T=>{if(T.topOf===T.best)return;T.topOf=T.best;if(T.top)T.roof.remove(T.top.box);const top=T.top=makeTop([...kinds].find(x=>x[1]===T.best)?.[0],{fig:(h,w)=>figure(T.best,h,w),room:MADE[T.best],tone:(a,b,l,v,w)=>tone2(a,b,l,v,'triangle',w)}),box=top.box=new THREE.Group();box.position.y=.5;box.rotation.y=FRONT;box.add(top.group);box.traverse(o=>{if(o.isMesh&&!o.userData.soft)sized3(o,o.geometry,1)});top.far=null;top.tint(C.set(L.tower[T.t%5]));T.roof.add(box);top.step(0,.016,0,0);nearTop(T)};
// near by it moves all the time and is drawn like the people; from far away it stands still in the kept picture
const nearTop=T=>{const far=lod>3;if(T.top.far===far)return;T.top.far=far;T.top.box.traverse(o=>o.layers.set(far?0:1));rest.ok=false;dirty=true};
const spinTops=(t,dt)=>{topNight.value=nf;let live=false;for(const T of towers){const d=Math.max(dt,.004),w=T.w+((T.spin-T.was)/d-T.w)*Math.min(1,dt*22),a=(w-T.w)/d;T.was=T.spin;T.w=w;if(!T.top||T.n!==PER)continue;nearTop(T);if(!T.top.far&&T.g.visible&&T.roof.visible&&T.hi>=PER)live=T.top.step(t,dt,w,a)||live}return live};

/* ---- surroundings ---- */
// in rings: triangles that reach from the tower to the horizon are drawn inexactly and cut through its base
const ground=new THREE.Mesh(new THREE.LatheGeometry([260,120,60,32,18,10,5,0].map(r=>new THREE.Vector2(r,0)),48),new THREE.MeshStandardMaterial({roughness:1}));ground.receiveShadow=true;scene.add(ground);
const far=new THREE.InstancedMesh(rbox(1,1,1,.06).translate(0,.5,0),new THREE.MeshStandardMaterial({roughness:.9}),150),wood=new THREE.InstancedMesh(TREE,soft(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85})),70),lamps=new THREE.InstancedMesh(new THREE.PlaneGeometry(.34,.5),new THREE.MeshBasicMaterial({color:'#ffcf7a'}),900),cloud=new THREE.InstancedMesh(sph(1,16,12),new THREE.MeshStandardMaterial({roughness:1,emissive:'#fff',emissiveIntensity:.25}),40);
wood.castShadow=wood.receiveShadow=true;sized3(wood);const FS1=new THREE.Vector3();{let li=0;const M=new THREE.Matrix4();for(let i=0;i<150;i++){const x=-85+rnd(i)*195,z=-42-rnd(i+300)*50,w=3+rnd(i+60)*4,h=3+rnd(i+90)**2*20;M.makeScale(w,h,w).setPosition(x,0,z);far.setMatrixAt(i,M);for(let j=0;j<6;j++){M.makeTranslation(x+(Math.floor(rnd(i*9+j)*4)-1.5)*w*.21,1+Math.floor(rnd(i*7+j*3)*(h-1.5)),z+w/2+.03);lamps.setMatrixAt(li++*7%900,M)}}
 for(let i=0;i<70;i++){let x=-22+rnd(i+500)*66;const z=i<30?6.5+rnd(i+700)*4:-7-rnd(i+700)*11;if(i<30)x=(Math.floor(i/3)-3)*7.4+3.7+(rnd(i+500)-.5)*1.2;const s=(.7+rnd(i+800)*.75)*(i<30&&Math.abs(x)<5?.4:1);M.makeRotationY(rnd(i+900)*6).scale(FS1.set(s,s*1.1,s)).setPosition(x,0,z);wood.setMatrixAt(i,M)}
 for(let i=0;i<40;i++){const c=Math.floor(i/5),j=i%5;const s=[2.6,2,1.7,1.4,1.2][j];M.makeScale(s*1.15,s*.8,s*.8).setPosition(-38+c*14+[0,2.6,-2.4,4.6,-4.3][j],10+rnd(c+40)*19-[0,.5,.4,.8,.7][j],-24-rnd(c+20)*14);cloud.setMatrixAt(i,M)}}
for(const m of[far,wood,lamps,cloud]){m.frustumCulled=false;m.renderOrder=1;scene.add(m)}ground.renderOrder=2; // what the towers hide is not drawn at all
cloud.layers.set(1);
const puffs=new THREE.InstancedMesh(sph(1,16,12),new THREE.MeshStandardMaterial({roughness:1,emissive:'#fff',emissiveIntensity:.3,transparent:true,fog:false}),24);{const M=new THREE.Matrix4();[[-4.9,4.6,-11,1],[5.2,2.4,-13,1.25],[-6.2,-2.6,-9,1.25],[6.2,-4.8,-8,1.3]].forEach(([x,y,z,q],c)=>{for(let j=0;j<6;j++){const u=[1.25,1,.95,.7,.62,.5][j]*q;M.makeScale(u*1.1,u*.78,u*.8).setPosition(x+[0,1.25,-1.2,2.2,-2.1,.4][j]*q,y+[0,-.2,-.16,-.4,-.42,.55][j]*q,z);puffs.setMatrixAt(c*6+j,M)}})}puffs.frustumCulled=false;scene.add(puffs);
const stars=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(Array.from({length:900},(_,i)=>i%3===0?-130+rnd(i)*300:i%3===1?8+rnd(i)*110:-150)),3)),new THREE.PointsMaterial({color:'#dfe2ff',size:1.7,sizeAttenuation:false,fog:false,transparent:true}));scene.add(stars);
const bitsM=new THREE.InstancedMesh(paint(sph(1,8,6),'#fff'),new THREE.MeshStandardMaterial({roughness:.8}),260);bitsM.count=0;bitsM.frustumCulled=false;bitsM.setColorAt(0,C);scene.add(bitsM);let bits=[];
const ring=new THREE.Mesh(tor(1,.035,8,60).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));ring.visible=false;scene.add(ring);let ringAt=-9;
const skyC=document.createElement('canvas');skyC.width=4;skyC.height=256;const skyT=new THREE.CanvasTexture(skyC);skyT.colorSpace=THREE.SRGBColorSpace;scene.background=skyT;
const lerp=(a,b,k)=>a+(b-a)*k,blend=(a,b,k)=>{const o={};for(const i in a){const x=a[i],y=b[i];o[i]=typeof x==='number'?lerp(x,y,k):Array.isArray(x)?Object.values(blend({...x},{...y},k)):'#'+new THREE.Color(x).lerp(new THREE.Color(y),k).getHexString()}return o};
const sunDir=new THREE.Vector3(-26,42,40);let hour=12,busyT=()=>false;
const refresh=T=>{if(!busyT(T))build(T,T.n)};
const setTime=h=>{hour=h;const[a,b]=sunTimes();const q=Math.min(h-a,b-h),k=q>=1.4?0:q>=0?1-q/1.4:0,n=q<0?Math.min(1,-q/1.1):0,e=x=>x*x*(3-2*x);nf=e(n);L=q>=0?blend(LOOK.clay,LOOK.dusk,e(k)):blend(LOOK.dusk,LOOK.night,nf);look=nf>.5?'night':'clay';on.night(look==='night');
 const x=skyC.getContext('2d'),g=x.createLinearGradient(0,0,0,200);L.sky.forEach((c,i)=>g.addColorStop([0,.55,1][i],c));x.fillStyle=g;x.fillRect(0,0,4,256);skyT.needsUpdate=true;
 scene.fog.color.set(L.fog);ground.material.color.set(L.ground);far.material.color.set(L.far);wood.material.color.set(L.leaf);sun.color.set(L.sun[0]);sun.intensity=L.sun[1];hemi.color.set(L.hemi[0]);hemi.groundColor.set(L.hemi[1]);hemi.intensity=L.hemi[2];
 // the sun crosses from left to right and sinks; after dark the moon stands on the left
 const u=Math.min(1,Math.max(0,(h-a)/(b-a))),day=new THREE.Vector3(lerp(-44,44,u),16+34*Math.sin(u*Math.PI),40);sunDir.copy(day).lerp(new THREE.Vector3(-26,42,40),nf);
 lamps.material.color.set('#c3d6df').lerp(C.set('#ffcf7a'),Math.min(1,nf*2));glassM.color.set('#8cc3d6').lerp(C.set('#ffbe5c'),Math.min(1,nf*2)).multiplyScalar(1+.3*nf);stoneM.color.set('#fff').lerp(C.set('#c4bcdc'),nf);poolM.opacity=nf*(light?.4:1);poolM.visible=nf>.01;stars.material.opacity=nf;stars.visible=nf>.01;cloud.material.color.set('#fff').lerp(C.set('#3b2b86'),nf);cloud.material.emissiveIntensity=.25*(1-nf);puffs.material.color.copy(cloud.material.color);puffs.material.emissiveIntensity=.3*(1-nf);ren.toneMappingExposure=L.exp;bitsM.material.emissive.set('#ffc46b').multiplyScalar(nf);
 for(const T of towers)dress(T);ren.shadowMap.needsUpdate=true;dirty=true};
const dress=T=>{for(const m of[T.mb,T.mf]){const f=m===T.mf,u=m.userData;m.roughness=f?.55:lerp(.82,.3,nf);u.glow.value=f?lerp(.17,.42,nf):nf*.1;u.amp.value=still?0:lerp(.085,.04,nf);u.pulse.value=lerp(.12,f?.9:2.2,nf)}T.mw.roughness=T.mf.roughness;T.mp.userData.glow.value=lerp(.72,1,nf);if(aliveM.glow)aliveM.glow.value=lerp(.17,.42,nf);C.set(L.tower[T.t%5]);const c=C.clone();T.neck.material.color.copy(c);T.top?.tint(c);T.core.material.color.copy(c).multiplyScalar(L.core);T.plinth.material.color.copy(c).multiplyScalar(lerp(.86,1.1,nf));refresh(T)};
const clockNow=()=>{const d=new Date();return d.getHours()+d.getMinutes()/60+d.getSeconds()/3600};

/* ---- people: a crowd on the open top of the tower, walkers round every tower, newcomers on umbrellas ---- */
const crowdOf=(g,n,m)=>{const x=new THREE.InstancedMesh(g,soft(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,...m})),n);x.layers.set(1);x.frustumCulled=false;x.count=0;x.setColorAt(0,C.set('#fff'));sized3(x);scene.add(x);return x};
const MOST=258,wear={};for(const k in PARTS)wear[k]=crowdOf(PARTS[k],k==='arm'||k==='hand'?MOST*2:MOST);const brolly=crowdOf(BROLLY,16,{side:THREE.DoubleSide}),crowds=[...Object.values(wear),brolly];let there=0;
const FM=new THREE.Matrix4(),FQ=new THREE.Quaternion(),FP=new THREE.Vector3(),FS=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0);const AM=new THREE.Matrix4(),AZ=new THREE.Matrix4();let touched=0,asleep=0,slept=0,cheer=-9,guests=[],hitAt=-9,hitL=0;
const into=(m,M,c)=>{m.setMatrixAt(m.count,M);m.setColorAt(m.count++,c)};
const stand=(id,x,y,z,face,s=1,sy=1,up=0,swing=0)=>{s*=1.12;if(there>=MOST)return;there++;const p=person(id);FM.compose(FP.set(x,y,z),FQ.setFromAxisAngle(UP,face),FS.set(s,s*sy,s));for(const[k,c]of p.wears)into(wear[k],FM,c);
 for(const q of[-1,1]){AM.makeRotationZ(q*(ARM[2]+up*(2.67-ARM[2]))).setPosition(q*ARM[0],ARM[1],0);if(swing)AM.multiply(AZ.makeRotationX(swing*q));AM.premultiply(FM);into(wear.arm,AM,p.sleeve);into(wear.hand,AM,p.hand)}};
const topSpot=(T,l,da,rad)=>{const y=BASE+l*RISE,a=(l+da)*STEP+T.spin,w=wide(T.t,y);return[T.g.position.x+Math.sin(a)*rad*w,y+FH+da*RISE,T.g.position.z+Math.cos(a)*rad*w,a]};
const fresh=m=>{for(const a of[m.instanceMatrix,m.instanceColor]){a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true}}; // only those that are there go to the graphics chip
const folk=t=>{alive(t-slept);there=0;for(const m of crowds)m.count=0;const e=t-cheer,joy=still?0:Math.max(0,1-e/2.6);
 for(const T of towers){const m=Math.min(26,6+Math.floor(T.n/12));for(let i=0;i<m;i++){const id=T.t*50+i+900,d=rnd(id)<.5?1:-1,a=rnd(id+9)*6.28+(still?0:(t-slept)*d*(.05+rnd(id+4)*.07)),r=2.98+rnd(id+2)*.24;stand(id,T.g.position.x+Math.sin(a)*r,.08+Math.abs(Math.sin(t*5+id))*.035,T.g.position.z+Math.cos(a)*r,a+d*Math.PI/2,1.12,1,joy>.1&&rnd(id)<.6?1:0,still?0:Math.sin(t*5+id)*.7)}
  if(T.n===PER&&T.roof.visible){const y=T.roof.position.y+.52,w=T.roof.scale.x,party=crown&&crown.T===T;for(let i=0;i<9;i++){const id=T.t*70+i+4000,a=i*.698+T.spin+(still?0:(t-slept)*.05);stand(id,T.g.position.x+Math.sin(a)*1.98*w,y*1+(party?Math.abs(Math.sin(t*9+id))*.3:0),T.g.position.z+Math.cos(a)*1.98*w,a+Math.PI/2,1.12,1,party?1:0,still?0:Math.sin(t*4+id)*.5)}}
  if(T.n<PER&&T.t===curT()){const done=T.n,skip=guests.length?1:0;for(let i=skip;i<Math.min(done,RING-1);i++){const l=done-1-i,c=1+Math.floor(rnd(l+T.t*400)*3);for(let q=0;q<c;q++){const id=l*4+q+T.t*1300,[x,y,z,a]=topSpot(T,l,(q-(c-1)/2)*.29+(rnd(id)-.5)*.08,1.45+rnd(id+1)*.4);const hq=t-hitAt-(hitL-l)*.035,hop=still||hq<0||hq>.42?0:Math.sin(hq/.42*Math.PI);stand(id,x,y+.03+hop*.3+joy*Math.abs(Math.sin(e*(8+rnd(id)*3)+id))*.26+(still?0:Math.max(0,Math.sin(t*1.3+id*2))**14*.07),z,a+(rnd(id+3)-.5)*1.2+(still?0:Math.sin(t*.6+id)*.35),1.12,1,Math.max(hop,joy>.05&&rnd(id+6)<.8?Math.min(1,joy*3):0),0)}}}}
 let live=false;guests=guests.filter(g=>{const k=t-g.at;if(k<0)return live=true;if(!g.in&&(k>=g.dur||still)){g.in=true;g.f?.()}const[x,y,z,a]=topSpot(g.T,g.l,g.da,g.r);if(k<g.dur&&!still){live=true;const u=1-k/g.dur,h=u*g.h,sx=Math.sin(k*2.4+g.id)*.32*u;stand(g.id,x+sx,y+h,z,a+Math.sin(k*2)*.5,1.2,1,1,Math.sin(k*9)*.3);FM.compose(FP.set(x+sx,y+h+.12,z),FQ.setFromAxisAngle(UP,k),FS.setScalar(1.2*Math.min(1,k*5)));brolly.setMatrixAt(brolly.count,FM);brolly.setColorAt(brolly.count,C.set(WEAR[g.id%8]));brolly.count++}else{const j=k-g.dur,s=1.2*(g.gone?Math.max(0,Math.min(1,1-(t-g.gone)/.35)):1);live||=j<1.5||!!g.gone;stand(g.id,x,y+Math.abs(Math.sin(j*8))*.22*Math.max(0,1-j/1.3),z,a+Math.sin(j*3)*.3*Math.exp(-j)+Math.sin(t*.6+g.id)*.3,s,1-.35*Math.exp(-9*j)*Math.cos(j*26),Math.max(0,1-j/1.2))}return!g.gone||t<g.gone+.4});
 for(const m of crowds)if(m.count){fresh(m);m.material.emissive.set('#a07868').multiplyScalar(.22*nf)}return live||joy||t-hitAt<.9};

/* ---- what moves in the rooms, e.g. marbles: few triangles, only in rooms that can be seen from near, drawn together with the people ---- */
const aliveM={},lively=ALIVE.map(list=>list?.map(x=>{const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5});m.onBeforeCompile=s=>{s.uniforms.glow=aliveM.glow??={value:.17};s.vertexShader='attribute float pale;varying float vPale;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPale=pale;');
 s.fragmentShader='uniform float glow;varying float vPale;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),vPale);').replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=diffuseColor.rgb*glow${x.glass?'+vec3(.8)*smoothstep(.955,.975,dot(normal,normalize(vec3(-.4,.62,.68))))':''};`)};
 if(!x.shape.attributes.pale){x.shape.setAttribute('pale',new THREE.BufferAttribute(new Float32Array(x.shape.attributes.position.count),1));x.shape.userData.plain=true}
 if(!x.glass)soft(m);const q=new THREE.InstancedMesh(fitting(x.shape),m,Math.min(1500,x.most*PER));q.userData.full=x.shape;q.frustumCulled=false;q.count=0;q.setColorAt(0,C.set('#fff'));q.layers.set(1);q.receiveShadow=true;q.castShadow=!!x.cast;scene.add(q);return q}));
const alive=t=>{for(const q of lively.flat())if(q)q.count=0;for(const T of towers){if(!T.g.visible)continue;const o=T.t*PER,turn=facing(T),hi=Math.min(T.n-1,T.hi),x=T.g.position.x,z=T.g.position.z;let l=Math.max(0,T.lo);while(l<=hi){const a=seq[o+l],list=lively[a];let e=l;while(e+1<T.n&&seq[o+e+1]===a)e++;if(list){let s=l;while(s>0&&seq[o+s-1]===a)s--;
  for(let i=l;i<=Math.min(e,hi);i++){if(Math.cos(i*STEP+turn)<0)continue;const w=wide(T.t,BASE+i*RISE+.3),p=i===T.n-1?Math.max(.001,Math.min(1,T.pop??1)):1;let q;
   // tall: how high it is compared with its width
   const put=(u,y,r,roll,c,k=1,tall=1)=>{const n=q.count;if(n>=q.instanceMatrix.count)return;q.count++;k*=p;const g=(i+u)*STEP+T.spin,S=Math.sin(g),K=Math.cos(g),A=Math.cos(roll)*k,B=Math.sin(roll)*k,E=spare.elements;
    E[0]=K*A;E[1]=B;E[2]=-S*A;E[3]=0;E[4]=-K*B*tall;E[5]=A*tall;E[6]=S*B*tall;E[7]=0;E[8]=S*k;E[9]=0;E[10]=K*k;E[11]=0;E[12]=x+S*r*w;E[13]=BASE+(i+u)*RISE+.155+(y-.155)*p;E[14]=z+K*r*w;E[15]=1;q.setMatrixAt(n,spare);q.setColorAt(n,C.set(c))};
   const about={t,q:i,k:o+i,l:s,e,w,lod,born:e===T.n-1?T.born:-1e9,colour:colourOf(a,o+s,o+i),pic:!!albums[a]?.at[lvl[o+i]],second:SECOND[a]?tones(o+i):null,put};for(let j=0;j<list.length;j++){q=list[j];ALIVE[a][j].draw(about)}}}l=e+1}}
 for(const q of lively.flat())if(q?.count)fresh(q)};

/* ---- sharpness ---- */
// As sharp as the screen whenever nothing moves. While something moves: a step down after a second of slow frames, first fewer pixels, then no
// shadows and no glow, and up again after a while of fast ones. 
const most=Math.min(3,devicePixelRatio||1),steps=[most,...[2.5,2,1.5].filter(x=>x<most)].map(r=>({r}));steps.push({r:Math.min(1.5,most),light:true},{r:1,light:true});
// a phone starts with the step that was right last time, a new one with about as many pixels as a weak phone can draw. What was too slow is tried
// again after two days, and shadows and glow, if they were left out, after ten minutes
const FEW='remix-sharp',dim=steps.findIndex(s=>s.light);let level=Math.max(0,steps.slice(0,dim).findIndex(s=>s.r*s.r*innerWidth*innerHeight<2.7e6)),best=0,since=0;if(!steps.slice(0,dim).some(s=>s.r*s.r*innerWidth*innerHeight<2.7e6))level=dim-1;
try{const[l,b,at,m]=JSON.parse(localStorage.getItem(FEW));if(m===most&&Date.now()-at<1728e5){level=Math.min(l,dim-1);best=Math.min(b,dim-1);since=at}}catch{}
// it was too slow last time: then the light is worked out per corner from the start (corner.js). Not switched on while it runs, new shaders would stop everything
const slow=best>0;
const again=()=>{if(best>=dim&&Date.now()-since>6e5){best=dim-1;if(level>best)setLevel(best)}else if(Date.now()-since>1728e5)best=0},note=()=>{try{localStorage.setItem(FEW,JSON.stringify([level,best,since,most]))}catch{}};
let sharp=false,frames=0,spent=0,fast=0,skip=60,calm=0,moves=0;const ratio=()=>sharp?most:steps[level].r;
const redo=()=>{const p={...P};resize();Object.assign(P,p);skip=8;frames=spent=0};
const setLevel=i=>{level=i;const l=!!steps[i].light;if(l!==light){light=l;poolM.opacity=nf*(l?.4:1);sun.shadow.intensity=l?0:1;/* not castShadow: that needs other shaders, and making them stops everything for most of a second */ren.shadowMap.needsUpdate=true}redo()};
const measure=(busy,dt)=>{if(!busy){moves=0;calm+=dt;if(calm>.6&&!sharp&&level){sharp=true;redo();dirty=true}return}
 if(++moves<3)return;calm=0;if(sharp){sharp=false;redo()}if(skip>0){skip--;return}if(dt>.4)return;frames++;spent+=dt;if(spent<1||frames<6)return;const mean=spent/frames;frames=spent=0;
 if(mean>.024){fast=0;if(level<steps.length-1){best=level+1;since=Date.now();setLevel(mean>.05?Math.min(steps.length-1,level+2):level+1);note()}}else if(mean<.0185&&level>best&&++fast>4){fast=0;setLevel(level-1);note()}};

/* ---- camera ---- */
let view='menu',focus=0,vw=1,vh=1,dirty=true;const P={x:0,y:0,z:0,d:60,p:.1},Q={...P};
const topY=T=>BASE+T.n*RISE+FH;
const curT=()=>Math.max(0,Math.floor((seq.length-1)/PER));
// menu: everything built so far; room: close to the top of tower t
// own: the player has looked around or zoomed. Then the view stays where it is until a new room comes: only frame() may be used, which fits it to
// a changed screen, never aim()
// fitted: the screen that the distance was made for
let own=false,kept=null,fitted='';const hold=k=>{Q.x=k.x;Q.y=k.y;if(k.fitted===fitted)Q.d=k.d;own=true},eye=()=>({x:Q.x,y:Q.y,d:Q.d,fitted}),frame=()=>{const k=own&&eye();aim();if(k)hold(k)};
const aim=(v=view,t=focus)=>{own=false;view=v;focus=t;const T=towers[t],a=vw/vh,tn=Math.tan(cam.fov*Math.PI/360),free=Math.max(.2,1-(pads[0]+pads[1])/vh),fit=(w,h)=>Math.max(w/2/tn/a,h/2/tn/free),[x,z]=spot(t);
 if(v==='room'){Q.x=x;Q.z=z;Q.y=Math.max(1.7,topY(T)-(T.n===PER?-1.2:1.5));if(T.n<PER)Q.y+=.75;Q.d=fit(5.7+1.7*Math.max(0,1-T.n/36),T.n===PER?9:6.4);Q.p=.27}
 if(v==='menu'&&towers.length<2){const h=Math.max(5,topY(T)+(T.n===PER?5:1.6));Q.x=x;Q.z=z;Q.y=h/2;Q.d=fit(7.6,h+.8);Q.p=.17}
 else if(v==='menu'){const n=towers.length,w=Math.min(n,5);Q.x=spot(n-1)[0]-(w-1)*3.7;Q.z=-1;Q.y=(HT+5)/2+(a<.8?1:0);Q.d=fit((w-1)*7.4+6.4,HT+8);Q.p=.13}fitted=[vw,vh,pads,v,t,towers.length].join();dirty=true};
// high: 0 to 1, close to the top of a tall tower; the haze takes the colour of the sky and clouds hang around
let away=false,high=0;const place=()=>{const d=P.d;{const hh=d*Math.tan(cam.fov*Math.PI/360),low=vh/2/hh<34,dots=vh/2/hh*ratio(),was=lod;/* no corner is off by more than about one pixel of the picture as it is drawn now */lod=SIZES.findLastIndex(e=>e*dots<1.05);if(was!==lod)reshape();/* by the distance alone, so that nothing changes when the sharpness does */corners(away=slow&&SIZES[2]*vh/2/hh<1.05);
 // only what the camera can see
 for(const T of towers){T.g.visible=T.foot.visible=Math.abs(T.g.position.x-P.x)<hh*vw/vh*1.12+3.6;let a=0,b=PER;if(T.lo<0&&!T.g.visible)continue;if(!low){a=Math.floor(((P.y-hh*1.5-BASE)/RISE-6)/12)*12;b=Math.ceil(((P.y+hh*1.6-BASE)/RISE+6)/12)*12}a=Math.max(0,Math.min(PER,a));b=Math.max(12,Math.min(PER,b));if(T.g.visible&&(a!==T.lo||b!==T.hi)){T.lo=a;T.hi=b;refresh(T)}}}
 cam.position.set(P.x,P.y+Math.sin(P.p)*d,P.z+Math.cos(P.p)*d);cam.lookAt(P.x,P.y,P.z);const s=Math.min(40,Math.max(7,d*.36)),k=sun.shadow.camera;
 scene.fog.near=d+5-high*2;scene.fog.far=d+(view==='room'?62:95)-high*34;scene.fog.color.set(L.fog).lerp(C.set(L.sky[1]).lerp(new THREE.Color(L.sky[0]),.35),high*.9);puffs.position.set(P.x,P.y,P.z);puffs.visible=high>.02;puffs.material.opacity=high*lerp(.95,.5,nf);
 if(k.top!==s){k.left=k.bottom=-s;k.right=k.top=s;k.near=1;k.far=160;k.updateProjectionMatrix()}sun.target.position.set(P.x,P.y,P.z);sun.position.set(P.x,P.y,P.z).add(sunDir)};
const resize=()=>{vw=innerWidth;vh=innerHeight;const r=ratio();ren.setPixelRatio(r);ren.setSize(vw,vh,false);cam.aspect=vw/vh;const off=(pads[1]-pads[0])/2;cam.setViewOffset(vw,vh,0,off,vw,vh);cam.updateProjectionMatrix();
 frame();if(!act)Object.assign(P,Q)};

/* ---- sound ---- */
let ac,combo=0;const NOTE=[0,2,4,7,9,12,14,16,19,21,24];
const tone2=(f,f2,len,vol,type='sine',when=0)=>{if(!ac||!sound())return;const t=ac.currentTime+when,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+len);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len)};
const wake=()=>{if(sound())try{ac??=new AudioContext();if(ac.state==='suspended')ac.resume().catch(()=>{})}catch{}};
const thud=v=>look==='night'?(tone2(95,42,.35,.4*v),tone2(900,1500,.12,.03*v,'triangle')):(tone2(150,46,.22,.6*v),tone2(420,120,.05,.2*v,'triangle'));
const ping=(i,w=0)=>{const f=392*2**(NOTE[Math.min(i,10)]/12);tone2(f,f*.999,look==='night'?.8:.34,.16,'triangle',w);tone2(f*2,f*2,.18,.05,'sine',w)};

/* ---- building ---- */
const now=()=>performance.now()/1000,HOV=2; // how high the next block waits above its place
let act=null,crown=null,hover=null,morph=null,later=[],run=1,shown=0,gain=0,done=null,more=null,twin=0; // more: a win in a challenge builds a second room, this makes it. twin: 1 while such a win is shown
const after=(s,f)=>later.push({t:now()+s,f}),count=v=>{shown=v;on.people(v)};
busyT=T=>{if(act&&act.T===T)return true;if(hover&&hover.T===T){build(T,hover.l,{fall:true,dy:HOV});return true}return false};
const burst=(T,l,n,o={})=>{if(quiet)return;const y=BASE+l*RISE+.05,w=wide(T.t,y),[x,z]=spot(T.t),a0=l*STEP+T.g.rotation.y;for(let i=0;i<n;i++){const a=a0+(i/n-.5)*STEP*1.35,s=1.5+rnd(i+l)*2.6;bits.push({p:[x+Math.sin(a)*R*w*1.02,y+rnd(i)*.12,z+Math.cos(a)*R*w*1.02],v:[Math.sin(a)*s+Math.cos(a)*(i/n-.5)*3,.5+rnd(i*3+l)*1.3,Math.cos(a)*s],g:look==='clay'?-.4:7,s:look==='clay'?.07+rnd(i+9)*.09:.06+rnd(i+9)*.07,l:.55+rnd(i)*.25,m:.8,c:L.puff,...o})}};
const slotSpin=(T,l)=>{const w=-l*STEP+.12;let d=(w-T.want)%(Math.PI*2);if(d>Math.PI*.8)d-=Math.PI*2;if(d<-Math.PI*1.2)d+=Math.PI*2;T.want+=d};
const impact=()=>{const{T,l}=act,next=more;act.hit=true;T.born=1e9;won=seq.length;if(!next)welcome();act.hitAt=now();T.n=l+1;hitAt=now();hitL=l;for(const m of[T.mb,T.mf]){m.userData.gold.value=0;m.userData.pulse.value=lerp(.12,m===T.mf?.9:2.2,nf);m.userData.wy.value=BASE+l*RISE+FH/2;m.userData.wt.value=0}thud(1);burst(T,l,look==='night'?18:16);if(!quiet)P.y-=.13;ringAt=now();ring.position.set(T.g.position.x,BASE+l*RISE+.03,T.g.position.z);if(vib())navigator.vibrate?.(12);setTimeout(()=>ping(run-1),90);
 if(run>1&&!twin)after(.45,()=>on.say(RUN[seq[won-1]]?.(run)||{en:`${run} times ${names[seq[won-1]].en} in a row`,de:`${run}-mal ${names[seq[won-1]].de} hintereinander`}));
 if((l+1)%RING===0&&l<PER-1&&!next)after(.5,()=>{T.want-=quiet?0:Math.PI*2;for(const m of[T.mb,T.mf]){m.userData.wy.value=BASE+l*RISE+FH;m.userData.wt.value=0}on.say({en:`Floor ${(l+1)/RING} is full`,de:`Stockwerk ${(l+1)/RING} ist voll`});[0,2,4,7].forEach((n,i)=>ping(n,i*.08))});
 if(l<PER-1)after(next?.4:(l+1)%RING?.95:1.7,onward);
 else{crown={T,at:now()+.25};aim('room',T.t);build(T,PER);T.roof.visible=false}};
const onward=()=>{const f=more;more=null;f?f():done?.()};
const finish=()=>{const{T}=act;show=1;build(T,T.n);act=null;T.born=now()-slept};
// payday: a golden wave runs through the towers and the shops pay
const payday=()=>{const n=seq.length,b=shops(n);if(b)for(const X of towers)for(const m of[X.mb,X.mf]){const u=m.userData;u.wy.value=topY(X);u.wt.value=0;u.gold.value=lerp(.5,.16,nf);u.pulse.value=lerp(.12,.5,nf)}
 const seen=[];for(const X of towers)for(let l=X.n-1;l>=0;l--)if(opens(X.t*PER+l+1)){const a=l*STEP+X.spin;if(Math.cos(a)<.15)continue;const y=BASE+l*RISE+.6,v=new THREE.Vector3(X.g.position.x+Math.sin(a)*2.4,y,X.g.position.z+Math.cos(a)*2.4).project(cam);const x=(v.x+1)/2*vw,q=(1-v.y)/2*vh;if(x>0&&x<vw&&q>pads[0]&&q<vh-pads[1])seen.push([x,q])}
 const c=b?Math.min(gain,12):0;for(let i=0;i<c;i++){const v=Math.floor(gain*(i+1)/c)-Math.floor(gain*i/c),p=seen.length?seen[i%seen.length]:[vw/2+(rnd(i+n)-.5)*120,vh-pads[1]-20];on.coin(p[0],p[1],v,i);if(i%2===0)ping(i%8+2,.1+i*.075)}};
// a new rank: confetti, and the page shows its name in big letters
const promote=n=>{on.rank?on.rank(rank(n),people(n)):on.say(rank(n));cheer=now();const T=towers[curT()];if(!quiet)for(let i=0;i<120;i++){const a=rnd(i+n)*6.28,q=1+rnd(i+50)*3.4;bits.push({p:[T.g.position.x,topY(T)+.2,T.g.position.z],v:[Math.sin(a)*q,4+rnd(i+90)*5,Math.cos(a)*q],g:8,s:.05+rnd(i)*.06,l:1.8+rnd(i+7),m:2.4,c:CONFETTI[i%5]})}[0,2,4,5,7,9].forEach((k,i)=>ping(k,i*.09))};
const welcome=()=>{const n=seq.length,T=towers[curT()],l=(n-1)%PER,b=n-1-twin,m=Math.min(8,3+Math.floor(shops(n)/7)),from=people(b),to=people(n),t=now();guests=[];if(l<PER-1)for(let i=0;i<m;i++)guests.push({T,l:Math.max(0,l-[0,1,0,2][i%4]),id:n*9+i,da:((i*.37)%1-.5)*.75,r:1.3+(i%2)*.36,h:1.5+rnd(n+i)*.9,at:t+.25+i*.09,dur:1.05+rnd(n*3+i)*.45,f:()=>{count(Math.max(shown,Math.round(from+(to-from)*(i+1)/m)));ping(i%6+3)}});
 const own=n;after(still?0:1.35,()=>{if(seq.length===own){count(to);cheer=now();payday()}});if(shops(n)>shops(b))after(.5,()=>on.say({en:shopName(n).en+' opened: +1 coin on every win',de:shopName(n).de+' ist offen: +1 Münze pro Sieg'}));if(rank(n).en!==rank(b).en)after(1.9,()=>promote(n))};

/* ---- from level to level ---- */
// where the front of the waiting block is on the screen
const face=()=>{const T=towers[curT()],l=(seq.length-1)%PER;Object.assign(P,Q);T.spin=T.want;T.g.rotation.y=T.spin;place();cam.updateMatrixWorld();const y=BASE+l*RISE+HOV,r=R*wide(T.t,BASE+l*RISE),a=l*STEP+T.spin,[X,Z]=spot(T.t),v=(da,dy)=>{const q=new THREE.Vector3(X+Math.sin(a+da)*r,y+dy,Z+Math.cos(a+da)*r).project(cam);return[(q.x+1)/2*vw,(1-q.y)/2*vh]},c=v(0,FH/2),h=STEP/2;const w=v(h,FH/2)[0]-v(-h,FH/2)[0],hh=v(0,0)[1]-v(0,FH)[1];return{x:c[0],y:c[1],w:w*.97,h:hh*.97}};
// e = 0: the level fills the screen, 1: it is the front of the block
const shape=(el,e,rect)=>{const b=el.style;if(!e){b.transform=b.clipPath='';return}const A=Math.min(vw*.88,vh*.42,400),s=Math.exp(Math.log(rect.w/A)*e),h=A*rect.h/rect.w,ix=(vw-A)/2*e,iy=(vh-h)/2*e;b.transform=`translate(${(rect.x-vw/2)*e}px,${(rect.y-vh/2)*e}px) scale(${s})`;b.clipPath=`inset(${iy}px ${ix}px round ${44*Math.min(1,e*3)}px)`};
const go=(el,out,dur,f)=>{const rect=face();shape(el,out?0:1,rect);morph={el,rect,out,at:now(),dur:still?.01:dur,f};dirty=true};
// puts block a into the air above its place
const ahead=(a,dur,level)=>{guests.forEach((g,i)=>g.gone||=now()+i*.04);seq.length=won;run=won%PER&&seq[won-1]===a?1:0;while(run&&run<won%PER&&seq[won-1-run]===a)run++;run++;seq.push(a);lvl.length=won;lvl[won]=level??seq.filter(x=>x===a).length-1;album(a,lvl[won]<0);const t=curT();if(!towers[t]){Tower(t);dress(towers[t])}const T=towers[t],l=won%PER;T.n=l;aim('room',t);T.want=T.spin+((T.want-T.spin)%(Math.PI*2));slotSpin(T,l);hover={T,l,at:now(),dur};build(T,l,{fall:true,dy:dur?HOV+5:HOV});T.n=l};
const flowStep=t=>{const due=later.filter(x=>x.t<=t);later=later.filter(x=>x.t>t);due.forEach(x=>x.f());if(morph){const m=morph,k=Math.min(1,(t-m.at)/m.dur),e=k<.5?4*k*k*k:1-(2-2*k)**3/2;shape(m.el,m.out?e:1-e,m.rect);if(k===1){morph=null;m.f()}}
 if(hover&&(hover.dur||hover.away)){const k=Math.min(1,(t-hover.at)/(hover.dur||.35)),{T,l}=hover;build(T,l,{fall:true,dy:hover.away?HOV+k*k*7:HOV+(1-k)**3*5});T.n=l;if(k===1){if(hover.away){hover=null;seq.length=won;build(T,l)}else hover.dur=0}}return later.length||morph||hover?.dur||hover?.away};
const reset=()=>{later=[];guests=[];bits=[];morph=act=crown=hover=done=more=null;twin=0;show=1;seq.length=won;while(towers.length>curT()+1){const T=towers.pop();scene.remove(T.g,T.foot);if(T.shot){scene.remove(T.shot.q);T.shot.rt.dispose()}};for(let t=0;t<=curT();t++){const T=towers[t]||Tower(t);T.n=Math.max(0,Math.min(PER,won-t*PER));if(t<curT()&&T.spin===.4)T.g.rotation.y=T.spin=T.want=-FRONT;T.born=-1e9;dress(T)}count(people(won))};
const spring=t=>1-Math.exp(-7*t)*Math.cos(25*t);
const step=(t,dt)=>{if(act){const e=Math.max(0,t-act.at);if(!act.hit&&t>=act.at+act.fall)impact();if(!act.hit){const k=act.fall?e/act.fall:1;build(act.T,act.l,{fall:true,dy:(1-k*k)*HOV})}else{const h=t-act.hitAt,D=.85;if(h>=D||still)finish();else{const soft=look==='night'?.12:.36;show=Math.min(1,Math.max(0,(h-.12)/.62));build(act.T,act.T.n,{sq:1-soft*Math.exp(-7.5*h)*Math.cos(h*24),pop:seq[seq.length-1]===0?Math.min(1,1-(1-Math.min(1,h/.6))**3):h<.07?.001:spring(h-.07)})}}}
 if(crown){const e=t-crown.at,T=crown.T;if(e>0){T.roof.visible=true;const k=Math.min(1,e/.5),y=BASE+(PER-1)*RISE+FH-.02;T.roof.position.y=y+(1-k*k)*9;const s=Math.max(.92,wide(T.t,y));T.roof.scale.set(s,s,s);if(k===1){if(!crown.hit){crown.hit=e;T.top.land();thud(1.4);[0,2,3,5,7].forEach((n,i)=>ping(n,.08+i*.1));T.mb.userData.wt.value=T.mf.userData.wt.value=0;T.mb.userData.wy.value=T.mf.userData.wy.value=y;if(!quiet)for(let i=0;i<170;i++){const a=rnd(i)*6.28,s=2+rnd(i+50)*5;bits.push({p:[T.g.position.x,y+2,T.g.position.z],v:[Math.sin(a)*s,5+rnd(i+90)*8,Math.cos(a)*s],g:9,s:.09+rnd(i)*.09,l:2.2+rnd(i+7),m:3,c:CONFETTI[i%5]})}on.say({en:`Tower ${T.t+1} is finished! Most played: ${names[T.best].en}`,de:`Turm ${T.t+1} ist fertig! Am meisten gespielt: ${names[T.best].de}`})}const h=e-crown.hit;T.roof.scale.y=s*(1-.35*Math.exp(-6*h)*Math.cos(h*20));if(h>1.7){T.roof.scale.y=s;crown=null;aim('menu',T.t);after(1,onward)}}ren.shadowMap.needsUpdate=true}}
 for(const T of towers){const u=T.mb.userData.wt;if(u.value<4){u.value+=dt;T.mf.userData.wt.value=u.value}const d=T.want-T.spin;if(Math.abs(d)>.0005){T.spin+=d*(still?1:1-Math.exp(-dt*7));T.g.rotation.y=T.spin;ren.shadowMap.needsUpdate=true;dirty=true}const w=(T.swing-T.crane.rotation.y)%(Math.PI*2),e=Math.abs(w)>Math.PI?w-Math.sign(w)*Math.PI*2:w;if(Math.abs(e)>.002){T.crane.rotation.y+=e*(1-Math.exp(-dt*5));ren.shadowMap.needsUpdate=dirty=true}if(T.g.visible&&Math.abs(Math.sin((facing(T)-T.turn)/2))>.07)refresh(T)}
 {const d=(view==='room'?Math.min(1,Math.max(0,(P.y-2)/7)):0)-high;if(Math.abs(d)>.002){high+=d*(still?1:1-Math.exp(-dt*5));dirty=true}}
 const k=still?1:1-Math.exp(-dt*4.2);let mv=0;for(const i in P){const d=Q[i]-P[i];mv+=Math.abs(d);P[i]+=d*k}if(mv>.002){dirty=true;shade()}
 bits=bits.filter(b=>{b.l-=dt;b.v[1]-=b.g*dt;const dr=Math.exp(-dt*(b.g<0?3.4:.6));for(let i=0;i<3;i++){b.v[i]*=dr;b.p[i]+=b.v[i]*dt}return b.l>0}).slice(-260);
 const M=spare;bits.forEach((b,i)=>{const s=b.s*Math.min(1,b.l/b.m*2.2)*(b.g<0?1.6-.6*Math.min(1,b.l/b.m):1);M.makeScale(s,s,s).setPosition(...b.p);bitsM.setMatrixAt(i,M);bitsM.setColorAt(i,C.set(b.c))});bitsM.count=bits.length;bitsM.instanceMatrix.needsUpdate=true;bitsM.instanceColor.needsUpdate=true;
 const re=(t-ringAt)/.5;ring.visible=re<1&&!still;if(ring.visible){const s=R*1.02+re*1.7;ring.scale.set(s,1,s);ring.material.opacity=(1-re)*(look==='night'?1:.7);ring.material.color.set(look==='night'?'#ffb3f0':'#fff')}
 return act||crown||bits.length||ring.visible||towers.some(T=>T.mb.userData.wt.value<2)};
// after two minutes without a touch the people and marbles rest too; slept: how long they have rested in all
let lt=now(),lp=0,running=0;const up=()=>{touched=now();if(asleep){slept+=touched-asleep;asleep=0}};addEventListener('pointerdown',up,true);
// the whole picture, or, while only people and clouds move (they are on layer 1), a copy of the rest with its depths and just them on top
sun.layers.enable(1);hemi.layers.enable(1);cam.layers.enable(1);
const rest={ok:false,size:new THREE.Vector2()},whole=()=>{if(nf>.02&&!light)glowing();else ren.render(scene,cam)};
// after dark bright things glow: the picture is drawn with its full range of light, its bright parts are blurred at a small size, and both go to the
// screen in one step. Nothing of it exists by day
const FULL=new THREE.Vector2();let glow=null;const glowing=()=>{const s=ren.getDrawingBufferSize(FULL),w=vw*Math.min(ratio(),1.6)/2,h=vh*Math.min(ratio(),1.6)/2;if(!glow){const m=new THREE.ShaderMaterial({uniforms:{c:{value:null},b:{value:null}},depthTest:false,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D c,b;varying vec2 u;void main(){gl_FragColor=vec4(texelFetch(c,ivec2(gl_FragCoord.xy),0).rgb+texture2D(b,u).rgb,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m),all=new THREE.Scene();q.frustumCulled=false;all.add(q);
 glow={m,all,rt:new THREE.WebGLRenderTarget(s.x,s.y,{type:THREE.HalfFloatType,samples:most>2?2:4}),bloom:new UnrealBloomPass(new THREE.Vector2(w,h),.34,.5,.8),w:0,h:0,sink:new THREE.WebGLRenderTarget(1,1)};ren.setRenderTarget(glow.sink);Object.defineProperty(glow.sink,'texture',{get:()=>glow.rt.texture})} // sink: the pass reads the picture through it and has nothing to add to
 const{m,all,rt,bloom,sink}=glow;if(rt.width!==s.x||rt.height!==s.y)rt.setSize(s.x,s.y);if(glow.w!==w||glow.h!==h){glow.w=w;glow.h=h;bloom.setSize(w,h)}bloom.strength=.34*nf;
 ren.setRenderTarget(rt);ren.render(scene,cam);bloom.render(ren,null,sink);m.uniforms.c.value=rt.texture;m.uniforms.b.value=bloom.renderTargetsHorizontal[0].texture;ren.setRenderTarget(null);ren.render(all,cam)};
// shadows are soft: the shapes that throw them are two sizes simpler, and from far away they are drawn in every second picture only
{const S=ren.shadowMap,plain=S.render;S.render=(...a)=>{if(light)S.needsUpdate=false;if(!S.needsUpdate)return plain.apply(S,a);const was=[];for(const o of hung)o.visible=true;for(const T of towers)if(T.g.visible)for(const k in T.I){const m=T.I[k];if(m.count&&m.castShadow){was.push(m,m.geometry);m.geometry=fitting(m.userData.full,2)}}plain.apply(S,a);for(let i=0;i<was.length;i+=2)was[i].geometry=was[i+1];for(const o of hung)o.visible=false}}
let hung=[]; // parts of towers a picture stands for: they still throw shadows
// from far away the camera may slide a few steps before the shadows have to be drawn again: they cover more than can be seen
const lit={x:0,y:0,d:0},shade=()=>{if(lod>2&&Math.abs(P.x-lit.x)<4&&Math.abs(P.y-lit.y)<4&&Math.abs(P.d/lit.d-1)<.08)return;Object.assign(lit,{x:P.x,y:P.y,d:P.d});ren.shadowMap.needsUpdate=true};

/* ---- many towers: while the view slides, finished towers far away are pictures of themselves ---- */
// A picture is taken by the very camera that shows it, so it is the same as the tower, dot for dot. When the camera has moved so far that a
// detail would be off by about a dot it is taken again. At rest the real towers are drawn, and pictures get ready for the next move
const lens=new THREE.PerspectiveCamera(),film=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4}),print={s:new THREE.Scene(),m:new THREE.ShaderMaterial({uniforms:{c:{value:film.texture}},depthTest:false,depthWrite:false,blending:0,toneMapped:false,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D c;void main(){gl_FragColor=texelFetch(c,ivec2(gl_FragCoord.xy),0);}'})};
{const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),print.m);q.frustumCulled=false;print.s.add(q)}
const V1=new THREE.Vector3(),V2=new THREE.Vector3(),V3=new THREE.Vector3(),crop=new THREE.Matrix4(),WIDE=3.1,TALL=BASE+PER*RISE+1;
const Shot=T=>{const g=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(12),3)).setIndex([0,1,2,2,1,3]),rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false}),u={map:{value:rt.texture},was:{value:new THREE.Matrix4()},part:{value:new THREE.Vector2()},mid:{value:new THREE.Vector3()},to:{value:new THREE.Vector3()}};
 const m=new THREE.ShaderMaterial({uniforms:u,transparent:true,premultipliedAlpha:true,side:2,vertexShader:'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
  // its depth is that of the round back wall, so that marbles roll before it, and people walk before and behind it
  fragmentShader:`uniform sampler2D map;uniform mat4 was,projectionMatrix;uniform vec2 part;uniform vec3 mid,to;varying vec3 w;void main(){vec4 p=was*vec4(w,1.);vec4 t=texture2D(map,(p.xy/p.w*.5+.5)*part);if(t.a<.004)discard;
gl_FragColor=vec4(t.rgb/t.a,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor=vec4(gl_FragColor.rgb*t.a,t.a);vec3 o=w-mid;o.y=0.;vec4 f=projectionMatrix*viewMatrix*vec4(w+to*sqrt(max(0.,2.6-dot(o,o))),1.);gl_FragDepth=f.z/f.w*.5+.5;}`});
 const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.visible=false;scene.add(q);return T.shot={rt,q,u,ok:false,dir:new THREE.Vector3(),d:0,h:0}};
const middle=T=>V1.set(T.g.position.x,TALL/2,T.g.position.z),pace=()=>steps[level].r;
// how far off the picture of T is by now, 1 = as much as may be; too far: as good as none
const off=T=>{const s=T.shot;if(!s?.ok)return 99;V2.copy(cam.position).sub(middle(T));const d=V2.length(),h=vh*pace(),dots=h/2/d/Math.tan(cam.fov*Math.PI/360);return Math.max(V2.divideScalar(d).distanceTo(s.dir)*2.4*dots/.9,Math.abs(Math.log(h/d/(s.h/s.d)))/.05)};
// a phone that can't draw into such pictures always gets the real towers; found out once, before the first picture
let able=null;const canTake=()=>{if(able!==null)return able;const g=ren.getContext(),good=t=>{ren.setRenderTarget(t);return g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE},t=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false});able=(ren.extensions.has('EXT_color_buffer_float')||ren.extensions.has('EXT_color_buffer_half_float'))&&good(film)&&good(t);ren.setRenderTarget(null);t.dispose();return able};
const take=T=>{if(!canTake())return false;const s=T.shot||Shot(T),W=Math.round(vw*pace()),H=Math.round(vh*pace()),tx=T.g.position.x,tz=T.g.position.z;cam.updateMatrixWorld();let x0=9,x1=-9,y0=9,y1=-9;for(let i=0;i<8;i++){V1.set(tx+(i&1?WIDE:-WIDE),i&2?TALL:0,tz+(i&4?WIDE:-WIDE)).project(cam);x0=Math.min(x0,V1.x);x1=Math.max(x1,V1.x);y0=Math.min(y0,V1.y);y1=Math.max(y1,V1.y)}
 const a=Math.floor((x0+1)/2*W),b=Math.ceil((x1+1)/2*W),c=Math.floor((y0+1)/2*H),e=Math.ceil((y1+1)/2*H),w=b-a,h=e-c;if(w>2048||h>4096||w<2||h<2)return false;x0=a/W*2-1;x1=b/W*2-1;y0=c/H*2-1;y1=e/H*2-1;
 if(film.width<w||film.height<h)film.setSize(Math.max(film.width,w+16),Math.max(film.height,h+32));if(s.rt.width<w||s.rt.height<h||s.rt.width*s.rt.height>w*h*2)s.rt.setSize(w+8,h+16);
 crop.set(2/(x1-x0),0,0,-(x0+x1)/(x1-x0),0,2/(y1-y0),0,-(y0+y1)/(y1-y0),0,0,1,0,0,0,0,1);lens.projectionMatrix.multiplyMatrices(crop,cam.projectionMatrix);lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();lens.matrixAutoUpdate=false;lens.matrix.copy(cam.matrixWorld);lens.matrixWorldNeedsUpdate=true;
 const gone=scene.children.filter(o=>o.visible&&!o.isLight&&o!==T.g&&o!==sun.target),S=ren.shadowMap,sh=S.needsUpdate,roof=T.roof.children,up=T.g.visible;for(const o of gone)o.visible=false;T.g.visible=true;for(const o of roof)o.visible=o===T.neck;S.needsUpdate=false;scene.background=null;ren.setClearColor(0,0);
 film.viewport.set(0,0,w,h);film.scissor.set(0,0,w,h);film.scissorTest=true;ren.setRenderTarget(film);ren.render(scene,lens);print.m.uniforms.c.value=film.texture;s.rt.viewport.set(0,0,w,h);ren.setRenderTarget(s.rt);ren.render(print.s,lens);ren.setRenderTarget(null);
 for(const o of gone)o.visible=true;T.g.visible=up;for(const o of roof)o.visible=true;S.needsUpdate=sh;scene.background=skyT;ren.setClearColor(0,1);
 // the frame it hangs in: upright, through the middle of the tower, facing the camera
 const n=s.u.to.value.set(cam.position.x-tx,0,cam.position.z-tz).normalize();s.u.mid.value.set(tx,0,tz);const A=s.q.geometry.attributes.position;[[x0,y0],[x1,y0],[x0,y1],[x1,y1]].forEach(([x,y],i)=>{V1.set(x,y,.5).unproject(cam).sub(cam.position);const k=-(cam.position.x-tx)*n.x-(cam.position.z-tz)*n.z;V1.multiplyScalar(k/(V1.x*n.x+V1.z*n.z)).add(cam.position);A.setXYZ(i,V1.x,V1.y,V1.z)});A.needsUpdate=true;
 s.u.was.value.multiplyMatrices(lens.projectionMatrix,cam.matrixWorldInverse);s.u.part.value.set(w/s.rt.width,h/s.rt.height);s.dir.copy(cam.position).sub(middle(T));s.d=s.dir.length();s.dir.divideScalar(s.d);s.h=H;return s.ok=true};
const still3=T=>T.g.visible&&T.n===PER&&crown?.T!==T&&T.mb.userData.wt.value>=4&&Math.abs(T.want-T.spin)<.001;
// hangs up the pictures for one drawing and returns what takes them down again
const pictures=()=>{if(towers.length<2||!canTake())return null;cam.updateMatrixWorld();const L=towers.filter(still3).map(T=>[off(T),T]).sort((a,b)=>b[0]-a[0]),up=[];const m=Math.abs(Q.d-P.d)/P.d>.04?4:1;let n=ren.shadowMap.needsUpdate&&owed?0:1; // zooming fast: nobody sees a small difference; one picture at a time, and none together with new shadows
 for(const[e,T]of L){const ok=e<m||n>0&&n--&&take(T)||e<2.5*m;if(!ok)continue;for(const o of[...T.g.children,T.neck])if(o!==T.roof&&o.visible){o.visible=false;hung.push(o)}T.shot.q.visible=true;up.push(T.shot.q)}
 return()=>{for(const o of hung)o.visible=true;for(const q of up)q.visible=false;hung=[]}};
// at rest: one picture that is missing
const ready=()=>{if(lod<3||towers.length<2||!canTake())return;const T=towers.find(T=>still3(T)&&off(T)>=.5);if(T)take(T)};
// frame++: else three.js takes shapes for sent that the shadows of the last picture used, and what came since is missing for one picture
let owed=false;const draw=()=>{ren.info.render.frame++;place();rest.ok=false;const S=ren.shadowMap,back=lod>2?pictures():null;if(owed=S.needsUpdate&&lod>1&&!owed){S.needsUpdate=false;whole();S.needsUpdate=true}else whole();back?.()};
const keep=()=>{const s=ren.getDrawingBufferSize(new THREE.Vector2());if(!rest.quad||!s.equals(rest.size)){rest.size.copy(s);rest.color?.dispose();rest.deep?.dispose();rest.color=new THREE.FramebufferTexture(s.x,s.y);rest.deep=new THREE.WebGLRenderTarget(s.x,s.y,{depthTexture:new THREE.DepthTexture(s.x,s.y)});
  if(!rest.quad){rest.m=new THREE.ShaderMaterial({uniforms:{c:{value:null},d:{value:null}},depthFunc:1,toneMapped:false,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D c,d;void main(){ivec2 p=ivec2(gl_FragCoord.xy);gl_FragColor=vec4(texelFetch(c,p,0).rgb,1.);gl_FragDepth=texelFetch(d,p,0).r;}'});
   rest.quad=new THREE.Scene();const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),rest.m);q.frustumCulled=false;rest.quad.add(q);rest.dark=new THREE.MeshBasicMaterial({colorWrite:false})}rest.m.uniforms.c.value=rest.color;rest.m.uniforms.d.value=rest.deep.depthTexture}
 place();cam.layers.set(0);whole();ren.copyFramebufferToTexture(rest.color);
 scene.background=null;scene.overrideMaterial=rest.dark;ren.setRenderTarget(rest.deep);ren.render(scene,cam);ren.setRenderTarget(null);scene.overrideMaterial=null;scene.background=skyT;cam.layers.enable(1);rest.ok=true};
const quick=()=>{if(!rest.ok)keep();ren.render(rest.quad,cam);scene.background=null;ren.autoClear=false;cam.layers.set(1);ren.render(scene,cam);cam.layers.enable(0);ren.autoClear=true;scene.background=skyT};
// every shader is made with the first picture. Otherwise the tower stops for a moment at the first rest, the first umbrellas, the first confetti
// The browser makes them on the side and the page goes on meanwhile: drawn with at once they would stop it until all of them are there, 2 seconds on an iPad of the 7th generation.
// After dark the scene is drawn into a target, which needs other shaders than the canvas does, where the people are drawn at rest
const brew=(target,then)=>{let n=0;const end=()=>{if(!n++)then()},t=target?new THREE.WebGLRenderTarget(1,1):null;place();ren.setRenderTarget(t);ren.compileAsync(scene,cam).then(end,end);ren.setRenderTarget(null);t?.dispose();setTimeout(end,6000)};
// cooked: 2 = the first picture can be drawn. ripe: 2 = the picture at rest can be drawn too
let cooked=0,ripe=0;const cook=()=>{if(!cooked){cooked=1;brew(nf>.02&&!light,()=>{cooked=2;dirty=true})}return cooked>1},ripen=()=>{ripe=1;brew(false,()=>{ripe=2;dirty=true;if(slow)setTimeout(warm,2500)})};
// then, on a slow device and while nobody touches it, one picture each of what comes later: the other distance (only wide screens have both), and after dark the same without the glow. A graphics chip prepares a shader only
// when it draws with it, for each kind of target anew. The real picture follows at once, so none of these is ever seen
const warm=(i=0)=>{if(!running)return;const night=nf>.02&&!light,both=vw*SIZES[2]>5.7;if(!both&&i!==1){if(!i)warm(1);return}if(act||hover||morph||ptr.size||now()-touched<1.5){setTimeout(warm,400,i);return}
 const S=ren.shadowMap,want=S.needsUpdate;S.needsUpdate=false;if(i<1){corners(!away);whole()}else if(night){if(i>1)corners(!away);ren.render(scene,cam)}corners(away);S.needsUpdate=want;draw();if(i<2&&night)setTimeout(warm,400,i+1)};
const loop=(id,at)=>{if(id!==running)return;requestAnimationFrame(at=>loop(id,at));const t=now(),real=t-lt,dt=Math.min(.04,real);lt=t;if(asleep&&(act||hover||later.length||morph))up();shrink(calm?10:4);const lively=!asleep&&spinTops(t-slept,dt),crowd=!asleep&&folk(t),flowing=flowStep(t),busy=step(t,dt)||flowing||crowd;if(id!==running)return;
 measure(busy||dirty,real);if(at)on.frame?.(at,busy||dirty);if(!still)cloud.position.x=Math.sin(t*.03)*9;if(!cook())return;if(busy||dirty||owed){draw();lp=t;dirty=false;if(!ripe){ripen();on.first?.()}}else if(t-touched>120){if(!asleep)asleep=t}else if(lively||t-lp>(lod>3?.048:.032)){if(ripe>1&&towers.every(T=>T.mb.userData.wt.value>=4)){quick();ready()}else draw();lp=t}};

/* ---- hands: a sideways drag turns the tower, a tap goes close to its top and back ---- */
const ptr=new Map();let moved=0;
hands.addEventListener('pointerdown',e=>{wake();ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size===1)moved=fling=0});let fling=0,flingAt=0; // a finished tower goes on turning a little after a quick swipe
hands.addEventListener('pointermove',e=>{const o=ptr.get(e.pointerId);if(!o||hover||act||crown)return;const p=[e.clientX,e.clientY],dx=p[0]-o[0],dy=p[1]-o[1];moved+=Math.hypot(dx,dy);ptr.set(e.pointerId,p);if(moved<6||ptr.size>1)return;own=true;const u=P.d*Math.tan(cam.fov*Math.PI/360)*2/vh;
 if(view==='menu'&&towers.length>1){Q.x=Math.min(spot(towers.length-1)[0]+3,Math.max(-3,Q.x-dx*u));P.x=Q.x}else{towers[focus].want+=dx*.009;const q=now();fling+=(dx*.009/Math.max(.004,q-flingAt)-fling)*.4;flingAt=q}if(view==='room'){Q.y=Math.min(topY(towers[focus])+1,Math.max(1.5,Q.y+dy*u));P.y=Q.y}dirty=true});
hands.addEventListener('pointercancel',e=>ptr.delete(e.pointerId));hands.addEventListener('pointerleave',e=>ptr.delete(e.pointerId));
hands.addEventListener('pointerup',e=>{if(!ptr.delete(e.pointerId)||hover||act||crown||!won)return;const F=towers[focus];if(moved>5){if(F.top&&F.n===PER&&!ptr.size&&now()-flingAt<.06){F.want+=Math.max(-9,Math.min(9,fling*.32));dirty=true}return}
 // a tap on what stands on the tower
 if(view==='room'&&F.top&&F.n===PER&&e.clientY<(1-V1.set(F.g.position.x,F.roof.position.y+.3,F.g.position.z).project(cam).y)/2*vh){F.top.tap();if(vib())navigator.vibrate?.(8);return}
if(view==='room')aim('menu',curT());else{let best=1e9,b=0;for(const T of towers){const v=new THREE.Vector3(T.g.position.x,P.y,T.g.position.z).project(cam),d=Math.abs((v.x+1)/2*vw-e.clientX);if(d<best){best=d;b=T.t}}aim('room',b)}own=true});

/* ---- what the menu uses ---- */
let clock=0,first=true;const sync=()=>{if(now()-clock>30&&!morph&&!act){clock=now();setTime(clockNow())}};setInterval(()=>running&&sync(),5000);setInterval(()=>running&&!document.hidden&&sized(),500);
const sized=()=>{if(innerWidth&&(vw!==innerWidth||vh!==innerHeight)){resize();return true}};addEventListener('resize',()=>{if(running)sized()});
const start=()=>{sized();sync();if(!running){running=now()+1;lt=now();up();skip=60;again();dirty=true;loop(running)}},stop=()=>{running=0;on.still?.()};
const pad=(top,bottom)=>{if(pads[0]===top&&pads[1]===bottom)return;pads=[top,bottom];const p={...P};resize();Object.assign(P,p)};
// a level opens while the player has a view of their own: it is kept, and back() returns to it if no room came. At once if the scene stood still
// meanwhile, otherwise it glides there
const keepView=()=>{if(own)kept={...eye(),view,focus,turn:towers[focus].want}};
const back=()=>{const k=kept,T=k&&towers[k.focus];kept=null;if(!T)return;aim(k.view,k.focus);hold(k);T.want=k.turn+Math.round((T.spin-k.turn)/Math.PI/2)*Math.PI*2;if(!running){Object.assign(P,Q);T.spin=T.want;T.g.rotation.y=T.spin}};
const api={
 // the rooms in the order they were won, as game ids; known: see levels() in rules.js
 set(list,known){own=false;kept=null;seq=list.map(kindOf);lvl=levels(list,known);won=seq.length;reset();hangAll();const T=towers[curT()];slotSpin(T,Math.max(0,T.n-1));T.spin=T.want;T.g.rotation.y=T.spin},
 // the view between two levels: close to the top of the tower. A tap shows everything built. top and bottom: how many pixels of the screen the menu covers there
 menu(top,bottom){if(hover||act||crown||morph||later.length)reset();back();if(own)return pad(top,bottom),frame(),start();const v=won?'room':'menu';aim(v,curT());pad(top,bottom);aim(v,curT());if(first){first=false;Object.assign(P,Q)}start()},
 // level won: el, the level's element, shrinks to a block and lands. coins: what the shops pay for it; level: its number, from 0 (as in noted(), rules.js); two: it builds two rooms, one after the other. Resolves when the player can choose
 land(el,id,coins,top,bottom,level,two){kept=null;gain=coins;twin=two?1:0;more=two?()=>{if(act)finish();ahead(kindOf(id),still?.01:.3,level);after(still?.02:.32,()=>{const{T,l}=hover;hover=null;act={T,l,at:now(),fall:still?0:.3,hit:false}})}:null;ahead(kindOf(id),0,level);pad(top,bottom);wake();start();return new Promise(ok=>{done=ok;go(el,true,.52,()=>{const{T,l}=hover;hover=null;act={T,l,at:now()+.1,fall:still?0:.3,hit:false};after(.07,()=>el.style.visibility='hidden')})})},
 // level left without a win: it shrinks and flies off
 toss(el,top,bottom){keepView();ahead(seq[won]??seq[won-1]??0,0);pad(top,bottom);start();return new Promise(ok=>go(el,true,.36,()=>{el.style.visibility='hidden';if(hover){hover.away=true;hover.at=now()}after(.37,ok)}))},
 // the block of the next level comes. Resolves when it is there
 lift(id,top,bottom){keepView();if(act||crown||later.length||hover)reset();const near=view==='room'&&focus===Math.floor(won/PER)&&running,dur=still?.01:near?.55:1;ahead(kindOf(id),dur);pad(top,bottom);aim('room',curT());tone2(260,620,.22,.09,'sine');start();return new Promise(ok=>after(dur+.04,ok))},
 // ... and opens into el
 open(el){el.style.visibility='';return new Promise(ok=>go(el,false,.46,()=>{shape(el,0);ok()}))},
 stop,wake,tone:tone2,get running(){return!!running},get won(){return won},
 // for tests and demo.html
 setTime(h){clock=1e9;setTime(h)},T:{shrink,level:setLevel,get able(){return able},ready,shade,off,take,get pics(){return pictures},get lod(){return lod},get wanted(){return wanted.length},lean,build,folk,draw,quick,go(v){aim(v,curT());Object.assign(P,Q);place();folk(now())},towers,P,Q,ren,scene,get light(){return light},get sharp(){return[level,ratio()]},get view(){return view}},
};
Tower(0);resize();setTime(clockNow());clock=now();return api}
