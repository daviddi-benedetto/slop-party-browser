// Four heads: panda (a dumpling that slept badly), frog (a pancake), duck (a bath toy that grew up), crocodile (a doorstop, all smile). HEAD[race](c), see CONTRACT.md.
// Each head is one skin. Eyes, lids, brows and mouth are not here (face.js): this file gives soft beds for them and says where they go. y in here is measured from the head joint.
import {sqrt,abs,min,max,sin,cos,PI,TAU,cl,st,mix,bell,smin,smax,el,cap,atan2,hypot,pow,sign,slope} from './core.js';import {FAB,tube,lin} from './sew.js';import {B,JOINT} from './body.js';import {sewnOn,bareBack} from './sewnon.js';
const HY=JOINT.head[1],G3=(x,y,z)=>sqrt(x*x+y*y+z*z);
export function mixHex(a,b,t){let r=0;for(const s of[16,8,0])r|=Math.round(mix(a>>s&255,b>>s&255,t))<<s;return r}
/** Moves a corner's colour (linear) towards a hex. */
export const mul=(c,h,t)=>{const q=lin(h);for(let i=0;i<3;i++)c[i]+=(q[i]-c[i])*t};
/** Smooth curve through points [x,y,z,radius]. */
export function flow(p,n=6){const o=[];for(let i=0;i<p.length-1;i++){const a=p[max(0,i-1)],b=p[i],c=p[i+1],d=p[min(p.length-1,i+2)];for(let j=0;j<n;j++){const t=j/n,t2=t*t,t3=t2*t;o.push(b.map((v,q)=>.5*(2*v+(c[q]-a[q])*t+(2*a[q]-5*v+4*c[q]-d[q])*t2+(3*v-a[q]-3*c[q]+d[q])*t3)))}}o.push(p[p.length-1]);return o}
/** Many tapered limbs at once; k = how deep the grooves between them close. */
export function strands(list,k,k2=.004){const L=list.map(p=>{const s=[];for(let i=0;i<p.length-1;i++)s.push([...p[i].slice(0,3),...p[i+1].slice(0,3),p[i][3],p[i+1][3]]);const c=[0,1,2].map(i=>p.reduce((a,q)=>a+q[i],0)/p.length);return{s,c,R:max(...p.map(q=>hypot(q[0]-c[0],q[1]-c[1],q[2]-c[2])+q[3]))}});
 return(x,y,z)=>{let d=1;for(const l of L){const q=G3(x-l.c[0],y-l.c[1],z-l.c[2])-l.R;if(q>d+k)continue;let e=9;for(const s of l.s)e=smin(e,cap(x,y,z,s[0],s[1],s[2],s[3],s[4],s[5],s[6],s[7]),k2);d=smin(d,e,k)}return d}}
/** A box round a list of curves (y from the head joint in, world out). */
const around=(L,m=.02)=>{const b=[9,9,9,-9,-9,-9];for(const p of L)for(const q of p)for(let i=0;i<3;i++){b[i]=min(b[i],q[i]-q[3]-m);b[i+3]=max(b[i+3],q[i]+q[3]+m)}b[1]+=HY;b[4]+=HY;return b};
/** The skin's front at x,y (world y). */
const ray=(f,x,y,z0=-.62)=>{let z=z0;for(let i=0;i<90;i++){const d=f(x,y,z);if(d<.0006||z>.1)break;z+=max(.0008,d*.75)}return z};
/** The skin's side at y,z, felt from outside on side s. */
const flank=(f,s,y,z,x0=.34)=>{let x=x0;for(let i=0;i<70;i++){const d=f(s*x,y,z);if(d<.0006||x<.02)break;x-=max(.0008,d*.75)}return s*x};
/** A thick plate: p = distance to its outline from above, q = distance to its faces, r = roundness of the rim. */
const slab=(p,q,r)=>{p+=r;q+=r;const P=max(p,0),Q=max(q,0);return sqrt(P*P+Q*Q)+min(max(p,q),0)-r};
/** A hat's ring measured on the head itself: height y (world) at z0, tilt = how much it rises towards the back. */
const ringAt=(f,y,z0,tilt)=>{const Y=z=>y+tilt*(z-z0),run=(g)=>{let t=.42;for(let i=0;i<160;i++){const d=g(t);if(d<.0006||t<.01)break;t-=max(.0008,d*.6)}return t},a=-run(t=>f(0,Y(-t),-t)),b=run(t=>f(0,Y(t),t)),z=(a+b)/2;return{y:Y(z),rx:run(t=>f(t,Y(z),z)),rz:(b-a)/2,z,tilt}};
/** Nostrils: small dark commas set into the skin (a dent this fine would break up on the sculpting grid). p = [x,y,radius] on his right, seen from the front. */
const commas=(f,p,c)=>[-1,1].map(s=>{const o=p.map(([x,y,r])=>[s*x,HY+y,ray(f,s*x,HY+y)+r*.5]);return{g:li=>tube(o,p.map(q=>q[2]),li?5:9),c,s:[.62,0,0,0],bone:B.head,ao:1}});
/** Hats that come down over the crown (nothing may stick through them). */
const COVER=/^(cap|capback|beanie|bucket|cowboy|tophat|chef|viking|pirate|wizard|hardhat|propeller)$/,PRESS=/^(crown|party|duck|halo|headphones)$/;
export const covered=l=>COVER.test(l?.hat||'none');
/** What each of them is made of, for arms, belly and paws too. */
export const HIDE={panda:FAB.flock,frog:[.36,.2,0,0],duck:[.4,.32,0,0],croc:[.5,.16,6,.55]};
const lum=h=>{const q=lin(h);return q[0]*.3+q[1]*.6+q[2]*.1};
/** Light and shade of a coat: dark coats get more light than shade. */
const tones=c=>{const d=lum(c)<.06;return{lit:mixHex(c,0xfff0c8,d?.2:.34),deep:mixHex(c,0x2a1420,d?.3:.26)}};
/** Markings that go by direction from the middle of the skull (cy up): stripes and spots. R = size of the head there. */
function pattern(look,cy,R,top=.6){const m=look.marks;
 if(m==='stripes')return(x,y0,z)=>{const y=y0-HY-cy,a=abs(atan2(x,-z)),e=atan2(y,hypot(x,z)),X=abs(x);let f=-1;
  if(e>top)f=max(f,min(.021*st(top,top+.45,e)*(z>0?1:1)-X,.03),min(.0165*st(top+.08,top+.5,e)-abs(X-.072-.03*(z+.1)),.03));
  for(const[e0,a0]of[[.42,1.05],[.02,1.2],[-.36,1.35]])f=max(f,R*(.085*st(a0,a0+.5,a)-abs(e-e0-.22*(a-1.6))));return f};
 if(m==='spots'){const D=[[.15,1.05,.19],[-.75,.8,.13],[1.0,.72,.15],[1.75,.42,.2],[-1.7,.5,.17],[2.6,.75,.2],[-2.5,.3,.22],[2.2,-.1,.14],[-1.35,-.05,.1],[-2.9,1.0,.15]].map(([a,e,r])=>[sin(a)*cos(e),sin(e),-cos(a)*cos(e),r]);return(x,y0,z)=>{const y=y0-HY-cy,l=1/(G3(x,y,z)+1e-6);let f=-1;for(const d of D){const c=(x*d[0]+y*d[1]+z*d[2])*l;f=max(f,d[3]-sqrt(max(0,2-2*c)))}return f*R}}
 return null}
/** Spots where a face can show them. D = [x,y,radius], seen from the front and dropped onto the skin. */
const dots=(f,D)=>{const Q=D.map(([x,y,r])=>[x,y+HY,ray(f,x,y+HY),r]);return(x,y,z)=>{let m=-1;for(const q of Q)m=max(m,q[3]-G3(x-q[0],y-q[1],z-q[2]));return m}};
const fur=(x,y,z)=>[x+z,y];

// ---- panda ---------------------------------------------------------------------------------------------------------------
const NOSES={button:[1,1,1],potato:[1.5,1.42,1.3],wide:[1.62,.86,1],pointy:[.68,.7,.85],long:[1.2,1.25,1]};
function panda(c){const L=c.look,ex=.106,ey=.226,ez=-.156,M={short:{w:.098,h:.062,z:-.2,d:.062,y:.124},big:{w:.124,h:.08,z:-.2,d:.092,y:.12},flat:{w:.116,h:.06,z:-.196,d:.036,y:.124}}[L.muzzle]||0,m=M||{w:.098,h:.062,z:-.2,d:.062,y:.124},E={round:[1,.226,.35,.8],small:[.72,.214,.372,.72],big:[1.42,.236,.34,.86]}[L.ears]||[1,.226,.35,.8],up=c.earUp?(E[0]*=1+.35*c.earUp,E[2]+=.07*c.earUp,E[1]+=c.earUp>1.2?.045:0):0,mk=L.marks,tip=m.z-m.d,my=m.y-.036,ny=m.y+.03;
 // ears low at the corners, thick rims; his left one is folded over from sleeping on it
 const ear=(x,y,z)=>{const s=x>0,X=abs(x),k=1/E[0],a=E[3]+(s?.16:0),u=(X-E[1])*k,v=(y-E[2])*k,U=u*cos(a)-v*sin(a),V=u*sin(a)+v*cos(a),Z=(z-.03)*k+(s?.62:-.12)*st(.02,.1,V)*(V-.02);return[U,V,Z]};
 const eo=(x,y,z)=>{const[U,V,Z]=ear(x,y,z);let e=el(U,V,Z,0,.034,0,.09,.073,.04);e=smax(e,-el(U,V,Z,0,.036,-.043,.06,.048,.035),.016);return e*E[0]};
 // a patch: an egg, fat end down and out. The left one has slipped
 const egg=(x,y)=>{const s=x>0,X=abs(x),a=s?.62:.5,k=s?1.09:1,u=(X-ex-.012-(s?.004:0))/k,v=(y-ey+.012+(s?.008:0))/k,U=u*cos(a)+v*sin(a),V=v*cos(a)-u*sin(a),w=.064*(1-1.35*V);return(1-sqrt((U/w)**2+(V/.09)**2))*.062*k},
  patchy=mk==='mask'||mk==='patch',pm=(x,y0,z)=>z>-.03||mk==='patch'&&x<0?-1:egg(x,y0-HY);
 const bare=(x,y0,z)=>{const X=abs(x),y=y0-HY;let d=el(X,y,z,0,.268,.018,.236,.186,.206);d=smin(d,el(X,y,z,0,.146,.002,.292,.136,.19),.13);d=smin(d,el(X,y,z,.178,.112,-.088,.108,.084,.09),.06);d=smin(d,cap(X,y,z,0,.02,.012,0,-.09,.004,.084,.076),.04);
  d=smin(d,cap(X,y,z,.045,.31,-.168,.125,.3,-.146,.02,.018),.07);if(z<0)d=smax(d,-el(X,y,z,ex+.003,ey+.002,-.234,.06,.058,.05),.032);
  d=smin(d,el(X,y,z,0,m.y,m.z,m.w,m.h,m.d),.032);d=smin(d,el(X,y,z,m.w*.4,m.y-.018,m.z-m.d*.55,m.w*.5,m.h*.6,m.d*.55),.02);d=smin(d,el(X,y,z,0,my-.032,m.z-.002,m.w*.56,.024,m.d*.72),.014);
  if(z<-.12)d+=.007*bell(X,.0045)*st(my+.004,my+.014,y)*st(ny+.004,ny-.012,y);
  return d};
 const f=(x,y0,z)=>{let d=smin(bare(x,y0,z),eo(x,y0-HY,z),.03);if(patchy&&z<-.03)d-=.0045*st(-.004,.004,pm(x,y0,z));return d};
 const t=tones(c.coat),snow=lum(c.coat)>.6,ec=mk==='none'?c.coat:c.coat2,mc=mk==='belly'?lum(c.coat2)<lum(c.coat)*.6?mixHex(c.coat,c.coat2,.28):c.coat2:snow?c.coat:mixHex(c.coat,0xfffaf0,.55),dark=lum(c.coat2)<.2,P=[],muz=(x,y0,z)=>{const y=y0-HY;return z>-.1?-1:(1-hypot(x/(m.w*1.12),(y-m.y+.012)/(m.h*1.22)))*.06};
 if(mc!==c.coat)P.push({m:muz,c:mc,fine:.013});const pt=pattern(L,.2,.24,.75);if(pt)P.push({m:(x,y,z)=>min(pt(x,y,z),-muz(x,y,z)),c:c.coat2,fine:.012});
 const PE=P.length+1;P.push({m:(x,y0,z)=>bare(x,y0,z)-eo(x,y0-HY,z)-.002,c:ec,fine:.013});P.push({m:(x,y0,z)=>{const[U,V,Z]=ear(x,y0-HY,z);return min(.056-hypot(U,(V-.036)*1.22),-Z-.002)*E[0]},c:mk==='none'?mixHex(c.coat,0xffb8a0,.45):lum(ec)<.12?mixHex(ec,0xe0a0a0,.32):mixHex(ec,0x3a1810,.25),fine:.013});if(patchy)P.push({m:pm,c:c.coat2,fine:.009});
 const head={name:'pandahead',f,b:[-.4,HY-.09,-.35,.4,HY+.56,.27],h:.0116,c:c.coat,s:HIDE.panda,e:.0034,keep:1.2,care:(x,y,z)=>z<-.11&&y<HY+.32&&y>HY?4:1,uv:fur,paint:P,
  tint:(x,y0,z,r,q)=>{const y=y0-HY,X=abs(x);if(!r){mul(q,snow?0xffffff:t.lit,.5*st(.26,.42,y)*st(.04,-.1,z));mul(q,snow?0xcdb8a8:t.deep,.42*st(-.02,.2,z)*st(.42,.08,y)+.3*st(.08,.0,y));mul(q,0xff9a86,.34*bell(hypot(X-.2,(y-.115)*1.2),.05)*st(0,-.06,z))}else if(patchy&&r===P.length)mul(q,mixHex(c.coat2,0xffffff,.2),.4*st(.02,.055,pm(x,y0,z)))}};
 const N=NOSES[L.nose]||NOSES.button,nk=(L.muzzle==='big'?1.12:1),heart=L.nose==='long',nz=tip+.006,nf=(x,y0,z)=>{const X=abs(x)/N[0]/nk,y=(y0-HY-ny)/N[1]/nk,Z=(z-nz)/N[2]/nk;let d=heart?smin(cap(X,y,Z,.0105,.008,0,.001,-.02,0,.0165,.007),el(X,y,Z,.0,-.002,.002,.02,.016,.014),.008):smin(el(X,y,Z,.013,.004,0,.021,.017,.018),el(X,y,Z,0,-.009,.001,.017,.016,.016),.012);return d*min(N[0],N[1],N[2])*nk},
  nose={name:'pandanose',f:nf,b:[-.07,HY+ny-.045,nz-.04,.07,HY+ny+.045,nz+.04],h:.0085,c:heart?0xe86a7c:lum(mc)<.1?0xc08a86:0x231518,s:FAB.gloss,bone:B.head,e:.002,keep:1};
 // the ears hang on their own bones, from a little above the root (as in heads_a.js)
 head.weigh=(x,y0,z,w)=>{const n=st(.93,1,y0);w[B.chest]=1-n;let k=0;if(n>.99){const e=eo(x,y0-HY,z);if(e<.03){const V=ear(x,y0-HY,z)[1];k=st(-.03,.045,V)*st(-.012,.016,bare(x,y0,z)-e)}}w[x<0?B.earL:B.earR]=k;w[B.head]=n*(1-k)};
 const root=s=>{const a=E[3]+(s>0?.16:0);return[s*(E[1]-.03*E[0]*sin(a)),HY+E[2]-.03*E[0]*cos(a),.03]},joints={earR:root(1),earL:root(-1)};
 const pieces=[head,nose];
 const lid=on=>on?mixHex(c.coat2,0xffffff,dark?.13:0):mixHex(c.coat,0x7a4a3a,.2),R=patchy,Lp=mk==='mask',front=(x,y)=>ray(f,x,y);
 const ink=undefined;/* never a pale line round a mouth */return{pieces,joints,bare,extras:bareBack(L)?sewnOn('bamboo',f,{x:.005,y:HY+(covered(L)?.19:.222),k:covered(L)?1.2:1.4,thread:lum(c.coat)>.3?0x2f5a34:0xfff0d6}):[],f,face:{ex,ey:HY+ey,ez,r:.053,sc:[1,1.1,1],tilt:-.13,lid:.2,dir:[.24,.02],lidc:lid(Lp),lidcs:[lid(Lp),lid(R)],ring:R&&dark?mixHex(c.coat2,0xfff2dc,.75):undefined,ink,mx:.004,my:HY+my,mw:m.w*.62,jaw:HY+my-.05,browY:HY+.322,nose:[0,HY+ny,nz-.018],cheek:[.2,HY+.115],front},
  skull:{c:[0,HY+.24,.01],r:[.262,.2,.21]},line:{y:HY+.335,rx:.232,rz:.206,z:.018,tilt:.1},ears:'top',earAt:[E[1],HY+E[2],.03],muzzle:nz-.02}}

// ---- frog ----------------------------------------------------------------------------------------------------------------
function frog(c){const L=c.look,hid=covered(L),mk=L.marks,K0={eyes:[.158,.282,-.07,.076],high:[.128,.372,-.05,.072],low:[.196,.218,-.108,.074]}[L.ears]||[.158,.282,-.07,.076],K=hid?[K0[0],min(K0[1],.232),-.118,K0[3]*.95]:K0,[ex,ey,ec,er]=K,ez=ec-.03,
  S={wide:{w:.13,h:.066,z:-.15,d:.085,mw:.19,up:.085},round:{w:.115,h:.078,z:-.165,d:.115,mw:.15,up:.066},pout:{w:.108,h:.058,z:-.17,d:.112,mw:.075,up:.03}}[L.muzzle]||{w:.13,h:.066,z:-.15,d:.085,mw:.19,up:.085},MY=.118,lip=X=>MY+S.up*st(.0,.29,X)**1.15,pout=L.muzzle==='pout';
 // two pancakes on top of each other, the upper one hangs over: its edge is the smile
 const dome=(X,y,z)=>{let d=el(X,y,z,ex,ey-.004,ec,er*1.3,er*1.3,er*1.24);if(L.ears==='high'&&!hid)d=smin(d,cap(X,y,z,ex+.01,.2,-.0,ex,ey-.03,ec+.02,.078,.066),.03);return d},
  uo=(X,y,v,z)=>{let u=el(X,v,z,0,.18,-.008,.286,.106,.206);u=smin(u,el(X,v,z,0,.178,S.z,S.w,S.h,S.d),.07);u=smin(u,el(X,v,z,.212,.158,-.078,.078,.056,.08),.05);return hid?smin(u,el(X,y,z,0,.24,.03,.2,.12,.17),.08):u},
  lo=(X,y,v,z)=>{let l=el(X,v,z,0,.076,-.004,.25,.074,.188);l=smin(l,el(X,v,z,0,.08,S.z+.014,S.w*.9,S.h*.7,S.d*.92),.05);return smin(l,el(X,y,z,0,.03,-.092,.15,.056,.1),.06)},      // the lower one and his bib
  f0=(x,y0,z)=>{const X=abs(x),y=y0-HY,v=y-MY-(lip(X)-MY)*st(.13,-.03,z)+MY;let d=smin(uo(X,y,v,z),lo(X,y,v,z),.011+.09*st(-.03,.07,z));d=smin(d,el(X,y,z,0,.15,.05,.235,.13,.17),.06);d=smin(d,cap(X,y,z,0,.04,.012,0,-.09,.004,.086,.078),.045);
   d+=.008*bell(v-MY,.007)*st(S.mw*.75,S.mw*1.05,X)*st(.29,.262,X)*st(-.0,-.05,z);
   if(pout){d-=.006*bell(hypot(X,(v-MY)*1.3)-.03,.02)*st(-.2,-.25,z)}
   d=smin(d,dome(X,y,z),.042);if(z<ec)d=smax(d,-el(X,y,z,ex+.004,ey,ec-er*1.42,er*1.02,er*1.0,er*.62),.026);
   if(z<-.1){const a=hypot(X-.034,(y-.2)*1.2);d-=.007*bell(a,.03);d+=.0045*bell(a,.02)}
   return d};
 const f=f0,t=tones(c.coat),jc=mk==='none'?mixHex(c.coat,0xffffe0,.22):c.coat2,P=[];
 const low=(x,y0,z)=>{const X=abs(x),y=y0-HY,v=y-(lip(X)-MY)*st(.13,-.03,z);return min(uo(X,y,v,z)-lo(X,y,v,z),(.045+(.1-y)*.7-z)*.8)},on=(x,y0,z,k=.0)=>f1(x,y0,z)-dome(abs(x),y0-HY,z)-k,f1=(x,y0,z)=>{const X=abs(x),y=y0-HY,v=y-(lip(X)-MY)*st(.13,-.03,z);return uo(X,y,v,z)};
 P.push({m:low,c:jc,fine:.013});const pt=mk==='stripes'?(x,y0,z)=>{const X=abs(x),w=st(-.265,-.13,z);return min(max(.0225*w-X,.0155*st(-.215,-.1,z)-abs(X-.063-.12*max(0,z+.06)),.022*st(-.215,-.06,z)-abs(X-.222-.1*max(0,z)),z>.0?.02-abs(X-.125):-1),y0-HY-.12-.092*st(-.1,-.17,z)*st(.2,.12,X),-on(x,y0,z,-.004))}:mk==='spots'?(a=>(b=>(x,y,z)=>max(a(x,y,z),z>-.03?b(x,y,z):-1))(pattern(L,.1,.24,.62)))(dots(f,[[.014,.25,.029],[-.086,.198,.023],[.093,.203,.027],[-.052,.236,.013],[.225,.196,.025],[-.236,.2,.03],[-.15,ey+.082,.025],[.185,ey+.072,.019]])):pattern(L,.1,.24,.62);if(pt)P.push({m:(x,y,z)=>min(pt(x,y,z),-low(x,y,z)),c:mixHex(c.coat2,c.coat,.12),fine:.012});
 if(mk==='mask')P.push({m:(x,y0,z)=>max(on(x,y0,z,.012),min(.03-abs(y0-HY-ey+.03),.16-abs(x),-z-.05)),c:c.coat2,fine:.012});if(mk==='patch')P.push({m:(x,y,z)=>x<0?-1:on(x,y,z,.012),c:c.coat2,fine:.012});if(mk==='socks')P.push({m:(x,y0,z)=>min(.018-hypot((abs(x)-.03),0)*0-abs(hypot(abs(x)-.03,y0-HY-.196)-.0)*1,-z-.1),c:c.coat2,fine:.009});
 const head={name:(hid?'hat':'')+'froghead',f,b:[-.35,HY-.09,-.34,.35,HY+.52,.25],h:.0116,c:c.coat,s:HIDE.frog,e:.0032,keep:1.25,care:(x,y,z)=>z<-.1&&y>HY?3:1,uv:fur,paint:P,
  tint:(x,y0,z,r,q)=>{const y=y0-HY,X=abs(x);if(r===0){mul(q,t.lit,.5*st(.2,.33,y));mul(q,t.deep,.4*st(0,.2,z)*st(.3,.12,y));mul(q,mixHex(c.coat,0x102408,.6),.45*(z<-.1?bell(hypot(X-.034,(y-.2)*1.2),.019):0))}if(r===1)mul(q,mixHex(jc,0x8a5a2a,.4),.4*st(.07,-.02,y))}};
 const pieces=[head];
 const dk=mk==='mask',lc=on=>mixHex(on?c.coat2:c.coat,0x2a3a10,.14),front=(x,y)=>ray(f,x,y);
 return{pieces,extras:commas(f,[[.0255,.2055,.0035],[.0305,.204,.0066],[.0365,.1995,.0078],[.0415,.193,.0058],[.0435,.1875,.0025]],mixHex(c.coat,0x0d1c0a,.8)).concat(bareBack(L)&&mk!=='stripes'?sewnOn('fly',f,{x:-.01,y:HY+.16,rot:.35,k:1.35,thread:lum(c.coat)>.3?0x2a4a24:0xfff0d6}):[]),f,face:{ex,ey:HY+ey,ez,r:er,sc:[1,1.04,1],tilt:-.06,lid:.08,dir:[.3,.04],lidc:lc(dk),lidcs:[lc(dk),lc(dk||mk==='patch')],mx:0,my:HY+MY,mw:S.mw,bend:S.up*.62,jaw:HY+MY-.085,browY:HY+ey+er*1.45,nose:[0,HY+.196,front(0,HY+.196)],cheek:[.225,HY+lip(.225)-.024],front},
  skull:{c:[0,HY+.16+(L.ears==='high'?.006:0),.01],r:[.285,.115,.2]},line:hid?{y:HY+.292,rx:.196,rz:.17,z:.03,tilt:.22}:ringAt(f,HY+.25,.11,-.3),ears:'none',earAt:[.285,HY+.17,.03],muzzle:front(0,HY+.17)}}

// ---- duck ----------------------------------------------------------------------------------------------------------------
function duck(c){const L=c.look,hid=covered(L),mk=L.marks,CY=.286,ex=.09,ey=.322,ez=-.124,
  N={flat:{L:.2,w:[.088,.12],h:.046,up:.036,sag:.006},round:{L:.14,w:[.09,.102],h:.058,up:.03,sag:.004},long:{L:.29,w:[.076,.094],h:.044,up:.055,sag:.012}}[L.muzzle]||{L:.2,w:[.088,.12],h:.046,up:.036,sag:.006},Z0=-.135,Y0=.216,tip=Z0-N.L,bc=c.coat2===c.coat?mixHex(c.coat,0xe06a10,.45):c.coat2;
 // the lip of the bill: up at the tip, up again at the corners. That is where the smile comes from
 const lipY=(X,z)=>{const t=cl((Z0-z)/N.L);return Y0-.006-N.sag*sin(PI*min(1,t*1.2))+N.up*t*t+3.5*X*X*(1-.35*t)},
  plan=(X,z,k,s)=>{const t=cl((Z0-z)/N.L),w=mix(N.w[0],N.w[1],st(.05,.75,t))*k,zc=tip+s+w*.8,dz=min(0,z-zc);return sqrt(X*X+dz*dz*1.35)-w},
  up=(X,y,z)=>{const t=cl((Z0-z)/N.L),h=N.h*mix(1.5,.92,st(0,.7,t))*(1-.25*cl(X/.12)),v=y-lipY(X,z);return slab(plan(X,z,1,0),abs(v-h*.5)-h*.5,h*.49)*.8},dn=(X,y,z)=>{const h=.027,v=y-lipY(X,z);return slab(plan(X,z,.76,.034),abs(v+h*.5)-h*.5,h*.49)*.8},
  bill=(X,y,z)=>{let d=smin(up(X,y,z),dn(X,y,z),.007);d=smin(d,el(X,y,z,0,Y0+.03,-.17,.046,.036,.062),.03);const q=hypot(X-.028,(z+.205+(L.muzzle==='round'?-.0:0))*.75);return d+.009*bell(q,.008)*st(Y0+.01,Y0+.03,y)};
 const bare=(x,y0,z)=>{const X=abs(x),y=y0-HY;let d=el(X,y,z,0,CY+.012,.006,.2,.182,.194);d=smin(d,el(X,y,z,.104,.226,-.058,.108,.09,.106),.07);d=smin(d,cap(X,y,z,0,.17,.02,0,.045,.01,.1,.07),.07);d=smin(d,cap(X,y,z,0,.05,.01,0,-.09,.002,.069,.066),.03);
  d=smin(d,cap(X,y,z,.05,.402,-.138,.12,.394,-.118,.013,.013),.07);if(z<0)d=smax(d,-el(X,y,z,ex+.004,ey,-.2,.056,.056,.044),.028);/* the seam of the mould, as on every bath toy */ return z<-.02?d:d-.0035*bell(x,.0105)*st(-.02,.03,z)*st(-.02,.06,y)};
 const f=(x,y0,z)=>{const d=bare(x,y0,z);return z>-.06?d:smin(d,bill(abs(x),y0-HY,z),.014)};
 const t=tones(c.coat),P=[],isB=(x,y0,z)=>z>-.08?-1:bare(x,y0,z)-bill(abs(x),y0-HY,z)-.001;
 const pc=mixHex(bc,lum(bc)>.5?bc:0x9a2a06,.3),side=pattern(L,CY,.18,.7),pt=mk==='spots'?(a=>(x,y,z)=>max(a(x,y,z),z>0?side(x,y,z):-1))(dots(f,[[-.012,.384,.03],[.082,.376,.019],[.158,.182,.024],[-.142,.172,.027],[-.172,.318,.022],[.024,.084,.025],[-.05,.03,.021],[.052,.012,.019]])):
  mk==='stripes'?(x,y0,z)=>{const y=y0-HY,X=abs(x),q=((y+.045)/.056%1+1)%1-.5;/* a neck like a football sock */return max(min(.0135-abs(q)*.056,.132-y),min(.021*st(.33,.41,y)-X,.05),min(.015*st(.345,.42,y)-abs(X-.062),.05),z>-.06?side(x,y0,z)+.006:-1)}:null;if(pt)P.push({m:pt,c:pc,fine:.011});
 if(mk==='mask')P.push({m:(x,y0,z)=>{const a=abs(atan2(x,-z)),y=y0-HY;return min(.046*(1-st(1.0,2.0,a))-abs(y-ey-.03*st(.5,1.8,a)),(1.95-a)*.1)},c:bc,fine:.012});if(mk==='patch')P.push({m:(x,y0,z)=>z>0?-1:.083-hypot((x-ex-.013),(y0-HY-ey+.012)*.86),c:pc,fine:.012});
 if(mk==='belly')P.push({m:(x,y0,z)=>{const y=y0-HY,a=abs(atan2(x,-z));return min(.215+.05*bell(a-.75,.45)-y,(2.0-a)*.12)},c:mixHex(c.coat,0xfffaf0,.7),fine:.012});if(mk==='socks')P.push({m:(x,y0,z)=>{const y=y0-HY;return .017-abs(y-.085-.02*z)},c:mixHex(c.coat,0xfffaf0,.8),fine:.011});
 P.push({m:isB,c:bc,s:[.27,.12,0,0],fine:.01});P.push({m:(x,y0,z)=>{const X=abs(x),y=y0-HY;return min(isB(x,y0,z)-.003,.0042-abs(up(X,y,z)-dn(X,y,z)),(X-.07)*.6)},c:mixHex(bc,0x3a0f10,.72),fine:.008});
 const nB=P.length-1,head={name:'duckhead',f,b:[-.25,HY-.09,tip-.03,.25,HY+.54,.23],h:.0092,c:c.coat,s:HIDE.duck,e:.003,keep:1.25,care:(x,y,z)=>z<-.09&&y>HY+.15?4:1,uv:fur,paint:P,
  tint:(x,y0,z,r,q)=>{const y=y0-HY,X=abs(x);if(r<nB){const k=r?.3:1;mul(q,t.lit,.5*k*st(.31,.45,y)*st(.08,-.08,z));mul(q,t.deep,k*(.24*st(.16,-.04,y)+.22*st(.02,.19,z)*st(.4,.15,y)));mul(q,0xff7f5a,(lum(c.coat)<.12?.1:.32)*k*bell(hypot(X-.152,(y-.228)*1.1),.044)*st(0,-.05,z))}if(r===nB){mul(q,mixHex(bc,0xffffff,.45),.45*st(.012,.03,y-lipY(X,z))*st(-.14,-.22,z));mul(q,mixHex(bc,0x7a1a10,.5),.6*bell(hypot(X-.028,(z+.205)*.75),.011)*st(Y0+.01,Y0+.03,y)+.4*st(0,-.016,y-lipY(X,z)))}}};
 const pieces=[head];if(!hid&&!PRESS.test(L.hat)){const q={tuft:[[[-.03,.440,-.03,.026],[-.044,.495,-.012,.03],[-.075,.530,.03,.008]],[[0,.445,-.03,.03],[.004,.525,-.02,.034],[-.004,.590,.03,.008]],[[.03,.440,-.025,.026],[.05,.490,-.004,.03],[.082,.515,.044,.008]]],
   curl:[[[0,.430,.02,.036],[.0,.515,.034,.034],[.004,.582,-.0,.03],[.008,.592,-.056,.026],[.01,.555,-.086,.021],[.01,.520,-.066,.016],[.01,.526,-.042,.009]]],
   crest:[[[0,.410,-.09,.022],[0,.470,-.1,.03],[0,.515,-.06,.009]],[[0,.430,-.04,.03],[0,.515,-.04,.038],[0,.570,.016,.009]],[[0,.420,.03,.034],[0,.510,.05,.042],[0,.562,.118,.009]],[[0,.380,.09,.034],[0,.445,.134,.04],[0,.470,.205,.009]],[[0,.310,.13,.032],[0,.355,.185,.034],[0,.360,.245,.008]]]}[L.ears]||[],
   Q=q.map(p=>flow(p,4)),g=strands(Q,L.ears==='crest'?.012:.01),cc=mk==='socks'||mk==='mask'?bc:c.coat,ct=tones(cc),F=L.ears==='crest'?1.35:1;if(Q.length)pieces.push({name:'crest '+L.ears,f:(x,y,z)=>g(x*F,y-HY,z)/F,b:around(Q),h:.0108,c:cc,s:HIDE.duck,bone:B.head,e:.003,keep:.9,tint:(x,y,z,r,q)=>mul(q,ct.lit,.6*st(.44,.57,y-HY))});}
 const lc=on=>mixHex(on?bc:c.coat,0x7a2a10,.17),front=(x,y)=>ray(f,x,y);let my=0,deep=-9;for(let i=0;i<=24;i++){const y=HY+lipY(0,tip)+.004-i*.0018,z=front(0,y);if(z>-.15)break;if(z>deep){deep=z;my=y}}      // the mouth lies where the two halves of the bill meet
 // nostrils in the top of the bill, dropped onto it from above
 const zn=L.muzzle==='round'?-.212:-.222,drop=(x,z)=>{let y=HY+.36;for(let i=0;i<90;i++){const d=f(x,y,z);if(d<.0006)break;y-=max(.0008,d*.7)}return y},holes=[-1,1].map(s=>{const o=[[.024,.02,.003],[.0275,.011,.0056],[.031,0,.0062],[.0325,-.01,.0048],[.032,-.018,.002]].map(([x,z,r])=>[s*x,drop(s*x,zn+z)-r*.45,zn+z,r]);return{g:li=>tube(o.map(q=>q.slice(0,3)),o.map(q=>q[3]),li?5:9),c:mixHex(bc,0x3a0f10,.75),s:[.6,0,0,0],bone:B.head,ao:1}});
 return{pieces,extras:bareBack(L)?holes.concat(sewnOn('bread',f,{x:.0,y:HY+(covered(L)?.21:.235),rot:-.16,k:covered(L)?.95:1.1,thread:lum(c.coat)>.3?0x9a4a1c:0xfff0d6})):holes,f,face:{ex,ey:HY+ey,ez,r:.054,sc:[1,1.14,1],tilt:.08,lid:.2,dir:[.34,.02],lidc:lc(mk==='mask'),lidcs:[lc(mk==='mask'),lc(mk==='mask'||mk==='patch')],mx:0,my,mw:min(.072,N.w[1]*.62),bend:.012,jaw:HY+lipY(0,tip+.03)-.03,browY:HY+.406,nose:[0,my+.03,-.2],cheek:[.152,HY+.225],front,bill:true},
  skull:{c:[0,HY+CY,.004],r:[.183,.17,.186]},line:{y:HY+.372,rx:.172,rz:.172,z:.006,tilt:.1},ears:'none',earAt:[.187,HY+.29,.02],muzzle:tip}}

// ---- crocodile -----------------------------------------------------------------------------------------------------------
function croc(c){const L=c.look,hid=covered(L),mk=L.marks,N={long:{L:.4,w:[.142,.112],n:.02,teeth:[.18,.4,.62,.82]},short:{L:.235,w:[.146,.128],n:.018,teeth:[.3,.68]},wide:{L:.31,w:[.158,.176],n:.016,teeth:[.16,.42,.7]}}[L.muzzle]||0,n=N||{L:.4,w:[.142,.112],n:.02,teeth:[.18,.4,.62,.82]},Z0=-.06,tip=Z0-n.L,ex=.1,ey=hid?.292:.338,ec=hid?-.075:-.048,er=.06,
  T=z=>cl((Z0-z)/n.L),
  // the lip: runs forward in a lazy wave and climbs into the cheek at the back
  lipY=(z,X=0)=>{const t=T(z);return 1.5*X*X*st(tip+.14,tip+.03,z)+ .102+.092*st(.42,-.12,t+ (z>Z0?-(z-Z0)*2.2:0))+.013*t*t+.0105*sin(t*n.L*31+.5)*st(.02,.25,t)*st(1.05,.8,t)},
  wide=(t)=>mix(n.w[0],n.w[1],st(0,.8,t))+.009*bell(t-.88,.1),plan=(X,z,k,s)=>{const w=wide(T(z))*k,zc=tip+s+w*.86,dz=min(0,z-zc);return sqrt(X*X+dz*dz*1.25)-w},
  up=(X,y,z)=>{const t=T(z),h=mix(.118,.07,st(0,.6,t)),v=y-lipY(z,X);return slab(max(plan(X,z,1,0),z-.02),abs(v-h*.5)-h*.5,h*.47)},dn=(X,y,z)=>{const t=T(z),h=mix(.085,.05,st(0,.8,t)),v=y-lipY(z,X);return slab(max(plan(X,z,.93,.02),z-.02),abs(v+h*.5)-h*.5,h*.46)},
  dome=(X,y,z)=>el(X,y,z,ex-.002,ey-.004,ec,.084,.084,.082);
 const f=(x,y0,z)=>{const X=abs(x),y=y0-HY;let d=el(X,y,z,0,.225,.03,.178,.15,.172);d=smin(d,el(X,y,z,0,.115,.02,.178,.115,.15),.1);d=smin(d,cap(X,y,z,0,.03,.012,0,-.09,.004,.092,.082),.045);
  let s=smin(up(X,y,z),el(X,y,z,.052,lipY(tip+.07)+.072,tip+.064,.042,.03+n.n*.5,.046),.026);s=smin(s,dn(X,y,z),.009);d=smin(d,s,.05*st(-.16,-.06,z)+.012);d=smin(d,el(X,y,z,.14,.186,-.03,.068,.06,.066),.03);
  if(z<.0)d+=.0095*bell(y-lipY(z,X),.0075)*st(-.0,-.05,z)*st(.075,.1,X);
  if(z<tip+.12){const a=G3(X-.056,(y-lipY(tip+.07)-.107)*.8,z-tip-.044);d+=.005*bell(a,.022)}
  d=smin(d,dome(X,y,z),.036);if(z<ec)d=smax(d,-el(X,y,z,ex+.003,ey,ec-.108,.06,.058,.046),.024);return d};
 const t=tones(c.coat),jc=mk==='none'?mixHex(c.coat,0xffffe0,.24):c.coat2,ink=mixHex(mixHex(c.coat,jc,.3),0x2a0f14,.82),P=[],low=(x,y0,z)=>{const y=y0-HY,X=abs(x);return min(z<-.075?up(X,y,z)-dn(X,y,z):lipY(z)-y,(-.03+(.19-y)*.45-z)*.9)};
 P.push({m:low,c:jc,fine:.013});const sq=mk==='stripes'?(x,y0,z)=>{const y=y0-HY,X=abs(x),u=((z-.75*max(0,y-.16)+.22*X+.035)/.082%1+1)%1-.5;return min(.0135*st(.012,.06,y-lipY(z))*st(.2,.13,X)+.002-abs(u)*.082*.7,y-lipY(z)-.012,.13-z,G3(X-ex,y-ey+.004,z-ec)-.092)}:mk==='spots'?(x,y0,z)=>{if(z>-.1)return pat(x,y0,z);let q=-1;for(const[a,b,r]of[[.05,-.17,.019],[-.06,-.21,.024],[.02,-.27,.016],[.075,-.3,.018],[-.05,-.33,.017],[.0,-.385,.014]])if(b>tip+.05)q=max(q,r-hypot(x-a,z-b));return min(q,y0-HY-lipY(z)-.02)}:null,pat=pattern(L,.2,.19,.75)||(()=>-1);
 if(sq)P.push({m:sq,c:mixHex(c.coat2,c.coat,.15),fine:.012});if(mk==='mask'||mk==='patch')P.push({m:(x,y0,z)=>mk==='patch'&&x<0?-1:max(.09-G3(abs(x)-ex,y0-HY-ey+.004,z-ec),mk==='mask'?min(.05-abs(y0-HY-ey+.022),.12-abs(x),.02-z):-1),c:c.coat2,fine:.012});
 P.push({m:(x,y0,z)=>{const X=abs(x);const y=y0-HY;return min(z<-.09?.004-abs(up(X,y,z)-dn(X,y,z)):.0036*st(-.035,-.075,z)-abs(y-lipY(z,X)),X-.079,-.03-z)},c:ink,fine:.008});
 const head={name:(hid?'hat':'')+'crochead',f,b:[-.28,HY-.09,tip-.03,.28,HY+.45,.25],h:.0114,c:c.coat,s:HIDE.croc,e:.0032,keep:1.3,care:(x,y,z)=>z<-.05&&y>HY?3:1,uv:fur,paint:P,
  tint:(x,y0,z,r,q)=>{const y=y0-HY,X=abs(x);if(r===0){mul(q,t.lit,.5*st(.02,.08,y-lipY(z))*st(-.1,-.2,z)+.45*st(.3,.4,y));mul(q,t.deep,.45*st(.02,.18,z)*st(.36,.1,y)+.9*(z<tip+.12?bell(G3(X-.056,(y-lipY(tip+.07)-.107)*.8,z-tip-.044),.0135):0))}if(r===1)mul(q,mixHex(jc,0x9a6a30,.4),.4*st(.0,-.07,y-lipY(z)))}};
 // marshmallow teeth over a shut mouth, one of them gold, and one from below that never learned
 const extras=[],tooth=(s,tt,k,dir,col)=>{const z=Z0-n.L*tt,y=lipY(z)+HY,x=flank(f,s,y+dir*-.012,z)*.985,o=[];for(const[a]of[[-.014],[-.002],[.009],[.018],[.0245],[.0275]])o.push([x+s*.001*(1-a*60),y-dir*a*k,z]);const R=[.0125,.0145,.0138,.0108,.0066,.0025].map(v=>v*k);extras.push({g:li=>tube(o,R,li?5:11),c:col,s:FAB.gloss,bone:B.head})};
 for(const s of[-1,1])n.teeth.forEach((a,i)=>tooth(s,a+(s>0?.03:0),[1.05,.9,1.15,.95][i],1,s<0&&i===(n.teeth.length>3?2:n.teeth.length-1)?0xf2b632:0xfff8e8));tooth(1,n.teeth[1]*.5+n.teeth[Math.min(2,n.teeth.length-1)]*.5+(n.teeth.length<3?-.16:.0),.95,-1,0xfff8e8);
 for(const s of[-1,1]){const x=s*.058,z=ray(f,x,HY+lipY(tip)-.004+.014,tip-.1),y=HY+lipY(tip+.01);extras.push({g:li=>tube([[x,y+.012,z+.002],[x,y-.001,z-.002],[x,y-.012,z-.003],[x,y-.0205,z-.002],[x,y-.027,z],[x,y-.03,z+.001]],[.013,.0152,.0145,.0112,.007,.0025].map(v=>v*(s<0?1.1:.95)),li?5:11),c:0xfff8e8,s:FAB.gloss,bone:B.head})}
 {const y=lipY(tip+.07);extras.push(...commas(f,[[.04,y+.083,.004],[.0465,y+.0865,.0078],[.055,y+.085,.0098],[.0625,y+.078,.0078],[.066,y+.07,.0032]],mixHex(c.coat,0x0a1508,.82)))}
 const pieces=[head];if(!hid&&bareBack(L)){const fc=mk==='none'?t.deep:mk==='belly'?mixHex(c.coat,0x14401c,.3):c.coat2,Q=[];
   if(L.ears==='bumps')for(const[y,z,r]of[[.372,.03,.03],[.352,.098,.032],[.29,.158,.032],[.205,.192,.03]])for(const s of[-1,1])Q.push([[s*.042,y-.012,z-.004,r],[s*.046,y+.012,z+.008,r*.8]]);
   else if(L.ears==='spikes')for(const[y,z,l,r]of[[.35,-.01,.07,.034],[.35,.06,.1,.04],[.31,.125,.11,.042],[.235,.17,.1,.04],[.14,.19,.075,.034]]){const a=atan2(y-.2,z+.01);Q.push(flow([[0,y-.015,z,r],[0,y+sin(a)*l*.5,z+cos(a)*l*.5+.01,r*.72],[0,y+sin(a)*l-.004,z+cos(a)*l+.028,.009]],3))}
   else for(const[y,z,l,r]of[[.35,.0,.075,.04],[.345,.07,.1,.048],[.285,.138,.105,.05],[.195,.175,.09,.045]]){const a=atan2(y-.2,z+.01)+.12;Q.push(flow([[0,y-.02,z-.01,r],[0,y+sin(a)*l*.55,z+cos(a)*l*.55,r*.92],[0,y+sin(a)*l,z+cos(a)*l+.02,r*.42]],3))}
   const fin=L.ears!=='bumps'&&L.ears!=='spikes',g=strands(Q,fin?.014:.008),F=fin?1.9:1;pieces.push({name:'ridge '+L.ears,f:(x,y,z)=>g(x*F,y-HY,z)/(F>1?1.35:1),b:around(Q),h:.0112,c:fc,s:HIDE.croc,bone:B.head,e:.003,keep:.9,tint:(x,y,z,r,q)=>mul(q,mixHex(fc,0xfff0b0,.4),.5*st(.36,.45,y-HY))});}
 const lc=on=>mixHex(on?c.coat2:c.coat,0x243010,.16),front=(x,y)=>ray(f,x,y);
 return{pieces,extras,f,face:{ex,ey:HY+ey,ez:ec-.03,r:er,sc:[1,1.04,1],tilt:-.1,lid:.22,dir:[.26,.02],lidc:lc(mk==='mask'),lidcs:[lc(mk==='mask'),lc(mk==='mask'||mk==='patch')],mx:0,my:HY+lipY(tip+.01),mw:.08,bend:.0,jaw:HY+lipY(tip+.02)-.045,browY:HY+ey+.09,nose:[0,HY+lipY(tip+.01)+.034,tip+.04],cheek:[.17,HY+.19],front},
  skull:{c:[0,HY+.22,.03],r:[.18,.155,.172]},line:hid?{y:HY+.33,rx:.162,rz:.16,z:.035,tilt:.2}:ringAt(f,HY+.335,.07,-.3),ears:'none',earAt:[.178,HY+.2,.05],muzzle:tip}}
export const HEAD={panda,frog,duck,croc};
