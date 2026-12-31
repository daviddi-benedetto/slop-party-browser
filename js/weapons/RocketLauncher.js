// Rocket Launcher: a fat olive shoulder tube with cream bands, a flared exhaust and a big red rocket sticking out the front.
// The rocket really leaves: a brass lever slams back with the shot, then shoves the next one out. Three red pips on top count what is left.
import {act,part,track,hold,hump,rattle,ring} from '../game/reload.js';
const TY=.13,R=.084,OLIVE=0x78842f,LEATHER=0xb36a35;                      // height of the tube's axis above the grip, tube radius
const REST=-.392,LV=-.055,THROW=.13;                                       // rocket centre when loaded; lever forward position and travel
const c01=x=>Math.max(0,Math.min(1,x)),seg=(t,a,b)=>c01((t-a)/(b-a)),back=t=>1+2.4*(t-1)**3+1.4*(t-1)**2;
const prof=(k,p,n=36)=>k.lathe(p,n).rotateX(-Math.PI/2);                 // lathe from [[radius, distance forward],…] along the barrel
/** The rocket, nose toward -Z: ogive warhead, cream belt, brass fuse, tail with fins. One mesh per colour. */
function rocket(k,s=1,fins=true){const {C,mesh,plastic,metal,rbox,torus}=k,g=new k.THREE.Group(),red=plastic(C.red),cream=plastic(C.cream),brass=metal(C.gold);
 g.add(mesh(prof(k,[[.046,-.15],[.05,-.14],[.05,-.01],[.066,.0],[.088,.012],[.098,.024],[.102,.042],[.102,.07]]),red),
  mesh(prof(k,[[.102,.068],[.1058,.072],[.1058,.1],[.101,.104]]),cream),
  mesh(prof(k,[[.102,.1],[.099,.128],[.09,.165],[.075,.202],[.056,.236],[.036,.262],[.026,.266]]),red),
  mesh(prof(k,[[.034,.258],[.036,.268],[.03,.276],[.022,.278],[.022,.293],[.016,.302],[0,.305]],24),brass),
  mesh(torus(.051,.0055,36),cream,0,0,.03),mesh(torus(.051,.0055,36),cream,0,0,.08),
  mesh(prof(k,[[.03,-.13],[.034,-.15],[.05,-.178],[.044,-.18],[.026,-.152],[0,-.15]],28),brass));
 for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;g.add(mesh(k.ball(.0085,10),brass,Math.cos(a)*.0885,Math.sin(a)*.0885,-.013))}   // rivets on the shoulder that faces you
 if(fins)for(let i=0;i<4;i++){const f=new k.THREE.Group();f.add(mesh(k.extrude([[-.08,.04],[-.13,.04],[-.185,.088],[-.185,.104],[-.155,.104],[-.115,.075]],.008,.004,2).rotateY(Math.PI/2),i%2?cream:red));f.rotation.z=(i+.5)*Math.PI/2;g.add(f)}
 g.scale.setScalar(s);return k.bake(k.group(g))}
// the reload: the exhaust swings open like an oven door, a rocket that is too fat for the tube noses in from behind, gets stuck, wriggles, takes a run-up and is gone, and the nose plops out in front.
const MOVE={x:[[0,0],[.16,.07],[.72,.06],[.88,.03],[1,0,'in']],y:[[0,0],[.05,-.03,'out'],[.16,.1,'back'],[.7,.1],[.76,.12],[.86,.1],[.92,.12,'out'],[1,0,'hard']],z:[[0,0],[.16,-.3,'io'],[.8,-.3],[.92,-.06],[1,0]],
  rx:[[0,0],[.05,-.1],[.16,.08,'back'],[.8,.02],[.92,.2,'out'],[1,-.03,'hard']],ry:[[0,0],[.05,-.06],[.17,1.02,'back'],[.8,.95],[.93,.12],[1,0]],rz:[[0,0],[.16,-.14],[.8,-.1],[1,0]]},
 // how far the new rocket still has to go (metres behind its place), stuck twice, a run-up, gone
 WAY=[[.2,1.3],[.31,.71,'in'],[.35,.75,'out'],[.41,.69,'in'],[.44,.72],[.49,.675,'in'],[.54,.69],[.62,.9,'out'],[.66,.93],[.71,.0,'hard']],THIN=[[.3,1],[.33,.93,'out'],[.6,.95],[.66,1.04],[.692,.72,'in']],PLOP=[[.68,0],[.71,.3,'in'],[.79,1,'spring']];
export default {id:'RocketLauncher',name:'Rocket Launcher',desc:'Three rockets that fly\nstraight where you point',tier:3,cls:'heavy',
 auto:false,aim:'zoom',recoil:[5.4,.6],rpm:45,damage:125,head:1,mag:3,reload:2.8,equip:.6,spread:.5,pellets:1,knock:3,range:110,move:.88,
 proj:{kind:'rocket',color:0xff7a2a,speed:38,gravity:.4,radius:.1,life:3.5,explode:3.4,spin:7,trail:{color:0xfff1d6,width:.16,life:.7},build:k=>rocket(k,1.3)},
 hip:[.262,-.31,-.42],hipRot:[0,-.02,0],adsDist:.46,zoom:.8,kick:3,
 build(k){const {C,THREE,mesh,rbox,cyl,cylZ,ball,torus,plastic,matte,metal,extrude,tube,star}=k,g=new THREE.Group(),b=new THREE.Group(),P=Math.PI,
   olive=plastic(OLIVE),cream=plastic(C.cream),coal=plastic(C.charcoal),brass=metal(C.gold),hide=matte(LEATHER);
  const T=new THREE.Group();T.position.y=TY;b.add(T);                                                   // everything on the tube's axis
  /** Bend a flat shape (x along the barrel, y around it, z outward) onto the tube at angle a. */
  const wrap=(geo,a,r=R)=>{const p=geo.attributes.position;for(let i=0;i<p.count;i++){const t=a-p.getY(i)/r,q=r+p.getZ(i);p.setXYZ(i,Math.cos(t)*q,Math.sin(t)*q,p.getX(i))}geo.computeVertexNormals();return geo};
  const band=(z,w,h,m)=>T.add(mesh(prof(k,[[R-.004,-z-w/2],[R+h*.7,-z-w/2],[R+h,-z-w/2+.005],[R+h,-z+w/2-.005],[R+h*.7,-z+w/2],[R-.004,-z+w/2]],36),m));
  // tube with a real bore, moulding steps and a fat muzzle collar
  T.add(mesh(prof(k,[[R-.008,-.15],[R,-.14],[R,.2],[R-.004,.204],[R-.004,.21],[R,.214],[R,.33]],36),olive),
   mesh(prof(k,[[R-.002,.315],[R+.007,.32],[R+.013,.33],[R+.013,.36],[R+.008,.372],[R-.004,.376],[.074,.37],[.074,.0],[0,0]],36),coal));
  band(-.285,.034,.0085,cream);band(.092,.046,.0085,cream);band(-.018,.012,.004,coal);
  // flared exhaust: waist ring, bell, hollow throat, cooling ribs. It hangs on a hinge at the right side of the tube: a reload swings it open
  const E=new THREE.Group(),J=[R+.012,0,.142];T.add(mesh(cylZ(R-.007,R-.007,.012,28),plastic(C.black),0,0,.128),mesh(cyl(.013,.013,.05,16),brass,...J));
  E.add(mesh(prof(k,[[0,-.165],[.05,-.17],[.066,-.2],[.096,-.25],[.106,-.256],[.115,-.25],[.113,-.238],[.092,-.2],[.08,-.172],[.082,-.16],[.092,-.154],[.094,-.14],[.088,-.13],[R-.004,-.128]],36),coal),mesh(torus(.11,.0075,40),brass,0,0,.25));
  for(let i=0;i<10;i++){const a=i/10*P*2;const f=mesh(rbox(.013,.016,.07,.005,2),coal,Math.cos(a)*.095,Math.sin(a)*.095,.19,0,0,0);f.rotation.set(0,0,a-P/2);f.rotateX(-.42);E.add(f)}
  // screws round the bands and collar
  for(const [z,n,q,s] of[[-.285,8,.0095,.008],[.092,8,.0095,.0085],[-.345,8,.013,.008]])for(let i=0;i<n;i++){const a=(i+.5)/n*P*2;T.add(mesh(cyl(s*.8,s,.007,10),brass,Math.cos(a)*(R+q),Math.sin(a)*(R+q),z,0,0,a-P/2))}
  // left side (the one you look at): lever slot, star, hazard chevrons; right side: star
  T.add(mesh(wrap(extrude([[LV-.018,-.011],[LV+THROW+.012,-.011],[LV+THROW+.012,.011],[LV-.018,.011]],.004,.003,2),P*.93),coal));
  for(const a of[P*.93,P*.02])T.add(mesh(wrap(extrude(star(.034,.0165),.003,.002,2),a),cream,0,0,-.165));
  // pip plate on the upper left, where your eye rests
  const PA=P*.68;T.add(mesh(wrap(extrude([[-.052,-.02],[.06,-.02],[.06,.02],[-.052,.02]],.006,.005,3),PA),cream));
  for(let i=0;i<3;i++)T.add(mesh(wrap(extrude(star(.0155,.0155,10),.004,.002,2),PA,R+.007),coal,0,0,-.028+i*.032));
  // grips, trigger guard, shoulder pad with stitches, sling
  b.add(mesh(rbox(.05,.03,.2,.013),coal,0,.045,-.05),mesh(extrude([[-.026,.05],[.03,.05],[.05,-.1],[.044,-.112],[-.004,-.112],[-.014,-.1]],.026,.012,4).rotateY(-P/2),coal),
   mesh(tube([[0,.036,-.03],[0,-.012,-.034],[0,-.026,-.055],[0,-.018,-.084],[0,.036,-.092]],.0062,20),coal));
  for(const s of[-1,1]){b.add(mesh(extrude([[-.008,.03],[.022,.03],[.036,-.09],[.002,-.09]],.004,.004,2).rotateY(-P/2),hide,s*.025,0,0));b.add(mesh(cyl(.006,.006,.006,12),brass,s*.031,.018,.006,0,0,P/2))}
  b.add(mesh(rbox(.044,.03,.07,.012),coal,0,.043,-.225),mesh(k.lathe([[0,-.1],[.02,-.098],[.026,-.088],[.0225,-.072],[.0265,-.058],[.0225,-.042],[.0265,-.028],[.0225,-.012],[.027,.004],[.025,.03],[0,.032]],24),hide,0,.02,-.225,.12),mesh(cyl(.027,.03,.012,24),coal,0,-.078,-.237,.12));
  b.add(mesh(rbox(.1,.05,.14,.022),hide,0,.04,.1),mesh(rbox(.074,.03,.11,.01),coal,0,.062,.1));for(let i=0;i<6;i++)for(const s of[-1,1])b.add(mesh(rbox(.004,.004,.013,.0018,1),cream,s*.0495,.042,.047+i*.021));
  // open frame sight: up and left of the tube, so the tube never covers what you aim at
  const SX=-.052,SY=TY+.152,SZ=-.11,rim=(w,h,r)=>{const s=new THREE.Shape();s.moveTo(-w+r,-h);s.lineTo(w-r,-h);s.quadraticCurveTo(w,-h,w,-h+r);s.lineTo(w,h-r);s.quadraticCurveTo(w,h,w-r,h);s.lineTo(-w+r,h);s.quadraticCurveTo(-w,h,-w,h-r);s.lineTo(-w,-h+r);s.quadraticCurveTo(-w,-h,-w+r,-h);return s};
  const fr=rim(.04,.034,.014);fr.holes.push(rim(.031,.025,.009));b.add(mesh(extrude(fr,.012,.004,3),coal,SX,SY,SZ));
  b.add(mesh(rbox(.024,.05,.034,.008),coal,SX+.006,SY-.052,SZ,0,0,-.22),mesh(cyl(.011,.011,.034,16),brass,SX+.004,SY-.046,SZ,0,0,P/2));
  b.add(mesh(rbox(.0035,.017,.006,.0015),cream,SX,SY-.0195,SZ),mesh(rbox(.013,.0035,.006,.0015),cream,SX-.026,SY,SZ),mesh(rbox(.013,.0035,.006,.0015),cream,SX+.026,SY,SZ));   // three ticks, open in the middle and above
  g.add(k.bake(b));
  // moving parts
  const add=(o,n)=>{g.add(o);u[n]=o;return o},u=g.userData;
  const r=add(new THREE.Group(),'rocket');r.add(rocket(k,1,false));r.position.set(0,TY,REST);
  const nx=add(rocket(k,1,true),'next');nx.position.set(0,TY,-.12);nx.visible=false;                              // the one that comes in from behind; waits inside the tube
  const bell=add(new THREE.Group(),'bell');bell.position.set(J[0],TY,J[2]);const be=k.bake(E);be.position.set(-J[0],0,-J[2]);bell.add(be);
  const lv=new THREE.Group();lv.add(mesh(cyl(.008,.01,.04,14),brass,-.016,0,0,0,0,P/2),mesh(ball(.0185,18),brass,-.044,0,0),mesh(cyl(.015,.015,.006,18),brass,-.004,0,0,0,0,P/2));lv.rotation.z=-P*.07;
  const L=add(new THREE.Group(),'lever');L.add(k.bake(k.group(lv)));L.position.set(-Math.cos(P*.07)*R,TY+Math.sin(P*.07)*R,LV);
  add(mesh(extrude([[-.004,.02],[.008,.02],[.004,-.004],[.01,-.022],[.002,-.024],[-.006,-.004]],.01,.003,2).rotateY(-P/2),plastic(C.red),0,.018,-.058),'trigger');
  u.pips=[0,1,2].map(i=>{const o=new THREE.Group();o.position.set(Math.cos(PA)*(R+.008),TY+Math.sin(PA)*(R+.008),-.028+i*.032);o.rotation.z=PA-P/2;o.add(mesh(k.lathe([[.0105,-.004],[.0105,.006],[.009,.013],[.005,.018],[0,.0195]],18),plastic(C.red)));g.add(o);return o});
  add(mesh(prof(k,[[0,-.175],[.05,-.178],[.066,-.206],[.094,-.251]],32),k.mat(0xff7a22,{glow:3,rough:.41})),'heat').position.y=TY;u.heat.material.side=THREE.DoubleSide;   // throat of the exhaust, glows after a shot
  u.muzzle=new THREE.Vector3(0,TY,-.44);u.sight=new THREE.Vector3(SX,SY,SZ);u.T=9;u.lf=0;u.was=1;return g},
 anim(g,s,dt){const u=g.userData,re=s.reload;if(s.fire>u.lf+.3){u.T=0;u.was=s.ammo}u.lf=s.fire;u.T+=dt;const T=u.T;
  // lever: slams back with the shot, waits, then shoves the next rocket home. An empty gun keeps it back.
  const empty=s.ammo<=.001,push=empty?0:re>=0?1:seg(T,.42,.66),slam=empty?1:seg(T,0,.05),o=push>0?back(push):0;
  u.lever.position.z=LV+THROW*(slam-o*(T<.7?1:slam));
  u.rocket.visible=push>0;u.rocket.position.z=REST+(1-o)*.36;const w=.68+.32*back(seg(push,.35,1));u.rocket.scale.set(w,w,1+.25*(1-w));u.rocket.rotation.z=(1-push)*1.6+Math.sin(s.t*1.3)*.03;
  u.trigger.rotation.x=-.45*Math.max(s.spin>0?1:0,s.fire);
  const have=s.ammo*3,n=re>=0?Math.max(have,Math.floor((re-.79)/.04+1)):have;for(let i=0;i<3;i++){const p=u.pips[i],on=n>i+.02?1:0,y=p.children[0].position;y.y+=((on?0:-.016)-y.y)*Math.min(1,dt*(on?16:30))}
  const h=Math.max(s.fire,.55*Math.exp(-T*2.2));u.heat.visible=h>.03&&re<0},
 beats:[[.05,'lift',1],[.19,'out',1.1,'smoke','bell'],[.31,'in',.8],[.41,'shake',.8],[.49,'shake',1],[.62,'lift',.6],[.71,'slam',1.25,'dust','rocket'],[.77,'rack',.8],[.79,'tick',.5],[.83,'tick',.6],[.87,'tick',.7],[1,'slam',1.2,'dust']],
 reload3d(t,o,u,x){act(o,t,MOVE);const w=rattle(t,.33,.6,5,x.T),N=u.next,empty=x.had<=.001;
  u.bell.rotation.y-=2.05*hold(t,.15,.23,.73,.77);u.bell.rotation.y-=.12*ring(t,.77,6);
  N.visible=t>.2&&t<.712;if(N.visible){const far=track(t,WAY),q=track(t,THIN),out=Math.min(1,Math.max(0,(far-.3)/.4));N.position.z=REST+.02+far;N.position.y-=.24*Math.max(0,far-.95);N.scale.set(q*(1+.06*w),q*(1-.06*w),1.12-.12*q+.16*(1-q));N.rotation.set(.12*w*out+.5*Math.max(0,far-.95),.2*w*out,.5*w)}
  // the front: what is loaded gets a push from behind, an empty tube grows a new nose
  if(empty){const p=track(t,PLOP);u.rocket.visible=t>.685;if(u.rocket.visible){const z=1-p;u.rocket.position.z=REST+.26*z;const s=1-.3*Math.min(1,z);u.rocket.scale.set(s,s,1+.2*Math.min(1,z))}}else u.rocket.position.z-=.05*ring(t,.71,5)*1.6;
  if(empty)u.lever.position.z-=THROW*hold(t,.66,.72,2,3);
  o.rz+=.16*w;o.rx-=.05*w;o.x+=.012*w;o.s+=.08*hump(t,.62,.7)-.2*hump(t,.7,.77)+.05*w-.08*hump(t,.93,1);o.x-=.05*hump(t,.7,.8);o.ry+=.12*ring(t,.71,4)},
 // stuck: rubber on tin. In: a cork the size of a bucket. The door: an oven. Pips: three rising peeps
 click:{shake(v,d,w,n){const f=n===3?210:260;v.tone({type:'sawtooth',f,f2:f*1.5,t:.13,g:.15,lp:1300,drive:.3,a:.02,delay:d,fm:{f:31,d:40}}).noise({f:900,f2:1700,q:4,t:.14,g:.3,a:.02,delay:d}).thump(.3,120,.08,d)},
  slam(v,d,w,n){if(n<9)v.tone({f:150,f2:520,t:.075,g:.6,delay:d}).tone({type:'triangle',f:900,f2:1300,t:.05,g:.16,delay:d+.03});v.thump(1.05,104,.2,d).noise({f:1500,f2:500,q:1,t:.06,g:.7,delay:d}).tone({type:'square',f:200,f2:96,t:.07,g:.24,lp:1500,delay:d}).noise({type:'lowpass',f:700,f2:160,t:.2,g:.4,delay:d})},
  out(v,d,w){v.noise({f:1900,q:2,t:.04,g:.5,delay:d}).tone({type:'triangle',f:330,f2:520,t:.22,g:.12,a:.04,delay:d,fm:{f:17,d:50}}).noise({f:600,f2:1300,q:3,t:.2,g:.2,a:.05,delay:d})},
  tick(v,d,w,n){const f=520+130*(n-8);v.tone({f,f2:f*1.5,t:.06,g:.24,delay:d}).noise({f:3200,q:3,t:.018,g:.24,delay:d})}},
 /** Ignition crack, a chest-deep kick, then the motor roaring away from you. */
 fire(v){v.noise({type:'highpass',f:2600,f2:900,t:.05,g:.5}).thump(1.15,120,.3).tone({type:'sawtooth',f:210,f2:42,t:.24,g:.34,drive:.6,lp:1100}).sample('cannon',{g:.4,rate:.78,lp:2600})
  .noise({type:'lowpass',f:2400,f2:260,t:.34,g:.55}).noise({type:'bandpass',f:420,f2:2300,q:1.3,t:.42,g:.34,delay:.03,a:.05}).noise({type:'bandpass',f:1900,f2:380,q:1.1,t:.75,g:.26,delay:.32,a:.12}).tone({type:'triangle',f:330,f2:120,t:.6,g:.1,delay:.06,a:.05,fm:{f:38,d:40}})}};
