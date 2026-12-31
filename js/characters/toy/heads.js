// Heads of the people and of the fox, by Dario. Forehead, cheeks, eye beds, nose, ears and chin are ONE skin. HEAD[race](c) -> what .swarm/round2/toys.md says; no eyeballs, lids, brows, mouth (face.js) and no hair in here.
// Plain numbers only, no three.js: runs in the worker. strands, flow and mixHex are used by others too.
import {sqrt,abs,min,max,sin,cos,PI,TAU,cl,st,mix,bell,smin,smax,el,cap,box,exp,atan2,hypot,sign} from './core.js';import {FAB,lin} from './sew.js';import {B,JOINT} from './body.js';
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
// Family of the slime: a head is a dollop, never a ball. Heavy at the bottom, a soft tip that leans to one side, one cheek fuller than the other, a big warm nose and small deep-set eyes.
// Numbers are metres above the neck joint (y), front = -z. Six people: sk = skull [y,rx,ry,rz], jw = jaw [y,rx,ry,rz,z], ck = cheek [x,y,z,rx,ry,rz], ch = chin [y,z,rx,ry,rz], nk = neck, ey/ex/r = eyes, ny = nose, my/mw = mouth, ear = [y,size,how far it stands off], bw = brow bone, old = years in the face without white hair
const MEN={
 round:{up:.022,sk:[.292,.184,.178,.188],jw:[.138,.224,.136,.178,-.012],k:.13,ck:[.128,.126,-.1,.082,.07,.07],ch:[.052,-.13,.052,.034,.038],nk:.064,ey:.222,ex:.082,r:.05,ny:.158,my:.09,mw:.056,ear:[.182,1.02,.95],bw:.6,old:0,tip:[.034,.425,.02,.075,.07,.08]},
 egg:{up:.045,sk:[.318,.2,.19,.204],jw:[.135,.146,.142,.155,-.018],k:.17,ck:[.098,.142,-.1,.055,.05,.055],ch:[.03,-.1,.055,.038,.05],nk:.056,ey:.214,ex:.076,r:.047,ny:.146,my:.076,mw:.045,ear:[.198,1.06,.8],bw:.7,old:.1,tip:[.034,.462,.02,.09,.07,.09]},
 square:{up:.016,sk:[.3,.17,.165,.18],jw:[.12,.19,.12,.17,-.01],bx:[.23,.186,.216,.172,.085],k:.05,ck:[.13,.17,-.105,.05,.03,.05],ch:[.02,-.145,.088,.045,.05],nk:.088,ey:.24,ex:.08,r:.044,ny:.168,my:.086,mw:.066,ear:[.215,.9,.45],bw:1.5,old:.25,tip:[.03,.392,.02,.13,.062,.12]},
 wide:{up:.024,sk:[.25,.213,.162,.185],jw:[.118,.266,.12,.172,-.012],k:.12,ck:[.165,.105,-.085,.09,.066,.075],ch:[.026,-.12,.09,.036,.048],nk:.08,ey:.2,ex:.104,r:.047,ny:.14,my:.066,mw:.088,ear:[.165,.92,.9],bw:.9,old:.15,tip:[.05,.355,.02,.1,.07,.1]},
 long:{up:.07,sk:[.36,.154,.17,.176],jw:[.15,.148,.19,.158,-.012],k:.12,ck:[.1,.21,-.115,.045,.034,.045],ch:[-.004,-.115,.068,.05,.06],nk:.058,ey:.275,ex:.068,r:.042,ny:.188,my:.078,mw:.05,ear:[.235,1.18,.75],bw:1.05,old:.4,tip:[.03,.485,.02,.07,.07,.08],hollow:1},
 pear:{up:.012,sk:[.31,.155,.166,.17],jw:[.13,.178,.12,.165,-.01],k:.11,ck:[.142,.072,-.075,.098,.094,.1],ch:[.03,-.135,.058,.04,.048],nk:.088,ey:.235,ex:.074,r:.044,ny:.165,my:.083,mw:.056,ear:[.2,1.2,.7],bw:1,old:.55,tip:[.03,.43,.02,.07,.07,.08],chin2:1}};
/** Five noses, as clay on a face whose front is at z: n = the face's middle under the nose. Every one gives shape, tip, where it ends below, nostrils [x,y,z,r]. */
const NOSE={
 button:(X,x,y,z)=>smin(cap(X,y,z,0,.058,.012,0,.01,-.004,.013,.02),el(X,y,z,0,0,-.02,.039,.033,.036),.022),
 potato:(X,x,y,z)=>smin(smin(cap(X,y,z,0,.062,.012,0,.012,-.01,.015,.03),el(x,y,z,.004,-.006,-.036,.054,.045,.05),.028),el(X,y,z,.044,-.016,-.008,.028,.023,.028),.016),
 long:(X,x,y,z)=>smin(smin(smin(cap(X,y,z,0,.074,.008,0,.03,-.03,.016,.02),cap(X,y,z,0,.03,-.03,0,-.032,-.056,.02,.03),.02),el(X,y,z,0,-.006,-.012,.026,.05,.04),.03),el(X,y,z,.026,-.03,-.014,.02,.018,.026),.018),
 wide:(X,x,y,z)=>smin(smin(cap(X,y,z,0,.055,.014,0,.01,-.004,.016,.028),el(X,y,z,0,-.002,-.018,.042,.031,.036),.024),el(X,y,z,.046,-.009,-.008,.031,.025,.031),.014),
 pointy:(X,x,y,z)=>smin(smin(cap(X,y,z,0,.004,.006,0,.013,-.085,.031,.0125),cap(X,y,z,0,.07,.01,0,.017,-.05,.014,.014),.03),el(X,y,z,.021,-.01,-.008,.019,.016,.024),.018)};
const NOSEAT={button:[0,0,-.056,-.033,0],potato:[.004,-.006,-.086,-.052,0],long:[0,-.034,-.088,-.064,0],wide:[0,-.002,-.054,-.036,1],pointy:[0,.012,-.1015,-.02,0]};
export const HEAD={};
HEAD.human=c=>{const L=c.look||{},S=MEN[L.head]||MEN.round,HU=HY+S.up,nz=NOSE[L.nose]?L.nose:'button',N=NOSE[nz],NA=NOSEAT[nz],skin=c.skin??0xcf8d57,grey=L.hairColor==='silver'||L.hairColor==='white',old=cl(S.old+(grey?.55:0)),lv=lin(skin),lum=lv[0]*.4+lv[1]*.6,dark=1-st(.12,.42,lum);
 const {ex,ey,ck,ch,jw,sk,tip}=S,ny=S.ny+(nz==='long'?.014:0),lean=y=>.07*(y-ey)*st(-.03,.07,y)+.08*max(0,y-ey-.08)**2,a=1-S.ear[2]*.62,ca=cos(a),sa=sin(a),es=S.ear[1]*(1+.14*old),ew=S.ear[0];
 // where the side of the bare head is at the height of the ear
 const bare=(X,x,y,z)=>{let d=el(X,y,z,0,sk[0],.012,sk[1],sk[2],sk[3]);d=smin(d,el(X,y,z,0,jw[0],jw[4],jw[1],jw[2],jw[3]),S.k);if(S.bx)d=smin(d,box(X,y,z,0,S.bx[0],0,S.bx[1],S.bx[2],S.bx[3],S.bx[4]),.03);return smin(d,el(x,y,z,...tip),.12)};
 const face=(X,x,y,z)=>{const r=st(.09,-.09,x);let d=bare(X,x,y,z);
  d=smin(d,el(X,y,z,ck[0],ck[1]-.006*r,ck[2],ck[3]*(.96+.09*r),ck[4]*(.96+.1*r),ck[5]),.05);                                                                    // cheeks, the one under the big eye fuller
  d=smin(d,el(X,y,z,0,ch[0],ch[1],ch[2],ch[3],ch[4]),.065);                                                                                                        // chin
  if(S.chin2)d=smin(d,el(X,y,z,0,-.018,-.075,.125,.05,.09),.03);d=smin(d,cap(X,y,z,0,.03,.016,0,-.05-S.up,.004,S.nk,.079),.04);                                     // double chin, neck
  if(z<.02){d=smin(d,cap(X,y,z,.03,ey+.074,zb+.028-.006*S.bw,ex+.042,ey+.068,zb+.062,.02+.006*S.bw,.018),.045);                                                    // brow bone
   if(S.hollow)d=smax(d,-el(X,y,z,.168,.125,-.09,.045,.075,.06),.07);
   d=smin(d,el(X,y,z,0,S.my-.004,zm+.034,S.mw+.03,.05,.045),.045);                                                                                                 // the mound the mouth lies on
   d=smax(d,-el(X,y,z,ex+.002,ey+.002,zb-.024,S.r*1.12,S.r*1.02,.05),.03);                                                                                         // a bed for the eyes
   if(old>.05)d=smin(d,el(X,y,z,ex+.004,ey-S.r*1.16,zb+.05-.014*old,.043,.0165,.024),.018)}                                                                       // bags under them
  if(S.ch[2]>.08&&z<0)d+=.006*bell(X,.008)*bell(y-ch[0]+.004,.024);
  return d};
 let zb=-.17,zm=-.17;const R0=(fn,x,y,z0=-.5)=>{let z=z0;for(let i=0;i<60;i++){const d=fn(abs(x),x,y,z);if(d<.0006)break;z+=max(.0006,d*.75)}return z};
 zb=R0(bare,ex*.55,ey);{const b2=(X,x,y,z)=>smin(bare(X,x,y,z),el(X,y,z,0,ch[0],ch[1],ch[2],ch[3],ch[4]),.045);zm=R0(b2,0,S.my)}
 const zn=R0(face,0,ny),W=(X,y)=>{let x=.4;for(let i=0;i<50;i++){const d=face(x,x,y,.02);if(d<.0006)break;x-=max(.0006,d*.8)}return x},xe=W(0,ew),nk=1.12*(L.head==='wide'?nz==='long'?.88:1.08:L.head==='egg'?.94:1);
 /** An ear: an egg-shaped plate that stands off the head, a fat rolled rim, the inner fold, a bowl, a lobe. */
 const ear=(x,y,z)=>{const s=x>0?1:-1,X=abs(x)-xe+.01,Z=z-.018,p=(X*ca+Z*sa)/es,n=(X*sa-Z*ca)/es,q=(y-ew-(s>0?.008:0))/es;if(p<-.06)return 1;
  const v=q*(q>0?1:1.12)-.0,u=(p-.03)/(1+.25*cl(q/.07,-1,1)),e=(hypot(u/.04,v/.063)-1)*.043;let d=smax(e,abs(n+.004)-.0095,.008);
  d=smax(d,-el(p,q,n,.03,.004,.016,.026,.043,.018),.008);d=smin(d,hypot(e+.007,n-.004)-.0105-.002*st(0,.05,q),.006);                                                 // bowl, rim
  d=smin(d,cap(p,q,n,.022,-.026,.002,.04,.024,.002,.0075,.0085),.007);d=smin(d,el(p,q,n,.017,-.062-.008*old,.0,.019+.003*old,.02+.01*old,.0125),.014);                 // fold, lobe
  d=smin(d,el(p,q,n,.003,-.006,.008,.0105,.013,.01),.008);return d*es};
 const f=(x0,y0,z)=>{const y=y0-HU,x=x0-lean(y),X=abs(x);let d=face(X,x,y,z);
  if(z<-.08&&X<.13&&y<ny+.12&&y>ny-.13){const k=nk*(1+.1*old);d=smin(d,N(X/k,x/k,(y-ny)/k,(z-zn)/k)*k,.014);
   if(old>.05){const m=(ny-.012-y),g=X-(.052+.42*m+(L.head==='pear'?.01:0));if(m>-.02&&m<.12)d+=.0075*old*bell(g,.0115)*st(-.02,.015,m)*st(.115,.05,m)}}        // the fold from nose to mouth
  if(old>.2&&z<-.05){const w=crease(x,X,y);d+=.0032*old*(1-st(0,.012,w))*st(.14,.1,X)}                                                                   // forehead
  if(X>.09&&abs(y-ew)<.14)d=smin(d,ear(x,y,z),.013);return d};
 const crease=(x,X,y)=>{const w=y-ey-.12;return min(abs(w-.011*cos(x*19+.4)),abs(w-.034-.008*cos(x*17-.3))+(X>.075?(X-.075)*.4:0))};
 const nose=[NA[0]*nk,ny+NA[1]*nk,zn+NA[2]*nk],low=ny+NA[3]*nk,my=min(S.my,low-.026)-({stache:.008,handlebar:.008,walrus:.03,goatee:.008,short:.006,full:.01,wizard:.012}[L.beard]||0);
 const M=c.mix||mixHex,warm=M(skin,M(0xe0452e,0xb04a2c,dark),.55-.2*dark),lit=M(skin,M(0xffd9a0,0xe09a62,dark),.5),deep=M(skin,0x5a2416,.5),hole=M(skin,0x2a100c,.7);
 // nostrils show from the front on wide and potato noses only
 const holes=(x0,y0,z)=>{const y=y0-HU,x=abs(x0-lean(y))/nk,q=(y-ny)/nk,w=(z-zn)/nk;if(w>-.004||q>0||x>.06)return-1;const o=nz==='wide'?[.03,-.027,.0105,.0065]:nz==='potato'?[.026,-.043,.011,.006]:nz==='long'?[.014,-.058,.007,.006]:nz==='pointy'?[.011,-.0165,.006,.007]:[.014,-.03,.0075,.0055];return(1-hypot((x-o[0])/o[2],(q-o[1])/o[3]))*o[3]*nk};
 const head={name:'head',f,b:[-.35,HY-.1,-.34,.36,HU+.6,.25],h:.0112,c:skin,s:FAB.skin,e:.003,keep:1.35,paint:[{m:holes,c:hole,fine:.006},old>.45?{m:(x0,y0,z)=>{const y=y0-HU,x=x0-lean(y),X=abs(x);return z>-.05||y<ey+.08||y>ey+.2?-1:.0037*st(.118,.07,X)-.0003-crease(x,X,y)},c:M(skin,deep,.5),fine:.0068,rounds:3}:null].filter(Boolean),
  care:(x,y,z)=>z<-.1&&y>HU-.02&&y<HU+.36?4:abs(x)>xe?2.5:1,
  tint:(x0,y0,z,r,q)=>{if(r)return;const y=y0-HU,x=x0-lean(y),X=abs(x),fr=st(.03,-.06,z);
   // hand painted: warm cheeks, nose, chin and ears; light where a lamp would catch the forehead, the bridge of the nose and the cheekbones; dark under the jaw and round the eyes
   mul(q,warm,fr*(.6*bell(hypot(X-ck[0]*.98,(y-ck[1]-.018)*1.15),.05)+.62*bell(hypot(x,y-nose[1],(z-nose[2])*.8),.045)+.25*bell(hypot(x,y-ch[0]),.035))+.6*st(xe-.006,xe+.03,X)*bell(y-ew,.09));
   mul(q,lit,fr*(.16*dark+.5*bell(hypot(x*.7,y-ey-.14),.075)+.3*bell(hypot(x*2.2,y-ny-.03),.035)+.4*bell(hypot(X-ex-.045,(y-ny-.012)*1.7),.045))*(.45+.8*dark));
   mul(q,deep,.34*fr*bell(hypot(X-ex,(y-ey)*1.1),S.r*1.15)+.45*st(.02,-.05,y)*st(-.13,-.02,z)+.25*old*fr*bell(hypot(X-ex,(y-ey+S.r*1.15)*2),.035))}};
 const front=(x,y)=>{let z=-.45;for(let i=0;i<70;i++){const Y=y-HU,u=x-lean(Y),d=face(abs(u),u,Y,z);if(d<.0006)break;z+=max(.0006,d*.75)}return z};
 return shell({y0:HU,pieces:[head],extras:[],f,front,ears:'side',earAt:[xe+lean(ew)+.012,HU+ew,.02],lobe:[xe+lean(ew)+.017*es*ca,HU+ew-.07*es,.018+.017*es*sa],muzzle:nose[2],old,
  face:{ex,ey:HU+ey,r:S.r,sc:[1,1.1,1],tilt:-.06-.1*old,lidc:M(skin,0x7a3420,.2),mx:lean(my)-.007,my:HU+my,mw:S.mw,jaw:HU+ch[0]-ch[3],browY:HU+ey+.074,nose:[nose[0]+lean(nose[1]),HU+nose[1],nose[2]],low:HU+low,cheek:[ck[0]*.94,HU+ck[1]+.022,.047]}},ey+.135)};
/** What the others need from a head, measured on the clay itself: the eyes' depth, the skull as an egg, the ring a hat sits on. */
function shell(h,ring,tilt=.1){const f=h.bare||h.f,F=h.face,go=(p,d,n=70)=>{let t=0;for(let i=0;i<n;i++){const v=f(p[0]+d[0]*t,p[1]+d[1]*t,p[2]+d[2]*t);if(v<.0006)break;t+=max(.0006,v*.8)}return t},y=h.y0+ring;
 const wide=y=>{const a=-.5+go([-.5,y,.02],[1,0,0]),b=.5-go([.5,y,.02],[-1,0,0]);return[(a+b)/2,(b-a)/2]},deepz=(x,y)=>{const a=-.5+go([x,y,-.5],[0,0,1]),b=.5-go([x,y,.5],[0,0,-1]);return[(a+b)/2,(b-a)/2]};
 F.front=h.front||((x,y)=>{let z=-.5;for(let i=0;i<70;i++){const d=h.f(x,y,z);if(d<.0006)break;z+=max(.0006,d*.75)}return z});if(F.ez===undefined)F.ez=F.front(F.ex+(F.shift||0),F.ey)+F.r*.62;
 const[lx,rx]=wide(y),[lz,rz]=deepz(lx,y);h.line={y,rx,rz,x:lx,z:lz,tilt};const top=HY+.9-go([lx,HY+.9,lz],[0,-1,0]),yc=y-.07,[cx,wx]=wide(yc),[cz,wz]=deepz(cx,yc);h.skull={c:[cx,yc,cz],r:[wx,top-yc,wz],top};return h}

/** Ears of the fox: length, half width, foot x, foot y, how far they lean out, roundness of the tip. Muzzle: tip z, tip y, thickness of the tip, thickness of the root. */
const FOXEAR={pointy:[.275,.083,.126,.352,.25,.014],big:[.335,.118,.136,.315,.46,.034],small:[.15,.082,.128,.372,.32,.036]},FOXNOZ={long:[-.352,.166,.037,.1],short:[-.272,.156,.05,.104],sly:[-.334,.212,.029,.098]};
/** The fox: a flame. Three points of fur on each cheek (the middle one the longest: the slime's drips, blown sideways), a wedge of a snout, one ear that listens to somebody else. */
HEAD.fox=c=>{const L=c.look||{},E=FOXEAR[L.ears]||FOXEAR.pointy,[MZ,MY,mr,mR]=FOXNOZ[L.muzzle]||FOXNOZ.long,mk=L.marks||'belly',co=c.coat??0xe0601f,c2=c.coat2??0xfff0d6,M=c.mix||mixHex,lum=h=>((h>>16&255)*.3+(h>>8&255)*.59+(h&255)*.11)/255,LC=lum(co),HF=HY+.012,
 ex=.09,ey=.232,r=.056,plain=mk==='none'||mk==='mask'||mk==='patch',pale=plain?M(co,LC<.3?0x9a8a86:0xfff2e0,LC<.3?.14:.34):c2,dark=M(co,0x20100c,.8),tipc=mk==='socks'||mk==='mask'?c2:LC<.2?M(co,c2,.5):dark,lit=M(co,LC>.75?0xffffff:0xffb45a,.55),deep=M(co,LC>.75?0x9a7f95:LC>.45?0x7a1f10:0x140a12,.5),blush=LC<.3?0xc05a50:0xff8272,inner=M(pale,LC<.3?0xb8686a:0xf0a184,.45),lean=y=>.05*(y-ey)*st(0,.08,y);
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
 if(mk==='stripes')P.push({m:F((X,x,y,z)=>{const D=(cx,w,to)=>y>to?w-abs(x-cx):w-hypot(x-cx,y-to);const d=y<.3||z>.1?-1:max(D(0,.021,.345),D(.064,.017,.384),D(-.064,.017,.398)),b=z<-.02||y>.34?-1:min(.0165-abs(y-.27-.5*(z-.05)),X-.1,z+.02),e=z<-.02||y>.34?-1:min(.0165-abs(y-.195-.4*(z-.05)),X-.1,z+.02);return max(d,b,e)}),c:LC<.3?M(co,c2,.55):M(co,LC>.75?0x8a7f8e:0x5a1c10,.52),fine:.011});
 if(mk==='spots'){const S=[[.11,.4,-.08,.046],[-.15,.31,-.07,.04],[-.04,.44,.05,.052],[.18,.24,.09,.05],[-.18,.2,.1,.048],[.03,.27,.21,.056],[-.09,.35,.17,.04],[.02,.375,-.17,.028]];P.push({m:F((X,x,y,z)=>{let d=-1;for(const s of S)d=max(d,s[3]*(1+.1*sin(atan2(y-s[1],x-s[0]+z-s[2])*3+s[0]*40))-hypot(x-s[0],y-s[1],z-s[2]));return d}),c:c2,fine:.012})}
 const head={name:'head',f,b:[-.4,HY-.1,-.41,.4,HF+E[3]+E[0]+.08,.26],h:.0112,c:co,s:FAB.flock,e:.0032,keep:1.35,care:(x,y,z)=>z<-.11&&y>HY&&y<HY+.34?4:1,uv:(x,y,z)=>[x+z,y],paint:P.filter(Boolean),
  tint:(x0,y0,z,r,q)=>{const y=y0-HF,x=x0-lean(y),X=abs(x),fr=z<0?1:0;if(r===0){mul(q,lit,.5*st(.3,.45,y)*st(0,-.1,z)*st(.52,.44,y));mul(q,deep,.45*st(0,.2,z)*st(.4,.1,y)+.42*fr*bell(hypot(X-ex,(y-ey)*1.1),.056))}
   if(r===1)mul(q,blush,.5*fr*bell(hypot(X-.15,(y-.135)*1.25),.042));if(P[r-1]?.m===inn||r===4){const q3=cone(x,y,z);mul(q,deep,.55*st(.12,0,q3[1]))}}};
 // a wet nose in five sorts: [half width, height, how far apart its two halves sit, how far its point hangs down]
 const nk={button:[.024,.02,.014,.013],potato:[.033,.029,.017,.018],wide:[.028,.019,.027,.011],pointy:[.0165,.015,.009,.009],long:[.026,.022,.019,.024]}[L.nose]||[.024,.02,.014,.013],nf=(x0,y0,z)=>{const X=abs(x0-lean(ny)),y=y0-HF-ny;return smin(el(X,y,z,nk[2],.003,nz,nk[0],nk[1],.022),el(X,y,z,0,-nk[3],nz+.004,nk[0]*.7,nk[1]*.85,.018),.012)},w=nk[0]+nk[2]+.014;
 const nose={name:'nose',f:nf,b:[-w-.01,HF+ny-.055,nz-.034,w+.01,HF+ny+.045,nz+.034],h:.0082,c:LC<.12?0x4a2a2c:0x231518,s:FAB.gloss,bone:B.head,e:.002,keep:1};
 // tufts that grow out of the ears
 const T=[];for(const s of[-1,1]){const[ca,sa]=FR[s<0?0:1],k=E[0]/.285,o=(U,V,Z)=>[s*(E[2]+U*ca+V*sa)+lean(.4),E[3]-U*sa+V*ca+HF,.02+Z];for(const[u,l,g]of[[-.36,.1,.021],[-.02,.135,.023],[.33,.095,.021]])T.push(flow([[...o(u*E[1]*.95,.03,-.03),g],[...o(u*E[1]*1.1,.03+l*.5*k,-.05),g*.95],[...o(u*E[1]*.8,.03+l*k,-.04),.0055]],3))}
 const ff=strands(T,.007),fb=[9,9,9,-9,-9,-9];for(const l of T)for(const p of l)for(let i=0;i<3;i++){fb[i]=min(fb[i],p[i]-p[3]-.015);fb[i+3]=max(fb[i+3],p[i]+p[3]+.015)}
 const fluff={name:'earfluff',f:ff,b:fb,h:.01,c:pale,s:FAB.flock,bone:B.head,e:.003,keep:.55,uv:(x,y,z)=>[x+z,y]};
 const h=shell({y0:HF,bare:(x0,y0,z)=>{const y=y0-HF,x=x0-lean(y);return skull(abs(x),x,y,z)},pieces:[head,nose,fluff],extras:[],f,ears:'top',earAt:[E[2]+.05,HF+E[3]+.06,.02],muzzle:nz-.02,
  face:{ex,ey:HF+ey,r,sc:[1,1.08,1],tilt:.07,lidc:M(co,0x5a1a0c,.28),mx:-.004,my:HF+my,mw:.084,jaw:HF+MY-.12,browY:HF+.33,nose:[lean(ny),HF+ny,nz],low:HF+MY-.016,cheek:[.152,HF+.14,.045]}},.352,.1);h.ears='top';return h};
