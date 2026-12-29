// Simple physics at the hole. Only what falls in, and what is just too big to fit, is a real body; the rest stands still.
// A body is checked against the drawn hole with its real outline (shape.js): its points against ground and wall, and the rim
// against its sides, so things tip around the place where they touch the rim. Positions are corrected directly, speeds follow
// from that and are limited, so nothing can blow up. Lengths go by the size R of the hole.
import {DIR,hit,inside,shape,SL} from './shape.js';
const {min,max,hypot,sqrt,abs,sin,cos,PI,ceil,exp,atan2}=Math;
export const NEAR=1.1;      // up to this many hole sizes a thing can be wiggled in, bigger ones never
const G=30,STEP=1/200,RIMS=12;

// a thing as a body, standing as it is drawn
export function body(o){
  const s=shape(o.kind),c=cos(o.yaw),n=sin(o.yaw),r=o.r;
  return{s,r,f:1,x:o.x+(s.mx*c+s.mz*n)*r,y:(o.y||0)+s.c*r,z:o.z+(s.mz*c-s.mx*n)*r,qx:0,qy:sin(o.yaw/2),qz:0,qw:cos(o.yaw/2),vx:0,vy:0,vz:0,ax:0,ay:0,az:0,carry:0,work:0,still:0,out:0,awake:true};
}
export const up=b=>1-2*(b.qx*b.qx+b.qz*b.qz); // 1: stands, 0: lies on its side
// where the foot of the drawing goes
export function foot(b){
  const k=b.r*b.f,X=-b.s.mx*k,Y=-b.s.c*k,Z=-b.s.mz*k,{qx,qy,qz,qw}=b,a=2*(qy*Z-qz*Y),c=2*(qz*X-qx*Z),d=2*(qx*Y-qy*X);
  return[b.x+X+qw*a+qy*d-qz*c,b.y+Y+qw*c+qz*a-qx*d,b.z+Z+qw*d+qx*c-qy*a];
}
let tx=0,ty=0,tz=0;
const turned=(b,X,Y,Z)=>{const {qx,qy,qz,qw}=b,a=2*(qy*Z-qz*Y),c=2*(qz*X-qx*Z),d=2*(qx*Y-qy*X);tx=X+qw*a+qy*d-qz*c;ty=Y+qw*c+qz*a-qx*d;tz=Z+qw*d+qx*c-qy*a};
const back=(b,X,Y,Z)=>{const qx=-b.qx,qy=-b.qy,qz=-b.qz,qw=b.qw,a=2*(qy*Z-qz*Y),c=2*(qz*X-qx*Z),d=2*(qx*Y-qy*X);tx=X+qw*a+qy*d-qz*c;ty=Y+qw*c+qz*a-qx*d;tz=Z+qw*d+qx*c-qy*a};
function turn(b,x,y,z){const {qx:X,qy:Y,qz:Z,qw:W}=b;b.qx+=.5*(x*W+y*Z-z*Y);b.qy+=.5*(y*W+z*X-x*Z);b.qz+=.5*(z*W+x*Y-y*X);b.qw-=.5*(x*X+y*Y+z*Z);const l=1/hypot(b.qx,b.qy,b.qz,b.qw);b.qx*=l;b.qy*=l;b.qz*=l;b.qw*=l}
// push a body by d along n at the place r (from its middle); returns how hard
function push(b,rx,ry,rz,nx,ny,nz,d,share=1){
  const I=b.s.i,k=1/(b.r*b.r*b.f*b.f);back(b,ry*nz-rz*ny,rz*nx-rx*nz,rx*ny-ry*nx);
  const a=tx*I[0]*k,c=ty*I[1]*k,e=tz*I[2]*k,l=d/(1+tx*a+ty*c+tz*e);turned(b,a,c,e);
  const s=l*share;b.x+=nx*s;b.y+=ny*s;b.z+=nz*s;turn(b,tx*s,ty*s,tz*s);return l;
}
// ... and rub: takes away up to mu times that much of the way the place has slipped (sx, sz over what lies below)
function rub(b,rx,ry,rz,px,py,pz,nx,ny,nz,sx,sz,l,mu){
  let dx=b.x+rx-px-sx,dy=b.y+ry-py,dz=b.z+rz-pz-sz;const n=dx*nx+dy*ny+dz*nz;dx-=n*nx;dy-=n*ny;dz-=n*nz;const d=hypot(dx,dy,dz);if(d<1e-9)return;
  push(b,rx,ry,rz,-dx/d,-dy/d,-dz/d,min(d,mu*l*2));
}
// turning as a table, quicker when many points follow
const M=new Float64Array(9),U=new Float64Array(9);
function table(b,m){const {qx:x,qy:y,qz:z,qw:w}=b;m[0]=1-2*(y*y+z*z);m[1]=2*(x*y-z*w);m[2]=2*(x*z+y*w);m[3]=2*(x*y+z*w);m[4]=1-2*(x*x+z*z);m[5]=2*(y*z-x*w);m[6]=2*(x*z-y*w);m[7]=2*(y*z+x*w);m[8]=1-2*(x*x+y*y)}
const old={qx:0,qy:0,qz:0,qw:1};
// One step. me: the hole {x, z, R, vx, vz}; rim: how far it reaches in 48 directions, or nothing for a circle;
// eaten: it goes along with the hole and is drawn in; others: bodies it must not go through
export function move(b,me,dt,eaten,rim,others){
  const s=b.s,R=me.R,n=ceil(dt/STEP-.01),h=dt/n,r=b.r*b.f,p=s.p,cap=.07*R;
  const reach=(dx,dz)=>{if(!rim)return R;const a=(atan2(dz,dx)/(2*PI)+1)*48,i=a|0,f=a-i;return R*(rim[i%48]*(1-f)+rim[(i+1)%48]*f)};
  for(let q=0;q<n;q++){
    const left=(n-1-q)*h,X=me.x-me.vx*left,Z=me.z-me.vz*left,hx=me.vx*h,hz=me.vz*h;
    if(eaten)b.carry=min(1,b.carry+h*14);const cx=hx*b.carry,cz=hz*b.carry;b.x+=cx;b.z+=cz;
    b.vy-=G*R*h;
    if(eaten){const d=hypot(b.x-X,b.z-Z),k=70*h*max(0,1-max(0,R-r)*.8/(d+1e-9)),e=exp(-7*h);b.vx=(b.vx-(b.x-X)*k)*e;b.vz=(b.vz-(b.z-Z)*k)*e}
    const x0=b.x,y0=b.y,z0=b.z;old.qx=b.qx;old.qy=b.qy;old.qz=b.qz;old.qw=b.qw;
    b.x+=b.vx*h;b.y+=b.vy*h;b.z+=b.vz*h;turn(b,b.ax*h,b.ay*h,b.az*h);let hits=0;
    const far=hypot(b.x-X,b.z-Z);b.low=0;
    if(b.y<r*s.size){table(b,M);for(let j=0;j<p.length;j+=3){
      const a=p[j]*r,c=p[j+1]*r,e=p[j+2]*r,ry=M[3]*a+M[4]*c+M[5]*e,y=b.y+ry;if(y>=0)continue;const rx=M[0]*a+M[1]*c+M[2]*e,rz=M[6]*a+M[7]*c+M[8]*e;
      const dx=b.x+rx-X,dz=b.z+rz-Z,d=hypot(dx,dz),w=reach(dx,dz);if(d<w){if(y<b.low)b.low=y;continue}hits++;
      turned(old,a,c,e);const px=x0+tx,py=y0+ty,pz=z0+tz;
      if(d-w<-y||y<-.25*R&&far<R){const nx=-dx/d,nz=-dz/d,l=push(b,rx,ry,rz,nx,0,nz,min(cap,d-w));rub(b,rx,ry,rz,px,py,pz,nx,0,nz,hx-cx,hz-cz,l,.12)}
      else{const l=push(b,rx,ry,rz,0,1,0,min(cap,-y));if(!eaten)rub(b,rx,ry,rz,px,py,pz,0,1,0,0,0,l,.5)}
      table(b,M);
    }}
    // the rim against its sides and its bottom
    if(far<R*1.45+r&&b.y>-1.6*r){const mid=atan2(b.z-Z,b.x-X),span=r<R*.8?1.15*r/R:PI*.92;
      for(let j=0;j<RIMS;j++){const a=mid+((j+.5)/RIMS*2-1)*span,c=cos(a),e=sin(a),w=reach(c,e),rx=X+c*w-b.x,rz=Z+e*w-b.z,ry=-b.y;
        back(b,rx,ry,rz);if(!inside(s,tx/r,ty/r,tz/r))continue;const lx=tx,ly=ty,lz=tz,deep=hit.d*r;turned(b,-hit.x,-hit.y,-hit.z);let nx=tx,ny=ty,nz=tz;
        if(ny<.05&&nx*c+nz*e>0){nx=nz=0;ny=1} // never outwards: the ground is there
        hits++;const l=push(b,rx,ry,rz,nx,ny,nz,min(cap,deep));turned(old,lx,ly,lz);rub(b,rx,ry,rz,x0+tx,y0+ty,z0+tz,nx,ny,nz,hx-cx,hz-cz,l,eaten?.15:.35);
      }}
    if(others)for(const u of others){
      if(u===b)continue;const ur=u.r*u.f,m=r*2.2+ur*2.2;if(abs(u.x-b.x)>m||abs(u.z-b.z)>m||hypot(u.x-b.x,u.y-b.y,u.z-b.z)>r*b.s.size+ur*u.s.size)continue;
      let D=0,A=0,B=0,E=0,NX=0,NY=0,NZ=0;
      table(b,M);table(u,U);const X=b.x-u.x,Y=b.y-u.y,Z=b.z-u.z,k=1/ur,q=ur*u.s.size,qq=q*q;
      for(let j=0;j<p.length;j+=3){const a=p[j]*r,c=p[j+1]*r,e=p[j+2]*r,rx=M[0]*a+M[1]*c+M[2]*e,ry=M[3]*a+M[4]*c+M[5]*e,rz=M[6]*a+M[7]*c+M[8]*e,x=X+rx,y=Y+ry,z=Z+rz;if(x*x+y*y+z*z>qq)continue;
        if(!inside(u.s,(U[0]*x+U[3]*y+U[6]*z)*k,(U[1]*x+U[4]*y+U[7]*z)*k,(U[2]*x+U[5]*y+U[8]*z)*k)||hit.d*ur<=D)continue;D=hit.d*ur;NX=hit.x;NY=hit.y;NZ=hit.z;A=rx;B=ry;E=rz}
      if(D>0){turned(u,NX,NY,NZ);NX=tx;NY=ty;NZ=tz}
      if(D>0){const k=u.fixed?1:u.r**3/(u.r**3+b.r**3);push(b,A,B,E,NX,NY,NZ,min(cap*1.1,D),k);if(!u.fixed)push(u,b.x+A-u.x,b.y+B-u.y,b.z+E-u.z,-NX,-NY,-NZ,min(cap*1.1,D),1-k);hits++}
    }
    b.vx=(b.x-x0)/h;b.vy=(b.y-y0)/h;b.vz=(b.z-z0)/h;
    const {qx:x,qy:y,qz:z,qw:w}=b,{qx:a,qy:c,qz:e,qw:g}=old,sg=(w*g+x*a+y*c+z*e)<0?-2/h:2/h;b.ax=(-w*a+x*g-y*e+z*c)*sg;b.ay=(-w*c+x*e+y*g-z*a)*sg;b.az=(-w*e-x*c+y*a+z*g)*sg;
    b.vy=min(b.vy,1.2*R);const v=hypot(b.vx,b.vz),m=eaten?5*R:8*R;if(v>m){b.vx*=m/v;b.vz*=m/v}b.vy=max(b.vy,-14*R);
    const t=hypot(b.ax,b.ay,b.az),k=(t>8?8/t:1)*exp(-(hits?3:1.2)*h);b.ax*=k;b.ay*=k;b.az*=k;
  }
}
// A thing that is just too big: wiggling the hole below it works it in. It gets a little smaller for that, so that it really goes through.
export function squeeze(b,me,dt){
  const d=hypot(b.x-me.x,b.z-me.z),ax=me.vx-(b.hx??me.vx),az=me.vz-(b.hz??me.vz);b.hx=me.vx;b.hz=me.vz;
  const dips=b.y<b.s.c*b.r*.97||up(b)<.985;
  if(d<me.R||dips&&d<me.R+b.r)b.work=min(1,b.work+(dips?.12*dt:0)+.05*hypot(ax,az)/me.R);else b.work=max(0,b.work-dt*1.2);
  const f=1-.24*b.work;b.f+=max(-1.5*dt,min(1.5*dt,f-b.f));
}
// Its foot is caught in the hole, or it rides along like a lid: after a moment that counts as in, so nothing hangs there for good.
export const caught=(b,me,dt)=>(b.hang=b.low<-.04*me.R||hypot(me.vx,me.vz)>me.R&&hypot(b.vx-me.vx,b.vz-me.vz)<.3*me.R?(b.hang||0)+dt:0)>.8;
// Away from the hole it comes to rest, at the latest after two seconds. Returns true when it stands as before.
export function rest(o,b,dt){
  b.out+=dt;const e=exp(-b.out*5*dt);b.vx*=e;b.vz*=e;b.ax*=e;b.ay*=e;b.az*=e;
  const u=up(b),r=b.r*b.f;b.still=hypot(b.vx,b.vy,b.vz)<.15*r&&hypot(b.ax,b.ay,b.az)<.3?b.still+dt:0;
  if(b.f>.999&&b.out>.12&&u>.9994&&abs(b.y-b.s.c*r)<.02*r){o.yaw=2*atan2(b.qy,b.qw);const f=foot(b);o.x=f[0];o.z=f[2];o.b=null;return true}
  if(b.still>.3&&b.f>.999||b.out>2.5)b.awake=false; // it stays as it lies
  return false;
}
// How far a thing can tip around the line pv (along ux, uz from its middle) before it hits the rim or the wall, looking a little
// further than it is now. The hole's middle is d along that line and e beside it. Uses the whole outline, also where its sides pass the ground.
const TOP=1.1,A0=new Float64Array(SL*DIR),B0=new Float64Array(SL*DIR);
function room(s,r,yaw,ux,uz,pv,d,e,R,now){
  const c=cos(yaw),n=sin(yaw),lx=ux*c-uz*n,lz=ux*n+uz*c; // the same direction as the thing sees it
  for(let k=0;k<SL;k++)for(let i=0;i<DIR;i++){const w=s.w[k*DIR+i],a=i/DIR*2*PI,X=(s.x[k]+cos(a)*w)*r,Z=(s.z[k]+sin(a)*w)*r;A0[k*DIR+i]=X*lx+Z*lz-pv;B0[k*DIR+i]=X*lz-Z*lx-e}
  const fits=(t,R)=>{const C=cos(t),N=sin(t),RR=R*R;for(let i=0;i<DIR;i++){let a0=0,y0=0,b0=0;for(let k=0;k<SL;k++){
    const u=A0[k*DIR+i],h=s.y[k]*r,a=u*C+h*N+pv-d,y=h*C-u*N,b=B0[k*DIR+i];
    if(y<-1e-3*r&&u>0&&a*a+b*b>RR)return false;
    if(k&&y*y0<0&&u>0){const f=y0/(y0-y),q=a0+(a-a0)*f,g=b0+(b-b0)*f;if(q>pv-d+.02*r&&q*q+g*g>RR)return false}
    a0=a;y0=y;b0=b}}return true};
  let t=now;if(now<1e-3||fits(now,R*1.04)){for(let j=0;j<5&&fits(t+.02,R*.985);j++)t+=.02;return min(t,TOP)}
  do t-=.04;while(t>0&&!fits(t,R*.985));return max(0,t);
}
// What is too big to go through still tips: once its weight hangs over the hole, that end drops in, around the line where the rim
// crosses its foot, until it rests on the rim. When the hole leaves it comes up again. With no ground below its foot at all it dips
// in as far as its outline allows. o.a: angle, o.to: its direction, o.pv: distance of that line, o.dip
export function feel(o,me,dt,quiet){
  const s=shape(o.kind),R=me.R,dx=me.x-o.x,dz=me.z-o.z,d=hypot(dx,dz),rb=max(.12,s.base)*o.r;let want=0,dip=0,most=TOP;
  if(!quiet&&d<R+o.r&&d>1e-6){
    // the furthest place of the foot, towards the hole, that still has ground below it: that is where it turns
    const ux=dx/d,uz=dz/d,c=cos(o.yaw),n=sin(o.yaw);let pv=-9e9,end=-9e9;
    for(let q=0;q<s.low;q++)for(let j=0;j<DIR*2;j++){const i=j>>1,e=q*DIR,w=j&1?(s.w[e+i]+s.w[e+(i+1)%DIR])/2*.985:s.w[e+i],a=j/DIR*PI,X=(s.x[q]+cos(a)*w)*o.r,Z=(s.z[q]+sin(a)*w)*o.r,x=X*c+Z*n,z=Z*c-X*n,t=x*ux+z*uz;if(t>end)end=t;if(t>pv&&hypot(x-dx,z-dz)>=R*.99)pv=t} // flat things lie on more than their lowest slice
    if(pv>-9e8){
      const to=atan2(dx,dz);
      if(end-pv>1e-4*o.r&&!(o.a>.02&&cos(to-o.to)<.5)){ // is the hole on another side now, it first comes up again
        const mid=((s.mx*c+s.mz*n)*ux+(s.mz*c-s.mx*n)*uz)*o.r,t=max(0,min(1,1-(pv-mid)/(.6*max(end-mid,.1*o.r)))); // how much of its weight hangs over
        const k=o.a>.002?1-exp(-25*dt):1;o.to=to;o.pv=max(pv-.05*o.r,(o.pv??pv)+(pv-(o.pv??pv))*k);want=TOP*t*t*(3-2*t)*min(1,d/(.6*R));
      }
    }else{const room=R-rb-d;if(room>0){let y=0;for(let k=1;k<SL;k++){if(s.wd[k]*o.r>R-d){const a=s.wd[k-1]*o.r,b=s.wd[k]*o.r;y=(s.y[k-1]+(s.y[k]-s.y[k-1])*max(0,min(1,(R-d-a)/(b-a))))*o.r;break}y=s.y[k]*o.r}dip=min(y,room*.9,.35*R)}}
  }
  if(want>0||o.a>1e-3){const ux=sin(o.to),uz=cos(o.to);most=room(s,o.r,o.yaw,ux,uz,o.pv,dx*ux+dz*uz,dx*uz-dz*ux,R,o.a||0)}
  const a=o.a||0,v=max(-5,min(5,((o.av||0)+(want-a)*300*dt)*exp(-28*dt)));o.a=max(0,min(a+v*dt,max(most,a-14*dt)));o.av=o.a>0&&o.a<most?v:0;if(o.a<1e-4&&!want)o.a=o.av=0;
  const y=o.dip||0;if(dip<=y){o.dip=dip;o.dv=0}else{o.dv=min(6*R,(o.dv||0)+G*R*dt);o.dip=min(dip,y+o.dv*dt)}
}
