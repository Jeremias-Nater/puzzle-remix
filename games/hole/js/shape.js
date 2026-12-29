// The real outline of every kind of thing, for the physics at the hole: slices from bottom to top, each with its width in 16 directions.
import {KINDS,mesh} from './things.js';
const {min,max,hypot,cos,sin,PI,sqrt,atan2}=Math;
export const SL=8,DIR=16;const shapes=[],C=Array.from({length:DIR},(_,i)=>cos(i/DIR*2*PI)),S=Array.from({length:DIR},(_,i)=>sin(i/DIR*2*PI));
// {h height, c height of the middle of the weight, mx mz where it is, y heights of the slices, x z their middles, w widths, p points on the outline seen from the middle of the weight, i turning weights}
export function shape(kind){
  if(shapes[kind])return shapes[kind];
  const {P,I,h}=mesh(KINDS[kind],true),y=[],x=[],z=[],w=new Float64Array(SL*DIR);
  for(let k=0;k<SL;k++){
    const Y=k===0?h*.012:k===SL-1?h*.985:h*k/(SL-1),pts=[];y.push(k===0?0:k===SL-1?h:Y);
    for(let t=0;t<I.length;t+=3)for(let e=0;e<3;e++){const a=I[t+e]*3,b=I[t+(e+1)%3]*3,u=P[a+1]-Y,v=P[b+1]-Y;if(u*v>0||u===v)continue;const q=u/(u-v);pts.push(P[a]+(P[b]-P[a])*q,P[a+2]+(P[b+2]-P[a+2])*q)}
    if(!pts.length){x.push(0);z.push(0);continue}
    let x0=9,x1=-9,z0=9,z1=-9;for(let i=0;i<pts.length;i+=2){x0=min(x0,pts[i]);x1=max(x1,pts[i]);z0=min(z0,pts[i+1]);z1=max(z1,pts[i+1])}
    const cx=(x0+x1)/2,cz=(z0+z1)/2,s=C.map((c,d)=>{let b=0;for(let i=0;i<pts.length;i+=2)b=max(b,(pts[i]-cx)*c+(pts[i+1]-cz)*S[d]);return b});x.push(cx);z.push(cz);
    // from how far it reaches in every direction to the outline itself
    for(let d=0;d<DIR;d++){let b=9;for(let j=-3;j<=3;j++)b=min(b,s[(d+j+DIR)%DIR]/cos(j/DIR*2*PI));w[k*DIR+d]=max(.015,b)}
  }
  for(let k=0;k<SL;k++)if(!w[k*DIR]&&k){x[k]=x[k-1];z[k]=z[k-1];for(let d=0;d<DIR;d++)w[k*DIR+d]=w[(k-1)*DIR+d]}
  let m=0,c=0,mx=0,mz=0;for(let k=0;k<SL;k++){let a=0;for(let d=0;d<DIR;d++)a+=w[k*DIR+d]**2;if(k===0||k===SL-1)a/=2;m+=a;c+=a*y[k];mx+=a*x[k];mz+=a*z[k]}c=c/m*.92;mx/=m;mz/=m;
  const p=[];for(let k=0;k<SL;k++)for(let d=k%2;d<DIR;d+=2)p.push(x[k]+C[d]*w[k*DIR+d]-mx,y[k]-c,z[k]+S[d]*w[k*DIR+d]-mz);
  let xx=0,yy=0,zz=0;for(let i=0;i<p.length;i+=3){xx+=p[i]**2;yy+=p[i+1]**2;zz+=p[i+2]**2}const n=p.length/3,f=.75/n;xx*=f;yy*=f;zz*=f;const l=.05;
  let base=0,wide=0;for(let d=0;d<DIR;d++)base+=w[d]/DIR;const wd=y.map((_,k)=>{let b=0;for(let d=0;d<DIR;d++)b=max(b,hypot(x[k]+C[d]*w[k*DIR+d],z[k]+S[d]*w[k*DIR+d]));return b});
  let size=0;for(let i=0;i<p.length;i+=3)size=max(size,hypot(p[i],p[i+1],p[i+2]));
  return shapes[kind]={size,h,c,mx,mz,y,x,z,w,p:new Float64Array(p),i:[1/(yy+zz+l),1/(xx+zz+l),1/(xx+yy+l)],base,wd,low:max(1,y.filter(v=>v<=max(.12,h<1?.35*h:0,base<.1?.3:0)).length)};
}
// How deep a point (seen from the middle of the weight, size 1) lies inside, and the way out: hit.d, hit.x, hit.y, hit.z
export const hit={d:0,x:0,y:0,z:0};
export function inside(s,X,Y,Z){
  Y+=s.c;if(Y<=0||Y>=s.h)return false;X+=s.mx;Z+=s.mz;
  const q=Y/s.h*(SL-1),k=min(SL-2,q|0),f=q-k,cx=s.x[k]*(1-f)+s.x[k+1]*f,cz=s.z[k]*(1-f)+s.z[k+1]*f,dx=X-cx,dz=Z-cz,r=hypot(dx,dz);if(r>2.2)return false;
  const a=(atan2(dz,dx)/(2*PI)+1)*DIR,i=(a|0)%DIR,j=(i+1)%DIR,g=a-(a|0),w=s.w,lo=w[k*DIR+i]*(1-g)+w[k*DIR+j]*g,up=w[(k+1)*DIR+i]*(1-g)+w[(k+1)*DIR+j]*g,b=lo*(1-f)+up*f;if(r>=b)return false;
  const sl=(lo-up)/(s.h/(SL-1)),l=1/sqrt(1+sl*sl),side=(b-r)*l,top=s.h-Y; // the side leans in or out
  if(Y<side&&Y<=top){hit.d=Y;hit.x=hit.z=0;hit.y=-1}else if(top<side){hit.d=top;hit.x=hit.z=0;hit.y=1}
  else{const n=r>1e-9?l/r:0;hit.d=side;hit.x=n?dx*n:l;hit.y=sl*l;hit.z=dz*n}
  return true;
}
