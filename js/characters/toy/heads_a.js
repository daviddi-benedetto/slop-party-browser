// Heads of the bear, the bunny, the cat and the dog. Each is ONE skin: skull, cheeks, brow, eye beds, muzzle and ears grow out of each other. By Colette.
// HEAD[race](c) -> {pieces, extras, f, face, skull, line, ears, earAt, muzzle} as agreed in CONTRACT.md. No eyeballs, lids, brows or mouth in here (face.js puts them on), no tuft (hair.js).
// Space: metres, looks along -Z, the head joint is at y = HY. Everything below is written from that joint (Y = y - HY). Plain numbers only, no three.js: runs in the worker.
import {sqrt,abs,min,max,sin,cos,PI,cl,st,mix,bell,smin,smax,el,cap,box,atan2,hypot} from './core.js';import {FAB,tube,lin} from './sew.js';import {B,JOINT} from './body.js';import {sewnOn,bareBack} from './sewnon.js';import {covered} from './heads_b.js';
const HY=JOINT.head[1],SIDES=[-1,1];
const mixHex=(a,b,t)=>{let r=0;for(const s of[16,8,0])r|=Math.round(mix(a>>s&255,b>>s&255,t))<<s;return r},luma=h=>((h>>16&255)*.3+(h>>8&255)*.59+(h&255)*.11)/255;
/** Mix paint into a corner colour (linear light). */
const mul=(q,h,t)=>{if(t<=0)return;const c=lin(h);for(let i=0;i<3;i++)q[i]+=(c[i]-q[i])*t};
/** Smooth curve through rows of numbers. */
const flow=(p,n=4)=>{const o=[];for(let i=0;i<p.length-1;i++){const a=p[max(0,i-1)],b=p[i],c=p[i+1],d=p[min(p.length-1,i+2)];for(let j=0;j<n;j++){const t=j/n,t2=t*t,t3=t2*t;o.push(b.map((v,q)=>.5*(2*v+(c[q]-a[q])*t+(2*a[q]-5*v+4*c[q]-d[q])*t2+(3*v-a[q]-3*c[q]+d[q])*t3)))}}o.push(p[p.length-1]);return o};
/** Where the skin is, looking from the front along +Z. y counts from the floor. */
const seek=f=>(x,y,z0=-.55)=>{let z=z0;for(let i=0;i<70&&z<.3;i++){const d=f(x,y,z);if(d<.0006)break;z+=max(.0008,d*.75)}return z};
/** An ear: a fat leaf of plush along a curve. rows from root to tip: [x,y,z, half width, half thickness, nx,ny,nz], n = the way the cup looks. cup = [width, depth] of the hollow as shares.
 *  at(x,y,z) puts four numbers into E: distance, across (-1..1), toward the cup (metres), along (0 root .. 1 tip). */
const E=new Float64Array(4);
function leaf(rows,cup=[.64,1],n=5,fold=false){const C=flow(rows,n),m=C.length,cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 // fold: an ear that bends over like paper has ONE hinge: worked out from the curve, only its side comes from the first row
 let H=null;if(fold){H=[0,0,0];for(let i=0;i<m-2;i++){const d=q=>[0,1,2].map(j=>C[q+1][j]-C[q][j]),c=cross(d(i),d(i+1));for(let q=0;q<3;q++)H[q]+=c[q]}const T=[0,1,2].map(q=>C[1][q]-C[0][q]),N=cross(H,T);if(N[0]*rows[0][5]+N[1]*rows[0][6]+N[2]*rows[0][7]<0)H=H.map(v=>-v)}
 const F=C.map((c,i)=>{const a=C[max(0,i-1)],b=C[min(m-1,i+1)];let T=[0,1,2].map(q=>b[q]-a[q]),l=1/Math.hypot(...T);T=T.map(v=>v*l);let N=H?cross(H,T):[c[5],c[6],c[7]];if(H){l=1/Math.hypot(...N);N=N.map(v=>v*l)}const k=N[0]*T[0]+N[1]*T[1]+N[2]*T[2];N=N.map((v,q)=>v-k*T[q]);l=1/Math.hypot(...N);N=N.map(v=>v*l);return[...c.slice(0,3),c[3],c[4],...N,T[1]*N[2]-T[2]*N[1],T[2]*N[0]-T[0]*N[2],T[0]*N[1]-T[1]*N[0],...T]});
 let c=[0,1,2].map(q=>C.reduce((s,p)=>s+p[q],0)/m);const R=Math.max(...C.map(p=>Math.hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2])+p[3]));
 const at=(x,y,z)=>{const q=sqrt((x-c[0])**2+(y-c[1])**2+(z-c[2])**2)-R;if(q>.06){E[0]=q;E[1]=E[2]=9;E[3]=0;return q}let D=9;
  // between two slices of the ear: the planes of neighbours meet, so nothing jumps where one slice ends and the next begins
  for(let i=0;i<m-1;i++){const a=F[i],b=F[i+1],ax=x-a[0],ay=y-a[1],az=z-a[2],da=ax*a[11]+ay*a[12]+az*a[13],db=(x-b[0])*b[11]+(y-b[1])*b[12]+(z-b[2])*b[13];if(da<0&&i||db>0&&i<m-2)continue;let t=da/(da-db);t=da<0?0:db>0?1:t;const s=da<0?-da:db>0?db:0,M=q=>a[q]+(b[q]-a[q])*t,px=x-M(0),py=y-M(1),pz=z-M(2),w=M(3),h=M(4),u=px*M(8)+py*M(9)+pz*M(10),v=px*M(5)+py*M(6)+pz*M(7),e=min(w,.02+h),k0=sqrt(u*u/(w*w)+v*v/(h*h)+s*s/(e*e)),k1=sqrt(u*u/(w*w*w*w)+v*v/(h*h*h*h)+s*s/(e*e*e*e)),d=k1<1e-6?-h:k0*(k0-1)/k1;
   if(d<D){D=d;E[1]=u/w;E[2]=v;E[3]=(i+t)/(m-1);E[0]=w;at.h=h}}
  if(D>.08){E[0]=.08;at.g=9;return .08}
  // the hollow runs out softly at the root and at the tip; at.g = metres to its edge, for the paint
  at.g=9;if(cup){const o=st(0,.3,E[3])*st(1.01,.74,E[3]),w=E[0]*cup[0]*(.12+.88*o),u=E[1]*E[0]/w,h=at.h*1.15*cup[1],v=(E[2]-at.h*(1.12+1.3*(1-o)))/h,k=sqrt(u*u+v*v),g=k<1e-6?-h:k*(k-1)/sqrt(u*u/(w*w)+v*v/(h*h));at.g=g;D=smax(D,-g,.014)}
  E[0]=D;return D};at.R=R;at.c=c;return at}
/** An ear grows out of the head. From `loose` on (share of its length) it hangs free: it keeps a finger's width away from the cheek, so it can swing without a web of skin. */
const join=(d,e,k,loose)=>{if(E[3]<loose)return smin(d,e,k);const o=st(loose,loose+.16,E[3]);return smin(d,smax(e,mix(-.12,.018,o)-d,.008),mix(k,.002,o))};
/** Inside of the cup, as paint: the line runs just inside the rim. */
const cupPaint=(at,from=.16)=>(x,y,z)=>at(x,y,z)>.02?-1:smin(.0045-at.g,(E[3]-from)*.3,.03);
/** A box round the head and its ears (Y from the joint). */
const room=(b,...L)=>{for(const R of L)if(R)for(const q of R){const e=q[3]*Math.sqrt(1-Math.min(1,q[5]*q[5]/(q[5]**2+q[6]**2+q[7]**2)*.5))+q[4]*.6+.012,m=q[3]*.5+q[4]+.02;b[0]=min(b[0],q[0]-e);b[3]=max(b[3],q[0]+e);b[1]=min(b[1],q[1]-m);b[4]=max(b[4],q[1]+m)}return b};
const mirror=rows=>rows.map(r=>[-r[0],r[1],r[2],r[3],r[4],-r[5],r[6],r[7]]);
/** Ears that have to come through a hat (cast.js, earUp 0..1): longer by up to k, a little wider. */
const tall=(rows,u,k)=>u?rows.map(r=>{const a=rows[0];return[a[0]+(r[0]-a[0])*(1+k*u*.35)+(u>1.2?.035:0),a[1]+(r[1]-a[1])*(1+k*u),r[2],r[3]*(1+k*u*.3),...r.slice(4)]}):rows;
/** Colours that every head needs. */
const DIM=.43;/* below this a coat counts as dark: its muzzle stays close to it (look.js, hexOf) */
const pal=(c,plainMuzzle)=>{const l=c.look||{},co=c.coat,c2=c.coat2,m=l.marks||'none',L=luma(co),plain=m==='none'||m==='mask'||m==='patch'||plainMuzzle;return{look:l,co,c2,m,L,mz:plain?mixHex(co,L<DIM?mixHex(co,0xffffff,.45):0xfff6e6,L<DIM?.2:.3):c2,plain,
  lit:mixHex(co,L>.75?0xffffff:0xffc070,.5),deep:mixHex(co,L>.75?0x9a7f95:L>.45?0x7a3018:0x140a12,.5),blush:L<DIM?0xc05a50:0xff8272,inn:mixHex(m==='none'&&L<.8?co:c2,L<DIM?0xb8686a:0xf09a8c,.45),
  // the painted pattern: a deep tone of the coat itself, on dark coats a pale one
  dark:L<DIM?mixHex(co,c2,.55):mixHex(co,L>.75?0x8a7f8e:0x5a1c10,.52)}};
/** Lit from above, deep behind and round the eyes, warm cheeks. */
const shade=(p,o)=>(x,y0,z,r,q)=>{const y=y0-HY,X=abs(x),fr=z<0?1:0;if(r===0){mul(q,p.lit,.42*st(o.top-.2,o.top,y)*st(.06,-.1,z));mul(q,p.deep,.38*st(.02,.2,z)*st(.42,.08,y)+.34*fr*bell(hypot(X-o.ex,(y-o.ey)*1.1),o.r*.95)+.3*st(.03,-.05,y));for(const e of o.folds||[])mul(q,p.deep,.75*st(.06,.12,z)*bell(y-e,.013))}if(r<2)mul(q,p.blush,(r?.42:.34)*(p.L<DIM?.5:1)*bell(hypot(X-o.bx,(y-o.by)*1.2),.044)*st(0,-.06,z))};
/** Paint for the marks of the menu. ex,ey = eye; top = crown. Spots, stripes and masks are placed per race. */
const marks=(p,o)=>{const{m}=p,out=[],Y=f=>(x,y,z)=>f(x,y-HY,z);
 if(m==='patch')out.push({m:Y((x,y,z)=>{if(z>.03)return-1;const a=atan2(y-o.ey,x-o.ex);return min(.098+.009*sin(a*3+1)-hypot((x-o.ex-.012)*.98,(y-o.ey-.012)*.9),.01-z)}),c:p.c2,fine:.012});
 if(m==='mask')out.push({m:Y((x,y,z)=>{const X=abs(x),up=o.ey+.062+.022*st(.02,.1,X)-.05*st(.15,.25,X),lo=o.ey-.05-.045*st(.05,.14,X)+.03*st(.16,.26,X)+.02*st(.05,0,X);return min(up-y,y-lo,.075-z,o.wide-X)}),c:p.c2,fine:.013});
 // the forehead stripes are three drips of paint that ran down from the crown, the middle one the longest: our own sign, not a tiger's
 if(m==='stripes')out.push({m:Y((x,y,z)=>{const drip=(cx,w,to)=>{const u=abs(x-cx*(1+.5*st(o.top-.02,o.ey+.08,y)*0)),k=w*(1+.35*st(to+.1,to+.02,y)*0);return y>to?k-u:k-hypot(u,y-to)};let d=z<.1&&y<o.top-.012?max(drip(0,.0215,o.drip),drip(.068,.0175,o.drip+.034),drip(-.068,.0175,o.drip+.05)):-1;if(y<o.drip-.03||z>.1)d=-1;
   const X=abs(x);for(const[cy,l]of o.bars||[]){const t=(z-o.bz)*1,q=min(.0135+.004*st(0,.05,t)-abs(y-cy-.35*t*.4),t+.02,l-t);if(X>.12)d=max(d,q)}
   // rings round the back of the head
   if(z>.09&&y<o.top-.03)d=max(d,min(.016-abs(((y-.1)%.085+.085)%.085-.0425),(z-.1)*.6,y-.08));return d}),c:p.dark,fine:.012});
 if(m==='spots')out.push({m:(x,y,z)=>{let d=-1;for(const s of o.spots)d=max(d,s[3]*(1+.1*sin(atan2(y-HY-s[1],x-s[0]+z-s[2])*3+s[0]*40))-hypot(x-s[0],y-HY-s[1],z-s[2]));return d},c:p.c2,fine:.012});return out};
/** Noses: wet, sunk into the muzzle, with two real nostrils. k = size, at = [y, z] of the middle. */
const NOSE={button:[.017,.0,.0235,.021,.02,.021,.013,1,.62],potato:[.019,.0,.037,.036,.034,.03,.014,1,.7],wide:[.031,.003,.029,.0205,.022,.022,.009,1,1.25],pointy:[.0085,.003,.0165,.0135,.016,.014,.014,0,.62],long:[.0185,.009,.0215,.0205,.0205,.024,.0185,0,.66]};
function nose(id,y,z,k,hex,name){const[dx,dy,a,b,d,bb,dn,holes,low]=NOSE[id]||NOSE.button,G=(x,y0,z0)=>{const X=abs(x)/k,Y=(y0-HY-y)/k,Z=(z0-z)/k;let v=smin(el(X,Y,Z,dx,dy,0,a,b,d),el(X,Y,Z,0,-dn,.002,a*low,bb*.8,d*.85),id==='long'?.009:.013);if(holes)v=smax(v,-el(X,Y,Z,dx+a*.42,dy-b*.28,-d*.86,.0062,.0048,.012),.004);return v*k},w=(dx+a)*k+.012,h=(b+dn+abs(dy))*k+.014;
 return{name,f:G,b:[-w,HY+y-h-.004,z-d*k-.012,w,HY+y+h,z+d*k+.012],h:.0078,c:hex,s:FAB.gloss,bone:B.head,e:.002,keep:1.1,tint:(x,y0,z0,r,q)=>mul(q,0xffffff,.1*st(y+.006*k,y+.022*k,y0-HY))}}
/** Depth for a nose of size k on the skin f, so that it is sunk in by a third. */
const sit=(f,id,y,k)=>{const n=NOSE[id]||NOSE.button;return min(seek(f)(0,HY+y),seek(f)(0,HY+y-.012*k))-n[4]*k*.3};
const lidOf=h=>mixHex(h,luma(h)<.3?0x000000:0x7a4030,.18);
/** Put the parts of a head together and measure what the others need. */
function finish({name,f,b,paint,tint,p,h=.0112,care,extras=[],more=[],face,skull,line,ears,earAt,noseAt,ear,bare,roots,stiff=1,dream}){const front=seek(f),V=v=>[v[0],v[1]+HY,v[2]];const head={name,f,b:[b[0],b[1]+HY,b[2],b[3],b[4]+HY,b[5]],h,c:p.co,s:FAB.flock,bone:undefined,e:.0034,keep:1.25,care:care||((x,y,z)=>z<-.11&&y>HY&&y<HY+.34?4:1),uv:(x,y,z)=>[x+z,y],paint:paint.filter(Boolean),tint};delete head.bone;
 // the ears hang on their own bones (puppet.js lets them flop, a mood lays them flat): the skin of an ear follows it from a little above the root; skin of the head that an ear only rests on stays with the head
 head.weigh=(x,y0,z,w)=>{let n=st(.93,1,y0),k=0;const far=abs(x)>.2;/* out there is no neck: what hangs that low is the tip of an ear, never the chest */if(n>.99||far){const e=ear(x,y0-HY,z),t=E[3];if(e<.03&&t>.08&&far)n=1;if(e<.03&&t>.08)k=st(.08,.4,t)*st(-.012,.016,bare(x,y0,z)-e)*stiff}w[B.chest]=1-n;w[x<0?B.earL:B.earR]=k;w[B.head]=n*(1-k)};
 // the felt picture on the back comes last: where long hair covers it, it is left out and nobody else's place in the list moves
 if(dream){const[kind,o]=dream;if(o.ear||bareBack(p.look))extras.push(...sewnOn(kind,f,o.ear?{...o,y:o.y+HY,weigh:head.weigh,z0:.19,leap:.008}:covered(p.look)?{...o,y:o.y+HY-(o.low||.07),k:o.k*.86}:{...o,y:o.y+HY}))}
 const joints={earR:V(roots[0].slice(0,3).map((v,i)=>mix(v,roots[0+2][i],.55))),earL:V(roots[1].slice(0,3).map((v,i)=>mix(v,roots[1+2][i],.55)))};
 return{pieces:[head,...more],extras,f,bare,joints,face:{sc:[1,1.1,1],tilt:0,...face,lidcs:[p.m==='mask'?lidOf(p.c2):face.lidc,p.m==='mask'||p.m==='patch'?lidOf(p.c2):face.lidc],ey:face.ey+HY,my:face.my+HY,browY:face.browY+HY,jaw:face.jaw+HY,nose:V(noseAt),front},skull:{c:V(skull.c),r:skull.r},line:{tilt:0,z:0,...line,y:line.y+HY},ears,earAt:V(earAt),muzzle:noseAt[2]}}
const F=(k,fn)=>(x,y0,z)=>fn(abs(x),y0-HY,z,x);

/** The bear, a sofa that stood up: a loaf of a head, wider below than above, a heavy brow, small ears far out to the sides, a muzzle like a bread roll. */
function bear(c){const l=c.look||{},p=pal(c),M={big:[.122,.086,.106,.125,.057],short:[.1,.07,.068,.12,.046],long:[.092,.068,.142,.12,.046]}[l.muzzle]||[.122,.086,.106,.125,.057],[ma,mb,md,my,cw]=M,mz=-.2-(md-.098)*.35,tip=mz-md,ex=.083,ey=.236,ez=-.138;
 const kind={round:[.071,.036,.03],small:[.05,.03,.014],floppy:[.066,.027,0]}[l.ears]?l.ears:'round';
 const rows=kind!=='floppy'&&c.earUp?tall([[.15,.352,.03,.056,.038,.35,0,-1],[.186,.394,.03,.068,.037,.35,0,-1],[.214,.426,.033,.066,.035,.35,0,-1],[.232,.448,.037,.05,.031,.35,0,-1]],c.earUp,1.5):kind==='floppy'?[[.135,.4,.03,.05,.03,.1,.3,-1],[.2,.432,.02,.062,.03,.25,.75,-.6],[.258,.405,-.01,.07,.028,.8,.5,-.3],[.283,.33,-.035,.062,.027,1,0,-.1],[.286,.275,-.045,.035,.024,1,-.2,-.1]]:kind==='small'?[[.155,.375,.03,.045,.032,.25,.0,-1],[.188,.415,.03,.052,.032,.25,0,-1],[.208,.446,.032,.036,.026,.25,0,-1]]:[[.15,.352,.03,.056,.038,.35,0,-1],[.186,.394,.03,.068,.037,.35,0,-1],[.214,.426,.033,.066,.035,.35,0,-1],[.232,.448,.037,.05,.031,.35,0,-1]],ear=leaf(rows,kind==='floppy'?null:[.6,.72]);
 const f=F(0,(X,y,z)=>{let d=box(X,y,z,0,.262,.014,.212,.186,.194,.175);d=smin(d,el(X,y,z,0,.13,0,.248,.13,.185),.11);d=smin(d,el(X,y,z,.158,.112,-.072,.092,.076,.08),.05);d=smin(d,cap(X,y,z,0,.03,.02,0,-.09,.004,.1,.082),.05);
  d=smin(d,cap(X,y,z,0,.142,.186,.11,.152,.142,.043,.03),.008);d=smin(d,cap(X,y,z,0,.066,.176,.11,.074,.13,.044,.032),.007); // two rolls of fat in the neck: that is what the player sees most
  d=smin(d,cap(X,y,z,.05,.312,-.176,.135,.306,-.142,.027,.024),.05);                      // the brow, one heavy roll with a dip in the middle
  d=smax(d,-el(X,y,z,ex+.004,ey,-.226,.058,.055,.048),.034);
  d=smin(d,el(X,y,z,0,my,mz,ma,mb,md),.036);d=smin(d,cap(X,y,z,0,.21,-.18,0,my+.045,tip+.055,.036,.034),.04);          // roll and bridge
  d=smin(d,el(X,y,z,.044,my-.02,tip+.042,cw,.042,.046),.024);d=smin(d,el(X,y,z,0,my-.068,mz-.01,.056,.026,md*.62),.018); // cushions, chin
  d+=.006*bell(X,.0055)*st(tip+.075,tip+.05,z)*st(my-.03,my-.01,y)*st(my+.05,my+.03,y);
  if(naked)return d;const e=ear(X,y,z);return e<.05?join(d,e,.026,kind==='floppy'?.4:9):d}),bare=(...q)=>{naked=true;const d=f(...q);naked=false;return d};let naked=false;
 const top=.448,ny=my+.056,nz=sit(f,l.nose,ny,1.32),spots=[[-.075,.405,-.135,.052],[.045,.44,-.07,.034],[.17,.33,-.1,.045],[.235,.17,-.03,.05],[-.235,.215,-.02,.055],[-.2,.075,-.09,.03],[.03,.26,.21,.075],[-.13,.36,.12,.055],[.16,.12,.14,.05]];
 const inn=cupPaint(ear),paint=[p.plain?null:{m:F(0,(X,y,z)=>.016-smin(el(X,y,z,0,my-.012,mz+.01,ma,mb+.02,md+.03),el(X,y,z,.04,my-.022,tip+.045,cw+.006,.05,.055),.03)),c:p.mz,fine:.013},...marks(p,{ex,ey,top,wide:.3,drip:.335,bars:[[.2,.12],[.13,.1]],bz:-.02,spots}),p.m==='socks'||p.m==='mask'?{m:F(0,(X,y,z)=>ear(X,y,z)<.03?min((E[3]-.3)*.15,.02):-1),c:p.c2,fine:.013}:null,kind==='floppy'?null:{m:F(0,(X,y,z)=>inn(X,y,z)),c:p.inn,fine:.013}];
 return finish({ear:(x,y,z)=>ear(abs(x),y,z),bare,roots:[rows[0],mirror(rows)[0],rows[1],mirror(rows)[1]],name:'bear '+[kind,l.muzzle,p.m],p,f,b:room([-.29,-.09,tip-.03,.29,.48,.26],rows,mirror(rows)),h:.0116,paint,tint:shade(p,{top,ex,ey,r:.056,bx:.168,by:.13,folds:[.186,.104]}),dream:['patch',{x:.05,y:.275,rot:-.22,k:1.32,thread:p.L>.6?0x3d6496:0xfff0d6}],more:[nose(l.nose,ny,nz,1.32,0x231518,'bearnose '+l.nose+l.muzzle)],
  face:{ex,ey,ez,r:.056,sc:[1,1.1,1],tilt:-.06,lidc:mixHex(p.co,p.deep,.3),mx:0,my:my-.028,mw:ma*.72,jaw:my-.09,browY:.325},skull:{c:[0,.24,.01],r:[.225,.21,.2]},line:{y:.36,rx:.198,rz:.178,z:.014},ears:'top',earAt:[rows[0][0],rows[0][1],rows[0][2]],noseAt:[0,ny,nz-.026]})}

/** The bunny, an exclamation mark: an egg with low fat cheeks, eyes far out, all its height in two ears like oven gloves. */
function bunny(c){const l=c.look||{},p=pal(c),puffy=l.muzzle==='puffy',ex=.114,ey=.232,ez=-.116,my=.128,kind=['up','lop','bent'].includes(l.ears)?l.ears:'up';
 const up=[[.074,.4,.03,.05,.038,.1,0,-1],[.094,.49,.036,.06,.036,.14,0,-1],[.126,.62,.05,.082,.036,.2,0,-1],[.152,.74,.066,.096,.036,.22,0,-1],[.17,.84,.078,.09,.034,.22,0,-1],[.18,.91,.084,.056,.03,.22,0,-1]],
  bent=[[.074,.4,.03,.05,.038,.1,0,-1],[.096,.49,.036,.06,.036,.14,0,-1],[.13,.61,.04,.078,.036,.1,.12,-1],[.18,.7,.03,.084,.035,-.1,.5,-1],[.255,.715,-.005,.086,.034,.1,.8,-.7],[.325,.645,-.04,.084,.033,.75,.45,-.5],[.355,.55,-.055,.078,.031,.95,.1,-.3],[.362,.485,-.06,.05,.028,.95,0,-.3]],
  lop=[[.09,.38,.03,.06,.04,.1,.5,-1],[.16,.445,.03,.064,.038,.2,.9,-.5],[.246,.425,.016,.074,.036,.65,.6,-.55],[.31,.32,.0,.086,.035,.78,.1,-.62],[.338,.18,-.016,.098,.034,.78,0,-.62],[.342,.04,-.032,.094,.033,.78,-.05,-.62],[.336,-.04,-.04,.058,.029,.78,-.1,-.62]];
 if(puffy)for(let i=3;i<lop.length;i++)lop[i][0]+=.06;       // room for the cheeks
 const R=leaf(kind==='lop'?lop:up,[.62,1]),L=kind==='bent'?leaf(mirror(bent),[.62,1]):null,ear=(x,y,z)=>L&&x<0?L(x,y,z):R(abs(x),y,z),pf=puffy?1.22:1;
 const f=F(0,(X,y,z,x)=>{let d=el(X,y,z,0,.262,.014,.214,.196,.2);d=smin(d,el(X,y,z,0,.13,.004,.226,.122,.178),.1);d=smin(d,el(X,y,z,.148*pf**.6,.106,-.05,.116*pf,.092*pf,.11*pf),.05);d=smin(d,cap(X,y,z,0,.02,.012,0,-.09,.004,.078,.07),.045);
  d=smin(d,cap(X,y,z,.06,.335,-.158,.14,.33,-.112,.02,.02),.05);d=smax(d,-el(X,y,z,ex+.012,ey,-.196,.07,.066,.056),.034);
  d=smin(d,el(X,y,z,0,my+.018,-.186,.066,.052,.062),.04);d=smin(d,cap(X,y,z,0,.26,-.18,0,my+.04,-.225,.022,.026),.045);
  d=smin(d,el(X,y,z,.034*pf,my-.004,-.218,.043*pf,.035*pf,.04),.018);d=smin(d,el(X,y,z,0,my-.052,-.184,.036,.021,.04),.016);
  d+=.007*bell(X,.005)*st(-.215,-.235,z)*st(my-.03,my-.012,y)*st(my+.034,my+.02,y);
  if(naked)return d;const e=ear(x,y,z);return e<.05?join(d,e,.03,kind==='lop'?.26:9):d}),bare=(...q)=>{naked=true;const d=f(...q);naked=false;return d};let naked=false;
 const top=.46,nk=l.nose==='button'?1.42:1,ni=l.nose==='button'?'pointy':l.nose,ny=my+.042,nz=sit(f,ni,ny,nk),spots=[[-.07,.405,-.13,.052],[.05,.44,-.07,.034],[.19,.31,-.07,.045],[.235,.12,-.07,.046],[-.22,.17,-.03,.055],[.03,.26,.21,.075],[-.13,.36,.12,.055],[.16,.12,.14,.05],[.15,.66,.05,.05],[-.12,.56,.04,.04],[-.18,.8,.07,.05],[.3,.2,-.02,.05],[-.3,.06,-.03,.05]];
 const cR=cupPaint(R),cL=L&&cupPaint(L),inn=(x,y,z)=>L&&x<0?cL(x,y,z):cR(abs(x),y,z);
 const paint=[p.plain?null:{m:F(0,(X,y,z)=>{if(z>-.05)return-1;return .014-smin(el(X,y,z,.034*pf,my-.004,-.205,.05*pf,.044*pf,.06),el(X,y,z,0,my-.045,-.18,.045,.035,.06),.03)}),c:p.mz,fine:.013},...marks(p,{ex:ex-.004,ey,top,wide:.268,drip:.35,bars:[[.2,.1],[.14,.09]],bz:-.02,spots}),p.m==='socks'||p.m==='mask'?{m:F(0,(X,y,z,x)=>ear(x,y,z)<.03?min((E[3]-.7-.03*sin(E[1]*5))*.4,.02):-1),c:p.c2,fine:.013}:null,{m:F(0,(X,y,z,x)=>inn(x,y,z)),c:p.inn,fine:.013},
  // a soft collar of the second colour in the neck
  p.m==='stripes'||p.m==='spots'?null:{m:F(0,(X,y,z,x)=>min(z-.05-.35*X,.118+.013*sin(x*46)+.006*sin(x*83+1)-y)),c:mixHex(p.co,p.c2,p.m==='none'?.75:1),fine:.013}];
 // whiskers of a rabbit are short and thick at the root; the teeth are one block with a line down the middle
 const front=seek(f),X=[];if(l.muzzle==='buck'||!['small','puffy'].includes(l.muzzle)){const tz=front(0,HY+my-.04)+.004;X.push({tooth:1,tz})}
 const more=[nose(ni,ny,nz,nk,p.L<.3?0xb0606a:0xe8707c,'bunnynose '+l.nose)];
 if(X.length){const tz=X[0].tz-.012,ty=my-.042;more.push({name:'buck',f:(x,y0,z)=>{const y=y0-HY,Xx=abs(x);return smax(box(Xx,y,z,.0162,ty,tz,.0156,.026,.0095,.008),.0012-Xx,.002)},b:[-.04,HY+ty-.034,tz-.02,.04,HY+ty+.034,tz+.02],h:.0058,c:0xfffaf0,s:FAB.gloss,bone:B.head,e:.002,keep:.8,tint:(x,y,z,r,q)=>mul(q,0xb09a88,.6*bell(x,.0035))})}
 const own=kind==='lop'?lop:up,left=mirror(kind==='bent'?bent:own);
 return finish({ear,bare,roots:[own[0],left[0],own[1],left[1]],dream:['carrot',kind==='lop'?{ear:1,x:.338+(puffy?.06:0),y:.17,rot:0,k:1.4,thread:0xfff0d6}:{ear:1,x:.147,y:.705,rot:-.19,k:1.5,thread:p.L>.6?0x9a5a2c:0xfff0d6}],name:'bunny '+[kind,l.muzzle,p.m],p,f,b:room([-.33,-.09,-.3,.33,.49,.26],kind==='lop'?lop:up,mirror(kind==='lop'?lop:kind==='bent'?bent:up)),h:.0114,paint,tint:shade(p,{top,ex:ex-.004,ey,r:.07,bx:.14,by:.13}),more,
  face:{ex,ey,ez,r:.068,sc:[1,1.14,1],tilt:.02,lidc:mixHex(p.co,p.deep,.25),mx:0,my:my-.026,mw:.052*pf,jaw:my-.074,browY:.336,yaw:.34,teeth:X.length?'buck':null},skull:{c:[0,.25,.012],r:[.214,.21,.2]},line:{y:.37,rx:.184,rz:.17,z:.014},ears:kind==='lop'?'side':'top',earAt:[kind==='lop'?.14:.07,.42,.03],noseAt:[0,ny,nz-.02]})}

/** The cat, a question mark: a wide cushion of a head, far wider than tall, low ears at the corners, one of them with a bite out of it. */
function cat(c){const l=c.look||{},p=pal(c),flat=l.muzzle==='flat',puffy=l.muzzle==='puffy',ex=.12,ey=.226,ez=flat?-.142:-.132,my=flat?.142:.128,kind=['pointy','round','tufted'].includes(l.ears)?l.ears:'pointy',pf=puffy?1.2:1,mz=flat?-.168:-.196,tip=mz-.042;
 const rows=kind==='round'?[[.15,.29,.02,.1,.042,.2,.2,-1],[.186,.352,.012,.096,.04,.3,.5,-1],[.212,.388,-.022,.086,.037,.4,.95,-.6],[.224,.38,-.07,.07,.034,.45,1,.1],[.226,.345,-.108,.052,.031,.45,.8,.5],[.226,.318,-.124,.038,.028,.45,.8,.6]]:[[.158,.3,.012,.108,.044,.24,0,-1],[.192,.37,.012,.1,.041,.26,0,-1],[.226,.44,.016,.076,.037,.28,0,-1],[.254,.5,.022,.048,.032,.28,0,-1],[.268,.532,.026,.028,.027,.28,0,-1]].map((r,i,A)=>tall(A,c.earUp,.4)[i]),ear=leaf(rows,kind==='round'?null:[.56,.8],5,kind==='round');
 const f=F(0,(X,y,z,x)=>{let d=el(X,y,z,0,.232,.016,.284,.178,.2);d=smin(d,el(X,y,z,0,.122,.004,.25,.11,.168),.09);d=smin(d,el(X,y,z,.158*pf**.5,.128,-.038,.116*pf,.088*pf,.108),.06);d=smin(d,cap(X,y,z,0,.02,.012,0,-.09,.004,.074,.068),.045);d=smin(d,el(X,y,z,.062,.33,.12,.075,.06,.06),.05); // two soft bumps behind the ears
  // two fat points of cheek fur a side
  let t=cap(X,y,z,.2,.158,-.012,.345*pf**.4,.112,.026,.078*pf,.013);t=smin(t,cap(X,y,z,.17,.1,-.02,.296*pf**.4,.022,.01,.07*pf,.013),.01);d=smin(d,t,.05);
  d=smin(d,cap(X,y,z,.055,.3,-.17,.165,.318,-.12,.02,.02),.05);d=smax(d,-el(X,y,z,ex+.004,ey,-.224,.072,.062,.054),.034);
  d=smin(d,cap(X,y,z,0,.26,-.18,0,my+.04,mz-.012,.026,.026),.05);
  d=smin(d,el(X,y,z,.036*pf,my,mz,.052*pf,.042*pf,.05),.026);d=smin(d,el(X,y,z,0,my-.044,mz+.006,.052*pf,.027,.046),.024);
  d+=.007*bell(X,.005)*st(mz-.02,mz-.034,z)*st(my-.03,my-.012,y)*st(my+.03,my+.016,y);
  if(naked)return d;let e=ear(X,y,z);if(e<.05){if(x<0&&kind!=='round')e=smax(e,-(hypot(X-.318,y-.405)-.046),.014);/* the bite */d=smin(d,e,.03)}return d}),bare=(...q)=>{naked=true;const d=f(...q);naked=false;return d};let naked=false;
 const top=.424,nk=l.nose==='button'?1.3:.92,ni=l.nose==='button'?'pointy':l.nose,ny=my+.036,nz=sit(f,ni,ny,nk),spots=[[-.07,.385,-.13,.052],[.055,.41,-.07,.034],[.2,.315,-.09,.042],[.275,.2,-.03,.05],[-.27,.24,-.01,.056],[.03,.24,.21,.075],[-.15,.32,.13,.055],[.17,.12,.14,.05],[.24,.46,.03,.035]];
 const cu=cupPaint(ear),paint=[p.plain?null:{m:F(0,(X,y,z)=>{if(z>-.02)return-1;const w=.086*pf-hypot(X*.82,(y-my+.012)*1.12),ch=.1*pf-hypot((X-.15*pf**.5)*.8,(y-.085)*1.15);return min(max(w,ch,.03-hypot(X*1.5,(y-my-.05)*.5),p.m==='socks'?min(.03+.014*st(.28,.42,y)-X,y-my):-1/* a blaze from the nose to the crown: white socks belong to a white blaze */),-.03-z)}),c:p.mz,fine:.013},...marks(p,{ex,ey,top,wide:.42,drip:.318,bars:[[.205,.11],[.14,.1]],bz:-.03,spots}),
  p.m==='socks'||p.m==='mask'?{m:F(0,(X,y,z)=>ear(X,y,z)<.03?min((E[3]-.52)*.25,.02):-1),c:p.c2,fine:.013}:null,kind==='round'?null:{m:F(0,(X,y,z)=>cu(X,y,z)),c:p.inn,fine:.013}];
 const front=seek(f),X=[],wh=p.L>.62&&p.plain===false?0x6a5a5e:0xfffaf2;for(const s of SIDES)for(let i=0;i<2;i++){const y=my+.008-i*.022,x0=.062*pf,a=.16-i*.34,P=[],n=6;for(let j=0;j<=n;j++){const t=j/n;P.push([s*(x0+t*.165),HY+y+a*t*.15-.028*t*t,front(x0,HY+y)+.004-.012*sin(t*PI)+.075*t*t])}X.push({g:li=>tube(li?P.filter((_,j)=>j%2===0):P,(li?P.filter((_,j)=>j%2===0):P).map((_,j,a)=>.0062*(1-.72*j/(a.length-1))),li?3:5),c:wh,s:FAB.gloss,bone:B.head,ao:false,small:1})}
 const more=[nose(ni,ny,nz,nk,p.L<DIM?0x8a4a54:0xd8606c,'catnose '+l.nose+l.muzzle)];
 if(kind==='tufted'){// a brush on each tip and fluff in the cup
  const T=[];for(const s of SIDES){for(const[a,b,w]of[[0,.115,.026],[-.02,.055,.02],[.022,.06,.02]])T.push([[s*(.25+a*.3),.488,.028,w*.8],[s*(.272+a*.9),.52+b*.45,.034,w*.85],[s*(.296+a*1.3),.52+b,.05,.005]]);for(const[a,b,w]of[[-.036,.1,.026],[.002,.135,.028],[.036,.09,.024]])T.push([[s*(.172+a*.8),.325,-.006,w],[s*(.19+a*1.1),.33+b*.55,-.032,w*.85],[s*(.212+a*.9),.33+b,-.026,.006]])}const t=fluff(T,'cattuft',mixHex(p.plain?p.co:p.c2,0xfffaf0,.25));delete t.bone;t.weigh=(x,y,z,w)=>{const k=st(.328,.397,y-HY);w[x<0?B.earL:B.earR]=k;w[B.head]=1-k};more.push(t)}
 return finish({ear:(x,y,z)=>ear(abs(x),y,z),bare,roots:[rows[0],mirror(rows)[0],rows[1],mirror(rows)[1]],stiff:kind==='round'?.25:1/* a folded ear lies on the head and only twitches */,dream:p.m==='stripes'?null:['fish',{x:-.015,y:.225,low:.062,rot:.2,k:1.45,thread:p.L>.6?0x24407a:0xfff0d6}],name:'cat '+[kind,l.muzzle,p.m],p,f,b:room([-.4,-.09,-.28,.4,.47,.26],rows,mirror(rows)),h:.0114,paint,extras:X,tint:shade(p,{top,ex,ey,r:.07,bx:.17,by:.13}),more,
  face:{ex,ey,ez,r:.068,sc:[1.06,1.06,1],tilt:.13,lidc:mixHex(p.co,p.deep,.3),mx:0,my:my-.022,mw:.056*pf,jaw:my-.068,browY:.326,yaw:.26},skull:{c:[0,.22,.014],r:[.284,.19,.2]},line:{y:.336,rx:.222,rz:.166,z:.016},ears:'top',earAt:[rows[0][0],rows[0][1],rows[0][2]],noseAt:[0,ny,nz-.02]})}

/** Fat locks grown together, from a list of [[x,y,z,r] x 3] (Y from the joint). */
function fluff(list,name,hex){const L=list.map(p=>{const q=flow(p,3);let b=[9,9,9,-9,-9,-9];for(const v of q)for(let i=0;i<3;i++){b[i]=min(b[i],v[i]-v[3]);b[i+3]=max(b[i+3],v[i]+v[3])}return{q,b}}),bb=[9,9,9,-9,-9,-9];for(const l of L)for(let i=0;i<3;i++){bb[i]=min(bb[i],l.b[i]-.012);bb[i+3]=max(bb[i+3],l.b[i+3]+.012)}bb[1]+=HY;bb[4]+=HY;
 return{name,f:(x,y0,z)=>{const y=y0-HY;let d=.2;for(const{q,b}of L){const o=max(b[0]-x,x-b[3],b[1]-y,y-b[4],b[2]-z,z-b[5]);if(o>.03){d=min(d,o);continue}for(let i=0;i<q.length-1;i++){const a=q[i],c=q[i+1];d=smin(d,cap(x,y,z,a[0],a[1],a[2],c[0],c[1],c[2],a[3],c[3]),.01)}}return d},b:bb,h:.0092,c:hex,s:FAB.flock,bone:B.head,e:.003,keep:.6,uv:(x,y,z)=>[x+z,y]}}

/** The dog, a doorman: a square head, a snout like a loaf tin with cheeks that hang over the edge, a big wet nose, ears that move more than he does. */
function dog(c){const l=c.look||{},p=pal(c),M={long:[.104,.07,-.365,.142,.0],short:[.104,.066,-.262,.142,0],jowls:[.112,.07,-.3,.145,1]}[l.muzzle]||[.104,.07,-.365,.142,0],[mw,mh,tip,my,dr]=M,ex=.098,ey=.258,ez=-.132,kind=['floppy','pointy','button'].includes(l.ears)?l.ears:'floppy';
 const hang=[[.115,.37,.045,.075,.045,.2,.6,-1],[.186,.418,.036,.076,.042,.3,.9,-.5],[.26,.4,.02,.08,.037,.55,.55,-.6],[.31,.29,.002,.094,.036,.66,.05,-.75],[.328,.15,-.016,.104,.035,.66,0,-.75],[.324,.02,-.032,.096,.033,.66,-.05,-.75],[.314,-.05,-.04,.058,.029,.66,-.1,-.75]],
  flung=[[.115,.37,.045,.075,.045,.2,.6,-1],[.188,.424,.036,.076,.042,.2,.9,-.6],[.266,.428,.024,.078,.037,.3,.7,-.7],[.334,.36,.008,.092,.036,.35,.45,-.8],[.386,.26,-.008,.102,.035,.4,.3,-.85],[.44,.17,-.018,.092,.033,.3,.4,-.85],[.482,.125,-.02,.054,.029,.2,.5,-.85]],
  rows={floppy:hang,pointy:tall([[.125,.36,.03,.072,.034,.2,0,-1],[.15,.44,.03,.07,.032,.2,0,-1],[.175,.54,.036,.048,.028,.22,0,-1],[.192,.61,.044,.022,.021,.22,0,-1],[.198,.636,.047,.01,.014,.22,0,-1]],c.earUp,.3),button:[[.13,.37,.03,.07,.034,.25,.2,-1],[.17,.446,.03,.072,.032,.3,.5,-1],[.206,.478,-.002,.068,.03,.4,1,-.5],[.23,.442,-.05,.06,.027,.6,.8,-.3],[.242,.376,-.085,.036,.024,.75,.5,-.4],[.244,.345,-.096,.016,.018,.75,.4,-.4]]}[kind];
 const R=leaf(rows,kind==='pointy'?[.6,.8]:null,5,kind==='button'),L=kind==='floppy'?leaf(mirror(flung),null):null,ear=(x,y,z)=>L&&x<0?L(x,y,z):R(abs(x),y,z);
 const f=F(0,(X,y,z,x)=>{let d=box(X,y,z,0,.27,.016,.2,.182,.186,.14);d=smin(d,el(X,y,z,0,.13,.004,.205,.12,.168),.09);d=smin(d,el(X,y,z,.135,.12,-.06,.082,.076,.085),.06);d=smin(d,cap(X,y,z,0,.03,.02,0,-.09,.004,.086,.076),.05);d=smin(d,cap(X,y,z,0,.11,.168,.1,.128,.126,.042,.026),.008); // loose skin in the neck
  d=smin(d,el(X,y,z,.088,.342,-.158,.052,.03,.036),.036);                                    // brow buttons, they do most of the talking
  d=smax(d,-el(X,y,z,ex+.003,ey,-.222,.062,.058,.05),.032);
  const Lm=(-.13-tip)/2;d=smin(d,box(X,y,z,0,my+.018,-.13-Lm,mw*.84,mh,Lm+.03,.056),.05);d=smin(d,cap(X,y,z,0,.268,-.14,0,my+.056,tip+.07,.05,.034),.05);   // the tin
  d=smin(d,el(X,y,z,mw*.6,my-.028-.018*dr,tip+.075,mw*.56,.05+.018*dr,.074),.024);         // cheeks over the edge
  d=smin(d,el(X,y,z,0,my-.07,tip+.095,.05,.024,.06),.014);
  d+=.008*bell(X,.0055)*st(tip+.07,tip+.045,z)*st(my-.05,my-.02,y)*st(my+.05,my+.03,y);
  if(naked)return d;const e=ear(x,y,z);return e<.05?join(d,e,.03,kind==='floppy'?.24:kind==='button'?.55:9):d}),bare=(...q)=>{naked=true;const d=f(...q);naked=false;return d};let naked=false;
 const top=.452,ny=my+.074,nz=sit(f,l.nose,ny,1.7),spots=[[-.085,.41,-.13,.054],[.125,.43,-.06,.04],[.2,.2,-.04,.05],[-.205,.16,-.03,.052],[.03,.26,.21,.075],[-.13,.38,.12,.055],[.16,.12,.14,.05],[.3,.16,-.03,.06],[.3,.0,-.04,.04],[-.37,.3,0,.055],[-.45,.17,-.02,.04]];
 const cu=cupPaint(R),earC=mixHex(p.m==='none'?p.co:p.L>.82?p.c2:p.co,p.L<.3?0xc8a890:0x3a160c,p.L<.3?.2:.42);
 // the saddle: his ears' colour runs over the back of the head, the blaze ends in it
 const saddle=p.m==='belly'||p.m==='patch'?{m:F(0,(X,y,z,x)=>min(z-.03+.1*st(.33,.45,y),y-.098-.012*sin(x*38+.6)-.008*sin(x*71),max(X-.026+.05*st(.02,.09,z),z-.06))),c:earC,fine:.013}:null;
 const paint=[saddle,p.plain?null:{m:F(0,(X,y,z)=>{if(z>-.03)return-1;/* snout, and a blaze that runs up between the eyes and gets lost on the crown */const s=min(mw+.022+.02*dr-hypot(X*.9,(y-my+.008+.022*dr)*1.05),-.1-z),b=p.m==='stripes'||p.m==='spots'?-1:min(.032+.012*st(.3,.42,y)-X,y-my,.05+top-y);return max(s,b)}),c:p.mz,fine:.013},...marks(p,{ex,ey,top,wide:.236,drip:.35,bars:[[.21,.11],[.14,.1]],bz:-.02,spots}),
  kind==='pointy'?{m:F(0,(X,y,z)=>cu(X,y,z)),c:p.inn,fine:.013}:p.m==='none'||p.m==='spots'?null:{m:F(0,(X,y,z,x)=>ear(x,y,z)<.03?min((E[3]-.2+.02*sin(E[1]*4))*.25,.02):-1),c:p.m==='socks'||p.m==='mask'?p.c2:earC,fine:.013},kind==='pointy'&&(p.m==='socks'||p.m==='mask')?{m:F(0,(X,y,z)=>ear(X,y,z)<.03?min((E[3]-.55)*.25,.02):-1),c:p.c2,fine:.013}:null,
  // freckles where whiskers would grow
  {m:F(0,(X,y,z)=>{if(z>tip+.13)return-1;let d=-1;for(const[a,b]of[[.052,-.008],[.074,-.02],[.05,-.034]])d=max(d,.0058-hypot(X-a*mw/.098,y-my-b));return d}),c:mixHex(p.mz,luma(p.mz)<.3?0xd0b0a0:0x3a1c14,.62),fine:.008}];
  const left=mirror(kind==='floppy'?flung:rows);
 return finish({ear,bare,roots:[rows[0],left[0],rows[1],left[1]],dream:['bone',{x:0,y:.262,rot:.32,k:1.38,thread:0x7a4a2c}],name:'dog '+[kind,l.muzzle,p.m],p,f,b:room([-.26,-.09,tip-.04,.26,.49,.26],rows,mirror(kind==='floppy'?flung:rows)),h:.0116,paint,tint:shade(p,{top,ex,ey,r:.062,bx:.15,by:.135,folds:[.155]}),more:[nose(l.nose,ny,nz,1.7,p.L<.2?0x3a2a30:0x231518,'dognose '+l.nose+l.muzzle)],
  face:{ex,ey,ez,r:.06,sc:[1,1.12,1],tilt:-.1,lidc:mixHex(p.co,p.deep,.3),mx:0,my:my-.034-.012*dr,mw:mw*.82,jaw:my-.094,browY:.352},skull:{c:[0,.255,.014],r:[.205,.2,.192]},line:{y:.37,rx:.18,rz:.166,z:.016},ears:kind==='pointy'?'top':'side',earAt:[.14,.4,.036],noseAt:[0,ny,nz-.028]})}
export const HEAD={bear,bunny,cat,dog};
export default HEAD;
