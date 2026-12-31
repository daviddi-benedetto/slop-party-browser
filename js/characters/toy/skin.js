// The one material of the cast, by Hattie: skin, short fur, fourteen cloths, felt lids, wet eyes, metal, plastic. What a spot is made of stands in its corners (sheet.js pack()), so a whole toy is ONE mesh and ONE draw call,
// plus one more for the pile of the fur (thin shells) while somebody is close. Two programs for everybody, both must be compiled while loading (wear() any toy with fur and render it once).
//
// ---- HOW TO USE (Tobias) ------------------------------------------------------------------------------------------------
//  const geo=G.map(geometry)                                   G = levels from pack() (posted by the worker); geo[i] = {body, pile:[5, 3 and 2 layers]|null}
//  const U=knobs(); place(U,F) (face.js); const [body,pile]=wear(geo,U); add both to the root and bind both to the skeleton (pile may be null).
//  dress(body,pile,geo,level,layers,U,metres)   every few pictures: level 0/1/2; layers 0, 2, 3 or 5 (the fur sinks away between 3.5 and 4.5 m instead of popping). layersFor(metres,rank,ultra,phone,room) says how many: 3 closer than 2.6 m, 2 up to 4.5 m, for the two nearest toys (rank 0 and 1), none on phones or below ultra; room=true (dressing room): 5
//  U.uDetail.value = 1 near, 0 beyond ~14 m or on low: no looks into the sheet at all, plain colours.     U.uFlash, U.uOwn as in puppet.js.     U.uLean = lean of the fur against the movement (toy space, about -velocity*.03, at most .8 long)
//  sheetTex(data) takes the array of sheetData() from a worker, so the page does not stop for 0.2 s.
//  The mesh for shadows, outline and ghost needs nothing of this: body.geometry with any skinned material (eyes and lids sit right in the resting pose).
import * as THREE from 'three';import './body.js';/* first, or sew.js asks sheet.js for its rows before they are there */import {sheetData,K} from './sheet.js';
const VERT0=`#include <common>
attribute vec4 aTint,aSurf;
#ifdef PILE
attribute float aShell;
#else
const float aShell=0.;
#endif
uniform vec3 uLean;uniform float uPile;uniform vec4 uEyeC,uEyeR,uEyeS,uLid,uBrowUp;uniform vec2 uTilt;uniform vec3 uBrowL,uBrowR;uniform vec4 uMouth,uMouthAt,uEyeD,uCheek,uNose;
centroid varying vec4 vT;varying vec3 vP;varying vec3 vN;varying vec3 vB;varying vec2 vU;centroid varying vec4 vS;
vec3 toyP;float toyFur,toyKind;mat3 toyM;vec3 toyL;`,
VERT1=`#include <beginnormal_vertex>
{float kd=aSurf.x;toyKind=mod(kd,20.);float def=floor(kd/20.);toyP=position;toyFur=0.;toyL=vec3(0.);float sd=position.x<0.?-1.:1.;
 if(def>.5&&def<1.5||toyKind==11.){ // eyes and lids live in the frame of their eye: right, up, out; the two eyes are not the same size
  float cy=uEyeR.w,sy=sqrt(1.-cy*cy)*sd,cx=uEyeC.w,sx=sqrt(1.-cx*cx);vec3 f=vec3(sy*cx,sx,-cy*cx),r=vec3(cy,0.,sy),u=cross(r,f);u=u.y<0.?-u:u;toyM=mat3(r,u,f);vec3 c=vec3(uEyeC.x*sd,uEyeC.yz);float s=sd<0.?uEyeS.x:uEyeS.y;
  if(def>.5){float lo=uv.y<0.?1.:0.,v=abs(uv.y),x=uv.x,w=sqrt(max(0.,1.-x*x));vec2 l=sd<0.?uLid.xz:uLid.yw;float t=sd<0.?uTilt.x:uTilt.y;
   // the edge of a lid as an angle over the eye: 1.12 = wide open above, -1.12 = wide open below
   float aU=mix(1.12,-.32,l.x)+t*x*sd*.62,aL=mix(-1.12,.28,l.y)+t*x*sd*.25,mt=smoothstep(.2,.04,aU-aL),mi=.5*(aU+aL),a=lo<.5?mix(aU,min(aU,mi)-.03,mt):mix(aL,max(aL,mi)+.03,mt); // lids that nearly touch, touch
   float back=lo<.5?2.1:-2.0,g=clamp(v/.8,0.,1.),e=clamp((v-.8)/.2,0.,1.),b=mix(back,v>1.001?min(a,mix(.50,.74,uEyeS.w)):a,g)-(lo<.5?mix(.12,.03,uEyeS.w):-.03)*e,grow=mix(mix(mix(lo<.5?1.2:1.1,1.12,uEyeS.w),1.0,e*e),.9,smoothstep(.1,.0,lo<.5?l.x:l.y)); // a wide open lid sinks into the eye
   grow=mix(grow,1.02,(1.-uEyeS.w)*x*x*x*x); // people: the lid closes in at the corners, no points beyond the ball

   vec3 q=vec3(x*1.02,w*sin(b),w*cos(b));toyL=q;vec3 o=q*vec3(grow,grow,grow*1.02);if(v>1.001)o=q*1.05+normalize(vec3(x*.8,.5,.75))*(v-1.);toyP=c+toyM*(o*uEyeR.xyz*s);objectNormal=normalize(toyM*mix(q/uEyeR.xyz*uEyeR.y,vec3(0.,lo<.5?-1.:1.,.2),e*.8));}
  else{toyL=(toyP-c)*toyM/uEyeR.xyz;toyP=c+toyM*(toyL*uEyeR.xyz*s);}}
 else if(def>1.5){vec3 b=sd<0.?uBrowL:uBrowR;float t=uv.x,d=mix(b.x,b.z,t)+(b.y-.5*(b.x+b.z))*(1.-(2.*t-1.)*(2.*t-1.));toyP+=uBrowUp.xyz*(d+uv.y*uBrowUp.w);toyP+=objectNormal*uBrowUp.w*.5;}
 else if((toyKind<2.5||toyKind==13.)&&position.z<uMouthAt.z){ // the jaw goes down with the mouth, the cheeks go up with a smile
  vec2 q=(position.xy-uMouthAt.xy)/uMouthAt.w;float j=uMouth.z*.40*exp(-q.x*q.x*.5-(q.y+.75)*(q.y+.75)*1.6);toyP.y-=j*uMouthAt.w;toyP.z-=j*.18*uMouthAt.w;
  float c=exp(-pow(abs(q.x)-uMouth.x-.38,2.)*5.-pow(q.y-.42,2.)*5.);toyP+=objectNormal*c*(.16*max(0.,uMouth.y)+uEyeD.z)*uMouthAt.w*smoothstep(-.02,-.06,position.z);}
 if(toyKind==1.||toyKind==15.){toyFur=aSurf.w*(.026/255.)*uPile;float t=aShell;vec3 k=vec3(0.,-.75,.62);k-=objectNormal*dot(k,objectNormal);toyP+=objectNormal*toyFur*t*(1.-.18*t)+k*toyFur*t*t*.6;}}`,
VERT2=`#include <begin_vertex>
transformed=toyP;`,
VERT3=`#include <skinning_vertex>
#ifdef PILE
transformed+=uLean*toyFur*aShell*aShell;
#endif
{vec3 w=(modelViewMatrix*vec4(transformed,1.)).xyz;
#ifdef USE_SKINNING
mat3 M3=mat3(modelViewMatrix)*mat3(skinMatrix);// three.js has already put both bind matrices into skinMatrix
#else
mat3 M3=mat3(modelViewMatrix);
#endif
vB=-w*M3;if(toyKind==11.)vB=vB*toyM/uEyeR.xyz*uEyeR.y;}
vT=vec4(aTint.rgb*aTint.rgb,aShell);vP=position;vN=toyKind==11.?toyL:normal;vU=uv;vS=vec4(toyKind,aSurf.y/255.,aSurf.z,aTint.a);
#ifndef PILE
if(toyKind==2.&&uEyeS.w<.5){vT.rgb*=mix(vec3(1.),vec3(1.,.93,.86),smoothstep(.55,.78,dot(vT.rgb,vec3(.3,.6,.1)))); // the palest skins get a little peach
 // people: a little red at nose, ears, cheeks and fingers. Worked out at the corners, costs nothing per dot
 vec3 n3=position-uNose.xyz;vec2 c=vec2(abs(position.x)-uCheek.x,position.y-uCheek.y)/uCheek.z;float fl=aSurf.w*(.55/255.);if(position.z<-.02&&position.y>uMouthAt.y-.2)fl+=exp(-dot(n3,n3)*900.)*.6+exp(-dot(c,c)*.75)*.62;
 vT.rgb*=mix(vec3(1.),mix(vec3(1.04,.77,.72),vec3(1.24,.92,.86),1.-smoothstep(.05,.30,dot(vT.rgb,vec3(.3,.6,.1)))),min(fl,1.));}
#endif
#ifdef PILE
vU=vec2(aSurf.w/255.,0.);
#else
if(toyKind==2.)vU=vec2(aSurf.w/255.,0.);else if(aSurf.x>39.)vU=vec2(uv.y*.02+uv.x*.05,uv.x*.1);else if(aSurf.x>19.)vU=vec2(0.);
#endif`;
/** The coarse bodies have no beds for the eyes: eyes, lids and brows are told to be a little nearer than they are (in depth only). */
const VERT4=`#include <project_vertex>
if(uEyeS.z>0.&&(aSurf.x>19.||toyKind==11.)){vec4 e=projectionMatrix*vec4(mvPosition.xyz*(1.-uEyeS.z/length(mvPosition.xyz)),1.);gl_Position.z=e.z/e.w*gl_Position.w;}`;
const FRAG0=`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uSheet;uniform float uGap,uFlash,uFull,uTime,uSwirl,uKo,uDetail;uniform vec2 uOwn;uniform vec4 uEyeC,uEyeR,uEyeS,uLid,uGaze,uMouth,uMouth2,uMouth3,uMouth4,uMouthAt,uEyeD,uCheek,uNose,uStub;uniform vec2 uTilt;uniform vec3 uInk,uWhite;
centroid varying vec4 vT;varying vec3 vP;varying vec3 vN;varying vec3 vB;varying vec2 vU;centroid varying vec4 vS;
float tRough,tMetal,tFuzz,tAO,tThin,tGlow,tHx,tHy,tWarm,tDim,sEye=1.;vec3 tBend,tEmit;bool tEye,tHead;
float rbox(vec2 p,vec2 b,float r){p=abs(p)-b+r;return length(max(p,0.))+min(max(p.x,p.y),0.)-r;}
/** The mouth: x = how much ink, y = how much of mouthCol, z = distance to the lip (+ outside). Everything comes from a few numbers, so any two moods blend. q in tenths of a big head. */
vec3 mouthCol,mLip;vec4 mouth(vec2 q,vec3 v,bool fur){float w=uMouth.x,op=uMouth.z,a=clamp(q.x/w,-1.,1.),yc=uMouth.y*(a*a-.45)*.9+uMouth.w*(-a*.5+.18*a*a)+uMouth2.z*sin(q.x*13.+uTime*9.)*.1*(1.-a*a)*(1.-.75*min(1.,op*2.));
 float e=sqrt(max(0.,1.-pow(abs(a),2.6))),up=op*mix(.18,1.,uMouth2.y*uMouth2.y)*e,lo=op*e,dy=q.y-yc,k=(uMouth.y*1.8*a-uMouth.w*.5)/w;float ox=max(abs(q.x)-w,0.),sk=mix(1./sqrt(1.+k*k*.8),1.,smoothstep(0.,.12,ox));float d=(dy>0.?dy-up:-dy-lo)*sk;d=ox>0.?length(vec2(ox,dy*sk)):d;
 {float ro=smoothstep(.5,.8,uMouth2.y)*smoothstep(.15,.35,op);if(ro>0.){vec2 R=vec2(w,op*(dy>0.?mix(.18,1.,uMouth2.y*uMouth2.y):1.)),P=vec2(q.x,dy)/R;float f=length(P);d=mix(d,f*(f-1.)/max(length(P/R),1e-3),ro);}} // a round mouth: an egg without corners

 float aa=max(fwidth(q.y),.004)*.9,r=max(uEyeD.w*(1.-mix(.7,.35,uEyeS.w)*a*a),aa*.85);mLip=vec3(a,(dy-up)*sk,(-dy-lo)*sk);if(fur&&dy>up){float ph=max(abs(q.x+sin(q.y*9.)*.01)+r*.25,q.y-.40);d=min(d,ph);}{vec3 N=normalize(vN);vec2 g=normalize(vec2(-k,1.)*(1.-smoothstep(0.,.1,ox))*.1+vec2(sign(q.x)*ox,abs(dy*sk)+1e-4)*sign(dy+1e-5)*vec2(1.,sign(dy+1e-5))*smoothstep(0.,.1,ox));float f=dot(vec3(g,0.),N);d*=d>0.?1./sqrt(max(.1,1.-f*f)):1.;}vec4 o=vec4((1.-smoothstep(r-aa,r+aa,d))*smoothstep(0.,.015,uEyeD.w),0.,d,0.);
 vec3 ivory=mix(vec3(.76,.66,.51),vec3(1.,.95,.83),uEyeS.w)*(1.-.45*tDim);
 if(op>.02&&d<0.){o.y=1.-smoothstep(-r*.4-aa,-r*.4+aa,d);
  // teeth and tongue lie behind the lips: they move the other way when you look from the side
  vec2 p=q-v.xy/max(.35,v.z)*.14;float ay=clamp(p.x/w,-1.,1.),yb=uMouth.y*(ay*ay-.45)*.9+uMouth.w*(-ay*.5+.18*ay*ay),es=sqrt(max(0.,1.-pow(abs(ay),2.6))),yu=yb+op*mix(.18,1.,uMouth2.y*uMouth2.y)*es,yl=yb-op*es;
  float dk=uEyeS.w*(1.-smoothstep(.18,.36,dot(vT.rgb,vec3(.3,.6,.1))));/* dark fur: the inside of a mouth is dark too, a big red one would read as painted lips */mouthCol=mix(mix(vec3(.10,.022,.016),vec3(.085,.008,.014),uEyeS.w),mix(mix(vec3(.20,.045,.035),vec3(.36,.035,.045),uEyeS.w),vec3(.020,.012,.014),dk),smoothstep(yu,yl,p.y));mouthCol=mix(mouthCol,vec3(.018,.011,.013),dk);float T=clamp(uMouth2.x,0.,1.)*mix(1.-smoothstep(.5,.85,uMouth2.y)/* a round, shocked mouth of a person shows none */,1.-dk,uEyeS.w)/* no row of white teeth in dark fur, one fang is enough */,clench=clamp(uMouth2.x-1.,0.,1.);
  {vec2 c=(p-vec2(-uMouth.w*.25,yl+op*.12))/vec2(w*.6,max(.05,op*.62*uMouth2.w));float t=dot(c,c);if(uMouth2.w>.02&&t<1.){float g=1.-exp(-c.x*c.x*90.)*.3*smoothstep(1.,.3,t);mouthCol=mix(mouthCol,mix(vec3(.70,.27,.22),mix(vec3(.88,.20,.21),vec3(.17,.085,.09),dk),uEyeS.w)*g*(.62+.5*(1.-t)),smoothstep(1.,1.-aa*9.,t));}}
  if(T>.02){float h=mix(min(.22,op*.6)*T,(yu-yl)*1.05,clench),yt=mix(yu,uMouth.y*-.405+op*mix(.18,1.,uMouth2.y*uMouth2.y),uMouth2.y*uMouth2.y*(1.-clench))-p.y,in1=smoothstep(.2,.6,T)*smoothstep(h+aa,h-aa,yt)*step(-.02,yt)*mix(smoothstep(1.,.90,abs(ay)),1.,uEyeS.w);in1*=1.-uMouth4.x*(1.-smoothstep(.075-aa,.075+aa,abs(p.x+.01)));float gx=abs(fract(p.x*mix(2.7,4.2,clench)+.5)-.5),gap=1.-mix(.13,.32,uEyeS.w)*(1.-smoothstep(.0,.05,gx));gap*=1.-mix(.42,.5,uEyeS.w)*clench*(1.-smoothstep(.012,.03+aa,abs(p.y-(yu+yl)*.5)));mouthCol=mix(mouthCol,ivory*gap*(.74+.26*smoothstep(-.02,.09,yt)),in1);tEmit+=ivory*gap*in1*.07;}
  mouthCol*=.42+.58*smoothstep(0.,.17,-d);}
 // tongue hanging out over the lip
 if(uMouth3.z>.02){float L=.40*uMouth3.z,y0=yc-lo*.55;vec2 c=vec2(q.x-w*.12,q.y-y0+L*.5);float tw=clamp(w*.40,.12,.22),t=rbox(c,vec2(tw*(1.-.12*smoothstep(0.,L*.5,c.y)),L*.5+.05),tw*.96);if(t<r+aa){o.x=max(o.x*step(0.,t),1.-smoothstep(r*.7-aa,r*.7+aa,abs(t)));if(t<0.){float in1=1.-smoothstep(-r*.7-aa,-r*.7+aa,t);mouthCol=mix(mouthCol,mix(vec3(.90,.24,.25),vec3(.42,.16,.17),max(tDim,uEyeS.w*(1.-smoothstep(.18,.36,dot(vT.rgb,vec3(.3,.6,.1))))))*(1.-.34*exp(-c.x*c.x*900.)*smoothstep(-L*.5,L*.2,c.y+.05))*(.7+.4*smoothstep(0.,.12,-t))*(.72+.28*smoothstep(L*.6,-.05,c.y)),in1);o.y=max(o.y,in1);o.z=-.2;}}}
 // the one tooth that shows (toward the bigger eye), or two big ones
 {float n=step(uMouth3.x,uMouth3.y),len=mix(uMouth3.x*.165*(1.-min(1.,uMouth2.x*1.6)),uMouth3.y*.30,n),xc=mix(-w*.42,0.,n);if(len>.02&&vP.z<uMouth4.z){float x=q.x-xc,ac=n>.5?0.:xc/w,yt=uMouth.y*(ac*ac-.45)*.9+uMouth.w*(-ac*.5+.18*ac*ac)+op*mix(.18,1.,uMouth2.y*uMouth2.y)*sqrt(max(0.,1.-pow(abs(ac),2.6)));float px=n>.5?abs(x)-.088:x;float t=rbox(vec2(px,q.y-yt+len*.5-.02),vec2(mix(.068,.084,n)*(1.+.25*(q.y-yt)/len),len*.5+.02),.05);
   float ed=r*.6;if(t<ed+aa&&q.y<yt+.02){float ln=1.-smoothstep(ed-aa,ed+aa,t),in1=1.-smoothstep(-aa,aa,t);o.x=max(o.x,ln*.85)*(1.-in1);mouthCol=mix(mouthCol,ivory*(.80+.24*smoothstep(yt-len,yt,q.y)),max(in1,step(o.y,.01)));o.y=max(o.y,in1);if(in1>.5)o.z=-.2;}}}
 return o;}
void toy(inout vec3 col){int k=int(vS.x+.5);float sh=vT.w,ao=vS.w,lt=smoothstep(.34,.72,dot(vT.rgb,vec3(.3,.6,.1))),dim=1.-smoothstep(.10,.24,dot(vT.rgb,vec3(.3,.6,.1)));tHead=k==1||k==2||k==13||k==15||k==0&&vS.y>.2;tDim=tHead&&k!=13?dim:0.;/* dark skin and dark fur: nothing round a mouth or an eye may turn pale, not the lips, not the edge light, not a hit *//* a light coat: light goes through white hair, so the ground between the hairs is cream and not grey */tRough=vS.y;tMetal=0.;tFuzz=0.;tAO=ao;tThin=0.;tGlow=0.;tHx=tHy=0.;tBend=vec3(0.);tEmit=vec3(0.);tWarm=0.;tEye=false;col=vT.rgb;
 vec3 dx=dFdx(vP),dy=dFdy(vP);float px=sqrt(max(dot(dx,dx),dot(dy,dy)));vec4 M=vec4(0.);bool face=false;vec2 q=vec2(9.);float lipB=0.;
 // the one look into the sheet: which layer, how many tiles to the metre, and from which side
 #ifdef PILE
 // most dots of a layer end here, after one look into the sheet: nothing else is worked out before. A dot that finds no hair looks once more, half a layer deeper along the line of sight: three layers look like six
 vec3 n3=normalize(vN),A=abs(vN),v3=normalize(vB),P3=vP;A+=vec3(.2,-.2,.1)*sin(vP.x*71.)*sin(vP.z*67.+vP.y*53.);bool az=A.z>A.x&&A.z>A.y,ax=A.x>A.y;float lod=log2(max(px,1e-5)*2688.)-.5,nv=saturate(dot(v3,n3)),kv=min(1.37,1.12+.25*(1.-nv));
 #define HAIR(p) textureLod(uSheet,vec3((az?p.xy+.071:ax?p.zy:p.xz+.037)*10.5,0.),lod)
 if(vU.x<.012)discard;vec4 t=HAIR(P3);float h=t.b*(.56+.44*t.a);
 if(h*kv<sh){sh-=uGap;P3-=(v3-n3*nv)*(uGap*.026*vU.x/max(nv,.28));t=HAIR(P3);h=t.b*(.56+.44*t.a);if(h*kv<sh)discard;}
#else
 float layer=-1.;vec2 s=vec2(9.),tu=vU,tx,ty;bool boxed=k==1||k==2||k==10||k==15;
 if(k==1){layer=0.;s=vec2(10.5);}else if(k==2){layer=8.;s=vec2(7.5);}else if(k==3){layer=1.;s=vec2(7.6);}else if(k==4){layer=2.;s=vec2(10.);}else if(k==5){layer=3.;s=vec2(12.5);}else if(k==6||k==15){layer=4.;s=vec2(k==6?17.:11.);}else if(k==7){layer=5.;s=vec2(10.);}
 else if(k==8){layer=6.;s=vec2(8.);}else if(k==9){layer=7.;s=vec2(10.);}else if(k==10){layer=13.;s=vec2(8.);}else if(k==11)layer=11.;else if(k==12){layer=14.;s=vec2(3.4);}else if(k==13){layer=12.;s=vec2(7.,2.2);}else if(k==14){layer=15.;s=vec2(11.);}
 if(boxed){vec3 a=abs(vN);if(k==1){float j=.22*sin(vP.x*71.+3.*sin(vP.y*53.))*sin(vP.z*67.+2.*sin(vP.x*41.));a+=vec3(j,-j,j*.5);}if(a.z>a.x&&a.z>a.y){tu=vP.xy+.071;tx=dx.xy;ty=dy.xy;}else if(a.x>a.y){tu=vP.zy;tx=dx.zy;ty=dy.zy;}else{tu=vP.xz+.037;tx=dx.xz;ty=dy.xz;}}else{tx=dFdx(vU);ty=dFdy(vU);}
 float tl2=sqrt(max(dot(tx*s,tx*s),dot(ty*s,ty*s))),lod=log2(max(tl2,1e-5)*256.)-.5;vec4 t=vec4(.5,.5,.62,.5);
 if(k!=11&&layer>=0.&&lod<6.5&&uDetail>.5)t=textureLod(uSheet,vec3(tu*s,layer),lod);vec2 sl=t.rg-.5;{float f=min(1.,1.4*px*s.x/max(tl2,1e-6));tHx=dot(sl,tx)*f;tHy=dot(sl,ty)*f;}
#endif
 if((k==1||k==2||k==8||k==0&&vS.y>.2)&&vP.z<uMouthAt.z){q=(vP.xy-uMouthAt.xy)/uMouthAt.w;if(abs(q.x)<uMouth.x+.45&&q.y<.8&&q.y>-1.3){face=true;M=mouth(q,normalize(vec3(vB.x,vB.y,-vB.z)),k==1);}}
#ifdef PILE
 if(face){/* the hair starts beside the yarn, not in it: the edge of the mouth is drawn smooth on the body below */if(h*smoothstep(uEyeD.w*.9,uEyeD.w+.16,M.z)*1.2<sh)discard;if(M.y>.01)discard;}
 {float calm=smoothstep(.0014,.0052,px),top=mix(sh,.62,calm*.7),deep=smoothstep(-.05,.7,top);col=mix(col,mix(col,vec3(1.),.2),smoothstep(.35,1.,top)*.5);col=pow(col,vec3(1.28-.3*top))*mix(mix(vec3(.5),vec3(.90,.85,.79),lt),vec3(1.),deep)*mix(.9+.2*t.a,1.,.5*lt)*(.95+.1*t.b);float nap=sin(vP.x*17.+2.3*sin(vP.y*11.+1.))*sin(vP.y*14.+2.*sin(vP.z*15.));col*=1.+mix(.05,.16,dim)*nap;col=mix(col,col*1.7+.03,dim*smoothstep(.35,1.,top)*.7);tFuzz=1.05;tRough=.95;tAO*=mix(mix(.55,.84,lt),1.,top);}
#else
 if(k==1){ // short fur without its pile: felted, with tufts and the way it was stroked
  float calm=smoothstep(.0014,.0052,px),h=t.b*(.56+.44*t.a),top=mix(.35+.5*h,.3*h,uFull*step(.02,vU.x)*(face?smoothstep(uEyeD.w+.02,uEyeD.w+.17,M.z):1.));top=mix(top,.62,calm*.7);col=pow(col,vec3(1.28-.3*top))*mix(mix(vec3(.6),vec3(.92,.87,.81),lt),vec3(1.),smoothstep(-.05,.7,top))*mix(.9+.2*t.a,1.,.5*lt);float nap=sin(vP.x*17.+2.3*sin(vP.y*11.+1.))*sin(vP.y*14.+2.*sin(vP.z*15.));col*=1.03+mix(.05,.16,dim)*nap;col=mix(col,col*1.7+.03,dim*smoothstep(.45,.85,mix(h,.65,calm)+.25*nap)*.6);/* dark fur: lighter tips, in strokes, from near and from far */{float b=(1.9-.8*lt)*(1.-.7*calm);tHx*=b;tHy*=b;}tFuzz=1.;tRough=.95;}
 else if(k==2){ // soft vinyl skin, painted by hand
  float fade=1.-smoothstep(.0012,.0045,px);col*=1.+(t.a-.5)*vec3(.05,.12,.13);tHx*=.32*fade;tHy*=.32*fade;if(uEyeS.w<.5)ao=mix(ao,1.,.42);tAO=ao;tThin=vU.x;tRough=.50+.14*t.b;tFuzz=.3;tWarm=1.+.9*smoothstep(.45,.75,dot(vT.rgb,vec3(.3,.6,.1)));
  if(uEyeS.w<.5){bool hd=vP.z<-.02&&vP.y>uMouthAt.y-.2;
   // the fold above the eye, a warm lid under it, a breath of shade below
   float sz=vP.x<0.?uEyeS.x:uEyeS.y;vec2 e=vec2(abs(vP.x)-uEyeC.x,vP.y-uEyeC.y)/(uEyeR.xy*sz);if(hd&&dot(e,e)<3.6){float r=length((e-vec2(.05,-.30))*vec2(.92,1.)),w=smoothstep(.35,.85,e.y),A=max(fwidth(r),.012);float cr=(1.-smoothstep(.02,.02+A+.05,abs(r-1.46)))*w;
    col*=mix(vec3(1.),vec3(.95,.80,.76),smoothstep(1.5,1.36,r)*smoothstep(.0,.4,e.y)*.7);col*=mix(vec3(1.),vec3(.70,.52,.47),cr*.5);col*=mix(vec3(1.),vec3(.93,.82,.80),exp(-pow((length(e)-1.22)/.12,2.))*smoothstep(.1,-.6,e.y)*.7);}}}
 else if(k==11){ // an eye under a wet dome
  vec3 n=normalize(vN),v=normalize(vB);float sd=vP.x<0.?-1.:1.;vec2 gz=sd<0.?uGaze.xy:uGaze.zw;vec3 g=normalize(vec3(gz,1.));float cs=dot(n,g),R=uEyeD.x,r0=sqrt(max(0.,2.-2.*cs));
  vec2 p=n.xy-g.xy;float dep=.32*(1.-smoothstep(R*.7,R*1.25,r0));p-=v.xy/max(.38,v.z)*dep;float r=length(p*vec2(1.,.96)),aa=fwidth(r)+.002,an=atan(p.y,p.x),fz=smoothstep(.0025,.013,px),Rq=min(R,1.02);
  vec3 white=uWhite*(.84+.16*smoothstep(1.,.3,length(n.xy))),ir=col;vec4 f=vec4(.5);if(uDetail>.5&&fz<.9)f=textureLod(uSheet,vec3(an/6.2832*2.,clamp((r-uEyeD.y)/Rq,0.,1.)*.5,11.),log2(max(px,1e-5)*3000.));
  float rr=r/Rq,pu=uEyeD.y+.16*fz*min(R,1.)*(uEyeS.w-.35*(1.-uEyeS.w));ir=pow(ir,vec3(mix(1.12,.86,uEyeS.w)))*(.8+1.3*f.b);ir=mix(ir,ir*2.1+.06,smoothstep(.1,1.,-p.y/Rq)*.8*smoothstep(1.02,.55,rr));ir=mix(ir,ir*ir*1.6+ir*.5,smoothstep(pu+.16,pu+.03,r)*.6);ir*=1.-.86*smoothstep(.76-.06*f.a,1.,rr);ir*=mix(1.,.5,smoothstep(-.1,.9,p.y/Rq));
  if(uEyeS.w<.5)ir+=(col*1.1+vec3(.055,.021,.008))*exp(-pow((rr-.72)/.22,2.))*smoothstep(.55,-.65,p.y/Rq);
  ir=mix(ir,vec3(.006,.005,.008),1.-smoothstep(pu-aa,pu+aa+.02,r));
  if(uSwirl>.01){float w=sin(an*sd+log(r+.03)*5.2+uTime*7.);ir=mix(ir,mix(vec3(.02,.015,.03),white,smoothstep(-.25,.25,w)),uSwirl);}
  col=mix(ir,white,smoothstep(R-aa,R+aa,r)*(1.-uSwirl));
  if(uKo>.01){vec2 x=abs(vec2(n.x+n.y,n.x-n.y))*.7071;float d=min(max(x.x-.62,x.y),max(x.y-.62,x.x)),th=smoothstep(.17+aa,.17-aa,d);vec3 c=mix(uWhite*(.85+.25*fz),uInk*(.7+.6*step(.5,fract((n.x*step(x.x,x.y)+n.y)*5.))),th);col=mix(col,c,uKo);}
  // the shade a lid throws on the ball
  float b=atan(n.y,n.z);vec2 l=sd<0.?uLid.xz:uLid.yw;float tl=sd<0.?uTilt.x:uTilt.y,ea=mix(1.12,-.32,l.x)+tl*n.x*sd*.62;col*=mix(.30,1.,smoothstep(-.02,.42,ea-b))*mix(.62,1.,smoothstep(1.,.72,length(n.xy)));
  // cornea: the bulge over the iris bends the light its own way; from far away the rim gets thicker, or a pale eye is lost
  float bu=1.-smoothstep(R*.95,R*1.2,r0),el=length(n.xy);col=mix(col,uInk*.8,smoothstep(.93-mix(.10,.30,uEyeS.w)*fz,.99-mix(.02,.12,uEyeS.w)*fz,el)*(1.-.6*max(uKo,uSwirl)));sEye=1.-.8*fz;tBend=(n-g*cs)*.55*bu*(1.-fz);tRough=mix(.055,.4,fz);tEye=true;tAO=mix(ao,1.,.5);
  // the light of the sewing room: one slanted pill and its small friend, the same side in both eyes
  float ko=1.-max(uKo,uSwirl*.6);vec2 c=n.xy-g.xy*.55-v.xy*.12-vec2(-.24,mix(.27,.36,uEyeS.w));c=mat2(.86,.5,-.5,.86)*c;float ah=min(aa*2.,.15),hl=1.-smoothstep(.0,ah,length(vec2(max(abs(c.x)-.1,0.),c.y))-.115);vec2 c2=n.xy-g.xy*.55-v.xy*.12-vec2(.27,-.3);float h2=1.-smoothstep(0.,ah,length(c2)-.075);tEmit=vec3(1.,.98,.94)*(hl*mix(.95,.5,fz)+h2*.42*(1.-fz))*ko*step(b,ea-.02);}
 else if(k==0){tFuzz=vS.z/255.;}
 else if(k==16){tMetal=1.;}
 else if(k==17){tGlow=1.;}
 else if(k==13){ // hair: painted strands, a soft band of light across them
  float h=t.b;col*=(.62+.62*h)*(.94+.12*t.a);col=mix(col,col*1.5+.015,smoothstep(.62,.95,h)*.35);tHx*=1.5;tHy*=1.5;tRough=.5-.12*h;tFuzz=.3;}
 else{ // cloth: how deep, how rough, how fuzzy
  float h=t.b,nn=t.a-.5;int pr=int(vS.z/16.+.5);
  if(pr>0){vec4 m=texture(uSheet,vec3(vU*(pr==1||pr==4?vec2(9.,4.5):vec2(5.))*(boxed?0.:1.),pr<5?9.:10.));int c=(pr-1)&3;float a=c==0?m.r:c==1?m.g:c==2?m.b:m.a;float lu=dot(col,vec3(.3,.6,.1));col=mix(col,lu>.32?col*col*.55+col*.12:mix(col,vec3(1.,.86,.62),.78),a);}
  if(k==3||k==4){col=pow(col,vec3(1.30-.34*h))*(.46+.66*h);tHx*=2.6;tHy*=2.6;tFuzz=.62;tRough=.93;}
  else if(k==5){float worn=smoothstep(.62,1.,.55*ao+.5*nn+.22*sin(vP.x*31.+3.*sin(vP.y*19.))*sin(vP.y*23.)+.2);col=mix(col*(.52+.62*h),mix(col,vec3(dot(col,vec3(.33)))*vec3(1.,1.08,1.2)+.12,.6),worn*(.15+.5*h));tHx*=2.;tHy*=2.;tFuzz=.12;tRough=.86;}
  else if(k==6||k==15){col=pow(col,vec3(1.22-.28*h))*(.64+.46*h)*(1.+.12*nn);tHx*=1.7;tHy*=1.7;tFuzz=.9;tRough=.96;}
  else if(k==7){col*=(.74+.34*h)*(1.+.07*nn);tHx*=1.5;tHy*=1.5;tFuzz=.36;tRough=.88;}
  else if(k==8){col*=(.55+.56*h)*(1.+.16*nn);tHx*=2.;tHy*=2.;tRough=mix(.62,.38,h);}
  else if(k==9){col*=.9+.14*h;tHx*=.7;tHy*=.7;tRough=.32;tFuzz=.25;}
  else if(k==12){col*=.72+.3*h;tHx*=4.;tHy*=4.;tRough=.4;}
  else if(k==14){col*=(.72+.36*h)*(1.+.1*nn);tHx*=1.5;tHy*=1.5;tFuzz=.2;tRough=.84;}
  else{col*=(.74+.36*h)*(1.+.14*nn);tHx*=1.5;tHy*=1.5;tFuzz=.7;tRough=.95;}}
 // cheeks as somebody chose them
 if((k==1||k==2||k==0&&vS.y>.2)&&uCheek.w>.5&&vP.z<-.02){vec2 c=vec2(abs(vP.x)-uCheek.x,vP.y-uCheek.y)/uCheek.z;float d2=dot(c,c);int ck=int(uCheek.w+.5);if(d2<3.){float dk=1.-smoothstep(.06,.34,dot(vT.rgb,vec3(.3,.6,.1)));
   if(ck==1)col=mix(col,k==1?mix(col,vec3(.95,.30,.30),.55):uEyeS.w<.5?col*mix(vec3(1.05,.56,.58),vec3(1.40,.74,.70),dk)+vec3(.03,.0,.008):col*mix(vec3(1.22,.44,.40),vec3(1.42,.62,.56),dk)+vec3(.05,.0,.004),(1.-smoothstep(.0,uEyeS.w<.5?2.6:1.5,d2))*mix(.62,.8-.4*dim,uEyeS.w));
   else if(ck==2){float m=0.,A=max(fwidth(c.x),.02);m=max(m,1.-smoothstep(.13,.13+A,length(c-vec2(-.62,.18))));m=max(m,1.-smoothstep(.17,.17+A,length(c-vec2(-.12,.42))));m=max(m,1.-smoothstep(.12,.12+A,length(c-vec2(.42,.30))));m=max(m,1.-smoothstep(.16,.16+A,length(c-vec2(.14,-.16))));m=max(m,1.-smoothstep(.12,.12+A,length(c-vec2(-.36,-.30))));m=max(m,1.-smoothstep(.11,.11+A,length(c-vec2(.66,-.12))));col=mix(col,col*mix(vec3(.58,.36,.26),vec3(.40,.34,.32),dk),m*.85);}
   else if(ck==3&&vP.x>0.){vec2 p=mat2(.88,-.47,.47,.88)*(c+vec2(.1,0.));float t=rbox(p,vec2(1.05,.36),.34),A=max(fwidth(p.x),.01),in1=1.-smoothstep(-A,A,t);vec3 pl=mix(vec3(.93,.62,.38),vec3(.98,.82,.62),1.-smoothstep(-A,A,rbox(p,vec2(.38,.30),.1)));vec2 g=fract(p*5.)-.5;pl*=1.-.22*(1.-smoothstep(.12,.2,length(g)))*step(.42,abs(p.x));col=mix(col*(1.-.45*exp(-max(t,0.)*14.)),pl*(.8+.2*smoothstep(0.,.1,-t)),in1);tFuzz*=1.-in1;tWarm*=1.-in1;}
   else if(ck==4&&vP.x<0.){float A=max(fwidth(c.x),.02),d=length(c-vec2(-.55,-.35));col=mix(col,uInk*.9,1.-smoothstep(.17,.17+A,d));}}}
 if(face){float ink=M.x;vec3 ic=uInk;if(k==1){/* yarn: a twist in the thread, up close */float tw=.5+.5*sin((q.x+q.y*1.6)*38.);ic*=mix(1.,.55+.9*tw,1.-smoothstep(.0012,.004,px));}
  // the skin rolls into the lip: shade in the line, a little swelling below it, a pout if asked for
  float z=max(0.,M.z),near=exp(-z*11.)*(1.-ink);col*=1.-.30*near*(k==2?.7:1.);if(k==2){float lp=exp(-pow((z-.10)/.075,2.)),dk=1.-smoothstep(.06,.34,dot(col,vec3(.3,.6,.1)));
   if(uEyeS.w>.5){vec3 lip=mix(col*vec3(1.05,.62,.58)+vec3(.05,.0,.0),col*vec3(1.2,.90,.88),dk);col=mix(col,lip,max(uMouth3.w*(1.-smoothstep(.10,.17,z)),(.22+.45*dk)*lp*smoothstep(.1,-.1,q.y)));}
   else{ // people have lips: a thin bow above, a fuller one below, only a little redder than the skin
    float a2=mLip.x*mLip.x,en=sqrt(max(0.,1.-a2)),hu=(.10+.05*uMouth3.w)*en*(1.-.38*exp(-a2*50.))+.001,hl=(.165+.05*uMouth3.w)*(1.-.5*smoothstep(.1,.35,uMouth.z)*(1.-uMouth3.w))*en*en+.001,aL=.02+px/uMouthAt.w,up=(1.-smoothstep(hu-aL,hu+aL*.6,mLip.y))*step(0.,mLip.y),lo=(1.-smoothstep(hl-aL*1.6,hl+aL,mLip.z))*step(0.,mLip.z),L=max(up,lo)*smoothstep(1.,.86,abs(mLip.x));
    vec3 lip=mix(mix(col,vec3(.74,.15,.14),.55),col*vec3(1.26,.90,.88)+vec3(.02,.004,.006),dk)*(1.-.16*up)*(1.+.2*lo*exp(-pow((mLip.z-hl*.5)/(hl*.3),2.)-a2*3.));col=mix(col,lip,L*(.8+.2*uMouth3.w));tRough=mix(tRough,.34,L*.8);col*=1.-.16*exp(-pow((mLip.z-hl-.05)/.05,2.))*en;
    ic=mix(ic,col*vec3(.42,.27,.25),mix(.55,1.,smoothstep(-.02,.03,mLip.z))*smoothstep(.06,.2,uMouth.z)); // round an open mouth the line is skin in the shade, no black rim
    if(uStub.w>.5){float hr=max(max(smoothstep(.05,.15,mLip.y),uStub.w>1.5?0.:smoothstep(.12,.21,mLip.z)),smoothstep(.62,1.05,abs(q.x)/uMouth.x)*(uStub.w>1.5?step(0.,mLip.y):1.))*(1.-smoothstep(.30,.46,q.y))*(1.-smoothstep(.56,.74,abs(q.x)));col=mix(col,uStub.rgb*(.75+.5*t.b)*mix(1.,uStub.w>1.5?.42:.7,step(0.,mLip.y)),hr*.92);tWarm*=1.-hr;}}
   lipB=(.10-z)/.0028*lp*(.0035+.004*uMouth3.w)*uMouthAt.w*10.*(1.-smoothstep(.002,.006,px))*smoothstep(.8,.5,q.y);}
  col=mix(col,ic,ink);tFuzz*=1.-ink;tRough=mix(tRough,.6,ink);if(M.y>0.){col=mix(col,mouthCol,M.y);tFuzz*=1.-M.y;tRough=mix(tRough,mix(.36,.95,uEyeS.w*(1.-smoothstep(.18,.36,dot(vT.rgb,vec3(.3,.6,.1))))),M.y);tHx*=1.-M.y;tHy*=1.-M.y;tWarm*=1.-M.y;tAO=mix(tAO,.9,M.y);}}
 {float a=dFdx(M.z),b=dFdy(M.z),m=px/uMouthAt.w*1.3;if(k==2&&M.y<=0.){tHx+=clamp(a,-m,m)*lipB;tHy+=clamp(b,-m,m)*lipB;}} // the swell of the lip: its slope is worked out, not measured from dot to dot (that gave a comb)
#endif
 // folds go deeper in colour, not grey
 if(!tEye)col*=mix(pow(max(col,vec3(.004)),vec3(.34))*.72,vec3(1.),smoothstep(.0,.85,ao));}`;
const FN=`#include <normal_fragment_maps>
if(tEye){normal=normalize(normal+vec3(-tBend.x*sign(vViewPosition.z),tBend.y,0.)*.9);}
else if(tHx!=0.||tHy!=0.){vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),r1=cross(b,normal),r2=cross(normal,a);float d=dot(a,r1);vec3 n2=abs(d)*normal-sign(d)*(tHx*r1+tHy*r2);float l2=dot(n2,n2);if(l2>1e-24)normal=n2/sqrt(l2);}`,
FL=`#include <lights_fragment_end>
{vec3 gn=nonPerturbedNormal;float nv=saturate(dot(gn,geometryViewDir)),e=1.-nv;vec3 k=diffuseColor.rgb;reflectedLight.indirectDiffuse*=mix(.42,1.,tAO);reflectedLight.directDiffuse*=mix(.72,1.,tAO);reflectedLight.indirectSpecular*=tAO*(tEye?.55*sEye:tAO*(.8-.3*tWarm));if(tEye)reflectedLight.directSpecular*=sEye;
 if(tFuzz>0.){float f=e*e*tFuzz;vec3 w=mix(vec3(1.),1./max(k,vec3(.1)),.24);reflectedLight.directDiffuse*=1.+f*1.0*w;reflectedLight.indirectDiffuse*=1.+f*1.6*w;reflectedLight.indirectSpecular*=1.-.65*step(.35,tFuzz);}
#if NUM_DIR_LIGHTS > 0
#ifndef SUN_DIR
#define SUN_DIR directionalLights[0].direction
#define SUN_COL directionalLights[0].color
#endif
 vec3 sl=SUN_DIR,sc=SUN_COL;float air=min(1.,2.*dot(reflectedLight.indirectDiffuse,vec3(.333))/max(.02,dot(k,vec3(.333)))),back=saturate(dot(-geometryViewDir,sl)*.6+.4);
 // fibres catch the sun from behind; thin parts of the skin glow red
 if(tFuzz>.5)reflectedLight.directDiffuse+=air*sc*k*back*back*e*e*e*.30*tFuzz;
 if(tThin>0.){float th=saturate(.35-dot(gn,sl))*back;reflectedLight.directDiffuse+=air*sc*tThin*th*(k*.35+vec3(.05,.0,.0))*vec3(1.,.27,.16);}
 if(tWarm>0.){float nl=dot(gn,sl),w=smoothstep(-.35,.05,nl)*smoothstep(.45,.02,nl);reflectedLight.directDiffuse+=air*sc*k*vec3(.13,.028,.012)*w*tWarm;reflectedLight.indirectDiffuse+=air*k*vec3(1.,.36,.22)*(.05+.26*e*e)*tWarm;}
#endif
}`,
FE=`#include <emissivemap_fragment>
totalEmissiveRadiance+=tEmit+vT.rgb*tGlow*.75;`,
FO=`{float f=1.-saturate(dot(nonPerturbedNormal,normalize(vViewPosition)));f*=f;outgoingLight+=diffuseColor.rgb*uOwn.y+mix(diffuseColor.rgb,vec3(1.),.55*(1.-.75*tDim))*f*f*uOwn.x;}
outgoingLight=clamp(outgoingLight,0.,6.);/* no spark ever reaches the glow */
// a hit: white along the edge, in the middle its own colours light up, so face and team stay. Farther off the white reaches in deeper, and on the smallest level (uEyeS.z, see dress) all clothes go white, or nobody sees it at 20 m. Eyes never do
if(uFlash>0.){float r=1.-saturate(dot(nonPerturbedNormal,normalize(vViewPosition)));r=tEye?0.:uEyeS.z>.025?tHead?r*r:1.:uEyeS.z>.01?r*sqrt(r):r*r;outgoingLight=mix(outgoingLight,mix(max(outgoingLight,diffuseColor.rgb)*(tEye?1.15:1.7)+(tEye?.02:.09),mix(vec3(1.35,1.3,1.2),diffuseColor.rgb*2.6+vec3(.12,.09,.07),tDim),r),uFlash);}
#ifdef COUNT_DOTS
outgoingLight=vec3(1./255.);
#endif
#include <opaque_fragment>`;
let tex;/** The shared sheet as a texture. data = sheetData() made somewhere else. */
export function sheetTex(data){if(tex)return tex;tex=new THREE.DataArrayTexture(data||sheetData(),256,256,16);tex.format=THREE.RGBAFormat;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;return tex}
const v4=(x=0,y=0,z=0,w=0)=>({value:new THREE.Vector4(x,y,z,w)}),v3=(x=0,y=0,z=0)=>({value:new THREE.Vector3(x,y,z)}),v2=(x=0,y=0)=>({value:new THREE.Vector2(x,y)}),f1=x=>({value:x});
/** Everything about one toy that changes from picture to picture. The material reads it, face.js writes it. */
export const knobs=()=>({uSheet:f1(sheetTex()),uDetail:f1(1),uFlash:f1(0),uOwn:v2(),uFull:f1(0),uPile:f1(1),uGap:f1(0),uLean:v3(),uTime:f1(0),uSwirl:f1(0),uKo:f1(0),uEyeC:v4(0,-9,0,1),uEyeR:v4(1,1,1,1),uEyeS:v4(1,1,0,0),uEyeD:v4(.74,.3,0,.08),uLid:v4(),uTilt:v2(),uGaze:v4(),uBrowL:v3(),uBrowR:v3(),uBrowUp:v4(0,1,0,0),uMouth:v4(.6,.3,0,0),uMouth2:v4(),uMouth3:v4(),uMouth4:v4(),uNose:v4(0,-9,0,0),uStub:v4(),uFarEye:f1(.07),uMouthAt:v4(0,-9,-99,1),uCheek:v4(0,-9,1,0),uInk:v3(.02,.012,.012),uWhite:v3(.9,.85,.75)});
/** The one toy material. All toys, all parts: the same program (pile = the second one). count is for tools/ only. */
export function toyMaterial(U,pile,count){const m=new THREE.MeshStandardMaterial({roughness:1,metalness:1,blending:THREE.NoBlending/* solid, as before. But 'solid or mixed' is part of a shader's key: said this way, a friend can turn see-through (veil in puppet.js) without a new shader */});if(pile)m.defines.PILE='';if(count)m.defines.COUNT_DOTS='';if(count==='looks')m.defines.discard='{}';m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);const V=(a,b)=>s.vertexShader=s.vertexShader.replace(a,b),F=(a,b)=>s.fragmentShader=s.fragmentShader.replace(a,b);
  V('#include <common>',VERT0);V('#include <beginnormal_vertex>',VERT1);V('#include <begin_vertex>',VERT2);V('#include <skinning_vertex>',VERT3);V('#include <project_vertex>',VERT4);
  F('#include <common>',FRAG0);F('#include <color_fragment>','{vec3 c;toy(c);diffuseColor.rgb=c;}');F('#include <roughnessmap_fragment>','float roughnessFactor=tRough;');F('#include <metalnessmap_fragment>','float metalnessFactor=tMetal;');F('#include <normal_fragment_maps>',FN);F('#include <lights_fragment_end>',FL);F('#include <emissivemap_fragment>',FE);F('#include <opaque_fragment>',FO)};
 m.customProgramCacheKey=()=>'toy';return m}
/** One level of pack() -> what the graphics card gets. */
export function geometry(l){const g=new THREE.BufferGeometry();for(const[k,w,n]of[['position',3],['normal',4,1],['aTint',4,1],['aSurf',4],['uv',2],['skinIndex',4],['skinWeight',4,1]])g.setAttribute(k,new THREE.BufferAttribute(l[k],w,!!n));g.setIndex(new THREE.BufferAttribute(l.index,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.8,0),1.6);
 let pile=null;if(l.fur.length){const fi=new THREE.BufferAttribute(l.fur,1);pile=[5,3,2].map(N=>{const p=new THREE.InstancedBufferGeometry();for(const k in g.attributes)p.setAttribute(k,g.attributes[k]);p.setIndex(fi);p.setAttribute('aShell',new THREE.InstancedBufferAttribute(new Float32Array([...Array(N)].map((_,i)=>(N-i)/(N+.35)))/* outermost first: what lies under it fails the depth test and is never lit */,1));p.instanceCount=N;p.boundingSphere=g.boundingSphere;return p})}return{body:g,pile}}
/** [body, pile] as skinned meshes, not yet bound. geo = levels from geometry(). */
export function wear(geo,U,count){const out=[new THREE.SkinnedMesh(geo[0].body,toyMaterial(U,false,count)),null];if(geo[0].pile){const p=out[1]=new THREE.SkinnedMesh(geo[0].pile[0],toyMaterial(U,true,count));p.renderOrder=-1;/* before the body, for the same reason */p.visible=false}for(const x of out)if(x){x.receiveShadow=true;x.frustumCulled=false}out[0].castShadow=true;return out}
/** How many layers of fur: d = metres to the camera, rank = 0 for the nearest toy, 1 for the next, room = the dressing room (one toy, close, nothing else to draw): 5. Every layer looks for hair at two depths, so 3 look like 6. */
export const layersFor=(d,rank,ultra=true,phone=false,room=false)=>phone||!ultra||rank>1?0:room?5:d<2.6?3:d<4.5?2:0;
/** Put on a level and that many layers. U = the knobs of this toy, d = metres to the camera: the fur sinks into the body on the last metre before it goes, so nothing pops. */
export function dress(body,pile,geo,level,layers,U,d=0){body.geometry=geo[level].body;U.uEyeS.value.z=level>1?U.uFarEye.value:level?.02:0;if(pile){const p=level<2&&geo[level].pile;pile.visible=!!(p&&layers);if(pile.visible){pile.geometry=p[layers>3?0:layers>2?1:2];U.uGap.value=.5/(layers+.35)}const f=d<3.5?1:d>4.5?0:4.5-d;U.uPile.value=f;U.uFull.value=pile.visible?f:0}}
