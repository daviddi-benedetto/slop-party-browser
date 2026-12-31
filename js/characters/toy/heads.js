// Heads of the people and of the fox, by Dario. Forehead, cheeks, eye beds, nose, ears and chin are ONE skin. HEAD[race](c) -> what CONTRACT.md says; no eyeballs, lids, brows, mouth (face.js) and no hair in here.
// Plain numbers only, no three.js: runs in the worker. strands, flow and mixHex are used by others too.
import {sqrt,abs,min,max,sin,cos,PI,TAU,cl,st,mix,bell,smin,smax,el,cap,box,exp,atan2,hypot,sign} from './core.js';import {FAB,lin} from './sew.js';import {B,JOINT} from './body.js';import {sewnOn,bareBack} from './sewnon.js';import {covered} from './heads_b.js';
const HY=JOINT.head[1],tri=x=>abs(((x%1)+1)%1*2-1);
/** Many tapered limbs at once (locks of hair, a tail): segs = [[ax,ay,az,bx,by,bz,ra,rb],…], k = how deep the grooves between them close. */
export function strands(list,k,k2=.004){const L=list.map(p=>{const s=[];for(let i=0;i<p.length-1;i++)s.push([...p[i].slice(0,3),...p[i+1].slice(0,3),p[i][3],p[i+1][3]]);let c=[0,0,0],n=0;for(const q of p){n++;for(let i=0;i<3;i++)c[i]+=q[i]}c=c.map(v=>v/n);return{s,c,R:max(...p.map(q=>Math.hypot(q[0]-c[0],q[1]-c[1],q[2]-c[2])+q[3]))}});
 return(x,y,z)=>{let d=1;for(const l of L){const q=Math.sqrt((x-l.c[0])**2+(y-l.c[1])**2+(z-l.c[2])**2)-l.R;if(q>d+k)continue;let e=9;for(const s of l.s){const v=cap(x,y,z,s[0],s[1],s[2],s[3],s[4],s[5],s[6],s[7]);e=smin(e,v,k2)}d=smin(d,e,k)}return d}}
/** Smooth curve through points with a radius each. */
export function flow(p,n=6){const o=[];for(let i=0;i<p.length-1;i++){const a=p[max(0,i-1)],b=p[i],c=p[i+1],d=p[min(p.length-1,i+2)];for(let j=0;j<n;j++){const t=j/n,t2=t*t,t3=t2*t;o.push(b.map((v,q)=>.5*(2*v+(c[q]-a[q])*t+(2*a[q]-5*v+4*c[q]-d[q])*t2+(3*v-a[q]-3*c[q]+d[q])*t3)))}}o.push(p[p.length-1]);return o}
const mul=(c,h,t)=>{const q=lin(h);for(let i=0;i<3;i++)c[i]+=(q[i]-c[i])*t};

/** Two colours mixed, t = how much of the second. */
export function mixHex(a,b,t){let r=0;for(const s of[16,8,0])r|=Math.round(mix(a>>s&255,b>>s&255,t))<<s;return r}

// ---- people ------------------------------------------------------------------------------------------------------------
// Vinyl toys for a child to love: an upright skull, big clear eyes set low and wide in soft beds, apple cheeks, a small nose and a small chin. The six differ in outline only; no feature is ever large enough to make fun of anybody, so every nose, mouth and skin goes with every head.
// Numbers are metres above the neck joint (y), front = -z. sk = skull [y,rx,ry,rz], jw = jaw [y,rx,ry,rz,z], ck = cheek [x,y,z,rx,ry,rz], lo = the soft underside [y,rx,ry,rz,z], ch = chin [y,z,rx,ry,rz], nk = neck, ey/ex/r = eyes, ny = nose, my/mw = mouth, ear = [y,size,how far it stands off], bx = a soft box, tip = crown [y,rx,ry,rz]
const MEN={
 round:{up:.012,sk:[.265,.229,.197,.214],jw:[.152,.24,.144,.197,-.011],lo:[.08,.171,.094,.144,-.043],k:.12,ck:[.139,.12,-.107,.081,.066,.066],ch:[.017,-.139,.047,.028,.034],nk:.072,ey:.203,ex:.111,r:.062,ny:.147,my:.086,mw:.056,ear:[.178,.84,.5],tip:[.337,.161,.112,.155]},
 egg:{up:.02,sk:[.305,.233,.199,.227],jw:[.139,.178,.134,.173,-.017],lo:[.068,.128,.088,.123,-.054],k:.15,ck:[.113,.12,-.112,.071,.061,.059],ch:[.006,-.133,.036,.024,.032],nk:.064,ey:.21,ex:.107,r:.063,ny:.149,my:.085,mw:.049,ear:[.19,.82,.5],tip:[.385,.161,.112,.161]},
 square:{up:.01,sk:[.284,.199,.177,.199],jw:[.139,.214,.134,.188,-.011],lo:[.066,.18,.083,.144,-.048],bx:[.227,.216,.201,.195,.112],k:.07,ck:[.139,.12,-.12,.075,.061,.059],ch:[.011,-.148,.064,.03,.036],nk:.08,ey:.212,ex:.11,r:.06,ny:.152,my:.088,mw:.062,ear:[.19,.82,.4],tip:[.342,.161,.091,.15]},
 wide:{up:.01,sk:[.23,.263,.161,.205],jw:[.141,.285,.128,.197,-.011],lo:[.075,.214,.09,.144,-.043],k:.1,ck:[.169,.111,-.098,.086,.064,.068],ch:[.017,-.141,.058,.028,.036],nk:.078,ey:.186,ex:.126,r:.062,ny:.137,my:.076,mw:.058,ear:[.158,.82,.5],tip:[.278,.193,.112,.161]},
 long:{up:.022,sk:[.332,.195,.188,.201],jw:[.171,.193,.161,.184,-.013],lo:[.083,.161,.111,.144,-.043],k:.13,ck:[.12,.133,-.118,.073,.064,.059],ch:[0,-.139,.041,.024,.032],nk:.068,ey:.238,ex:.1,r:.059,ny:.178,my:.103,mw:.051,ear:[.214,.86,.5],tip:[.417,.128,.112,.134]},
 pear:{up:.008,sk:[.305,.173,.161,.18],jw:[.148,.248,.141,.199,-.011],lo:[.077,.205,.096,.155,-.043],k:.12,ck:[.152,.107,-.105,.086,.071,.071],ch:[.013,-.144,.054,.028,.036],nk:.08,ey:.209,ex:.105,r:.06,ny:.153,my:.091,mw:.06,ear:[.193,.84,.45],tip:[.37,.134,.108,.135]}};
/** Five small noses, as clay on a face whose front is at z = 0; potato is the only big one, a warm round berry. */
const NOSE={
 button:(X,x,y,z)=>smin(cap(X,y,z,0,.034,.012,0,.006,.0,.008,.014),el(X,y,z,0,0,-.01,.026,.022,.024),.018),
 potato:(X,x,y,z)=>smin(cap(X,y,z,0,.04,.014,0,.012,.004,.007,.012),el(X,y,z,0,0,-.019,.038,.034,.035),.014),
 long:(X,x,y,z)=>smin(smin(cap(X,y,z,0,.05,.01,0,.004,-.014,.012,.018),el(X,y,z,0,-.012,-.018,.023,.025,.024),.022),el(X,y,z,.017,-.014,-.002,.013,.013,.017),.012),
 wide:(X,x,y,z)=>smin(smin(cap(X,y,z,0,.034,.012,0,.006,.0,.009,.016),el(X,y,z,0,0,-.011,.027,.022,.024),.018),el(X,y,z,.024,-.004,-.003,.019,.0165,.02),.014),
 pointy:(X,x,y,z)=>smin(cap(X,y,z,0,.002,.008,0,.008,-.034,.024,.0115),cap(X,y,z,0,.042,.012,0,.012,-.016,.009,.012),.022)};
// tip x, y, z, and where it ends below
const NOSEAT={button:[0,0,-.034,-.022],potato:[0,0,-.055,-.033],long:[0,-.012,-.042,-.037],wide:[0,0,-.035,-.021],pointy:[0,.008,-.0455,-.02]};
export const HEAD={};
HEAD.human=c=>{const L=c.look||{},S=MEN[L.head]||MEN.round,HU=HY+S.up,nz=NOSE[L.nose]?L.nose:'button',N=NOSE[nz],NA=NOSEAT[nz],skin=c.skin??0xcf8d57,old=L.hairColor==='silver'||L.hairColor==='white'?1:0,lv=lin(skin),lum=lv[0]*.4+lv[1]*.6,dark=1-st(.12,.42,lum);
 const {ex,ey,ck,ch,jw,lo,sk,tip}=S,ny=S.ny+(nz==='potato'?.016:nz==='long'?.008:.004),a=1.05-S.ear[2]*.62,ca=cos(a),sa=sin(a),es=S.ear[1],ew=S.ear[0];
 // the bare egg of the head: what the side is at the height of the ear, and what the eyes are measured on
 const bare=(X,x,y,z)=>{let d=el(X,y,z,0,sk[0],.012,sk[1],sk[2],sk[3]);d=smin(d,smin(el(X,y,z,0,jw[0],jw[4],jw[1],jw[2],jw[3]),el(X,y,z,0,lo[0],lo[4],lo[1],lo[2],lo[3]),.07),S.k);if(S.bx)d=smin(d,box(X,y,z,0,S.bx[0],0,S.bx[1],S.bx[2],S.bx[3],S.bx[4]),.04);return smin(d,el(X,y,z,0,tip[0],.018,tip[1],tip[2],tip[3]),.07)};
 const face=(X,x,y,z)=>{const r=st(.09,-.09,x);let d=bare(X,x,y,z);
  d=smin(d,el(X,y,z,ck[0],ck[1]-.003*r,ck[2],ck[3]*(.98+.04*r),ck[4]*(.98+.04*r),ck[5]),.055);                                                                      // apple cheeks, one a touch fuller
  d=smin(d,el(X,y,z,0,ch[0],ch[1],ch[2],ch[3],ch[4]),.05);                                                                                                          // a small chin
  d=smin(d,cap(X,y,z,0,.05,.014,0,-.06-S.up,.004,S.nk,.077),.035);                                                                                                 // a short neck, straight into the collar
  if(z<.02){d=smin(d,cap(X,y,z,.04,ey+S.r*1.3,zb+.036,ex+.03,ey+S.r*1.22,zb+.056,.02,.016),.04);                                                                   // a soft brow bone
   d=smin(d,el(X,y,z,0,S.my,zm+.036,S.mw+.026,.042,.043),.04);                                                                                                    // the mound the mouth lies on
   d=smax(d,-el(X,y,z,ex,ey,zb-.026,S.r*1.16,S.r*1.12,.046),.026)}                                                                                                 // a bed for the eyes
  return d};
 let zb=-.17,zm=-.17;const R0=(fn,x,y,z0=-.5)=>{let z=z0;for(let i=0;i<60;i++){const d=fn(abs(x),x,y,z);if(d<.0006)break;z+=max(.0006,d*.75)}return z};
 zb=R0(bare,ex*.7,ey);{const b2=(X,x,y,z)=>smin(bare(X,x,y,z),el(X,y,z,0,ch[0],ch[1],ch[2],ch[3],ch[4]),.045);zm=R0(b2,0,S.my)}
 const zn=R0(face,0,ny),W=(X,y)=>{let x=.4;for(let i=0;i<50;i++){const d=face(x,x,y,.02);if(d<.0006)break;x-=max(.0006,d*.8)}return x},xe=W(0,ew),nk=nz==='potato'&&L.head==='wide'?1.08:1;
 /** An ear like a small bun: an egg-shaped plate close to the head, one fat rolled rim, one bowl, a soft lobe. */
 const ear=(x,y,z)=>{const X=abs(x)-xe+.012,Z=z-.014,p=(X*ca+Z*sa)/es,n=(X*sa-Z*ca)/es,q=(y-ew-(x>0?.002:-.002))/es;if(p<-.06)return 1;
  const u=(p-.028)/(1+.2*cl(q/.07,-1,1)),e=(hypot(u/.04,q/.056)-1)*.042;let d=smax(e,abs(n+.002)-.019,.014);
  d=smax(d,-el(p,q,n,.026,.004,.026,.0225,.034,.02),.012);d=smin(d,hypot(e+.0135,n-.003)-.0185,.01);d=smin(d,el(p,q,n,.016,-.048,0,.022,.02,.02),.016);return d*es};
 const f=(x,y0,z)=>{const y=y0-HU,X=abs(x);let d=face(X,x,y,z);
  if(z<-.08&&X<.1&&y<ny+.1&&y>ny-.09)d=smin(d,N(X/nk,x/nk,(y-ny)/nk,(z-zn)/nk)*nk,.012);
  if(old&&z<-.05){const m=ny-.004-y,g=X-(S.mw*1.12+.006+.3*m);if(m>-.02&&m<.09)d+=.0042*bell(g,.0125)*st(-.015,.012,m)*st(.085,.04,m)}                             // the fold that a life of laughing leaves
  if(X>.09&&abs(y-ew)<.12)d=smin(d,ear(x,y,z),.014);return d};
 // laugh lines that fan out from the outer corner of each eye
 const laugh=(X,y)=>{const u=X-ex-S.r*1.02,v=y-ey-.002;if(u<.006||u>.05)return 1;return min(abs(v-.012-u*.42),abs(v+.004+u*.12))+max(0,u-.034)*.6};
 const nose=[NA[0]*nk,ny+NA[1]*nk,zn+NA[2]*nk],low=ny+NA[3]*nk,my=min(S.my,low-.02)-({stache:.008,handlebar:.008,walrus:.02,goatee:.006,short:.004,full:.008,wizard:.01}[L.beard]||0);
 const M=c.mix||mixHex,warm=M(skin,M(0xe8503c,0xb8482c,dark),.5-.12*dark),lit=M(skin,M(0xffd9a0,0xe8a066,dark),.5),deep=M(skin,0x5a2416,.5);
 const head={name:'head',f,b:[-.35,HY-.1,-.34,.35,HU+.6,.25],h:.0112,c:skin,s:FAB.skin,e:.003,keep:1.2,paint:old?[{m:(x,y0,z)=>{const y=y0-HU,X=abs(x);return z>-.04||abs(y-ey)>.05?-1:.0038-laugh(X,y)},c:M(skin,deep,.45),fine:.0068,rounds:3}]:[],
  care:(x,y,z)=>z<-.1&&y>HU-.02&&y<HU+.33?4:abs(x)>xe?2.5:1,
  tint:(x,y0,z,r,q)=>{if(r)return;const y=y0-HU,X=abs(x),fr=st(.03,-.06,z);
   // hand painted: warm cheeks, nose, chin and ears; light where a lamp would catch the forehead, the bridge of the nose and the cheekbones; shade under the jaw, and a thin one round the eyes
   mul(q,warm,fr*(.62*bell(hypot(X-ck[0]*1.02,(y-ck[1]-.008)*1.15),.042)+.45*bell(hypot(x,y-nose[1],(z-nose[2])*.8),.03)+.2*bell(hypot(x,y-ch[0]),.03))+.6*st(xe-.004,xe+.025,X)*bell(y-ew,.07));
   mul(q,lit,fr*(.14*dark+.5*bell(hypot(x*.7,y-ey-.15),.075)+.3*bell(hypot(x*2.2,y-ny-.03),.03)+.3*bell(hypot(X-ex-.05,(y-ny-.02)*1.7),.035))*(.4+.8*dark));
   mul(q,deep,(1-.45*dark)*(.26*fr*bell(hypot(X-ex,(y-ey)*1.1),S.r*1.1)+.4*st(.01,-.06,y)*st(-.13,-.02,z)));mul(q,warm,.3*fr*bell(hypot(x*.6,y-low+.003),.012))}};
 const front=(x,y)=>{let z=-.45;for(let i=0;i<70;i++){const d=face(abs(x),x,y-HU,z);if(d<.0006)break;z+=max(.0006,d*.75)}return z};
 return shell({y0:HU,pieces:[head],extras:[],f,front,ears:'side',earAt:[xe+.012,HU+ew,.02],lobe:[xe+.016*es*ca-.004,HU+ew-.056*es,.014+.016*es*sa],muzzle:nose[2],old,
  face:{ex,ey:HU+ey,r:S.r,sc:[1,1.08,1],tilt:-.04,lidc:M(skin,0x7a3420,.2),mx:0,my:HU+my,mw:S.mw,jaw:HU+ch[0]-ch[3],browY:HU+ey+S.r*1.1+.03,nose:[nose[0],HU+nose[1],nose[2]],low:HU+low,cheek:[ck[0]*1.04,HU+ck[1]+.006,.044]}},ey+.16)};
/** What the others need from a head, measured on the clay itself: the eyes' depth, the skull as an egg, the ring a hat sits on. */
function shell(h,ring,tilt=.1){const f=h.bare||h.f,F=h.face,go=(p,d,n=70)=>{let t=0;for(let i=0;i<n;i++){const v=f(p[0]+d[0]*t,p[1]+d[1]*t,p[2]+d[2]*t);if(v<.0006)break;t+=max(.0006,v*.8)}return t},y=h.y0+ring;
 const wide=y=>{const a=-.5+go([-.5,y,.02],[1,0,0]),b=.5-go([.5,y,.02],[-1,0,0]);return[(a+b)/2,(b-a)/2]},deepz=(x,y)=>{const a=-.5+go([x,y,-.5],[0,0,1]),b=.5-go([x,y,.5],[0,0,-1]);return[(a+b)/2,(b-a)/2]};
 F.front=h.front||((x,y)=>{let z=-.5;for(let i=0;i<70;i++){const d=h.f(x,y,z);if(d<.0006)break;z+=max(.0006,d*.75)}return z});if(F.ez===undefined)F.ez=F.front(F.ex+(F.shift||0),F.ey)+F.r*.62;
 const[lx,rx]=wide(y),[lz,rz]=deepz(lx,y);h.line={y,rx,rz,x:lx,z:lz,tilt};const top=HY+.9-go([lx,HY+.9,lz],[0,-1,0]),yc=y-.07,[cx,wx]=wide(yc),[cz,wz]=deepz(cx,yc);h.skull={c:[cx,yc,cz],r:[wx,top-yc,wz],top};return h}

/** Ears of the fox: length, half width, foot x, foot y, how far they lean out, roundness of the tip. Muzzle: tip z, tip y, thickness of the tip, thickness of the root. */
const FOXEAR={pointy:[.275,.083,.126,.352,.25,.014],big:[.335,.118,.136,.315,.46,.034],small:[.15,.082,.128,.372,.32,.036]},FOXNOZ={long:[-.352,.166,.037,.1],short:[-.272,.156,.05,.104],sly:[-.334,.212,.029,.098]};
/** The fox: a flame. Three points of fur on each cheek (the middle one the longest: the slime's drips, blown sideways), a wedge of a snout, one ear that listens to somebody else. */
HEAD.fox=c=>{const L=c.look||{},E=(q=>c.earUp?[q[0]*(1+.24*c.earUp),q[1]*(1+.1*c.earUp),q[2]+(c.earUp>1.2?.03:0),q[3],q[4]+(c.earUp>1.2?.12:0),q[5]]:q)(FOXEAR[L.ears]||FOXEAR.pointy),[MZ,MY,mr,mR]=FOXNOZ[L.muzzle]||FOXNOZ.long,mk=L.marks||'belly',co=c.coat??0xe0601f,c2=c.coat2??0xfff0d6,M=c.mix||mixHex,lum=h=>((h>>16&255)*.3+(h>>8&255)*.59+(h&255)*.11)/255,LC=lum(co),HF=HY+.012,
 ex=.09,ey=.232,r=.056,plain=mk==='none'||mk==='mask'||mk==='patch',pale=plain?M(co,LC<.43?M(co,0xffffff,.45):0xfff2e0,LC<.43?.2:.34):c2,dark=M(co,0x20100c,.8),tipc=mk==='socks'||mk==='mask'?c2:LC<.43?M(co,0xffffff,.22):dark,lit=M(co,LC>.75?0xffffff:0xffb45a,.55),deep=M(co,LC>.75?0x9a7f95:LC>.45?0x7a1f10:0x140a12,.5),blush=LC<.43?0xc05a50:0xff8272,inner=M(pale,LC<.43?0xb8686a:0xf0a184,.45),lean=y=>.05*(y-ey)*st(0,.08,y);
 // every ear in its own frame: across, along, front to back. The left one (under the big eye) hangs out further and turns away
 const frame=s=>{const a=E[4]+(s<0?.17:0),t=s<0?.4:.12;return[cos(a),sin(a),cos(t),sin(t)]},FR=[frame(-1),frame(1)],Q=[0,0,0],cone=(x,y,z)=>{const s=x<0?-1:1,F=FR[s<0?0:1],u=abs(x)-E[2],v=y-E[3],U=u*F[0]-v*F[1],V=u*F[1]+v*F[0],Z=z-.02,b=.55*max(0,V)*(s<0?.35:.12);Q[0]=U*F[2]+Z*F[3];Q[1]=V;Q[2]=Z*F[2]-U*F[3]+b*.3;return Q};
 const skull=(X,x,y,z)=>{let d=el(X,y,z,0,.268,.015,.218,.19,.2);d=smin(d,el(X,y,z,0,.146,0,.236,.126,.172),.1);const k=1+.06*st(.05,-.05,x);// cheek points: rounded ends, like everything of ours that drips
  let t=cap(X,y,z,.15,.172,-.045,.268*k,.158,.02,.07,.027);t=smin(t,cap(X,y,z,.14,.118,-.055,.282*k,.074,.004,.068,.027),.014);t=smin(t,cap(X,y,z,.11,.074,-.06,.196*k,.006,-.024,.06,.0245),.014);d=smin(d,t,.036);
  return smin(d,cap(X,y,z,0,.02,.012,0,-.09,.004,.074,.077),.04)};
 const f=(x0,y0,z)=>{const y=y0-HF,x=x0-lean(y),X=abs(x);let d=skull(X,x,y,z);
  d=smin(d,cap(X,y,z,.045,.3,-.166,.15,.334,-.118,.024,.02),.06);d=smax(d,-el(X,y,z,ex+.003,ey,-.222,.06,.054,.052),.032);                       // slanted brow, eye beds
  if(z<.02){d=smin(d,cap(X,y*1.05,z,0,.155*1.05,-.11,0,MY*1.05,MZ,mR,mr),.05);d=smin(d,el(X,y,z,.031,MY-.044,MZ+.06,.044,.034,.06),.028);                 // the wedge, two whisker cushions
   d=smin(d,el(X,y,z,0,MY-.088,MZ*.45-.082,.054,.034,.082),.034)}                                                                                      // chin
  if(y>.26){const q=cone(x,y,z),U=q[0],V=q[1],Z=q[2],l=E[0],w=E[1];let e=cap(U,V,Z*1.75,0,.01,0,0,l,.0,w,E[5])/1.55;e=smax(e,-cap(U,V,(Z+.036)*1.5,0,.03,0,0,l*.84,.0,w*.7,E[5]*.6)/1.45,.013);d=smin(d,e,.032)}return d};
 const F=fn=>(x0,y0,z)=>{const y=y0-HF,x=x0-lean(y);return fn(abs(x),x,y,z)},ny=MY+.013,nz=MZ-mr+.0115,my=MY-.07,mz=-.13;
 const mask=F((X,x,y,z)=>{if(z>.13||y>.3)return-1;const zz=.011*(tri(X*12)-.5)*2*st(.11,.17,X),t=st(-.18,-.265,z),l=mix(.13+.062*st(.05,.13,X)+.03*st(.2,.29,X)-zz,MY+.018-.3*max(0,.034-X),t)-2.2*max(0,z-.04+.012*tri(y*17))**1.25;return(l-y)*.8}),
  inn=F((X,x,y,z)=>{if(y<.28)return-1;const[U,V,Z]=cone(x,y,z),l=E[0];return min(E[1]*.6*max(0,1-V/(l*.98))**.65-abs(U),V-.055,l*.93-V,-Z)}),tip=F((X,x,y,z)=>{if(y<.3)return-1;const[U,V,Z]=cone(x,y,z);return V-E[0]*.72-.02*tri(atan2(Z,U)+.2)});
 const P=[{m:mask,c:pale,fine:.013},{m:tip,c:tipc,fine:.012},{m:inn,c:inner,fine:.012}];
 if(mk==='patch')P.push({m:F((X,x,y,z)=>{if(z>.02)return-1;const a=atan2(y-ey,x+ex);return min(.092+.01*sin(a*3+1)-hypot((x+ex+.01)*.98,(y-ey-.012)*.9),.01-z)}),c:c2,fine:.012});
 if(mk==='mask')P.push({m:F((X,x,y,z)=>min(ey+.056+.03*st(.05,.17,X)-y,y-ey+.048-.04*st(.09,.22,X)+.012*st(.05,0,X),.06-z,(.235-X)*.8)),c:c2,fine:.013});
 if(mk==='stripes')P.push({m:F((X,x,y,z)=>{const D=(cx,w,to)=>y>to?w-abs(x-cx):w-hypot(x-cx,y-to);const d=y<.3||z>.1?-1:max(D(0,.021,.345),D(.064,.017,.384),D(-.064,.017,.398)),b=z<-.02||y>.34?-1:min(.0165-abs(y-.27-.5*(z-.05)),X-.1,z+.02),e=z<-.02||y>.34?-1:min(.0165-abs(y-.195-.4*(z-.05)),X-.1,z+.02);return max(d,b,e)}),c:LC<.43?M(co,c2,.55):M(co,LC>.75?0x8a7f8e:0x5a1c10,.52),fine:.011});
 if(mk==='spots'){const S=[[.11,.4,-.08,.046],[-.15,.31,-.07,.04],[-.04,.44,.05,.052],[.18,.24,.09,.05],[-.18,.2,.1,.048],[.03,.27,.21,.056],[-.09,.35,.17,.04],[.02,.375,-.17,.028]];P.push({m:F((X,x,y,z)=>{let d=-1;for(const s of S)d=max(d,s[3]*(1+.1*sin(atan2(y-s[1],x-s[0]+z-s[2])*3+s[0]*40))-hypot(x-s[0],y-s[1],z-s[2]));return d}),c:c2,fine:.012})}
 const head={name:'head',f,b:[-.4,HY-.1,-.41,.4,HF+E[3]+E[0]+.08,.26],h:.0112,c:co,s:FAB.flock,e:.0032,keep:1.35,care:(x,y,z)=>z<-.11&&y>HY&&y<HY+.34?4:1,uv:(x,y,z)=>[x+z,y],paint:P.filter(Boolean),
  tint:(x0,y0,z,r,q)=>{const y=y0-HF,x=x0-lean(y),X=abs(x),fr=z<0?1:0;if(r===0){mul(q,lit,.5*st(.3,.45,y)*st(0,-.1,z)*st(.52,.44,y));mul(q,deep,.45*st(0,.2,z)*st(.4,.1,y)+.42*fr*bell(hypot(X-ex,(y-ey)*1.1),.056))}
   if(r===1)mul(q,blush,.5*fr*bell(hypot(X-.15,(y-.135)*1.25),.042));if(P[r-1]?.m===inn||r===4){const q3=cone(x,y,z);mul(q,deep,.55*st(.12,0,q3[1]))}}};
 // the ears hang on their own bones: an ear follows its bone from a little above the root, the skull under it stays with the head
 const hang=(x,y0,z,w,clay)=>{const n=st(.93,1,y0);let k=0;if(y0-HF>.3){const x1=x-lean(y0-HF),V=cone(x1,y0-HF,z)[1]/E[0];k=st(.06,.36,V);if(clay)k*=st(-.004,.022,skull(abs(x1),x1,y0-HF,z))}w[B.chest]=1-n;w[x<0?B.earL:B.earR]=n*k;w[B.head]=n*(1-k)};
 head.weigh=(x,y0,z,w)=>hang(x,y0,z,w,1);const root=s=>{const F=FR[s<0?0:1],V=.045;return[s*(E[2]+V*F[1])+lean(.4),HF+E[3]+V*F[0],.02]};
 // a wet nose in five sorts: [half width, height, how far apart its two halves sit, how far its point hangs down]
 const nk={button:[.024,.02,.014,.013],potato:[.033,.029,.017,.018],wide:[.028,.019,.027,.011],pointy:[.0165,.015,.009,.009],long:[.026,.022,.019,.024]}[L.nose]||[.024,.02,.014,.013],nf=(x0,y0,z)=>{const X=abs(x0-lean(ny)),y=y0-HF-ny;return smin(el(X,y,z,nk[2],.003,nz,nk[0],nk[1],.022),el(X,y,z,0,-nk[3],nz+.004,nk[0]*.7,nk[1]*.85,.018),.012)},w=nk[0]+nk[2]+.014;
 const nose={name:'nose',f:nf,b:[-w-.01,HF+ny-.055,nz-.034,w+.01,HF+ny+.045,nz+.034],h:.0082,c:LC<.12?0x4a2a2c:0x231518,s:FAB.gloss,bone:B.head,e:.002,keep:1};
 // tufts that grow out of the ears
 const T=[];for(const s of[-1,1]){const[ca,sa]=FR[s<0?0:1],k=E[0]/.285,o=(U,V,Z)=>[s*(E[2]+U*ca+V*sa)+lean(.4),E[3]-U*sa+V*ca+HF,.02+Z];for(const[u,l,g]of[[-.36,.1,.021],[-.02,.135,.023],[.33,.095,.021]])T.push(flow([[...o(u*E[1]*.95,.03,-.03),g],[...o(u*E[1]*1.1,.03+l*.5*k,-.05),g*.95],[...o(u*E[1]*.8,.03+l*k,-.04),.0055]],3))}
 const ff=strands(T,.007),fb=[9,9,9,-9,-9,-9];for(const l of T)for(const p of l)for(let i=0;i<3;i++){fb[i]=min(fb[i],p[i]-p[3]-.015);fb[i+3]=max(fb[i+3],p[i]+p[3]+.015)}
 const fluff={name:'earfluff',f:ff,b:fb,h:.01,c:pale,s:FAB.flock,weigh:(x,y0,z,w)=>hang(x,y0,z,w,0),e:.003,keep:.55,uv:(x,y,z)=>[x+z,y]};
 const h=shell({y0:HF,joints:{earR:root(1),earL:root(-1)},bare:(x0,y0,z)=>{const y=y0-HF,x=x0-lean(y);return skull(abs(x),x,y,z)},pieces:[head,nose,fluff],extras:[],f,ears:'top',earAt:[E[2]+.05,HF+E[3]+.06,.02],muzzle:nz-.02,
  face:{ex,ey:HF+ey,r,sc:[1,1.08,1],tilt:.07,lidc:M(co,0x5a1a0c,.28),mx:-.004,my:HF+my,mw:.084,jaw:HF+MY-.12,browY:HF+.33,nose:[lean(ny),HF+ny,nz],low:HF+MY-.016,cheek:[.152,HF+.14,.045]}},.352,.1);h.ears='top';
 // what a fox dreams of hangs too high, so it must be sour anyway (sewnon.js)
 if(bareBack(L)){const hid=covered(L);h.extras.push(...sewnOn('grapes',f,{x:0,y:HF+(hid?.17:.235),k:hid?1.05:1.3}))}return h};
