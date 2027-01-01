// The ray work of bake.mjs, one worker per core. A tree of boxes over all triangles, closest hit and any hit, without making garbage.
import {parentPort,workerData as W} from 'worker_threads';
const {P,A,n}=W,F=Math.fround;                                                // P: nine numbers a triangle, A: its colour (three)
/* ---------- tree ---------- */
const N0=new Float32Array(W.B0),I0=new Int32Array(W.B1),T=new Int32Array(W.B2),S=new Int32Array(64);      // box of a node: 6 numbers; I0: first triangle or right child, count
/** Closest hit from o along d within far: writes H.t, H.i. any: the first best one will do. */
const H={t:0,i:-1};
function shoot(ox,oy,oz,dx,dy,dz,far,any){const ix=1/dx,iy=1/dy,iz=1/dz;let sp=0,k=0,t=far,hit=-1;
 for(;;){const b=k*6;let a0=(N0[b]-ox)*ix,a1=(N0[b+3]-ox)*ix,lo=Math.min(a0,a1),hi=Math.max(a0,a1);a0=(N0[b+1]-oy)*iy;a1=(N0[b+4]-oy)*iy;lo=Math.max(lo,Math.min(a0,a1));hi=Math.min(hi,Math.max(a0,a1));a0=(N0[b+2]-oz)*iz;a1=(N0[b+5]-oz)*iz;lo=Math.max(lo,Math.min(a0,a1));hi=Math.min(hi,Math.max(a0,a1));
  if(hi>=Math.max(lo,0)&&lo<t){const c=I0[k*2+1];if(c===0){S[sp++]=I0[k*2];k++;continue}
   for(let j=I0[k*2],e=j+c;j<e;j++){const q=T[j]*9,ax=P[q],ay=P[q+1],az=P[q+2],ux=P[q+3]-ax,uy=P[q+4]-ay,uz=P[q+5]-az,vx=P[q+6]-ax,vy=P[q+7]-ay,vz=P[q+8]-az,px=dy*vz-dz*vy,py=dz*vx-dx*vz,pz=dx*vy-dy*vx,det=ux*px+uy*py+uz*pz;if(det<1e-9&&det>-1e-9)continue;
    const f=1/det,sx=ox-ax,sy=oy-ay,sz=oz-az,u=f*(sx*px+sy*py+sz*pz);if(u<0||u>1)continue;const qx=sy*uz-sz*uy,qy=sz*ux-sx*uz,qz=sx*uy-sy*ux,v=f*(dx*qx+dy*qy+dz*qz);if(v<0||u+v>1)continue;const s=f*(vx*qx+vy*qy+vz*qz);if(s>1e-4&&s<t){t=s;hit=T[j];if(any)return true}}}
  if(!sp)break;k=S[--sp]}
 H.t=t;H.i=hit;return hit>=0}
/* ---------- light ---------- */
const {o,c,d,sun,sunE,air,lamps,DIR}=W,[nx,ny,nz]=d,K=DIR.length/3,cell=(x,y,z)=>x+nx*(y+ny*z);
const sky=(x,y,z,out)=>{const e=x*sun[0]+y*sun[1]+z*sun[2],b=[1,y,y*y,y*y*y,e,e*e,e*e*e,e*y,e*y*y];for(let k=0;k<3;k++){let s=0;for(let i=0;i<9;i++)s+=b[i]*air[i][k];out[k]=Math.max(0,s)*Math.PI}};
const G=[0,0,0];
/** One layer. First round: which spots lie inside a thing, how much sky they see. Second: what the things around them throw back, two bounces, since the sky's share at the place hit comes from the first round. */
parentPort.on('message',({z,round,open})=>{const R=new Float32Array(nx*ny*8);
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const w=(x+nx*y)*8,px=o[0]+(x+.5)*c,py=o[1]+(y+.5)*c,pz=o[2]+(z+.5)*c;
  let up=0,all=0,back=0,r=0,g=0,b=0,vx=0,vy=0,vz=0,near=99;
  if(round===2&&open[cell(x,y,z)]<0)continue;
  for(let k=0;k<K;k++){const dx=DIR[k*3],dy=DIR[k*3+1],dz=DIR[k*3+2];if(round===1&&k%2)continue;if(dy>0)all+=dy;
   if(!shoot(px,py,pz,dx,dy,dz,140)){if(dy>0)up+=dy;continue}
   const q=H.i*9,t=H.t;near=Math.min(near,t);let mx=(P[q+4]-P[q+1])*(P[q+8]-P[q+2])-(P[q+5]-P[q+2])*(P[q+7]-P[q+1]),my=(P[q+5]-P[q+2])*(P[q+6]-P[q])-(P[q+3]-P[q])*(P[q+8]-P[q+2]),mz=(P[q+3]-P[q])*(P[q+7]-P[q+1])-(P[q+4]-P[q+1])*(P[q+6]-P[q]);const l=1/Math.hypot(mx,my,mz);mx*=l;my*=l;mz*=l;const i=H.i;
   if(mx*dx+my*dy+mz*dz>0){if(t<30)back++;if(W.two[i]){mx=-mx;my=-my;mz=-mz}else continue}
   if(round===1)continue;
   const hx=px+dx*t+mx*.01,hy=py+dy*t+my*.01,hz=pz+dz*t+mz*.01;let er=0,eg=0,eb=0;
   const s=mx*sun[0]+my*sun[1]+mz*sun[2];if(s>0&&!shoot(hx,hy,hz,sun[0],sun[1],sun[2],140,true)){er+=sunE[0]*s;eg+=sunE[1]*s;eb+=sunE[2]*s}
   const ux=Math.floor((hx+mx*.3-o[0])/c),uy=Math.floor((hy+my*.3-o[1])/c),uz=Math.floor((hz+mz*.3-o[2])/c),f=ux>=0&&uy>=0&&uz>=0&&ux<nx&&uy<ny&&uz<nz?Math.abs(open[cell(ux,uy,uz)]):1;sky(mx,my,mz,G);er+=G[0]*f;eg+=G[1]*f;eb+=G[2]*f;
   for(const e of lamps){const ax=e[0]-hx,ay=e[1]-hy,az=e[2]-hz,D=Math.hypot(ax,ay,az);if(D>=e[6])continue;const nl=(mx*ax+my*ay+mz*az)/D;if(nl<=0||shoot(hx,hy,hz,ax/D,ay/D,az/D,D-.35,true))continue;const q4=(D/e[6])**4,a=Math.max(0,1-q4)**2/Math.max(D**e[7],.01)*nl;er+=e[3]*a;eg+=e[4]*a;eb+=e[5]*a}
   er*=A[i*3]/Math.PI;eg*=A[i*3+1]/Math.PI;eb*=A[i*3+2]/Math.PI;r+=er;g+=eg;b+=eb;const Y=.3*er+.6*eg+.1*eb;vx+=Y*dx;vy+=Y*dy;vz+=Y*dz}
  if(round===1){R[w]=back*2/K>.22?-1:up/all;R[w+1]=near;continue}
  const q=Math.PI/K;r*=q;g*=q;b*=q;vx*=q;vy*=q;vz*=q;
  for(const e of lamps){const ax=e[0]-px,ay=e[1]-py,az=e[2]-pz,D=Math.max(.3,Math.hypot(ax,ay,az));if(D>=e[6]||shoot(px,py,pz,ax/D,ay/D,az/D,D-.35,true))continue;const q4=(D/e[6])**4,a=Math.max(0,1-q4)**2/Math.max(D**e[7],.01)/4;r+=e[3]*a;g+=e[4]*a;b+=e[5]*a;const Y=(.3*e[3]+.6*e[4]+.1*e[5])*a;vx+=Y*ax/D;vy+=Y*ay/D;vz+=Y*az/D}
  R[w]=r;R[w+1]=g;R[w+2]=b;R[w+3]=up/all;R[w+4]=vx;R[w+5]=vy;R[w+6]=vz}
 parentPort.postMessage({z,round,R},[R.buffer])});
