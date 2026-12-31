// Plasma Rifle: the all-rounder. A fat cream and charcoal rifle with a round porthole of green plasma on its left side.
// The liquid is the ammo counter: it drains and sloshes with every shot. Empty, it is thirsty: it hangs its head and pants, catches a carton of juice
// on its nose, throws its head back and drinks it flat in four gulps, spits the carton away and burps.
import {act,part,track,hump,rattle,ring,seg,throwOut,bringIn,EASE} from '../game/reload.js';
const GREEN=0x35ff6a;
const PANT=[.055,.13,.205],CATCH=.385,GULP=[.45,.52,.59,.66],SLURP=.715,SPIT=.775,BURP=.89;
const MOVE={x:[[0,0],[.08,-.02],[.24,-.02],[.29,0,'snap'],[.385,.05],[.73,.05],[.775,.06],[.8,.0,'snap'],[1,0]],
  y:[[0,0],[.05,.02,'out'],[.23,.035],[.255,.0],[.29,.1,'snap'],[.35,.07],[.385,.025],[.41,.065,'out'],[.7,.075],[.75,.045],[.785,.08,'snap'],[.84,.05],[.88,.015],[.905,.115,'snap'],[.93,.11],[1,0,'hard']],
  z:[[0,0],[.29,.03,'snap'],[.385,.02],[.41,.07,'out'],[.75,.05],[.79,-.03,'snap'],[.88,.03],[.905,-.03,'snap'],[1,0]],
  rx:[[0,0],[.06,-.2,'out'],[.22,-.27],[.255,-.32],[.29,.16,'snap'],[.33,.2],[.37,.5,'in'],[.41,.58,'back'],[.7,.68],[.745,.82],[.79,.12,'snap'],[.84,.2],[.88,-.12],[.905,.34,'snap'],[.93,.3],[1,-.03,'hard']],
  ry:[[0,0],[.08,.22,'back'],[.24,.26],[.29,.1,'snap'],[.385,.06],[.74,.1],[.8,.26,'snap'],[.9,.3],[1,0]],
  rz:[[0,0],[.08,.14,'back'],[.24,.2],[.29,-.12,'snap'],[.385,-.24],[.72,-.2],[.79,.12,'snap'],[.84,-.1],[.89,.08],[1,0]],
  s:[[0,0],[.255,-.08],[.29,.1,'snap'],[.35,0],[.385,.04],[.405,-.12,'snap'],[.45,.02],[.7,.06],[.75,.14],[.785,-.14,'snap'],[.83,.02],[.88,-.14],[.905,.16,'snap'],[.95,.04],[1,0]]},
 COME=[.16,-.42,.2, 4.4,1.2,-2.2, .1],SIP=[0,.012,-.49],BIG=1.8,AWAY=[.36,.4,.2, -7,2,5, .4],
 FLAT={x:[[.45,1],[.475,.8,'snap'],[.52,.83],[.545,.62,'snap'],[.59,.65],[.615,.45,'snap'],[.66,.48],[.685,.3,'snap'],[.74,.2]],y:[[.45,1],[.475,1.05,'snap'],[.59,.98],[.615,1.1,'snap'],[.685,1.14,'snap']],z:[[.45,1],[.475,.86,'snap'],[.52,.9],[.545,.72,'snap'],[.59,.76],[.615,.56,'snap'],[.66,.6],[.685,.42,'snap'],[.74,.34]],r:[[.45,0],[.475,.16,'snap'],[.545,-.2,'snap'],[.615,.26,'snap'],[.685,-.3,'snap']]},
 LEVEL=[[.485,0],[.515,.24,'back'],[.555,.24],[.585,.48,'back'],[.625,.48],[.655,.72,'back'],[.695,.72],[.73,1.03,'back'],[.9,1.03],[.93,1]];
/** Outline with soft corners: [[x,y,r?],…] -> points (x = forward along the gun). */
function soft(p,r=.012){const s=[],n=p.length;p.forEach((c,i)=>{const a=p[(i+n-1)%n],b=p[(i+1)%n],q=c[2]??r,
  at=(t)=>{const dx=t[0]-c[0],dy=t[1]-c[1],l=Math.hypot(dx,dy),k=Math.min(q,l*.48)/l;return[c[0]+dx*k,c[1]+dy*k]},A=at(a),B=at(b);
  for(let j=0;j<5;j++){const t=j/4,u=1-t;s.push([u*u*A[0]+2*u*t*c[0]+t*t*B[0],u*u*A[1]+2*u*t*c[1]+t*t*B[1]])}});return s}
/** The plasma behind the glass, painted in a small shader so it can hold a real, tilting liquid level. */
const plasma=THREE=>new THREE.ShaderMaterial({uniforms:{lv:{value:1},tilt:{value:0},t:{value:0},hot:{value:0},rot:{value:0}},
 vertexShader:'varying vec3 p,n,v;void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-m.xyz;gl_Position=projectionMatrix*m;}',
 fragmentShader:`varying vec3 p,n,v;uniform float lv,tilt,t,hot,rot;
  float bub(vec2 q,float k){float c=floor(q.x*k);float r=fract(sin(c*91.7)*437.5);vec2 f=vec2(fract(q.x*k)-.5,fract(q.y*k*.55-t*(.35+r*.5)+r*7.)-.5);f.y/=.55;return smoothstep(.17+r*.14,.1+r*.1,length(f));}
  void main(){vec2 q=p.zy/.056;q=vec2(q.x*cos(rot)+q.y*sin(rot),q.y*cos(rot)-q.x*sin(rot));float R=length(q),e=dot(normalize(n),normalize(v));
   float y=q.y+q.x*tilt+sin(q.x*7.+t*5.)*.02*(1.+hot*3.),L=lv*2.1-1.05,in_=smoothstep(L+.025,L-.025,y),line=smoothstep(.09,.0,abs(y-L+.05));
   float a=atan(q.y,q.x),w=sin(a*3.+R*7.-t*3.)*.5+.5;
   vec3 liq=mix(vec3(.0,.17,.035),vec3(.01,.78,.12),w*.6+.4*(1.-R))*(1.1+hot*.6)+vec3(.12,1.,.2)*pow(max(0.,1.-R*1.1),2.)*(.5+hot*.9);
   liq+=vec3(.2,.9,.3)*bub(q+3.,3.)*.6;liq+=vec3(.4,1.,.45)*line*.9;
   vec3 dry=mix(vec3(.035,.06,.06),vec3(.10,.17,.15),smoothstep(-.6,1.,q.y));
   vec3 c=mix(dry,liq,in_);c*=mix(.4,1.,smoothstep(0.,.5,e));vec3 N=normalize(n);c+=vec3(1.)*(smoothstep(.93,.965,dot(N,normalize(vec3(-.42,.62,.66))))*.75+pow(1.-e,3.)*.22);
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`});
export default {id:'PlasmaRifle',name:'Plasma Rifle',desc:'Crisp green plasma bolts\nthe last one is a big slow burp',tier:1,cls:'rifle',
 auto:true,aim:'sight',recoil:[.6,.25],rpm:520,damage:20,head:2,mag:30,reload:1.6,equip:.32,spread:1.8,pellets:1,knock:.45,range:90,trick:{end:true,damage:2,speed:38,size:4,explode:2.2},   // the last bolt of the battery is one big slow burp
 proj:{kind:'bolt',color:GREEN,speed:135,radius:.065,length:1.5,trail:{color:GREEN,width:.05,life:.09}},
 hip:[.185,-.2,-.4],hipRot:[.1,.11,-.1],adsDist:.4,zoom:.85,kick:1.05,
 build(k){const {C,THREE,mesh,rbox,cyl,cylZ,ball,torus,lathe,extrude,tube,plastic,metal,mat,group,bake}=k,g=new THREE.Group(),st=new THREE.Group(),H=Math.PI/2,BY=.08;
  const cream=plastic(C.cream),dark=plastic(C.charcoal),rub=mat(C.black,{rough:.85}),brass=metal(C.gold),lit=mat(0x0c7a30,{emissive:0x04dc36,glow:1.15,rough:.4});
  // side profile (x forward) turned into a slab w thick; X = its centre
  const slab=(p,w,m,b=.01,X=0,r)=>mesh(extrude(soft(p,r),Math.max(.001,w-b*2),b,3).rotateY(H),m,X,0,0);
  const screw=(x,y,z,r=.0055)=>[mesh(cyl(r,r*1.15,.005,14),brass,x,y,z,0,0,x<0?H:-H),mesh(rbox(.002,r*1.5,.0018,.0005,1),rub,x+Math.sign(x)*.0024,y,z,.7)];
  // frame, stock and grip: one charcoal skeleton under a cream shell
  st.add(slab([[-.11,-.03],[-.11,.012],[.05,.07],[.25,.066],[.25,.012],[.17,-.012],[.03,-.012],[-.03,.0]],.074,dark),
   slab([[-.055,.078,.02],[-.012,.105,.03],[.13,.105,.05],[.222,.092,.02],[.222,.05],[.19,.036],[-.03,.036],[-.055,.056]],.088,cream,.015),
   slab([[-.16,-.1,.02],[-.16,.006,.02],[-.08,.026,.03],[-.05,.028],[-.058,.0],[-.1,-.022],[-.116,-.095,.02]],.06,cream,.014),
   mesh(rbox(.06,.132,.026,.011),rub,0,-.046,.163));
  for(let i=0;i<4;i++)st.add(mesh(rbox(.063,.008,.02,.003,1),dark,0,-.09+i*.028,.166));
  const grip=group(mesh(rbox(.052,.135,.066,.022,3),dark,0,-.058,0));for(let i=0;i<4;i++)grip.add(mesh(rbox(.057,.009,.056,.004,1),rub,0,-.03-i*.021,.003));
  grip.add(mesh(rbox(.056,.016,.072,.007),brass,0,-.122,0));grip.position.z=.02;grip.rotation.x=.26;st.add(grip);
  st.add(mesh(new THREE.TorusGeometry(.03,.0065,10,24,Math.PI).rotateY(H),dark,0,-.012,-.056,0,0,Math.PI));
  // dressing: panel seams, screws, a green pinstripe and a cheek pad
  for(const s of[-1,1])st.add(mesh(rbox(.0912,.1015,.007,.02,2),rub,0,.0705,s>0?-.012:-.185),...screw(s*.031,-.004,.13),...screw(s*.031,-.07,.136),...screw(s*.044,.046,.034),...screw(s*.044,.082,.026),
    mesh(rbox(.003,.007,.05,.0015,1),plastic(C.green),s*.044,.066,-.045));
  // rear plate, facing you: charcoal cap, brass-ringed power lamp, two screws
  const rear=group(mesh(rbox(.062,.046,.016,.007),dark,0,0,0),mesh(torus(.0135,.0042,24),brass,0,0,.0085),mesh(ball(.0115,14),lit,0,0,.006,0,0,0,[1,1,.5]));
  for(const s of[-1,1])rear.add(mesh(cyl(.0045,.0045,.006,10),brass,s*.0235,.0,.007,H));rear.position.set(0,.07,.068);st.add(rear);
  // rubber cheek pad on the stock
  st.add(slab([[-.148,.012],[-.148,.026],[-.094,.04],[-.094,.02]],.042,dark,.006,0,.008));for(let i=0;i<2;i++)st.add(mesh(rbox(.044,.006,.007,.002,1),rub,0,.0425-i*.0055,.112+i*.02,.25));
  // top: rail, heat vents (glow under moving slats), notch and front bead
  st.add(mesh(rbox(.066,.016,.15,.007),dark,0,.121,-.062),mesh(rbox(.044,.008,.104,.003,1),lit,0,.1275,-.072));
  for(const s of[-1,1])st.add(mesh(rbox(.012,.03,.022,.005),dark,s*.021,.137,.0),mesh(ball(.0036,8),lit,s*.021,.144,.0115),mesh(rbox(.01,.016,.115,.004,2),cream,s*.0275,.13,-.073));
  // barrel: collar, glowing coil chamber between fat fins, brass bands, flared muzzle
  st.add(mesh(cylZ(.044,.05,.034,30),dark,0,BY,-.236),mesh(torus(.0455,.0055,26),brass,0,BY,-.254),mesh(cylZ(.026,.026,.15,16),dark,0,BY,-.31));
  for(let i=0;i<3;i++)st.add(mesh(lathe([[.02,-.007],[.041,-.007],[.0445,-.003],[.0445,.003],[.041,.007],[.02,.007]],28).rotateX(H),i%2?dark:cream,0,BY,-.268-i*.037));
  st.add(mesh(lathe([[.017,.0],[.036,.0],[.043,.012],[.045,.03],[.053,.054],[.054,.065],[.049,.071],[.04,.069],[.031,.052],[.02,.03],[.0,.028]],32).rotateX(-H),cream,0,BY,-.352),
   mesh(torus(.0445,.0056,26),brass,0,BY,-.379),mesh(rbox(.018,.026,.046,.006),dark,0,BY+.045,-.374),mesh(rbox(.012,.022,.016,.004),dark,0,.138,-.374),mesh(ball(.0062,12),lit,0,.1478,-.367));
  // under-barrel fore-end with grooves
  st.add(slab([[.135,-.022,.015],[.13,.02],[.3,.03],[.335,.016,.015],[.32,-.012,.015],[.25,-.03,.02]],.07,dark,.012));
  for(let i=0;i<5;i++)st.add(mesh(rbox(.074,.034,.009,.004,1),rub,0,-.002,-.18-i*.024));
  // left: the socket the cell sits in, and a ribbed hose from it to the barrel
  const cy=.03,cz=-.088,X0=-.045;
  const mount=o=>{o.position.set(X0,cy,cz);o.rotation.set(0,.62,-.2);return o};
  st.add(mount(group(mesh(lathe([[.0,-.05],[.066,-.05],[.0725,-.044],[.0735,.004],[.077,.008],[.077,.017],[.071,.022],[.06,.022],[.06,.012],[0,.012]],32).rotateZ(H),dark),
   mesh(torus(.0742,.0034,30),brass,.012,0,0,0,H))));
  st.add(mesh(tube([[-.04,.05,-.15],[-.07,.058,-.18],[-.082,.066,-.215],[-.066,.074,-.245],[-.04,.078,-.25]],.0105,20),rub),
   mesh(cylZ(.0145,.0145,.013,16),brass,-.07,.058,-.18,.1,.8),mesh(cylZ(.0145,.0145,.013,16),brass,-.055,.076,-.249,0,-1.25));
  // right: ejector plate with a moulded lightning bolt
  st.add(mesh(lathe([[0,0],[.05,0],[.053,.004],[.05,.01],[.044,.011],[0,.011]],36).rotateZ(-H),dark,.042,cy+.03,cz-.02),
   mesh(extrude([[-.006,.034],[.018,.034],[.006,.008],[.02,.008],[-.012,-.036],[-.002,-.004],[-.018,-.004]],.005,.002).rotateY(H),plastic(C.green),.054,cy+.03,cz-.02));
  st.add(mesh(rbox(.013,.036,.012,.005),brass,0,-.018,-.05,.25));g.add(bake(st));
  // the cell itself: everything that pops out on reload
  const cell=new THREE.Group(),cs=new THREE.Group();cell.position.x=-.012;
  cs.add(mesh(lathe([[.052,0],[.066,.0],[.0665,.012],[.062,.021],[.055,.022],[.0525,.016]],34).rotateZ(H),brass),mesh(cyl(.056,.05,.05,32),dark,.024,0,0,0,0,H));
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2+.52;cs.add(mesh(ball(.0052,10),dark,-.02,Math.sin(a)*.0605,Math.cos(a)*.0605,0,0,0,[.7,1,1]))}
  cell.add(bake(cs));
  const liq=mesh(new THREE.SphereGeometry(.056,32,11,0,Math.PI*2,0,H).scale(1,.42,1).rotateZ(H),plasma(THREE),-.008);liq.castShadow=false;liq.receiveShadow=false;
  cell.add(liq);const turret=mount(new THREE.Group());turret.add(cell);g.add(turret);
  // moving parts: heat slats, coil rings, charging handle, trigger, muzzle core
  const sg=group();for(let i=0;i<5;i++)sg.add(mesh(rbox(.046,.007,.0125,.003,1),dark,0,0,-.031-i*.021,.35));const slats=bake(sg);slats.position.y=.1325;g.add(slats);
  const rings=[];for(let i=0;i<2;i++){const r=mesh(torus(.0345,.0115,28),lit.clone(),0,BY,-.2865-i*.037);r.castShadow=false;rings.push(r);g.add(r)}
  const core=mesh(ball(.022,18),lit.clone(),0,BY,-.386,0,0,0,[1,1,.5]);core.castShadow=false;
  const bolt=mesh(rbox(.03,.02,.024,.008),brass,-.05,.088,.0);g.add(core,bolt);
  // a carton of juice, folded away inside the body until it is thirsty: green, a cream gable, a drop on each side and a brass straw toward the muzzle
  const cs2=new THREE.Group(),drop=[[0,.021],[.009,.004],[.0125,-.006],[.009,-.015],[0,-.019],[-.009,-.015],[-.0125,-.006],[-.009,.004]],lime=plastic(C.green);
  cs2.add(mesh(rbox(.07,.05,.078,.007),lime),mesh(rbox(.0715,.0515,.013,.005),cream,0,0,.022),mesh(extrude([[-.033,0],[.033,0],[.012,.02],[-.012,.02]],.044,.003).rotateX(H),cream,0,0,.0385),mesh(rbox(.028,.05,.012,.004),cream,0,0,.061),mesh(cylZ(.0062,.0062,.07,12),brass,.0,.0,.085));
  for(const s of[-1,1])cs2.add(mesh(extrude(drop,.004,.0015).rotateX(H),cream,0,s*.026,-.012));for(const s of[-1,1])cs2.add(mesh(extrude(drop,.004,.0015).rotateX(H).rotateZ(H),cream,s*.036,0,-.012,0,0,0,.9));
  const juice=bake(cs2);juice.position.set(0,.066,-.075);juice.visible=false;g.add(juice);
  g.userData={juice,muzzle:new THREE.Vector3(0,BY,-.43),sight:new THREE.Vector3(0,.1555,0),cell,liq,slats,rings,core,bolt,x:cell.position.x,lv:1,heat:0,sl:0,sv:0,pf:0};return g},
 anim(g,s,dt){const u=g.userData,U=u.liq.material.uniforms,f=s.fire||0,cl=(x)=>Math.min(1,Math.max(0,x)),d=Math.min(dt||0,.05);
  if(f>u.pf+.2){u.sv+=u.n?7:-6;u.n=!u.n;u.heat=Math.min(1,u.heat+.13)}u.pf=f;u.heat=Math.max(0,u.heat-d*.55);          // each shot shoves the liquid
  u.sv+=(-u.sl*170-u.sv*5)*d;u.sl+=u.sv*d;
  const R=s.reload??-1,want=s.ammo??1;u.juice.visible=false;if(R<0){u.lv+=(want-u.lv)*Math.min(1,d*16);U.rot.value*=Math.exp(-20*d)}
  u.cell.position.x=u.x-f*.003;u.cell.scale.setScalar(1+f*.035);
  U.lv.value=u.lv;U.tilt.value=u.sl-.28;U.t.value=(s.t||0)%600;U.hot.value=f;
  u.slats.position.y=.1325+u.heat*.009+f*.003;                                                                          // heat pops the vents open
  u.rings.forEach((r,i)=>{const p=cl(1-Math.abs((1-f)*3.4-i)*.8)*(f>0?1:0);r.scale.setScalar(1+p*.2);r.material.emissiveIntensity=1.3+Math.sin((s.t||0)*3-i*1.1)*.3+u.heat*.8+p*3});
  const full=s.reload<0&&s.ammo>0&&s.ammo<.04?1.1+.18*Math.sin((s.t||0)*31):0;u.core.scale.set(1+f*.55+full,1+f*.55+full,.5+f*.9+full);                    // one bolt left: it holds its breath
  u.core.material.emissiveIntensity=1.4+f*5+(s.spin||0)*.6;
  u.bolt.position.z=f*.032},
 // "tyoomp": a glassy snap, a round hollow plasma note and a short fizz. Rounder and lower than the Pew Pistol.
 fire(v){const r=.97+Math.random()*.06;v.noise({type:'highpass',f:5200,t:.018,g:.3}).tone({type:'sine',f:1050*r,f2:170,t:.13,g:.42,fm:{f:310*r,d:240},drive:.2})
   .tone({type:'triangle',f:430*r,f2:82,t:.12,g:.34,drive:.3,lp:1500}).noise({type:'bandpass',f:6200,f2:1900,q:2.2,t:.13,g:.13,delay:.018}).thump(.85,142,.13)},
 beats:[...PANT.map(t=>[t,'pant',.5]),[.285,'spot',1.1],[CATCH,'in',1],...GULP.map(t=>[t+.025,'gulp',.6]),[SLURP,'slurp',.5],[SPIT,'pop',1.1,'goo','core'],[BURP,'burp',1.2,'goo','core',GREEN],[1,'home',1.1]],
 reload3d(t,o,u,x){act(o,t,MOVE);const C=u.juice,U=u.liq.material.uniforms,T=x.time;let p=0,g=0,slosh=0;
  // thirsty: every breath lifts the vents and the ribs
  for(const a of PANT)p+=hump(t,a-.02,a+.06);o.y+=.022*p;o.rx+=.09*p;o.s+=.07*p;u.slats.position.y+=.012*p+.02*hump(t,BURP,.98);u.slats.position.y+=.004*rattle(t,BURP,.98,6,x.T);
  // four gulps: a lump runs from the muzzle down the neck into the belly
  for(let i=0;i<4;i++){const a=GULP[i],q=seg(t,a,a+.055);g+=hump(t,a,a+.06);slosh+=(i&1?1:-1)*ring(t,a+.04,5);const m=1+.9*hump(q,0,.45);u.core.scale.x*=m;u.core.scale.y*=m;
   u.rings[1].scale.multiplyScalar(1+.42*hump(q,.15,.7));u.rings[0].scale.multiplyScalar(1+.42*hump(q,.4,1));const b=hump(t,a+.045,a+.085);u.cell.scale.multiplyScalar(1+.14*b);u.cell.position.x-=.014*b}
  o.y-=.016*g;o.rx+=.07*g;o.s-=.06*g;const lv=track(t,LEVEL),wet=seg(t,.45,.72),had=x.had*(1-seg(t,.0,.1));                                // what was left is panted away
  u.lv=Math.min(1.03,Math.max(had,lv));U.lv.value=u.lv;slosh+=1.5*ring(t,SPIT,4)-1.3*ring(t,BURP,4)+.12*wet*Math.sin(T*11)*(1-seg(t,.9,1));U.tilt.value=-.28+.2*seg(t,.3,.4)*(1-seg(t,.8,.95))+slosh*1.1;U.rot.value=o.rx;u.sl=slosh;u.sv=0;U.hot.value=.5*g+hump(t,BURP,1);
  const full=.09*seg(t,.7,.74)*(1-seg(t,BURP,.92));u.cell.scale.multiplyScalar(1+full);u.cell.position.x-=.016*seg(t,.7,.74)*(1-seg(t,BURP,.92));                         // a round belly until it burps
  const dry=.12+.88*Math.max(wet,x.had*(1-seg(t,0,.1)));u.core.material.emissiveIntensity*=dry;for(const r of u.rings)r.material.emissiveIntensity*=dry;
  const b=hump(t,BURP-.01,BURP+.07);u.core.scale.multiplyScalar(1+.7*b+.5*hump(t,SPIT-.01,SPIT+.04));u.bolt.position.z+=.03*hump(t,CATCH,CATCH+.05)+.035*b;o.rz+=.05*rattle(t,BURP,.97,5,x.T);
  // the carton: tossed up from below, caught on the nose, drunk flat, spat over the shoulder
  if(t<SPIT)bringIn(C,t,.29,CATCH,COME,'lin');else{C.visible=true;throwOut(C,t,SPIT,.93,AWAY)}
  if(C.visible){C.position.x+=SIP[0];C.position.y+=SIP[1];C.position.z+=SIP[2]-.02*ring(t,CATCH,5);const e=BIG*(.35+.65*seg(t,.29,.33));C.scale.set(track(t,FLAT.x)*e,track(t,FLAT.y)*e,track(t,FLAT.z)*e);C.rotation.z+=track(t,FLAT.r)+.12*rattle(t,SLURP-.01,SPIT,5,x.T)}},
 click:{ // a dry tongue; "oh!"; four gulps, each higher as it fills; the straw finds air; and a burp out of a big brass nose
  pant(v,d,w,n){v.noise({f:1250-n*90,f2:620,q:1.1,t:.1,g:.4,a:.03,delay:d}).noise({f:2600,q:2,t:.05,g:.1,a:.02,delay:d})},
  spot(v,d){v.tone({type:'triangle',f:330,f2:880,t:.1,g:.3,delay:d}).tone({type:'sine',f:660,f2:1320,t:.09,g:.12,delay:d+.04}).noise({f:900,f2:2600,q:1.2,t:.1,g:.2,a:.03,delay:d})},
  gulp(v,d,w,n){const k=1+.17*(n-5);v.tone({type:'sine',f:150*k,f2:390*k,t:.065,g:.6,delay:d}).tone({type:'sine',f:300*k,f2:170*k,t:.05,g:.3,delay:d+.06}).noise({f:520*k,f2:950*k,q:3,t:.05,g:.24,delay:d}).thump(.35,150,.06,d)},
  slurp(v,d){for(let i=0;i<5;i++)v.noise({f:1500+i*260,f2:2300+i*200,q:4,t:.024,g:.36-.03*i,delay:d+i*.021});v.noise({f:1100,f2:2700,q:1.5,t:.11,g:.26,a:.02,delay:d})},
  burp(v,d){v.tone({type:'sawtooth',f:112,f2:66,t:.24,g:.5,lp:760,drive:.5,a:.012,delay:d,fm:{f:27,d:34}}).tone({type:'square',f:168,f2:84,t:.2,g:.16,lp:1100,delay:d+.01,fm:{f:31,d:40}}).noise({f:620,f2:330,q:1.4,t:.2,g:.26,delay:d}).tone({type:'sine',f:520,f2:1180,t:.05,g:.12,delay:d+.22})}}};
