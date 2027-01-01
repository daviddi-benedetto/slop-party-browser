// WHAT WALLS HIDE IS NOT SENT TO THE GRAPHICS CHIP. Every view paints the big walls around it into a tiny picture of its own (64 lines high, in plain numbers, no graphics chip), and whatever lies behind them as a whole stays at home: decor, toys, things that move.
// Exact on the safe side: a wall counts only for those dots it covers completely, and at its far side; so nothing ever pops. Works for any number of people, every view asks for itself, and nothing is baked. ?old=walls
import {now} from '../util.js';
const H=64,T=8,MOST=22,NEAR=.06,E6=[0,1,2,3,4,5];
/** boxes: [x0,x1,y0,y1,z0,z1,bevel] of everything box-shaped and solid in an arena. A wall with a door is three boxes: where one box ends inside its neighbour, it may reach through to the neighbour's far side, and the seams are gone. */
function grow(boxes){const all=boxes.map(b=>Float64Array.from(b)),area=b=>{const x=b[1]-b[0],y=b[3]-b[2],z=b[5]-b[4];return Math.max(x*y,y*z)},big=all.filter(b=>area(b)>1.2),from=new Map(big.map(b=>[b,Float64Array.from(b)])),e=.004;
 for(let round=0;round<3;round++){let any=false;for(const a of big)for(const s of E6){const d=s>>1,hi=s&1,u=d===0?2:0,v=d===2?2:4;for(const b of all){if(b===a)continue;
    if(hi?(b[d*2]<=a[s]+e&&b[s]>a[s]+e):(b[d*2+1]>=a[s]-e&&b[s]<a[s]-e))if(b[u]<=a[u]+e&&b[u+1]>=a[u+1]-e&&b[v]<=a[v]+e&&b[v+1]>=a[v+1]-e){a[s]=b[s];any=true}}}if(!any)break}
 for(const a of big){const r=Math.min(.06,(from.get(a)[6]||0)+.006);for(const d of[0,2,4]){a[d]+=r;a[d+1]-=r}}
 const good=big.filter(       /* floors hide only cellars */
  b=>b[1]-b[0]>.02&&b[3]-b[2]>.02&&b[5]-b[4]>.02&&area(b)>2.5&&b[3]-b[2]>1.1).sort((a,b)=>area(b)-area(a)),out=[];for(const b of good)if(!out.some(o=>o[0]<=b[0]&&o[1]>=b[1]&&o[2]<=b[2]&&o[3]>=b[3]&&o[4]<=b[4]&&o[5]>=b[5]))out.push(b);return out.slice(0,300)}
const PX=new Float64Array(16),PY=new Float64Array(16),VX=new Float64Array(8),VY=new Float64Array(8),VW=new Float64Array(8),QX=new Float64Array(8),QY=new Float64Array(8),QF=new Uint8Array(8),A1=new Float64Array(8),B1=new Float64Array(8),C1=new Float64Array(8);
// the four corners of each side (bit 0: x, 1: y, 2: z), and which side lies beyond each of its edges
const SIDE=[[0,2,6,4],[1,3,7,5],[0,1,5,4],[2,3,7,6],[0,1,3,2],[4,5,7,6]],NEXT=[[4,3,5,2],[4,3,5,2],[4,1,5,0],[4,1,5,0],[2,1,3,0],[2,1,3,0]];
export class Walls{
 constructor(boxes){this.list=grow(boxes);this.cam=null;this.W=0;this.D=null;this.m=null;this.pick=[];this.out=this.asked=0}
 /** The eye of a view: paints the walls. Returns itself, or null if there is nothing worth it. */
 look(cam){this.cam=null;if(now('walls')||!this.list.length||!cam.isPerspectiveCamera)return null;const P=cam.projectionMatrix.elements,M=cam.matrixWorld.elements,W=Math.max(40,Math.min(136,Math.round(H*P[5]/P[0]/T)*T));if(W!==this.W){this.W=W;this.D=new Float32Array(W*H);this.m=new Float32Array(W*H/T/T)}const D=this.D;D.fill(0);
  this.q0=P[0];this.q5=P[5];const cx=this.cx=M[12],cy=this.cy=M[13],cz=this.cz=M[14],R=this.R=[M[0]*P[0],M[1]*P[0],M[2]*P[0]],U=this.U=[M[4]*P[5],M[5]*P[5],M[6]*P[5]],F=this.F=[-M[8],-M[9],-M[10]];
  // the walls that fill most of this view
  const K=this.pick;let n=0;for(const b of this.list){const dx=Math.max(b[0]-cx,0,cx-b[1]),dy=Math.max(b[2]-cy,0,cy-b[3]),dz=Math.max(b[4]-cz,0,cz-b[5]),d=dx*dx+dy*dy+dz*dz;if(d===0)continue;const mx=(b[0]+b[1])/2-cx,my=(b[2]+b[3])/2-cy,mz=(b[4]+b[5])/2-cz,r=Math.hypot(b[1]-b[0],b[3]-b[2],b[5]-b[4])/2;if(mx*F[0]+my*F[1]+mz*F[2]<-r)continue;
   const s=((b[3]-b[2])*(b[5]-b[4])*dx+(b[1]-b[0])*(b[3]-b[2])*dz)/(d*Math.sqrt(d)+.5);if(s<.03)continue;let o=K[n]||=[0,null];o[0]=s;o[1]=b;n++}
  this.used=0;if(!n)return null;const L=n>MOST?K.slice(0,n).sort((a,b)=>b[0]-a[0]):K;for(let i=0,e=Math.min(n,MOST);i<e;i++)this._box(L[i][1]);if(!this.used)return null;
  const m=this.m,w=W/T;for(let y=0,q=0;y<H/T;y++)for(let x=0;x<w;x++,q++){let v=1e9;for(let j=0;j<T&&v>0;j++)for(let k=(y*T+j)*W+x*T,e=k+T;k<e;k++)if(D[k]<v)v=D[k];m[q]=v}
  this.cam=cam;return this}
 _box(b){const{W,cx,cy,cz,R,U,F}=this,c=[cx,cy,cz],front=[cx<b[0],cx>b[1],cy<b[2],cy>b[3],cz<b[4],cz>b[5]];let near=0;
  for(let i=0;i<8;i++){const x=b[i&1]-cx,y=b[2+(i>>1&1)]-cy,z=b[4+(i>>2)]-cz;VX[i]=x*R[0]+y*R[1]+z*R[2];VY[i]=x*U[0]+y*U[1]+z*U[2];if((VW[i]=x*F[0]+y*F[1]+z*F[2])<NEAR)near++}if(near===8)return;
  for(let s=0;s<6;s++){if(!front[s])continue;const d=s>>1;if(d===1)continue;const S=SIDE[s],N=NEXT[s];let n=0;
   for(let k=0;k<4;k++){const a=S[k],q=S[k+1&3],wa=VW[a],wq=VW[q],f=N[k]!==2&&N[k]!==3&&front[N[k]]?1:0;if(wa>=NEAR){PX[n]=VX[a]/wa;PY[n]=VY[a]/wa;QF[n++]=f;if(wq<NEAR){const t=(wa-NEAR)/(wa-wq);PX[n]=(VX[a]+(VX[q]-VX[a])*t)/NEAR;PY[n]=(VY[a]+(VY[q]-VY[a])*t)/NEAR;QF[n++]=0}}else if(wq>=NEAR){const t=(wa-NEAR)/(wa-wq);PX[n]=(VX[a]+(VX[q]-VX[a])*t)/NEAR;PY[n]=(VY[a]+(VY[q]-VY[a])*t)/NEAR;QF[n++]=f}}
   if(n<3)continue;let y0=1e9,y1=-1e9,area=0;for(let k=0;k<n;k++){QX[k]=(PX[k]+1)*W/2;QY[k]=(PY[k]+1)*H/2;if(QY[k]<y0)y0=QY[k];if(QY[k]>y1)y1=QY[k]}for(let k=0;k<n;k++){const q=(k+1)%n;area+=QX[k]*QY[q]-QX[q]*QY[k]}if(Math.abs(area)<24)continue;const g=area>0?1:-1;
   // an edge between two sides we both see is no outline: there the sides overlap; everywhere else only whole dots count
   for(let k=0;k<n;k++){const q=(k+1)%n,a=(QY[k]-QY[q])*g,e=(QX[q]-QX[k])*g;A1[k]=a;B1[k]=e;C1[k]=-(a*QX[k]+e*QY[k])-(QF[k]?-.5:.5)*(Math.abs(a)+Math.abs(e))}
   this._fill(n,y0,y1,b[s]-c[d],d)}}
 _fill(n,y0,y1,o,d){const{W,D,R,U,F}=this,P0=this.q0*this.q0,P5=this.q5*this.q5,        // one over the distance runs in a straight line over the picture
   ax=R[d]/P0*2/W/o,ay=U[d]/P5*2/H/o,a0=F[d]/o-R[d]/P0/o-U[d]/P5/o,less=(Math.abs(ax)+Math.abs(ay))/2;
  for(let y=Math.max(0,Math.ceil(y0-.5)),e=Math.min(H-1,Math.floor(y1-.5));y<=e;y++){const Y=y+.5;let l=0,r=W;for(let k=0;k<n;k++){const a=A1[k],v=B1[k]*Y+C1[k];if(a>1e-9){const t=-v/a;if(t>l)l=t}else if(a<-1e-9){const t=-v/a;if(t<r)r=t}else if(v<0){l=1e9;break}}
   let i=Math.ceil(l-.5);const z=Math.min(W-1,Math.floor(r-.5));if(i>z)continue;this.used+=z-i+1;let v=a0+ay*Y+ax*(i+.5)-less;for(let p=y*W+i,pe=y*W+z;p<=pe;p++,v+=ax)if(v>D[p])D[p]=v}}
 /** Is this box behind walls as a whole? */
 hides(x0,y0,z0,x1,y1,z1){const{R,U,F,cx,cy,cz}=this;let wl=1e9,l=1e9,r=-1e9,d=1e9,u=-1e9;for(let i=0;i<8;i++){const x=(i&1?x1:x0)-cx,y=(i&2?y1:y0)-cy,z=(i&4?z1:z0)-cz,w=x*F[0]+y*F[1]+z*F[2];if(w<NEAR)return false;if(w<wl)wl=w;const a=(x*R[0]+y*R[1]+z*R[2])/w,b=(x*U[0]+y*U[1]+z*U[2])/w;if(a<l)l=a;if(a>r)r=a;if(b<d)d=b;if(b>u)u=b}return this._deep(l,r,d,u,wl)}
 hidesBall(c,q){const{R,U,F,cx,cy,cz}=this,x=c.x-cx,y=c.y-cy,z=c.z-cz,w=x*F[0]+y*F[1]+z*F[2],n=w-q;if(n<NEAR)return false;const a=x*R[0]+y*R[1]+z*R[2],b=x*U[0]+y*U[1]+z*U[2],g=q*this.q0,h=q*this.q5,f=w+q;return this._deep((a-g)/(a<g?n:f),(a+g)/(a>-g?n:f),(b-h)/(b<h?n:f),(b+h)/(b>-h?n:f),n)}
 _deep(l,r,d,u,w){this.asked++;const{W,D,m}=this,v=1/Math.max(NEAR,w-.03),x0=Math.max(0,Math.floor((l+1)*W/2)),x1=Math.min(W-1,Math.floor((r+1)*W/2)),y0=Math.max(0,Math.floor((d+1)*H/2)),y1=Math.min(H-1,Math.floor((u+1)*H/2));if(x0>x1||y0>y1)return false;const t=W/T;
  for(let ty=y0>>3;ty<=y1>>3;ty++)for(let tx=x0>>3;tx<=x1>>3;tx++){if(m[ty*t+tx]>=v)continue;const a=Math.max(x0,tx*T),b=Math.min(x1,tx*T+T-1),e=Math.min(y1,ty*T+T-1);for(let y=Math.max(y0,ty*T);y<=e;y++)for(let p=y*W+a,q=y*W+b;p<=q;p++)if(D[p]<v)return false}this.out++;return true}
}
