// LAB B. One material for everything on a toy: plush, skin, eight cloths, felt lids, eyes, metal, plastic. What a spot is made of is written in its corners, so a whole toy is ONE mesh and ONE draw call,
// plus one more with the same shader for the pile of the fur (thin shells) while somebody is near. melt() turns what js/game/puppet.js sews (A.parts) into that mesh.
// How it goes into the game (nothing here is imported by it yet):
//  sculpt.js cloth(): m.userData={weave:kind,dye:c,key:o.key,rep:o.rep} (the lab reads it out of a private Map).  head.js face()/buildEyes/poses/buildBrows/lip(): keep only what measure() needs (eyeOpen and mCalm boxes) or hand over ex, ey, my directly.
//  puppet.js sewing(): after `parts` is ready, A.toy={near:melt(A,'near',opt),far:melt(A,'far',opt)} as one more slice (yield).  Rig: this.U=knobs(), this.skins=wear(A.toy.near,U), this.mind=new Face(U).  Rig.lod(): Skin.lod() in show.js.  Rig.face()/mouth(): gone.
//  puppet.js pose(): mind.feel(a,this,aimed) and mind.update(dt,-eyeX,eyeU), mind.live(p,rest,dt,idle) at the end.  A.whole stays as it is for shadows, outline and the ghost of a dash.  standout.js: 15 mm more slack near by, or the fur hides the team line.
import * as THREE from 'three';import {sheetTex,L} from './sheet.js';
const {sin,cos,abs,min,max,sqrt,PI,floor,hypot,exp}=Math,mix=(a,b,t)=>a+(b-a)*t,step=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
/** What a corner can be made of. +20 = a lid (moved by uLid), +40 = a brow (moved by uBrow). */
export const K={solid:0,fur:1,skin:2,knit:3,rib:4,twill:5,fleece:6,jersey:7,leather:8,satin:9,felt:10,eye:11,quilt:12,hair:13};
/** Layers of pile: near, middle, far. */
export const PILES=[8,5,3];const TILE={3:.12,4:.12,5:.075,6:.11,7:.1,8:.12,9:.1,12:.3};
export const PRINT={none:0,stripes:1,tartan:2,dots:3,zigzag:4,stars:5,camo:6,hearts:7,flowers:8};
const VERT0=`#include <common>
attribute vec4 aTint,aDye,aSurf;attribute vec2 aUV;
#ifdef PILE
attribute float aShell;
#else
const float aShell=0.;
#endif

uniform vec3 uLean;uniform float uPile;uniform vec4 uEyeC,uEyeR,uLid;uniform vec2 uTilt;uniform vec3 uBrowL,uBrowR;uniform vec4 uMouth,uMouth2,uMouthAt,uEyeD;
varying vec4 vT;varying vec4 vD;varying vec3 vP;varying vec3 vN;varying vec3 vB;varying vec2 vU;varying vec4 vS;
vec3 toyP;float toyFur,toyKind;mat3 toyM;vec3 toyL;`,
VERT1=`#include <beginnormal_vertex>
{float kd=aSurf.x;toyKind=mod(kd,20.);float def=floor(kd/20.);toyP=position;toyFur=0.;toyL=vec3(0.);
 float sd=position.x<0.?-1.:1.;
 if(def>.5&&def<1.5||toyKind==11.){ // eyes and lids live in the frame of their eye: right, up, out
  float cy=uEyeR.w,sy=sqrt(1.-cy*cy)*sd,cx=uEyeC.w,sx=sqrt(1.-cx*cx);vec3 f=vec3(sy*cx,sx,-cy*cx),r=vec3(cy,0.,sy),u=cross(r,f);u=u.y<0.?-u:u;toyM=mat3(r,u,f);vec3 c=vec3(uEyeC.x*sd,uEyeC.yz);
  if(def>.5){float lo=aUV.y<0.?1.:0.,v=abs(aUV.y),x=aUV.x,w=sqrt(max(0.,1.-x*x));vec2 l=sd<0.?uLid.xz:uLid.yw;float t=sd<0.?uTilt.x:uTilt.y;
   // the edge of a lid as an angle over the eye: 1.15 = wide open above, -1.15 = wide open below
   float a=lo<.5?mix(1.12,-.32,l.x)+t*x*sd*.62:mix(-1.12,.28,l.y)+t*x*sd*.25;float back=lo<.5?2.1:-2.0,g=clamp(v/.8,0.,1.),e=clamp((v-.8)/.2,0.,1.),b=mix(back,a,g)-(lo<.5?1.:-1.)*e*.03,grow=mix(1.13,1.0,e*e);
   vec3 q=vec3(x*1.02,w*sin(b),w*cos(b));toyL=q;toyP=c+toyM*(q*uEyeR.xyz*vec3(grow,grow,grow*1.02));objectNormal=normalize(toyM*mix(q/uEyeR.xyz*uEyeR.y,vec3(0.,lo<.5?-1.:1.,.2),e*.8));}
  else toyL=(toyP-c)*toyM/uEyeR.xyz;}
 else if(def>1.5){vec3 b=sd<0.?uBrowL:uBrowR;float t=aUV.x,d=mix(b.x,b.z,t)+b.y*(1.-(2.*t-1.)*(2.*t-1.));toyP+=(aDye.xyz*2.-1.)*d;}
 else if(toyKind<2.5&&toyKind>.5&&position.z<uMouthAt.z){ // the jaw goes down with the mouth, the cheeks go up with a smile
  vec2 q=(position.xy-uMouthAt.xy)/uMouthAt.w;float j=uMouth.z*.42*exp(-q.x*q.x*.5-(q.y+.75)*(q.y+.75)*1.6);toyP.y-=j*uMouthAt.w;toyP.z-=j*.18*uMouthAt.w;
  float c=exp(-pow(abs(q.x)-uMouth.x-.38,2.)*5.-pow(q.y-.42,2.)*5.);toyP+=objectNormal*c*(.16*max(0.,uMouth.y)+uEyeD.z)*uMouthAt.w*step(position.z,-.02);}
 if(toyKind==1.||toyKind==13.){toyFur=aSurf.w*.00025*uPile;float t=aShell;vec3 k=vec3(0.,-.75,.62);k-=objectNormal*dot(k,objectNormal);toyP+=objectNormal*toyFur*t*(1.-.18*t)+k*toyFur*t*t*.6;}}`,
VERT2=`#include <begin_vertex>
transformed=toyP;`,
VERT3=`#include <skinning_vertex>
transformed+=uLean*toyFur*aShell*aShell;
{vec3 w=(modelViewMatrix*vec4(transformed,1.)).xyz;
#ifdef USE_SKINNING
mat3 B=mat3(modelViewMatrix)*mat3(skinMatrix);// three.js has already put both bind matrices into skinMatrix (skinnormal_vertex)
#else
mat3 B=mat3(modelViewMatrix);
#endif
vB=-w*B;if(toyKind==11.)vB=vB*toyM/uEyeR.xyz*uEyeR.y;}
vT=vec4(aTint.rgb*aTint.rgb,aShell);vD=aSurf.x>39.?vec4(min(vec3(1.),aTint.rgb*1.04+.03),0.):aDye;vP=position;vN=toyKind==11.||aSurf.x>=20.&&aSurf.x<40.?toyL:objectNormal;vU=aUV;vS=vec4(toyKind,aSurf.y/255.,aSurf.z/255.,aSurf.w/255.);`;
const FRAG0=`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uSheet;uniform float uFlash,uFull,uTime,uSwirl,uKo;uniform vec2 uOwn;uniform vec4 uEyeC,uEyeR,uLid,uGaze,uMouth,uMouth2,uMouthAt,uEyeD;uniform vec2 uTilt;uniform vec3 uInk;
varying vec4 vT;varying vec4 vD;varying vec3 vP;varying vec3 vN;varying vec3 vB;varying vec2 vU;varying vec4 vS;
float tRough,tMetal,tFuzz,tAO,tThin,tGlow,tHx,tHy,tMouth,tWarm;vec3 tBend,tEmit;bool tEye;float sEye=1.;
vec3 dPx,dPy;
/** One look into the sheet from the side a spot faces most: no UVs, no seams that show in fibres. */
vec4 boxTex(float layer,float s,out vec2 slope,float j){vec3 a=abs(vN)+vec3(j,-j,j*.5);if(a.z>a.x&&a.z>a.y){vec4 t=textureGrad(uSheet,vec3(vP.xy*s+.71,layer),dPx.xy*s,dPy.xy*s);slope=(t.rg-.5);tHx=dot(slope,dPx.xy);tHy=dot(slope,dPy.xy);return t;}
 if(a.x>a.y){vec4 t=textureGrad(uSheet,vec3(vP.zy*s,layer),dPx.zy*s,dPy.zy*s);slope=(t.rg-.5);tHx=dot(slope,dPx.zy);tHy=dot(slope,dPy.zy);return t;}
 vec4 t=textureGrad(uSheet,vec3(vP.xz*s+.37,layer),dPx.xz*s,dPy.xz*s);slope=(t.rg-.5);tHx=dot(slope,dPx.xz);tHy=dot(slope,dPy.xz);return t;}
float boxLow(vec3 p){vec4 a=texture(uSheet,vec3(p.xy+p.z*.31,12.)),b=texture(uSheet,vec3(p.zy*.9+.4,12.));return mix(a.g,b.g,.5)*.7+.3*a.b;}
/** The mouth: x = how much ink, y = how much inside, z = height of the lip. Everything comes from eight numbers, so any two moods blend. q in tenths of a big head. */
vec3 mouthCol;vec4 mouth(vec2 q,vec3 v){float w=uMouth.x,op=uMouth.z,a=clamp(q.x/w,-1.,1.),s=q.x/w,yc=uMouth.y*(a*a-.45)*.9+uMouth.w*(a*.5+.18*a*a)+uMouth2.z*sin(q.x*13.+uTime*9.)*.1*(1.-a*a);
 float e=sqrt(max(0.,1.-pow(abs(a),2.6))),up=op*mix(.18,.6,uMouth2.w>9.?1.:uMouth2.y)*e,lo=op*e,dy=q.y-yc,k=(uMouth.y*1.8*a+uMouth.w*.5)/w;float d=(dy>0.?dy-up:-dy-lo)/sqrt(1.+k*k*.8);d=max(d,-1.);float ox=max(abs(q.x)-w,0.);d=ox>0.?length(vec2(ox,dy)):d;
 float aa=max(fwidth(q.y),.004)*.9,r=max(uEyeD.w*(1.-.35*a*a),aa*.85);if(int(vS.x+.5)==1&&dy>up){float ph=max(abs(q.x+sin(q.y*9.)*.01)+r*.25,q.y-.44);d=min(d,ph);}vec4 o=vec4(1.-smoothstep(r-aa,r+aa,d),0.,d,0.);
 if(op>.02&&d<0.){o.y=1.-smoothstep(-r*.4-aa,-r*.4+aa,d);
  // teeth and tongue lie behind the lips: they move the other way when you look from the side
  vec2 p=q-v.xy/max(.35,v.z)*.16;float ay=clamp(p.x/w,-1.,1.),yb=uMouth.y*(ay*ay-.45)*.9+uMouth.w*(ay*.5+.18*ay*ay),es=sqrt(max(0.,1.-pow(abs(ay),2.6))),yu=yb+op*mix(.18,.6,uMouth2.y)*es,yl=yb-op*es;
  mouthCol=mix(vec3(.10,.012,.018),vec3(.32,.035,.045),smoothstep(yu,yl,p.y));
  float T=clamp(uMouth2.x,0.,1.),clench=clamp(uMouth2.x-1.,0.,1.);
  // tongue: a soft pad with a groove
  {vec2 c=(p-vec2(uMouth.w*.25,yl+op*.12))/vec2(w*.58,max(.05,op*.62*uMouth2.w));float t=dot(c,c);if(uMouth2.w>.02&&t<1.){float g=1.-exp(-c.x*c.x*90.)*.35*smoothstep(1.,.3,t);mouthCol=mix(mouthCol,vec3(.86,.19,.21)*g*(.62+.5*(1.-t)),smoothstep(1.,1.-aa*9.,t));}}
  if(T>.02){float h=mix(min(.21,op*.55)*T,(yu-yl)*1.05,clench),yt=yu-p.y;float in1=smoothstep(h+aa,h-aa,yt)*step(-.02,yt);float gx=abs(fract(p.x*mix(2.9,4.4,clench)+.5)-.5);float gap=1.-.38*(1.-smoothstep(.0,.05,gx))*smoothstep(.0,.02,.2);gap*=1.-.5*clench*(1.-smoothstep(.012,.03,abs(p.y-(yu+yl)*.5)));mouthCol=mix(mouthCol,vec3(.93,.88,.78)*gap*(.72+.28*smoothstep(-.02,.09,yt)),in1);}
  mouthCol*=.45+.55*smoothstep(0.,.16,-d);}
 return o;}
void toy(inout vec3 col){int k=int(vS.x+.5);float sh=vT.w;dPx=dFdx(vP);dPy=dFdy(vP);tRough=vS.y;tMetal=0.;tFuzz=0.;tAO=mix(.38,1.,vS.z);tThin=0.;tGlow=0.;tHx=tHy=0.;tMouth=0.;tBend=vec3(0.);tEmit=vec3(0.);tWarm=0.;tEye=false;col=vT.rgb;
 float px=length(fwidth(vP));vec2 sl;vec4 M=vec4(0.);bool face=false;vec2 q;

#ifndef PILE
 if((k==1||k==2)&&vP.z<uMouthAt.z){q=(vP.xy-uMouthAt.xy)/uMouthAt.w;if(abs(q.x)<1.35&&q.y<.85&&q.y>-1.25){face=true;M=mouth(q,normalize(vec3(vB.x,vB.y,-vB.z)));}}
#endif
 if(k==1||k==13){ // plush, and hair as fine wool
  bool hair=k==13;float j=.22*sin(vP.x*71.+3.*sin(vP.y*53.))*sin(vP.z*67.+2.*sin(vP.x*41.));vec4 t=boxTex(0.,hair?13.:10.5,sl,j);float calm=smoothstep(.0014,.0052,px),h=t.b*(hair?.8+.2*t.a:.56+.44*t.a);
#ifdef PILE
  // most dots of a layer end here, after one look into the sheet
  if(h*1.37<sh||vS.w<.012)discard;{float nv=saturate(dot(normalize(vB),vN));if(h*(1.12+.25*(1.-nv))<sh)discard;}
  if(vP.z<uMouthAt.z&&k==1){q=(vP.xy-uMouthAt.xy)/uMouthAt.w;if(abs(q.x)<1.35&&q.y<.85&&q.y>-1.25){face=true;M=mouth(q,normalize(vec3(vB.x,vB.y,-vB.z)));if(h*smoothstep(.0,.13,M.z)*1.2<sh)discard;}}
  float top=sh;
#else
  float top=mix(.3*h,.35+.5*h,uFull);
#endif
  top=mix(top,.62,calm*.7);float deep=mix(.5,1.,smoothstep(-.05,.7,top));
  col=mix(col,vD.rgb*vD.rgb,smoothstep(.35,1.,top)*.5);col=pow(col,vec3(1.28-.3*top))*deep*(.9+.2*t.a);col*=.95+.1*t.b;
  // wear: where the nap was stroked the other way it is lighter
  float nap=sin(vP.x*17.+2.3*sin(vP.y*11.+1.))*sin(vP.y*14.+2.*sin(vP.z*15.));col*=1.+.055*nap;tHx*=1.9*(1.-.7*calm);tHy*=1.9*(1.-.7*calm);tFuzz=hair?.55:1.05;tRough=hair?.62:.95;tAO*=.55+.45*top;}
#ifndef PILE
 else if(k==2){ // soft vinyl skin
  float fade=1.-smoothstep(.0012,.0045,px);vec4 t=vec4(.5,.5,.75,0.);if(fade>0.||vD.x>0.)t=boxTex(8.,7.5,sl,0.);vec4 n=textureLod(uSheet,vec3(vP.xy*2.3+vP.z,12.),0.);col*=1.+(n.g-.5)*vec3(.05,.13,.15);tHx*=.32*fade;tHy*=.32*fade;
  float dk=1.-smoothstep(.06,.34,dot(col,vec3(.3,.6,.1)));col=mix(col,col*mix(vec3(1.18,.52,.46),vec3(1.5,.72,.62),dk)+vec3(.05,.0,.0),vD.y*.85);
  col=mix(col,col*mix(vec3(.60,.40,.30),vec3(.42,.36,.34),dk),smoothstep(.25,.6,t.a)*vD.x);tThin=vD.z;tRough=.5+.12*n.b;tFuzz=.34;tWarm=1.;}
 else if(k==11){ // an eye under a wet dome
  vec3 n=normalize(vN),v=normalize(vB);float sd=vP.x<0.?-1.:1.;vec2 gz=sd<0.?uGaze.xy:uGaze.zw;vec3 g=normalize(vec3(gz,1.));float cs=dot(n,g),R=uEyeD.x,r0=sqrt(max(0.,2.-2.*cs));
  vec2 p=n.xy-g.xy;float dep=.34*(1.-smoothstep(R*.7,R*1.25,r0));p-=v.xy/max(.38,v.z)*dep;float r=length(p*vec2(1.,.96)),aa=fwidth(r)+.002,an=atan(p.y,p.x);
  vec3 white=vD.rgb*vD.rgb*(.86+.14*smoothstep(1.,.3,length(n.xy)));vec3 ir=col;float lum=dot(ir,vec3(.3,.6,.1));vec4 f=texture(uSheet,vec3(an/6.2832*2.,clamp((r-uEyeD.y)/R,0.,1.)*.5,11.));
  float rr=r/R,pu=uEyeD.y+.2*smoothstep(.0025,.013,px);ir=pow(ir,vec3(.86))*(.8+1.3*f.b);ir=mix(ir,ir*2.1+.06,smoothstep(.1,1.,-p.y/R)*.8*smoothstep(1.,.55,rr));ir=mix(ir,ir*ir*1.6+ir*.5,smoothstep(pu+.16,pu+.03,r)*.6);ir*=1.-.86*smoothstep(.76-.06*f.a,1.,rr);ir*=mix(1.,.5,smoothstep(-.1,.9,p.y/R));
  ir=mix(ir,vec3(.006,.005,.008),1.-smoothstep(pu-aa,pu+aa+.02,r));
  if(uSwirl>.01){float s=sin(an*sd+log(r+.03)*5.2+uTime*7.);vec3 w=mix(vec3(.02,.015,.03),white,smoothstep(-.25,.25,s));ir=mix(ir,w,uSwirl);}
  col=mix(ir,white,smoothstep(R-aa,R+aa,r)*(1.-uSwirl));
  if(uKo>.01){vec2 x=abs(vec2(n.x+n.y,n.x-n.y))*.7071;float d=min(max(x.x-.62,x.y),max(x.y-.62,x.x));float th=smoothstep(.17+aa,.17-aa,d);vec3 c=mix(vD.rgb*vD.rgb*.8,uInk*(.7+.6*step(.5,fract((n.x*step(x.x,x.y)+n.y)*5.))),th);col=mix(col,c,uKo);}
  // the shade a lid throws on the ball
  float b=atan(n.y,n.z);vec2 l=sd<0.?uLid.xz:uLid.yw;float tl=sd<0.?uTilt.x:uTilt.y,ea=mix(1.12,-.32,l.x)+tl*n.x*sd*.62;col*=mix(.30,1.,smoothstep(-.02,.42,ea-b))*mix(.62,1.,smoothstep(1.,.72,length(n.xy)));
  // cornea: the bulge over the iris bends the light its own way
  float bu=1.-smoothstep(R*.95,R*1.2,r0);{float fz=smoothstep(.0025,.013,px),e=length(n.xy);col=mix(col,uInk*.8,smoothstep(.93-.34*fz,.99-.14*fz,e)*(1.-.6*max(uKo,uSwirl)));sEye=1.-.85*fz;}tBend=(n-g*cs)*.55*bu;tRough=.055;tEye=true;
  // the light of the sewing room: one slanted pill and its small friend, the same side in both eyes
  float ko=1.-max(uKo,uSwirl*.6);vec2 c=n.xy-g.xy*.55-v.xy*.12-vec2(-.24,.36);c=mat2(.86,.5,-.5,.86)*c;float hl=1.-smoothstep(.0,aa*2.,length(vec2(max(abs(c.x)-.1,0.),c.y))-.115);vec2 c2=n.xy-g.xy*.55-v.xy*.12-vec2(.27,-.3);float h2=1.-smoothstep(0.,aa*2.,length(c2)-.075);tEmit=vec3(1.,.98,.94)*(hl*.95+h2*.42)*ko*step(b,ea-.02)*sEye;}
 else if(k==0){tMetal=vD.x;tGlow=vD.z;}
 else{ // cloth: which layer, how many tiles to the metre when it has no UVs, how rough, how fuzzy
  float layer=k==3?1.:k==4?2.:k==5?3.:k==6?4.:k==7?5.:k==8?6.:k==9?7.:k==12?14.:13.;int pr=int(vD.w*15.+.5);bool uv=vU.x>-50.;vec4 t;
  if(uv){vec2 dx=dFdx(vU),dy=dFdy(vU);t=textureGrad(uSheet,vec3(vU,layer),dx,dy);sl=t.rg-.5;/* a tile is about 9 cm */tHx=dot(sl,dx)*.09;tHy=dot(sl,dy)*.09;}else t=boxTex(layer,k==10?9.:7.,sl,0.);
  if(pr>0){vec2 pu=uv?vU:vP.xy*7.;vec4 m=texture(uSheet,vec3(pu*(pr==1||pr==4?vec2(1.,.5):vec2(.5)),pr<5?9.:10.));int c=(pr-1)&3;float a=c==0?m.r:c==1?m.g:c==2?m.b:m.a;col=mix(col,vD.rgb*vD.rgb,a);}
  float h=t.b,nn=t.a-.5;
  if(k==3||k==4){col=pow(col,vec3(1.32-.36*h))*(.42+.66*h);tHx*=3.1;tHy*=3.1;tFuzz=.62;tRough=.93;}
  else if(k==5){float bg=boxLow(vP*2.6);float worn=smoothstep(.45,1.,.55*bg+.12*nn+.5*smoothstep(.72,.97,vS.w)*(.6+.8*nn)+.2*vS.z);col=mix(col*(.5+.62*h),mix(col,vec3(dot(col,vec3(.33)))*vec3(1.,1.08,1.2)+.12,.6),worn*(.2+.5*h));tHx*=2.;tHy*=2.;tFuzz=.12;tRough=.86;}
  else if(k==6){col=pow(col,vec3(1.22-.28*h))*(.62+.46*h)*(1.+.12*nn);tHx*=2.6;tHy*=2.6;tFuzz=.9;tRough=.96;}
  else if(k==7){col*=(.74+.32*h)*(1.+.07*nn);tHx*=1.5;tHy*=1.5;tFuzz=.36;tRough=.88;}
  else if(k==8){col*=(.52+.56*h)*(1.+.16*nn);tHx*=2.4;tHy*=2.4;tRough=mix(.62,.36,h);}
  else if(k==9){col*=.9+.14*h;tHx*=.7;tHy*=.7;tRough=.34;tFuzz=.25;}
  else if(k==12){col*=.72+.3*h;tHx*=4.;tHy*=4.;tRough=.4;}
  else{col*=(.72+.36*h)*(1.+.14*nn);tHx*=1.6;tHy*=1.6;tFuzz=.7;tRough=.95;}
  // a hem: folded over (thicker, a groove where it ends) and sewn down with a double row of thread
  if(vS.w>0.&&k!=10){float mm=(1.-vS.w)*60.;/* mm from the edge */float g=exp(-pow((mm-17.)/1.5,2.));col*=1.-.42*g;float lift=smoothstep(18.5,16.5,mm);col*=1.+.07*lift;
   float aa=max(fwidth(mm)*.7,.35);for(int i=0;i<2;i++){float c=i==0?9.5:13.2,th=1.-smoothstep(.9,.9+aa,abs(mm-c));float da=fract(uv?vU.x*9.:vP.x*110.);th*=smoothstep(.1,.2,da)*smoothstep(.8,.7,da);col=mix(col,mix(col*2.2+.12,vec3(.95,.78,.45),k==5?.75:.2),th*.8);}}}
#endif
 if(face){float ink=M.x;vec3 ic=uInk;if(k==1){/* yarn: a twist in the thread, up close */float tw=.5+.5*sin((q.x+q.y*1.6)*38.);ic*=mix(1.,.55+.9*tw,1.-smoothstep(.0012,.004,px));}
  if(sh<=0.){col=mix(col,ic,ink);tFuzz*=1.-ink;tRough=mix(tRough,.6,ink);if(M.y>0.){col=mix(col,mouthCol,M.y);tFuzz*=1.-M.y;tRough=mix(tRough,.42,M.y);tHx*=1.-M.y;tHy*=1.-M.y;tWarm*=1.-M.y;tAO=mix(tAO,.85,M.y);}
   // the skin rolls into the lip
   col*=1.-.30*exp(-max(0.,M.z)*11.)*(1.-ink)*(k==2?.7:1.);}}}`;
const FN=`#include <normal_fragment_maps>
if(tEye){vec3 nb=normal;/* the bend is told in the eye's own frame; seen on screen right is right and up is up, near enough for a highlight */normal=normalize(normal+mat3(viewMatrix)*vec3(0.)+vec3(-tBend.x*sign(vViewPosition.z),tBend.y,0.)*.9);}
else if(tHx!=0.||tHy!=0.){vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),r1=cross(b,normal),r2=cross(normal,a);float d=dot(a,r1);normal=normalize(abs(d)*normal-sign(d)*(tHx*r1+tHy*r2));}`,
FL=`#include <lights_fragment_end>
{vec3 gn=nonPerturbedNormal;float nv=saturate(dot(gn,geometryViewDir)),e=1.-nv;vec3 k=diffuseColor.rgb;reflectedLight.indirectDiffuse*=tAO;reflectedLight.directDiffuse*=mix(1.,tAO,.45);reflectedLight.indirectSpecular*=tAO*(tEye?.55*sEye:.8);
 if(tFuzz>0.){float f=e*e*tFuzz;vec3 w=mix(vec3(1.),1./max(k,vec3(.1)),.24);reflectedLight.directDiffuse*=1.+f*1.0*w;reflectedLight.indirectDiffuse*=1.+f*1.6*w;reflectedLight.indirectSpecular*=.35;}
#if NUM_DIR_LIGHTS > 0
 vec3 sl=directionalLights[0].direction,sc=directionalLights[0].color;float lit=dot(reflectedLight.indirectDiffuse,vec3(.333))/max(.02,dot(k,vec3(.333)));float air=min(1.,2.*lit),back=saturate(dot(-geometryViewDir,sl)*.6+.4);
 // fibres catch the sun from behind; thin parts of the skin glow red
 if(tFuzz>.5)reflectedLight.directDiffuse+=air*sc*k*back*back*e*e*e*.30*tFuzz;
 if(tThin>0.){float th=saturate(.35-dot(gn,sl))*back;reflectedLight.directDiffuse+=air*sc*tThin*th*(k*.35+vec3(.05,.0,.0))*vec3(1.,.27,.16);}
 if(tWarm>0.){float nl=dot(gn,sl),w=smoothstep(-.35,.05,nl)*smoothstep(.45,.02,nl);reflectedLight.directDiffuse+=air*sc*k*vec3(.13,.028,.012)*w*tWarm;}
#endif
 if(tWarm>0.)reflectedLight.indirectDiffuse+=min(1.,2.*dot(reflectedLight.indirectDiffuse,vec3(.333))/max(.02,dot(k,vec3(.333))))*k*vec3(1.,.36,.22)*(.05+.26*e*e)*tWarm;}`,
FE=`#include <emissivemap_fragment>
totalEmissiveRadiance+=tEmit+vT.rgb*tGlow;`,
FO=`{float f=1.-saturate(dot(nonPerturbedNormal,normalize(vViewPosition)));f*=f;outgoingLight+=diffuseColor.rgb*uOwn.y+mix(diffuseColor.rgb,vec3(1.),.55)*f*f*uOwn.x;}
outgoingLight=mix(outgoingLight,vec3(1.35,1.3,1.2),uFlash);
#ifdef COUNT_DOTS
outgoingLight=vec3(1./255.);
#endif
#include <opaque_fragment>`;
const v4=(x=0,y=0,z=0,w=0)=>({value:new THREE.Vector4(x,y,z,w)}),v3=(x=0,y=0,z=0)=>({value:new THREE.Vector3(x,y,z)});
/** Everything about one toy that changes from picture to picture. The material reads it, face.js writes it. */
export const knobs=()=>({uSheet:{value:sheetTex()},uFlash:{value:0},uOwn:{value:new THREE.Vector2()},uFull:{value:0},uPile:{value:1},uLean:v3(),uTime:{value:0},uSwirl:{value:0},uKo:{value:0},uEyeC:v4(0,-9,0,1),uEyeR:v4(1,1,1,1),uEyeD:v4(.74,.3,0,.1),uLid:v4(),uTilt:{value:new THREE.Vector2()},uGaze:v4(),uBrowL:v3(),uBrowR:v3(),uMouth:v4(.6,.3,0,0),uMouth2:v4(),uMouthAt:v4(0,-9,-99,1),uInk:v3(.02,.012,.012)});
/** The one toy material. All toys, all parts: the same program. */
export function toyMaterial(U,pile,count){const m=new THREE.MeshStandardMaterial({roughness:1,metalness:1});if(pile)m.defines.PILE='';if(count)m.defines.COUNT_DOTS='';if(count==='looks')m.defines.discard='{}';m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);const V=(a,b)=>s.vertexShader=s.vertexShader.replace(a,b),F=(a,b)=>s.fragmentShader=s.fragmentShader.replace(a,b);
  V('#include <common>',VERT0);V('#include <beginnormal_vertex>',VERT1);V('#include <begin_vertex>',VERT2);V('#include <skinning_vertex>',VERT3);
  F('#include <common>',FRAG0);F('#include <color_fragment>','{vec3 c;toy(c);diffuseColor.rgb=c;}');F('#include <roughnessmap_fragment>','float roughnessFactor=tRough;');F('#include <metalnessmap_fragment>','float metalnessFactor=tMetal;');F('#include <normal_fragment_maps>',FN);F('#include <lights_fragment_end>',FL);F('#include <emissivemap_fragment>',FE);F('#include <opaque_fragment>',FO)};
 m.customProgramCacheKey=()=>'toylab';return m}

// ---- from what the puppet sews to one mesh ------------------------------------------------------------------------------
/** Shares of a face that melt() looks for: bones whose triangles are the old eyes and mouths (they make room for the new ones). */
const OLD=['eyeOpen','eyeKo','eyeLid','eyeHappy','mCalm','mOh','mGrin'];
/** A = the toy of puppet.js (A.parts with `near` or `far` geometry, all in the resting pose). o.kindOf(mat) -> {kind,rep,print,dye2} for cloth, o.bone = names -> bone numbers, o.tail, o.hair = colour test, o.make(parts) adds the face. Returns {geo, pile:[near, mid], stats}. */
export function melt(A,which,o){const B=o.bone,old=new Set(OLD.map(k=>B[k]).filter(x=>x!==undefined)),out={P:[],N:[],T:[],D:[],S:[],U:[],si:[],sw:[],I:[],piece:[]},c=new THREE.Color(),rest=[];
 // one tile of a weave is always as big as it should be, whatever UVs a piece came with (prints keep their own size)
 const fit=(g,cl)=>{if(cl.print||cl.fit)return;const p=g.attributes.position,u=g.attributes.uv,I=g.index.array;let a=0,b=0,n=0,m=0;for(let i=0;i<I.length;i+=3){const[x,y,z]=[I[i],I[i+1],I[i+2]],e=[0,1,2].map(k=>p.getComponent(y,k)-p.getComponent(x,k)),f=[0,1,2].map(k=>p.getComponent(z,k)-p.getComponent(x,k)),du1=u.getX(y)-u.getX(x),dv1=u.getY(y)-u.getY(x),du2=u.getX(z)-u.getX(x),dv2=u.getY(z)-u.getY(x),d=du1*dv2-du2*dv1;if(abs(d)<1e-7)continue;const w=abs(d);a+=w*hypot(...e.map((v,k)=>(v*dv2-f[k]*dv1)/d));b+=w*hypot(...e.map((v,k)=>(f[k]*du1-v*du2)/d));n+=w}
  if(n){const T=TILE[cl.kind]||.1;cl.rep=[max(1,Math.round(a/n/T)),max(1,Math.round(b/n/T))]}cl.fit=1};
 for(const x of A.parts){const g=x[which],a=g.attributes,n=a.position.count,paint=x.kind==='tex'&&a.color,skin=x.mat?.customProgramCacheKey?.()==='toyskin',cl=x.kind==='tex'&&!paint?o.kindOf(x.mat):null;if(x.kind==='tex'&&!paint&&!cl){let own=false;for(let i=0;i<n&&!own;i++)own=!old.has(a.skinIndex.getX(i));if(own)rest.push(x);continue}
  if(cl)fit(x.near,cl);const base=out.P.length/3;out.piece.push([base,n,x]);
  for(let i=0;i<n;i++){const b=a.skinIndex.getX(i);out.P.push(a.position.getX(i),a.position.getY(i),a.position.getZ(i));out.N.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));for(let j=0;j<4;j++){out.si.push(a.skinIndex.getComponent(i,j));out.sw.push(Math.round(a.skinWeight.getComponent(i,j)*255))}
   let k=K.solid,r=.5,ao=1,w=0,d=[0,0,0,0],t,u=[-99,0];
   if(x.kind==='fur'){k=K.fur;t=o.dye?.(a.position.getX(i),a.position.getY(i),a.position.getZ(i),b)||[a.aTint.getX(i),a.aTint.getY(i),a.aTint.getZ(i)];ao=1-.55*a.color.getX(i);c.setRGB(...t).lerp(W1,.2);d=[sqrt(c.r),sqrt(c.g),sqrt(c.b),0];w=1;r=.95}
   else if(cl){k=cl.kind;c.set(cl.dye);t=[c.r,c.g,c.b];c.set(cl.dye2??cl.dye);d=[sqrt(c.r),sqrt(c.g),sqrt(c.b),(cl.print||0)/15];u=[a.uv.getX(i)*cl.rep[0],a.uv.getY(i)*cl.rep[1]];r=.9}
   else if(skin){k=K.skin;t=[a.color.getX(i),a.color.getY(i),a.color.getZ(i)];r=.6}
   else{t=x.kind==='solid'?[a.aTint.getX(i),a.aTint.getY(i),a.aTint.getZ(i)]:[a.color.getX(i),a.color.getY(i),a.color.getZ(i)];const S=x.kind==='solid'?[a.aSurf.getX(i),a.aSurf.getY(i),a.aSurf.getZ(i),a.aSurf.getW(i)]:[.7,0,0,0];r=S[0];d=[S[1],S[2],min(1,S[3]),0];
    // matte bits without a weave: hair becomes wool, trims become felt
    if(r>.8&&S[1]<.1&&!S[3]){const hair=o.hair?.(b,a.position.getX(i),a.position.getY(i),a.position.getZ(i),t);k=hair?K.hair:o.weave?.(b)??K.felt;w=hair?.4:0;c.setRGB(...t).lerp(W1,hair?.1:0);d=[sqrt(c.r),sqrt(c.g),sqrt(c.b),0]}}
   out.T.push(...t.map(v=>sqrt(max(0,min(1,v)))),1);out.D.push(...d);out.S.push(k,r,ao,w);out.U.push(...u)}
  const ix=g.index.array;for(let i=0;i<ix.length;i+=3){if(old.has(a.skinIndex.getX(ix[i])))continue;if(o.gone&&x.kind==='solid'&&o.gone([a.aTint.getX(ix[i]),a.aTint.getY(ix[i]),a.aTint.getZ(ix[i])],a.position.getX(ix[i]),a.position.getY(ix[i]),a.position.getZ(ix[i]),a.aSurf.getX(ix[i])))continue;out.I.push(ix[i]+base,ix[i+1]+base,ix[i+2]+base)}}
 const t0=performance.now();shade(out);const t1=performance.now();trim(out,o);const t2=performance.now();o.make?.(out,which);const T=[t1-t0,t2-t1,performance.now()-t2].map(v=>v|0);
 const n=out.P.length/3,g=new THREE.BufferGeometry(),u8=(a,k)=>{const r=new Uint8Array(a.length);for(let i=0;i<a.length;i++)r[i]=max(0,min(255,Math.round(a[i]*k)));return r},add=(k,a,w,f)=>g.setAttribute(k,new THREE.BufferAttribute(a,w,f)),i8=new Int8Array(n*4);for(let i=0;i<n;i++)for(let j=0;j<3;j++)i8[i*4+j]=Math.round(out.N[i*3+j]*127);
 const S=new Uint8Array(n*4);for(let i=0;i<n;i++){S[i*4]=out.S[i*4];for(let j=1;j<4;j++)S[i*4+j]=Math.round(max(0,min(1,out.S[i*4+j]))*255)}
 add('position',new Float32Array(out.P),3);add('normal',new THREE.BufferAttribute(i8,4,true).array,4,true);add('aTint',u8(out.T,255),4,true);add('aDye',u8(out.D,255),4,true);add('aSurf',S,4,false);add('aUV',new Float32Array(out.U),2);add('skinIndex',new Uint8Array(out.si),4);add('skinWeight',new Uint8Array(out.sw),4,true);
 const ix=n>65535?new Uint32Array(out.I):new Uint16Array(out.I);g.setIndex(new THREE.BufferAttribute(ix,1));g.boundingSphere=A.parts[0].near.boundingSphere;
 // the pile: only triangles that have hair to show
 const F=[];for(let i=0;i<ix.length;i+=3)if([0,1,2].some(k=>{const v=ix[i+k];const q=S[v*4]%20;return(q===K.fur||q===K.hair)&&S[v*4+3]>4}))F.push(ix[i],ix[i+1],ix[i+2]);const fi=new THREE.BufferAttribute(n>65535?new Uint32Array(F):new Uint16Array(F),1);
 const pile=F.length?PILES.map(N=>{const p=new THREE.InstancedBufferGeometry();for(const k in g.attributes)p.setAttribute(k,g.attributes[k]);p.setIndex(fi);p.setAttribute('aShell',new THREE.InstancedBufferAttribute(new Float32Array([...Array(N)].map((_,i)=>(N-i)/(N+.35)))/* outermost first: what lies under it fails the depth test and is never lit */,1));p.instanceCount=N;p.boundingSphere=g.boundingSphere;return p}):[];
 return{geo:g,pile,rest,times:T,stats:{corners:n,tris:ix.length/3|0,furTris:F.length/3|0,bytes:n*(12+4+4+4+4+8+4+4)+ix.byteLength+fi.array.byteLength}}}
const W1=new THREE.Color(1,1,1);
/** Soft shade where things meet: collar on neck, chin on chest, between the legs. A coarse grid of what is where, then a few looks outward from every corner. */
function shade(o){const c=.021,X=96,Y=100,Z=96,g=new Uint8Array(X*Y*Z),at=(x,y,z)=>{const i=floor(x/c+48),j=floor(y/c+4),k=floor(z/c+48);return i<0||j<0||k<0||i>=X||j>=Y||k>=Z?-1:(j*Z+k)*X+i},P=o.P,N=o.N,I=o.I,M=(i,s)=>{const k=o.S[i*4];return k===K.fur||k===K.skin?1:k===K.hair?2:4};o.grid={g,at,c};
 for(let i=0;i<I.length;i+=3){const[a,b,d]=[I[i],I[i+1],I[i+2]],m=M(a);for(const[u,v,w]of[[1,0,0],[0,1,0],[0,0,1],[.34,.33,.33],[.5,.5,0],[0,.5,.5],[.5,0,.5]]){const q=at(P[a*3]*u+P[b*3]*v+P[d*3]*w,P[a*3+1]*u+P[b*3+1]*v+P[d*3+1]*w,P[a*3+2]*u+P[b*3+2]*v+P[d*3+2]*w);if(q>=0)g[q]|=m}}
 const n=P.length/3,D=[[0,0],[.75,0],[-.75,0],[0,.75],[0,-.75],[.55,.55],[-.55,-.55]];for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2],a=N[i*3],b=N[i*3+1],e=N[i*3+2],h=abs(b)<.9?[-e,0,a]:[0,e,-b],l=hypot(...h)||1,t=h.map(v=>v/l),s=[b*t[2]-e*t[1],e*t[0]-a*t[2],a*t[1]-b*t[0]];let k=0,q=0;
  for(const[u,v]of D){const dx=a+t[0]*u+s[0]*v,dy=b+t[1]*u+s[1]*v,dz=e+t[2]*u+s[2]*v,L=hypot(dx,dy,dz);for(let r=2.1;r<7;r+=1.6){const f=r*c/L,j=at(x+dx*f,y+dy*f,z+dz*f);q+=1/r;if(j>=0&&g[j]){k+=1/r;break}}}
  o.S[i*4+2]*=1-.72*min(1,k/q*2.6)}}
/** How long the hair stands where, what is thin enough to glow, how far a cloth's edge is. */
function trim(o,opt){const P=o.P,N=o.N,S=o.S,n=P.length/3,{g,at}=o.grid,B=opt.bone;
 for(let i=0;i<n;i++){const k=S[i*4],b=o.si[i*4],x=P[i*3],y=P[i*3+1],z=P[i*3+2];if(k===K.fur||k===K.hair){let l=k===K.hair?.26:b===B.tail?.98:b===B.head||b===B.jowl?.5:b===B.earL||b===B.earR?.34:b===B.armL||b===B.armR?.42:.5;
    // nothing sticks through a shirt
    for(let r=.008;r<.05;r+=.012){const q=at(x+N[i*3]*r,y+N[i*3+1]*r,z+N[i*3+2]*r);if(q>=0&&(g[q]&4)){l*=.12;break}}if(N[i*3+1]<-.35&&y<.09)l*=.06;/* soles: the pads show */l*=opt.bald?.(x,y,z,b,N[i*3+2],o.T,i*4)??1;S[i*4+3]=l}
  else if(k===K.skin){const t=opt.thin?.(x,y,z,b)||0,f=opt.paint?.(x,y,z,b);o.D[i*4+2]=t;if(f){o.D[i*4]=f[0];o.D[i*4+1]=f[1]}}}
 // cloth edges: corners on an edge that only one triangle has
 for(const[b0,cnt,x]of o.piece){if(x.kind!=='tex'||S[b0*4]<3||S[b0*4]>9)continue;const id=i=>Math.round(P[i*3]*2e3)+'_'+Math.round(P[i*3+1]*2e3)+'_'+Math.round(P[i*3+2]*2e3),E=new Map(),ix=x.src||x.near.index.array;if(x.near.attributes.position.count!==cnt)continue;for(let i=0;i<ix.length;i+=3)for(let k=0;k<3;k++){const a=id(ix[i+k]+b0),b=id(ix[i+(k+1)%3]+b0);if(a===b)continue;const key=a<b?a+'|'+b:b+'|'+a,e=E.get(key);e?e.n++:E.set(key,{n:1,a:ix[i+k]+b0,b:ix[i+(k+1)%3]+b0})}
  const R=[];for(const e of E.values())if(e.n===1&&(S[b0*4]!==K.twill||o.si[e.a*4]!==B.hips&&o.si[e.a*4]!==B.body&&P[e.a*3+1]<.45))R.push(e);{const M=R.map(e=>[0,1,2].map(k=>(P[e.a*3+k]+P[e.b*3+k])/2)),keep=R.filter((e,i)=>!M.some((m,j)=>j!==i&&hypot(m[0]-M[i][0],m[1]-M[i][1],m[2]-M[i][2])<.003));R.length=0;R.push(...keep)}if(!R.length||R.length>900)continue;for(let i=b0;i<b0+cnt;i++){let m=1;for(const e of R)for(const j of[e.a,e.b]){const d=(P[i*3]-P[j*3])**2+(P[i*3+1]-P[j*3+1])**2+(P[i*3+2]-P[j*3+2])**2;if(d<m)m=d}m=sqrt(m);if(m<.058)S[i*4+3]=max(.02,1-m/.06)}}}
/** The skeleton of a rig with this skin on: [body, pile]. */
export function wear(m,U,count){const mat=toyMaterial(U,false,count),out=[new THREE.SkinnedMesh(m.geo,mat)];if(m.pile.length){const p=new THREE.SkinnedMesh(m.pile[0],toyMaterial(U,true,count));p.renderOrder=-1;/* before the body, for the same reason */p.castShadow=false;out.push(p)}for(const x of out){x.receiveShadow=true;x.frustumCulled=false}out[0].castShadow=true;return out}
