// Everything a toy stands on, and the hands of the animals that need their own. By Sam, the shoemaker. Plain numbers only (runs in the worker).
// SHOES[id](c) -> {pieces,extras,f,shaft}. SHOES.none = bare feet of a person, SHOES['none_'+race] = the animal's own feet. HAND[race](c) = the same thing hands() of body.js gives, for frog, duck and croc.
// A shoe is modelled once, in its own space: u = outward, v = up, w = backward (the toe is at minus w), middle of the ankle at 0; s = -1 left foot, 1 right foot. The toes point 7 degrees outward.
import {sqrt,abs,min,max,sin,cos,PI,TAU,cl,st,mix,bell,smin,smax,el,cap,box,atan2,hypot,slope,reduce} from './core.js';import {FAB,tube,orb,dollopLine} from './sew.js';import {hands,B} from './body.js';
const mixHex=(a,b,t)=>{let r=0;for(const s of[16,8,0])r|=Math.round(mix(a>>s&255,b>>s&255,t))<<s;return r},light=(h,t)=>mixHex(h,0xfff4e2,t),dark=(h,t)=>mixHex(h,0x1c1226,t);
export const lum=h=>((h>>16&255)*.3+(h>>8&255)*.59+(h&255)*.11)/255;
/** Finishes on top of FAB (kinds of cloth: sheet.js). */
export const SHEEN={felt:FAB.fleece,twill:FAB.denim,velvet:FAB.fleece,metal:[.24,.1,0,0],...FAB,patent:[.16,.08,0,0],wet:[.22,.04,0,0],cork:[.9,.25,11,.9]};SHEEN.suede=SHEEN.felt;SHEEN.brass=FAB.gold||SHEEN.metal;
/** How high each shoe reaches up the leg, in metres. Trousers go into the tall ones. */
export const SHAFT={sneakers:.15,hightops:.205,boots:.205,wellies:.222,slippers:.1,sandals:.2,smart:.11,none:.1};
export const TALL={hightops:1,boots:1,wellies:1};
/** The colour of a bare leg and of a bare foot. */
export const legC=c=>{const r=c.look?.race||'human';return r==='human'?c.skin:r==='panda'?c.coat2:r==='duck'?c.coat2:c.coat};
export const footC=c=>{const r=c.look?.race||'human';return r==='human'?c.skin:r==='fox'?mixHex(c.coat,0x20100c,(c.coat>>16)*.3+(c.coat>>8&255)*.59+(c.coat&255)*.11<110?.4:.8):r==='panda'||r==='duck'||c.look?.marks==='socks'?c.coat2:c.coat};
export const hide=c=>{const r=c.look?.race||'human';return r==='human'?FAB.skin:r==='frog'||r==='croc'?FAB.vinyl:r==='duck'?FAB.vinyl:FAB.flock};

// ---------- small tools for sewing (also used by bottoms.js)
/** Walk a point onto a shape, off metres above it: [x,y,z,nx,ny,nz]. */
export function seat(f,x,y,z,off=0){let g;for(let i=0;i<9;i++){g=slope(f,x,y,z,.003);const l=max(g[0]*g[0]+g[1]*g[1]+g[2]*g[2],.2),d=cl(g[3]-off,-.04,.04)/l;x-=g[0]*d;y-=g[1]*d;z-=g[2]*d}const n=1/(hypot(g[0],g[1],g[2])||1);return[x,y,z,g[0]*n,g[1]*n,g[2]*n]}
/** Fly from a point along a direction until the shape is there. */
export function hit(f,x,y,z,dx,dy,dz,off=0){const l=1/hypot(dx,dy,dz);dx*=l;dy*=l;dz*=l;for(let i=0;i<90;i++){const d=f(x,y,z);if(d<.0008)break;const q=max(.0008,d*.7);x+=dx*q;y+=dy*q;z+=dz*q}return seat(f,x,y,z,off)}
export function join(gs){const P=[],N=[],I=[],C=[];for(const g of gs){const o=P.length/3;for(const v of g.P)P.push(v);for(const v of g.N)N.push(v);for(const i of g.I)I.push(i+o);if(g.C)for(const v of g.C)C.push(v)}return C.length?{P,N,I,C}:{P,N,I}}
export const NONE={P:[],N:[],I:[]};
/** Thread and thin seams: only on the finest level. */
export const near=fn=>{let g;return li=>li?NONE:g||(g=fn())};
export const once=fn=>{const g=[];return li=>g[li]||(g[li]=li?simpler(g[0]||(g[0]=fn()),[1,.36,.13][li]):fn())};
/** The same small thing with a share of its triangles, for the middle and the far distance. Colours keep their edges. */
export function simpler(g,share){const n=g.I.length/3,id=new Map(),col=[],R=[];if(n<14)return g;for(let t=0;t<n;t++){const i=g.I[t*3]*3,k=g.C?g.C[i]+'|'+g.C[i+1]+'|'+g.C[i+2]:'';let r=id.get(k);if(r===undefined){id.set(k,r=col.length);col.push(g.C?g.C.slice(i,i+3):0)}R.push(r)}
 // points on the same spot are one point, or the skin would open there
 const at=new Map(),to=[],P=[];for(let i=0;i<g.P.length/3;i++){const k=[0,1,2].map(e=>Math.round(g.P[i*3+e]*2e4)).join();let j=at.get(k);if(j===undefined){at.set(k,j=P.length/3);P.push(g.P[i*3],g.P[i*3+1],g.P[i*3+2])}to.push(j)}
 const I=[],S=[];for(let t=0;t<n;t++){const[a,b,c]=[0,1,2].map(j=>to[g.I[t*3+j]]);if(a!==b&&b!==c&&a!==c){I.push(a,b,c);S.push(R[t])}}const m=reduce({P:new Float64Array(P),I:new Uint32Array(I),R:S},max(8,n*share),undefined,.9),o={P:[],N:[],I:[]};if(g.C)o.C=[];
 const N=new Float64Array(m.P.length),v=new Map();for(let t=0;t<m.I.length;t+=3){const[a,b,c]=[m.I[t]*3,m.I[t+1]*3,m.I[t+2]*3],e=[0,1,2].map(q=>m.P[b+q]-m.P[a+q]),h=[0,1,2].map(q=>m.P[c+q]-m.P[a+q]),k=[e[1]*h[2]-e[2]*h[1],e[2]*h[0]-e[0]*h[2],e[0]*h[1]-e[1]*h[0]];for(const q of[a,b,c])for(let j=0;j<3;j++)N[q+j]+=k[j]}
 for(let t=0;t<m.I.length;t++){const i=m.I[t],r=m.R[t/3|0],k=i*64+r;let j=v.get(k);if(j===undefined){v.set(k,j=o.P.length/3);const l=1/(hypot(N[i*3],N[i*3+1],N[i*3+2])||1);o.P.push(m.P[i*3],m.P[i*3+1],m.P[i*3+2]);o.N.push(N[i*3]*l,N[i*3+1]*l,N[i*3+2]*l);if(o.C)o.C.push(...col[r])}o.I.push(j)}return o}
/** A line through a few points, n steps, soft corners. */
export const curve=(q,n)=>{const o=[],m=q.length-1;for(let i=0;i<=n;i++){const t=i/n*m,k=min(m-1,t|0),u=t-k,a=q[max(0,k-1)],b=q[k],c=q[k+1],d=q[min(m,k+2)];o.push([0,1,2].map(e=>.5*(2*b[e]+(c[e]-a[e])*u+(2*a[e]-5*b[e]+4*c[e]-d[e])*u*u+(3*b[e]-a[e]-3*c[e]+d[e])*u*u*u)))}return o};
/** A cord that lies on the cloth. */
export const cord=(f,q,r,{n=12,k=4,off=0,flat=1}={})=>tube(curve(q,n).map(p=>seat(f,p[0],p[1],p[2],off)),r,k,flat);
/** Stitches: short threads along a line. */
export const stitches=(f,q,{len=.013,gap=.009,r=.0026,n=40}={})=>{const L=curve(q,n).map(p=>seat(f,p[0],p[1],p[2],.0006)),g=[];let run=0,on=null;for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],d=hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);if(!on)on=a;run+=d;if(run>=len){g.push(tube([on,b],r,3));on=null;run=-gap}else if(run<0)on=b}return join(g)};
const fix=g=>{const{P,N,I}=g;let s=0;for(let t=0;t<min(I.length,60);t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,e=[0,1,2].map(i=>P[b+i]-P[a+i]),h=[0,1,2].map(i=>P[c+i]-P[a+i]);s+=(e[1]*h[2]-e[2]*h[1])*N[a]+(e[2]*h[0]-e[0]*h[2])*N[a+1]+(e[0]*h[1]-e[1]*h[0])*N[a+2]}if(s<0)for(let i=0;i<I.length;i+=3){const x=I[i];I[i]=I[i+1];I[i+1]=x}return g};
/** A patch of felt on any side of a shape: line [[right,up],…] around p, seen along d. th = thickness. */
export function sewn(line,f,p,d,th=.005,rot=0){const l=1/hypot(...d),nx=-d[0]*l,ny=-d[1]*l,nz=-d[2]*l;let rx=nz,rz=-nx;const m=1/(hypot(rx,rz)||1);rx*=m;rz*=m;const ux=ny*rz,uy=nz*rx-nx*rz,uz=-ny*rx,c=cos(rot),s=sin(rot),P=[],N=[],I=[],n=line.length,at=(a,b,h)=>{const q=a*c-b*s,v=a*s+b*c,e=hit(f,p[0]+rx*q+ux*v+nx*.05,p[1]+uy*v+ny*.05,p[2]+rz*q+uz*v+nz*.05,-nx,-ny,-nz,h);P.push(e[0],e[1],e[2]);N.push(e[3],e[4],e[5])};at(0,0,th);for(const[k,h]of[[.5,th],[.9,th],[1,th*.5],[1.02,-.002]])for(const q of line)at(q[0]*k,q[1]*k,h);for(let j=0;j<n;j++){const b=(j+1)%n;I.push(0,1+j,1+b);for(let r=0;r<3;r++){const o=1+r*n,q=o+n;I.push(o+j,q+j,o+b,o+b,q+j,q+b)}}return fix({P,N,I})}
/** Round button at a seat. */
export const button=(p,r,h=.006,k=10)=>tube([[p[0]-p[3]*.004,p[1]-p[4]*.004,p[2]-p[5]*.004],[p[0]+p[3]*h,p[1]+p[4]*h,p[2]+p[5]*h]],[r,r*.86],k);
/** A buckle: a square ring lying at a seat, a wide and b high, and its pin. */
export const buckle=(p,a,b,r,up=[0,1,0])=>{const n=[p[3],p[4],p[5]];let t=[up[1]*n[2]-up[2]*n[1],up[2]*n[0]-up[0]*n[2],up[0]*n[1]-up[1]*n[0]];let l=1/hypot(...t);t=t.map(v=>v*l);const v=[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]],at=(x,y,h=0)=>[0,1,2].map(i=>p[i]+t[i]*x+v[i]*y+n[i]*h),q=[];for(const[x,y]of[[-1,.72],[-1,-.72],[-.8,-1],[.8,-1],[1,-.72],[1,.72],[.8,1],[-.8,1],[-1,.72],[-1,.4]])q.push(at(x*a,y*b));return join([tube(q,r,5),tube([at(-a,0,.001),at(a*.75,0,r*.9)],r*.75,4)])};
export const oval=(a,b,n=12)=>Array.from({length:n},(_,i)=>[sin(i/n*TAU)*a,cos(i/n*TAU)*b]);
export const slab=(a,b,r=.4,n=16)=>oval(1,1,n).map(([x,y])=>{const k=(abs(x)**4+abs(y)**4)**-.25;return[x*mix(1,k,1-r)*a,y*mix(1,k,1-r)*b]});

// ---------- the last
const CT=cos(.13),SN=sin(.13),into=(K,F)=>(x,y,z)=>{const X=abs(x)-.118,Z=z-.012;return F((X*CT+Z*SN)/K,y/K,(Z*CT-X*SN)/K,x<0?-1:1)},shape=(K,F)=>{const g=into(K,F);return(x,y,z)=>g(x,y,z)*K},out=(K,s,u,v,w)=>[s*((u*CT-w*SN)*K+.118),v*K,(u*SN+w*CT)*K+.012],dir=(s,u,v,w)=>[s*(u*CT-w*SN),v,u*SN+w*CT];
const c2=(x,y,ax,ay,bx,by,ra,rb)=>{bx-=ax;by-=ay;x-=ax;y-=ay;const t=cl((x*bx+y*by)/(bx*bx+by*by));x-=bx*t;y-=by*t;return sqrt(x*x+y*y)-ra-(rb-ra)*t};
const ring=(u,v,w,cv,cw,R,r,tilt=0)=>sqrt((sqrt(u*u+(w-cw)*(w-cw))-R)**2+(v-cv-tilt*(w-cw))**2)-r;
/** Outline of a foot from above: heel, waist, ball; the tip leans to the big toe. */
const plan=(u,w,b=.076)=>smin(smin(c2(u,w,0,.026,.002,-.03,.058,.053),c2(u,w,.002,-.03,.01,-.09,.053,b),.04),c2(u,w,.006,-.09,-.004,-.118,b,.055),.02);
/** Sole of two rolls of clay with a wavy edge, thick under heel and toe. */
const waves=(u,v,w,o,n=7,h=.024,wide=.012,arch=.013)=>{const a=atan2(u-.004,-(w+.04)),q=sin(a*n),p=sin(a*(n-2)+1.3);const d=smin(smax(o-wide-.0035*q,abs(v-h*.5)-h*.5,.0125),smax(o-wide+.004-.0035*q,abs(v-h*1.5-.0032*p)-h*.5,.0115),.006);return arch?smax(d,arch*bell(w+.018,.035)-v,.01):d};
const BOX=[-.27,-.02,-.27,.27,.24,.17],bx=(y=.24,z=-.27)=>[-.27,-.02,z,.27,y,.17],shoe=(name,K,F,p)=>({name,f:shape(K,F),b:bx(),h:.0118,e:.0035,keep:1.05,...p});
/** Lace rows over the instep: [[v,w,half width],…]. */
const rows=(K,f,list,r,c,s=SHEEN.canvas)=>({g:once(()=>{const g=[];for(const s of[-1,1])for(const[w,h,tw=0]of list){const P=[];for(let j=0;j<=6;j++){const u=(j/3-1)*h,p=out(K,s,u+.002,.22,w+tw*(j/3-1)),e=hit(f,...p,0,-1,.12,r*.35);P.push(e)}g.push(tube(P,r,5))}return join(g)}),c,s,small:1});
const both=fn=>once(()=>join([-1,1].flatMap(s=>fn(s))));

export const SHOES={
 /** The everyday shoe: two waves of sole, a lighter toe, three fat laces, a tongue that is one. The left bow has come undone. */
 sneakers(c){const K=1.13,m=c.shoeColor,pale=lum(m)>.72,toe=pale?mixHex(m,0xe8a860,.35):light(m,.2),sole=pale?0xe2cba6:0xfbeacb,pink=0xf2687a;
  const tongue=(u,v,w)=>{const t=smin(cap(u*.62,v,w,0,.095,-.056,0,.146,-.066,.025,.027),cap(u*.6,v,w,0,.146,-.066,0,.165,-.092,.027,.024),.01);return t+.004*bell(u,.006)},
   up=(u,v,w)=>{let d=smin(el(u,v,w,.005,.05,-.098,.078,.053,.076),cap(u,v,w,.002,.062,-.03,0,.115,.012,.062,.054),.045);d=smin(d,cap(u,v,w,0,.06,.03,0,.115,.026,.057,.05),.02);d=smin(d,ring(u,v,w,.13,.014,.05,.017,-.14),.014);d=smin(d,el(u,v,w,0,.128,.084,.02,.032,.013),.01);
    // toe and heel are second layers with an edge
    d-=.0055*st(-.004,.004,.072-hypot(u*.95,(w+.165)*1.02))+.005*st(-.004,.004,min(w-.036,.112-v));return smax(d,-cap(u,v,w,0,.125,.014,0,.3,.014,.042,.046),.008)},
   F=(u,v,w)=>min(smin(up(u,v,w),waves(u,v,w,plan(u,w)),.004),tongue(u,v,w));
  const T=into(K,(u,v,w)=>w<-.03?up(u,v,w)-tongue(u,v,w):-1),S=into(K,(u,v,w)=>up(u,v,w)-waves(u,v,w,plan(u,w))),toeM=into(K,(u,v,w)=>.072-hypot(u*.95,(w+.165)*1.02)),heelM=into(K,(u,v,w)=>min(w-.036,.112-v));
  const p=shoe('sneakers',K,F,{c:m,s:SHEEN.canvas,paint:[{m:toeM,c:toe,s:SHEEN.suede},{m:heelM,c:dark(m,.24),s:SHEEN.suede},{m:S,c:sole,s:SHEEN.rubber},{m:T,c:pink,s:SHEEN.suede}]}),lace=pale?0xff8a5c:0xfffaf0;
  const bow=both(s=>{const o=(q,n=11)=>tube(curve(q.map(p=>out(K,s,...p)),n),.0082,6),k=[0,.108,-.092];return[o([k,[.026,.124,-.094],[.058,.124,-.1],[.064,.1,-.108],[.03,.1,-.103],k]),s>0?o([k,[-.026,.124,-.094],[-.058,.124,-.1],[-.064,.1,-.108],[-.03,.1,-.103],k]):o([k,[-.03,.112,-.112],[-.066,.078,-.13],[-.1,.02,-.145],[-.098,.009,-.185],[-.06,.008,-.205]],12),o([k,[.014,.103,-.118],[.022,.092,-.145]],5),tube([out(K,s,-.007,.11,-.093),out(K,s,.007,.11,-.093)],.0125,7)]});
  return{pieces:[p],extras:[rows(K,shape(K,up),[[-.112,.034,.004],[-.094,.037,-.004]],.0088,lace),{g:bow,c:lace,s:SHEEN.canvas,small:1}],f:p.f,shaft:SHAFT.sneakers}},
 /** Gumboots for the gym: two straps with fat buckles, a loop to pull, the Dollop on the ankle. */
 hightops(c){const K=1.13,m=c.shoeColor,strap=lum(m)>.5?dark(m,.34):light(m,.42),sole=dark(m,.42);
  const up=(u,v,w)=>{let d=smin(el(u,v,w,.005,.054,-.092,.079,.057,.08),cap(u,v,w,.002,.07,-.012,0,.165,.012,.064,.06),.06);d=smin(d,cap(u,v,w,0,.06,.028,0,.16,.02,.059,.057),.02);d+=.004*bell(v-.118-.35*w,.012)*st(-.02,-.06,w);d=smin(d,ring(u,v,w,.176,.014,.052,.019,-.1),.012);return smax(d,-cap(u,v,w,0,.17,.014,0,.3,.014,.047,.05),.008)},
   s1=(u,v,w)=>.0165-abs(v-.146-.12*w),s2=(u,v,w)=>min(.02-abs(w+.106+.1*u),v-.05),band=(u,v,w)=>max(s1(u,v,w),s2(u,v,w)),
   F=(u,v,w)=>smin(up(u,v,w)-.0095*st(-.0025,.0025,band(u,v,w)),waves(u,v,w,plan(u,w),7,.028,.013,.015),.004);
  const p=shoe('hightops',K,F,{c:m,s:SHEEN.leather,paint:[{m:into(K,band),c:strap,s:SHEEN.leather},{m:into(K,(u,v,w)=>up(u,v,w)-waves(u,v,w,plan(u,w),7,.028,.013,.015)),c:sole,s:SHEEN.rubber}]});
  return{pieces:[p],extras:[{g:both(s=>[buckle(hit(p.f,...out(K,s,.14,.158,-.1),...dir(s,-1,-.02,.62),.0075),.023,.0255,.0072),buckle(hit(p.f,...out(K,s,.022,.24,-.108),...dir(s,0,-1,0),.0065),.026,.029,.0075,dir(s,.1,0,1))]),c:c.team,s:SHEEN.gloss},
   {g:both(s=>[tube(curve([[0,.168,.082],[0,.195,.1],[0,.187,.122],[0,.15,.12],[0,.128,.088]].map(q=>out(K,s,...q)),9),.0085,5)]),c:0xfff0d6,s:SHEEN.canvas,small:1},
   {g:both(s=>[button(hit(p.f,...out(K,s,.16,.105,.012),...dir(s,-1,0,0)),.031,.007,16)]),c:0xfff0d6,s:SHEEN.vinyl},{g:both(s=>{const q=hit(p.f,...out(K,s,.16,.105,.012),...dir(s,-1,0,0),.0068),e=(x,y,z)=>(x-q[0])*q[3]+(y-q[1])*q[4]+(z-q[2])*q[5];return[sewn(dollopLine(.022,30),e,[q[0],q[1],q[2]],[-q[3],-q[4],-q[5]],.0035)]}),c:c.team,s:SHEEN.vinyl,small:1}],f:p.f,shaft:SHAFT.hightops}},
 /** Stompers: a sole like a tractor, wool over the edge, and a plaster on the toe that lost against the door. */
 boots(c){const K=1.15,m=c.shoeColor,wool=0xf4e6cc,sole=dark(m,.62);
  const tread=(u,v,w)=>{const o=plan(u,w,.078),a=atan2(u-.004,-(w+.04)),l=st(-.35,.35,sin(a*13)),d=smax(o-.01-.007*l*st(.034,.026,v),abs(v-.023)-.025,.009);return smax(smin(d,smax(o-.013,abs(v-.05)-.0075,.007),.003),.017*st(-.05,-.036,w)*st(.022,.008,w)-v,.006)},
   up=(u,v,w)=>{let d=smin(el(u,v,w,.004,.068,-.092,.078,.06,.082),cap(u,v,w,.002,.08,-.01,0,.17,.012,.064,.062),.055);d=smin(d,cap(u,v,w,0,.07,.028,0,.16,.02,.06,.058),.02);d-=.0055*st(-.004,.004,min(w-.03,.128-v))+.004*st(-.003,.003,.078-hypot(u*.9,w+.17,(v-.05)*.6));return d+.004*bell(v-.125-.3*w,.01)*st(.03,-.05,w)+.003*bell(v-.148-.25*w,.01)*st(.03,-.05,w)},
   cuff=(u,v,w)=>{const a=atan2(u,-w);return ring(u,v,w,.178+.003*sin(a*3),-.001,.0635,.0235+.003*sin(a*8+v*40),-.06)},
   F=(u,v,w)=>smin(min(smin(up(u,v,w),tread(u,v,w),.004),1),cuff(u,v,w),.004);
  const p=shoe('boots',K,F,{c:m,s:SHEEN.leather,paint:[{m:into(K,(u,v,w)=>min(w-.03,.128-v)),c:dark(m,.25),s:SHEEN.leather},{m:into(K,(u,v,w)=>up(u,v,w)-tread(u,v,w)),c:sole,s:SHEEN.rubber},{m:into(K,(u,v,w)=>min(up(u,v,w),9)-cuff(u,v,w)),c:wool,s:SHEEN.wool}]});
  const pl=(r,a,b,h)=>()=>{const q=hit(p.f,...out(K,-1,.012,.26,-.152),0,-1,.05);return sewn(slab(a,b,.22,20),p.f,q,[0,-1,.42],h,r)};
  return{pieces:[p],extras:[rows(K,shape(K,up),[[-.116,.03,.005],[-.101,.033,-.005],[-.086,.034,.005]],.0078,light(m,.62)),{g:once(pl(.72,.052,.019,.0045)),c:0xf3a27c,s:SHEEN.canvas,small:1},{g:once(pl(-.72,.052,.019,.0085)),c:0xffb592,s:SHEEN.canvas,small:1},{g:once(pl(-.72,.0165,.0165,.0115)),c:0xfff3e2,s:SHEEN.fleece,small:1}],f:p.f,shaft:SHAFT.boots}},
 /** Wellies that are full to the brim. Somebody lives in the right one. */
 wellies(c){const K=1.13,m=c.shoeColor,rim=light(m,.45),sole=dark(m,.45);
  const base=(u,v,w)=>{const o=plan(u,w,.077),a=atan2(u-.004,-(w+.04));return smax(smax(o-.011-.0028*sin(a*24)*st(.036,.02,v),abs(v-.021)-.023,.008),.013*st(-.05,-.036,w)*st(.022,.008,w)-v,.006)},
   up=(u,v,w)=>{let d=smin(el(u,v,w,.005,.058,-.09,.078,.056,.081),cap(u,v,w,.002,.07,-.004,0,.175,.008,.064,.072),.05);d+=.0035*bell(v-.112-.3*w,.011)*st(.03,-.05,w);return d-.005*st(-.003,.003,min(.026-hypot((u-.064)*.0,v-.066,w-.02),u))},
   lip=(u,v,w)=>ring(u,v,w,.184,.008,.072,.0135,-.05),F=(u,v,w)=>smin(smax(smin(up(u,v,w),base(u,v,w),.004),v-.186,.01),lip(u,v,w),.004);
  const p=shoe('wellies',K,F,{c:m,s:SHEEN.wet,paint:[{m:into(K,(u,v,w)=>up(u,v,w)-base(u,v,w)),c:sole,s:SHEEN.rubber},{m:into(K,(u,v,w)=>smax(up(u,v,w),v-.186,.01)-lip(u,v,w)),c:rim,s:SHEEN.wet}]});
  const water={name:'water',f:shape(K,(u,v,w,s)=>{const a=atan2(u,-w);let d=el(u,v,w,0,.188+.004*sin(a*3+s),.008,.076,.019,.076);const run=(a0,l,r)=>{const R=.0835,x=sin(a0)*R,z=-cos(a0)*R+.008;return smin(cap(u,v,w,x*.86,.198,z*.86,x,.18,z,r*1.1,r),cap(u,v,w,x,.18,z,x*.985,.18-l,z*.985,r*.8,r*1.15),.012)};return smin(d,s>0?run(-.5,.055,.011):smin(run(.75,.075,.012),run(-.2,.035,.01),.01),.012)}),b:[-.26,.09,-.12,.26,.27,.14],h:.0135,c:0x46b4ee,s:SHEEN.gloss,e:.003,keep:.8};
  const X=1.0,fish={name:'fish',f:shape(K,(u,v,w,s)=>{if(s<0)return .2;let d=smin(cap(u,v,w,.07,.165,-.04,.108,.212,-.052,.026,.013),cap(u,v,w,.108,.212,-.052,.122,.226,-.056,.013,.014),.01);const U=u*.94+.34*w*-1,W=(u*.34+w*.94),L=(q,x,y)=>{const X=(u-.124)*cos(q)-(v-.228)*sin(q),Y=(u-.124)*sin(q)+(v-.228)*cos(q);return el(X,Y,w+.056+(u-.124)*.3,0,y,0,x,y*1.12,.0155)};d=smin(d,smin(L(.02,.025,.042),L(1.32,.023,.036),.006),.012);return d-.0016*sin((v+u*.6)*300)*st(.235,.26,v)}),b:[.14,.14,-.16,.39,.4,.06],h:.0115,c:0xff8a2a,s:SHEEN.wet,e:.003,keep:1,paint:[{m:into(K,(u,v,w,s)=>hypot(u-.105,v-.2,w+.052)-.05),c:0xffd25a,s:SHEEN.wet}]};
  return{pieces:[p,water,fish],extras:[{g:both(s=>[tube(curve([[.074,.186,.03],[.094,.18,.03],[.098,.14,.03],[.078,.128,.03]].map(q=>out(K,s,...q)),7),.0075,5)]),c:rim,s:SHEEN.wet,small:1}],f:p.f,shaft:SHAFT.wellies}},
 /** Two rabbits, both tired of being stepped on. */
 slippers(c){const K=1.16,m=c.shoeColor,inner=lum(m)>.62&&(m>>16&255)>235?0xff9fb2:0xffc0cc,skin=footC(c);
  const ear=(u,v,w,s)=>{const F=(x,y,z,X,Y,Z,r0,r1)=>cap((u-x)*.72+x,v,(w-z)*1.5+z,x,y,z,X*.72+x*.28,Y,Z,r0,r1);const a=smin(cap(u,v,w,.03,.09,-.075,.046,.158,-.062,.0195,.024),cap(u,v,w,.046,.158,-.062,s>0?.05:.078,s>0?.205:.17,s>0?-.056:-.088,.024,s>0?.016:.0175),.008),b=smin(cap(u,v,w,-.03,.09,-.075,-.042,.158,-.062,.0195,.024),cap(u,v,w,-.042,.158,-.062,s>0?-.078:-.05,s>0?.166:.207,s>0?-.09:-.056,.024,s>0?.0175:.016),.008);return min(a,b)},
   fur=(u,v,w,s)=>{let d=smin(el(u,v,w,.002,.052,-.088,.082,.058,.092),el(u,v,w,0,.042,.012,.066,.05,.08),.05);d=smin(d,ring(u,v,w,.085,.016,.052,.02,-.12),.02);d=smin(d,smin(el(u,v,w,-.019,.047,-.17,.025,.021,.02),el(u,v,w,.021,.047,-.17,.025,.021,.02),.004),.008);d=smin(d,el(u,v,w,0,.056,.098,.03,.03,.027),.008);d=smin(d,ear(u,v,w,s),.012);return smax(d,.004-v,.012)},
   leg=(u,v,w)=>cap(u,v,w,0,.06,.004,0,.17,-.002,.05,.05),F=(u,v,w,s)=>min(fur(u,v,w,s),smax(leg(u,v,w),v-.178,.006));
  const p=shoe('slippers',K,F,{h:.0125,c:m,s:SHEEN.wool,b:bx(.27),paint:[{m:into(K,(u,v,w,s)=>min(v<.1?-1:(ear(u,v,w,s)<.004?1:-1)*.01,.0135-hypot(abs(u)-.041,(v-.158)*.32),-.062+.35*(v-.15)-w+.002)),c:inner,s:SHEEN.fleece},{m:into(K,(u,v,w)=>min(.03-abs(hypot(u,v-.052)-.0),-w-.168)),c:light(m,.7),s:SHEEN.fleece},{m:into(K,(u,v,w,s)=>fur(u,v,w,s)-leg(u,v,w)),c:skin,s:hide(c)}]});
  const lay=(s,u,v)=>hit(p.f,...out(K,s,u,v,-.3),...dir(s,0,0,1));
  return{pieces:[p],extras:[{g:both(s=>[-1,1].map(e=>{const q=lay(s,e*.036,.077+(e*s>0?.002:0));return orb(q,.0135*(e*s>0?1.18:1),[q[3],q[4],q[5]],[[1.8,0x1d1418]],9)})),s:SHEEN.gloss},{g:both(s=>{const q=lay(s,.001,.062);return[orb(q,.0105,[q[3],q[4],q[5]],[[1.8,0xff6f8a]],8,[1.35,.85,1])]}),s:SHEEN.gloss},
   {g:both(s=>[-1,1].map(e=>tube([[.016,.0925],[.035,.101],[.051,.105]].map(([u,v])=>{const q=lay(s,e*u,v);return[0,1,2].map(i=>q[i]+q[i+3]*.0085)}),.0068,5))),c:dark(m,.6),s:SHEEN.canvas,small:1}],f:p.f,shaft:SHAFT.slippers}},
 /** Socks in sandals, worn with pride. The big toe wanted to see the world. */
 sandals(c){const K=1.13,m=c.shoeColor,sock=0xf3ecdd,band=lum(m)>.5?0x3f7fd0:0xf0b23a,skin=footC(c);
  const toe=(u,v,w)=>el(u,v,w,-.03,.062,-.158,.024,.023,.028),
   so=(u,v,w)=>{const a=atan2(u,-w);let d=smin(el(u,v,w,.002,.058,-.085,.066,.04,.08),cap(u,v,w,0,.075,.0,0,.16,.004,.054,.053),.05);d=smin(d,el(u,v,w,0,.062,.032,.052,.04,.048),.02);const p=(v-.115)*PI/.026+.5*sin(a*2+.6);d-=.006*st(.09,.115,v)*st(.178,.165,v)*(sqrt(sin(p)**2+.05)-.4);d=smin(d,ring(u,v,w,.17,.004,.05,.0145),.006);return smin(d,ring(u,v,w-.0,.0,0,9,.0),.001)},
   sole=(u,v,w)=>{const o=plan(u,w,.074);return smin(smax(o-.013,abs(v-.0125)-.0135,.009),smax(o-.0095-.002*sin(atan2(u,-(w+.04))*8),abs(v-.0315)-.0085,.007),.002)},
   b1=(u,v,w)=>.0205-abs(w+.112+.12*u),b2=(u,v,w)=>min(.0185-abs(w+.058-.1*u),.128-v),b3=(u,v,w)=>min(.0135-abs(v-.082-.1*w),w+.03),bd=(u,v,w)=>max(b1(u,v,w),b2(u,v,w),b3(u,v,w)),
   F=(u,v,w,s)=>{let d=so(u,v,w)-.0095*st(-.003,.003,bd(u,v,w));d=smin(d,sole(u,v,w),.003);return s<0?smin(d,toe(u,v,w),.003):d};
  const p=shoe('sandals',K,F,{h:.0125,c:sock,s:SHEEN.rib,paint:[{m:into(K,(u,v,w)=>.0155-abs(v-.17)),c:band,s:SHEEN.rib},{m:into(K,bd),c:m,s:SHEEN.leather},{m:into(K,(u,v,w)=>min(.019-abs(v-.0125),so(u,v,w)-sole(u,v,w))),c:0x4a3328,s:SHEEN.rubber},{m:into(K,(u,v,w)=>min(v-.0225,so(u,v,w)-sole(u,v,w))),c:0xd9a566,s:SHEEN.cork},{m:into(K,(u,v,w,s)=>s<0?min(so(u,v,w)-.001,.004-toe(u,v,w),v-.034):-1),c:skin,s:hide(c)}]});
  return{pieces:[p],extras:[{g:both(s=>[buckle(hit(p.f,...out(K,s,.05,.2,-.106),...dir(s,-.45,-1,0),.003),.0165,.0225,.0052,dir(s,.1,0,1)),buckle(hit(p.f,...out(K,s,.062,.13,-.062),...dir(s,-1,-.6,0),.003),.0165,.0225,.0052,dir(s,.1,.2,1))]),c:0xf0c35a,s:SHEEN.brass},{g:once(()=>{const f=p.f,q=[];for(let i=0;i<=12;i++){const a=i/12*TAU,e=hit(f,...out(K,-1,-.03+sin(a)*.026,.064+cos(a)*.025,-.3),...dir(-1,0,0,1),.001);q.push(e)}return tube(q,.0042,4)}),c:dark(sock,.18),s:SHEEN.wool}],f:p.f,shaft:SHAFT.sandals}},
 /** Shoes for the bank. The price is still on. */
 smart(c){const K=1.12,m=mixHex(c.shoeColor,0x1a1014,.22),sock=lum(m)<.2?0x5b4a78:dark(m,.6);
  const pl=(u,w)=>smin(smin(c2(u,w,0,.028,.002,-.03,.054,.049),c2(u,w,.002,-.03,.008,-.085,.049,.068),.04),c2(u,w,.006,-.085,-.004,-.148,.066,.042),.02),
   base=(u,v,w)=>{const o=pl(u,w);return smin(smax(o-.0095,abs(v-.0265)-.0095,.007),smax(smax(o-.004,abs(v-.014)-.0145,.006),.008*st(.012,-.004,w)*st(-.075,-.055,w)*1.6-v,.005),.003)},
   cut=(u,v,w)=>v-.095-.35*max(0,w-.01)-.12*st(-.03,-.07,w)*.4,
   up=(u,v,w)=>{let d=smin(smin(el(u,v,w,.004,.045,-.1,.068,.043,.086),el(u,v,w,-.001,.04,-.142,.044,.034,.046),.03),cap(u,v,w,.002,.055,-.03,0,.1,.006,.057,.054),.045);d=smin(d,cap(u,v,w,0,.05,.03,0,.1,.026,.053,.049),.02);d=smax(d,cut(u,v,w),.007);const t=hypot(u*.8,w+.19);return d+.0042*bell(t-.082,.0045)-.0032*st(-.003,.003,.082-t)},
   leg=(u,v,w)=>cap(u,v,w,0,.07,.006,0,.17,.0,.049,.05)-.0022*sin(atan2(u,-w)*18),F=(u,v,w)=>min(smin(up(u,v,w),base(u,v,w),.003),smax(leg(u,v,w),v-.178,.006));
  const p=shoe('smart',K,F,{h:.0125,c:m,s:SHEEN.patent,paint:[{m:into(K,(u,v,w)=>up(u,v,w)-base(u,v,w)),c:dark(m,.5),s:SHEEN.rubber},{m:into(K,(u,v,w)=>min(up(u,v,w)-leg(u,v,w),v-.05)),c:sock,s:SHEEN.rib}]});
  const hang=out(K,1,.05,.088,-.03),tag=out(K,1,.1,.05,-.075);
  return{pieces:[p],extras:[rows(K,p.f,[[-.1,.02],[-.087,.022],[-.074,.024]],.0058,lum(m)<.3?0x8a6a4a:dark(m,.45)),{g:once(()=>tube(curve([hang,out(K,1,.084,.094,-.04),out(K,1,.1,.082,-.066)],6),.0028,4)),c:0xfff0d6,s:SHEEN.canvas,bone:B.footR,small:1},
   {g:once(()=>{const q=slab(.021,.03,.35,16),a=out(K,1,.103,.055,-.072),n=dir(1,.85,.25,-.55),l=1/hypot(...n),N=n.map(v=>v*l),e=(x,y,z)=>(x-a[0])*N[0]+(y-a[1])*N[1]+(z-a[2])*N[2];return join([sewn(q,e,a,N.map(v=>-v),.004,.25),sewn(q.map(v=>[-v[0],v[1]]),(x,y,z)=>-e(x,y,z)-.001,a,N,.002,-.25)])}),c:0xffd23f,s:SHEEN.canvas,bone:B.footR,small:1},
   {g:once(()=>{const a=out(K,1,.103,.055,-.072),n=dir(1,.85,.25,-.55),l=1/hypot(...n),N=n.map(v=>v*l),e=(x,y,z)=>(x-a[0])*N[0]+(y-a[1])*N[1]+(z-a[2])*N[2];return join([sewn(oval(.0125,.0125,10),e,[a[0],a[1]-.005,a[2]],N.map(v=>-v),.0058)])}),c:0xe5484d,s:SHEEN.vinyl,bone:B.footR,small:1}],f:p.f,shaft:SHAFT.smart}},
 /** Bare feet: four toes each, painted in the team's colour. One nail got away. */
 none(c){const K=1.13,skin=c.skin,deep=mixHex(skin,lum(skin)<.35?0x2a0e08:0xc0503a,.34),lit=mixHex(skin,0xffd9a8,.4),TOES=[[-.035,.034,-.142,.0285,.031,.036],[.008,.027,-.152,.019,.0215,.028],[.04,.025,-.136,.0175,.02,.026],[.067,.023,-.112,.0165,.0185,.024]];
  const F=(u,v,w)=>{let d=smin(cap(u,v,w,0,.05,.016,0,.18,.0,.05,.05),el(u,v,w,.008,.036,-.075,.066,.042,.072),.06);d=smin(d,el(u,v,w,0,.036,.036,.048,.044,.044),.03);d=smin(d,min(el(u,v,w,-.046,.106,.006,.015,.017,.017),el(u,v,w,.046,.098,.012,.015,.017,.017)),.014);d+=.006*bell(u+.05,.022)*bell(w+.03,.035)*st(.06,.02,v);for(const t of TOES)d=smin(d,el(u,v,w,...t),.007);return smax(smax(d,-v,.012),v-.186,.006)};
  const p=shoe('feet',K,F,{h:.0118,c:skin,s:FAB.skin,e:.003,tint:into2(K,(u,v,w,r,q)=>tone(q,deep,.55*st(.03,.0,v)+.4*st(-.15,-.185,w),lit,.35*bell(v-.075,.02)*st(-.02,-.08,w)))});
  return{pieces:[p],extras:[{g:both(s=>TOES.filter((t,i)=>!(s>0&&i===2)).map(t=>{const q=hit(p.f,...out(K,s,t[0]*1.02,.2,t[2]-t[5]*.52),0,-1,0,-.0035);return orb(q,t[3]*.6*K,[q[3],q[4],q[5]],[[1.7,0xffffff]],8,[1,.62,1.05])})),c:c.team,s:SHEEN.gloss}],f:p.f,shaft:SHAFT.none}}};
/** tint() in shoe space; q = linear colour of the corner. */
function into2(K,F){return(x,y,z,r,q,a)=>{const X=abs(x)-.118,Z=z-.012;F((X*CT+Z*SN)/K,y/K,(Z*CT-X*SN)/K,r,q,x<0?-1:1,a)}}
const LN=new Map(),ln=h=>{let v=LN.get(h);if(!v)LN.set(h,v=[h>>16&255,h>>8&255,h&255].map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}));return v};
export const tone=(q,a,t,b,u=0)=>{const A=ln(a),B=b!==undefined?ln(b):A;for(let i=0;i<3;i++){q[i]+=(A[i]-q[i])*t;q[i]+=(B[i]-q[i])*u}};

// ---------- the animals' own feet
/** Soft paws. n toes on a fan, len = how long the foot is, pads and claws. */
function paws(c,{K=1.14,len=0,wide=1,toe=.033,n=3,claw=0,name='paws'}={}){const m=footC(c),leg=legC(c),dk=lum(m)<.25,pad=dk?mixHex(m,0xd98a8a,.45):mixHex(m,0x7a3a3a,.55),z0=-.055-len*.5,zt=-.13-len,T=[];for(let i=0;i<n;i++){const t=n>1?i/(n-1)*2-1:0;T.push([.004+t*.047*wide*(3/n+.35)/1.35*(n>3?1.18:1),toe*.98,zt+abs(t)*.02+(t>0?.006:0),toe*(n>3?.82:1)*.9,toe*1.12,toe*1.2])}
 const F=(u,v,w)=>{let d=smin(cap(u,v,w,0,.14,.0,0,.06,.004,.054,.058),el(u,v,w,.003,.048,z0,.07*wide,.054,.088+len*.55),.05);for(const t of T)d=smin(d,el(u,v,w,...t),.009);if(claw)for(const t of T)d=smin(d,cap(u,v,w,t[0],t[1]+.004,t[2]-toe*1.0,t[0]*1.05,t[1]-.012,t[2]-toe*1.0-claw,.0115,.005),.002);return smax(smax(d,-v,.012),v-.165,.01)},
  clawM=(u,v,w)=>{let d=-1;for(const t of T)d=max(d,.0135-hypot(u-t[0]*1.03,(v-t[1]+.002)*.8,max(0,w-t[2]+toe*1.18)*2.4));return d};
 const paint=[];if(c.look?.marks==='socks'||c.look?.race==='fox')paint.push({m:into(K,(u,v,w)=>v-.13-.012*sin(atan2(u,-w)*5)),c:c.look.race==='fox'?m:leg});if(claw)paint.push({m:into(K,clawM),c:dk?0xd8c8b4:0x4a342c,s:FAB.vinyl});paint.push({m:into(K,(u,v,w)=>.006-v),c:pad,s:FAB.leather});
 const p=shoe(name,K,F,{c:m,s:hide(c),h:.012,keep:1,b:bx(.2,-.3),uv:(x,y,z)=>[x,y+z],paint,tint:into2(K,(u,v,w,r,q)=>{if(r)return;let k=0;for(let i=0;i<T.length-1;i++)k=max(k,bell(u-(T[i][0]+T[i+1][0])/2,.007)*st(-.075-len,-.115-len,w));tone(q,0x24120e,.45*k+.18*st(.03,.0,v))})});return{pieces:[p],extras:[],f:p.f,shaft:.12}}
const paw=(o)=>c=>paws(c,o);
Object.assign(SHOES,{paws:paw(),none_bear:paw({wide:1.12,toe:.034,claw:.016,name:'pawsBear'}),none_cat:paw({wide:.94,toe:.03,len:-.008,name:'pawsCat'}),none_dog:paw({n:4,toe:.036,len:.014,claw:.009,wide:1.02,name:'pawsDog'}),none_fox:paw({wide:.9,toe:.03,len:.004,name:'pawsFox'}),none_panda:paw({wide:1.16,toe:.034,len:-.012,claw:.01,name:'pawsPanda'}),
 /** Rabbit: long skis with a lift at the tip. */
 none_bunny(c){const K=1.12,m=footC(c),pad=0xf6a8b4;const F=(u,v,w)=>{const y=v-.02*st(-.12,-.22,w);let d=smin(cap(u,v,w,0,.14,.004,0,.06,.012,.054,.056),el(u,y,w,.003,.04,-.075,.062,.046,.13),.05);for(let j=-1;j<2;j++)d=smin(d,el(u,y,w,.003+j*.036,.032,-.182+abs(j)*.018,.0265,.03,.042),.01);d=smin(d,el(u,v,w,0,.045,.07,.044,.04,.03),.03);return smax(smax(d,-v,.012),v-.165,.01)};
  const p=shoe('pawsBunny',K,F,{c:m,s:hide(c),h:.012,b:bx(.2,-.31),keep:1,uv:(x,y,z)=>[x,y+z],paint:[...(c.look?.marks==='socks'?[{m:into(K,(u,v,w)=>v-.13-.012*sin(atan2(u,-w)*5)),c:c.coat}]:[]),{m:into(K,(u,v,w)=>v<.055&&w<-.18?min(.0135-hypot((abs(abs(u-.003)-.018)-.018)*1.0,(v-.03)*.8),.0+(-w-.2)):-1),c:pad,s:FAB.leather}],tint:into2(K,(u,v,w,r,q)=>{if(!r)tone(q,0x6a3a40,.4*max(bell(u-.021,.006),bell(u+.015,.006))*st(-.12,-.165,w))})});return{pieces:[p],extras:[],f:p.f,shaft:.12}},
 /** Frog: three long toes with a ball at the end and skin between them. */
 none_frog(c){const K=1.14,m=footC(c),ball=mixHex(m,c.coat2??0xffe08a,.62),T=[[-.052,-.15],[.012,-.182],[.08,-.138]];const W=(u,w)=>{let d=9;for(const[a,b]of T)d=smin(d,c2(u,w,.002,-.02,a*.86,b*.86,.034,.017),.05);return d};
  const F=(u,v,w)=>{let d=smin(cap(u,v,w,0,.14,.0,0,.05,.004,.046,.05),el(u,v,w,.004,.034,-.03,.052,.036,.062),.04);d=smin(d,smax(W(u,w),abs(v-.011-.006*st(.0,.05,-w))-.0105,.01),.012);for(const[a,b]of T){d=smin(d,cap(u,v,w,.004+a*.2,.032,-.035,a*.93,.02,b*.92,.024,.0165),.012);d=smin(d,el(u,v,w,a,.0255,b,.0265,.0255,.0265),.009)}return smax(smax(d,-v,.01),v-.165,.01)};
  const p=shoe('feetFrog',K,F,{c:m,s:hide(c),h:.0118,b:bx(.2,-.29),keep:1.05,paint:[{m:into(K,(u,v,w)=>{let d=-1;for(const[a,b]of T)d=max(d,.0262-hypot(u-a,v-.0255,w-b));return d+.0008}),c:ball,s:FAB.vinyl}],tint:into2(K,(u,v,w,r,q)=>{if(!r)tone(q,ball,.45*st(.03,.014,v)*st(-.05,-.1,w))})});return{pieces:[p],extras:[],f:p.f,shaft:.12}},
 /** Duck: orange flippers with three ribs, a spur behind, knobbly ankles. */
 none_duck(c){const K=1.14,m=footC(c),T=[[-.064,-.142],[.008,-.176],[.084,-.128]];const W=(u,w)=>{let d=9;for(const[a,b]of T)d=smin(d,c2(u,w,.002,.0,a,b,.026,.019),.012);
   // the skin between the toes ends in a soft bow
   const q=max(c2(u,w,.004,-.05,.008,-.1,.045,.078),-w-.152);return smin(d,q,.02)};
  const F=(u,v,w)=>{const a=atan2(u,-w);let d=smin(cap(u,v,w,0,.15,.002,0,.05,.006,.034,.036)-.003*(sqrt(sin(v*150)**2+.04)-.5),el(u,v,w,0,.052,.0,.044,.034,.044),.03);d=smin(d,smax(W(u,w),abs(v-.0135-.004*st(-.05,-.15,w))-.0125,.011),.014);for(const[a,b]of T)d=smin(d,cap(u,v,w,0,.036,-.01,a,.02,b,.019,.0145),.012);d=smin(d,cap(u,v,w,0,.03,.02,-.002,.018,.075,.018,.0125),.012);return smax(smax(d,-v,.008),v-.18,.01)};
  const p=shoe('feetDuck',K,F,{c:m,s:FAB.vinyl,h:.0118,b:bx(.22,-.29),keep:1.05,tint:into2(K,(u,v,w,r,q)=>{let k=9;for(const[a,b]of T)k=min(k,c2(u,w,0,0,a,b,0,0));tone(q,mixHex(m,0x9a2a10,.6),.42*st(.012,.026,k)*st(-.05,-.09,w)*st(.05,.03,v),light(m,.5),.3*st(.006,.0,k)*st(-.05,-.09,w))})});return{pieces:[p],extras:[],f:p.f,shaft:.12}},
 /** Crocodile: broad flat feet, four toes, claws that click on the kitchen floor. */
 none_croc(c){const K=1.15,m=footC(c),belly=c.coat2??0xffe6a8,T=[[-.05,-.12],[-.014,-.14],[.026,-.136],[.064,-.11]];
  const F=(u,v,w)=>{let d=smin(cap(u,v,w,0,.14,.0,0,.055,.004,.056,.06),el(u,v,w,.005,.036,-.055,.072,.044,.082),.05);for(const[a,b]of T)d=smin(d,cap(u,v,w,a*.8,.034,b*.7,a,.026,b,.0235,.0215),.007);
   // two rows of soft scales over the instep
   for(const[a,b,e]of[[0,.098,-.07],[.0,.079,-.1],[.03,.079,-.078],[-.028,.081,-.08],[0,.122,-.05]])d=smin(d,el(u,v,w,a,b-.008,e+.006,.0145,.015,.0165),.006);
   for(const[a,b]of T)d=smin(d,cap(u,v,w,a*1.02,.03,b-.012,a*1.1,.0135,b-.042,.0135,.0055),.0015);return smax(smax(d,-v,.01),v-.165,.01)};
  const p=shoe('feetCroc',K,F,{c:m,s:hide(c),h:.0118,b:bx(.2,-.28),keep:1.1,paint:[{m:into(K,(u,v,w)=>.009-v),c:belly,s:FAB.vinyl},{m:into(K,(u,v,w)=>{let d=-1;for(const[a,b]of T)d=max(d,min(.016-hypot(u-a*1.06,(v-.022)*.8),b-.0165-w));return d}),c:0xfff3dc,s:SHEEN.wet}]});return{pieces:[p],extras:[],f:p.f,shaft:.12}}});

// ---------- hands. A = along the arm, S = towards the thumb, N = towards the palm
/** Same frame as hands() in body.js, own fingers. fg: [side, length, thick, tip], tip = ball at the end. */
function handOf(c,{sz=1.1,palm=.062,fg,thumb,claw=0,flat=1,web=0,name='hands',paint=()=>[],more}){const base=hands({sz,paw:0}),{frame}=base,DX=.6525,DY=-.7578;
 const G=(A,S,N)=>{let d=cap(A,S,N,-.06,0,0,.03,0,0,.046,.046);d=smin(d,el(A,S,N,.06,0,-.002,.062,palm,.038),.03);let f=9;for(const[s,l,r,t]of fg){let q=smin(cap(A,S,N/flat,.088,s*.62,-.004,.088+l*.55,s*.95,.004,r*1.04,r),cap(A,S,N/flat,.088+l*.55,s*.95,.004,.088+l,s*1.08,.024,r,r*.94),.01);if(t)q=smin(q,el(A,S,N,.088+l,s*1.08,.025,t,t,t*.96),.008);f=min(f,q)}if(web){let w=9;for(let i=0;i<fg.length-1;i++)w=min(w,smax(cap(A,S,N*.8,.09,(fg[i][0]+fg[i+1][0])*.31,.0,.088+min(fg[i][1],fg[i+1][1])*.5,(fg[i][0]+fg[i+1][0])*.48,.006,.022,.017),abs(N-.004)-.0095,.008));f=smin(f,w,.012)}d=smin(d,f,.015);
   const[a,b,r,t]=thumb;let q=smin(cap(A,S,N,.02,.034,.012,a*.6,b*.82,.022,.03,r*1.08),cap(A,S,N,a*.6,b*.82,.022,a,b,.032,r*1.05,r),.008);if(t)q=smin(q,el(A,S,N,a,b,.033,t,t,t),.008);d=smin(d,q,.016);
   if(claw){for(const[s,l,r]of fg)d=smin(d,cap(A,S,N,.088+l+r*.3,s*1.09,.023,.088+l+r+claw,s*1.12,.037,.0125,.005),.0015);d=smin(d,cap(A,S,N,a+r*.3,b+.002,.033,a+r+claw*.7,b+.006,.044,.012,.005),.0015)}return more?more(d,A,S,N):d};
 const F=(X,y,z)=>G(((X-.42)*DX+(y-.562)*DY)/sz,-z/sz,((X-.42)*DY+(y-.562)*-DX)/sz)*sz,pt=m=>(x,y,z)=>{const X=abs(x);return m(((X-.42)*DX+(y-.562)*DY)/sz,-z/sz,((X-.42)*DY+(y-.562)*-DX)/sz)};
 return{...base,name,F,f:(x,y,z)=>F(abs(x),y,z),b:[-.64,.33,-.15,.64,.66,.12],h:.0112,c:legC(c)===c.coat2&&c.look?.race==='panda'?c.coat2:c.coat,s:hide(c),e:.003,uv:(x,y,z)=>[x+z,y],paint:paint(pt),frame,keep:1.05,
  tint:()=>{}}}
export const HAND={
 frog(c){const fg=[[-.05,.078,.0165,.0275],[-.002,.094,.0165,.0285],[.046,.08,.0165,.0275]],th=[.086,.09,.0165,.0245],ball=mixHex(c.coat,c.coat2??0xffe08a,.62);return handOf(c,{name:'handsFrog',palm:.054,fg,thumb:th,web:1,paint:pt=>[{m:pt((A,S,N)=>{let d=-1;for(const[s,l,,t]of fg)d=max(d,t+.0004-hypot(A-.088-l,S-s*1.08,N-.025));return max(d,th[3]+.0004-hypot(A-th[0],S-th[1],N-.033))}),c:ball,s:FAB.vinyl}]})},
 /** A wing that learned to hold things: three broad feathers, the longest in the middle. */
 duck(c){const fg=[[-.046,.066,.028,0],[-.004,.094,.0295,0],[.036,.076,.0275,0]],th=[.098,.092,.0235,0],h=handOf(c,{name:'handsDuck',palm:.058,fg,thumb:th,flat:.8,more:(d,A,S,N)=>{
   // shafts of the feathers on the back, and the row above them
   for(const[s,l]of fg)d+=.0032*bell(S-s*mix(.7,1.08,cl((A-.06)/(l+.03))),.0045)*st(.06,.085,A)*st(.0,-.01,N);const row=(sqrt(sin(S*62+1.2)**2+.03)-.4);return d-.0065*st(.052+.012*row,.043+.012*row,A)*st(.004,-.012,N)}});h.c=c.coat;h.s=FAB.flock;return h},
 croc(c){const fg=[[-.044,.056,.026,0],[-.002,.068,.027,0],[.039,.058,.026,0]],th=[.09,.092,.0245,0],claw=.024;return handOf(c,{name:'handsCroc',palm:.062,fg,thumb:th,claw,more:(d,A,S,N)=>{for(const[a,s]of[[.05,0],[.022,.024],[.022,-.024],[-.008,0],[.078,.03],[.078,-.032]])d=smin(d,el(A,S,N,a,s,-.034,.013,.0145,.0135),.006);return d},
  paint:pt=>[{m:pt((A,S,N)=>{let d=-1;for(const[s,l,r]of fg)d=max(d,min(A-.088-l-r*.78,.016-hypot(S-s*1.1,(N-.03)*.7)));return max(d,min((A-th[0])*.8+(S-th[1])*.25+(N-.033)*.4-.0195,.03-hypot(A-th[0]-.03,S-th[1],N-.04)))}),c:0xfff3dc,s:SHEEN.wet}]})}};
