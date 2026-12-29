// Simple physics for the things right at the hole. Everything else on the ground stands still and costs nothing.
// A thing is a rigid body with about 30 points on its outline. The only solid thing is the ground with the round hole in it:
// a point below the ground is pushed up, or back into the hole if that is nearer. Positions are corrected directly and speeds
// are worked out afterwards and limited, so nothing can blow up or fly away. Lengths go by the size R of the hole.
import {KINDS,mesh} from './things.js';
const {min,max,hypot,sqrt,abs,sin,cos,PI,ceil,exp,atan2}=Math;
export const NEAR=1.2;     // up to this many hole sizes a thing can be wiggled in, bigger ones never
export const G=24;         // gravity, in hole sizes per second squared
const STEP=1/85,shapes=[];

// the outline of a kind (size 1): the middle of its weight is the origin
export function shape(kind){
  if(shapes[kind])return shapes[kind];
  const {P,h}=mesh(KINDS[kind],true),c=h*.4,p=[];
  const ring=(n,lo,hi,y,least,k=1)=>{for(let i=0;i<n;i++){const a=i/n*2*PI,x=cos(a),z=sin(a);let b=0;for(let j=0;j<P.length;j+=3)if(P[j+1]>=lo*h&&P[j+1]<=hi*h)b=max(b,P[j]*x+P[j+2]*z);
    // the widest place in this direction, but no further than the corners next to it allow
    b=max(least,b*(n>8?.97:.93))*k;p.push(x*b,y*h-c,z*b)}};
  ring(10,0,.25,0,.34);ring(5,0,.25,0,.34,.5);ring(8,.25,.75,.5,.1);ring(8,.75,1,.97,.08);
  return shapes[kind]={p:new Float64Array(p),c,i:1/(.22+h*h/11)};
}
const body=o=>({py:(o.y||0)+shape(o.kind).c*o.r,x:0,y:sin(o.yaw/2),z:0,w:cos(o.yaw/2),vx:0,vy:0,vz:0,a:0,b:0,c:0,still:0,out:0,work:0,drag:0,free:0,on:true});
export const wake=o=>{const b=o.b||(o.b=body(o));if(!b.on){b.on=true;b.still=b.out=0;b.hx=undefined}return b};
const turn=(b,x,y,z)=>{ // turn by a small rotation, in the world's directions
  const {x:X,y:Y,z:Z,w:W}=b;b.x+=.5*(x*W+y*Z-z*Y);b.y+=.5*(y*W+z*X-x*Z);b.z+=.5*(z*W+x*Y-y*X);b.w-=.5*(x*X+y*Y+z*Z);const l=1/hypot(b.x,b.y,b.z,b.w);b.x*=l;b.y*=l;b.z*=l;b.w*=l};
export const spin=(b,dt)=>turn(b,b.a*dt,b.b*dt,b.c*dt);
export const upright=b=>1-2*(b.x*b.x+b.z*b.z); // 1: stands, 0: lies on its side, -1: on its head
// where to draw it: the foot of the thing, for a size that may be smaller than its own
export function foot(o,r=o.r){const b=o.b,c=shape(o.kind).c*r;return[o.x-2*(b.x*b.y-b.w*b.z)*c,b.py-upright(b)*c,o.z-2*(b.y*b.z+b.w*b.x)*c]}

// One step for a thing. me: the hole {x, z, R, vx, vz}; fits: it is meant to fall in. Returns true once it is in.
export function move(o,me,fits,dt){
  const b=o.b,{p,i:I}=shape(o.kind),r=o.r,r2=r*r,R=me.R,tips=b.py<shape(o.kind).c*r*.97||upright(b)<.98;
  // a tight thing that hangs on the rim and is dragged along is let go after a moment
  if(b.free>0)b.free-=dt;else if(!fits&&tips&&hypot(b.vx,b.vz)>1.5*R){if((b.drag+=dt)>.45){b.free=.7;b.drag=0}}else b.drag=max(0,b.drag-dt*2);
  const big=!fits&&(r>R*NEAR||b.free>0),n=ceil(dt/STEP),h=dt/n,iI=I/r2;
  const d0=hypot(me.x-o.x,me.z-o.z),inside=d0<R;
  // how much of it has been worked in: quickly by moving the hole to and fro, slowly by itself, so nothing stays stuck
  const ax=me.vx-(b.hx===undefined?me.vx:b.hx),az=me.vz-(b.hx===undefined?me.vz:b.hz);b.hx=me.vx;b.hz=me.vz;
  if(big)b.work=0;else if(inside||fits&&tips)b.work=min(1,b.work+(fits?(inside?1.6:3)*dt:(tips?.5*dt:0)+.045*hypot(ax,az)/R));else b.work=max(0,b.work-dt*.7);
  const wide=R*(big?.98:fits?1.2+.5*b.work:(.9+.34*b.work)),floor=-min(.3*R,.22*r);
  const vmax=13*R,wmax=11,slow=exp(-3*h),fric=exp(-9*h);
  for(let s=0;s<n;s++){
    b.vy-=G*R*h;
    // the hole draws at the part that hangs over it, so big things rock on the edge
    if(big&&d0<r+R*.5){const k=G*R*h*1.3*iI*(d0<r?1:max(0,1-(d0-r)/(R*.5)))*min(1,R*1.6/r);b.a+=-(me.z-o.z)*k*-1;b.c+=-(me.x-o.x)*k}
    if(big){ // it stands firm: the further it leans, the harder it swings back
      const k=G*R/r*h*2.2,e=exp(-10*h);b.a=(b.a-2*(b.y*b.z+b.w*b.x)*k)*e;b.b*=e;b.c=(b.c+2*(b.x*b.y-b.w*b.z)*k)*e}
    const X=o.x,Y=b.py,Z=o.z,qx=b.x,qy=b.y,qz=b.z,qw=b.w;
    o.x+=b.vx*h;b.py+=b.vy*h;o.z+=b.vz*h;spin(b,h);
    let hits=0;const lift=(big?.035:.1)*R;
    for(let j=0;j<p.length;j+=3){
      const lx=p[j]*r,ly=p[j+1]*r,lz=p[j+2]*r,{x,y,z,w}=b,tx=2*(y*lz-z*ly),ty=2*(z*lx-x*lz),tz=2*(x*ly-y*lx);
      const rx=lx+w*tx+y*tz-z*ty,ry=ly+w*ty+z*tx-x*tz,rz=lz+w*tz+x*ty-y*tx,py=b.py+ry;if(py>=0)continue;
      const dx=o.x+rx-me.x,dz=o.z+rz-me.z,d=hypot(dx,dz);let nx=0,ny=0,nz=0,deep;
      if(d<wide){if(!big||py>floor)continue;ny=1;deep=floor-py}
      else if(big||-py<d-wide){ny=1;deep=-py}
      else{nx=-dx/d;nz=-dz/d;deep=d-wide}
      hits++;deep=min(deep,lift);
      const cx=ry*nz-rz*ny,cy=rz*nx-rx*nz,cz=rx*ny-ry*nx,l=deep/(1+(cx*cx+cy*cy+cz*cz)*iI);
      o.x+=nx*l;b.py+=ny*l;o.z+=nz*l;turn(b,cx*l*iI,cy*l*iI,cz*l*iI);
    }
    b.vx=(o.x-X)/h;b.vy=(b.py-Y)/h;b.vz=(o.z-Z)/h;
    // the turn since the start of the step
    const {x,y,z,w}=b,sg=(w*qw+x*qx+y*qy+z*qz)<0?-2/h:2/h;b.a=(-w*qx+x*qw-y*qz+z*qy)*sg;b.b=(-w*qy+x*qz+y*qw-z*qx)*sg;b.c=(-w*qz-x*qy+y*qx+z*qw)*sg;
    const f=hits?fric:1;b.vx*=f;b.vz*=f;b.vy=min(b.vy,(big?.7:1.6)*R);const g=hits?slow:1;b.a*=g;b.b*=g*f;b.c*=g;
    let v=hypot(b.vx,b.vz);if(v>vmax*.7){v=vmax*.7/v;b.vx*=v;b.vz*=v}b.vy=max(b.vy,-vmax);v=hypot(b.a,b.b,b.c);if(v>wmax){v=wmax/v;b.a*=v;b.b*=v;b.c*=v}
  }
  return !big&&b.py<-.12*R&&hypot(me.x-o.x,me.z-o.z)<R*1.02;
}
// Away from the hole a thing comes to rest, at the latest after about two seconds. Returns true when it stands as it did before.
export function calm(o,dt){
  const b=o.b,u=upright(b);b.out+=dt;const c=shape(o.kind).c*o.r;
  if(b.out>.15&&(o.walk||u>.8)){const k=1-exp(-(4+b.out*6)*dt),l=hypot(b.y,b.w)||1;b.x+=(0-b.x)*k;b.y+=(b.y/l-b.y)*k;b.z+=(0-b.z)*k;b.w+=(b.w/l-b.w)*k;const m=1/hypot(b.x,b.y,b.z,b.w);b.x*=m;b.y*=m;b.z*=m;b.w*=m;b.py+=(c-b.py)*k*(upright(b)>.98?1:0)}
  const e=exp(-b.out*4*dt);b.vx*=e;b.vz*=e;b.a*=e;b.b*=e;b.c*=e;
  b.still=hypot(b.vx,b.vy,b.vz)<o.r*.12&&hypot(b.a,b.b,b.c)<.25?b.still+dt:0;
  if(upright(b)>.9995&&abs(b.py-c)<o.r*.02&&b.out>.2){o.yaw=2*atan2(b.y,b.w);if(o.walk)o.dir=o.yaw;o.b=null;return true}
  if(b.still>.25||b.out>2.2&&b.py>0)b.on=false; // it stays as it lies
  return false;
}
