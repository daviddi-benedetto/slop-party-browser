// Facial hair: ten kinds, each a few fat locks of clay that grow out of the face they sit on. BEARD[id](c,h) = {pieces,extras}; h = what the head gave (heads.js). Works on people and on every animal with a chin.
// A lock is a curve whose points are found on the skin itself (from which side, how high, how far off), so it follows a square jaw and a hanging cheek alike. The mouth always stays free: a window is cut round it.
import {sqrt,abs,min,max,sin,cos,PI,TAU,cl,st,mix,bell,smin,smax,el,cap,exp,atan2,hypot,sign} from './core.js';import {FAB,lin} from './sew.js';import {B} from './body.js';import {strands,flow} from './heads.js';
const mul=(c,h,t)=>{const q=lin(h);for(let i=0;i<3;i++)c[i]+=(q[i]-c[i])*t};
/** The face as the barber sees it. on(a,y,o) = the skin at angle a (0 = front, + = right, 1.57 = ear), height y, o metres off it. */
function barber(c,h){const F=h.face,f=h.f,sx=F.shift||0,mx=F.mx,my=F.my,mw=F.mw,low=F.low??(F.nose[1]-.03),jaw=F.jaw,ear=h.ears==='side'&&h.earAt?h.earAt:[.2,F.ey-.03,0],z0=min(-.36,(h.muzzle??-.25)-.06)/* ears on top of the head: the sideburn starts beside the eye */,zc=-.02;
 const on=(a,y,o=0,x0=sx)=>{const dx=sin(a),dz=-cos(a);let t=.45;for(let i=0;i<60;i++){const d=f(x0+dx*t,y,zc+dz*t);if(d<.0008)break;t-=max(.0008,d*.75);if(t<.02)break}t=max(t,.03)+o;return[x0+dx*t,y,zc+dz*t]};
 const at=(x,y,o=0)=>{const w=abs(on(PI/2,y)[0]-sx)*.74,u=x-sx,v=abs(u)-w;/* past the cheek a lock goes on into the air, turning back a little */const X=v>0?sx+w*sign(u):x;let z=F.front(X,y);if(!(z<-.04))z=F.front(X,max(y,my));return[x,y,min(z,-.04)-o+max(0,v)*.55]};
 /** Below zero in the window round the mouth: the hair is cut back there. */
 const win=(x,y,g=1)=>{const u=(x-mx)/(mw*1.22*g),v=(y-my+.011)/(.0275*g);return(hypot(u,v)-1)*.027};
 const wide=abs(on(PI/2,my)[0]-sx),U=mw*.45+wide*.17;return{U,z0,F,f,on,at,win,mx,my,mw,low,jaw,ear,sx,wide,lip:(low+my)/2+.004,sc:cl(wide/.21,.75,1.25)}}
/** Finished hair: colour, light on the crowns of the locks, dark in the grooves. */
function hairy(name,c,f,b,o={}){const M=c.mix,tip=M(c.hair,0xf0b070,.32),deep=M(c.hair,0x120808,.45);return{name,f,b,h:.0125,c:c.hair,s:FAB.hair,e:.0035,bone:B.head,keep:1.15,uv:(x,y,z)=>[atan2(x,-z)*.2,y],tint:(x,y,z,r,q,a)=>{mul(q,tip,.42*st(.1,.95,a[1])+.25*st(b[1]+(b[4]-b[1])*.35,b[1],y));mul(q,deep,.35*st(-.1,-.8,a[1]))},...o}}
/** Box round a bundle of curves. */
const around=(L,m=.02)=>{const b=[9,9,9,-9,-9,-9];for(const l of L)for(const p of l)for(let i=0;i<3;i++){b[i]=min(b[i],p[i]-p[3]-m);b[i+3]=max(b[i+3],p[i]+p[3]+m)}return b};
const add=(p,r)=>[p[0],p[1],p[2],r],both=(b,q)=>b.map((v,i)=>i<3?min(v,q[i]):max(v,q[i]));
/** Half a moustache: from the middle under the nose outward. pts = [[along 0..1.., up, off, radius],…] in mouth widths. */
const half=(K,s,pts,n=4)=>flow(pts.map(([u,v,o,r])=>add(K.at(K.sx+(K.mx-K.sx)*.5+s*u*K.U,K.lip+v,o),r)),n);
const whisk=(name,c,K,L,k=.006,o)=>{const g=strands(L,k);return hairy(name,c,g,around(L),{h:.0105,...o})};
/** The mass of a beard: the face itself, thicker, between a cheek line and the throat, with the mouth left free. top(a) = how high it grows at angle a; thick(a,y). */
function mass(K,L,{top,thick,bottom=-9,k=.012,back=1.75,g=1}){const lk=L.length?strands(L,k):null;return(x,y,z)=>{const a=atan2(x-K.sx,-(z+.02)),A=abs(a);let d=K.f(x,y,z)-thick(a,y);d=smax(d,(y-top(a))*.8,.02);d=smax(d,(bottom-y)*.8,.02);d=smax(d,(A-back)*.14,.02);if(lk)d=smin(d,lk(x,y,z),k);if(z<-.05)d=smax(d,-K.win(x,y,g),.014);return d}}
export const BEARD={none:()=>null};
BEARD.stache=(c,h)=>{const K=barber(c,h),L=[];for(const s of[-1,1])L.push(half(K,s,[[.06,.004,.006,.013],[.4,.006,.012,.0195],[.85,-.006,.009,.016],[1.2,-.02,.004,.006]]),half(K,s,[[.1,.012,.004,.009],[.5,.017,.007,.0125],[.95,.006,.005,.007]]));return{pieces:[whisk('stache',c,K,L)],extras:[]}};
BEARD.handlebar=(c,h)=>{const K=barber(c,h),L=[],w=max(K.U,.056)/K.U,v=cl((h.face.ey-h.face.r*1.12-.012-K.lip)/.076,.45,1)/* the curl stays clear of the eyes */;for(const s of[-1,1]){const e=s>0?.004:0;L.push(half(K,s,[[.05,.004,.006,.0125],[.5*w,.003,.016,.022],[1.08*w,-.013,.021,.0185],[1.66*w,-.008+e,.029,.0145],[1.98*w,.03*v+e,.034,.012],[1.76*w,.06*v+e,.035,.0105],[1.47*w,.05*v+e,.033,.009],[1.5*w,.031*v+e,.031,.007]],5),half(K,s,[[.1,.014,.004,.008],[.55*w,.017,.01,.0125],[1.15*w,.003,.014,.006]]))}return{pieces:[whisk('handlebar',c,K,L,.005)],extras:[]}};
// a tent over the mouth: short in the middle, long at the sides, so that a smile still shows under it
BEARD.walrus=(c,h)=>{const K=barber(c,h),L=[],w=max(K.U,.052)/K.U;for(const s of[-1,1])for(const[u,d,r]of[[.17,.012,.0165],[.62,.03,.0195],[1.1,.058,.0195],[1.5,.07,.0145]])L.push(half(K,s,[[u*.5*w,.017-.004*u,.006,r*.8],[u*.92*w,.007-.009*u,.023,r],[u*1.06*w,-d*.62,.025,r*.9],[u*1.13*w+(s>0?.05:0),-d-.006,.014,.0065]],5));return{pieces:[whisk('walrus',c,K,L,.0045,{h:.01})],extras:[]}};
const chin=(K,list,n=4)=>list.map(q=>flow(q.map(([x,y,o,r])=>add(K.at(K.mx+x,y,o),r)),n));
BEARD.soul=(c,h)=>{const K=barber(c,h),t=K.my-.026,L=chin(K,[[[-.03,t+.002,.001,.0095],[-.025,t-.02,.011,.0145],[-.012,t-.05,.018,.0065]],[[.03,t+.004,.001,.0095],[.026,t-.018,.011,.0145],[.016,t-.054,.02,.0065]],[[0,t+.004,.002,.0105],[.001,t-.026,.017,.017],[.013,t-.078,.032,.0065]]],5);return{pieces:[whisk('soul',c,K,L,.004,{h:.0092})],extras:[]}};
BEARD.goatee=(c,h)=>{const K=barber(c,h),L=[],j=K.jaw;for(const s of[-1,1])L.push(half(K,s,[[.06,.004,.005,.011],[.5,.005,.01,.0165],[1.05,-.006,.009,.015],[1.34,-.032,.008,.0135],[1.2,K.my-K.lip-.03,.008,.0125],[.8,K.my-K.lip-.05,.006,.012]]));
 const z=K.F.front(K.mx,j+.02),tip=(x,y,dz,r)=>[K.mx+x,y,z-dz,r],hi=min(K.my-.034,j+.055);for(const[x,l,r,u]of[[-.056,.0,.0155,-.012],[-.03,.026,.0185,-.002],[.002,.054,.021,.008],[.034,.03,.0185,-.001],[.059,.004,.0155,-.012]])L.push(flow([add(K.at(K.mx+x*.86,hi+u,-.002),r*.8),tip(x*1.04,j+.01,.009,r),tip(x*.88,j-.016-l*.5,.017,r*.84),tip(x*.62+.01,j-.03-l,.024,.0068)],5));return{pieces:[whisk('goatee',c,K,L,.0045,{h:.0108})],extras:[]}};
/** Where a beard ends on the cheek: under the nose, down past the corner of the mouth, up again to the ear. */
const edge=(K,lift=0,end=.03)=>a=>{const A=abs(a),e=K.ear[1];return mix(mix(K.low-.001,K.my+.016+lift,st(.22,.6,A)),e+end,st(.75,1.5,A))};
const tash=(K,k=1)=>[-1,1].map(s=>half(K,s,[[.05,.002,.008,.012*k],[.45,.002,.018*k,.0185*k],[1,-.012,.018*k,.017*k],[1.4,-.036,.014*k,.008]]));
BEARD.short=(c,h)=>{const K=barber(c,h),L=tash(K,.8),e=edge(K,-.006),th=(a,y)=>.011+.007*st(K.my,K.jaw,y)+.0032*sin(a*21+sin(y*55)*1.2)*sin(y*105+a*5);return{pieces:[hairy('short',c,mass(K,L,{top:e,thick:th,bottom:K.jaw-.05,back:1.42,k:.008}),[-K.wide-.09,K.jaw-.09,K.z0,K.wide+.1,K.ear[1]+.07,.08],{h:.0125})],extras:[]}};
/** Thin at the sideburn, full at the jaw. */
const swell=(K,a0,a1)=>(a,y)=>(a0+a1*st(K.my+.03,K.jaw,y))*(.6+.4*st(K.ear[1]-.02,K.ear[1]-.085,y));
/** Many fat locks on a thin mass, the mouth cut free, the moustache on top of everything. */
function full(K,m,G,T,k,box,name,c,o){const big=strands(G,k,.012),ta=strands(T,.006),f=(x,y,z)=>{let d=smin(m(x,y,z),big(x,y,z),.016);if(z<-.05)d=smax(d,-K.win(x,y),.012);return smin(d,ta(x,y,z),.007)};return{pieces:[hairy(name,c,f,box,{keep:1.3,...o})],extras:[]}}
/** A full beard ends like the slime does: in three fat drips, the middle one longest and not quite in the middle. Seven locks lie side by side and run together in them. */
BEARD.full=(c,h)=>{const K=barber(c,h),e=edge(K,-.004,-.03),j=K.jaw,R=K.sc,G=[],P=(a,y,o,r)=>add(K.on(a,max(y,j+.026),o),r),z0=K.on(.03,j+.026,.004)[2],x1=K.sx+K.wide*.02+.006;
 for(const s of[-1,1]){const b=K.on(s*.86,j+.026,.012),q=(kx,y,dz,r)=>[mix(K.sx,b[0],kx),y,b[2]+dz,r],l=s>0?.012:0;
  G.push(flow([P(s*1.3,K.ear[1]-.05,-.006,.016*R),P(s*1.22,K.my+.002,-.002,.03*R),P(s*1.08,j+.03,-.001,.036*R),q(.96,j-.022+l,.012,.028*R),q(.86,j-.062+l,.0,.014)],4),
   flow([P(s*.9,K.my+.008,-.006,.02*R),P(s*.84,j+.036,.002,.036*R),q(.88,j-.012+l,-.002,.034*R),q(.8,j-.066+l,-.01,.0155)],4),
   flow([P(s*.52,K.my-.02,-.006,.016*R),P(s*.5,j+.032,.004,.032*R),[mix(x1,K.sx+s*.07*R,.95),j-.022,z0+.012,.035*R],[x1+s*.03*R,j-.072,z0+.004,.026*R],[x1+s*.012,j-.108,z0-.006,.014]],4))}
 G.push(flow([P(.02,K.my-.045,-.004,.018*R),P(.03,j+.03,.012,.036*R),[x1,j-.03,z0-.008,.04*R],[x1+.003,j-.085,z0-.01,.032*R],[x1+.012,j-.128,z0-.018,.0155]],4));
 return full(K,mass(K,[],{top:e,thick:swell(K,.013,.012),bottom:j-.01,back:1.42}),G,tash(K,1.05),.007,[min(-K.wide-.09,-.2),j-.18,K.z0-.02,max(K.wide+.1,.2),K.ear[1]+.06,.12],'full',c,{h:.0132})};
/** Down to the belt, with a will of its own: five long locks laid side by side, and the tip rolls up. */
BEARD.wizard=(c,h)=>{const K=barber(c,h),L=[],e=edge(K,-.004,-.03),j=K.jaw,R=K.sc,G=[],P=(a,y,o,r)=>add(K.on(a,max(y,j+.026),o),r),zf=K.on(0,j+.026,.0)[2],x0=K.mx;
 for(const s of[-1,1])L.push(half(K,s,[[.05,.004,.012,.014],[.55,.001,.026,.023],[1.12,-.024,.036,.022],[1.42,-.08,.044,.0175],[1.3,-.135,.046,.0115],[1.44,-.165,.052,.006]],4));
 // side by side: [angle on the jaw, sideways from the middle, where it ends, how its end turns]
 for(const[a,u,l,t]of[[-1.02,-2.1,.125,-.02],[-.52,-1.05,.215,-.022],[.54,1.05,.18,.024],[1.04,2.1,.1,.022]])G.push(flow([P(a*1.16,K.my+.012-.03*st(.9,.4,abs(a)),-.006,.017*R),P(a,j+.034,.0,.034*R),[x0+u*.036*R,j-.045,zf+.004+.008*abs(u),.032*R],[x0+u*.0265,j-.045-(l-.045)*.55,zf+.002+.005*abs(u),.026],[x0+u*.021,j-l+.012,zf-.004,.0165],[x0+u*.02+t,j-l-.012,zf-.014,.007]],5));
 G.push(flow([P(.02,K.my-.045,-.004,.018*R),P(.02,j+.03,.012,.036*R),[x0,j-.05,zf-.012,.036*R],[x0-.002,j-.14,zf-.012,.031],[x0+.002,j-.215,zf-.014,.025],[x0+.022,j-.272,zf-.018,.0205],[x0+.058,j-.29,zf-.022,.0165],[x0+.083,j-.267,zf-.026,.0135],[x0+.073,j-.24,zf-.028,.0105],[x0+.052,j-.246,zf-.03,.008]],5));
 return full(K,mass(K,[],{top:e,thick:swell(K,.012,.012),bottom:j-.01,back:1.4}),G,L,.007,[min(-K.wide-.09,-.2),j-.36,K.z0-.08,max(K.wide+.1,.22),K.ear[1]+.06,.12],'wizard',c,{h:.0136})};
/** Two proud brushes: from the ear down the cheek, fattest at the corner of the jaw, and all locks of a side end in one tip that turns up beside the mouth. Chin and lip are bare. */
BEARD.chops=(c,h)=>{const K=barber(c,h),L=[],e=K.ear[1]-.004,j=K.jaw,m=K.my,q=(s,a,y,o,r)=>add(K.on(s*a,max(y,j+.034),o),r);
 for(const s of[-1,1]){const l=s<0?.007:0;L.push(flow([q(s,1.43,e+.026,-.005,.0125),q(s,1.42,mix(e,m,.45),.002,.0245),q(s,1.32,m-.012,.008,.033),q(s,1.1,j+.036,.012,.034),q(s,.86,mix(j+.034,m,.4),.018,.0235),q(s,.66,m+.012+l,.03,.0085)],5),
  flow([q(s,1.36,e+.032,-.005,.012),q(s,1.27,mix(e,m,.45),.003,.0235),q(s,1.12,m+.014,.012,.0295),q(s,.9,m-.002,.02,.0235),q(s,.63,m+.026+l,.036,.0085)],5),
  flow([q(s,1.29,e+.02,-.006,.0105),q(s,1.12,mix(e,m,.42),.0,.0205),q(s,.95,m+.042,.01,.0215),q(s,.8,m+.03,.022,.017),q(s,.61,m+.04+l,.04,.0075)],5))}
 const lk=strands(L,.008),f=(x,y,z)=>{const d=lk(x,y,z);return d>.05?d:smin(d,smax(K.f(x,y,z)-.019,d-.02,.012),.012)};// between the locks no hole: a cushion on the skin
 return{pieces:[hairy('chops',c,f,around(L,.03),{h:.0125,keep:1.2})],extras:[]}};
