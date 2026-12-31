// Tripler: a three-barrel burst rifle, navy and cherry, built on triangles. Each round of a burst punches its own barrel back, then the whole
// barrel cluster clacks round a third of a turn. Eight amber lamps on the slanted cheek are the ammo counter: one lamp = one burst.
import {act,track,throwOut,bringIn,hump,ring} from '../game/reload.js';
const Q=Math.PI/2,TAU=Math.PI*2,NV=0x1d428f,LT=0x4a7fd6,OR=0xd23b46,CR=0xfff0d2,DK=0x23262e,
 CY=.045,T=.031,SY=.156,LAMPS=8,KICK=.034,HINGE=.17,                                 // cluster axis height, barrel offset from it, scope height
 clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=(x,a,b)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
// the reload: three brothers who do everything on the count of three. ONE two three, the empty tubes pop out and each lets its barrel shoot forward; they whirl round and are flung wide open like the seats of a chair carousel; then every full tube
// comes flying from another side and knocks the whole gun away: TAK (from the left), TAK (from the right), TOK (from below), and its barrel slams home. Three clacks of the drum, loaded.
const OUTS=[.13,.185,.24],INS=[.5,.6,.7],MOVE={x:[[0,0],[.1,.07,'back'],[.25,.09],[.33,.17],[.46,.18],[INS[0],.09,'in'],[.54,.17,'snap'],[INS[1],.135,'in'],[.64,.07,'snap'],[INS[2],.1,'in'],[.88,.07],[1,0]],
  y:[[0,0],[.04,-.03,'out'],[.11,.09,'back'],[.25,.1],[.33,.055],[.46,.05],[INS[0],.08,'in'],[.54,.1,'out'],[INS[1],.08],[.64,.1,'out'],[.69,.03,'io'],[.74,.21,'snap'],[.83,.08,'in'],[.9,.1],[1,0,'hard']],z:[[0,0],[.12,-.01],[.85,-.01],[1,0]],
  rx:[[0,0],[.04,-.1,'out'],[.11,.14,'back'],[.25,.18],[.33,.12],[.46,.2],[INS[2]-.01,.04],[.74,.46,'snap'],[.84,.06,'io'],[.91,.16,'out'],[1,-.02,'hard']],ry:[[0,0],[.11,.52,'back'],[.25,.52],[.34,.36],[.45,.36],[INS[0],.55,'in'],[.74,.55],[.88,.45],[1,0,'in']],
  rz:[[0,0],[.11,.06],[INS[0],-.02],[.54,-.62,'snap'],[INS[1],-.24,'in'],[.64,.52,'snap'],[INS[2],.14,'in'],[.76,-.05],[1,0]]},
 WT=-TAU*4/3,WHIRL=[[.24,0],[.29,.5,'out'],[.49,WT,'io'],[.75,WT],[.785,WT-.75,'hard'],[.8,WT-.7],[.83,WT-1.45,'hard'],[.845,WT-1.4],[.875,WT-TAU/3,'hard']],
 WIDE=[[.27,0],[.31,-.05,'out'],[.39,.78,'back'],[.46,.7],[.495,.36]],
 FALL=[[-.1,-.36,.05,2.5,0,2,.28],[-.03,-.38,.1,3.4,0,-1.2,.28],[.08,-.36,.12,2.8,0,-2.6,.28]],FROM=[[-.44,-.12,-.02,0,0,3.4,.07],[.44,-.14,-.02,0,0,-3.4,.07],[0,-.5,-.02,-1.6,0,0,0]],SHOOT=[[0,0],[1,1,'back']],CALM=[0,0,0],SHOVE=[0,0,0],OPEN=[0,0,0];
let PAINT=null,lastT=-9,nth=0;
/** One shiny paint for every colour (the colour sits in the vertices), brushed with soft patches and a few honest scratches. */
function paint(k){if(PAINT)return PAINT;const map=k.canvasTex(256,256,(g,w,h)=>{g.fillStyle='#ececec';g.fillRect(0,0,w,h);
  for(let i=0;i<24;i++){const x=i*71%w,y=i*113%h,r=34+i*17%50;for(const o of[-w,0,w])for(const p of[-h,0,h]){const q=g.createRadialGradient(x+o,y+p,0,x+o,y+p,r);q.addColorStop(0,i%2?'rgba(120,125,150,.3)':'rgba(255,255,255,.5)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,w,h)}}
  g.lineCap='round';for(let i=0;i<11;i++){const x=i*89%w,y=i*61%h,l=5+i*11%14;g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=1+i%2;g.beginPath();g.moveTo(x,y);g.lineTo(x+l,y+(i%5-2)*2);g.stroke()}},{repeat:[1,1]});
 PAINT=new k.THREE.MeshPhysicalMaterial({map,vertexColors:true,roughness:.36,clearcoat:.65,clearcoatRoughness:.22});return PAINT}
/** Area-weighted normals (flat sides stay flat, bevels round off), box-mapped texture coordinates in metres, and an optional vertex colour. */
function skin(k,geo,color){const g=geo.index?geo.toNonIndexed():geo,p=g.attributes.position.array,N=g.attributes.normal.array,n=p.length/9,F=[],at=new Map(),key=i=>Math.round(p[i]*2e4)+','+Math.round(p[i+1]*2e4)+','+Math.round(p[i+2]*2e4),uv=new Float32Array(n*6);
 for(let f=0;f<n;f++){const a=f*9,ux=p[a+3]-p[a],uy=p[a+4]-p[a+1],uz=p[a+5]-p[a+2],vx=p[a+6]-p[a],vy=p[a+7]-p[a+1],vz=p[a+8]-p[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;F.push([x,y,z,Math.hypot(x,y,z)||1e-12]);for(let c=0;c<3;c++){const q=key(a+c*3);(at.get(q)||at.set(q,[]).get(q)).push(f)}}
 for(let f=0;f<n;f++){const A=F[f],X=Math.abs(A[0]),Y=Math.abs(A[1]),Z=Math.abs(A[2]);for(let c=0;c<3;c++){const i=f*9+c*3,j=(f*3+c)*2;let x=0,y=0,z=0;for(const o of at.get(key(i))){const B=F[o];if(A[0]*B[0]+A[1]*B[1]+A[2]*B[2]>=.68*A[3]*B[3]){x+=B[0];y+=B[1];z+=B[2]}}const l=Math.hypot(x,y,z)||1;N[i]=x/l;N[i+1]=y/l;N[i+2]=z/l;
  uv[j]=(X>Y&&X>Z?p[i+2]:p[i])*4+.3;uv[j+1]=(Y>X&&Y>Z?p[i+2]:p[i+1])*4+.6}}
 g.setAttribute('uv',new k.THREE.BufferAttribute(uv,2));
 if(color!==undefined){const C=new k.THREE.Color(color),a=new Float32Array(n*9);for(let i=0;i<n*3;i++)C.toArray(a,i*3);g.setAttribute('color',new k.THREE.BufferAttribute(a,3))}return g}
export default {id:'Tripler',name:'Tripler',desc:'Three shots a press\none in the head finishes the job',tier:1,cls:'rifle',
 auto:false,aim:'sight',recoil:[.95,.25],burst:3,rpm:264,damage:30,head:1.9,mag:24,reload:1.6,equip:.35,spread:1.3,pellets:1,knock:.55,range:90,falloff:[22,60,.55],
 proj:{kind:'hitscan',color:0xff9238,length:1.7,radius:.028},
 hip:[.205,-.215,-.42],hipRot:[.095,.25,-.03],adsDist:.18,zoom:.5,kick:1.2,
 build(k){const {C,THREE,cylZ:cz,ball:bl,tube,mesh,metal,glow,glass,bake}=k,V=THREE.Vector3,g=new THREE.Group(),PM=paint(k),steel=metal(0xb4bfcd),brass=metal(C.gold);
  const S=new THREE.Group(),FAT=1.16,cyl=(a,b,l,n=14)=>k.cyl(a,b,l,n),cylZ=(a,b,l,n=14)=>cz(a,b,l,n),ball=(R,n=10)=>bl(R,n),torus=(R,q,n=24)=>new THREE.TorusGeometry(R,q,6,n),lathe=(a,n=28)=>k.lathe(a,n),
   extrude=(p,depth,b,seg=2,cs=6)=>{const s=p instanceof THREE.Shape?p:new THREE.Shape(p.map(q=>new THREE.Vector2(q[0],q[1])));return new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:seg,curveSegments:cs}).translate(0,0,-depth/2)},
   P=(G,geo,c,...a)=>G.add(mesh(skin(k,geo,c),PM,...a)),M=(G,geo,m,...a)=>G.add(mesh(skin(k,geo),m,...a)),bx=(w,h,d,r)=>k.rbox(w,h,d,r,w>.05||h>.05?2:1);
  /** Rounded triangle, point up: three circles of radius r, R from the centre, wrapped in one skin. Optional hole of the same shape. */
  const tri=(R,r,hole)=>{const path=(s,r,w)=>{for(let i=0;i<3;i++){const a=Q-w*i*TAU/3;s.absarc(Math.cos(a)*R,Math.sin(a)*R,r,a+w*TAU/6,a-w*TAU/6,w>0)}s.closePath();return s},s=path(new THREE.Shape(),r,1);if(hole)s.holes.push(path(new THREE.Path(),hole,-1));return s};
  const side=(p,w,b=.008)=>extrude(p,w-2*b,b).rotateY(Q),lean=.3;                                   // side outline [forward, y] of a given width; lean = slant of the cheeks
  // receiver: a prism, wide at the hips and narrow on top, so the slanted cheek faces you
  const body=(w,t,y0,y1,l,b=.012)=>{const s=new THREE.Shape();s.moveTo(-w*.62,y0);s.lineTo(w*.62,y0);s.quadraticCurveTo(w,y0,w,y0+.024);s.lineTo(t,y1-.008);s.quadraticCurveTo(t-.003,y1,t-.012,y1);s.lineTo(-t+.012,y1);s.quadraticCurveTo(-t+.003,y1,-t,y1-.008);s.lineTo(-w,y0+.024);s.quadraticCurveTo(-w,y0,-w*.62,y0);return extrude(s,l-2*b,b)};
  P(S,body(.041,.014,-.012,.094,.2),NV,0,0,-.045);
  P(S,body(.045,.018,-.016,.098,.022,.006),OR,0,0,.045);P(S,body(.045,.018,-.016,.098,.02,.006),DK,0,0,-.138);          // orange back band, dark front band
  // stock: a stubby wedge, orange butt plate, ribbed rubber pad with three brass screws
  P(S,body(.028,.01,.004,.07,.06,.011),NV,0,0,.07);P(S,body(.036,.014,-.03,.078,.018,.006),OR,0,0,.1);P(S,body(.031,.011,-.024,.07,.018,.007),DK,0,0,.112);
  for(let i=0;i<4;i++)P(S,bx(.052-i*.006,.007,.008,.003),0x3b404c,0,-.012+i*.018,.1215);M(S,cylZ(.0062,.0062,.006,14),brass,0,.0655,.121);
  // collar the barrels turn in: a big round bearing with bolts
  M(S,lathe([[.03,0],[.065,0],[.071,.005],[.071,.019],[.066,.024],[.03,.024]],36).rotateX(-Q),steel,0,CY,-.148);P(S,lathe([[.02,0],[.066,0],[.066,.012],[.061,.016],[.02,.016]],36).rotateX(-Q),DK,0,CY,-.17);
  for(let i=0;i<9;i++){const a=i/9*TAU+.17;M(S,ball(.0042,8),brass,Math.cos(a)*.0685,CY+Math.sin(a)*.0685,-.16)}
  // cheeks: lamp rail, cream pinstripe, triple-triangle badge, vents, screws
  const X=y=>.053-(y-.012)*.262;                                                                    // where the cheek surface is at height y
  for(const s of[-1,1]){P(S,bx(.012,.021,.172,.005),DK,s*X(.076),.076,-.047,0,0,s*lean);P(S,bx(.004,.0045,.15,.0018),CR,s*(X(.053)-.0005),.053,-.047,0,0,s*lean);
   for(const[y,z]of[[.0,.018],[.0205,-.0],[.0,-.018]])P(S,extrude(tri(.0062,.0022),.003,.0012,2).rotateY(s*Q),y?OR:CR,s*X(y+.012),y+.012,z+.0,0,0,s*lean*.8);
   for(let i=0;i<3;i++)P(S,bx(.006,.024,.007,.003),DK,s*(X(.024)-.001),.024,-.078-i*.015,.35,0,s*lean*.8);
   M(S,cyl(.0055,.0055,.006,14).rotateZ(Q),brass,s*X(.03),.03,.044,0,0,s*lean)}
  // fore-end under the barrels, with a fat angled front grip
  P(S,side([[.13,-.004],[.15,-.03],[.3,-.03],[.325,-.036],[.32,-.046],[.27,-.056],[.12,-.03]],.052,.008),NV,0,-.007);
  P(S,side([[.215,-.044],[.275,-.044],[.268,-.075],[.262,-.105],[.225,-.108],[.215,-.08]],.044,.011),DK);for(let i=0;i<3;i++)P(S,bx(.049,.0075,.05,.0035),OR,0,-.068-i*.015,-.2435,.06);
  M(S,cyl(.0062,.0062,.058,14).rotateZ(Q),brass,0,-.041,-.3);M(S,cyl(.0062,.0062,.058,14).rotateZ(Q),brass,0,-.036,-.18);
  // pistol grip with orange side panels, guard
  P(S,side([[-.036,-.004],[.018,-.004],[.012,-.036],[.004,-.064],[-.002,-.108],[-.05,-.108],[-.052,-.09],[-.042,-.05]],.05,.013),DK);P(S,side([[-.062,-.112],[-.054,-.124],[.004,-.124],[.008,-.112]],.056,.005),OR);
  for(const s of[-1,1]){P(S,side([[-.03,-.028],[.0,-.028],[-.008,-.066],[-.012,-.092],[-.04,-.092],[-.034,-.056]],.008,.003),OR,s*.0245);for(let i=0;i<3;i++)P(S,bx(.004,.005,.024,.0018),DK,s*.0285,-.045-i*.016,.017+i*.004)}
  P(S,tube([[0,-.016,-.018],[0,-.046,-.022],[0,-.056,-.04],[0,-.046,-.06],[0,-.016,-.064]],.0058,22),NV);
  P(S,bx(.066,.026,.074,.009),DK,0,-.028,-.104);                                                    // magazine well
  // prism scope on a clamp: hollow, so you really look through it
  P(S,bx(.034,.03,.06,.006),DK,0,.113,-.02);for(const z of[-.04,.0])P(S,bx(.045,.014,.014,.005),NV,0,.109,z);M(S,cyl(.008,.008,.058,16).rotateZ(Q),steel,0,.109,-.024);P(S,bx(.007,.012,.036,.0035),OR,-.031,.109,-.015);
  const SC=(R,r,h,d,b)=>extrude(tri(R,r,h),d,b,2,9);P(S,SC(.0225,.0168,.0148,.044,.0018),NV,0,SY,-.018);P(S,SC(.0225,.019,.0148,.011,.0028),OR,0,SY,-.046);P(S,SC(.0225,.0176,.0148,.006,.0022),DK,0,SY,.007);
  P(S,cyl(.0095,.011,.01,16).rotateZ(-Q),OR,.0395,SY-.005,-.02,0,0,.5);M(S,cyl(.0045,.0045,.013,10).rotateZ(Q),brass,.0408,SY-.0043,-.02,0,0,.5);
  g.add(...bake(S).children);
  const lens=mesh(new THREE.ShapeGeometry(tri(.0225,.0148),9),glass(0xffb070,.1),0,SY,-.045);lens.castShadow=false;lens.renderOrder=2;
  // the aiming mark: three small cream wedges round an open middle, each on a dark edge so that it also reads before a bright sky
  const R=new THREE.Group(),w=new THREE.Shape();w.moveTo(-.0019,.0088);w.lineTo(.0019,.0088);w.lineTo(0,.0032);const b=new THREE.Shape();b.moveTo(-.0034,.0098);b.lineTo(.0034,.0098);b.lineTo(0,.0014);const hot=new THREE.MeshBasicMaterial({color:CR,toneMapped:false}),edge=new THREE.MeshBasicMaterial({color:0x14182a,toneMapped:false});for(let i=0;i<3;i++)R.add(mesh(new THREE.ShapeGeometry(w),hot,0,0,.0004,0,0,Q*2+i*TAU/3),mesh(new THREE.ShapeGeometry(b),edge,0,0,0,0,0,Q*2+i*TAU/3));const mark=bake(R);mark.position.set(0,SY,-.043);for(const m of mark.children)m.castShadow=false;
  // the cluster: two clover plates and a spindle that turn, three barrels that slide through them
  const K=new THREE.Group();P(K,extrude(tri(T,.0265),.03,.0055,3,9),OR,0,0,-.372);P(K,extrude(tri(T,.0225),.012,.004,2,9),LT,0,0,-.262);P(K,cylZ(.052,.052,.014,30),LT,0,0,-.162);
  P(K,extrude(tri(.0135,.004),.004,.002,2),CR,0,0,-.392,0,0,Math.PI);M(K,cylZ(.0125,.0125,.21,18),steel,0,0,-.265);M(K,ball(.0066,14),brass,0,0,-.396,0,0,0,[1,1,.7]);
  for(let i=0;i<3;i++){const a=Q+i*TAU/3;M(K,cylZ(.0052,.0052,.008,10),brass,-Math.cos(a)*.0375,-Math.sin(a)*.0375,-.391)}
  const cl=bake(K);cl.position.set(0,CY,-.03);cl.scale.set(FAT,FAT,1);g.add(cl);
  const BM=skin(k,lathe([[.0215,-.03],[.0215,.245],[.0225,.252],[.0262,.256],[.0265,.262],[.0265,.274],[.0245,.28],[.0165,.28],[.0148,.276],[.0148,.25]],22).rotateX(-Q).translate(0,0,-.178)),
   BP=new THREE.Group();P(BP,cylZ(.0149,.0149,.004,20),0x08090c,0,0,-.432);P(BP,lathe([[.0218,0],[.0238,.002],[.0238,.01],[.0218,.012]],26).rotateX(-Q),DK,0,0,-.408);P(BP,lathe([[.0218,0],[.0245,.002],[.0245,.012],[.0218,.014]],26).rotateX(-Q),OR,0,0,-.3);
  const bm=new THREE.InstancedMesh(BM,steel,3),bp=new THREE.InstancedMesh(bake(BP).children[0].geometry,PM,3);for(const b of[bm,bp]){b.castShadow=b.receiveShadow=true;b.frustumCulled=false;cl.add(b)}
  // three tube magazines, one for each barrel
  const mag=new THREE.Group(),tubes=[];mag.position.set(0,0,-.104);mag.rotation.x=.1;P(S,bx(.058,.012,.062,.005),DK,0,-.0795,-.112,.1);for(let i=0;i<3;i++){const G=new THREE.Group(),a=-Q+i*TAU/3,x=Math.cos(a)*.0175,z=-Math.sin(a)*.021;P(G,cyl(.0168,.0168,.1,20),NV,x,-.075,z);P(G,cyl(.0185,.017,.016,20),OR,x,-.128,z);P(G,ball(.0172,16),OR,x,-.135,z,0,0,0,[1,.5,1]);P(G,torus(.0168,.0026,20),0xc3ccd8,x,-.112,z,Q);const t=bake(G);tubes.push(t);mag.add(t)}
  const trig=new THREE.Group();P(trig,side([[-.005,.004],[.005,.004],[.004,-.012],[.012,-.027],[.004,-.028],[-.005,-.012]],.013,.003),OR);const tr=bake(trig);tr.position.set(0,-.012,-.034);
  const lamps=new THREE.InstancedMesh(new THREE.SphereGeometry(1,12,8),glow(0xff7a08,1.15),LAMPS*2),d=new THREE.Object3D();lamps.castShadow=false;
  for(let i=0;i<LAMPS;i++)for(const s of[-1,1]){d.position.set(s*(X(.076)+.0055),.0775,.026-i*.0208);d.rotation.set(0,0,s*lean);d.scale.set(.0032,.0062,.0074);d.updateMatrix();lamps.setMatrixAt(i*2+(s>0?1:0),d.matrix)}
  g.add(lens,mark,mag,tr,lamps);
  Object.assign(g.userData,{muzzle:new V(0,CY,-.5),sight:new V(0,SY,.01),cl,bm,bp,mag,tubes,tr,lamps,d,r:[0,0,0],n:-1,T:9,last:0,turn:0,ang:0,av:0,wait:0});place(g.userData,CALM);return g},
 anim(g,s,dt){const u=g.userData,f=s.fire,re=s.reload,h=Math.min(dt||0,.025);u.T+=dt||0;
  for(let i=0;i<3;i++)u.r[i]*=Math.exp(-15*h);
  if(f>u.last+.04){u.n=u.T>.17?0:u.n+1;u.T=0;u.r[u.n%3]=1;if(u.n%3===2)u.wait=.07}u.last=f;         // a new shot: its own barrel slams back
  if(u.wait>0&&(u.wait-=dt)<=0)u.turn-=TAU/3;                                                       // burst done: clack, a third of a turn
  u.av+=((u.turn-u.ang)*620-u.av*29)*h;u.ang+=u.av*h;
  u.cl.rotation.z=u.ang;place(u,CALM);
  u.mag.position.y=-.002*f;
  u.tr.rotation.x=-.34*Math.max(clamp(s.spin*2),f);
  u.lamps.count=2*(re>=0?re<OUTS[0]?Math.ceil(s.ammo*LAMPS-.01):re<INS[0]?0:re<INS[1]?2:re<INS[2]?4:re<.785?6:re<.83?7:8:Math.ceil(s.ammo*LAMPS-.01))},
 // tak-tak-TOK: each round of the burst climbs a step, the last lands hardest and the barrels ratchet round behind it
 fire(v){nth=v.t-lastT<.13?(nth+1)%3:0;lastT=v.t;const p=[1,1.13,1.3][nth]*(.98+Math.random()*.04),end=nth===2;
  v.noise({type:'highpass',f:3400,t:.022,g:.5}).noise({f:1900*p,f2:480,q:.9,t:end?.13:.06,g:.6}).tone({type:'square',f:560*p,f2:120*p,t:.06,g:.24,drive:.4,lp:2600}).tone({type:'triangle',f:980*p,f2:610*p,t:.045,g:.22}).thump(end?1.05:.7,end?150:185,end?.17:.075);
  if(end)v.noise({f:2700,q:5,t:.018,g:.34,delay:.1}).noise({f:3300,q:5,t:.016,g:.28,delay:.135}).tone({type:'square',f:410,f2:230,t:.035,g:.13,delay:.17,lp:1700}).noise({f:1500,q:2.5,t:.03,g:.36,delay:.17})},
 beats:[[.04,'lift',.8],[OUTS[0],'out',.7,'smoke','mag'],[OUTS[1],'out',.8],[OUTS[2],'out',.9],[.31,'lift',.9],[INS[0],'in',1,'spark','mag'],[INS[1],'in',1.1,'spark','mag'],[INS[2],'slam',1.3,'dust','mag'],[.785,'tick',.8],[.83,'tick',.9],[.875,'tick',1],[1,'slam',1.1]],
 reload3d(t,o,u,x){act(o,t,MOVE);let k=0;
  for(let i=0;i<3;i++){const T=u.tubes[i],a=OUTS[i],b=INS[i],D=(t<.42?FALL:FROM)[i];if(t<.42)throwOut(T,t,a,a+.13,D);else bringIn(T,t,b-.15,b,D,'in');T.scale.multiplyScalar(1+1.5*(t<.42?Math.min(1,Math.max(0,t-a)*11):.75*Math.min(1,Math.max(0,b-t)*16)));
   // its barrel: shoots out like a drawer, is flung wide by the whirl, and folds up and slams home when its tube hits
   SHOVE[i]=.125*(t<b?track((t-a)/.09,SHOOT):Math.max(0,1-(t-b)/.018))-.035*ring(t,b,5);OPEN[i]=t<b?track(t,WIDE):track(b,WIDE)*Math.max(0,1-(t-b)/.022);k+=hump(t,b-.005,b+.06)}
  place(u,SHOVE,OPEN);u.cl.rotation.z+=track(t,WHIRL);
  const w=hump(t,.3,.5);const c=hump(t,.775,.81)+hump(t,.82,.855)+hump(t,.865,.905);o.rz+=.09*w*Math.sin(t*x.T*46)-.09*c;o.y+=.016*w*Math.sin(t*x.T*46+1.5)-.012*c;o.s+=.14*w-.2*k-.06*c+.07*(hump(t,OUTS[0],OUTS[0]+.05)+hump(t,OUTS[1],OUTS[1]+.05)+hump(t,OUTS[2],OUTS[2]+.05))-.1*hump(t,.94,1)},
 // one two three down, a whirr, TAK TAK TOK, and three clacks that climb
 click:{out(v,d,w,n){const f=[620,520,430][(n-1)%3];v.tone({type:'square',f,f2:f*.5,t:.05,g:.2,lp:2200,delay:d}).noise({f:2400,f2:1200,q:2.5,t:.035,g:.5,delay:d}).noise({f:900,f2:2600,q:4,t:.09,g:.2,delay:d+.015})},
  lift(v,d,w,n){if(n<1)v.noise({f:520,f2:1500,q:1.1,t:.1,g:.24,a:.03,delay:d});else{v.noise({f:500,f2:2300,q:2.4,t:.3,g:.34,a:.12,delay:d}).tone({type:'triangle',f:130,f2:420,t:.29,g:.16,a:.1,delay:d});for(let i=0;i<7;i++)v.noise({f:2600+i*110,q:6,t:.012,g:.2,delay:d+.03+i*.034})}},
  in(v,d,w,n){const p=n===5?1:1.19;v.noise({f:1500*p,f2:500,q:1.3,t:.05,g:.65,delay:d}).tone({type:'triangle',f:760*p,f2:470*p,t:.09,g:.26,delay:d}).tone({type:'square',f:240*p,f2:120*p,t:.05,g:.22,lp:1700,delay:d}).thump(.55,165*p,.09,d)},
  tick(v,d,w,n){const f=880*[1,1.26,1.5][(n-8)%3];v.tone({type:'triangle',f,f2:f*.96,t:.05,g:.2,delay:d}).noise({f:2900,q:4,t:.016,g:.42,delay:d}).tone({type:'square',f:330,f2:190,t:.028,g:.13,lp:1500,delay:d})}}
};
/** Put the three barrels in their clover seats, each pushed back by its own kick; more = metres further forward, open = how far (radians) it swings outward about its back end, one for each barrel. */
function place(u,more,open=CALM){const d=u.d;d.rotation.set(0,0,0);d.scale.setScalar(1);for(let i=0;i<3;i++){const a=Q-i*TAU/3;const A=open[i],S=Math.sin(A/2),R=T-HINGE*Math.sin(A);d.quaternion.set(Math.sin(a)*S,-Math.cos(a)*S,0,Math.cos(A/2));d.position.set(Math.cos(a)*R,Math.sin(a)*R,u.r[i]*KICK-more[i]*(1-.6*Math.min(1,Math.abs(A)))-HINGE*(1-Math.cos(A)));d.updateMatrix();u.bm.setMatrixAt(i,d.matrix);u.bp.setMatrixAt(i,d.matrix)}u.bm.instanceMatrix.needsUpdate=u.bp.instanceMatrix.needsUpdate=true}
