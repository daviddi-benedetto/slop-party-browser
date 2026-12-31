// Cluster: a speckled enamel cooking pot turned into a mortar. Striped egg bombs ride on a belt around it: left of the top you count 3, 2, 1.
// A brass mallet whacks the pot, the top egg is swallowed, the belt ratchets round and the next bomb plops up in the mouth.
import {act,track,bringIn,hump,rattle,ring} from '../game/reload.js';
const TY=.118,BZ=-.158,ORB=.127,ER=.041,STEP=Math.PI/3;                    // pot axis above the grip; belt position, egg orbit, egg radius; one notch
const c01=x=>Math.max(0,Math.min(1,x)),seg=(t,a,b)=>c01((t-a)/(b-a)),back=t=>1+2.7*(t-1)**3+1.7*(t-1)**2,ease=t=>t*t*(3-2*t);
const prof=(k,p,n=36)=>k.lathe(p,n).rotateX(-Math.PI/2);                 // lathe from [[radius, distance forward],…] along the barrel
/** Same, but the texture runs at an even scale along the outline instead of bunching up at short steps. */
const evenProf=(k,p,n)=>{const g=prof(k,p,n),uv=g.attributes.uv,L=[0];for(let i=1;i<p.length;i++)L[i]=L[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);for(let i=0;i<uv.count;i++)uv.setY(i,L[Math.round(uv.getY(i)*(p.length-1))]/L[p.length-1]);return g};
// the reload: a cook who catches eggs. The pot tips up and scurries under every egg that drops from the sky: plop, plop, each gulp turns the belt a notch. The third one is too fat and sits in the mouth like a cork.
// The pot looks at it. The mallet swings back as far as it goes, WHACK, down it goes, and the pot falls back into its cradle ringing like a bell.
const CATCH=[.3,.45,.6],WHACK=.83,MOVE={x:[[0,0],[.12,-.02,'back'],[.18,-.02],[.27,.075,'back'],[.33,.075],[.43,-.03,'back'],[.48,-.03],[.57,.03,'back'],[.71,.085,'back'],[WHACK,.09],[.93,.02],[1,0]],
  y:[[0,0],[.05,-.035,'out'],[.15,.05,'back'],[CATCH[0]-.02,.06],[CATCH[0]+.035,-.015,'snap'],[CATCH[1]-.02,.06,'io'],[CATCH[1]+.035,-.02,'snap'],[CATCH[2]-.02,.07,'io'],[CATCH[2]+.035,.0,'snap'],[.69,.1,'back'],[.79,.125],[WHACK,.13],[WHACK+.035,.03,'snap'],[.92,.12,'out'],[1,0,'hard']],
  z:[[0,0],[.15,-.12],[.78,-.1],[WHACK+.03,-.04,'snap'],[1,0]],rx:[[0,0],[.05,-.14,'out'],[.15,.98,'back'],[.65,.9],[.71,.46,'back'],[.79,.4],[WHACK,.36],[WHACK+.03,.68,'snap'],[.92,.3,'io'],[1,-.03,'hard']],
  ry:[[0,0],[.15,.22,'back'],[.62,.2],[.71,.64,'back'],[WHACK+.02,.68],[1,0,'in']],rz:[[0,0],[.15,.04],[.22,-.24],[.3,.02,'back'],[.38,.24],[.45,-.02,'back'],[.53,-.1],[.6,.0],[.7,.08],[.79,.12],[WHACK+.03,-.14,'snap'],[1,0]]},
 // the bomb in the mouth: the old one ducks, the third egg sits on the rim, then is driven home (metres forward of its place)
 CORK=[[.6,.125],[.625,.095,'out'],[.66,.12],[WHACK-.004,.112],[WHACK+.02,-.07,'snap'],[.9,.015,'io'],[.94,0]],
 HAMMER=[[0,0],[.14,.12],[.6,.1],[.7,.3],[.79,1.02,'io'],[.805,1.06],[WHACK,-.72,'hard'],[WHACK+.02,-.5,'out'],[WHACK+.045,-.68],[.93,.25,'back'],[1,0]],
 DROP=[[.03,.0,-.42,-3.6,0,1.2,0],[.03,.0,-.42,3.6,0,-1.4,0],[.0,.0,-.5,-4.4,0,.8,0]];
let eggMat=null,enamel=null;
/** One egg bomb, radius r, nose toward -Z. A single mesh: wick, brass cap and painted shell share one texture. */
function egg(k,r,n=22){
 eggMat||=new k.THREE.MeshPhysicalMaterial({roughness:.33,clearcoat:.7,clearcoatRoughness:.2,map:k.canvasTex(256,512,(c,w,h)=>{
  const band=(a,b,f)=>{c.fillStyle=f;c.fillRect(0,h*(1-b),w,h*(b-a)+1)},zig=(v,a,n,lw,f)=>{c.strokeStyle=f;c.lineWidth=lw;c.lineJoin='round';c.beginPath();for(let i=-1;i<=n*2+1;i++)c[i<0?'moveTo':'lineTo'](i*w/n/2,h*(1-v)+(i%2?a:-a));c.stroke()};
  band(0,.09,'#4a3a2c');band(.08,.2,'#e2a52c');band(.165,.182,'#9c6713');
  band(.2,1,'#ff6a1c');band(.2,.225,'#b63c0a');band(.3,.37,'#fff0d2');band(.46,.7,'#fff0d2');zig(.58,17,8,17,'#e2352b');band(.79,.85,'#fff0d2');band(.94,1,'#e2352b')})});
 const p=[[0,-1.56],[.13,-1.55],[.12,-1.3],[.33,-1.29],[.4,-1.23],[.4,-1.09]],N=20;for(let i=0;i<N;i++){const t=.115+.885*i/(N-1),z=-Math.cos(Math.PI*t)*1.22;p.push([Math.max(0,Math.sin(Math.PI*t))**.88*(1-.13*z/1.22),z])}
 return k.mesh(prof(k,p.map(a=>[a[0]*r,a[1]*r]),n),eggMat)}
export default {id:'Cluster',name:'Cluster',desc:'Lobs one fat bomb\nthat throws six little ones',tier:2,cls:'heavy',
 auto:false,shells:[.66,.33,3],aim:'zoom',recoil:[3.2,.6],rpm:58,damage:74,head:1,pellets:1,mag:3,reload:2.2,equip:.5,spread:.8,knock:2.6,range:90,move:.92,
 proj:{kind:'ball',color:0xff6a1c,speed:36,gravity:7.6,radius:.15,life:4,explode:3,cluster:6,spin:7,trail:{color:0xfff1d6,width:.13,life:.4},
  build(k){const g=new k.THREE.Group(),brass=k.metal(k.C.gold);g.add(egg(k,.15,26),k.mesh(k.ball(.034,12),k.glow(0xffc04a,4),0,0,.245),k.mesh(k.torus(.151,.011,30),brass,0,0,.09));return k.bake(k.group(g))}},
 hip:[.262,-.352,-.46],hipRot:[.09,.17,0],adsDist:.6,zoom:.82,kick:2.7,
 build(k){const {C,THREE,mesh,cyl,cylZ,ball,torus,plastic,metal,mat,extrude,tube}=k,rbox=(w,h,d,r,q=2)=>k.rbox(w,h,d,r,q),g=new THREE.Group(),P=Math.PI,u=g.userData,
   brass=metal(C.gold),cream=plastic(0xfff0d6),coal=plastic(C.charcoal),wood=mat(0x9a5527,{rough:.5,clear:.35}),hide=mat(0x7b3f1d,{rough:.75});
  enamel||=new THREE.MeshPhysicalMaterial({roughness:.28,clearcoat:.8,clearcoatRoughness:.15,map:k.canvasTex(1024,1024,(c,w,h)=>{let s=11;const r=()=>(s=s*16807%2147483647)/2147483647;c.fillStyle='#1f5fb4';c.fillRect(0,0,w,h);
   for(let i=0;i<44;i++){const x=r()*w,y=r()*h,q=60+r()*110,l=c.createRadialGradient(x,y,0,x,y,q);l.addColorStop(0,i%2?'rgba(60,140,225,.3)':'rgba(12,44,110,.3)');l.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=l;c.fillRect(0,0,w,h)}
   for(let i=0;i<620;i++){const q=1.8+r()**3*7;c.fillStyle=`rgba(255,246,226,${.6+r()*.4})`;c.beginPath();c.ellipse(r()*w,r()*h,q,q*(.65+r()*.35),r()*3,0,7);c.fill()}
   for(const [x,y,q]of[[300,150,17],[720,110,13],[560,420,12]]){for(const [f,e]of[['#e8dcc4',1.45],['#23262e',1]]){c.fillStyle=f;c.beginPath();for(let a=0;a<9;a++){const t=a/9*6.283,d=q*(e-1)+q*(.35+.95*Math.abs(Math.sin(a*2.3+x)));c.lineTo(x+Math.cos(t)*d*1.3,y+Math.sin(t)*d)}c.fill()}}})});
  // --- the pot: stepped breech, belly, flared mouth with a rolled cream lip and a deep bore
  const pot=new THREE.Group(),A=(...m)=>pot.add(...m);
  A(mesh(evenProf(k,[[0,-.052],[.044,-.052],[.064,-.046],[.077,-.032],[.083,-.012],[.083,.05],[.079,.056],[.079,.062],[.084,.068],[.084,.232],[.087,.252],[.097,.284],[.111,.312],[.116,.322]],44),enamel),
   mesh(prof(k,[[.112,.314],[.121,.317],[.127,.326],[.127,.336],[.12,.345],[.108,.346],[.098,.334],[.088,.306],[.079,.27],[.077,.24]],48),cream),mesh(prof(k,[[.077,.242],[.076,.12],[0,.12]],36),coal));
  for(const [z,r]of[[-.071,.0845],[-.236,.0855]]){A(mesh(prof(k,[[r-.004,-z-.012],[r+.004,-z-.012],[r+.0065,-z-.008],[r+.0065,-z+.008],[r+.004,-z+.012],[r-.004,-z+.012]],40),brass));for(let i=0;i<8;i++){const a=(i+.5)/8*P*2;A(mesh(ball(.0055,8),brass,Math.cos(a)*(r+.007),Math.sin(a)*(r+.007),z))}}
  // breech: cream ring, brass button for the mallet
  A(mesh(torus(.05,.006,36),cream,0,0,.049),mesh(cylZ(.024,.027,.014,28),brass,0,0,.055),mesh(rbox(.034,.0055,.005,.002,1),coal,0,0,.0615,0,0,.6));
  // goalpost sight: two posts either side of the top egg, a bar over it, open above
  for(const q of[-1,1])A(mesh(rbox(.018,.022,.026,.006,2),coal,q*.034,.088,-.071,0,0,-q*.38),mesh(cyl(.0068,.009,.122,12),brass,q*.037,.15,-.071,0,0,-q*.03),mesh(ball(.0105,12),cream,q*.039,.213,-.071));
  A(mesh(cyl(.005,.005,.076,10),brass,0,.184,-.071,0,0,P/2),mesh(ball(.0072,10),cream,0,.189,-.071));
  // hammer lugs and the brass cap it strikes; ceramic knob under the mouth
  for(const q of[-1,1])A(mesh(extrude([[-.02,.07],[.02,.066],[.01,.108],[.004,.114],[-.006,.114],[-.012,.108]],.006,.003,2),coal,q*.018,0,.05,0,-P/2));A(mesh(cyl(.0125,.017,.02,20),brass,0,.09,-.016));
  A(mesh(cyl(.02,.024,.03,20),brass,0,-.098,-.262),mesh(k.lathe([[0,-.09],[.022,-.088],[.032,-.074],[.034,-.058],[.028,-.038],[.0215,-.022],[.024,-.008],[.028,0],[0,.002]],22),cream,0,-.108,-.262));
  const pg=k.bake(k.group(pot));pg.position.y=TY;g.add(pg);u.pot=pg;
  // --- frame: wooden body and grip, iron cheeks up to the trunnions, guard
  const b=new THREE.Group(),B=(...m)=>b.add(...m);
  B(mesh(rbox(.068,.05,.15,.018,3),wood,0,.012,.022),mesh(extrude([[-.034,.03],[.03,.03],[.03,-.03],[.046,-.098],[.036,-.116],[-.012,-.116],[-.022,-.1],[-.024,-.03]],.034,.013,4),wood,0,-.018,.018,0,-P/2),mesh(rbox(.05,.016,.062,.007),brass,0,-.134,.038));
  for(const s of[-1,1]){B(mesh(extrude([[-.05,-.105],[.05,-.105],[.052,-.07],[.03,.004],[.018,.022],[-.018,.022],[-.03,.004],[-.052,-.07]],.012,.005,3),coal,s*.096,TY,.01,0,-P/2),mesh(cyl(.021,.021,.014,24),brass,s*.107,TY,.01,0,0,P/2),mesh(rbox(.006,.026,.006,.002),coal,s*.114,TY,.01,.5),mesh(rbox(.05,.022,.096,.008),coal,s*.066,.02,.01));for(const z of[-.022,.042])B(mesh(cyl(.0065,.0065,.01,12),brass,s*.105,TY-.083,z,0,0,P/2))}
  B(mesh(tube([[0,-.012,-.028],[0,-.054,-.03],[0,-.07,-.05],[0,-.058,-.075],[0,-.004,-.048]],.0062,20),brass),mesh(rbox(.012,.036,.012,.005,2),brass,0,-.028,-.046,-.2));
  g.add(k.bake(b));
  // --- belt: stitched leather with six brass rings, turning about the pot; eggs in opposite pairs so every side looks the same
  const bl=new THREE.Group(),L=(...m)=>bl.add(...m);L(mesh(prof(k,[[.084,-.034],[.09,-.034],[.092,-.03],[.092,.03],[.09,.034],[.084,.034]],48),hide));
  for(let i=0;i<6;i++){const a=P/2+i*STEP,m=a+STEP/2,x=Math.cos(a)*ORB,y=Math.sin(a)*ORB;L(mesh(prof(k,[[.041,-.014],[.0455,-.014],[.047,-.01],[.047,.01],[.0455,.014],[.041,.014],[.0405,0],[.041,-.014]],28),brass,x,y,0),mesh(ball(.009,12),brass,Math.cos(m)*.093,Math.sin(m)*.093,0,0,0,m,[.6,1,1]));
   for(const z of[-.027,.027])for(let j=0;j<4;j++){const t=a+(j+.5)*STEP/4;L(mesh(new THREE.BoxGeometry(.003,.012,.0028),brass,Math.cos(t)*.0925,Math.sin(t)*.0925,z,0,0,t))}}
  const belt=k.bake(k.group(bl));belt.position.set(0,TY,BZ);g.add(belt);u.belt=belt;
  u.pairs=[0,1,2].map(i=>{const q=new THREE.Group();for(const s of[0,3]){const a=P/2+(i+s)*STEP;const e=egg(k,ER);e.position.set(Math.cos(a)*ORB,Math.sin(a)*ORB,-.002);q.add(e)}const o=k.bake(q);belt.add(o);return o});
  // --- the bomb in the mouth, the mallet, the trigger
  const nose=egg(k,.072,28);nose.position.set(0,TY,-.262);g.add(nose);u.nose=nose;const fly=egg(k,.066,24);fly.position.set(0,TY,-.2);fly.visible=false;g.add(fly);u.fly=fly;                    // the one that drops from the sky; waits in the pot
  const mal=k.bake(k.group(mesh(rbox(.015,.014,.062,.005,2),brass,0,.007,-.026,.2),mesh(cyl(.0085,.0085,.046,14),brass,0,0,0,0,0,P/2),mesh(cyl(.0165,.0165,.036,22),brass,0,.015,-.066),mesh(cyl(.0205,.0205,.01,22),brass,0,.031,-.066),mesh(cyl(.0205,.0205,.01,22),brass,0,-.001,-.066)));mal.position.set(0,.106,.05);pg.add(mal);u.mal=mal;
  Object.assign(u,{muzzle:new THREE.Vector3(0,TY,-.38),sight:new THREE.Vector3(0,TY+.207,-.071),T:9,lf:0,on:[1,1,1],ang:0,av:0,re:-1,base:0});return g},
 anim(g,s,dt){const u=g.userData,re=s.reload,d=Math.min(dt||0,.033),empty=s.ammo<=.001;if(s.fire>u.lf+.3)u.T=0;u.lf=s.fire;u.T+=dt||0;const T=u.T;
  const have=Math.round(s.ammo*3),n=have;                                    // combat counts an egg the moment it is caught
  // belt: one notch per shot, a beat after the egg is gone; a refill moves it on with every catch (half a turn looks the same, the eggs sit in opposite pairs)
  if(re>=0&&u.re<0)u.from=u.ang;if(re<0&&u.re>=0){u.ang=u.ang%Math.PI;if(u.ang<-Math.PI/2)u.ang+=Math.PI}u.re=re;
  if(re>=0){u.ang=u.from+(-Math.PI*2-u.from)*(back(seg(re,CATCH[0],CATCH[0]+.08))+back(seg(re,CATCH[1],CATCH[1]+.08))+back(seg(re,WHACK,WHACK+.09)))/3;u.av=0}else{const goal=-STEP*(3-have-(T<.24&&!empty?1:0));let e=goal-u.ang;e-=Math.PI*Math.round(e/Math.PI);u.av+=(e*620-u.av*30)*d;u.ang+=u.av*d;if(!d)u.ang+=e}
  u.belt.rotation.z=u.ang;
  for(let i=0;i<3;i++){const want=i>=3-n?1:0;u.on[i]+=(want-u.on[i])*(d?Math.min(1,d*(re>=0?14:22)):1);const a=u.on[i],q=re>=0?1+.7*(1-a):.45+.55*a,p=u.pairs[i];p.visible=a>.04;p.scale.set(q,q,1)}   // shot: swallowed by the pot. refill: flies in from outside
  // pot kicks back in its cradle and gulps; the next bomb plops up in the mouth
  const kick=T<.03?T/.03:Math.exp(-(T-.03)*11)*Math.cos((T-.03)*20);u.pot.position.z=.036*kick;const w=1+.07*kick;u.pot.scale.set(w,w,1-.09*kick);
  const up=re>=0?1:empty?0:seg(T,.34,.52);u.nose.visible=up>0;u.nose.position.z=-.262+.12*(1-(up?back(up):0))+.036*kick;u.nose.rotation.z=(1-up)*1.5;
  // mallet: whacks the cap, is thrown up by the kick, stays down when empty
  const cock=.72+Math.sin(s.t*1.7)*.015;u.mal.rotation.x=re>=0?cock:T<.05?0:empty?0:cock*back(seg(T,.07,.32))},
 // mallet tick, a deep hollow THOONK out of a pot, the enamel ringing, then three ratchet clicks and the next bomb plopping in
 fire(v){v.noise({type:'highpass',f:3200,t:.018,g:.5}).thump(1.25,150,.3).tone({type:'triangle',f:330,f2:74,t:.26,g:.6,drive:.35,lp:900}).noise({f:290,f2:120,q:3.2,t:.3,g:1}).noise({type:'lowpass',f:1900,f2:240,t:.2,g:.5})
  .tone({f:618,f2:604,t:.42,g:.12}).tone({f:1007,f2:990,t:.26,g:.07}).sample('mod_boom',{g:.28,rate:.8,lp:1500}).noise({f:900,f2:300,q:.8,t:.5,g:.12,delay:.08,a:.06});
  for(let i=0;i<3;i++)v.noise({f:2300+i*300,q:6,t:.018,g:.32,delay:.25+i*.045}).tone({type:'square',f:900+i*90,f2:500,t:.016,g:.05,delay:.25+i*.045});v.tone({f:210,f2:430,t:.075,g:.3,delay:.43}).noise({f:700,q:2,t:.04,g:.2,delay:.46})},
 beats:[[.05,'lift',.8],[CATCH[0],'in',1,'dust','muzzle'],[.38,'tick',.7],[CATCH[1],'in',1.1,'dust','muzzle'],[.53,'tick',.8],[CATCH[2],'out',1,'dust','muzzle'],[.67,'shake',.5],[.76,'lift',1],[WHACK,'slam',1.4,'spark','mal'],[.9,'tick',.9],[1,'slam',1.1,'dust']],
 reload3d(t,o,u,x){act(o,t,MOVE);const N=u.nose,F=u.fly,w=rattle(t,.655,.79,4,x.T);let g=0;
  // eggs one and two are swallowed, the third becomes the bomb in the mouth
  for(let i=0;i<3;i++){const c=CATCH[i],D=DROP[i];if(t>c-.13&&t<c+.04&&(i<2||t<c)){F.position.z-=.1;bringIn(F,t,c-.13,c,D,'in');if(t>c)F.position.z+=.13*(t-c)/.04}g+=hump(t,c,c+.085)*(i<2?1:.5)}
  if(t<CATCH[2]){N.visible=x.had>.001&&t<.24;N.position.z+=.17*c01((t-.12)/.12)}else{N.visible=true;N.position.z-=track(t,CORK);N.rotation.z+=.35*w;N.position.x+=.01*w}
  // the pot gulps: wide and short, and rings after the whack
  const k=hump(t,WHACK,WHACK+.07),r=ring(t,WHACK,7),p=u.pot,q=.13*g+.16*k+.05*r;p.scale.x*=1+q;p.scale.y*=1+q;p.scale.z*=1-.17*g-.22*k;p.position.z+=.02*g-.05*k;u.belt.scale.x*=1+q*.8;u.belt.scale.y*=1+q*.8;
  u.mal.rotation.x+=track(t,HAMMER)-(x.had<=.001?.72*Math.max(0,1-t/.12):0);
  o.rz+=.05*w+.07*r;o.s+=-.12*g+.1*hump(t,.7,WHACK)-.24*k-.08*hump(t,.94,1)},
 // plop into the soup, a cork that sits, wood under strain, then the biggest pan in the kitchen
 click:{in(v,d,w,n){const f=n<2?230:290;v.tone({f:f*1.5,f2:f*.62,t:.09,g:.5,delay:d}).tone({f:f*.8,f2:f*2.5,t:.09,g:.3,delay:d+.06,a:.01}).tone({f:618*(n<2?1:1.19),t:.2,g:.09,delay:d}).noise({type:'lowpass',f:1100,f2:260,t:.1,g:.45,delay:d}).thump(.45,140,.1,d)},
  out(v,d){v.tone({type:'triangle',f:420,f2:640,t:.06,g:.42,delay:d}).noise({f:1300,q:2,t:.04,g:.5,delay:d}).tone({f:733,t:.16,g:.08,delay:d}).thump(.4,170,.07,d)},
  shake(v,d){for(let i=0;i<3;i++)v.tone({type:'triangle',f:300+i%2*60,f2:270,t:.05,g:.2,delay:d+i*.055,fm:{f:26,d:40}}).noise({f:1500,q:4,t:.02,g:.2,delay:d+i*.055})},
  lift(v,d,w,n){v.noise({f:420,f2:1700,q:1.4,t:.13,g:.3,a:.06,delay:d});if(n>3)v.tone({type:'sawtooth',f:170,f2:290,t:.13,g:.1,a:.04,lp:900,delay:d,fm:{f:33,d:40}})},
  slam(v,d,w,n){if(n<9)v.tone({f:618,f2:600,t:.55,g:.3,delay:d}).tone({f:1007,f2:985,t:.4,g:.2,delay:d}).tone({f:1690,f2:1660,t:.22,g:.12,delay:d}).noise({type:'highpass',f:2600,t:.02,g:.6,delay:d}).tone({f:230,f2:90,t:.1,g:.5,delay:d+.02});v.thump(1.05,112,.2,d).noise({f:1300,f2:420,q:1,t:.06,g:.55,delay:d})}}};
