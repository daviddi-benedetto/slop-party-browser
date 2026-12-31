// Card pictures 9: Victory Snack, Shock Guard, Thick Skin, Chain Lightning, Jetpack, Double Take. One moulded toy each.
import {THREE,C,mat,plastic,matte,metal,glow,mesh,rbox,cyl,ball,cap,torus,cone,lathe,extrude,tube,star,group,bake} from '../kit.js';
const PI=Math.PI,H=PI/2,brass=()=>mat(C.gold,{rough:.28,metal:.75}),gloss=c=>mat(c,{rough:.22,clear:1}),V=(...p)=>new THREE.Vector3(...p);
const RED=0xdc2216,many=(n,f)=>Array.from({length:n},(_,i)=>f(i,i/n));
const shape=f=>{const s=new THREE.Shape();f(s);return s};
/** Like a lathe, but around any outline: prof = [[scale of the outline, z],…] from the front middle to the back. Gives soft, inflated toys. */
function loft(s,prof,n=112){const o=s.getSpacedPoints(n).slice(0,n),p=[],ix=[],uv=[];for(const[t,z]of prof)for(const q of o){p.push(q.x*t,q.y*t,z);uv.push(q.x,q.y)}
 for(let r=0;r<prof.length-1;r++)for(let i=0;i<n;i++){const a=r*n+i,b=r*n+(i+1)%n,c=a+n,d=b+n;ix.push(a,c,b,b,c,d)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 if(THREE.ShapeUtils.area(o)<0)for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];
 g.setIndex(ix);g.computeVertexNormals();return g}
const puff=(s,d,m=14)=>loft(s,Array.from({length:m+1},(_,i)=>{const a=.02+i/m*(PI-.04);return[Math.sin(a)**.85,Math.cos(a)*d]}));
const heart=k=>shape(s=>{s.moveTo(0,-.92*k);s.bezierCurveTo(-.5*k,-.5*k,-1*k,-.12*k,-.96*k,.34*k);s.bezierCurveTo(-.92*k,.86*k,-.24*k,.95*k,0,.46*k);s.bezierCurveTo(.24*k,.95*k,.92*k,.86*k,.96*k,.34*k);s.bezierCurveTo(1*k,-.12*k,.5*k,-.5*k,0,-.92*k)});
const shield=k=>shape(s=>{s.moveTo(0,.84*k);s.bezierCurveTo(.2*k,.7*k,.42*k,.68*k,.6*k,.7*k);s.quadraticCurveTo(.74*k,.7*k,.74*k,.55*k);s.bezierCurveTo(.76*k,-.02*k,.5*k,-.52*k,0,-.9*k);s.bezierCurveTo(-.5*k,-.52*k,-.76*k,-.02*k,-.74*k,.55*k);s.quadraticCurveTo(-.74*k,.7*k,-.6*k,.7*k);s.bezierCurveTo(-.42*k,.68*k,-.2*k,.7*k,0,.84*k)});
const RIM=[[.8,.05],[.82,.13],[.87,.18],[.94,.18],[.99,.12],[1.01,.03],[1,-.05],[.96,-.1],[.8,-.1],[.4,-.03],[.01,.02]],FACE=[[.01,.24],[.2,.235],[.42,.21],[.62,.17],[.78,.115],[.86,.07]];
/** Lathe for a profile written from top to bottom. */
const down=(p,n)=>lathe([...p].reverse(),n);
/** A fat plus with soft corners. */
const plus=(r,d,m)=>group(mesh(rbox(r*2,r*.72,d,r*.2,4),m),mesh(rbox(r*.72,r*2,d*1.01,r*.2,4),m));
/** Flat zigzag bolt through points, thick at the start and pointed at the end. */
function zig(pts,w,depth=.09){const L=[],R=[],n=pts.length;pts.forEach((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),q=w*(1-.72*i/(n-1));L.push([p[0]-dy/l*q,p[1]+dx/l*q]);R.unshift([p[0]+dy/l*q,p[1]-dx/l*q])});return extrude([...L,...R],depth,.03,4)}

// ---- Victory Snack: the winner's cup, and what winners really want: a pink iced doughnut, one bite gone
function victorySnack(){const gold=mat(0xffbf2e,{rough:.2,metal:.55,clear:.8}),dough=mat(0xe8a552,{rough:.6,clear:.15}),crumb=matte(0xffe2a8),ice=mat(0xff6fae,{rough:.2,clear:1}),base=mat(0x5a3423,{rough:.35,clear:.6}),lime=mat(C.lime,{rough:.3,clear:.7,glow:.12}),g=group();
 g.add(mesh(lathe([[0,-1.12],[.46,-1.12],[.5,-1.08],[.5,-.94],[.46,-.9],[0,-.9]],56),base),mesh(lathe([[0,-.9],[.4,-.9],[.42,-.86],[.38,-.8],[.2,-.74],[.11,-.66],[.09,-.56],[.15,-.52],[.17,-.47],[.15,-.42],[.1,-.38],[.12,-.33],[.3,-.26],[.45,-.12],[.54,.08],[.57,.3],[.6,.33],[.6,.38],[.56,.4],[.53,.37],[.5,.1],[0,-.05]],64),gold));
 for(const s of[-1,1])g.add(mesh(tube([[s*.54,.24,0],[s*.74,.3,0],[s*.9,.2,0],[s*.88,-.02,0],[s*.7,-.16,0],[s*.44,-.14,0]],.06,44),gold),mesh(ball(.075,18),gold,s*.86,.3,0));
 const pl=plus(.2,.1,lime);pl.position.set(.05,.05,.53);pl.rotation.set(.16,.1,0);g.add(pl);
 // the doughnut: a ring whose skin is pulled back to the bite marks (three round bites) wherever it lies inside one
 const R=.44,r=.255,bites=[[.3,.66,.1,.25],[.52,.5,.06,.27],[.69,.25,.1,.25]].map(b=>[V(b[0],b[1],b[2]),b[3]]),ring=(rad,v0,v1,m,n,drip)=>{const p=[],hit=[],I=[[],[]],dense=t=>t<.55?-.25+2.2*t/.55:1.95+(2*PI-2.2)*(t-.55)/.45;   // most of the rows where the bites are
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const u=dense(i%n/n),w=drip?drip(u):0,v=v0-w+(v1-v0+2*w)*j/m,edge=drip?Math.min(1,Math.min(j,m-j)/2.2):1,q=rad*(drip?.93+.07*Math.sqrt(1-(1-edge)**2):1),skin=(U,W)=>V((R+q*Math.cos(W))*Math.cos(U),(R+q*Math.cos(W))*Math.sin(U),q*Math.sin(W)*.92),P=skin(u,v),K=V(Math.cos(u),Math.sin(u),0).multiplyScalar(R-r*.55),d=P.clone().sub(K);let t=1,h=0;
   const gap=Math.min(...bites.map(([b,s])=>P.distanceTo(b)-s));if(Math.abs(gap)<.017){for(let k=0;k<6;k++){const[b,s]=bites.reduce((A,B)=>P.distanceTo(A[0])-A[1]<P.distanceTo(B[0])-B[1]?A:B);P.sub(b).setLength(s).add(b);const U=Math.atan2(P.y,P.x),W=Math.atan2(P.z/.92,Math.hypot(P.x,P.y)-R);P.copy(skin(U,W))}h=1}   // a corner close to the edge of a bite goes exactly onto it
   else if(gap<0){h=2;for(const[b,s]of bites){const f=K.clone().sub(b),A=d.dot(d),B=f.dot(d),D=B*B-A*(f.dot(f)-s*s);if(D>0){const x=(-B-Math.sqrt(D))/A;if(x>0&&x<t)t=x}}P.copy(K).addScaledVector(d,t)}
   hit.push(h);p.push(P.x,P.y,P.z)}
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+1,c=a+m+1,d=c+1;for(const T of[[a,c,b],[b,c,d]])I[+(T.every(x=>hit[x])&&T.some(x=>hit[x]>1))].push(...T)}
  return I.map(ix=>{const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(p,3));e.setIndex(ix);return e.toNonIndexed()})};
 const smooth=e=>{const w=new THREE.BufferGeometry(),M=new Map(),p=e.attributes.position,P=[],I=[];for(let i=0;i<p.count;i++){const h=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>x.toFixed(4)).join();if(!M.has(h)){M.set(h,P.length/3);P.push(p.getX(i),p.getY(i),p.getZ(i))}I.push(M.get(h))}w.setAttribute('position',new THREE.Float32BufferAttribute(P,3));w.setIndex(I);w.computeVertexNormals();return w};
 const wave=u=>.12*Math.sin(u*5+.6)+.09*Math.sin(u*8+2),[body,bit]=ring(r,-PI,PI,44,150),[top]=ring(r+.03,.12,PI-.25,20,170,wave),d=group(mesh(smooth(body),dough),mesh(smooth(bit),crumb),mesh(smooth(top),ice));
 const cols=[C.cream,C.yellow,C.teal,C.cream].map(gloss);many(46,i=>{const u=i*.7549%1*2*PI,v=.5+1.9*(i*.5698%1),q=r+.036,c=V(Math.cos(u),Math.sin(u),0),P=c.clone().multiplyScalar(R+q*Math.cos(v)).setZ(q*Math.sin(v)*.92);if(bites.some(([b,s])=>P.distanceTo(b)<s+.05))return;const n=c.multiplyScalar(Math.cos(v)).setZ(Math.sin(v)),s=mesh(cap(.02,.06,8),cols[(i*i+(i>>2))%4]);s.position.copy(P);s.quaternion.setFromUnitVectors(V(0,0,1),n.normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(V(0,0,1),i*1.7));d.add(s)});
 d.position.set(0,.74,.08);d.rotation.set(-.5,.12,0);g.add(d);
 for(const[x,y,z,s]of[[.78,.98,.2,.05],[.92,.78,.24,.035],[.36,-.86,.36,.05],[.52,-.88,.2,.035],[.98,1.08,.1,.028]])g.add(mesh(new THREE.IcosahedronGeometry(s,1),crumb,x,y,z,x*5,y*4,0,[1.2,.9,1]));
 return bake(g)}

// ---- Shock Guard: a shield with a loudspeaker in it, booming rings of force
function shockGuard(){const g=group(mesh(loft(shield(1),RIM),brass()),mesh(loft(shield(1),FACE.map(([t,z])=>[t,.06+z*.25])),gloss(RED)),many(7,i=>{const p=shield(.9).getSpacedPoints(7)[i];return mesh(ball(.045,14),metal(0xfff0c0),p.x,p.y,.18)}));
 const spk=group(mesh(lathe([[.5,-.2],[.52,.1],[.48,.15],[.43,.15],[.41,.1]],56),metal(0xdfe6ee)),mesh(lathe([[.42,.1],[.39,.16],[.35,.16],[.32,.09]],56),mat(C.charcoal,{rough:.6})),mesh(lathe([[.33,.1],[.27,.03],[.14,-.03],[0,-.04]],48),mat(0x4a5160,{rough:.55})),mesh(ball(.17,28),gloss(C.amber),0,0,0,0,0,0,[1,.75,1]),many(8,i=>mesh(cyl(.022,.022,.03,10),mat(C.charcoal),Math.cos(i*PI/4)*.465,.155,Math.sin(i*PI/4)*.465)));
 spk.rotation.x=H;spk.position.set(0,.06,.17);g.add(spk);
 // wave fronts: fat rings with a sharp leading lip, growing as they leave the shield
 const wave=(R,w,z,m)=>{const o=[];for(let i=0;i<=20;i++){const a=-i/20*2*PI,c=Math.cos(a);o.push([R+w*(c>0?c*1.25:c),w*Math.sin(a)*(c>0?1-.55*c:1)+(c>0?c*w*.9:0)])}return mesh(lathe(o.reverse(),80),m,0,-.02,z,H)};
 g.add(wave(1.02,.085,-.12,gloss(C.cream)),wave(1.26,.1,-.2,gloss(C.yellow)));g.rotation.set(-.2,.3,.04);return bake(group(g))}

// ---- Thick Skin: a fat quilted vest; the bullet that hit it is squashed flat
function thickSkin(){const hide=mat(0xf58a34,{rough:.55,clear:.3}),dark=mat(C.charcoal,{rough:.55}),line=matte(C.cream);
 const vest=neck=>shape(s=>{s.moveTo(0,-.8);s.lineTo(.5,-.8);s.quadraticCurveTo(.66,-.8,.66,-.62);s.bezierCurveTo(.66,-.4,.7,-.1,.66,.08);s.bezierCurveTo(.5,.2,.5,.5,.6,.78);s.quadraticCurveTo(.6,.92,.46,.92);s.quadraticCurveTo(.3,.94,.26,.8);s.bezierCurveTo(.2,neck,-.2,neck,-.26,.8);s.quadraticCurveTo(-.3,.94,-.46,.92);s.quadraticCurveTo(-.6,.92,-.6,.78);s.bezierCurveTo(-.5,.5,-.5,.2,-.66,.08);s.bezierCurveTo(-.7,-.1,-.66,-.4,-.66,-.62);s.quadraticCurveTo(-.66,-.8,-.5,-.8);s.lineTo(0,-.8)});
 // quilting: the pillow is pinched along rows
 const quilt=(neck,d,R=56,n=150)=>{const pr=[];for(let i=0;i<=R;i++){const t=.01+.99*Math.sin(i/R*H);pr.push([t,d*Math.sqrt(1-t**5)])}for(let i=1;i<=6;i++){const t=Math.cos(i/6.1*H);pr.push([t,-d*.5*Math.sqrt(1-t**5)])}const g=loft(vest(neck),pr,n),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),f=Math.abs(Math.sin((y+.8)/.285*PI));p.setZ(i,p.getZ(i)*(.76+.24*(1-(1-f)**3)))}g.computeVertexNormals();return g};
 const front=group(mesh(quilt(.36,.3),hide)),back=mesh(quilt(.62,.2,24,90),mat(0xd96f22,{rough:.6}),0,.03,-.42);
 const side=s=>[-.52,-.2].map(y=>group(mesh(tube([[s*.5,y,.12],[s*.67,y,.04],[s*.69,y,-.3],[s*.5,y,-.45]],.075,30),dark),mesh(rbox(.1,.2,.2,.03),brass(),s*.71,y,-.1)));
 const pads=s=>group(mesh(tube([[s*.43,.7,.08],[s*.44,.93,.05],[s*.44,1.0,-.16],[s*.44,.95,-.38],[s*.43,.72,-.44]],.155,36),hide),mesh(tube([[s*.43,.5,.24],[s*.44,.8,.25],[s*.44,1.08,.1],[s*.44,1.16,-.16],[s*.44,1.06,-.42]],.05,36),dark,0,0,0,0,0,0),mesh(rbox(.26,.17,.09,.035),brass(),s*.44,.66,.3,-.2),mesh(rbox(.15,.07,.1,.02),dark,s*.44,.66,.31,-.2));
 const plate=shape(s=>{s.moveTo(-.38,.26);s.quadraticCurveTo(0,.34,.38,.26);s.quadraticCurveTo(.46,.22,.44,.06);s.quadraticCurveTo(.36,-.28,0,-.42);s.quadraticCurveTo(-.36,-.28,-.44,.06);s.quadraticCurveTo(-.46,.22,-.38,.26)});
 const pl=group(mesh(loft(plate,RIM.map(([t,z])=>[t,z*.7])),brass()),mesh(loft(plate,FACE.map(([t,z])=>[t,z*.6])),gloss(0x33405c)),mesh(extrude(star(.25,.14,9),.03,.02),gloss(C.cream),.03,-.02,.14,0,0,.2),[-.33,.33].map(x=>mesh(ball(.035,12),metal(),x,.16,.1)));pl.position.set(0,-.12,.26);
 // a brass bullet that ran into the plate: nose spread flat, body crumpled like a concertina
 const lead=mat(0xffc02e,{rough:.22,metal:.6}),nose=mat(0xb9c4d2,{rough:.3,metal:.7}),slug=group(mesh(lathe([[0,-.02],[.17,-.02],[.2,.015],[.19,.06],[.13,.1],[.12,.14],[.165,.18],[.125,.23]],36),nose),mesh(lathe([[.12,.21],[.175,.24],[.175,.5],[.14,.52],[.14,.55],[.19,.57],[.19,.63],[.17,.645],[.1,.645],[.09,.63],[0,.63]],36),lead));slug.position.set(.04,-.14,.42);slug.quaternion.setFromUnitVectors(V(0,1,0),V(-.62,.5,.62).normalize());
 return bake(group(front,back,side(1),side(-1),pads(1),pads(-1),pl,slug,mesh(tube([[-.62,-.68,.12],[-.4,-.7,.22],[0,-.71,.27],[.4,-.7,.22],[.62,-.68,.12]],.02,30),line)))}

// ---- Chain Lightning: a toy Tesla coil; one spark leaps on to two brass posts
function chainLightning(){const cream=gloss(C.cream),spark=mat(0xffb400,{rough:.35,emissive:0xff8a00,glow:.35}),post=(x,z,h)=>group(mesh(lathe([[0,0],[.2,0],[.22,.03],[.2,.08],[.1,.12],[.07,.2],[.065,h-.1],[.1,h-.06],[.1,h]],32),gloss(RED),x,-.62,z),many(2,i=>mesh(torus(.09,.03,24),cream,x,-.62+h*.45+i*.1,z,H)),mesh(ball(.17,28),brass(),x,-.62+h+.12,z));
 const base=group(mesh(rbox(1.9,.18,.78,.09,5),mat(C.wood,{rough:.45,clear:.3}),0,-.72),mesh(rbox(1.74,.05,.64,.025),mat(0xd99a5b,{rough:.5}),0,-.63),many(4,i=>mesh(ball(.09,16),mat(C.charcoal),(i%2?.72:-.72),-.83,(i>1?.25:-.25))));
 const coil=group(mesh(lathe([[0,0],[.33,0],[.36,.04],[.34,.12],[.26,.17],[.2,.2]],40),gloss(RED),0,-.62),mesh(cyl(.17,.19,.8,32),cream,0,-.08),many(13,i=>mesh(torus(.2-.0012*i,.03,36),mat(0xe07a35,{rough:.25,metal:.7}),0,-.4+i*.052,0,H)),mesh(lathe([[.17,0],[.25,.02],[.25,.08],[.12,.12]],36),gloss(RED),0,.28),mesh(torus(.27,.135,48),metal(0xdfe6ee),0,.5,0,H),mesh(ball(.2,28),brass(),0,.58,0,0,0,0,[1,.8,1]));
 const arc=s=>mesh(zig(s>0?[[.24,.6],[.58,.86],[.54,.52],[.86,.6],[.76,.24],[.8,.02]]:[[-.24,.62],[-.5,.72],[-.52,.42],[-.88,.5],[-.7,.2],[-.78,.02]],.11,.1),spark,0,0,.1);
 return bake(group(base,coil,post(.76,.05,.46),post(-.76,.05,.46),arc(1),arc(-1),many(2,i=>mesh(extrude(star(.13,.05,6),.04,.02),mat(0xfff3c4,{glow:.7}),i?.8:-.78,.03,.27,0,0,i*.3))))}

// ---- Jetpack: twin red tanks at full burn
function jetpack(){const red=gloss(RED),cream=gloss(C.cream),dark=mat(C.charcoal,{rough:.5}),flame=(k)=>shape(s=>{s.moveTo(0,-.62*k);s.bezierCurveTo(-.05*k,-.42*k,-.2*k,-.4*k,-.24*k,-.5*k);s.bezierCurveTo(-.2*k,-.3*k,-.34*k,-.18*k,-.27*k,.04*k);s.bezierCurveTo(-.2*k,.2*k,.2*k,.2*k,.27*k,.04*k);s.bezierCurveTo(.34*k,-.18*k,.2*k,-.3*k,.25*k,-.44*k);s.bezierCurveTo(.18*k,-.38*k,.06*k,-.42*k,0,-.62*k)});
 const tank=x=>group(mesh(down([[0,.78],[.1,.77],[.2,.72],[.27,.63],[.3,.5],[.3,-.12],[.27,-.22],[.18,-.28],[0,-.29]],44),red),mesh(down([[.301,.47],[.32,.45],[.32,.36],[.301,.34]],44),cream),mesh(down([[.301,.02],[.325,0],[.325,-.07],[.301,-.09]],44),brass()),mesh(down([[0,.86],[.05,.86],[.07,.82],[.07,.77],[.12,.74]],24),brass()),mesh(down([[.13,-.26],[.12,-.33],[.2,-.46],[.23,-.5],[.2,-.5],[.1,-.36],[0,-.36]],36),metal(0x8792a3)),mesh(cap(.03,.3),mat(0xffc9bf,{rough:.3}),-.17,.2,.255),
  mesh(puff(flame(.86),.17),mat(C.orange,{rough:.4,emissive:0xff5a10,glow:.55}),0,-.62,0),mesh(puff(flame(.56),.2),mat(C.yellow,{rough:.4,emissive:0xffa818,glow:.8}),0,-.6,.03)).translateX(x);
 const L=tank(-.34),R=tank(.34);
 const mid=group(mesh(rbox(.34,.72,.3,.08,4),dark,0,.14,-.05),mesh(lathe([[0,.05],[.13,.05],[.15,.07],[.17,.05],[.17,-.05]],36),brass(),0,.3,.14,H),mesh(cyl(.13,.13,.02,32),cream,0,.3,.195,H),mesh(rbox(.025,.11,.02,.008),mat(C.red),.03,.33,.21,0,0,-.7),mesh(ball(.025,12),dark,0,.3,.21),mesh(rbox(.2,.1,.08,.03),gloss(C.amber),0,.02,.13),mesh(tube([[-.3,.83,0],[-.16,.98,.02],[.16,.98,.02],[.3,.83,0]],.045,30),dark));
 const strap=s=>mesh(tube([[s*.3,.55,-.24],[s*.5,.6,-.5],[s*.62,.2,-.62],[s*.5,-.1,-.45],[s*.3,-.12,-.24]],.055,36),mat(C.wood,{rough:.6}));
 const smoke=many(9,i=>mesh(ball(.13+.06*Math.abs(Math.sin(i*2.1)),20),matte(C.white),-.62+i*.155,-1.16+.06*Math.sin(i*1.9),.1*Math.cos(i*2.6)));
 const p=group(L,R,mid,strap(1),strap(-1));p.rotation.z=-.1;return bake(group(p,smoke))}

// ---- Double Take: one solid shield, and the same shield again, and again, fading
function echoGuard(){const one=(rim,face,mark)=>group(mesh(loft(shield(.78),RIM.map(([t,z])=>[t,z*.8])),rim),mesh(loft(shield(.78),FACE.map(([t,z])=>[t,z*.8])),face),mark&&mesh(extrude(star(.27,.13),.07,.04,4),mark,0,.06,.2));
 const a=one(brass(),gloss(C.teal),gloss(C.cream)),b=one(mat(0x7ff0e0,{rough:.25,emissive:0x2ad0c0,glow:.4}),glass2(0x25d0be,.62)),c=one(mat(0xc9fff6,{rough:.25,emissive:0x59e0d0,glow:.4,opacity:.6}),glass2(0xa8fff2,.28));
 a.position.set(-.34,-.12,.36);b.position.set(.08,.08,-.16);c.position.set(.46,.27,-.68);const am=gloss(C.amber),ar=group(mesh(tube([[-.02,-.82,.3],[.3,-.84,.05],[.6,-.66,-.3],[.74,-.42,-.5]],.055,30),am),mesh(ball(.055,14),am,-.02,-.82,.3),mesh(cone(.15,.26,24),am,.78,-.3,-.56,-.25,0,-.3)),g=group(a,b,c,ar);g.rotation.y=-.2;return bake(group(g))}
const glass2=(c,o)=>mat(c,{rough:.12,opacity:o});

export default {VictorySnack:{rarity:'common',build:victorySnack},ShockGuard:{rarity:'rare',build:shockGuard},ThickSkin:{rarity:'rare',build:thickSkin},ChainLightning:{rarity:'rare',build:chainLightning},Jetpack:{rarity:'epic',build:jetpack},DoubleTake:{rarity:'epic',build:echoGuard}};
