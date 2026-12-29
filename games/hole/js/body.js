// The physics: every thing the hole or another moving thing touches is a rigid body with its real outline (shape.js), whatever its
// size. The ground has a round gap that moves; its rim and wall touch and drag things. Nothing is steered: weight, contact, friction
// and momentum decide. Small steps, positions are corrected directly and speeds follow from that. Everything else stands still and costs nothing.
import {DIR,hit,inside,shape} from './shape.js';
const {min,max,hypot,sqrt,abs,sin,cos,PI,ceil,exp,atan2}=Math;
const G=42,STEP=1/200,RIMS=12,GRIP=.5,EDGE=.18,RUB=.35; // gravity in hole sizes; friction on the ground, at the hole, between things
export const TINY=.2;       // things smaller than this many hole sizes roll like balls

// a thing as a body, standing as it is drawn
export function body(o,ball){
  const s=shape(o.kind),c=cos(o.yaw),n=sin(o.yaw),r=o.r;
  return{o,s,r,f:1,im:1/r**3,ball:ball?s.c*r:0,x:o.x+(s.mx*c+s.mz*n)*r,y:(o.y||0)+s.c*r,z:o.z+(s.mz*c-s.mx*n)*r,qx:0,qy:sin(o.yaw/2),qz:0,qw:cos(o.yaw/2),vx:0,vy:0,vz:0,ax:0,ay:0,az:0,
    X:0,Y:0,Z:0,o1:0,o2:0,o3:0,o4:1,still:0,jam:0,hits:0,awake:false};
}
export const up=b=>1-2*(b.qx*b.qx+b.qz*b.qz); // 1: stands, 0: lies on its side
let tx=0,ty=0,tz=0;
const turned=(b,X,Y,Z)=>{const {qx,qy,qz,qw}=b,a=2*(qy*Z-qz*Y),c=2*(qz*X-qx*Z),d=2*(qx*Y-qy*X);tx=X+qw*a+qy*d-qz*c;ty=Y+qw*c+qz*a-qx*d;tz=Z+qw*d+qx*c-qy*a};
const back=(b,X,Y,Z)=>{const qx=-b.qx,qy=-b.qy,qz=-b.qz,qw=b.qw,a=2*(qy*Z-qz*Y),c=2*(qz*X-qx*Z),d=2*(qx*Y-qy*X);tx=X+qw*a+qy*d-qz*c;ty=Y+qw*c+qz*a-qx*d;tz=Z+qw*d+qx*c-qy*a};
const before=(b,X,Y,Z)=>{const qx=b.o1,qy=b.o2,qz=b.o3,qw=b.o4,a=2*(qy*Z-qz*Y),c=2*(qz*X-qx*Z),d=2*(qx*Y-qy*X);tx=b.X+X+qw*a+qy*d-qz*c;ty=b.Y+Y+qw*c+qz*a-qx*d;tz=b.Z+Z+qw*d+qx*c-qy*a};
export function foot(b){const k=b.r*b.f;turned(b,-b.s.mx*k,-b.s.c*k,-b.s.mz*k);return[b.x+tx,b.y+ty,b.z+tz]} // where the foot of the drawing goes
function turn(b,x,y,z){const {qx:X,qy:Y,qz:Z,qw:W}=b;b.qx+=.5*(x*W+y*Z-z*Y);b.qy+=.5*(y*W+z*X-x*Z);b.qz+=.5*(z*W+x*Y-y*X);b.qw-=.5*(x*X+y*Y+z*Z);const l=1/hypot(b.qx,b.qy,b.qz,b.qw);b.qx*=l;b.qy*=l;b.qz*=l;b.qw*=l}
// how easily a body gives way at the place r (from its middle) along n; keeps how it would turn in jx, jy, jz
function ease(b,rx,ry,rz,nx,ny,nz){
  const I=b.s.i,k=b.im/(b.r*b.r*b.f*b.f);back(b,ry*nz-rz*ny,rz*nx-rx*nz,rx*ny-ry*nx);const a=tx*I[0]*k,c=ty*I[1]*k,e=tz*I[2]*k,w=b.im+tx*a+ty*c+tz*e;turned(b,a,c,e);b.jx=tx;b.jy=ty;b.jz=tz;return w;
}
const shift=(b,nx,ny,nz,l)=>{const k=l*b.im;b.x+=nx*k;b.y+=ny*k;b.z+=nz*k;turn(b,b.jx*l,b.jy*l,b.jz*l)};
// Contact of a body with the world at r: pushes it out by d along n, and rubs against a surface that moved by mx, mz.
// lx, ly, lz: the same place as the body sees it
function touch(b,rx,ry,rz,lx,ly,lz,nx,ny,nz,d,mx,mz,mu){
  const l=d/ease(b,rx,ry,rz,nx,ny,nz);shift(b,nx,ny,nz,l);b.hits++;
  turned(b,lx,ly,lz);const ax=tx,ay=ty,az=tz;before(b,lx,ly,lz);let sx=b.x+ax-tx-mx,sy=b.y+ay-ty,sz=b.z+az-tz-mz;const n=sx*nx+sy*ny+sz*nz;sx-=n*nx;sy-=n*ny;sz-=n*nz;const s=hypot(sx,sy,sz);if(s<1e-9)return;
  sx/=-s;sy/=-s;sz/=-s;const w=ease(b,ax,ay,az,sx,sy,sz);shift(b,sx,sy,sz,min(s/w,mu*l));
}
// turning as a table, quicker when many points follow
const M=new Float64Array(9),U=new Float64Array(9);
function table(b,m){const {qx:x,qy:y,qz:z,qw:w}=b;m[0]=1-2*(y*y+z*z);m[1]=2*(x*y-z*w);m[2]=2*(x*z+y*w);m[3]=2*(x*y+z*w);m[4]=1-2*(x*x+z*z);m[5]=2*(y*z-x*w);m[6]=2*(x*z-y*w);m[7]=2*(y*z+x*w);m[8]=1-2*(x*x+y*y)}
// two bodies: the points of b that are inside u push both apart, by weight. A sleeping one only gives way when it is woken.
function pair(b,u,cap,R){
  const r=b.r*b.f,ur=u.r*u.f,p=b.s.p,k=1/ur,q=ur*u.s.size,qq=q*q;
  table(b,M);table(u,U);
  for(let j=0;j<p.length;j+=3){
    const a=p[j]*r,c=p[j+1]*r,e=p[j+2]*r,rx=M[0]*a+M[1]*c+M[2]*e,ry=M[3]*a+M[4]*c+M[5]*e,rz=M[6]*a+M[7]*c+M[8]*e,x=b.x+rx-u.x,y=b.y+ry-u.y,z=b.z+rz-u.z;if(x*x+y*y+z*z>qq)continue;
    const lx=U[0]*x+U[3]*y+U[6]*z,ly=U[1]*x+U[4]*y+U[7]*z,lz=U[2]*x+U[5]*y+U[8]*z;if(!inside(u.s,lx*k,ly*k,lz*k))continue;
    const D=min(cap,hit.d*ur);turned(u,hit.x,hit.y,hit.z);press(b,u,rx,ry,rz,x,y,z,a,c,e,lx,ly,lz,tx,ty,tz,D,R);table(b,M);table(u,U);
  }
}
function press(b,u,rx,ry,rz,x,y,z,a,c,e,lx,ly,lz,nx,ny,nz,D,R){
  const mb=b.awake?1:0;let mu=u.awake?1:0;if(!mb||!mu){const v=b.awake?b:u;const w=hypot(v.vx,v.vy,v.vz);if(w>.2*R||w>.08*R&&D>.04*R){(b.awake?u:b).bump=1}}
  if(mb&&mu){const p=b.vx**2+b.vy**2+b.vz**2,q=u.vx**2+u.vy**2+u.vz**2;b.kick=max(b.kick,q);u.kick=max(u.kick,p)}
  const wb=mb&&ease(b,rx,ry,rz,nx,ny,nz),wu=mu&&ease(u,x,y,z,-nx,-ny,-nz),l=D/(wb+wu);if(mb){shift(b,nx,ny,nz,l);b.hits++}if(mu){shift(u,-nx,-ny,-nz,l);u.hits++}
  turned(b,a,c,e);const px=tx,py=ty,pz=tz;turned(u,lx,ly,lz);const vx=tx,vy=ty,vz=tz;let sx=b.x+px-u.x-vx,sy=b.y+py-u.y-vy,sz=b.z+pz-u.z-vz;before(b,a,c,e);sx-=tx;sy-=ty;sz-=tz;before(u,lx,ly,lz);sx+=tx;sy+=ty;sz+=tz;
  const n=sx*nx+sy*ny+sz*nz;sx-=n*nx;sy-=n*ny;sz-=n*nz;const s=hypot(sx,sy,sz);if(s<1e-9)return;sx/=-s;sy/=-s;sz/=-s;
  const fb=mb&&ease(b,px,py,pz,sx,sy,sz),fu=mu&&ease(u,vx,vy,vz,-sx,-sy,-sz),t=min(s/(fb+fu),RUB*l);if(mb)shift(b,sx,sy,sz,t);if(mu)shift(u,-sx,-sy,-sz,t);
}
const middle=(b,u)=>{ // small ones: a ball against a ball, or against an outline
  const big=u.ball?null:u;let nx=b.x-u.x,ny=b.y-u.y,nz=b.z-u.z,d;
  if(!big){const l=hypot(nx,ny,nz)||1;d=b.ball+u.ball-l;if(d<=0)return;nx/=l;ny/=l;nz/=l}
  else{const l=hypot(nx,nz)||1,k=1/(u.r*u.f);back(u,nx-nx/l*b.ball*.8,ny,nz-nz/l*b.ball*.8);if(!inside(u.s,tx*k,ty*k,tz*k))return;d=hit.d/k;turned(u,hit.x,hit.y,hit.z);nx=tx;ny=ty;nz=tz}
  const mb=b.awake?b.im:0,mu=u.awake?u.im:0;if(!mb||!mu)(mb?u:b).bump=1;const l=d/(mb+mu||1);b.x+=nx*l*mb;b.y+=ny*l*mb;b.z+=nz*l*mb;u.x-=nx*l*mu;u.y-=ny*l*mu;u.z-=nz*l*mu;
};
// All awake bodies for dt. me: the hole {x, z, R, vx, vz}; rim: how far it reaches in 48 directions, or nothing for a circle; pairs: [b, u, b, u, ...]
export function run(list,pairs,me,dt,rim){
  const R=me.R,n=ceil(dt/STEP-.01),h=dt/n,cap=.05*R;
  const reach=(dx,dz)=>{if(!rim)return R;const a=(atan2(dz,dx)/(2*PI)+1)*48,i=a|0,f=a-i;return R*(rim[i%48]*(1-f)+rim[(i+1)%48]*f)};
  for(let q=0;q<n;q++){
    const left=(n-1-q)*h,X=me.x-me.vx*left,Z=me.z-me.vz*left,hx=me.vx*h,hz=me.vz*h;
    for(const b of list){b.X=b.x;b.Y=b.y;b.Z=b.z;b.o1=b.qx;b.o2=b.qy;b.o3=b.qz;b.o4=b.qw;b.hits=0;b.low=0;b.kick=0;b.vy-=G*R*h;b.x+=b.vx*h;b.y+=b.vy*h;b.z+=b.vz*h;turn(b,b.ax*h,b.ay*h,b.az*h)}
    for(let i=0;i<pairs.length;i+=2){const b=pairs[i],u=pairs[i+1];if(b.ball)middle(b,u);else if(u.ball)middle(u,b);else{const m=b.r*b.s.size+u.r*u.s.size;if(hypot(b.x-u.x,b.y-u.y,b.z-u.z)<m){pair(b,u,cap,R);pair(u,b,cap,R)}}}
    for(const b of list){
      const dX=b.x-X,dZ=b.z-Z,far=hypot(dX,dZ);
      if(b.ball){ // ground, rim and wall for a ball
        const w=reach(dX,dZ),B=b.ball*b.f;if(b.y<B&&far>=w&&b.y>-.5*B){b.y=B;b.hits++;const v=hypot(b.x-b.X,b.z-b.Z),k=max(0,1-GRIP*G*R*h*h/(v+1e-12)*.4);b.x=b.X+(b.x-b.X)*k;b.z=b.Z+(b.z-b.Z)*k}
        else if(b.y<B&&far>w-B){const g=w-far,c=dX/(far||1),e=dZ/(far||1);if(b.y>0){const l=hypot(g,b.y)||1,d=B-l;if(d>0){b.x-=c*g/l*d;b.z-=e*g/l*d;b.y+=b.y/l*d;b.hits++}}else{const d=B-g;b.x-=c*d;b.z-=e*d;b.hits++}}
        continue;
      }
      const s=b.s,r=b.r*b.f,p=s.p;
      if(b.y<r*s.size){table(b,M);for(let j=0;j<p.length;j+=3){
        const a=p[j]*r,c=p[j+1]*r,e=p[j+2]*r,ry=M[3]*a+M[4]*c+M[5]*e,y=b.y+ry;if(y>=0)continue;const rx=M[0]*a+M[1]*c+M[2]*e,rz=M[6]*a+M[7]*c+M[8]*e,dx=b.x+rx-X,dz=b.z+rz-Z,d=hypot(dx,dz),w=reach(dx,dz);if(d<w){if(y<b.low)b.low=y;continue}
        if(d-w<-y||y<-.25*R&&far<R)touch(b,rx,ry,rz,a,c,e,-dx/d,0,-dz/d,min(cap,d-w),hx,hz,EDGE);else touch(b,rx,ry,rz,a,c,e,0,1,0,min(cap,-y),0,0,GRIP);table(b,M);
      }}
      // the rim against its sides and its bottom
      if(far<R*1.45+r*s.size&&b.y>-s.size*r){const round=r>R*.8&&far<R*.6,mid=round?0:atan2(dZ,dX),span=r<R*.8?1.15*r/R:round?PI:PI*.92; // over the middle the places stay put, or it would tremble
        
        for(let j=0;j<RIMS;j++){const a=mid+((j+.5)/RIMS*2-1)*span,c=cos(a),e=sin(a),w=reach(c,e),rx=X+c*w-b.x,rz=Z+e*w-b.z,ry=-b.y;
          back(b,rx,ry,rz);if(!inside(s,tx/r,ty/r,tz/r))continue;const lx=tx,ly=ty,lz=tz,deep=hit.d*r;turned(b,-hit.x,-hit.y,-hit.z);let nx=tx,ny=ty,nz=tz;
          if(ny<.05&&nx*c+nz*e>0){nx=nz=0;ny=1} // never outwards: the ground is there
          touch(b,rx,ry,rz,lx,ly,lz,nx,ny,nz,min(cap,deep),hx,hz,EDGE)}
      }
    }
    for(const b of list){
      const ux=b.vx,uy=b.vy,uz=b.vz,wx=b.ax,wy=b.ay,wz=b.az;b.vx=(b.x-b.X)/h;b.vy=(b.y-b.Y)/h;b.vz=(b.z-b.Z)/h;if(b.hits){const e=b.vx*ux+b.vy*uy+b.vz*uz;if(e<0){const k=e/(ux*ux+uy*uy+uz*uz);b.vx-=ux*k;b.vy-=uy*k;b.vz-=uz*k}} // a contact stops, it does not throw back
      if(b.vy>R)b.vy=R;const v=hypot(b.vx,b.vz),top=max(4*R,1.1*hypot(me.vx,me.vz));if(v>top){b.vx*=top/v;b.vz*=top/v}
      if(b.ball){if(b.hits){const B=b.ball,k=exp(-(v<.6*R?9:1.2)*h);b.vx*=k;b.vz*=k;b.ax=b.vz/B;b.az=-b.vx/B}const t=hypot(b.ax,b.ay,b.az);if(t>14){b.ax*=14/t;b.ay*=14/t;b.az*=14/t}continue}
      const {qx:x,qy:y,qz:z,qw:w,o1:a,o2:c,o3:e,o4:g}=b,sg=(w*g+x*a+y*c+z*e)<0?-2/h:2/h;b.ax=(-w*a+x*g-y*e+z*c)*sg;b.ay=(-w*c+x*e+y*g-z*a)*sg;b.az=(-w*e-x*c+y*a+z*g)*sg;if(b.hits){const e=b.ax*wx+b.ay*wy+b.az*wz;if(e<0){const k=e/(wx*wx+wy*wy+wz*wz);b.ax-=wx*k;b.ay-=wy*k;b.az-=wz*k}}
      if(b.hits){const I=3*b.r*b.r/(b.s.i[0]+b.s.i[1]+b.s.i[2]),had=max(ux*ux+uy*uy+uz*uz+I*(wx*wx+wy*wy+wz*wz),1.2*(me.vx**2+me.vz**2),b.kick),has=b.vx**2+b.vy**2+b.vz**2+I*(b.ax**2+b.ay**2+b.az**2);if(has>had){const k=sqrt(had/has);b.vx*=k;b.vy*=k;b.vz*=k;b.ax*=k;b.ay*=k;b.az*=k}} // no speed out of nothing
      const t=hypot(b.ax,b.ay,b.az),k=(t>14?14/t:1)*exp(-(b.hits?1.6:.3)*h);b.ax*=k;b.ay*=k;b.az*=k;if(b.hits){const k=exp(-(v<.6*R&&!b.o.gone?9:.8)*h);b.vx*=k;b.vz*=k;if(v<.6*R){b.ax*=k;b.ay*=k;b.az*=k}} // rolling slowly it comes to rest
    }
  }
}
