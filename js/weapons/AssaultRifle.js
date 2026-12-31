// Hissy Fit: the Ultimate assault rifle is a snake from end to end. Pear scales with plum diamonds, a peach belly; the head is the muzzle, with a hood
// that flares and two small fangs; it has swallowed an egg, and through the crack in the shell you see how much yolk is left; the tail is coiled up as
// the stock, and the brass rattle at its end shakes with every shot. Jaw, hood, rattle, egg, bolt knob, trigger and the hot throat all move.
import {act,track,hump,rattle,ring,throwOut,seg,EASE} from '../game/reload.js';
const TAU=Math.PI*2,q=Math.PI/2,PEAR=0xc9d43a,PLUM=0x5b2149,PEACH=0xffbf95,ROW=.1;                                               // ROW: metres of snake on one sheet of skin
let SKIN=null;
/** Snake skin: 16 scales round, 6 rows a sheet, each one a pressed tile that lies over the next; a diamond down the back, half ones on the flanks, broad plates on the belly. Colour and height are painted by the same hand. */
function skin(k){if(SKIN)return SKIN;const W=1024,H=640,NC=16,NR=6,cw=W/NC,rh=H/NR,
  paint=(g,hi)=>{g.translate(0,H);g.scale(1,-1);g.fillStyle=hi?'#000':'#7d8a26';g.fillRect(0,0,W,H);                              // up on the sheet = towards the tail
   const near=(du,dv)=>Math.abs(du)/.215+Math.abs(dv-Math.round(dv))/.5,tile=(x,y,w,h,c)=>{const p=()=>{g.beginPath();g.moveTo(x-w*.5,y-h*.62);g.lineTo(x+w*.5,y-h*.62);g.bezierCurveTo(x+w*.6,y+h*.12,x+w*.26,y+h*.62,x,y+h*.72);g.bezierCurveTo(x-w*.26,y+h*.62,x-w*.6,y+h*.12,x-w*.5,y-h*.62)};
    if(hi){p();g.fillStyle='#2a2a2a';g.fill();const f=g.createRadialGradient(x,y+h*.14,1,x,y+h*.1,w*.62);f.addColorStop(0,'#fff');f.addColorStop(.5,'#d8d8d8');f.addColorStop(.8,'#7c7c7c');f.addColorStop(1,'rgba(40,40,40,0)');g.fillStyle=f;p();g.fill();return}
    p();g.fillStyle=c[2];g.fill();g.save();g.translate(x,y);g.scale(.86,.88);g.translate(-x,-y);p();const f=g.createRadialGradient(x-w*.1,y+h*.22,2,x,y,w*.72);f.addColorStop(0,c[0]);f.addColorStop(.6,c[1]);f.addColorStop(1,c[2]);g.fillStyle=f;g.fill();g.restore()},
    pear=['#d3dc48','#c4d035','#95a326'],pale=['#f6ea62','#ecdd48','#b5a530'],plum=['#7a3060','#5b2149','#3a1430'];
   for(let r=NR+1;r>=-1;r--)for(let c=-1;c<=NC;c++){const x=(c+(r&1?.5:0)+.5)*cw,y=(r+.5)*rh,du=x/W-.5,dv=y/H-.5,a=near(du,dv),b=Math.min(near(du-.27,dv-.5),near(du+.27,dv-.5))*1.5;tile(x,y,cw*1.06,rh*1.12,a<.82||b<.6?plum:a<1.12?pale:pear)}
   for(const o of[0,W])for(let r=NR;r>=-1;r--){const y=(r+.5)*rh,w=W*.172;g.beginPath();g.moveTo(o-w,y-rh*.5);g.quadraticCurveTo(o-w*1.1,y+rh*.35,o-w*.7,y+rh*.56);g.quadraticCurveTo(o,y+rh*.72,o+w*.7,y+rh*.56);g.quadraticCurveTo(o+w*1.1,y+rh*.35,o+w,y-rh*.5);
    const f=g.createLinearGradient(0,y-rh*.5,0,y+rh*.62);if(hi){f.addColorStop(0,'#555');f.addColorStop(.7,'#eee');f.addColorStop(1,'#666')}else{f.addColorStop(0,'#d98a62');f.addColorStop(.3,'#ffbf95');f.addColorStop(.8,'#ffd3b0');f.addColorStop(1,'#c9754e')}g.fillStyle=f;g.fill()}},
  t=(hi,w,h)=>k.canvasTex(w,h,g=>{g.scale(w/W,h/H);paint(g,hi)},{linear:hi,repeat:[1,1]});
 SKIN=new k.THREE.MeshPhysicalMaterial({map:t(false,W,H),bumpMap:t(true,W/2,H/2),bumpScale:1.9,roughness:.5,clearcoat:.3,clearcoatRoughness:.3});return SKIN}
/** A piece of snake along P = [[x,y,z, half width, half height],…], head end first. flat = how much of the height is left on the belly side, bow = how far the sides hang down. */
function snake(k,P,n,m=22,{flat=1,bow=0,v0=0}={}){const {THREE}=k,c=new THREE.CatmullRomCurve3(P.map(p=>new THREE.Vector3(p[0],p[1],p[2])),false,'centripetal'),X=new THREE.Vector3(1,0,0),v=new THREE.Vector3(),T=new THREE.Vector3(),N=new THREE.Vector3(),S=new THREE.Vector3(),pos=[],uv=[],ix=[],L=c.getLength(),K=P.length-1;c.arcLengthDivisions=400;c.updateArcLengths();
 for(let i=0;i<=n;i++){const t=i/n,w=c.getUtoTmapping(t)*K,a=Math.min(K-1,w|0),f=w-a,g=(j)=>{const p0=P[Math.max(0,a-1)][j],p1=P[a][j],p2=P[a+1][j],p3=P[Math.min(K,a+2)][j];return Math.max(.0005,.5*(2*p1+(p2-p0)*f+(2*p0-5*p1+4*p2-p3)*f*f+(3*p1-p0-3*p2+p3)*f**3))},rx=g(3),ry=g(4);
  c.getPointAt(t,v);c.getTangentAt(t,T);N.crossVectors(T,X).normalize();S.crossVectors(N,T).normalize();
  for(let j=0;j<=m;j++){const h=(j/m-.5)*TAU,C=Math.cos(h),s=Math.sin(h),y=(C>0?C:C*flat)*ry-bow*s*s*rx;pos.push(v.x+S.x*s*rx+N.x*y,v.y+S.y*s*rx+N.y*y,v.z+S.z*s*rx+N.z*y);uv.push(j/m,v0+t*L/ROW)}}
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+m+1;ix.push(a,b,a+1,b,b+1,a+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
 const A=g.attributes.normal;for(let i=0;i<=n;i++){const a=i*(m+1),b=a+m,x=A.getX(a)+A.getX(b),y=A.getY(a)+A.getY(b),z=A.getZ(a)+A.getZ(b),l=Math.hypot(x,y,z)||1;A.setXYZ(a,x/l,y/l,z/l);A.setXYZ(b,x/l,y/l,z/l)}return g}
// the egg: where its middle sits in the belly, how fat it is at height y, and the crack you look through
const EX=0,EY=-.066,EZ=-.112,ER=.055,EH=.075,YOLK=30,fat=y=>{const u=y/EH;return ER*Math.sqrt(Math.max(0,1-u*u))*(1-.16*u)};
/** A patch on the shell with a jagged edge, both sides at once, row by row from below, so that a draw range is a level. */
function crack(k,out,grow,n){const M=8,p=[],ix=[],y0=-.05-grow*.5,y1=.018+grow*.5,zig=[.0,.0045,-.002,.005,-.003,.004,-.001,.0055,-.003,.003,0],w=(y,s)=>{const u=(y-y0)/(y1-y0),i=u*10,a=Math.min(9,i|0),f=i-a,z=s>0?zig[a]*(1-f)+zig[a+1]*f:zig[10-a]*(1-f)+zig[9-a]*f;return .025*Math.sqrt(Math.max(0,1-(2*u-1)**2))*(1-.15*(u-.5))+z*Math.max(0,Math.sin(Math.PI*u))**.5+grow*.5};
 for(let r=0;r<=n;r++)for(const s of[-1,1])for(let c=0;c<=M;c++){const y=y0+(y1-y0)*r/n,a=c/M*2-1,z=.004+a*w(y,a),R=fat(y)+out;p.push(s*Math.sqrt(Math.max(1e-6,R*R-z*z)),y,z)}
 for(let r=0;r<n;r++)for(let s=0;s<2;s++)for(let c=0;c<M;c++){const a=r*2*(M+1)+s*(M+1)+c,b=a+2*(M+1);s?ix.push(a,b,a+1,b,b+1,a+1):ix.push(a,a+1,b,b,a+1,b+1)}
 const g=new k.THREE.BufferGeometry();g.setAttribute('position',new k.THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new k.THREE.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setIndex(ix);g.computeVertexNormals();return g}
/** The same shape, its corners dyed in one colour. */
function tint(k,g,c){const n=g.attributes.position.count,a=new Float32Array(n*3),C=new k.THREE.Color(c);for(let i=0;i<n;i++)C.toArray(a,i*3);g.setAttribute('color',new k.THREE.BufferAttribute(a,3));return g}
// the reload: a snake. It drops the empty shell, rears up, sways and rattles, tongue out, hood wide open. A fresh egg comes up in front of it. Dead still. STRIKE. It shakes its catch, a lump runs down its neck, the belly has an egg again, the bolt snaps.
const BEADS=7,JAW=-.2,KS=.68,                                                                                                   // KS: how big the gun is held (hold.js)
 MOVE={x:[[0,0],[.1,.04,'out'],[.2,.1],[.29,.05],[.38,.13],[.48,.09],[.555,.12],[.6,.05,'hard'],[.75,.06],[.9,.03],[1,0,'in']],y:[[0,0],[.06,-.035,'out'],[.105,.06,'snap'],[.2,.13],[.245,.105],[.29,.14],[.335,.11],[.38,.15],[.43,.12],[.48,.14],[.52,.14],[.555,.175,'out'],[.6,.0,'hard'],[.66,.05,'back'],[.8,.06],[.93,.12,'out'],[1,0,'hard']],
  z:[[0,0],[.06,.03],[.12,-.05,'out'],[.5,-.02],[.555,.07,'out'],[.6,-.1,'hard'],[.68,-.07],[.82,-.05],[1,0]],
  rx:[[0,0],[.06,-.16,'out'],[.11,.34,'snap'],[.2,.62,'back'],[.29,.7],[.38,.74],[.5,.72],[.555,.86,'out'],[.6,-.24,'hard'],[.66,-.08,'back'],[.8,.06],[.93,.34,'out'],[1,-.02,'hard']],
  ry:[[0,0],[.1,.4,'back'],[.2,.02],[.29,.62],[.38,-.02],[.48,.5],[.555,.5],[.6,.66],[.7,.6],[.78,.45],[.93,.2],[1,0]],rz:[[0,0],[.1,-.25,'back'],[.2,-.3],[.29,.24],[.38,-.32],[.48,.1],[.555,.02],[.6,-.2],[.8,-.16],[1,0]]},
 SPIT=[-.06,.02,-.1, 2.6,.4,1.4,.62],
 PREY={x:[[.33,.3],[.43,.13,'out'],[.555,.13],[.577,.17,'out'],[.6,0,'in']],y:[[.33,-.34],[.42,.09,'out'],[.46,.05,'in'],[.555,.055],[.577,.03,'out'],[.6,0,'in']],z:[[.33,.05],[.43,0,'out'],[.6,0]]},
 LICK=[[.175,0],[.2,1,'back'],[.235,1],[.26,0],[.35,0],[.375,1,'back'],[.42,1],[.445,0],[.78,0],[.8,1,'back'],[.83,1],[.855,0],[1,0]],RACK=[[0,0],[.845,0],[.875,1,'snap'],[.9,1],[.925,0,'hard'],[1,0]],
 GAPE=[[0,0],[.09,0],[.115,.5,'snap'],[.17,.1],[.5,.12],[.56,.95,'out'],[.597,1.05],[.614,-.08,'hard'],[.66,.0],[.77,0],[.8,.25,'out'],[.85,.05],[.93,.3],[1,0,'in']],FLARE=[[0,0],[.1,0],[.2,.34,'back'],[.29,.2],[.38,.36],[.5,.3],[.57,.42,'out'],[.6,-.25,'hard'],[.7,-.05],[.85,.1],[1,0]];
let AT=null;
/** The egg stands at one place of the screen, where the jaws will be at .6, whatever the gun is doing: the pose of the gun taken off again. */
function prey(p,o,t){const A=AT;if(!A.ok){A.ok=true;for(const c in A.o)A.o[c]=0;act(A.o,.6,MOVE);A.e.set(A.o.rx,A.o.ry,A.o.rz);A.home.set(0,.03,-.475).applyEuler(A.e);A.home.x+=A.o.x/KS;A.home.y+=A.o.y/KS;A.home.z+=A.o.z/KS}
 A.e.set(o.rx,o.ry,o.rz);A.q.setFromEuler(A.e).invert();p.position.set(A.home.x+track(t,PREY.x)-o.x/KS,A.home.y+track(t,PREY.y)-o.y/KS,A.home.z+track(t,PREY.z)-o.z/KS).applyQuaternion(A.q);p.quaternion.copy(A.q)}
export default {id:'AssaultRifle',name:'Hissy Fit',desc:'Full auto, kicks as you hold it\nten rounds in, it shoots through toys',tier:3,cls:'rifle',
 auto:true,aim:'sight',recoil:[.85,.35],rpm:560,damage:25,head:2,mag:30,reload:1.7,equip:.35,spread:2,pellets:1,knock:.6,range:90,falloff:[35,90,.7],move:.97,trick:{fit:10,pierce:1},   // it throws a fit: from the 11th round of one pull on, bullets go through one toy
 proj:{kind:'hitscan',color:0xffb52e,length:2.2,radius:.03},
 hip:[.195,-.182,-.43],hipRot:[.03,.12,-.02],adsDist:.3,zoom:.78,kick:1.35,
 build(k){AT||={ok:false,o:{x:0,y:0,z:0,rx:0,ry:0,rz:0},e:new k.THREE.Euler(),q:new k.THREE.Quaternion(),home:new k.THREE.Vector3()};const {C,THREE,cyl,cylZ,ball,lathe,extrude,group,bake,mat}=k,rbox=(w,h,d,r)=>k.rbox(w,h,d,r,Math.max(w,h)>.03?2:1),torus=(R,r,n=28)=>new THREE.TorusGeometry(R,r,8,n),S=new THREE.Group(),V=THREE.Vector3,M=skin(k);
  const brass=mat(0xf2b441,{rough:.26,metal:.8}),solid=mat(0xffffff,{rough:.38,clear:.5,vc:1}),plum=PLUM,peach=PEACH,ink=0x1d0a18,mouth=C.red,bone=0xffecd2;solid.vertexColors=true;
  const mesh=(g,m,...a)=>typeof m==='number'?k.mesh(tint(k,g,m),solid,...a):k.mesh(g,m,...a);                                           // a number = a plain colour: they all share one material
  const side=(p,w,b=.008)=>extrude(p,w-2*b,b).rotateY(q),add=(g,m,...a)=>S.add(mesh(g,m,...a));                                            // side outline [forward, y] given a width
  // one long body: neck, the bulge where the egg went, and the tail wound up twice as a stock, its tip coming up on your side
  add(snake(k,[[0,.044,-.43,.03,.026],[0,.042,-.375,.031,.028],[0,.038,-.3,.034,.033],[0,.036,-.235,.041,.042],[0,.03,-.175,.0545,.056],[0,.024,-.112,.0635,.065],[0,.03,-.045,.0545,.055],[0,.037,.02,.047,.047],[0,.039,.085,.043,.042],
   [0,.036,.15,.041,.04],[-.001,.012,.2,.0405,.0395],[-.002,-.03,.215,.039,.0385],[-.003,-.072,.19,.0375,.037],[-.006,-.087,.145,.036,.0355],[-.012,-.066,.103,.0345,.034],[-.022,-.026,.09,.033,.032],
   [-.032,.004,.116,.0315,.031],[-.037,.006,.15,.03,.0295],[-.041,-.018,.17,.0285,.028],[-.045,-.044,.156,.027,.0265],[-.05,-.048,.128,.025,.0245],[-.057,-.03,.108,.0225,.022],[-.066,-.004,.108,.0195,.019],[-.073,.02,.122,.0175,.017]],112,18),M);
  // head: the upper jaw with a snub nose and cheeks, red inside; two fangs, nostrils, cross eyes under heavy brows
  add(snake(k,[[0,.056,-.5095,.0005,.0005],[0,.056,-.507,.013,.009],[0,.056,-.5,.026,.02],[0,.055,-.482,.0375,.029],[0,.053,-.455,.0455,.0355],[0,.05,-.425,.048,.0385],[0,.047,-.395,.041,.036],[0,.044,-.365,.03,.028]],22,22,{flat:.16,v0:.25}),M);
  add(rbox(.062,.006,.085,.003),mouth,0,.0505,-.452);add(cylZ(.0165,.019,.1,22),ink,0,.036,-.43);add(torus(.0165,.0042,24),brass,0,.036,-.481);
  for(const s of[-1,1]){add(new THREE.ConeGeometry(.0062,.034,12).rotateX(Math.PI+.12),bone,s*.0225,.0335,-.4855,0,0,s*.06);add(ball(.0075,12),mouth,s*.0225,.0495,-.4855,0,0,0,[1,.6,1]);add(ball(.0032,8),ink,s*.0115,.0715,-.4995);
   add(ball(.0175,18),bone,s*.032,.077,-.453);add(ball(.0098,16),ink,s*.0392,.0785,-.4622,0,s*-.6,0,[.72,1.22,.9]);add(ball(.0034,8),bone,s*.0452,.0845,-.4672);
   add(new THREE.SphereGeometry(.0205,18,8,0,TAU,0,1.32),plum,s*.032,.077,-.452,-.3,0,s*.42)}
  // sights: a horn on the nape with a pearl on it, and two standing scales
  add(side([[.352,.062],[.392,.066],[.386,.09],[.3815,.119],[.3745,.119],[.366,.092]],.012,.004),plum);add(ball(.0056,14),bone,0,.1225,-.378);
  add(rbox(.048,.02,.042,.009),plum,0,.0895,.03);for(const s of[-1,1]){add(side([[-.043,.088],[-.016,.088],[-.021,.108],[-.0315,.1295],[-.0345,.129],[-.0405,.108]],.0095,.0038),plum,s*.0168,0,0,0,0,0);add(ball(.0032,10),bone,s*.0168,.119,.0375)}
  // bolt slot and port, lips that hold the egg, grip with belly ribs, guard
  add(k.tube([[-.046,.055,-.004],[-.052,.055,-.045],[-.0565,.055,-.1],[-.0555,.055,-.146]],.0075,16),ink);for(const z of[-.142,-.008])add(ball(.0062,12),brass,z<-.1?-.058:-.0485,.055,z);add(rbox(.012,.026,.056,.005),ink,.0545,.056,-.09);add(rbox(.013,.018,.036,.004),brass,.0558,.056,-.087);
  add(torus(.0535,.009,36).rotateX(q),plum,0,-.03,-.112,.06,0,0,[1,1,1.02]);
  add(side([[-.028,.004],[.022,.004],[.018,-.026],[.012,-.05],[.004,-.078],[-.012,-.11],[-.056,-.104],[-.05,-.07],[-.036,-.03]],.05,.014),plum);for(let i=0;i<4;i++)add(rbox(.0535,.0105,.05-.002*i,.005),peach,0,-.03-i*.0195,.0065+i*.0075,.2);
  add(torus(.026,.0055,26),plum,0,-.016,-.0355,0,q);
  const g=new THREE.Group();g.add(bake(S));const U=g.userData;
  // moving parts: bolt knob, rattle, trigger, jaw, hood, egg and its yolk, hot throat
  U.bolt=bake(group(mesh(cyl(.0062,.0062,.022,14).rotateZ(q),brass,-.0615,.055,0),mesh(ball(.0135,18),brass,-.077,.055,0)));U.bolt.position.z=-.122;
  const r=.0245;U.beads=new THREE.InstancedMesh(lathe([[.006,-.0105],[r*.8,-.0105],[r*.96,-.008],[r,-.0035],[r*.96,.0015],[r*.8,.0062],[r*.66,.0098],[r*.42,.0135],[r*.18,.0152],[.0001,.0156]],20),brass,BEADS);U.beads.castShadow=true;U.o=new THREE.Object3D();for(let i=0;i<BEADS;i++)bead(U,i,0,0,0,0);U.beads.computeBoundingSphere();   // the brass rattle: seven beads
  U.trig=mesh(side([[-.004,.004],[.006,.004],[.004,-.012],[.012,-.026],[.004,-.027],[-.004,-.012]],.014,.003),mouth,0,-.004,-.034);
  U.jaw=bake(group(mesh(snake(k,[[0,-.004,-.0845,.0005,.0005],[0,-.004,-.082,.012,.007],[0,-.004,-.074,.024,.014],[0,-.004,-.055,.034,.019],[0,-.004,-.025,.04,.022],[0,-.001,.005,.036,.022],[0,.004,.026,.026,.016]],18,20,{flat:1}),M),mesh(rbox(.056,.008,.082,.004),mouth,0,.0125,-.03)));U.jaw.position.set(0,.006,-.405);U.jaw.rotation.x=JAW;
  const HM=[mesh(snake(k,[[0,.05,-.076,.03,.022],[0,.058,-.062,.062,.018],[0,.0625,-.036,.11,.015],[0,.058,.002,.124,.015],[0,.05,.042,.1,.018],[0,.042,.08,.06,.025],[0,.037,.112,.037,.032]],24,24,{flat:.7,bow:.16,v0:.32}),M)];
  for(const s of[-1,1])HM.push(mesh(torus(.0225,.0075,26).rotateX(-q),plum,s*.067,.063,-.012,.13,0,s*-.27,[1.1,.6,1.25]),mesh(ball(.014,16),peach,s*.067,.063,-.012,.13,0,s*-.27,[1.1,.42,1.25]));
  U.hood=bake(group(...HM));U.hood.position.z=-.325;
  const egg=new THREE.Group(),prof=[];for(let i=0;i<=18;i++){const y=EH*Math.sin((i/18-.5)*Math.PI);prof.push([i%18?fat(y):0,y])}egg.add(mesh(lathe(prof,30),bone));
  for(let i=0;i<30;i++){const y=EH*(-.93+1.75*((i*.7549+.1)%1)),a=TAU*((i*.5698+.05)%1),x=Math.sin(a),z=Math.cos(a),R=fat(y);if(Math.abs(x)>.8&&y>-.05&&y<.017)continue;const m=mesh(ball(.0042+.0046*((i*.37)%1),6),plum,x*R,y,z*R,0,0,0,[1,1,.3]);m.lookAt(x*R*4,y+y*R/EH*R/EH*3,z*R*4);egg.add(m)}
  egg.add(mesh(crack(k,.0006,.006,12),bone),mesh(crack(k,.0011,0,12),ink));U.mag=bake(egg);U.mag.position.set(EX,EY,EZ);
  U.yolk=mesh(crack(k,.0017,-.0035,YOLK),mat(0xffac1c,{rough:.25,glow:.55}));U.mag.add(U.yolk);
  U.hot=new THREE.MeshStandardMaterial({color:0x2a2c33,roughness:.5,emissive:0xff4208,emissiveIntensity:0});U.glow=mesh(cylZ(.0205,.0205,.03,20),U.hot,0,.036,-.45);U.heat=0;U.shake=0;
  // only for the reload: its tongue, red and forked, kept in the throat, and the lump that travels under the skin
  U.tongue=mesh(extrude([[-.011,0],[.011,0],[.013,.075],[.031,.122],[.022,.128],[0,.094],[-.022,.128],[-.031,.122],[-.013,.075]],.005,.0032).rotateX(-q).rotateZ(1.05),mouth,0,.03,-.36);U.tongue.visible=false;
  U.lump=mesh(snake(k,[[0,0,-.115,.01,.01],[0,0,-.085,.034,.034],[0,0,-.045,.06,.06],[0,0,0,.074,.074],[0,0,.045,.06,.06],[0,0,.085,.034,.034],[0,0,.115,.01,.01]],16,20),M,0,.034,-.11);U.lump.visible=false;
  g.add(U.bolt,U.beads,U.tongue,U.trig,U.mag,U.glow,U.jaw,U.hood,U.lump);U.muzzle=new V(0,.036,-.502);U.sight=new V(0,.1335,.03);return g},
 anim(g,s,dt){const U=g.userData,f=s.fire,r=s.reload;
  U.heat+=((s.spin>.5||f>.5?1:0)-U.heat)*Math.min(1,dt*(f>.1?1.1:.7));U.shake=Math.max(f,U.shake-dt*4);          // the throat warms while you hold the trigger
  if(r>.93)U.shake=1;const w=U.shake;U.bolt.position.z=-.122+Math.min(1,f*1.5)*.088;                                                           // after a reload it goes on rattling for a moment
  for(let i=0;i<BEADS;i++){const e=i&1;bead(U,i,(e?Math.sin(s.t*139+2):Math.sin(s.t*151))*.0016*w*(1+i*.4),Math.sin(s.t*(e?127:118)+e*1.57)*.0026*w*(1+i*.3),e?f*.0018:-f*.0018,0)}U.beads.instanceMatrix.needsUpdate=true;
  U.trig.rotation.x=-(s.spin>.05||f>.3?.3:0);U.hot.emissiveIntensity=U.heat*U.heat*3.2+f*1.6;
  U.jaw.rotation.x=JAW-.3*f;U.hood.scale.set(1+.14*U.heat+.1*f,1,1);                                                                             // it spits: the jaw drops with every shot, the hood opens the longer you hold
  U.mag.position.set(EX,EY-f*.003,EZ);U.mag.rotation.x=r<0?Math.sin(s.t*96)*.03*w:0;
  U.yolk.geometry.setDrawRange(0,Math.ceil((r>.33?1:s.ammo)*YOLK-.001)*96)},
 beats:[[.05,'lift',.8],[.11,'spit',1,'goo','mag'],[.19,'hiss',.5],[.23,'tail',.5],[.32,'tail',.6],[.36,'hiss',.6],[.41,'tail',.75],[.6,'bite',1.35,'spark','jaw'],[.655,'shake',.7],[.735,'gulp',.9,'crumb','mag'],[.79,'hiss',.3],[.875,'rack',.8],[.925,'tick',.9],[1,'slam',1.2,'dust']],
 reload3d(t,o,u,x){act(o,t,MOVE);const T=x.time;
  const s=rattle(t,.61,.75,3,x.T);o.rz+=.3*s;o.ry+=.16*s;o.x+=.014*s;
  o.s+=-.12*hump(t,.03,.09)+.2*hump(t,.555,.6)-.16*hump(t,.597,.66)+.1*hump(t,.08,.14)-.06*hump(t,.87,.93);o.rz+=.12*ring(t,.875,5);
  // the empty shell drops out; the next egg comes up from below, sees the snake, and trembles; it stands still on the screen while the snake sways round it
  if(t<.335){if(t>.31)u.mag.visible=false;throwOut(u.mag,t,.105,.29,SPIT)}
  else if(t<.735){if(u.mag.visible=t>.335&&t<.614){prey(u.mag,o,t);u.mag.rotateZ(.13*Math.sin(T*43)*hump(t,.4,.6)+.1);u.mag.scale.multiplyScalar(1-.45*seg(t,.585,.612))}}
  else{const e=1-seg(t,.735,.775);u.mag.scale.multiplyScalar(1-.4*e*e+.16*hump(t,.755,.82));u.mag.position.y+=.03*e}
  // down it goes: a lump under the skin from the jaws to the belly, and what is left of it runs on into the tail
  const g=seg(t,.612,.735);if(u.lump.visible=g>0&&g<1){const e=g*g*(3-2*g);u.lump.position.set(0,.044-.014*e,-.37+.26*e);u.lump.scale.set(1+.1*e,1+.1*e,1-.15*e)}
  const w=t<.5?1.5*hump(t,.12,.58)*(t<.49?1:0):1.1*hump(t,.61,.72)+1.3*hump(t,.9,1.05);for(let i=0;i<BEADS;i++)bead(u,i,(Math.sin(T*71)*.86+Math.sin(T*(104+i*7)+i)*.14)*.0021*i*w,Math.sin(T*(83+i*5)+i)*.0045*w,.0032*i*hump(t,.12,.55),hump(t,.77+i*.013,.83+i*.013));u.beads.instanceMatrix.needsUpdate=true;
  const k=track(t,LICK);if(u.tongue.visible=k>.02){u.tongue.position.z-=.125*k;u.tongue.rotation.set(.32*Math.sin(t*x.T*46),.12*Math.sin(t*x.T*33),0)}
  u.jaw.rotation.x-=track(t,GAPE);u.hood.scale.x+=track(t,FLARE);u.bolt.position.z+=.088*track(t,RACK)},
 // spit, a tail like a maraca, the bite, the lump going down
 click:{spit(v,d,w){v.noise({f:3000,f2:900,q:1.4,t:.05,g:.6,delay:d}).tone({f:520,f2:150,t:.06,g:.34,delay:d}).noise({f:1900,q:3,t:.03,g:.4,delay:d+.012}).tone({type:'square',f:360,f2:200,t:.035,g:.14,lp:1800,delay:d+.012})},
  hiss(v,d,w){v.noise({type:'highpass',f:4200,f2:6200,t:.3,g:.3*(.5+w),a:.05,delay:d}).noise({f:3000,f2:4200,q:2.5,t:.24,g:.1,a:.04,delay:d})},
  tail(v,d,w){for(let i=0;i<6;i++)v.noise({f:5200+(i&1)*900,q:3.4,t:.02,g:(.16+.045*i)*(.5+w),delay:d+i*.024}).tone({type:'triangle',f:3100+(i&1)*500,t:.012,g:.035,delay:d+i*.024})},
  bite(v,d,w){v.noise({f:2600,q:2.4,t:.03,g:.85,delay:d}).noise({f:1200,f2:420,q:1.2,t:.07,g:.7,delay:d}).tone({type:'square',f:300,f2:105,t:.07,g:.34,lp:1600,delay:d}).thump(1,150,.15,d).tone({type:'triangle',f:2900,f2:2300,t:.06,g:.13,delay:d+.015,fm:{f:380,d:600}})},
  gulp(v,d){v.tone({f:330,f2:105,t:.12,g:.4,delay:d}).tone({f:150,f2:290,t:.08,g:.24,delay:d+.13}).noise({f:600,f2:300,q:4,t:.1,g:.2,delay:d})}},
 // a dry crack, a barking wooden body, a deep punch, then the brass rattle answering behind it
 fire(v){const p=.95+Math.random()*.1;v.noise({type:'highpass',f:2600,f2:1400,t:.035,g:.55}).noise({f:1500*p,f2:320,q:.6,t:.13,g:.6}).tone({type:'sawtooth',f:330*p,f2:62,t:.11,g:.42,drive:.6,lp:2100}).thump(1,142*p,.15)
  .tone({type:'triangle',f:3150*p,f2:2500,t:.03,g:.12,delay:.03,fm:{f:410,d:700}}).tone({type:'triangle',f:3900*p,f2:3000,t:.035,g:.09,delay:.055,fm:{f:530,d:800}})}};
const BASE=[-.0745,.026,.126],DIR=[-.16,.66,.734],SIDE=[.987,.107,.119],UP=[0,.744,-.669];                                     // the rattle: where it sits on the tail, along it, and across it
/** Bead i of the rattle: a across, b up and down, c along it (metres away from rest); fat = the lump that is just going through. */
function bead(U,i,a,b,c,fat){const d=U.o,r=1-i*.062,l=.004+i*.0148+c;d.position.set(BASE[0]+DIR[0]*l+SIDE[0]*a+UP[0]*b,BASE[1]+DIR[1]*l+SIDE[1]*a+UP[1]*b,BASE[2]+DIR[2]*l+SIDE[2]*a+UP[2]*b);d.rotation.set(.84+b*9,0,.16-a*9);d.scale.set(r*(1+.6*fat),(1-i*.03)*(1+.35*fat),r*(1+.6*fat));d.updateMatrix();U.beads.setMatrixAt(i,d.matrix)}
