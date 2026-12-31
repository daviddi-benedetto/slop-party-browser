// The faces of the cast, by Hattie. No three.js in here: faceOf() runs in the worker (cast.js calls it), the rest in the page.
// What it is: two glossy eyes (people: the same size within 3%; animals: the toy's left one is bigger, like in our logo), felt or skin lids that really close, brow pads, and a mouth drawn INSIDE the skin or the fur by skin.js from a few numbers,
// so every mood is a mix, nothing is swapped and nothing is made while playing. One small tooth shows on fox, bear, cat, dog, panda and frog; never on people, crocodile, bunny and duck.
//
// ---- HOW TO USE (Tobias) ------------------------------------------------------------------------------------------------
//  worker:  const def=make(look,team), L=build(def,…), W=warpOf(def.shape); for(const l of L)warp(l,W);           (as now)
//           const F=moved(def.face,p=>W.at('head',p)), G=L.map((l,i)=>pack(l,F,i));   post {G,F}                  (moved from face.js, pack from sheet.js; F is plain numbers)
//  page:    const U=knobs(); place(U,F); const [body,pile]=wear(G.map(geometry),U);                                (skin.js; place from face.js) add both to the skeleton, body.geometry / pile.visible by distance: dress() in skin.js
//           const mind=new Face(U,F,seed);
//  a frame: mind.feel(actor,puppet,aimed);  mind.update(dt,lookX,lookY,metres to the camera);  mind.live(puppet,rest,dt,idle) at the very end of pose().
//  events:  mind.want('happy',1,.6) = this mood, how much, for how many seconds. Names: MOODS below. The menu can hold one: mind.stay='proud' (null = let go).
import {B,JOINT} from './body.js';import {lin} from './sew.js';import {K} from './sheet.js';
const {sin,cos,abs,min,max,sqrt,PI,hypot,exp,atan2}=Math,mix=(a,b,t)=>a+(b-a)*t,clamp=(x,a,b)=>max(a,min(b,x)),st=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};

// ---- moods ---------------------------------------------------------------------------------------------------------------
// lu, ll = upper and lower lid (0 open, 1 shut) · ti = tilt (+ angry, - sad) · as = one lid lower · es = size of the eyes (+ bigger) · pu = pupil · ji = nervous eyes · cr = crossed eyes
// bi, bm, bo = brow inside, middle, outside (+ up) · ab = one brow higher
// mw = mouth width · mc = bend (+ smile) · mo = open · ms = one corner up · ro = round upper lip · wa = trembling · te = teeth (1 = upper row, 2 = clenched) · gp = gap between them · tk = the one tooth · bk = two big ones · to = tongue inside · tg = tongue hangs out · lp = pout
// sw = dizzy swirl · ko = stitched X · hp, hr = head nod and tilt · ea = ears (+ up, - flat) · ch = chest out · pf = cheeks puffed
const M0={lu:.22,ll:.06,ti:0,as:0,es:0,pu:.42,ji:0,cr:0,bi:0,bm:0,bo:0,ab:0,mw:.56,mc:.34,mo:0,ms:.05,ro:.2,wa:0,te:0,gp:0,tk:1,bk:0,to:0,tg:0,lp:0,sw:0,ko:0,hp:0,hr:0,ea:0,ch:0,pf:0};
/** What happens in a match. */
export const MOODS={calm:{},
 happy:{lu:.1,ll:.62,es:.02,bi:.22,bm:.42,bo:.2,pu:.46,mw:.76,mc:.5,mo:.7,te:1,to:.9,ro:.12,ea:.3,hp:.08,ch:.3},
 cheeky:{lu:.3,ll:.26,as:.5,ab:1.1,bi:-.2,bm:.02,bo:.05,pu:.36,mw:.7,mc:.2,ms:.85,mo:.24,te:1,ro:.45,tk:1.3,hr:.2,ea:.1},
 angry:{lu:.36,ll:.34,ti:.95,es:-.02,bi:-.8,bm:-.15,bo:.5,pu:.26,mw:.74,mc:-.42,mo:.40,te:2,ro:.7,ea:-.7,hp:-.1,ch:.2},
 scared:{lu:-.22,ll:-.2,ti:-.14,es:.22,bi:1.2,bm:.6,bo:-.1,pu:.15,mw:.5,mc:-.3,mo:.62,te:.7,wa:.8,to:.3,ro:.85,ji:1,ea:-1,hp:.06,ch:-.6},
 hurt:{lu:.66,ll:.62,ti:-.35,as:.3,bi:.5,bm:-.2,bo:-.55,pu:.26,mw:.62,mc:-.55,mo:.6,te:1,to:.5,ro:.25,ea:-.8,hr:-.14,ch:-.4},
 dizzy:{lu:.05,ll:.02,es:.08,bi:.3,bm:.35,bo:-.1,ab:.5,pu:.3,mw:.56,mc:.05,mo:.34,ms:-.2,wa:.8,to:.6,tg:.8,ro:.2,sw:1,ea:-.3,hr:.2,hp:.04},
 proud:{lu:.58,ll:.42,ti:-.1,bi:.3,bm:.6,bo:.3,pu:.36,mw:.72,mc:.66,ms:.2,ea:.5,hp:.22,ch:1,pf:.12},
 sleepy:{lu:.76,ll:.1,ti:-.3,bi:.2,bm:.05,bo:-.35,pu:.4,mw:.3,mc:-.12,mo:.26,ro:.7,to:.4,ea:-.45,hp:-.2,hr:.12,ch:-.4},
 ko:{lu:-.05,ll:-.1,bi:.34,bm:.1,bo:-.2,mw:.52,mc:-.2,mo:.3,to:.6,tg:1,ro:.2,ko:1,ea:-.5}};
/** The mood somebody chose in the menu: how the face rests when nothing happens (look.face). */
export const REST={smile:{},
 grin:{ll:.34,bm:.12,mw:.74,mc:.44,mo:.42,te:1,to:.5,ro:.16},
 smirk:{lu:.3,as:.12,ab:.45,mw:.54,mc:.1,ms:.7,tk:1.2},
 tongue:{ll:.2,bm:.15,mw:.6,mc:.42,mo:.14,te:1,tg:1,ro:.2},
 gap:{ll:.24,mw:.66,mc:.42,mo:.38,te:1,gp:1,tk:0,to:.4,ro:.2},
 grumpy:{lu:.36,ll:.16,ti:.5,bi:-.5,bm:-.1,bo:.15,mw:.5,mc:-.42,tk:1.2},
 shocked:{lu:-.12,ll:-.12,es:.08,pu:.24,bi:.5,bm:.7,bo:.4,mw:.36,mc:0,mo:.46,ro:1,to:.5,tk:0},
 kissy:{lu:.3,ll:.2,bm:.3,mw:.2,mc:0,mo:.12,ro:.9,lp:1,tk:0,pf:.1},
 gritted:{lu:.2,ll:.28,ti:.2,bi:-.2,mw:.72,mc:.12,mo:.34,te:2,ro:.75,tk:0},
 bored:{lu:.46,ll:.08,bm:-.12,bo:-.1,mw:.5,mc:-.03,ms:-.12,tk:.9},
 goofy:{lu:.02,ll:.1,as:.34,ab:.6,cr:.14,mw:.68,mc:.34,ms:.24,mo:.34,te:1,gp:.6,to:.4,tg:.75,ro:.2},
 buck:{ll:.12,bm:.2,mw:.54,mc:.36,bk:1,tk:0}};
/** How the face rests by character (look.temper), under the mood somebody chose: with look.face 'smile' ("Natural") all of it counts, any other mood brings its own mouth and half its own eyes.
 *  bg, br = seconds between two blinks (at least, and up to that much more) · bs = how slow a blink is (1 = a real one) · gx, gy = where the eyes like to be (+ right, + up; gx < 0 for shy: away) · sj = how often they jump (2 = twice as long on one spot) */
export const SOUL={
 sunny:{ll:.17,bi:.06,bm:.16,bo:.06,mw:.62,mc:.42,ea:.12},
 grumpy:{lu:.42,ll:.2,ti:.6,bi:-.66,bm:-.24,bo:.16,mw:.52,mc:-.42,tk:1.2,ea:-.3,hp:-.05,go:{bg:2.6,br:4,bs:1.15,gx:0,gy:.02,sj:1.9}},
 shy:{lu:.12,ll:.1,ti:-.34,es:.05,pu:.5,bi:.74,bm:.26,bo:-.26,mw:.3,mc:.16,ea:-.42,hp:-.1,hr:.1,pf:.08,go:{bg:.7,br:1.9,bs:.85,gx:-.5,gy:-.42,sj:.6}},
 cocky:{lu:.36,ll:.24,as:.2,ab:.95,bi:-.12,mw:.62,mc:.16,ms:.95,tk:1.3,ea:.1,hp:.07,hr:.07,ch:.3,go:{bg:2.4,br:4,bs:1,gx:.12,gy:.04,sj:1.5}},
 sleepy:{lu:.72,ll:.1,as:-.16,ti:-.32,bi:.1,bm:-.06,bo:-.34,pu:.46,mw:.34,mc:-.02,mo:.2,ro:.7,ea:-.5,hp:-.09,hr:.11,ch:-.2,go:{bg:.9,br:2.2,bs:3.4,gx:0,gy:-.14,sj:2.6}},
 posh:{lu:.42,ll:.05,ti:.1,bi:.5,bm:1.15,bo:.62,mw:.2,mc:.16,ms:-.12,lp:.35,ea:.4,hp:.14,ch:.3,go:{bg:2.6,br:3.6,bs:1.9,gx:.16,gy:-.3,sj:2.2}}};
const LIP=new Set('mw,mc,mo,ms,ro,wa,te,gp,tk,bk,to,tg,lp'.split(',')),PACE={bg:1.8,br:3.4,bs:1,gx:0,gy:0,sj:1};
/** The numbers a face rests on. */
export const restOf=(face,temper)=>{const S=SOUL[temper]||SOUL.sunny,R=face&&face!=='smile'?REST[face]:null;return KEYS.map(k=>{const s=S[k]??M0[k];return!R?s:LIP.has(k)?R[k]??M0[k]:k in R?s+(R[k]-M0[k])*.6:s})};
/** Shapes of eyes: s = size, R = iris (1 = to the edge: no white to see), pu = pupil, the rest is added to every mood. */
export const EYES={big:{s:1.06,R:.8,pu:1},dot:{s:.92,lu:.0,R:.92,pu:1.1},sleepy:{s:1,R:.8,pu:1,lu:.36,ll:.05,ti:-.12},wide:{s:1.16,R:.62,pu:.8,lu:-.2,ll:-.12},sharp:{s:1,R:.78,pu:.85,lu:.17,ll:.2,ti:.42},lashes:{s:1.05,R:.82,pu:1.05,lu:.04},crossed:{s:1.04,R:.62,pu:.9,cr:.5,lu:-.06},plush:{s:1,R:.97,pu:1.04}};
/** Brows: th = thickness, len, ar = arch, the rest is added to every mood. none = no hair, but the ridge still moves in the colour of the skin: a face without it cannot say much. */
export const BROWS={soft:{th:1,len:1,ar:1},thick:{th:1.5,len:1.06,ar:.8},thin:{th:.62,len:1,ar:1.2},angry:{th:1.15,len:1,ar:.4,bi:-.42,bo:.28},worried:{th:1,len:1,ar:.6,bi:.42,bo:-.34},raised:{th:1,len:1,ar:1.1,ab:.7},mono:{th:1.15,len:1.02,ar:.7},none:{th:.95,len:.95,ar:1}};
/** Beards: 1 = hair all round the mouth, 2 = only above it. There the skin between hair and lips takes the colour of the hair, or it reads as one big lip. */
const STUB={short:1,full:1,wizard:1,goatee:1,stache:2,handlebar:2,walrus:2};
const KEYS=Object.keys(M0),NK=KEYS.length,ix=Object.fromEntries(KEYS.map((k,i)=>[k,i])),NAMES=Object.keys(MOODS),ROWS=NAMES.map(m=>Float32Array.from(KEYS,k=>MOODS[m][k]??M0[k]));

// ---- building it (worker) ------------------------------------------------------------------------------------------------
const lum=h=>{const c=lin(h);return c[0]*.3+c[1]*.6+c[2]*.1};
/** c, h: see toys.md. Gives {pieces,extras} for the workshop and the plain numbers of the face. The corners of eyes, lids and brows carry (u, v, number of a colour) where others carry a colour: pack() in sheet.js knows. */
export function faceOf(c,h){const f=h.face,look=c.look||{},wild=look.race&&look.race!=='human',m=c.mix,skin=wild?c.coat:c.skin,HY=JOINT.head[1],SK=h.skull||{c:[0,HY+.29,.012],r:[.22,.21,.2]},E=EYES[look.eyes]||EYES.big,BR=BROWS[look.brows]||BROWS.soft,none=!BROWS[look.brows]||look.brows==='none',dark=1-st(.1,.36,lum(skin));
 const ray=(x,y)=>{let z=-.62;for(let i=0;i<70;i++){const d=h.f(x,y,z);if(d<.0006)return z;z+=max(.0006,d*.7);if(z>.1)return NaN}return z},front=(x,y)=>{const z=ray(x,y);return Number.isFinite(z)?z:f.front?.(x,y)??-.15};
 const sc=f.sc||[1,1.12,1],r=f.r*E.s,ex=f.ex,ey=f.ey,q=clamp(1-(ex/SK.r[0])**2-((ey-SK.c[1])/SK.r[1])**2,.15,1),nz=sqrt(q)/SK.r[2],yaw=f.dir?clamp(atan2(f.dir[0],1)*1.1,.08,.45):clamp(atan2(ex/SK.r[0]**2,nz)*.6,.1,.42),pit=f.pit??clamp(atan2((ey-SK.c[1])/SK.r[1]**2,nz)*.35,-.08,.2),ez=f.ez-f.r*sc[2]*(1-E.s)*.85;
 const mw=(f.mw||.066)*1.12,k=clamp(mw/.6,.095,.118),wm0=min(1.55,mw/(.6*k)),mx=f.mx||0,my=f.my-(!wild&&look.beard==='walrus'?.012:0)/* under a walrus the smile sits a little lower, or nobody sees it */,zc=max(front(mx+mw*.95,my),front(mx-mw*.95,my)),bY=f.browY??ey+.098,big=wild?[1.15,1]:[1.03,1];
 // a mouth stays on its snout: how far it may go to the side before the head jumps back (fox), at the lip and a little under it
 let side=.2,back=9;if(wild&&!f.bill){const z0=front(mx,my);back=z0+.165;for(const dy of[.004,-.024])for(let x=.02;x<side;x+=.004)if(!(front(mx+x,my+dy)<z0+.145)){side=x-mw*.07-.006;back=z0+.13;break}}const wm=wm0,wo=min(wm0,max(side,.045)/(.68*k)); // a shut mouth may run on into the cheek, an open one may not

 // how much room there is for an open mouth: down to where the chin turns under, up to the nose
 let chin=my-.012;{const z0=front(mx,my);let y=my-.012;for(;y>my-.16;y-=.006){const z=ray(mx,y);if(!(z<z0+.045))break;chin=y}}let roof=f.nose?f.nose[1]-.026:my+.06;{const z0=front(mx,my);for(let y=my+.01;y<roof;y+=.005)if(ray(mx,y)<z0-.02){roof=y-.004;break}}
 const top=!(front(ex,bY)<ez+.01)||!Number.isFinite(ray(ex,bY)),high=(x,y)=>ez-f.r*.62;
 const x0=look.brows==='mono'?(top?ex*.5:.0):ex*(top?.62:.42),x1=min(ex+f.r*1.02*BR.len+(wild?-.008:.012),SK.r[0]*.86),r0=(wild?.0165:.0148)*BR.th*(f.r/.066)**.5,e=.012,xm=(x0+x1)/2,surf=top?high:front,sl=(surf(xm,bY+e)-surf(xm,bY-e))/(2*e),L=hypot(1,sl);
 const hc=lin(c.hair??0x3a2a20),grey=max(...hc)-min(...hc)<.22*max(...hc)&&lum(c.hair??0)>.3;                                       // white and silver hair keeps its light brows on dark skin and turns a warm grey on light skin
 const hair=none?m(skin,wild?0x3a1a0c:0x7a3420,wild?.3:.12):wild?m(skin,lum(skin)<.05?0xffffff:0x1c0f0a,lum(skin)<.05?.35:.72):grey?m(c.hair,0x7a6a62,lum(skin)>.3?.5:.1):m(c.hair,0x120a08,clamp(.18+(lum(c.hair)-lum(skin)*.8)*2.2,.18,.72)*(lum(skin)>.35?.4:1)),lid=f.lidc??m(skin,0x7a3420,wild?.24:.16),ink=wild?0x24120f:m(skin,dark>.5?0x100403:0x2a0c0a,.84+.06*dark),white=wild?m(0xf6ecd8,skin,.2*dark):m(0xf8f0e2,skin,.06+.2*dark)/* the white of an eye steps back on a dark face */;
 const lids=f.lidcs||[lid,lid],edge=h=>f.ring??m(h,0x1a0a08,wild?.86:.8),COL=[c.iris,lids[0],edge(lids[0]),hair,m(lids[0],skin,wild?.15:.5),lids[1],edge(lids[1]),m(lids[1],skin,wild?.15:.5)],X=[],FAKE=k=>k;
 // a net of corners; every triangle is turned so that it looks the way its corners do
 const net=(a,b,at)=>{const P=[],N=[],C=[],I=[],id=[];for(let j=0;j<=b;j++)for(let i=0;i<=a;i++){const[p,n,q]=at(i/a,j/b);P.push(...p);N.push(...n);C.push(...q)}const T=(x,y,z)=>{const g=i=>[P[i*3],P[i*3+1],P[i*3+2]],[A,D,F]=[g(x),g(y),g(z)],e=D.map((v,i)=>v-A[i]),h=F.map((v,i)=>v-A[i]),c=[e[1]*h[2]-e[2]*h[1],e[2]*h[0]-e[0]*h[2],e[0]*h[1]-e[1]*h[0]];if(hypot(...c)<1e-12)return;c[0]*(N[x*3]+N[y*3]+N[z*3])+c[1]*(N[x*3+1]+N[y*3+1]+N[z*3+1])+c[2]*(N[x*3+2]+N[y*3+2]+N[z*3+2])>0?I.push(x,y,z):I.push(x,z,y)};for(let j=0;j<b;j++)for(let i=0;i<a;i++){const q=j*(a+1)+i;T(q,q+1,q+a+1);T(q+1,q+a+2,q+a+1)}return{P,N,I,C}};
 for(const s of[-1,1]){const cy=cos(yaw),sy=sin(yaw)*s,cx=cos(pit),sx=sin(pit),fw=[sy*cx,sx,-cy*cx],rt=[cy,0,sy];let up=[rt[1]*fw[2]-rt[2]*fw[1],rt[2]*fw[0]-rt[0]*fw[2],rt[0]*fw[1]-rt[1]*fw[0]];if(up[1]<0)up=up.map(v=>-v);const R=[r*sc[0],r*sc[1],r*sc[2]],w=(x,y,z)=>[0,1,2].map(i=>[s*ex,ey,ez][i]+rt[i]*x*R[0]+up[i]*y*R[1]+fw[i]*z*R[2]),n=(x,y,z)=>{const v=[0,1,2].map(i=>rt[i]*x/R[0]+up[i]*y/R[1]+fw[i]*z/R[2]),l=hypot(...v)||1;return v.map(a=>a/l)};
  X.push({g:li=>net([20,12,10][li],[8,5,3][li],(u,v)=>{const a=u*2*PI,t=v*1.7,x=sin(t)*cos(a),y=sin(t)*sin(a),z=cos(t);return[w(x,y,z),n(x,y,z),[0,0,0]]}),s:FAKE(K.eye)});
  const KL=20+(wild?K.felt:K.skin);for(const lo of[0,1]){const V=[[0,.2,.42,.64,.8,.86,.93,1],[0,.4,.76,.8,1],[0,.38,.74,.8,1]],sg=lo?-1:1;X.push({g:li=>{const Q=V[li];return net([14,8,5][li],Q.length-1,(u,v)=>{const x=-cos(PI*u)*.999,q=Q[Math.round(v*(Q.length-1))],d=sqrt(max(0,1-x*x)),b=mix(lo?-2:2.1,lo?-1.06:.95,min(1,q/.8)),y=d*sin(b),z=d*cos(b);return[w(x*1.1,y*1.1,z*1.1),n(x,y,z),[x,sg*max(.001,q),(q>.79?2:lo?4:1)+(s>0?q>.79?4:lo?3:4:0)]]})},s:FAKE(KL)})}
  // lashes: three little spikes on the edge of the upper lid, seen from both sides
  if(look.eyes==='lashes')X.push({g:li=>{const P=[],N=[],C=[],I=[];for(const[x,l]of[[.34,.34],[.60,.42],[.82,.46]]){const b=P.length/3;for(const[dx,v]of[[-.10,1.02],[.10,1.02],[0,1.10],[.1+x*.1,1.1+l]]){const X=clamp((x+dx)*s,-.99,.99),d=sqrt(1-X*X);P.push(...w(X*1.1,d*.8,d*.6));N.push(...n(X,d*.8,d*.6));C.push(X,v,s>0?6:2)}I.push(b,b+1,b+3,b,b+3,b+1,b+1,b+2,b+3,b+1,b+3,b+2,b+2,b,b+3,b+2,b+3,b)}return{P,N,I,C}},s:FAKE(KL)});
  // brow: a soft pad, fat inside, thin outside
  if(!(top&&none))X.push({g:li=>net([12,7,4][li],[7,4,2][li],(u,v)=>{const cap=sqrt(max(0,1-abs(2*u-1)**6*(u<.5&&look.brows==='mono'?0:1))),r=r0*(wild?mix(1.08,.7,u**1.4):none?mix(1.08,.58,u**1.4):mix(.8,1.12,st(0,.3,u))*mix(1,.26,st(.42,1,u)))*cap,a=(v*2-1)*1.75,X=mix(x0,x1,u)*s,Y=bY+(wild?BR.ar*r0*.8*sin(PI*min(1,u*1.05))-r0*.5*u:BR.ar*r0*(1.15*sin(PI*min(1,.08+.80*u))-1.05*u*u*u)-r0*.1*(1-u))+sin(a)*r,z=surf(X,Y),g=.008,n=[(surf(X+g,Y)-surf(X-g,Y))/2/g,(surf(X,Y+g)-surf(X,Y-g))/2/g,-1],l=hypot(...n),N=n.map(v=>v/l),t=[0,1/L,sl/L],h=max(0,cos(a))*r*(none?.5:.68)-(wild?-.0035:.0035);return[[X+N[0]*h,Y+N[1]*h,z+N[2]*h],N.map((v,i)=>v*max(0,cos(a))+t[i]*sin(a)),[u,sin(a)*r/r0,3]]}),s:FAKE(40+(wild?K.fur:none?K.skin:K.hair))})}
 // all of it is one part, so that a far level cannot lose an eye; the third number of a corner = colour + 10 x what it is made of
 const all={name:'face',s:[.9,0,199,1],bone:B.head,ao:false,g:li=>{const o={P:[],N:[],I:[],C:[]};for(const x of X){const g=x.g(li),b=o.P.length/3;for(const v of g.P)o.P.push(v);for(const v of g.N)o.N.push(v);g.C.forEach((v,i)=>o.C.push(i%3===2?v+10*x.s:v));for(const i of g.I)o.I.push(i+b)}/* two corners nobody draws: the workshop keeps what is big when it thins out a far toy, and a face must stay */o.P.push(-.7,HY,0,.7,HY+.3,0);o.N.push(0,1,0,0,1,0);o.C.push(0,0,10*K.eye,0,0,10*K.eye);return o}};
 const row=restOf(look.face,look.temper),lid0=row[ix.lu];
 const add={};for(const T of[E,BR,wild?{}:{lu:.09,ll:.0}])for(const k of KEYS)if(k in T&&k!=='pu')add[k]=(add[k]||0)+T[k];if((add.lu||0)>0)add.lu=min(add.lu,max(0,(wild?.72:.76)-lid0));/* sleepy eyes on a sleepy character still see something */
 return{pieces:[],extras:[all],ex,ey,ez,r,sc,yaw,pit,big,R:E.R,puK:E.pu,mx,my,mw,k,wm,wo,stub:wild||!STUB[look.beard]?null:[...lin(m(c.hair??0x3a2a20,0x120808,.35)),STUB[look.beard]],mzt:min(-.03,front(mx-mw*.07-.235*wm0*k,my)+.09),mz:min(-.03,zc+.055),mzo:min(-.03,back<1?min(back,zc+.055):zc+.055),up:[1/L,sl/L],r0,bY,nose:f.nose||null,skull:{c:[...SK.c],r:[...SK.r]},wild:wild?1:0,dark,line:wild?.082:.046,tooth:wild&&look.race!=='croc'&&look.race!=='bunny'&&!f.bill?1:0,bill:f.bill?1:0,glass:look.glasses&&look.glasses!=='none'?1:0,cols:COL.map(lin),ink:lin(ink),white:lin(white),
  cheek:{none:0,blush:1,freckles:2,plaster:3,mole:4}[look.cheeks]||0,cheekAt:f.cheek?[f.cheek[0],f.cheek[1],f.cheek[2]||.047]:[max(ex*1.42,mw*1.16),mix(my,ey,.32),.047],chin:(my-chin)/k,roof:max(.1,(roof-my)/k),row,go:{...PACE,...(SOUL[look.temper]||{}).go},add:KEYS.map(k=>add[k]||0)}}
/** The numbers of a face after the warp. at(p) = where the head's map puts a point (it stretches the same in all directions). */
export function moved(F,at){if(!F)return null;const p=(x,y,z)=>at([x,y,z]),e=p(F.ex,F.ey,F.ez),u=p(F.ex+1,F.ey,F.ez),s=hypot(u[0]-e[0],u[1]-e[1],u[2]-e[2]),m=p(F.mx,F.my,F.mz),c=p(...F.skull.c),h=p(F.cheekAt[0],F.cheekAt[1],0);return{...F,ex:e[0],ey:e[1],ez:e[2],r:F.r*s,mx:m[0],my:m[1],mz:m[2],mzo:m[2]+(F.mzo-F.mz)*s,mzt:m[2]+((F.mzt??F.mz)-F.mz)*s,mw:F.mw*s,k:F.k*s,r0:F.r0*s,bY:p(0,F.bY,0)[1],nose:F.nose&&p(...F.nose),skull:{c,r:F.skull.r.map(v=>v*s)},cheekAt:[h[0],h[1],F.cheekAt[2]*s]}}
/** Tell the material where the face is. Once per toy (again if the look changes). */
export function place(U,F){if(!F)return;U.uEyeC.value.set(F.ex,F.ey,F.ez,cos(F.pit));U.uEyeR.value.set(F.r*F.sc[0],F.r*F.sc[1],F.r*F.sc[2],cos(F.yaw));U.uEyeS.value.set(F.big[0],F.big[1],0,F.wild);U.uEyeD.value.set(F.R,.4,0,F.line);U.uMouthAt.value.set(F.mx-F.mw*.07*F.wild,F.my,F.mz,F.k);U.uBrowUp.value.set(0,F.up[0],F.up[1],0);U.uCheek.value.set(F.cheekAt[0],F.cheekAt[1],F.cheekAt[2],F.cheek);U.uInk.value.set(...F.ink);U.uWhite.value.set(...F.white);U.uFarEye.value=F.glass?.03:.07;U.uStub.value.set(...F.stub||[0,0,0,0]);if(F.nose)U.uNose.value.set(...F.nose,F.wild?0:1)}

// ---- living (page) -------------------------------------------------------------------------------------------------------
/** Has somebody got `a` in their sights? L = everybody. Cheap enough for three times a second. */
export function aimedAt(a,L){for(let i=0;i<L.length;i++){const b=L[i];if(b===a||!b.alive||b.team!==undefined&&b.team===a.team)continue;const x=a.pos.x-b.pos.x,y=a.pos.y+a.height*.6-b.pos.y-(b.eye||1.5),z=a.pos.z-b.pos.z,d=hypot(x,y,z);if(d>30||d<.5)continue;const c=cos(b.pitch||0);if((-sin(b.yaw)*c*x+sin(b.pitch||0)*y-cos(b.yaw)*c*z)/d>cos(min(.2,.5/d+.02)))return true}return false}
/** One living face on the knobs of one toy. */
export class Face{
 constructor(U,F,seed=1){this.U=U;this.F=F;this.w=new Float32Array(NAMES.length);this.hold=new Float32Array(NAMES.length);this.rest=Float32Array.from(F.row);this.x=Float32Array.from(F.row);this.v=new Float32Array(NK);this.t=seed*7%60;this.blink=1+seed%3;this.shut=0;this.gx=this.gy=0;this.sx=this.sy=this.st=0;this.stay=null}
 /** Another resting mood (menu preview), by the id of look.js. */
 setRest(id,temper){this.rest.set(restOf(id,temper));this.go={...PACE,...(SOUL[temper]||{}).go}}
 want(m,k=1,s=.4){const i=NAMES.indexOf(m);if(i<0)return;if(this.w[i]<k)this.w[i]=k;if(this.hold[i]<s)this.hold[i]=s}
 /** What happens in the game, turned into feelings. a = the actor, p = its puppet, aimed = somebody has it in their sights. */
 feel(a,p,aimed){if(!a.alive){this.want('ko',1,.1);return}const hp=a.hp/(a.maxHp||100),vy=a.vel.y,w=p.rig?.w;if(p.hurt>0)this.want('hurt',1,.35);if(w&&(w.dizzy>.55||w.stumble>.4)||a.stagger>0)this.want('dizzy',.9,.8);if(hp<.35)this.want('hurt',.45,.2);
  if(!a.onGround&&vy<-9||p.blown>.5||p.goo>0||a.down)this.want('scared',1,.25);else if(aimed)this.want('scared',.8,.3);if(p.joy>0)this.want('cheeky',.95,.2);if(p.won)this.want(sin(this.t*.9)>0?'happy':'proud',1,.2);if(a.weapon?.fireT>0||a.ads>.3||a.melee===true||a.melee?.t>=0)this.want('angry',.85,.35);if(a.slide?.on||a.dash?.t>0)this.want('cheeky',.6,.25)}
 /** gx, gy = where to look (-1..1, + right and up). d = metres to the camera: far away the brows get fatter, eyes and mouth a little bigger, so that a mood still reads. */
 update(dt,gx=0,gy=0,d=2){const {x,v,w,hold,U,F}=this,t=this.t+=dt;let sum=0;for(let i=0;i<w.length;i++){if(this.stay)w[i]=NAMES[i]===this.stay?1:0;else if((hold[i]-=dt)<0)w[i]*=exp(-7*dt);if(i)sum+=w[i]}const k=sum>1?1/sum:1,rest=max(0,1-sum),h=min(dt,.025);
  for(let j=0;j<NK;j++){let g=this.rest[j]*rest;for(let i=1;i<w.length;i++)if(w[i]>.001)g+=ROWS[i][j]*w[i]*k;const lid=j===ix.lu||j===ix.ll;v[j]+=((g-x[j])*(lid?420:240)-v[j]*(lid?40:21))*h;x[j]+=v[j]*h}
  const X=j=>x[ix[j]]+F.add[ix[j]],far=st(5,14,d);const G=this.go||F.go||PACE;if((this.blink-=dt)<0){this.shut=.17;this.blink=Math.random()<.22&&G.bs<1.5?.26:G.bg+.17*G.bs+Math.random()*G.br}this.shut=max(0,this.shut-dt/G.bs);const ok=x[ix.ko]<.5&&x[ix.sw]<.5,bl=this.shut>0&&ok?sin(PI*clamp((.17-this.shut)/.145,0,1)):0,br=this.shut>0&&ok?sin(PI*clamp((.145-this.shut)/.145,0,1)):0; // the two never blink at quite the same time
  // eyes jump, they do not glide; scared ones never rest
  if((this.st-=dt)<0){const j=X('ji');this.st=j>.3?.09+Math.random()*.12:(.7+Math.random()*1.8)*G.sj;this.sx=(Math.random()-.5)*(j>.3?.34:.13);this.sy=(Math.random()-.5)*(j>.3?.16:.07)}const f=1-exp(-32*dt);this.gx+=(clamp(gx,-1,1)*.52+this.sx+G.gx*rest*.52-this.gx)*f;this.gy+=(clamp(gy,-1,1)*.4+this.sy+G.gy*rest*.4-this.gy)*f;
  const cr=.05+max(0,X('cr'))*(1-min(1,sum)*.6);U.uGaze.value.set(this.gx+cr,this.gy,this.gx-cr,this.gy);const lu=max(F.wild?-9:.04,X('lu')-this.gy*.18),ll=max(F.wild?-9:-.02,X('ll')),as=X('as'),es=1+X('es')*(F.wild?1:.5)+far*.1;U.uLid.value.set(mix(lu,1.1,bl),mix(lu+as,1.1,br),mix(ll,.55,bl),mix(ll+as*.3,.55,br));U.uTilt.value.set(X('ti')*(1-bl),X('ti')*(1-br));U.uEyeS.value.x=F.big[0]*es;U.uEyeS.value.y=F.big[1]*es;
  const s=F.r*F.sc[1]*.62*(1+far*.45),ab=X('ab'),q=X('es')*F.r*.8;U.uBrowL.value.set((X('bi')+ab*.8)*s+q,(X('bm')+ab*.75)*s+q,(X('bo')+ab*.65)*s+q);U.uBrowR.value.set((X('bi')-ab*.25)*s+q,(X('bm')-ab*.2)*s+q,(X('bo')-ab*.1)*s+q);U.uBrowUp.value.w=F.r0*far*.75;
  U.uEyeD.value.y=clamp(X('pu')*F.puK*min(F.R,1)*1.15+.012*sin(t*1.7),F.wild?.1:.27,.8)/* people never stare with a dot in a white ring */;U.uEyeD.value.z=X('pf');let mo=max(0,X('mo'))*(F.wild?1:.82);/* people open their mouths a little less: gentle on every face */const wide=st(.05,.18,mo);U.uMouthAt.value.z=mix(F.mz,F.mzo,wide);const mc=X('mc')*(F.bill?.35:F.wo<F.wm*.9?1-.35*wide:1);if(F.bill)U.uEyeD.value.w=F.line*st(.04,.16,mo);/* a bill has its own seam: it is the line of the mouth as long as it is shut */{const big=1+far*.2,c=mc,ro=clamp(X('ro'),0,1),hi=mix(.18,1,ro*ro),room=(F.roof+F.chin)*(1.06+far*.2)/big-max(0,c)*.75;mo=min(mo,max(.24,room/(1+hi)));const o=mo,u=(o*hi+max(0,c)*.35)*big-F.roof,l=(o+max(0,c)*.4)*big-F.chin;U.uMouthAt.value.w=F.k*big;U.uMouthAt.value.y=F.my+F.k*(l>0||u>0?clamp(l>0?u>0?(l-u)*.5:min(l,-u):-min(u,-l),-.4,.45):0)}U.uMouth.value.set(max(.1,X('mw'))*(X('lp')>.5?1:mix(F.wm,F.wo,wide)),mc,mo,X('ms')*(F.wild?1:F.stub?.4:.72)/* in a beard a smirk stays under the hair */);U.uMouth2.value.set(F.bill?0:max(0,X('te')),clamp(X('ro'),0,1),X('wa')*.8,max(0,X('to')));U.uMouth3.value.set(max(0,X('tk'))*F.tooth,max(0,X('bk')),max(0,X('tg')),clamp(X('lp'),0,1));U.uMouth4.value.set(max(0,X('gp')),far,F.mzt??F.mz,0);
  U.uSwirl.value=clamp(X('sw'),0,1);U.uKo.value=clamp(X('ko'),0,1);U.uTime.value=t%62.83}
 /** Small life on top of the puppet's own movement: breath, weight, ears, a nod. idle 0..1. */
 live(p,rest,dt,idle=1){const X=j=>this.x[ix[j]],t=this.t,br=sin(t*2.1),sh=sin(t*.55)*idle;if(p.head){p.head.rotation.x+=X('hp')*.9+br*.012;p.head.rotation.z+=X('hr')*.9-sh*.03}
  if(p.chest){const c=X('ch');p.chest.rotation.x+=c*.10;const q=1+br*.014*idle+max(0,c)*.035;p.chest.scale.set(q,1+br*.008*idle,q*(1+br*.01))}if(p.hips)p.hips.rotation.z+=sh*.03;
  const up=max(0,(p.head?.rotation.x||0)+(p.chest?.rotation.x||0)*.7);/* looks up: the ears stay upright and in sight, or a head with fur is only a round head */const e=X('ea'),tw=sin(t*.83)>.985?.3*sin(t*44):0;for(const[k,s]of[['earL',-1],['earR',1]])if(p[k]){p[k].rotation.x+=-e*.16+max(0,-e)*.5-min(.6,up*.8);p[k].rotation.z+=s*(max(0,-e)*-.75+e*-.05)+tw*(s<0?1:0)}
  if(p.tail){p.tail.rotation.y+=sin(t*(X('mc')>.5?11:2.2))*(X('mc')>.5?.28:.08)*idle;p.tail.rotation.x+=max(0,-e)*-.5}}
}
