// Vortex: a hand-held black hole. A violet manta body cradles a black ball that floats between three claws while two gold rings
// tumble round it. Every shot throws the ball away and a new one swells up; four lamps round the swirling tail window count the shots.
// Reload: a black hole on a leash. A hungry speck eats both hoops, then starts on the gun itself, chokes, and burps the hoops back into orbit.
import {act,track,hump,rattle,ring,seg,EASE} from '../game/reload.js';
const AY=.102,BF=.222,BR=.076,HR=.066,HF=.086,SQ=.78,BIG=1.2,ARM=[.12,Math.PI-.12,-Math.PI/2];                                     // barrel line above the grip; ball: distance forward, radius; claw hinge: radius, distance forward
const BODY=[[.0001,-.098],[.044,-.098],[.0515,-.093],[.0565,-.08],[.0625,-.05],[.0645,-.018],[.0635,.018],[.0595,.05],[.0535,.078],[.0495,.1],[.0001,.1]];   // [radius, distance forward]
const bodyR=f=>{for(let i=2;i<BODY.length-1;i++)if(f<=BODY[i][1]){const [a,b]=BODY[i-1],[c,d]=BODY[i];return a+(c-a)*(f-b)/(d-b)}return .05};
const cy=f=>.03-.02*(1-ez(f,-.075,.1));                                                   // height of the body's middle, f metres forward: it stays low, so the ball is in plain sight above it
const cl=x=>Math.max(0,Math.min(1,x)),ez=(x,a,b)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
/** A flat ring whose texture runs from the hot inner edge to the violet rim. */
const gas=(k,a,b)=>{const g=new k.THREE.RingGeometry(a,b,56,3),P=g.attributes.position,U=g.attributes.uv;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),l=Math.hypot(x,y),q=(.3+.68*(l-a)/(b-a))/2/l;U.setXY(i,.5+x*q,.5+y*q)}return g};
// ---- the reload. EAT, SPIT: when hoop i goes down and when it comes back up
const EAT=[.235,.335],SPIT=[.715,.62],UP=.125,FLY=[[.05,.1,.12],[.05,.08,.13]],GAG=.455;
const MOVE={x:[[0,0],[.1,-.03,'back'],[.24,-.02],[.335,-.035],[.44,-.045,'in'],[.475,.06,'snap'],[.62,.03],[.655,.06,'out'],[.71,.03],[.745,.015,'out'],[.88,.01],[1,0]],
  y:[[0,0],[.045,-.035,'out'],[.11,.065,'back'],[.235,.065],[.335,.075],[.44,.095,'in'],[.475,.12,'snap'],[.53,.085],[.555,.125,'snap'],[.61,.065,'in'],[.645,.12,'snap'],[.705,.07,'in'],[.74,.09,'snap'],[.785,.055,'in'],[.815,.075,'snap'],[.92,.12,'out'],[1,0,'hard']],
  z:[[0,0],[.11,.03],[.335,.02],[.44,.03,'in'],[.475,.06,'snap'],[.6,.02],[.64,.04,'snap'],[.7,.0],[.735,.03,'snap'],[.92,.05],[1,0,'hard']],
  rx:[[0,0],[.045,-.1,'out'],[.11,.1,'back'],[.335,.02],[.44,-.24,'in'],[.475,.34,'snap'],[.53,.12],[.555,.36,'snap'],[.61,-.02,'in'],[.645,.3,'snap'],[.705,.02,'in'],[.74,.28,'snap'],[.785,.06,'in'],[.815,.2,'snap'],[.92,.3,'out'],[1,-.04,'hard']],
  ry:[[0,0],[.12,.3,'back'],[.44,.42],[.5,.3],[.86,.28],[1,0,'in']],rz:[[0,0],[.12,.06],[.24,.16],[.335,.08],[.44,.34,'in'],[.48,.04,'out'],[.55,.24],[.62,.14],[.655,.26,'out'],[.71,.16],[.745,.05,'out'],[.86,.14],[1,0]],
  s:[[0,0],[.11,-.05],[.335,.05],[.44,.24,'in'],[.47,-.19,'snap'],[.54,.04],[.57,-.12,'snap'],[.612,.12],[.64,-.14,'snap'],[.7,.1],[.735,-.14,'snap'],[.8,.03],[.92,.08],[1,0]]},
 OPEN=[[0,0],[.045,-.06],[.1,.8,'back'],[.335,.62],[.44,.25,'in'],[.475,.85,'snap'],[.53,.6],[.56,.8,'snap'],[.61,.45],[.64,.8,'snap'],[.7,.5],[.735,.8,'snap'],[.86,.7],[.9,-.07,'hard'],[.94,0]],
 BEND=[[0,0],[.08,0],[.22,.32],[.245,.1,'out'],[.32,.5],[.345,.25,'out'],[.44,1.2,'in'],[.468,-.3,'snap'],[.53,0,'spring'],[.555,-.2,'snap'],[.605,.2],[.635,-.2,'snap'],[.7,.2],[.73,-.2,'snap'],[.8,0]],
 HOLE=[[0,0],[.05,0],[.1,.3,'back'],[.225,.26],[.255,.52,'back'],[.325,.44],[.355,.74,'back'],[.44,.5,'in'],[.475,1.34,'snap'],[.53,1.12],[.56,1.42,'snap'],[.608,1.2],[.645,1.32,'snap'],[.7,1.05],[.74,1.18,'snap'],[.79,.8,'in'],[.85,1.12,'back'],[.92,.97],[1,1]],
 GAS=[[0,1],[.1,1.5,'back'],[.335,1.75],[.44,2.5],[.47,.7,'snap'],[.785,.72],[.825,1.75,'snap'],[.93,1,'io'],[1,1]];
const PI2=Math.PI*2,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
/** The three claws, open radians wide. */
function claws(u,open){const o=u.o;for(let i=0;i<3;i++){const a=ARM[i];o.position.set(Math.cos(a)*HR,AY+Math.sin(a)*HR,-HF);o.rotation.set(0,0,a);o.updateMatrix();u.q.rotation.set(0,-open,0);u.q.updateMatrix();o.matrix.multiply(u.q.matrix);for(const c of u.claws)c.setMatrixAt(i,o.matrix)}
 for(const c of u.claws)c.instanceMatrix.needsUpdate=true}
/** Hoop i on its orbit, moved by (x,y,z), k times as big; e 1 = tumbling, 0 = flat to the player like a smoke ring. */
function hoop(u,i,x,y,z,k,e,sx=1,fx=0,fy=0){const o=u.o,t=u.turn*(i?-.8:1),h=u.at[i];o.position.set(x,AY+y,-BF+z);o.rotation.set(wrap(i?.9+t:1.15+t*.6)*e+fx*(1-e),wrap(i?.5:-.35+t)*e+fy*(1-e),0);k*=i?1.17:1;o.scale.set(k*sx,k,k);o.updateMatrix();u.rings.setMatrixAt(i,o.matrix);o.scale.setScalar(1);h[0]=x;h[1]=y;h[2]=z;h[3]=k}
let voidMat=null,swirlMat=null;
/** Paint that lets the black hole pull at the shape it is on: bend.value 0 = nothing, 1 = drawn in like spaghetti, less than 0 = blown outwards. */
const bent=(m,bend)=>{const c=m.clone();c.onBeforeCompile=x=>{x.uniforms.bend=bend;x.vertexShader='uniform float bend;\n'+x.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 if(bend!=0.){
 #ifdef USE_INSTANCING
  transformed=(instanceMatrix*vec4(transformed,1.)).xyz;
 #endif
  vec3 q=transformed-vec3(0.,${AY},-${BF});float w=bend*max(0.,exp(-dot(q,q)*15.)*1.35-.38),a=w*1.7;q.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*q.xy;transformed=vec3(0.,${AY},-${BF})+q*max(.06,1.-.86*w);
 #ifdef USE_INSTANCING
  transformed=(inverse(instanceMatrix)*vec4(transformed,1.)).xyz;
 #endif
 }`)};return c};
/** The ball: swallows all light, with a thin burning edge. The disc: hot gas in spiral arms, cream inside, amber, then violet. */
function mats(k){const {THREE}=k;if(voidMat)return;
 voidMat=new THREE.MeshStandardMaterial({color:0,roughness:.3});
 voidMat.onBeforeCompile=x=>{x.fragmentShader=x.fragmentShader.replace('#include <opaque_fragment>','float e=1.-abs(dot(normalize(normal),normalize(vViewPosition)));outgoingLight=outgoingLight*.3+vec3(.3,.13,.75)*pow(e,2.6)*.9+vec3(2.6,1.45,.5)*smoothstep(.72,.93,e);\n#include <opaque_fragment>')};
 const map=k.canvasTex(512,512,(c,w)=>{const m=w/2;c.clearRect(0,0,w,w);const bg=c.createRadialGradient(m,m,m*.3,m,m,m);bg.addColorStop(0,'rgba(255,196,96,.9)');bg.addColorStop(.45,'rgba(226,120,60,.62)');bg.addColorStop(.8,'rgba(112,62,190,.5)');bg.addColorStop(1,'rgba(90,50,170,0)');c.fillStyle=bg;c.beginPath();c.arc(m,m,m,0,7);c.fill();
  c.lineCap='round';for(let a=0;a<5;a++)for(let i=0;i<150;i++){const t=i/150,r=m*(.24+.7*t),q=a*1.2566+t*3.6,y=Math.sin(Math.PI*Math.min(1,t*1.15));c.strokeStyle=t<.3?`rgba(255,247,220,${y})`:t<.62?`rgba(255,190,84,${y*.9})`:`rgba(186,140,255,${y*.7})`;c.lineWidth=2+20*y*(a%2?.55:1);c.beginPath();c.arc(m,m,r,q,q+.07);c.stroke()}
  c.fillStyle='#000';c.beginPath();c.arc(m,m,m*.25,0,7);c.fill()});
 swirlMat=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:THREE.DoubleSide,color:new THREE.Color(1.5,1.45,1.5)})}
export default {id:'Vortex',name:'Vortex',desc:'Orb turns into a black hole\ndrags enemies in, then blows up',tier:4,cls:'heavy',
 auto:false,aim:'zoom',recoil:[3.2,.4],rpm:54,damage:96,head:1,pellets:1,mag:4,reload:2,equip:.5,spread:.6,knock:1,range:60,move:1,
 proj:{kind:'ball',color:0xa77bff,speed:28,gravity:0,radius:.2,life:2.6,pull:7,explode:4,spin:7,trail:{color:0x8d62f0,width:.2,life:.4},
  // the same black ball the gun was holding, now bigger, with its burning disc and two crossed gold hoops
  build(k){mats(k);const {THREE,mesh,ball,group,glow}=k,d=mesh(gas(k,.2,.4),swirlMat,0,0,0,-1.25,.3,0);d.castShadow=d.receiveShadow=false;
   return group(mesh(ball(.19,28),voidMat),d,mesh(new THREE.TorusGeometry(.235,.014,8,36),k.metal(0xffb92e),0,0,0,.35,.9,0))}},
 hip:[.235,-.262,-.56],hipRot:[.03,.13,.03],adsDist:.8,zoom:.82,kick:2.6,
 build(k){const {THREE,cyl,cylZ,ball,lathe,tube,mesh,group,plastic,metal,mat,glow,bake}=k,g=new THREE.Group(),st=new THREE.Group(),fr=new THREE.Group(),PI=Math.PI,V=THREE.Vector3,add=(...m)=>st.add(...m);mats(k);
  const rbox=(w,h,d,r)=>k.rbox(w,h,d,r,2),torus=(R,r,n=36)=>new THREE.TorusGeometry(R,r,8,n),X=(p,d,b)=>k.extrude(p,d,b,3),spl=p=>new THREE.CatmullRomCurve3(p.map(q=>new V(q[0],q[1],0))).getPoints(17).map(q=>[q.x,q.y]);
  const bend={value:0},B=m=>bent(m,bend),violet=B(plastic(0x351d78)),pale=B(plastic(0x8f6be0)),ink=B(mat(0x262433,{rough:.5})),band=metal(0xffbe3c),gold=B(band),hot=B(glow(0xff9d3a,1.25));
  const Z=(f,...m)=>{const o=group(...m);o.position.set(0,cy(f),-f);st.add(o)};                       // things that sit on the barrel line, f metres forward
  // --- body: one fat curved shell, a gold waistband, a paler nose band, an ink spine with hot vents
  const shape=[];for(let i=0;i<BODY.length-1;i++)for(let q=0;q<3;q++){const [a,b]=BODY[i],[c,e]=BODY[i+1];shape.push([a+(c-a)*q/3,b+(e-b)*q/3])}shape.push(BODY.at(-1));
  const hull=lathe(shape,32).rotateX(-PI/2),hp=hull.attributes.position;for(let i=0;i<hp.count;i++)hp.setY(i,hp.getY(i)+cy(-hp.getZ(i)));hull.computeVertexNormals();add(mesh(hull,violet));
  Z(.052,mesh(torus(.0592,.006,44),gold));Z(-.07,mesh(torus(.0585,.0045,44),ink));
  Z(.074,mesh(cylZ(.0515,.0575,.034,40),ink));
  add(mesh(tube([-.085,-.05,-.012,.03,.06,.088].map(f=>[0,cy(f)+bodyR(f)-.001,-f]),.0125,24),ink),mesh(tube([-.06,-.02,.02,.06,.095].map(f=>[0,cy(f)-bodyR(f)+.002,-f]),.017,24),ink));
  for(let i=0;i<4;i++){const f=-.056+i*.03;add(mesh(rbox(.013,.008,.017,.0035),hot,0,cy(f)+bodyR(f)+.0095,-f,.12+.26*ez(f,-.07,.02)))}
  // --- gills: three slanted slots a side, each with a pale lip
  for(const s of[-1,1])for(let i=0;i<3;i++){const f=.022-i*.027,o=new THREE.Group();o.position.set(0,cy(f),-f);o.rotation.z=s*-.5;const r=bodyR(f);o.add(mesh(rbox(.01,.036,.0125,.004),pale,s*(r-.0005),0,.0045,-.42),mesh(rbox(.0105,.03,.008,.003),ink,s*(r+.0012),0,.003,-.42));st.add(o)}
  // --- manta fins, gold edged, swept back past the tail
  for(const s of[-1,1]){const o=new THREE.Group();o.position.set(0,cy(-.03)-.004,0);o.rotation.z=s>0?-.2:PI+.2;
   const out=[...spl([[.042,.05],[.074,.01],[.096,-.045],[.108,-.105]]),...spl([[.1,-.113],[.082,-.096],[.063,-.082],[.042,-.076]])],inn=out.map(([x,y])=>[.045+(x-.045)*.84,y*.86-.006]);
   o.add(mesh(X(out,.005,.0035),gold,0,0,0,-PI/2),mesh(X(inn,.013,.005),violet,0,0,0,-PI/2));st.add(o)}
  // --- tail: gold bezel round an ink plate; the window and lamps are live
  const face=new THREE.Group();face.position.set(0,cy(-.1)+.002,.1);face.rotation.x=-.32;st.add(face);face.add(mesh(cylZ(.0545,.052,.03,40),ink,0,0,-.014),mesh(lathe([[.0385,-.004],[.041,.006],[.049,.0095],[.0575,.007],[.0605,-.001],[.058,-.01]],36),gold,0,0,0,PI/2),mesh(cylZ(.05,.05,.004,36),ink,0,0,.003));
  // --- cradle: an ink cup with a gold lip that the ball hovers in front of
  const cup=group(mesh(lathe([[.0001,.004],[.03,.007],[.046,.02],[.054,.034],[.0575,.033],[.058,.024],[.054,.006],[.05,-.006]],40),ink,0,0,0,-PI/2),mesh(torus(.056,.0042,40),gold,0,0,-.034));cup.position.set(0,.044,-.074);cup.rotation.x=.4;fr.add(cup);
  for(const s of[-1,1])fr.add(mesh(tube([[s*.036,.03,-.03],[s*.062,.052,-.044],[s*.072,.084,-.062],[s*.064,AY+.007,-HF]],.0135,20),ink),mesh(torus(.0145,.0045,20),gold,s*.0705,.071,-.055,1.15,s*.2,0));
  for(let i=0;i<3;i++){const a=ARM[i],o=new THREE.Group();o.position.set(0,AY,-HF);o.rotation.z=a;o.add(mesh(cyl(.0135,.0135,.04,20),gold,HR-.004,0,0),mesh(cyl(.0075,.0075,.046,14),ink,HR-.004,0,0));fr.add(o)}
  // --- grip, trigger, guard, front handle, hoses
  add(mesh(X([[-.03,.04],[.034,.04],[.031,-.02],[.046,-.09],[.036,-.108],[-.016,-.108],[-.025,-.092],[-.024,-.02]],.03,.011),ink,0,-.036,.012,0,-PI/2));
  for(let i=0;i<4;i++)add(mesh(rbox(.056,.0095,.016,.004),pale,0,-.05-i*.02,.043+i*.0048,.22));
  add(mesh(rbox(.054,.013,.072,.006),gold,0,-.142,.022,.02));
  add(mesh(tube([[0,.0,-.02],[0,-.056,-.027],[0,-.076,-.052],[0,-.052,-.085],[0,.0,-.096],[0,.036,-.098]],.0068),gold),mesh(rbox(.013,.05,.013,.005),pale,0,-.022,-.05,-.25));
  for(const s of[-1,1])add(mesh(tube([-.055,-.015,.03,.088].map(f=>[s*(bodyR(f)*.9+.003),cy(f)-.036,-f]),.0085,20),ink),mesh(torus(.0092,.0032,16),gold,s*.0605,cy(-.01)-.036,.01,-.3),mesh(torus(.0092,.0032,16),gold,s*.0595,cy(.03)-.036,-.03,-.4));
  st.scale.z=SQ;const body=bake(group(st,fr));g.add(body);
  // --- claws: three fat hooks on hinges, drawn as instances so they can snap open together
  const W=p=>p.map(([x,y])=>[x*1.24,y*1.1]),hook=W([...spl([[-.004,-.013],[.036,.004],[.062,.05],[.068,.1],[.056,.158],[.026,.212],[-.006,.236]]),...spl([[-.008,.226],[.008,.196],[.028,.15],[.041,.1],[.037,.058],[.02,.03],[-.006,.012]])]),plate=W([...spl([[.034,.0],[.067,.05],[.0735,.1],[.062,.156]]),...spl([[.05,.15],[.058,.1],[.052,.056],[.026,.016]])]);
  const inst=o=>{const b=bake(group(o)).children[0],m=new THREE.InstancedMesh(b.geometry,b.material,3);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);g.add(m);return m},R=(m)=>{m.rotation.x=-PI/2;return m};
  const claws=[inst([R(mesh(X(hook,.021,.006),violet))]),inst([R(mesh(X(plate,.011,.0035),gold)),mesh(k.cone(.0165,.04,16),gold,-.012,0,-.262,-PI/2,0,.5),mesh(ball(.0168,16),gold,-.001,0,-.243),mesh(cyl(.0075,.0075,.039,14),gold,.055,0,-.06),mesh(cyl(.0075,.0075,.039,14),gold,.054,0,-.16)]),
   inst([mesh(rbox(.007,.013,.05,.003),hot,.0515,0,-.11),mesh(rbox(.007,.013,.03,.003),hot,.039,0,-.163,0,-.36)])];
  // --- rings: thick gold hoops with studs, so you can see them turn
  const hoops=[mesh(torus(.0945,.0064,44),band)];for(let i=0;i<6;i++){const a=i/6*2*PI;hoops.push(mesh(i%3?ball(.0078,12):cyl(.0098,.0098,.014,16),band,Math.cos(a)*.0945,Math.sin(a)*.0945,0,0,0,a+PI/2))}
  const rings=inst(hoops);rings.count=2;
  const orb=mesh(ball(BR,32),voidMat,0,AY,-BF),disc=mesh(gas(k,BR*1.04,BR*1.5),swirlMat);orb.receiveShadow=false;
  const win=mesh(new THREE.CircleGeometry(.0375,40),swirlMat,0,0,.0062);disc.castShadow=win.castShadow=disc.receiveShadow=win.receiveShadow=false;const live=group(win);live.position.set(0,face.position.y+.0008,face.position.z*SQ+.0012);live.rotation.copy(face.rotation);g.add(orb,disc,live);
  // --- four lamps on the bezel: one per shot
  const lamps=new THREE.InstancedMesh(new THREE.SphereGeometry(.0072,14,10),new THREE.MeshBasicMaterial(),4),o=new THREE.Object3D();lamps.frustumCulled=false;
  for(let i=0;i<4;i++){const a=PI/4+i*PI/2;o.position.set(Math.sin(a)*.0495,Math.cos(a)*.0495,.0105);o.scale.set(1,1,.7);o.updateMatrix();lamps.setMatrixAt(i,o.matrix);lamps.setColorAt(i,new THREE.Color(0,0,0))}live.add(lamps);
  Object.assign(g.userData,{muzzle:new V(0,AY*BIG,-.36*BIG),sight:new V(0,(AY+.128)*BIG,-BF*BIG),claws,rings,bend,body:[...body.children],at:[[0,0,0,1],[0,0,0,1]],orb,disc,win,lamps,o:new THREE.Object3D(),q:new THREE.Object3D(),on:new THREE.Color(1.9,.95,.2),off:new THREE.Color(.09,.06,.08),last:0,grow:1,gv:0,turn:0,open:0,ov:0,lit:-1});const big=group([...g.children]);big.scale.setScalar(BIG);g.add(big);this?.anim?.(g,{t:0,fire:0,spin:0,reload:-1,ammo:1},0);return g},
 anim(g,s,dt){const u=g.userData,F=s.fire,R=s.reload,on=R>=0,d=Math.min(dt||0,.033);
  if(F>u.last+.25){u.grow=0;u.gv=0;u.ov+=7}u.last=F;                                                 // a new shot: the ball is gone, the claws are thrown open
  u.gv+=((1-u.grow)*95-u.gv*11)*d;u.grow=Math.max(0,u.grow+u.gv*d);                                   // the next ball swells up and overshoots a little
  u.ov+=(-u.open*330-u.ov*17)*d;u.open=Math.max(-.07,u.open+u.ov*d);claws(u,u.open+.2*F+.012*Math.sin(s.t*2.4));
  u.turn+=d*(1.5+s.spin*3+F*22+(on?15*ez(R,.06,.24)*(1-ez(R,.42,.46))+9*ez(R,.6,.7)*(1-ez(R,.88,1)):0));
  const amt=s.ammo,size=(amt<=.01?0:.62+.38*amt)*u.grow,bob=.003*Math.sin(s.t*2.1),k=on||!dt?0:Math.exp(-16*d);
  u.orb.position.y=AY+bob;u.orb.scale.setScalar(Math.max(.001,size));u.disc.position.set(0,AY+bob,-BF);u.disc.rotation.set(-1.02+.1*Math.sin(s.t*1.3),.2,u.turn*1.7);u.disc.scale.setScalar(Math.max(.001,size*(1+.9*F)));
  u.bend.value=Math.abs(u.bend.value)<.004?0:u.bend.value*k;
  for(let i=0;i<2;i++){const h=u.at[i],q=i?1.17:1;hoop(u,i,h[0]*k,bob*.5+(h[1]-bob*.5)*k,.02*F+(h[2]-.02*F)*k,(1+.1*F)+(h[3]/q-1-.1*F)*k,1)}u.rings.instanceMatrix.needsUpdate=true;   // broken off in the middle of a meal: the hoops find their way back
  u.win.rotation.z=-u.turn*1.3;u.win.scale.setScalar(1-.18*F);
  const n=on?R<.06?Math.round(amt*4):R<SPIT[1]?0:R<SPIT[0]?1:R<.795?2:R<.9?3:4:Math.round(amt*4);if(n!==u.lit){u.lit=n;for(let i=0;i<4;i++)u.lamps.setColorAt(i,i<n?u.on:u.off);u.lamps.instanceColor.needsUpdate=true}},
 beats:[[.07,'lift',.9],[.11,'hiss',1],[EAT[0],'in',.7,'spark','orb',0xffb14a],[EAT[1],'in',.9,'spark','orb',0xffb14a],[GAG,'shake',1.3],[.55,'shake',.9],[SPIT[1],'pop',1,'spark','orb'],[SPIT[0],'pop',1.1,'spark','orb'],[.795,'pop',.9,'spark','orb',0xb98cff],[.9,'rack',1],[1,'slam',1.6,'spark','orb',0xb98cff]],
 reload3d(t,o,u,x){act(o,t,MOVE);const full=u.orb.scale.x,gag=hump(t,GAG,.61),c=rattle(t,GAG+.01,.6,5,x.T),hum=hump(t,.12,.45);
  o.x+=.004*hum*Math.sin(x.time*83);o.y+=.003*hum*Math.sin(x.time*97);o.rz+=.12*c;o.ry+=.05*c;
  const open=track(t,OPEN);claws(u,open);u.open=open;u.ov=0;u.bend.value=track(t,BEND)+.05*hum*Math.sin(x.time*61);
  // the hole: a speck that grows with every bite. Too full, it bulges here and there
  const S=full+(track(t,HOLE)-full)*seg(t,.02,.1),b=.2*c+.1*ring(t,SPIT[1],7)+.1*ring(t,SPIT[0],7);u.orb.scale.set(Math.max(.001,S*(1+b)),Math.max(.001,S*(1-b)),Math.max(.001,S));u.disc.scale.setScalar(Math.max(.001,S*track(t,GAS)));
  for(let i=0;i<2;i++){const e=EAT[i],a=e-.13,p=SPIT[i];
   if(t<e){const q=seg(t,a,e),f=hump(q,0,.75),j=EASE.in(seg(q,.45,1));hoop(u,i,(i?-.03:.045)*f+.006*f*Math.sin(x.time*70),(.055+.02*i)*f,.03*f,(1+.16*f)*(1-.9*j),1,1-.45*j)}                       // it tries to get away, and goes down like a noodle
   else if(t<p){const k=(t<GAG?.2:BR*S*(.985+.05*gag)/.0945)/(i?1.17:1);hoop(u,i,0,0,0,k,1)}                                                                  // stuck in the throat: a gold elbow under the skin
   else{const q=seg(t,p,p+UP),f=Math.sin(Math.PI*Math.min(1,q**.7)),D=FLY[i];hoop(u,i,D[0]*f,D[1]*f,D[2]*f,.35+.65*EASE.out(q)+.5*f,EASE.in(q),1,-o.rx-.1,-o.ry-.3)}}                          // and up again, as a smoke ring
  u.rings.instanceMatrix.needsUpdate=true},
 click:{ // a long breath in that climbs and never arrives; two gulps; a cough with something hard in it; three rising bells; and the floor falls away
  hiss(v,d){v.noise({f:170,f2:2300,q:2.4,t:.68,g:.42,delay:d,a:.6}).tone({type:'triangle',f:52,f2:300,t:.68,g:.3,delay:d,a:.55,fm:{f:11,d:9}}).tone({type:'sine',f:420,f2:1500,t:.66,g:.07,delay:d,a:.6,fm:{f:17,d:30}})},
  in(v,d,w,n){const p=n>2?.8:1;v.tone({type:'sine',f:620*p,f2:120*p,t:.11,g:.5,delay:d}).tone({type:'sine',f:180*p,f2:420*p,t:.06,g:.3,delay:d+.1}).noise({f:900,f2:240,q:1.4,t:.09,g:.4,delay:d}).tone({f:1175*p,f2:300,t:.12,g:.12,delay:d}).thump(.35*w,130,.09,d+.02)},
  shake(v,d,w){v.noise({f:760,f2:260,q:1.1,t:.1,g:.6*w,delay:d}).tone({type:'sawtooth',f:150,f2:64,t:.13,g:.34*w,lp:900,drive:.5,delay:d,fm:{f:31,d:40}}).tone({f:1390,t:.05,g:.13,delay:d+.03}).tone({f:883,t:.06,g:.12,delay:d+.085}).thump(.5*w,105,.12,d)},
  pop(v,d,w,n){const f=[587,784,1175][Math.max(0,Math.min(2,n-6))];v.tone({type:'sine',f:f*.25,f2:f*.75,t:.07,g:.46,delay:d}).tone({f,t:.5,g:.26,delay:d+.03,fm:{f:6,d:4}}).tone({f:f*1.504,t:.34,g:.12,delay:d+.03}).tone({f:f*2.37,t:.18,g:.07,delay:d+.03}).noise({f:1800,f2:500,q:1.2,t:.06,g:.36,delay:d}).thump(.4,170,.07,d)},
  rack(v,d){for(let i=0;i<3;i++)v.noise({f:1900+i*350,q:4,t:.03,g:.42,delay:d+i*.022});v.thump(.5,150,.09,d+.02).tone({f:587,t:.2,g:.06,delay:d+.02})},
  slam(v,d){v.thump(1.5,74,.5,d).tone({type:'sine',f:120,f2:29,t:.75,g:.7,delay:d,fm:{f:7,d:5}}).tone({type:'sawtooth',f:88,f2:33,t:.4,g:.2,lp:380,drive:.4,delay:d}).noise({f:420,f2:90,q:.7,t:.22,g:.5,delay:d}).tone({f:587,t:.6,g:.07,delay:d}).tone({f:1175,t:.45,g:.04,delay:d})}},
 // "k-VWOOMP": claws clack open, the floor drops out two octaves, air is sucked after the ball, the gold rings keep humming
 fire(v){const j=.97+Math.random()*.06;
  v.noise({type:'highpass',f:3000,t:.022,g:.45}).noise({f:640,f2:120,q:.7,t:.2,g:.6}).thump(1,150,.3)
   .tone({type:'sine',f:235*j,f2:36,t:.52,g:.6,fm:{f:13,d:16}}).tone({type:'sawtooth',f:176*j,f2:41,t:.4,g:.24,lp:620,drive:.5,fm:{f:27,d:20}})
   .noise({f:260,f2:2100,q:2.2,t:.34,g:.3,delay:.05,a:.24}).tone({type:'triangle',f:92,f2:330,t:.3,g:.16,delay:.06,a:.2});
  for(const [f,a]of[[587,.09],[883,.06],[1390,.035]])v.tone({f:f*j,f2:f*j*.985,t:.6,g:a,delay:.02,fm:{f:6,d:5}})
  v.noise({f:1700,q:4,t:.03,g:.25,delay:.3})}};
