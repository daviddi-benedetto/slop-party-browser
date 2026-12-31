// Card pictures 05: Spring Legs (boot on a spring), Quick Jab (glove with a stopwatch), Frost Rounds (ice-tipped bullet),
// Grudge (angry bullet behind a dented shield), Backstab (dagger in a dummy's back), Snooze Button (alarm clock with a heart for a dial).
import {THREE,C,mat,plastic,matte,metal,glow,mesh,rbox,cyl,ball,cap,torus,cone,lathe,extrude,tube,star,group,bake} from '../kit.js';
import {toCreasedNormals} from '../../vendor/addons/BufferGeometryUtils.js';
const PI=Math.PI,{sin,cos}=Math;
/** Extrusion with soft, moulded edges instead of facets. */
const soft=(s,d,b,seg=5)=>toCreasedNormals(extrude(s,d,b,seg),.75);
/** Skin over ovals [x,y,halfWidth,halfDepth,angle°(,z)]: the way to get one moulded body (boot, glove, torso) out of a few numbers. */
function loft(rings,n=36,step=6,sq=1){const R=[],P=[],I=[],at=i=>rings[Math.max(0,Math.min(rings.length-1,i))];
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<step+(i===rings.length-2);j++){const t=j/step;R.push([0,1,2,3,4,5].map(k=>{const a=at(i-1)[k]||0,b=at(i)[k]||0,c=at(i+1)[k]||0,d=at(i+2)[k]||0;const v=.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);return k===2||k===3?Math.max(.002,v):v}))}
 const q=v=>Math.sign(v)*Math.abs(v)**sq;
 for(const [x,y,a,b,g,z] of R)for(let k=0;k<n;k++){const w=k/n*2*PI,u=q(cos(w))*a,r=g*PI/180;P.push(x+cos(r)*u,y+sin(r)*u,z+q(sin(w))*b)}
 for(let i=0;i<R.length-1;i++)for(let k=0;k<n;k++){const a=i*n+k,b=i*n+(k+1)%n;I.push(a,a+n,b,b,a+n,b+n)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
const helix=(R,y0,y1,turns,r,R2=R)=>{const p=[],n=turns*14|0;for(let i=0;i<=n;i++){const t=i/n,a=t*turns*2*PI,q=R+(R2-R)*t;p.push([cos(a)*q,y0+(y1-y0)*t,sin(a)*q])}return tube(p,r,n*2)};
const shape=f=>{const s=new THREE.Shape();f(s);return s},poly=p=>shape(s=>{p.forEach((a,i)=>s[i?'lineTo':'moveTo'](...a));s.closePath()});
const HEART=k=>shape(s=>{s.moveTo(0,-.42*k);s.bezierCurveTo(-.2*k,-.24*k,-.5*k,-.02*k,-.46*k,.2*k);s.bezierCurveTo(-.42*k,.46*k,-.1*k,.46*k,0,.22*k);s.bezierCurveTo(.1*k,.46*k,.42*k,.46*k,.46*k,.2*k);s.bezierCurveTo(.5*k,-.02*k,.2*k,-.24*k,0,-.42*k)});
const BOLT=k=>poly([[.1,.5],[-.28,-.08],[-.05,-.08],[-.14,-.5],[.28,.1],[.04,.1],[.24,.5]].map(p=>[p[0]*k,p[1]*k]));
const ARROW=k=>poly([[0,.5],[-.42,.06],[-.17,.06],[-.17,-.42],[.17,-.42],[.17,.06],[.42,.06]].map(p=>[p[0]*k,p[1]*k]));
const HEATER=k=>shape(s=>{s.moveTo(-.56*k,.5*k);s.quadraticCurveTo(-.26*k,.52*k,0,.66*k);s.quadraticCurveTo(.26*k,.52*k,.56*k,.5*k);s.bezierCurveTo(.62*k,-.1*k,.36*k,-.5*k,0,-.74*k);s.bezierCurveTo(-.36*k,-.5*k,-.62*k,-.1*k,-.56*k,.5*k)});
/** Point +Y of an object along a direction. */
const aim=(o,x,y,z)=>{o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(x,y,z).normalize());return o};
const put=(o,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1)=>{o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.setScalar(s);return o};
const brass=()=>mat(0xffb42e,{rough:.27,metal:.45,clear:.5}),chrome=()=>mat(0xdfe6ee,{rough:.18,metal:.8});
/** Hot, saturated yellow that glows without washing out to white. */
const hot=(c=0xffb000,e=0xff8a00,k=.55)=>mat(c,{rough:.35,clear:.6,emissive:e,glow:k});
/** Fat brass cartridge case standing on y=0: rim, groove, body, shoulder, neck. */
const casing=(r,h)=>mesh(lathe([[0,0],[r*.98,0],[r*1.06,.02],[r*1.06,.075],[r*.98,.095],[r*.84,.11],[r*.84,.15],[r,.185],[r*1.0,h*.76],[r*.97,h*.8],[r*.82,h*.9],[r*.8,h*.93],[r*.8,h],[0,h]],48),brass());

export default {
SpringLegs:{rarity:'common',build(){const boot=mat(0xffa51c,{rough:.3,clear:.8}),trim=plastic(C.red),sole=plastic(C.cream),g=group();
 g.add(mesh(loft([[.67,.2,.01,.01,90],[.655,.2,.1,.13,90],[.57,.215,.165,.21,90],[.4,.235,.195,.245,88],[.2,.27,.235,.235,78],[-.03,.33,.34,.215,50],[-.12,.5,.29,.21,20],[-.15,.7,.25,.215,2],[-.15,.9,.265,.235,0],[-.15,1.08,.29,.255,0]],40),boot));
 g.add(mesh(torus(.275,.06,44),trim,-.15,1.09,0,PI/2,0,0,[1.03,.9,1]),mesh(cyl(.25,.22,.02,36),matte(C.charcoal),-.15,1.085,0,0,0,0,[1.03,1,.9])); // rolled cuff and the dark inside
 const plan=shape(s=>{s.moveTo(-.4,.17);s.bezierCurveTo(-.52,.12,-.52,-.12,-.4,-.17);s.bezierCurveTo(-.1,-.18,.1,-.24,.38,-.24);s.bezierCurveTo(.76,-.24,.76,.24,.38,.24);s.bezierCurveTo(.1,.24,-.1,.18,-.4,.17)});
 g.add(mesh(soft(plan,.08,.04),sole,0,.02,0,PI/2),mesh(soft(plan,.02,.045),trim,0,-.05,0,PI/2));
 g.add(mesh(torus(.255,.035,40),trim,-.145,.72,0,PI/2,0,0,[1,.87,1.5]),mesh(rbox(.16,.15,.05,.03),brass(),-.1,.72,.235),mesh(rbox(.09,.075,.06,.02),trim,-.1,.72,.24)); // strap and buckle
 g.add(mesh(cyl(.31,.31,.07,40),chrome(),.05,-.13,0),mesh(helix(.27,-.17,-.86,4,.062),chrome(),.05,0,0),mesh(cyl(.31,.31,.06,40),chrome(),.05,-.88,0));
 g.add(mesh(lathe([[0,-.13],[.4,-.13],[.45,-.09],[.45,-.03],[.4,.03],[0,.03]],44),trim,.05,-.93,0),mesh(torus(.4,.022,44),sole,.05,-.915,0,PI/2));
 for(const [y,s] of [[.98,.42],[.68,.3]])g.add(mesh(soft(poly([[0,.5],[-.6,-.08],[-.6,-.42],[0,.12],[.6,-.42],[.6,-.08]].map(p=>[p[0]*s,p[1]*s])),.07,.035),plastic(C.white),.47,y,.02));
 g.rotation.z=.1;return bake(group(g))}},

QuickJab:{rarity:'common',build(){const cream=plastic(C.cream),all=group();
 for(const two of[0,1]){const red=two?mat(0xffa800,{rough:.3,clear:.8}):mat(0xc80f08,{rough:.28,clear:.9}),g=group();   // one, two
 g.add(mesh(loft([[-.4,0,.21,.2,-90],[-.24,0,.235,.225,-90],[-.05,.03,.33,.29,-90],[.2,.06,.41,.35,-90],[.42,.05,.4,.35,-90],[.6,.02,.3,.28,-90],[.69,.01,.15,.15,-90],[.705,.01,.01,.01,-90]],44),red));
 g.add(mesh(loft([[-.02,-.17,.02,.02,-90,.05],[.02,-.18,.13,.2,-90,.06],[.2,-.22,.2,.3,-90,.07],[.42,-.2,.2,.3,-90,.07],[.56,-.14,.13,.2,-90,.06],[.6,-.12,.01,.01,-90,.05]],36),red)); // curled fingers
 g.add(mesh(loft([[-.2,.1,.02,.02,-90,.2],[-.16,.11,.1,.09,-90,.22],[0,.15,.135,.125,-90,.31],[.2,.17,.145,.135,-90,.38],[.36,.14,.125,.12,-90,.39],[.44,.12,.07,.07,-90,.385],[.46,.115,.005,.005,-90,.38]],28),red)); // thumb
 g.add(mesh(lathe([[.24,-.42],[.31,-.43],[.35,-.38],[.345,-.2],[.325,0],[.31,.12],[.29,.19],[.25,.22],[.2,.2]],48),cream,-.5,0,0,0,0,-PI/2),mesh(torus(.335,.04,44),red,-.84,0,0,0,PI/2),mesh(torus(.3,.03,44),red,-.36,0,0,0,PI/2),mesh(cyl(.27,.27,.02,36),matte(C.charcoal),-.925,0,0,0,0,PI/2));
 if(!two){const w=group(mesh(lathe([[0,-.07],[.27,-.07],[.32,-.04],[.33,.02],[.31,.07],[.27,.085],[.262,.05],[0,.05]],52),brass(),0,0,0,PI/2),mesh(cyl(.265,.265,.02,44),plastic(C.white),0,0,.05,PI/2));  // the stopwatch
 for(let i=0;i<12;i++){const a=i*PI/6;w.add(mesh(rbox(i%3?.018:.034,i%3?.035:.06,.02,.006),matte(C.charcoal),sin(a)*.215,cos(a)*.215,.065,0,0,-a))}
 const slice=shape(s=>{s.moveTo(0,0);s.absarc(0,0,.165,PI/2,PI/2-2.1,true);s.closePath()});
 w.add(mesh(extrude(slice,.012,.002),plastic(C.lime),0,0,.066),mesh(rbox(.036,.19,.02,.01),plastic(C.red),.078,-.045,.088,0,0,-2.1),mesh(cyl(.035,.035,.04,20),brass(),0,0,.088,PI/2));
 w.add(mesh(cyl(.05,.05,.09,20),brass(),0,.36,0),mesh(cyl(.085,.085,.08,24),plastic(C.red),0,.43,0),mesh(cap(.035,.06,12),brass(),.24,.29,0,0,0,-.72));
 put(w,-.6,0,.4,0,0,-.2,.98);g.add(w)}
 for(const [x,y,l,r] of two?[[-1.3,.16,.3,.075],[-1.3,-.16,.3,.075]]:[[-1.3,.24,.3,.075],[-1.42,0,.5,.09],[-1.3,-.24,.3,.075]])g.add(mesh(cap(r,l,14),plastic(C.white),x,y,0,0,0,PI/2));
 g.rotation.set(0,.1,.42);if(two){g.position.set(-.42,.86,-.7);g.scale.setScalar(.86)}else g.position.set(.12,-.12,.1);all.add(g)}return bake(all)}},

FrostRounds:{rarity:'rare',build(){const ice=mat(0xc4f1ff,{rough:.1,clear:1,flat:true,emissive:0x4fc4f5,glow:.28}),deep=mat(0x7fd8fa,{rough:.12,clear:1,flat:true,emissive:0x2f9fe0,glow:.3}),snow=matte(0xf7fcff),g=group(),b=group(casing(.36,.98));
 const spike=(r,h,m)=>mesh(lathe([[r*.8,0],[r,h*.22],[r*.8,h*.62],[0,h]],6),m);
 const tip=mesh(lathe([[.3,0],[.34,.14],[.33,.34],[.25,.6],[.13,.8],[0,.9]],8),ice,0,.96,0);b.add(tip);
 for(const [a,h,l,m] of [[.5,.98,.34,deep],[2.3,.98,.38,ice],[3.9,1,.3,deep],[5.4,.97,.36,ice]])b.add(Object.assign(aim(spike(.12,l,m),cos(a)*.75,1,sin(a)*.75)).translateY(0).translateX(0));
 b.children.slice(-4).forEach((o,i)=>{const a=[.5,2.3,3.9,5.4][i];o.position.set(cos(a)*.24,.95,sin(a)*.24)});
 b.add(mesh(torus(.3,.1,36),snow,0,.95,0,PI/2));                                                                                 // snow collar that runs down the brass in icicles
 for(let i=0;i<11;i++){const a=i/11*2*PI,l=[.3,.16,.4,.2,.34,.14,.42,.22,.3,.18,.36][i];b.add(mesh(loft([[0,.1,.02,.02,180],[0,.07,.1,.07,180],[0,-l*.35,.08,.06,180],[0,-l*.8,.05,.045,180],[0,-l,.004,.004,180]],12,3),snow,cos(a)*.345,.84,sin(a)*.345,0,-a+PI/2))}
 put(b,0,-.72,0,0,0,-.2);g.add(b);
 g.add(mesh(ball(.5,32),snow,-.12,-.84,0,0,0,0,[1.25,.36,1]),mesh(ball(.28,24),snow,.4,-.86,.18,0,0,0,[1.2,.5,1]),mesh(ball(.24,24),snow,-.6,-.86,.2,0,0,0,[1.2,.5,1]));
 for(const [x,z,h,r,tx,m] of [[-.52,.12,.62,.15,-.4,ice],[-.36,.36,.4,.12,-.2,deep],[.42,.3,.44,.13,.45,ice],[.62,.02,.34,.1,.8,deep],[-.74,.16,.32,.09,-.9,deep]]){const s=aim(spike(r,h,m),tx,1,z*.6);s.position.set(x,-.84,z);g.add(s)}
 const fl=group();for(let i=0;i<6;i++){const a=group(mesh(rbox(.075,.34,.075,.03),snow,0,.17,0),mesh(rbox(.06,.15,.07,.025),snow,.05,.24,0,0,0,-.85),mesh(rbox(.06,.15,.07,.025),snow,-.05,.24,0,0,0,.85));a.rotation.z=i*PI/3;fl.add(a)}
 fl.add(mesh(cyl(.09,.09,.09,6),ice,0,0,.02,PI/2));put(fl,-.52,.42,.1,0,0,.2,.95);g.add(fl);return bake(g)}},

// A fat bullet leans out from behind the shield it was fired at: a crossed plaster on its head, two thick clay eyebrows, and it has not forgotten.
Grudge:{rarity:'rare',build(){const g=group(),s=group(),b=group(),G=(x,y,X,Y,r)=>Math.exp(-((x-X)**2+(y-Y)**2)/r/r);
 /** Clay pressed onto a curved wall: an outline [[x,y],…] with a soft bulge of height h; on(x,y,h) says where that is in space. */
 const stick=(o,h,on,m,p=3,q=9)=>{const n=o.length,P=[...on(0,0,h)],I=[];for(let r=1;r<=q;r++)for(const[x,y]of o){const f=r/q;P.push(...on(x*f,y*f,h*(1-f**p)**.6-.012))}
  for(let i=0;i<n;i++){const j=(i+1)%n;I.push(0,1+i,1+j);for(let r=0;r<q-1;r++){const a=1+r*n+i,c=1+r*n+j;I.push(a,a+n,c+n,a,c+n,c)}}const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(P,3));e.setIndex(I);e.computeVertexNormals();return mesh(e,m)};
 // the shield, beaten: one deep dent in the face, one in the edge
 const O=HEATER(1.12).getSpacedPoints(110).slice(0,110).map(p=>[p.x,p.y]);if(THREE.ShapeUtils.area(O.map(p=>({x:p[0],y:p[1]})))<0)O.reverse();
 const dent=(x,y,z)=>{const a=G(x,y,-.12,-.06,.19),e=G(x,y,-.62,.5,.24);return[x+e*.13,y-e*.17,z-a*.24-e*.16]};
 s.add(stick(O,.2,(x,y,h)=>dent(x*.95,y*.95,h+.03),mat(C.teal,{rough:.28,clear:.9}),2.6,26));
 const rim=O.filter((_,i)=>i%2===0).map(p=>new THREE.Vector3(...dent(p[0],p[1],.03)));s.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim,true),130,.085,12,true),plastic(C.cream)));
 for(const[x,y]of[[-.58,.5],[.58,.5],[-.5,-.12],[.5,-.12],[0,-.78],[0,.68]])s.add(mesh(ball(.048,16),brass(),...dent(x,y,.12)));
 put(s,-.3,-.34,.34,.02,-.1,.13);g.add(s);
 // the bullet
 const R=y=>y<.86?.4:.375*Math.sqrt(Math.max(0,1-((y-.86)/.92)**2.3)),on=(a0,y0,t)=>(x,y,h)=>{const u=cos(t)*x-sin(t)*y,v=y0+sin(t)*x+cos(t)*y,r=R(v),a=a0+u/Math.max(.2,r),ny=Math.min(.8,Math.max(0,(v-.86)*.62));return[sin(a)*(r+h),v+h*ny,cos(a)*(r+h)]};
 b.add(casing(.4,.86),mesh(lathe(Array.from({length:25},(_,i)=>{const y=.86+.92*(i/24)**.8;return[i===24?0:R(y+.0001),y]}),56),mat(0xf03a24,{rough:.25,clear:1})),mesh(torus(.38,.04,48),plastic(C.cream),0,.87,0,PI/2));
 const brow=[[-.2,.0],[-.17,.055],[-.08,.085],[.04,.095],[.15,.09],[.205,.045],[.2,-.03],[.14,-.075],[.02,-.055],[-.1,-.045],[-.17,-.035]],B=shape(q=>{q.setFromPoints?.(new THREE.CatmullRomCurve3(brow.map(p=>new THREE.Vector3(...p,0)),true).getPoints(44).map(p=>new THREE.Vector2(p.x,p.y)))}).getPoints().map(p=>[p.x,p.y]).slice(0,44).reverse(),clay=matte(0x2b2430);
 for(const x of[-1,1]){const o=x<0?B:B.map(p=>[-p[0],p[1]]).reverse();b.add(stick(o,.15,on(x*.6+.08,1.2,x*.42),clay,3.5))}
 const strip=(l,w)=>{const o=[];for(let i=0;i<40;i++){const a=i/40*2*PI,c=cos(a),d=sin(a),e=(v,p)=>Math.sign(v)*Math.abs(v)**p;o.push([e(c,.35)*l,e(d,.35)*w])}return o},skinny=matte(0xffd9a0);
 b.add(stick(strip(.25,.078),.035,on(.5,1.56,.62),skinny,9),stick(strip(.25,.078),.05,on(.5,1.56,-.75),skinny,9),stick(strip(.07,.07),.066,on(.5,1.56,-.75),matte(0xf0b878),9));
 put(b,.02,-.95,-.32,.08,.1,-.3,1.12);g.add(b);return bake(g)}},

Backstab:{rarity:'rare',build(){const cloth=matte(0xf0d6a4),dark=matte(0x8a5a34),wood=mat(C.wood,{rough:.5,clear:.3}),g=group();
 g.add(mesh(loft([[0,-.62,.02,.02,0],[0,-.61,.3,.2,0],[0,-.56,.37,.25,0],[0,-.35,.36,.25,0],[0,-.12,.35,.235,0],[0,.14,.45,.27,0],[0,.36,.54,.27,0],[0,.5,.5,.23,0],[0,.6,.3,.17,0],[0,.68,.15,.14,0],[0,.76,.13,.13,0],[0,.77,.01,.01,0]],48,6,.9),cloth));
 g.add(mesh(lathe([[0,0],[.15,0],[.17,.03],[.15,.07],[.07,.1],[.1,.16],[.09,.22],[0,.26]],32),wood,0,.75,0),mesh(cyl(.07,.07,.3,20),wood,0,-.7,0),mesh(lathe([[0,-.06],[.36,-.06],[.4,-.03],[.4,.02],[.34,.06],[.1,.1],[0,.1]],40),wood,0,-.84,0)); // knob, pole, foot
 for(const x of [-1,1])g.add(mesh(cyl(.13,.13,.04,28),wood,x*.5,.33,0,0,0,x*(PI/2-.25)));                                              // arm caps
 g.add(mesh(torus(.36,.028,40),dark,0,-.52,0,PI/2,0,0,[1.02,.7,1]));
 for(let i=0;i<4;i++){const y=[-.44,-.33,.5,.58][i],z=[.255,.25,.235,.19][i];for(const r of [.8,-.8])g.add(mesh(cap(.014,.09,8),dark,0,y,z,0,0,r))}   // laced spine
 const T=group();[[.33,C.red],[.23,C.white],[.13,C.red]].forEach(([r,c],i)=>T.add(mesh(lathe([[r,-.03],[r,0],[r*.95,.014],[0,.02]],44),plastic(c),0,0,i*.018,PI/2)));put(T,0,.1,.3,-.03);g.add(T);
 const blade=poly([[-.12,.66],[.12,.66],[.13,.1],[0,-.16],[-.13,.1]]);
 const d=group(mesh(extrude(blade,.02,.022,2),chrome()),mesh(rbox(.035,.56,.085,.015),metal(C.steel),0,.36,0),mesh(rbox(.44,.1,.14,.045),brass(),0,.7,0),mesh(ball(.075,20),brass(),-.23,.7,0),mesh(ball(.075,20),brass(),.23,.7,0));
 d.add(mesh(lathe([[0,.73],[.075,.74],[.095,.87],[.085,.99],[.095,1.11],[.07,1.16],[0,1.17]],28),plastic(C.navy)));for(let i=0;i<4;i++)d.add(mesh(torus(.088,.016,24),brass(),0,.8+i*.095,0,PI/2));d.add(mesh(ball(.115,24),plastic(C.red),0,1.22,0),mesh(torus(.085,.022,24),brass(),0,1.155,0,PI/2));
 aim(d,.68,.5,.5);d.rotateY(.7);d.position.set(.0,.1,.3);d.scale.setScalar(1.12);g.add(d);return bake(g)}},

// A fat alarm clock with a heart for a dial. Somebody has the huge button on top halfway down: five more minutes.
SnoozeButton:{rarity:'epic',build(){const red=mat(0xd4261c,{rough:.26,clear:1}),cream=plastic(C.cream),dark=plastic(C.charcoal),br=mat(0xffb42e,{rough:.3,metal:.45,clear:.35}),knob=mat(0xfbeacb,{rough:.6,clear:.2}),g=group(),R=.68,round=p=>lathe(new THREE.SplineCurve(p.map(q=>new THREE.Vector2(...q))).getPoints(48).map(q=>[Math.max(0,q.x),q.y]),88);
 g.add(mesh(lathe([[0,-.34],[R*.7,-.34],[R*.9,-.29],[R*1.02,-.17],[R*1.06,0],[R*1.03,.16],[R*.96,.26],[R*.87,.29],[R*.85,.2],[0,.2]],80),red,0,0,0,PI/2));                             // the drum
 g.add(mesh(torus(R*.905,.062,72),br,0,0,.275),mesh(lathe([[R*.88,.2],[R*.6,.225],[R*.3,.238],[0,.242]],64),cream,0,0,0,PI/2));
 for(let i=0;i<12;i++){const a=i*PI/6,q=i%3?0:1;g.add(mesh(cap(q?.024:.017,q?.05:.02,10),dark,sin(a)*.525,cos(a)*.525,.225,0,0,-a))}
 g.add(mesh(soft(HEART(.86),.03,.07,8),red,0,.0,.27));                                                                          // the dial
 g.add(mesh(cap(.027,.27,12),cream,-sin(.52)*.15,cos(.52)*.15+.02,.385,0,0,.52),mesh(cap(.034,.14,12),cream,-sin(2.7)*.09,cos(2.7)*.09+.02,.385,0,0,2.7),mesh(lathe([[0,-.02],[.06,-.02],[.062,.015],[.045,.04],[0,.05]],28),br,0,.02,.39,PI/2)); // five to
 for(const x of [-1,1]){const b=group(mesh(cyl(.05,.05,.2,18),dark,0,-.06,0),mesh(round([[0,.02],[.29,.0],[.335,-.012],[.352,.022],[.34,.08],[.305,.17],[.23,.255],[.12,.31],[0,.327]]),br),mesh(ball(.062,20),red,0,.345,0));
  put(b,x*.62,.6,-.02,0,0,-x*.78);g.add(b);
  g.add(mesh(loft([[x*.36,-.52,.1,.1,0],[x*.44,-.68,.095,.095,0],[x*.52,-.82,.075,.075,0],[x*.53,-.835,.01,.01,0]],24),br),mesh(ball(.1,22),dark,x*.53,-.85,0,0,0,0,[1.1,.75,1.1]))}
 const top=group(mesh(round([[0,-.1],[.25,-.1],[.3,-.05],[.3,.02],[.26,.06],[0,.06]]),dark),mesh(helix(.19,.05,.25,2.6,.034),chrome()));
 const push=group(mesh(round([[0,-.07],[.4,-.07],[.455,-.03],[.47,.05],[.445,.13],[.36,.2],[.2,.245],[0,.258]]),knob),mesh(torus(.458,.026,72),br,0,-.03,0,PI/2));put(push,.0,.29,0,.05,0,-.13);top.add(push);put(top,0,.76,0);g.add(top);
 g.rotation.z=.07;return bake(group(g))}},
};
