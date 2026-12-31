// Lab A, the body everybody shares: skeleton, trunk, arms, mitten hands, legs, and the clothes grown from them. A build is a handful of numbers.
import {sqrt,abs,min,max,sin,cos,PI,TAU,cl,st,mix,bell,smin,smax,el,cap,box,exp,atan2,hypot} from './core.js';import {FAB,tube,patch,starLine} from './sew.js';
export const BONES=['root','hips','body','chest','belly','head','armL','elbowL','handL','armR','elbowR','handR','legL','kneeL','footL','legR','kneeR','footR','tail','tail2','earL','earR','lidL','lidR','hairL','hairR','hairB','hat',
 // on springs (loose.js): the second half of a long ear, a skirt, what hangs from the neck (two), what hangs from the top (one), what turns by itself. Clothes only say hang:'cape'…; which of these bones that is, cast.js decides (SLOT)
 'earL2','earR2','bell','loose1','loose2','loose3','spin'],B=Object.fromEntries(BONES.map((b,i)=>[b,i]));
/** Where the bones sit while the clay is modelled: arms half raised, so nothing touches that should not grow together. */
export const JOINT={root:[0,0,0],hips:[0,.5,0],body:[0,.52,0],chest:[0,.7,0],belly:[0,.6,-.1],head:[0,.955,0],armL:[-.185,.84,0],elbowL:[-.305,.698,0],handL:[-.42,.562,0],armR:[.185,.84,0],elbowR:[.305,.698,0],handR:[.42,.562,0],legL:[-.105,.47,0],kneeL:[-.112,.28,-.005],footL:[-.118,.1,.012],legR:[.105,.47,0],kneeR:[.112,.28,-.005],footR:[.118,.1,.012],tail:[0,.5,.13],tail2:[.16,.42,.36],earL:[-.15,1.4,0],earR:[.15,1.4,0],lidL:[-.09,1.2,-.15],lidR:[.09,1.2,-.15],hairL:[-.2,1.3,.05],hairR:[.2,1.3,.05],hairB:[0,1.3,.2],hat:[0,1.5,.02],earL2:[-.15,1.5,0],earR2:[.15,1.5,0],bell:[0,.5,0],loose1:[0,.9,-.1],loose2:[0,.7,-.1],loose3:[0,.6,-.1],spin:[0,1.6,0]};
export const PARENT={hips:'root',body:'hips',chest:'body',belly:'body',head:'chest',armL:'chest',elbowL:'armL',handL:'elbowL',armR:'chest',elbowR:'armR',handR:'elbowR',legL:'root',kneeL:'legL',footL:'kneeL',legR:'root',kneeR:'legR',footR:'kneeR',tail:'body',tail2:'tail',earL:'head',earR:'head',lidL:'head',lidR:'head',hairL:'head',hairR:'head',hairB:'head',hat:'head',earL2:'earL',earR2:'earR',bell:'hips',loose1:'chest',loose2:'chest',loose3:'hips',spin:'head'};
const DX=.6525,DY=-.7578;      // the arm's direction
/** How far along the arm (0 shoulder, .186 elbow, .364 wrist) and across it. */
export const armS=(X,y)=>(X-.185)*DX+(y-.84)*DY,armN=(X,y)=>(X-.185)*-DY+(y-.84)*DX;
export function body(o={}){const {bw=1,belly=1,chest=1,arm=1,leg=1,hipw=1}=o;
 const trunk=(X,y,z)=>{let d=el(X,y,z,0,.51,.005,.158*bw*hipw,.12,.13*bw);d=smin(d,el(X,y,z,0,.63,-.018*belly,.163*bw*belly,.15,.142*belly),.1);d=smin(d,el(X,y,z,0,.79,.004,.168*bw*chest,.135,.122*chest),.1);d=smin(d,cap(X,y,z,.02,.925,.015,.16,.858,.006,.058,.066*arm),.07);return smin(d,cap(X,y,z,0,.86,.008,0,1,-.002,.074,.07),.05)},
  arms=(X,y,z)=>smin(cap(X,y,z,.185,.84,0,.305,.698,0,.069*arm,.058*arm),cap(X,y,z,.305,.698,0,.42,.562,0,.058*arm,.05*arm),.02),
  legs=(X,y,z)=>smin(cap(X,y,z,.1,.48,0,.112,.28,-.008,.1*leg,.08*leg),cap(X,y,z,.112,.28,-.008,.118,.09,.012,.078*leg,.062*leg),.03),
  upper=(X,y,z)=>smin(trunk(X,y,z),arms(X,y,z),.075);
 /** Who pulls on a place: every bone has its own bit of clay, the nearest ones share. */
 const pull=(d,k=.017)=>exp(-max(d,-.02)/k),weigh=(x,y,z,w)=>{const R=x>0,X=abs(x),a=R?B.armR:B.armL,l=R?B.legR:B.legL;
  if(y>.955+.02){w[B.head]=st(.955,1,y);w[B.chest]=1-w[B.head];return}
  const s=armS(X,y),dT=el(X,y,z,0,.76,0,.19*bw,.22,.15),dA=cap(X,y,z,.205,.82,0,.3,.704,0,.07,.06);
  const dE=cap(X,y,z,.312,.69,0,.405,.58,0,.055,.05),dH=cap(X,y,z,.435,.545,0,.53,.43,0,.045,.05),dL=cap(X,y,z,.104,.42,0,.112,.3,-.005,.09,.08),dK=cap(X,y,z,.112,.26,-.005,.118,.13,.01,.08,.06),dF=box(X,y,z,.118,.03,-.04,.08,.06,.14,.03);
  // trunk: hips, body, chest from low to high
  const t=pull(min(dT,el(X,y,z,0,.56,0,.18*bw*hipw,.17,.16))-.022),u=st(.55,.76,y),h=1-st(.47,.6,y);w[B.chest]+=t*u;w[B.body]+=t*(1-u)*(1-h);w[B.hips]+=t*(1-u)*h;
  const p=.55*bell(y-.6,.085)*st(-.05,-.13,z)*st(.17,.05,X);if(p>0){const c=w[B.chest]+w[B.body]+w[B.hips];w[B.chest]*=1-p;w[B.body]*=1-p;w[B.hips]*=1-p;w[B.belly]+=c*p}
  if(X>.12&&y<.95){w[a]+=pull(dA)*st(-.045,.05,s);w[a+1]+=pull(dE)*st(.12,.2,s);w[a+2]+=pull(dH)*st(.3,.38,s)}
  if(y<.56){const g=st(.53,.42,y)*(X<.04?.5+.5*X/.04:1);w[l]+=pull(dL)*g;if(X<.04)w[R?B.legL:B.legR]+=pull(dL)*st(.53,.42,y)*(.5-.5*X/.04);w[l+1]+=pull(dK);w[l+2]+=pull(dF)}
  if(y>.9){const q=st(.93,.99,y);for(let i=0;i<w.length;i++)w[i]*=1-q;w[B.head]+=q}};
 return{trunk,arms,legs,upper,weigh,o}}

/** Mitten hands: three fat fingers grown together, a thumb, a cushion of a palm. sz = size. */
export function hands({sz=1,paw=0}={}){const F=(X,y,z)=>{const A=((X-.42)*DX+(y-.562)*DY)/sz,S=-z/sz,N=((X-.42)*DY+(y-.562)*-DX)/sz;let d=cap(A,S,N,-.06,0,0,.03,0,0,.046,.046);d=smin(d,el(A,S,N,.062,0,-.002,.066,.062,.041),.03);let f=9;for(let j=-1;j<2;j++){const s=j*.039-.003,l=j?0:.012;f=smin(f,smin(cap(A,S,N,.09,s,-.004,.132+l,s*1.12,.008,.0275,.027),cap(A,S,N,.132+l,s*1.12,.008,.158+l,s*1.1,.032,.027,.0245),.008),.009)}d=smin(d,f,.018);
   // the ball of the thumb, and the thumb
   d=smin(d,smin(cap(A,S,N,.022,.034,.012,.062,.078,.022,.032,.028),cap(A,S,N,.062,.078,.022,.1,.094,.032,.028,.025),.008),.016);
   if(paw)d=smin(d,el(A,S,N,.068,0,.034,.028,.034,.014),.006);return d*sz};
 return{name:'hands',f:(x,y,z)=>F(abs(x),y,z),b:[-.62,.36,-.14,.62,.66,.1],h:.0112,two:1,keep:1.05,F,frame:(x,y,z)=>{const X=abs(x);return[((X-.42)*DX+(y-.562)*DY)/sz,-z/sz,((X-.42)*DY+(y-.562)*-DX)/sz]}}}

const ang=(x,z)=>atan2(x,-z);
/** Threads run round the trunk and round each sleeve. */
const threads=(x,y,z)=>{const X=abs(x),s=armS(X,y);if(s>.0&&X>.19)return[(atan2(z,armN(X,y))+PI)*.0637,s];return[(ang(x,z)+PI)*.0637,y]};
export const PERIOD=TAU*.0637;
/** Tops. kind: hoodie | varsity. col = {main, trim, sleeve}. */
export function top(bd,kind,col,{neckR=.079}={}){const hood=kind==='hoodie',tee=kind==='tee',thick=tee?.019:.024,SL=tee?.135:.343;
 const f=(x,y,z)=>{const X=abs(x);if(y<.36||y>1.12)return max(.36-y,y-1.12)+.05;const s=armS(X,y),n=armN(X,y),a=ang(x,z);
  // sleeves: they stack up over the cuff, crease at the elbow, and the cuff squeezes
  const cuf=tee?0:st(.294,.302,s),as=tee?.02+.016*st(.04,.135,s)+.004*sin(s*70+z*50+2)*st(.0,.1,s)-.003*st(.004,.0,abs(s-.115)-.0012):.021+.016*bell(s-.268,.045)*(1-cuf)-.004*cuf+(1-cuf)*(.0065*bell(s-.258,.05)*sin(s*150+z*34+(x<0?-1.2:1.2))+.006*bell(s-.17,.05)*sin(s*105-z*52+n*30)*st(.02,-.05,z*.6+n)+.0035*bell(s-.06,.06)*sin(s*70+z*50+2));
  let ar=bd.arms(X,y,z)-as;ar=smax(ar,s-SL,.01);if(tee)ar=smax(ar,-max(cap(X,y,z,.185,.84,0,.305,.698,0,.069,.058)-.006,.118-s),.006);
  // trunk: blouses over the hem band
  const hem=tee?0:st(.532,.524,y),bl=tee?.012*st(.62,.48,y):.021*bell(y-.572,.05)*(1-hem),fo=(1-hem)*(.0075*bell(y-.585,.055)*sin(a*7+sin(a*3)*1.3+y*42)+.005*bell(y-.70,.07)*sin((X*.9+y*1.1)*85+z*22)*st(.05,.15,X)*st(-.12,.1,-z+.02)+.003*sin(a*4+y*30)*st(.9,.8,y));
  let tr=bd.trunk(X,y,z)-thick-bl-fo+.004*hem;tr=smax(tr,.472-y,.014);
  let d=smin(tr,ar,.045);
  if(hood){// a kangaroo pocket: a second layer with slanted openings
   const px=.105-.38*max(0,y-.565),pk=st(.004,-.004,X-px)*st(.538,.546,y)*st(.655,.647,y)*st(-.03,-.06,z);d-=.011*pk;
   // hood: a thick roll round the neck, open in front, and the bag it hangs in
   const zz=z-.022,yy=y-.935-zz*.42,r=sqrt(x*x+zz*zz),w=st(-.09,.11,z);let h=sqrt((r-.106-.012*w)**2+(yy*mix(1,.82,w))**2)-mix(.028,.05,w)+.003*sin(a*9)*w;h=smin(h,smin(cap(X,y,z,.075,.925,.115,.012,.775,.15,.058,.03),el(x,y,z,0,.86,.135,.105,.08,.05),.05)+.0045*bell(X,.007)*st(-.0,.05,z)-.003*sin((y+X*.7)*75),.03);d=smin(d,h,.012)}
  else if(tee){const zz=z-.004,yy=y-.918-zz*.42,r=sqrt(x*x+zz*zz);d=smin(d,sqrt((r-.092)**2+yy*yy)-.0125,.006)}
  else{// a stand-up collar with a rolled edge
   const zz=z-.004,yy=y-.93-zz*.3,r=sqrt(x*x+zz*zz);d=smin(d,sqrt((r-.093)**2+(yy*.62)**2)-.0215,.012);
   d-=.0055*st(.016,.012,X)*st(-.03,-.06,z)*st(.93,.9,y)}
  return smax(d,-cap(X,y,z,0,.9,.004,0,1.2,-.004,neckR,neckR+.012),.008)};
 const collar=(x,y,z)=>{const zz=z-.004;return y-.93-zz*.3+.03-max(0,sqrt(x*x+zz*zz)-.112)*3},rib=(x,y,z)=>{const X=abs(x),s=armS(X,y);return X>.19?max(-9,s-.298):.528-y},sleeve=(x,y,z)=>{const X=abs(x);return X<.1?-1:min(bd.trunk(X,y,z)-bd.arms(X,y,z)-.012,(armS(X,y)+.03)*2)};
 const paint=tee?[{m:(x,y,z)=>{const zz=z-.004;return min(.0135-hypot(sqrt(x*x+zz*zz)-.092,y-.918-zz*.42)+.003,.2)},c:col.trim,s:FAB.rib},...(col.stripe?[{m:(x,y,z)=>{const X=abs(x),s=armS(X,y);return sleeve(x,y,z)>0?.012-abs(s-.062):.013-abs(((y+.02)%.075+.075)%.075-.03)},c:col.stripe,fine:.02}]:[])]:hood?[{m:rib,c:col.trim,s:FAB.rib}]:[{m:sleeve,c:col.sleeve,s:FAB.leather},{m:rib,c:col.trim,s:FAB.rib},{m:collar,c:col.trim,s:FAB.rib},{m:(x,y,z)=>{const X=abs(x),s=armS(X,y);return max(X>.19?.0045-abs(s-.32):.0055-abs(y-.5),.0045-abs(y-.93-(z-.004)*.3-.006)-max(0,hypot(x,z)-.112)*3)},c:col.main,s:FAB.rib,fine:.012}];
 const extras=[];if(hood){const Z=(x,y)=>{let z=-.3;for(let i=0;i<40&&f(x,y,z)>.0008;i++)z+=max(.001,f(x,y,z)*.8);return z},L=(...q)=>{const P=[];for(let i=0;i<q.length-1;i++)for(let j=0;j<6;j++){const t=j/6,x=mix(q[i][0],q[i+1][0],t),y=mix(q[i][1],q[i+1][1],t);P.push([x,y,Z(x,y)-.0005])}const e=q[q.length-1];P.push([...e,Z(...e)]);extras.push({g:li=>tube(P,.0036,5),c:col.trim,s:FAB.fleece,small:1})};L([-.1,.549],[-.1,.565],[-.071,.643],[.071,.643],[.1,.565],[.1,.549])}if(hood)for(const s of[-1,1]){const zf=(x,y)=>{let z=-.3;for(let i=0;i<26&&f(x,y,z)>.004;i++)z+=max(.002,f(x,y,z)*.8);return z},P=[];for(let i=0;i<9;i++){const t=i/8,y=mix(.893,.735-.02*(s>0),t),x=s*(.036+.012*sin(t*3));P.push([x,y,zf(x,y)-.004])}extras.push({g:li=>tube(P,.0072,6),c:col.cord||0xf4ead8,s:FAB.canvas},{g:li=>tube([P[8],[P[8][0],P[8][1]-.024,P[8][2]-.002]],.0098,7),c:col.cord||0xf4ead8,s:FAB.vinyl,small:1})}
 else if(!tee){for(let i=0;i<4;i++){const y=.86-i*.088;let z=-.3;for(let k=0;k<30&&f(0,y,z)>.001;k++)z+=max(.0015,f(0,y,z)*.8);extras.push({g:li=>tube([[0,y,z+.004],[0,y,z-.004]],[.0135,.0125],10),c:col.button||0xf7d774,s:FAB.gloss,small:1})}extras.push({g:li=>patch(starLine(.052),f,-.09,.765,.0045,.12),c:col.sleeve,s:FAB.fleece})}
 return{piece:{name:kind,f,b:[-.5,.42,-.25,.5,1.02,.27],h:.0165,paint,c:col.main,s:FAB.fleece,keep:1.25,uv:threads,period:PERIOD,e:.0045},extras,f}}
/** Bottoms: joggers | jeans. */
export function bottom(bd,kind,col){const jog=kind==='joggers';const f=(x,y,z)=>{const X=abs(x),a=atan2(X-.115,-z),cuf=jog?st(.197,.191,y):0,roll=jog?0:st(.158,.152,y);let t=.017+(1-cuf)*(.015*bell(y-(jog?.23:.2),.04)+.0062*bell(y-(jog?.25:.2),.05)*sin(y*170+a*2)+.0045*bell(y-.3,.05)*sin(y*120+z*60+X*20)*st(.03,-.04,-z)+.004*bell(y-.42,.05)*sin(X*70+y*70))+.011*roll-.003*cuf-.03*st(.455,.5,y);let d=smin(bd.legs(X,y,z),bd.trunk(X,y,z)+.012,.05)-t;d=smax(d,y-.535,.012);return smax(d,(jog?.15:.104)-y,.012)};
 const paint=jog?[{m:(x,y,z)=>.194-y,c:col.trim,s:FAB.rib},{m:(x,y,z)=>{const X=abs(x);return min(.0165-abs(z-.004),X-.11,y-.195)},c:col.stripe||col.trim,fine:.016}]:[{m:(x,y)=>.155-y,c:col.trim,s:FAB.denim},{m:(x,y,z)=>min(.0016-abs(z-.012),abs(x)-.12,y-.16),c:col.stitch,fine:.01}];
 return{piece:{name:kind,f,b:[-.25,.08,-.2,.25,.56,.2],h:.017,paint,c:col.main,s:jog?FAB.fleece:FAB.denim,uv:(x,y,z)=>[(atan2(abs(x)-.115,-z)+PI)*.0637,y],period:PERIOD,e:.0045,keep:1.1},extras:[]}}
/** Chunky trainers: a fat sole, a toe cap, a padded collar, laces. */
export function trainers(col){const g=(x,z)=>{// sole outline seen from above: narrower waist, fat toe
  const a=cap(x,0,z,0,0,.032,.004,0,.0,.06,.056),b=cap(x,0,z,.004,0,0,.01,0,-.085,.056,.078);return smin(a,b,.04)};
 const K=1.17,T=fn=>(x,y,z)=>fn((abs(x)-.118)/K+.118,y/K,z/K),F=(x,y,z)=>{const X=abs(x)-.118,o=g(X,z);let s=smax(o-.012-.004*st(.03,.0,y),abs(y-.024)-.024,.018);s+=.0022*st(.6,1,sin(atan2(X,-z-.02)*22))*bell(y-.02,.012);let u=smin(el(X,y,z,.006,.055,-.085,.076,.062,.082),cap(X,y,z,0,.07,-.01,0,.12,.03,.066,.06),.05);u=smin(u,cap(X,y,z,0,.09,-.02,0,.15,-.02,.04,.034),.03);
   // padded collar and the heel tab
   const r=sqrt(X*X+(z-.022)**2);u=smin(u,sqrt((r-.058)**2+(y-.132-.1*(z-.02))**2)-.017,.018);u=smin(u,el(X,y,z,0,.13,.09,.022,.034,.014),.012);
   u=smax(u,-cap(X,y,z,0,.13,.016,0,.3,.016,.047,.05),.01);u=smax(u,.03-y,.01);return smin(s,u,.006)},G=T(F),f=(x,y,z)=>G(x,y,z)*K;
 const extras=[];for(const s of[-1,1])for(let i=0;i<4;i++){const t=i/3,P=[];for(let j=0;j<=6;j++){const v=j/3-1,x=s*.118+v*.033*K;let y=.26;const zz=mix(-.092,-.048,t)*K;for(let k=0;k<24&&f(x,y,zz)>.001;k++)y-=max(.0012,f(x,y,zz)*.8);P.push([x,y+.004,zz])}extras.push({g:li=>tube(P,.0085,5),c:col.lace,s:FAB.canvas,small:1})}
 return{piece:{name:'trainers',f,b:[-.25,-.02,-.23,.25,.22,.16],h:.0135,c:col.main,s:FAB.vinyl,paint:[{m:T((x,y)=>.0485-y),c:col.sole,s:FAB.rubber},{m:T((x,y,z)=>{const X=abs(x)-.118;return .078-sqrt(X*X+(y-.03)**2+(z+.155)**2)-(y<.0485?1:0)}),c:col.toe,s:FAB.rubber},{m:T((x,y,z)=>{const X=abs(x)-.118;return y<.05?-1:min(.0105-abs(y-.078+(z+.01)*.5),abs(X)-.035,.034-abs(z+.004))}),c:col.toe,fine:.013}],e:.004,keep:1.1},extras}}
/** Big soft paws with toes. */
export function paws(col){const f=(x,y,z)=>{const X=abs(x)-.118;let d=smin(cap(X,y,z,0,.14,.012,0,.07,.0,.06,.062),el(X,y,z,.004,.055,-.055,.076,.062,.1),.05);for(let j=-1;j<2;j++)d=smin(d,el(X,y,z,.006+j*.044,.042,-.135+abs(j)*.014,.028,.036,.036),.012);return smax(d,-y,.02)};
 return{piece:{name:'paws',f,b:[-.225,-.02,-.2,.225,.2,.12],h:.0115,c:col.main,s:FAB.flock,uv:(x,y,z)=>[x,y+z],e:.004,keep:.9},extras:[]}}
/** Bare arms with their hands, for everything with short sleeves. */
export function bareArms(bd,hd){return{...hd,name:'arms',f:(x,y,z)=>{const X=abs(x),s=armS(X,y);return smin(smax(bd.arms(X,y,z)-.004*bell(s-.09,.07)-.005*bell(s-.25,.05)+.012*st(.15,.1,s),.098-s,.01),hd.F(X,y,z),.02)},b:[-.62,.36,-.14,.62,.84,.12],keep:.95}}
