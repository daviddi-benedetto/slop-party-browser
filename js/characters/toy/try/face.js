// LAB B. The face: measured on whatever head there is, so it fits every body. Wet eyes with felt lids that really close, sewn (plush) or moulded (people) mouth inside the surface itself, two brow pads.
// A mood is a row of numbers; the face is always a mix of moods on springs. Nothing is swapped, nothing is hidden, nothing is made while playing.
import * as THREE from 'three';import {K} from './surface.js';
const {sin,cos,abs,min,max,sqrt,PI,hypot,exp,atan2}=Math,mix=(a,b,t)=>a+(b-a)*t,step=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)},clamp=(x,a,b)=>max(a,min(b,x));

// ---- measuring a head ---------------------------------------------------------------------------------------------------
/** Where eyes and mouth belong, how wide the head is, and at(x,y) = the front of the bare face there. bone = names -> numbers. */
export function measure(A,B){const eye=[9,-9,9,-9],mo=[9,-9,9,-9],box=(b,x,y)=>{b[0]=min(b[0],x);b[1]=max(b[1],x);b[2]=min(b[2],y);b[3]=max(b[3],y)},C=.004,X0=-.42,Y0=.9,NX=210,NY=230,z=new Float32Array(NX*NY).fill(9);let W=0;const tri=[];
 for(const x of A.parts){const a=x.near.attributes,p=a.position,s=a.skinIndex,skin=x.kind==='fur'||x.mat?.customProgramCacheKey?.()==='toyskin';for(let i=0;i<p.count;i++){const b=s.getX(i);if(b===B.eyeOpen&&p.getX(i)>0)box(eye,p.getX(i),p.getY(i));if(b===B.mCalm)box(mo,p.getX(i),p.getY(i))}
  if(skin){const I=x.near.index.array;for(let i=0;i<I.length;i+=3){const b=s.getX(I[i]);if(b===B.head||b===B.jowl)tri.push([I[i],I[i+1],I[i+2]].map(j=>[p.getX(j),p.getY(j),p.getZ(j)]))}}}
 for(const[a,b,c]of tri){const d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(abs(d)<1e-12)continue;const x0=max(0,Math.ceil((min(a[0],b[0],c[0])-X0)/C)),x1=min(NX-1,Math.floor((max(a[0],b[0],c[0])-X0)/C)),y0=max(0,Math.ceil((min(a[1],b[1],c[1])-Y0)/C)),y1=min(NY-1,Math.floor((max(a[1],b[1],c[1])-Y0)/C));
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const x=X0+i*C,y=Y0+j*C,u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/d,v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/d,w=1-u-v;if(u<-1e-3||v<-1e-3||w<-1e-3)continue;const q=u*a[2]+v*b[2]+w*c[2];if(q<z[j*NX+i])z[j*NX+i]=q}}
 const ey=(eye[2]+eye[3])/2,ex=(eye[0]+eye[1])/2;for(const t of tri)for(const p of t)if(abs(p[1]-ey)<.05&&p[2]>-.1&&p[2]<.1)W=max(W,abs(p[0]));
 // soften it: the face must not follow every bump
 const Z=(i,j)=>{let s=0,n=0;for(let a=-2;a<3;a++)for(let b=-2;b<3;b++){const v=z[clamp(j+b,0,NY-1)*NX+clamp(i+a,0,NX-1)];if(v<5){s+=v;n++}}return n?s/n:0},at=(x,y)=>{const i=(x-X0)/C,j=(y-Y0)/C,a=Math.floor(i),b=Math.floor(j),u=i-a,v=j-b;return mix(mix(Z(a,b),Z(a+1,b),u),mix(Z(a,b+1),Z(a+1,b+1),u),v)},
  up=(x,y)=>{const e=.012,n=[(at(x+e,y)-at(x-e,y))/2/e,(at(x,y+e)-at(x,y-e))/2/e,-1],l=hypot(...n);return n.map(v=>v/l)};
 return{ex,ey,W,at,up,mx:0,my:mo[0]<9?(mo[2]+mo[3])/2:ey-.15}}

// ---- building it --------------------------------------------------------------------------------------------------------
/** Adds eyes, lids and brows to the corners of melt() and sets the knobs that say where they are. S = measure(), o = {wild, iris, white, lid, brow, ink} colours. */
export function build(S,o,U,B){const{ex,ey,W,at,up}=S,wild=o.wild,rx=W*(wild?.158:.18),ry=W*(wild?.192:.222),rz=rx*.86,n=up(ex,ey),yaw=min(.5,abs(atan2(n[0],-n[2]))*(wild?.75:.85)),pit=clamp(atan2(n[1],hypot(n[0],n[2])),-.1,.3)*.6,z0=at(ex,ey)+rz*(wild?.34:.4);
 U.uEyeC.value.set(ex,ey,z0,cos(pit));U.uEyeR.value.set(rx,ry,rz,cos(yaw));U.uEyeD.value.set(wild?.93:.8,wild?.3:.27,0,wild?.078:.066);const k=wild?W*.41:W*.47;U.uMouthAt.value.set(0,S.my+(wild?.028:-.006),wild?at(0,S.my)+.17:-.045,k);new THREE.Color(o.ink).toArray(TMP);U.uInk.value.set(...TMP);S.rx=rx;S.ry=ry;S.k=k;S.brow=[(wild?ex*.4+ex+rx*.55:ex*1.36+rx*1.2)/2,ey+ry*(wild?1.76:1.7)];
 const frame=s=>{const cy=cos(yaw),sy=sin(yaw)*s,cx=cos(pit),sx=sin(pit),f=[sy*cx,sx,-cy*cx],r=[cy,0,sy];let u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];if(u[1]<0)u=u.map(v=>-v);return{r,u,f,c:[ex*s,ey,z0]}},world=(F,x,y,z)=>[0,1,2].map(i=>F.c[i]+F.r[i]*x*rx+F.u[i]*y*ry+F.f[i]*z*rz),nor=(F,x,y,z)=>{const v=[0,1,2].map(i=>F.r[i]*x/rx+F.u[i]*y/ry+F.f[i]*z/rz),l=hypot(...v)||1;return v.map(a=>a/l)},sq=h=>{const c=new THREE.Color(h);return[sqrt(c.r),sqrt(c.g),sqrt(c.b)]};
 return(out,which)=>{const far=which==='far',V=(p,n,t,d,s,u)=>{out.P.push(...p);out.N.push(...n);out.T.push(...t,1);out.D.push(...d);out.S.push(...s);out.U.push(...u);out.si.push(B.head,0,0,0);out.sw.push(255,0,0,0);return out.P.length/3-1},
   /** A net of corners; every triangle is turned so that it looks the way its corners do. */
   net=(a,b,f)=>{const id=[];for(let j=0;j<=b;j++)for(let i=0;i<=a;i++)id.push(f(i/a,j/b));const T=(x,y,z)=>{const p=i=>out.P.slice(i*3,i*3+3),[A,B,C]=[p(x),p(y),p(z)],e=B.map((v,i)=>v-A[i]),g=C.map((v,i)=>v-A[i]),c=[e[1]*g[2]-e[2]*g[1],e[2]*g[0]-e[0]*g[2],e[0]*g[1]-e[1]*g[0]],n=[0,1,2].map(i=>out.N[x*3+i]+out.N[y*3+i]+out.N[z*3+i]);if(hypot(...c)<1e-12)return;c[0]*n[0]+c[1]*n[1]+c[2]*n[2]>0?out.I.push(x,y,z):out.I.push(x,z,y)};
    for(let j=0;j<b;j++)for(let i=0;i<a;i++){const q=j*(a+1)+i;T(id[q],id[q+1],id[q+a+1]);T(id[q+1],id[q+a+2],id[q+a+1])}};
  const iris=sq(o.iris),white=sq(o.white),lid=sq(o.lid),low=sq(o.low??o.lid),dark=sq(o.ink),brow=sq(o.brow);
  for(const s of[-1,1]){const F=frame(s);
   net(far?10:20,far?3:8,(u,v)=>{const a=u*2*PI,t=v*1.75,x=sin(t)*cos(a),y=sin(t)*sin(a),z=cos(t);return V(world(F,x,y,z),nor(F,x,y,z),iris,[...white,0],[K.eye,.06,1,0],[0,0])});
   for(const lo of[0,1]){const R=far?[0,.5,.69,.8,1]:[0,.2,.4,.64,.69,.8,.86,.93,1],sg=lo?-1:1;net(far?6:14,R.length-1,(u,v)=>{const x=-cos(PI*u)*.999,q=R[Math.round(v*(R.length-1))],w=sqrt(max(0,1-x*x)),b=mix(lo?-2:2.1,lo?-1.06:.95,min(1,q/.8)),y=w*sin(b),z=w*cos(b),g=1.12;
     // felt with a dark, thick cut edge: that line is the drawing of the eye, also from far away
     const rim=q>(lo?.79:.68),c=rim?dark:lo?low:lid;return V(world(F,x*g,y*g,z*g),nor(F,x,y,z),c,wild||rim?[...(lo?low:lid),0]:[0,0,0,0],[20+(wild||rim?K.felt:K.skin),.9,1,0],[x,sg*max(.001,q)])})}
   // brow: a soft pad, fat inside, thin outside
   const x0=wild?ex*.4:ex*.36,x1=ex+rx*(wild?.55:1.2),yb=ey+ry*(wild?1.68:1.66),r0=wild?W*.082:W*.06;
   net(far?5:12,far?3:7,(u,v)=>{const cap=sqrt(max(0,1-(2*u-1)**6)),r=r0*(wild?mix(1.08,.62,u):mix(1,.66,u))*cap,a=(v*2-1)*PI/2*1.15,X=mix(x0,x1,u)*s,Y=yb+r0*(wild?.45:.9)*sin(PI*min(1,u*1.05))-r0*.4*u+sin(a)*r,zz=at(X,Y),n=up(X,Y),h=cos(a)*r*(wild?.85:.62)-.003,e=.01,up_=[0,e,at(X,Y+e)-at(X,Y-e)],l=hypot(e*2,up_[2]),t=[0,2*e/l,up_[2]/l],m=[n[0]*cos(a)+t[0]*sin(a),n[1]*cos(a)+t[1]*sin(a),n[2]*cos(a)+t[2]*sin(a)];
     return V([X+n[0]*h,Y+n[1]*h,zz+n[2]*h],m,brow,[t[0]*.5+.5,t[1]*.5+.5,t[2]*.5+.5,0],[40+(wild?K.fur:K.hair),.9,1,far?0:wild?.42:.2],[u,v])})}}}
const TMP=[0,0,0];

// ---- moods --------------------------------------------------------------------------------------------------------------
// lu, ll = upper and lower lid (0 open, 1 shut), ti = tilt (+ angry, - sad), bi, bm, bo = brow inside, middle, outside (+ up), pu = pupil, mw = mouth width, mc = its bend (+ smile), mo = how far open, ms = one corner up,
// te = teeth (1 = upper row, 2 = clenched), to = tongue, wa = trembling lip, ro = round upper lip, sw = dizzy swirl, ko = stitched X, as = one lid lower, ab = one brow higher, ji = nervous eyes, hp, hr = head nod and tilt, ea = ears (+ up, - flat), ch = chest out, pf = cheeks puffed
const M0={lu:.1,ll:.06,ti:0,bi:0,bm:0,bo:0,pu:.38,mw:.58,mc:.34,mo:0,ms:0,te:0,to:0,wa:0,ro:.2,sw:0,ko:0,as:0,ab:0,ji:0,hp:0,hr:0,ea:0,ch:0,pf:0};
export const MOODS={calm:{},
 happy:{lu:.12,ll:.6,bi:.16,bm:.3,bo:.12,pu:.42,mw:.74,mc:.5,mo:.66,te:1,to:.9,ro:.12,ea:.3,hp:.08,ch:.3},
 cheeky:{lu:.34,ll:.3,as:.34,ab:.75,bi:-.12,bm:.05,pu:.34,mw:.6,mc:.26,ms:.62,mo:.2,te:1,ro:.4,hr:.16,ea:.1},
 angry:{lu:.36,ll:.34,ti:.92,bi:-.62,bm:-.1,bo:.42,pu:.26,mw:.74,mc:-.42,mo:.44,te:2,ro:.7,ea:-.7,hp:-.1,ch:.2},
 scared:{lu:-.08,ll:-.12,ti:-.12,bi:.72,bm:.3,bo:.0,pu:.17,mw:.56,mc:-.34,mo:.36,te:2,wa:1,ro:.5,ji:1,ea:-1,hp:.06,ch:-.5},
 hurt:{lu:.66,ll:.62,ti:-.35,as:.3,bi:.38,bm:-.2,bo:-.42,pu:.26,mw:.62,mc:-.55,mo:.6,te:1,to:.5,ro:.25,ea:-.8,hr:-.14,ch:-.4},
 dizzy:{lu:.05,ll:.02,bi:.3,bm:.35,bo:-.1,ab:.45,pu:.3,mw:.56,mc:.05,mo:.34,ms:-.2,wa:.8,to:1.25,ro:.2,sw:1,ea:-.3,hr:.2,hp:.04},
 proud:{lu:.6,ll:.42,ti:-.1,bi:.3,bm:.5,bo:.26,pu:.36,mw:.7,mc:.66,ms:.2,mo:0,ea:.5,hp:.22,ch:1,pf:.12},
 sleepy:{lu:.76,ll:.1,ti:-.3,bi:.2,bm:.05,bo:-.3,pu:.4,mw:.3,mc:-.12,mo:.26,ro:.7,to:.4,ea:-.45,hp:-.2,hr:.12,ch:-.4},
 ko:{lu:-.05,ll:-.1,bi:.34,bm:.1,bo:-.2,mw:.52,mc:-.2,mo:.4,to:1.4,ro:.2,ko:1,ea:-.5}};
const KEYS=Object.keys(M0),NK=KEYS.length,ROWS={},ix=Object.fromEntries(KEYS.map((k,i)=>[k,i])),NAMES=Object.keys(MOODS);for(const m of NAMES)ROWS[m]=Float32Array.from(KEYS,k=>MOODS[m][k]??M0[k]);
/** Has somebody got `a` in their sights? L = everybody. Cheap enough for three times a second (Puppet.pose already has that beat: lookT). */
export function aimedAt(a,L){for(let i=0;i<L.length;i++){const b=L[i];if(b===a||!b.alive||b.team!==undefined&&b.team===a.team)continue;const x=a.pos.x-b.pos.x,y=a.pos.y+a.height*.6-b.pos.y-(b.eye||1.5),z=a.pos.z-b.pos.z,d=hypot(x,y,z);if(d>30||d<.5)continue;const c=cos(b.pitch||0);if((-sin(b.yaw)*c*x+sin(b.pitch||0)*y-cos(b.yaw)*c*z)/d>cos(min(.2,.5/d+.02)))return true}return false}
/** One living face. want(mood, how much, for how long) from events; update() once per picture. */
export class Face{
 constructor(U,seed=1){this.U=U;this.w=new Float32Array(NAMES.length);this.hold=new Float32Array(NAMES.length);this.x=Float32Array.from(ROWS.calm);this.v=new Float32Array(NK);this.t=seed*7;this.blink=1+seed;this.shut=0;this.gx=this.gy=0;this.sx=this.sy=this.st=0;this.stay=null;this.lean=new THREE.Vector3()}
 want(m,k=1,s=.4){const i=NAMES.indexOf(m);this.w[i]=max(this.w[i],k);this.hold[i]=max(this.hold[i],s)}
 /** What happens in the game, turned into feelings. a = the actor, p = its puppet, aimed = somebody has it in their sights. */
 feel(a,p,aimed){if(!a.alive){this.want('ko',1,.1);return}const hp=a.hp/(a.maxHp||100),vy=a.vel.y,w=p.rig.w;if(p.hurt>0)this.want('hurt',1,.35);if(w.dizzy>.55||w.stumble>.4||a.stagger>0)this.want('dizzy',.9,.8);if(hp<.35)this.want('hurt',.45,.2);
  if(!a.onGround&&vy<-9||p.blown>.5||p.goo>0||a.down)this.want('scared',1,.25);else if(aimed)this.want('scared',.75,.3);if(p.joy>0)this.want('cheeky',.9,.2);if(p.won)this.want(sin(this.t*.9)>0?'happy':'proud',1,.2);if(a.weapon?.fireT>0||a.ads>.3||a.melee)this.want('angry',.8,.35);if(a.slide?.on||a.dash?.t>0)this.want('cheeky',.6,.25)}
 /** gx, gy = where to look (-1..1, + right and up). */
 update(dt,gx=0,gy=0){const {x,v,w,hold,U}=this,t=this.t+=dt;let sum=0;for(let i=0;i<w.length;i++){if(this.stay)w[i]=NAMES[i]===this.stay?1:0;else if((hold[i]-=dt)<0)w[i]*=exp(-7*dt);if(i)sum+=w[i]}const k=sum>1?1/sum:1,rest=max(0,1-sum);
  for(let j=0;j<NK;j++){let g=ROWS.calm[j]*rest;for(let i=1;i<w.length;i++)if(w[i]>.001)g+=ROWS[NAMES[i]][j]*w[i]*k;const soft=j===ix.lu||j===ix.ll?0:1;v[j]+=((g-x[j])*(soft?240:420)-v[j]*(soft?21:40))*min(dt,.025);x[j]+=v[j]*min(dt,.025)}
  const X=j=>x[ix[j]];if((this.blink-=dt)<0){this.shut=.15;this.blink=Math.random()<.22?.24:1.8+Math.random()*3.4}this.shut=max(0,this.shut-dt);const bl=this.shut>0&&X('ko')<.5?sin(PI*(1-this.shut/.15)):0;
  // eyes jump, they do not glide; scared ones never rest
  if((this.st-=dt)<0){const j=X('ji');this.st=j>.3?.09+Math.random()*.12:.7+Math.random()*1.8;this.sx=(Math.random()-.5)*(j>.3?.34:.13);this.sy=(Math.random()-.5)*(j>.3?.16:.07)}const f=1-exp(-32*dt);this.gx+=(clamp(gx,-1,1)*.52+this.sx-this.gx)*f;this.gy+=(clamp(gy,-1,1)*.4+this.sy-this.gy)*f;
  U.uGaze.value.set(this.gx+.05,this.gy,this.gx-.05,this.gy);const lu=X('lu')-this.gy*.18,as=X('as');U.uLid.value.set(mix(lu,1.02,bl),mix(lu+as,1.02,bl),mix(X('ll'),.55,bl),mix(X('ll')+as*.3,.55,bl));U.uTilt.value.set(X('ti'),X('ti'));
  const s=U.uEyeR.value.y*(U.uEyeR.value.y>.05?.95:.72),ab=X('ab');U.uBrowL.value.set(X('bi')+ab*.8,X('bm')+ab*.7,X('bo')+ab*.6).multiplyScalar(s);U.uBrowR.value.set(X('bi')-ab*.25,X('bm')-ab*.2,X('bo')-ab*.1).multiplyScalar(s);
  U.uEyeD.value.y=clamp(X('pu')*U.uEyeD.value.x*1.32+.012*sin(t*1.7),.1,.6);U.uMouth.value.set(max(.12,X('mw')),X('mc'),max(0,X('mo'))*(U.uEyeR.value.y>.05?.8:1),X('ms'));U.uMouth2.value.set(max(0,X('te')),X('ro'),X('wa')*.8,max(0,X('to')));U.uEyeD.value.z=X('pf');U.uSwirl.value=clamp(X('sw'),0,1);U.uKo.value=clamp(X('ko'),0,1);U.uTime.value=t%62.83}
 /** Small life on top of the puppet's own movement: breath, weight, ears, a nod. Call after puppet.update(). idle 0..1. */
 live(p,rest,dt,idle=1){const X=j=>this.x[ix[j]],t=this.t,br=sin(t*2.1),sh=sin(t*.55)*idle;if(p.head){p.head.rotation.x+=X('hp')*.9+br*.012;p.head.rotation.z+=X('hr')*.9-sh*.03}
  if(p.chest){const c=X('ch');p.chest.rotation.x+=c*.10;const q=1+br*.014*idle+max(0,c)*.035;p.chest.scale.set(q,1+br*.008*idle,q*(1+br*.01))}if(p.hips)p.hips.rotation.z+=sh*.03;
  const e=X('ea'),tw=sin(t*.83)>.985?.3*sin(t*44):0;for(const[k,s]of[['earL',-1],['earR',1]])if(p[k]){p[k].rotation.x+=-e*.16+max(0,-e)*.5;p[k].rotation.z+=s*(max(0,-e)*-.75+e*-.05)*(1)+tw*(s<0?1:0)}
  if(p.tail){p.tail.rotation.y+=sin(t*(X('mc')>.5?11:2.2))*(X('mc')>.5?.28:.08)*idle;p.tail.rotation.x+=max(0,-e)*-.5}}
}
