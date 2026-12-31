// Gumball Cannon: a corner-shop gumball machine bolted onto a candy-stripe barrel. Its face (coin plate, crank, flap) looks at the player; the globe is the ammo counter.
import {act,track,bringIn,hold,hump,rattle,ring} from '../game/reload.js';
const NB=40,BR=.0195,GR=.09,GY=.112,GZ=-.075,COL=[0xffb400,0x0c5be0,0x18a045,0xf02a88,0xff6410,0x12b3c4];   // gumballs: how many, their radius; globe: radius, centre
let pile=null,swirl=null,stripe=null,glassMat=null;
/** Drop the gumballs into the globe one by one, each into the lowest free spot, so the pile looks poured and empties from the top. */
function pour(){if(pile)return pile;let s=7;const rnd=()=>(s=s*16807%2147483647)/2147483647,P=[],R=GR-BR-.004;
 for(let n=0;n<NB;n++){let best=null;for(let c=0;c<70;c++){const a=rnd()*6.283,r=Math.sqrt(rnd())*R,x=Math.cos(a)*r,z=Math.sin(a)*r;
   for(let y=-Math.sqrt(Math.max(0,R*R-r*r));y<(best?best[1]:R);y+=.0025){if(x*x+y*y+z*z>R*R*1.001)continue;if(P.every(p=>(p[0]-x)**2+(p[1]-y)**2+(p[2]-z)**2>BR*BR*3.7)){best=[x,y,z];break}}}
  if(best)P.push(best)}
 return pile=P}
const c01=x=>Math.max(0,Math.min(1,x));
// the reload: a greedy little shop machine. It snaps up a fat gold coin, turns its crank and jams. It shivers with rage, rears up, bangs its chin on the counter: JACKPOT, gumballs shoot out of the top and rain back in.
const JACK=.58,MOVE={x:[[0,0],[.12,-.045,'back'],[.5,-.045],[.56,-.02],[.62,-.04],[.88,-.03],[1,0]],y:[[0,0],[.04,-.035,'out'],[.12,.1,'back'],[.44,.1],[.53,.2,'out'],[JACK,.015,'hard'],[.65,.07,'out'],[.86,.06],[.92,.11,'out'],[1,0,'hard']],z:[[0,0],[.13,.03],[.44,.03],[.53,.05],[JACK,-.05,'hard'],[.68,0],[1,0]],
  rx:[[0,0],[.04,-.12,'out'],[.13,.12,'back'],[.44,.1],[.53,.62,'out'],[JACK,-.3,'hard'],[.65,.1,'out'],[.86,.04],[.92,.24,'out'],[1,-.03,'hard']],ry:[[0,0],[.13,.16,'back'],[.86,.2],[1,0]],rz:[[0,0],[.13,-.12,'back'],[.22,-.1],[.36,.14],[.53,.0],[.86,0],[1,0]]},
 CRANK=[[.23,0],[.28,-1.2,'in'],[.34,-2.3,'hard'],[.4,-2],[.53,-2.2],[JACK,-2.6],[.88,-Math.PI*4,'out']],COIN=[.045,.235,.03,-9.4,Math.PI*.42,0,.03];
export default {id:'GumballCannon',name:'Gumball Cannon',desc:'A blast of bouncy gumballs\ndevastating up close',tier:1,cls:'heavy',
 auto:false,aim:'zoom',recoil:[3.8,.8],rpm:104,damage:14,head:1.4,pellets:7,mag:6,reload:1.8,equip:.45,spread:3.8,knock:2.2,range:35,falloff:[7,35,.4],
 proj:{kind:'ball',color:0xff5fa8,speed:52,gravity:7,radius:.09,life:2,bounces:1,spin:11,trail:{color:0xfff1d6,width:.05,life:.13},
  // one model serves all seven shots, so it is a swirl of every flavour: each ball starts at a random turn and shows another colour
  build(k){swirl||=k.canvasTex(320,64,(g,w,h)=>{COL.forEach((c,i)=>{g.fillStyle='#'+c.toString(16).padStart(6,'0');for(const o of[-w,0,w]){const x=i*w/6+o;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+40,h*.35,x-10,h*.65,x+34,h);g.lineTo(x+34+w/6+1,h);g.bezierCurveTo(x-10+w/6+1,h*.65,x+40+w/6+1,h*.35,x+w/6+1,0);g.fill()}})},{repeat:[1,1]});
   const m=new k.THREE.MeshPhysicalMaterial({map:swirl,roughness:.3,clearcoat:.8,clearcoatRoughness:.2});return k.group(k.mesh(k.ball(.075,18),m,0,0,0,0,0,Math.PI/2))}},
 hip:[.225,-.232,-.49],hipRot:[.03,.11,0],adsDist:.5,zoom:.84,kick:2.4,
 build(k){const {C,THREE,cyl,cylZ,ball,lathe,extrude,tube,mesh,group,plastic,metal,mat,glass,bake}=k,g=new THREE.Group(),PI=Math.PI,rbox=(w,h,d,r,q=2)=>k.rbox(w,h,d,r,q),torus=(R,r)=>new THREE.TorusGeometry(R,r,8,30);
  const red=plastic(0xd9221c),cream=plastic(0xffe9c4),chrome=mat(0xe4ebf2,{rough:.16,metal:.95}),ink=mat(0x25282f,{rough:.6}),gold=metal(C.gold),st=new THREE.Group(),add=(...m)=>st.add(...m);
  // --- cast body: a fluted pedestal under the globe, flowing into the breech
  add(mesh(lathe([[0,-.075],[.078,-.075],[.088,-.068],[.09,-.056],[.082,-.044],[.066,-.03],[.062,-.012],[.066,.004],[.08,.018],[.088,.026],[.088,.038],[.078,.044],[0,.044]],40),red,0,0,GZ));
  for(let i=0;i<14;i++){const a=i/14*2*PI;add(mesh(new THREE.CapsuleGeometry(.0065,.03,3,7),red,Math.sin(a)*.066,-.012,GZ+Math.cos(a)*.066))}
  add(mesh(torus(.087,.0055,40),chrome,0,.032,GZ,PI/2),mesh(torus(.0895,.005,40),chrome,0,-.06,GZ,PI/2));
  add(mesh(rbox(.116,.112,.135,.034,4),red,0,-.004,.002),mesh(rbox(.121,.016,.1,.007),chrome,0,-.05,.002));
  // --- the face: chrome coin plate with a slot, screws, and the flap surround under it
  const face=new THREE.Group(),F=(...m)=>face.add(...m);face.position.set(0,.022,.052);face.rotation.x=-.5;st.add(face);
  F(mesh(rbox(.118,.106,.05,.024,4),red,0,-.004,-.01),mesh(rbox(.106,.095,.012,.022,4),chrome,0,0,.0155),mesh(rbox(.096,.085,.014,.019,4),cream,0,0,.0175),mesh(cylZ(.035,.037,.012,32),red,-.006,.004,.026),mesh(torus(.036,.0045,32),chrome,-.006,.004,.031));
  F(mesh(rbox(.0105,.05,.006,.003),gold,.038,.012,.0228),mesh(rbox(.006,.043,.007,.002),ink,.038,.012,.0235));
  for(const [x,y]of[[-.04,.035],[-.04,-.034],[.04,-.034]])F(mesh(ball(.0055,10),ink,x,y,.0235,0,0,0,[1,1,.5]));
  // --- barrel: shroud, candy-stripe tube, chrome bands
  stripe||=k.canvasTex(256,256,(c,w,h)=>{c.fillStyle='#fff3dc';c.fillRect(0,0,w,h);for(let i=-3;i<4;i++){const y=i*h/2;c.fillStyle='#d9221c';c.beginPath();c.moveTo(0,y);c.lineTo(w,y+h);c.lineTo(w,y+h*1.25);c.lineTo(0,y+h*.25);c.fill();c.fillStyle='#ff9a8f';c.beginPath();c.moveTo(0,y+h*.31);c.lineTo(w,y+h*1.31);c.lineTo(w,y+h*1.34);c.lineTo(0,y+h*.34);c.fill()}},{repeat:[1,1]});
  const candy=new THREE.MeshPhysicalMaterial({map:stripe,roughness:.32,clearcoat:.7,clearcoatRoughness:.2}),brl=new THREE.Group();
  add(mesh(cylZ(.058,.064,.1,36),red,0,.012,-.185),mesh(torus(.0585,.007,36),chrome,0,.012,-.236));
  brl.add(mesh(cylZ(.047,.047,.24,36),candy,0,.012,-.335),mesh(torus(.0475,.006,36),chrome,0,.012,-.262),mesh(cylZ(.0525,.0525,.024,36),chrome,0,.012,-.418));
  for(const s of[-1,1])add(mesh(rbox(.012,.022,.075,.005),ink,s*.06,.012,-.185),mesh(ball(.006,10),chrome,s*.066,.012,-.162),mesh(ball(.006,10),chrome,s*.066,.012,-.207));
  // --- bell mouth: thick red lip with a chrome rim, dark throat
  const bell=group(mesh(lathe([[.046,0],[.05,.02],[.062,.045],[.078,.062],[.083,.07],[.081,.079],[.072,.081],[.06,.068],[.044,.04],[.04,.01]],40),red,0,0,0,-PI/2),mesh(torus(.078,.0065,40),chrome,0,0,-.079));
  add(mesh(cylZ(.056,.05,.012,28),ink,0,.012,-.462));const mouth=bake(bell);mouth.position.set(0,.012,-.43);mouth.userData.keep=true;const tubeG=bake(brl);tubeG.add(mouth);g.add(tubeG);
  // --- grip, trigger and guard
  const gr=extrude([[-.03,.03],[.032,.03],[.03,-.03],[.044,-.1],[.03,-.118],[-.022,-.118],[-.03,-.1],[-.024,-.03]],.036,.011,4);add(mesh(gr,ink,0,-.075,.012,0,-PI/2));
  for(let i=0;i<4;i++)add(mesh(rbox(.062,.009,.014,.004),red,0,-.098-i*.02,.045+i*.0045,.2));
  add(mesh(tube([[0,-.07,-.03],[0,-.112,-.036],[0,-.128,-.066],[0,-.112,-.1],[0,-.072,-.106]],.0065),chrome),mesh(rbox(.013,.036,.012,.005),gold,0,-.09,-.055,-.25));
  g.add(bake(st));
  // --- gumballs: one mesh with painted vertices; settle() writes positions only while they move
  const P=pour(),b0=ball(BR,10),nv=b0.attributes.position.count,ni=b0.index.count,geo=new THREE.BufferGeometry(),pos=new Float32Array(NB*nv*3),nor=new Float32Array(NB*nv*3),col=new Float32Array(NB*nv*3),ix=new Uint16Array(NB*ni),tint=new THREE.Color();
  for(let i=0;i<P.length;i++){tint.setHex(i%9===4?0xffeed2:COL[(i*i*7+i*3+(i>>2))%11%6]);nor.set(b0.attributes.normal.array,i*nv*3);for(let v=0;v<nv;v++)tint.toArray(col,(i*nv+v)*3);for(let q=0;q<ni;q++)ix[i*ni+q]=b0.index.array[q]+i*nv}
  for(const [n,a]of[['position',pos],['normal',nor],['color',col]])geo.setAttribute(n,new THREE.BufferAttribute(a,3));geo.setIndex(new THREE.BufferAttribute(ix,1));geo.attributes.position.setUsage(THREE.DynamicDrawUsage);geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(),GR);geo.boundingBox=new THREE.Box3(new THREE.Vector3(-GR,-GR,-GR),new THREE.Vector3(GR,GR,GR));
  const gum=new THREE.Mesh(geo,mat(0xffffff,{rough:.28,vc:1}));gum.material.vertexColors=true;gum.position.set(0,GY,GZ);gum.receiveShadow=true;g.add(gum);
  // --- glass: clear in the middle, milky at the rim, with painted window reflections
  if(!glassMat){const map=k.canvasTex(512,256,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='rgba(225,244,255,.09)';c.fillRect(0,0,w,h);c.strokeStyle='rgba(255,255,255,.85)';c.lineCap='round';for(const x of[.12,.62]){c.lineWidth=15;c.beginPath();c.moveTo(w*x,h*.36);c.lineTo(w*x,h*.55);c.stroke();c.beginPath();c.moveTo(w*x,h*.65);c.lineTo(w*x,h*.67);c.stroke();c.lineWidth=7;c.beginPath();c.moveTo(w*(x+.045),h*.37);c.lineTo(w*(x+.045),h*.48);c.stroke()}});
   glassMat=new THREE.MeshStandardMaterial({map,roughness:.06,transparent:true,depthWrite:false});glassMat.onBeforeCompile=x=>{x.fragmentShader=x.fragmentShader.replace('#include <opaque_fragment>','float rim=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.4);outgoingLight+=vec3(.55,.75,.9)*rim*.5;diffuseColor.a=clamp(diffuseColor.a+rim*.62,0.,1.);\n#include <opaque_fragment>')}}
  const shell=mesh(ball(GR,32),glassMat,0,GY,GZ);shell.castShadow=shell.receiveShadow=false;shell.renderOrder=2;g.add(shell);
  // --- lid (hinged at the front, pops for a refill)
  const lid=bake(group(mesh(lathe([[0,.034],[.018,.033],[.038,.024],[.05,.009],[.055,.002],[.055,-.006],[.05,-.009],[0,-.009]],36),red,0,0,.045),mesh(torus(.0545,.0045,36),chrome,0,-.003,.045,PI/2),mesh(cyl(.012,.016,.008,20),chrome,0,.034,.045),mesh(ball(.0115,16),chrome,0,.041,.045)));lid.position.set(0,GY+.08,GZ-.045);g.add(lid);
  // --- crank: hub and two fat paddles; flap below it
  const crank=bake(group(mesh(cylZ(.013,.015,.03,24),chrome,0,0,.008),mesh(rbox(.08,.021,.014,.0065),chrome,0,0,.024),mesh(rbox(.026,.034,.02,.009),chrome,-.034,0,.026),mesh(rbox(.026,.034,.02,.009),chrome,.034,0,.026),mesh(ball(.009,14),chrome,0,0,.032,0,0,0,[1,1,.6])));crank.position.set(-.006,.004,.032);
  const flap=bake(group(mesh(rbox(.05,.026,.009,.005),chrome,0,-.013,0))) ;flap.position.set(0,-.05,.022);
  const coin=bake(group(mesh(cyl(.026,.026,.0055,30),gold,0,0,0,0,0,PI/2),mesh(torus(.0235,.0028,30),gold,0,0,0,0,PI/2),mesh(extrude(k.star(.0145,.0068),.0062,.001,1),red,0,0,0,0,PI/2)));coin.position.set(.038,.012,-.012);coin.visible=false;   // waits behind the coin plate until a reload
  const fg=group(crank,flap,coin);fg.position.copy(face.position);fg.rotation.copy(face.rotation);g.add(fg);
  Object.assign(g.userData,{muzzle:new THREE.Vector3(0,.012,-.52),sight:new THREE.Vector3(0,GY+.137,GZ),tubeG,mouth,coin,geo,b0:b0.attributes.position.array,nv,P,lid,crank,flap,last:0,turn:0,ang:0,av:0,e:0,shown:-1});
  settle(g.userData,P.length,0,-1);return g},
 anim(g,s,dt){const u=g.userData,f=s.fire,re=s.reload,d=Math.min(dt||0,.033);
  if(f>u.last+.25){u.turn+=Math.PI;u.e=1}u.last=f;                                                        // a new shot: half a turn of the crank, and the globe is shaken
  const goal=u.turn;if(re<0&&u.re>.9)u.e=.8;u.re=re;
  u.av+=((goal-u.ang)*260-u.av*19)*d;u.ang+=u.av*d;if(!d)u.ang=goal;u.crank.rotation.z=-u.ang+.5;u.crank.position.z=.032-.01*f;
  u.tubeG.position.z=.04*f;const q=1+.24*f;u.mouth.scale.set(q,q,1-.2*f);                                    // the barrel slams back and the bell gulps
  u.flap.rotation.x=-1.1*f-.25*Math.max(0,Math.sin(u.e*22))*u.e;
  u.lid.rotation.x=-.14*f;u.lid.position.y=GY+.08+.012*f;
  const N=u.P.length,have=Math.round(s.ammo*N),n=re>=0?N:have;u.have=have;if(re>=0)u.e=Math.max(u.e,.55*hump(re,.36,.54),re>JACK?.75*(1-(re-JACK)/(1-JACK)):0);
  if(u.e>.01||re>=0||n!==u.shown){settle(u,n,s.t,re);u.e*=Math.exp(-3.6*d);if(u.e<.01)u.e=0}},
 // cork pop, hollow barrel, seven marbles leaving one after another, then the crank ratchets round
 fire(v){v.noise({type:'highpass',f:2600,t:.025,g:.55}).noise({f:1000,f2:190,q:.6,t:.18,g:.7}).tone({type:'triangle',f:560,f2:88,t:.15,g:.62,drive:.3}).tone({type:'sine',f:300,f2:620,t:.06,g:.22,delay:.012}).thump(1,125,.22);
  for(let i=0;i<7;i++){const f=850+Math.random()*1000;v.tone({f:f*1.25,f2:f*.7,t:.045,g:.15,delay:.018+i*.015})}
  for(let i=0;i<5;i++)v.noise({f:2900+i*160,q:7,t:.016,g:.3,delay:.2+i*.042}).tone({f:2300+Math.random()*1500,t:.03,g:.035,delay:.1+i*.05});v.noise({f:1500,q:3,t:.03,g:.3,delay:.42})},
 beats:[[.04,'lift',.9],[.2,'in',.9,'spark','coin'],[.28,'tick',.6],[.34,'rack',.9],[.41,'shake',1],[.48,'lift',.8],[JACK,'slam',1.3,'dust'],[.65,'pop',.5,'spark','lid'],[.7,'pop',.5],[.75,'pop',.5],[.8,'pop',.5],[.87,'rack',.8],[1,'slam',1.2,'dust']],
 reload3d(t,o,u,x){act(o,t,MOVE);const w=rattle(t,.35,.52,5,x.T),j=rattle(t,JACK+.02,.88,6,x.T),up=hold(t,JACK,JACK+.04,.83,.87),C=u.coin;
  // the coin: comes tumbling in, big, and is swallowed on edge
  if(t>.05&&t<.24){bringIn(C,t,.05,.2,COIN,'in');const s=Math.min(1,(t-.05)/.15);C.position.z+=.034-.05*c01((t-.2)/.03);C.scale.setScalar(Math.min(1,(t-.05)*40)*(1+1.2*(1-s**6)))}
  u.crank.rotation.z+=track(t,CRANK)+.3*w;u.crank.position.z+=.008*Math.abs(w);
  u.lid.rotation.x+=1.55*up+.25*Math.abs(w)+.12*up*j;u.lid.position.y+=.014*up+.012*Math.abs(w);u.lid.rotation.x+=.3*Math.abs(ring(t,.87,5));
  u.flap.rotation.x-=.9*Math.abs(w)+.8*hump(t,JACK,.7)+.5*Math.abs(j);u.tubeG.position.z+=.05*hump(t,.51,JACK)-.06*ring(t,JACK,4);const m=.35*hump(t,JACK,JACK+.12)+.08*Math.abs(j);u.mouth.scale.x+=m;u.mouth.scale.y+=m;
  o.rz+=.17*w+.13*j;o.x+=.014*w+.012*j;o.ry+=.08*w;o.s+=.1*hump(t,.2,.27)-.14*hump(t,.17,.21)+.14*hump(t,.47,JACK)-.24*hump(t,JACK-.01,JACK+.07)+.05*Math.abs(j)-.1*hump(t,.93,1)},
 // ka-ching, a crank that will not go, teeth chattering, a bang, then the bells
 click:{in(v,d){v.tone({f:2093,t:.07,g:.24,delay:d}).tone({f:2794,t:.34,g:.26,delay:d+.055}).tone({f:5588,t:.2,g:.06,delay:d+.055}).noise({f:3800,q:4,t:.02,g:.4,delay:d})},
  shake(v,d){for(let i=0;i<5;i++)v.noise({f:2500+i%2*700,q:5,t:.02,g:.3,delay:d+i*.034}).tone({type:'square',f:180+i%2*40,t:.024,g:.13,lp:1200,delay:d+i*.034})},
  pop(v,d,w,n){const f=[1047,1319,1568,2093][(n-7)&3];v.tone({f,t:.16,g:.2,delay:d}).tone({f:f*2,t:.09,g:.07,delay:d});for(let i=0;i<4;i++)v.tone({f:1500+((i*7+n*5)%9)*170,f2:1300+((i*7+n*5)%9)*130,t:.03,g:.13,delay:d+.012+i*.021})}}};
/** Place the first n gumballs. After a shot they hop and swirl (u.e = how shaken); in a refill the new ones (from u.have on) shoot up through the open lid like a fountain and rain back in. */
function settle(u,n,t,re){const A=u.geo.attributes.position,out=A.array,B=u.b0,L=u.nv*3,R=GR-BR-.002,N=u.P.length,have=u.have||0;
 for(let i=0;i<u.P.length;i++){const p=u.P[i];let x=p[0],y=p[1],z=p[2],s=i<n?1:0;
  if(u.e>0){const a=u.e*(.5+.5*Math.sin(i*2.4)),c=8.8*u.e*u.e*(p[1]+.05)*Math.sin(t*9+i),co=Math.cos(c),si=Math.sin(c),w=x*co-z*si;z=x*si+z*co;x=w;y+=.034*a*Math.abs(Math.sin(t*15+i*1.7))}
  let fly=0;if(re>=0&&i>=have){const b=JACK+.155*(i-have)/Math.max(1,N-have),q=(re-b)/.1;if(q<=0)s=0;else if(q<1){fly=1;const r=(i*5%7)/7,a=i*2.4;x=x*q*q+Math.cos(a)*.035*4*q*(1-q);z=z*q*q+Math.sin(a)*.035*4*q*(1-q);y=-R+(y+R)*q+(.12+.13*r)*4*q*(1-q);s=Math.min(1,.4+q*2.4)}}
  if(!fly){const l=Math.hypot(x,y,z);if(l>R){const k=R/l;x*=k;y*=k;z*=k}}
  for(let j=0,o=i*L;j<L;j+=3,o+=3){out[o]=x+B[j]*s;out[o+1]=y+B[j+1]*s;out[o+2]=z+B[j+2]*s}}
 A.needsUpdate=true;u.shown=n}
