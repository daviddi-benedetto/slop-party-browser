// Popcorn SMG: a cinema popcorn cart you can fire. Striped cabinet, glass case whose popcorn is the ammo counter and jumps with every shot,
// a swinging brass kettle, a rattling roof, a cart wheel that spins up, a brass spout, and a can of butter for a magazine.
import {act,part,track,hump,ring,seg,throwOut,bringIn} from '../game/reload.js';
const NK=40,KR=.0152,AY=.03,GX=.046,GL=.072,G0=.076,G1=.15,GZ=-.034;              // kernels: how many, radius; barrel line; glass: half width, half length, floor, ceiling, centre z
const RED=0xd8241c,CREAM=0xfff0d2,INK=0x2a2c34,BUTTER=0xffc52e;
let pile=null,kern=null,paneMat=null;
const cl=x=>Math.max(0,Math.min(1,x)),smooth=(x,a,b)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
/** One popped kernel: a ball pushed out by a handful of lobes, butter in the creases, a scrap of brown husk underneath. Radius about 1. */
function kernel(THREE,n,m){const L=[[.5,.28,.1,.52],[-.42,.38,.2,.54],[.05,.5,-.42,.5],[.02,-.1,.6,.5],[-.45,-.22,-.3,.48],[.42,-.3,-.3,.46],[0,.62,.2,.4]],g=new THREE.SphereGeometry(1,n,m),p=g.attributes.position,c=new Float32Array(p.count*3),
  hi=new THREE.Color(0xfff4d6),lo=new THREE.Color(0xf0a232),hull=new THREE.Color(0x8a4312),t=new THREE.Color();
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);let r=.5;for(const[a,b,d,q]of L){const u=x*a+y*b+z*d,w=u*u-(a*a+b*b+d*d-q*q);if(w>0)r=Math.max(r,u+Math.sqrt(w))}
  p.setXYZ(i,x*r,y*r,z*r);t.copy(lo).lerp(hi,smooth(r,.64,.92));if(y<-.8)t.lerp(hull,.8*smooth(-y,.8,.94));t.toArray(c,i*3)}
 g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals();return g}
/** Drop kernels into the glass case one by one, each into the lowest gap, so the heap looks poured and empties from the top. */
function pour(){if(pile)return pile;let s=11;const rnd=()=>(s=s*16807%2147483647)/2147483647,P=[],X=GX-KR*.95,Z=GL-KR*.95;
 for(let n=0;n<NK;n++){let b=null;for(let c=0;c<60;c++){const x=(rnd()*2-1)*X,z=(rnd()*2-1)*Z;for(let y=G0+KR*.8;y<(b?b[1]:G1);y+=.002)if(P.every(p=>(p[0]-x)**2+(p[1]-y)**2+(p[2]-z)**2>KR*KR*2.9)){b=[x,y,z];break}}if(b)P.push(b)}
 return pile=P.sort((a,b)=>a[1]-b[1]).map(p=>[...p,rnd()*6.28,rnd()*6.28,.88+rnd()*.3,rnd()*2-1])}
// the reload: a cook with a pan and no patience. The dry can is spat out, a full one is rammed in and the roof flies open like a mouth; then it rocks the pan, faster and faster, the heap swells and lifts the roof,
// it tosses the whole lot in the air and catches every last one with a clap of the lid.
const MOVE={x:[[0,0],[.16,.045],[.8,.05],[1,0,'in']],y:[[0,0],[.06,-.03,'out'],[.13,.115,'snap'],[.27,.085],[.325,.14,'hard'],[.4,.085],[.74,.075],[.785,.035,'io'],[.82,.105,'snap'],[.9,.1],[.93,.05,'hard'],[.96,.065,'out'],[1,0,'hard']],
  z:[[0,0],[.14,-.2,'out'],[.88,-.19],[1,0,'io']],rx:[[0,0],[.06,-.1],[.14,.24,'back'],[.29,.1],[.34,.3,'snap'],[.44,-.12],[.76,-.2],[.79,-.34,'io'],[.83,.1,'snap'],[.9,.02],[.93,-.2,'hard'],[1,0,'in']],
  ry:[[0,0],[.15,.74,'back'],[.38,.62],[.5,.4],[.9,.34],[1,0]],rz:[[0,0],[.15,.16],[.3,-.05],[.44,0],[1,0]]},
 OUT=[.05,-.05,.1, 2.4,0,1.2, .42],IN=[.0,-.26,0, 0,0,0],SQ={s:[[.3,0],[.325,-.3,'hard'],[.37,0,'back']]},
 ROOF=[[.31,0],[.35,-1.15,'snap'],[.43,-.12,'in'],[.76,-.34],[.79,-.2],[.83,-1.75,'snap'],[.885,-1.5],[.93,0,'hard']],TOSS=[[.795,0],[.86,1,'out'],[.928,0,'in']];
/** Pan strokes, -1..1: slow at first, then faster. Ends where it began. */
const rock=(t,T)=>{const k=seg(t,.4,.79);return k<=0||k>=1?0:Math.sin(Math.PI*2*Math.max(2,Math.min(5,Math.round(T*3)))*k**1.45)*Math.min(1,k*5)*Math.min(1,(1-k)*7)};
export default {id:'PopcornSMG',name:'Popcorn SMG',desc:'Sprays hot buttered popcorn\nwild spread, brutal up close',tier:0,cls:'smg',
 auto:true,aim:'zoom',recoil:[.3,.9],rpm:960,damage:18,head:1.5,pellets:1,mag:50,reload:1.7,equip:.35,spread:3,knock:.25,range:50,falloff:[7,24,.35],move:1,
 proj:{kind:'ball',color:0xffe9b0,speed:75,gravity:4.5,radius:.07,life:1.4,spin:16,trail:{color:0xffdf9a,width:.035,life:.1},
  build(k){return k.group(k.mesh(kernel(k.THREE,20,14),popMat(k),0,0,0,.6,.4,0,.092))}},
 hip:[.178,-.226,-.375],hipRot:[.03,.05,.03],adsDist:.52,zoom:.82,kick:.85,
 build(k){const {THREE,cylZ,cyl,ball,lathe,mesh,mat,glow,bake,canvasTex}=k,PI=Math.PI,V=THREE.Vector3,g=new THREE.Group(),u=g.userData,tint=new THREE.Color();
  const pl=mat(0xffffff,{rough:.34,clear:.6,vc:1}),br=mat(0xf2ad3e,{rough:.25,metal:.8,vc:1});pl.vertexColors=br.vertexColors=true;     // all plastics share one painted mesh, all brass another
  const paint=(geo,c)=>{const n=geo.attributes.position.count,a=new Float32Array(n*3);tint.setHex(c);for(let i=0;i<n;i++)tint.toArray(a,i*3);geo.setAttribute('color',new THREE.BufferAttribute(a,3));return geo};
  const P=(geo,c,...a)=>mesh(paint(geo,c),pl,...a),B=(geo,...a)=>mesh(paint(geo,0xffffff),br,...a),rb=(w,h,d,r,q=1)=>k.rbox(w,h,d,r,q),torus=(R,r,n=26)=>new THREE.TorusGeometry(R,r,6,n),pipe=(p,r,n)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(a=>new V(...a))),n,r,7),turn=(p,n=32)=>lathe(p,n).rotateX(-PI/2);
  const st=new THREE.Group(),add=(...m)=>st.add(...m);
  // --- cabinet: real red and cream staves leaning outwards like a popcorn box, between a brass sill and an ink base
  const Z0=.052,Z1=-.202,cz=(Z0+Z1)/2,cl_=Z0-Z1,lean=.13;add(P(rb(.088,.076,cl_-.012,.014),0x8f1712,0,.034,cz));
  for(let i=0;i<11;i++)for(const s of[-1,1])add(P(rb(.012,.078,.0222,.0055,1),i%2?CREAM:RED,s*.0465,.034,Z0-.013-i*.0228,0,0,-s*lean));
  for(let i=0;i<5;i++)for(const s of[0,1])add(P(rb(.0186,.078,.012,.0055,1),i%2?CREAM:RED,(i-2)*.0188,.034,s?Z1+.002:Z0-.002,s?-lean:lean));
  add(B(rb(.116,.011,cl_+.022,.0052),0,.0735,cz),P(rb(.09,.018,cl_-.004,.008),INK,0,-.006,cz),B(rb(.094,.006,cl_+.004,.003),0,.0045,cz));
  // --- rear: warmer door with a glowing window behind brass bars, latch, and the cart's push bar
  add(B(rb(.06,.05,.012,.012),0,.036,.058,lean),P(rb(.048,.038,.012,.009),INK,0,.036,.0605,lean));
  for(const x of[-.0125,0,.0125])add(B(new THREE.CapsuleGeometry(.0022,.03,3,8),x,.036,.0685,lean));
  for(const s of[-1,1])add(B(pipe([[s*.047,.068,.045],[s*.049,.069,.07],[s*.047,.066,.086]],.0052,6),0,0,0),B(ball(.0075,12),s*.047,.066,.087));
  add(P(new THREE.CapsuleGeometry(.0082,.066,4,14),RED,0,.066,.087,0,0,PI/2));for(const s of[-1,1])add(P(torus(.0083,.0022,16),CREAM,s*.022,.066,.087,0,PI/2));
  for(let i=0;i<5;i++)add(P(rb(.0125,.003,.0062,.0014),INK,(i-2)*.0165,.0787,.0505));for(const s of[-1,1])add(P(ball(.0036,8),INK,s*.0465,.079,.0505,0,0,0,[1,.5,1]));
  // --- front deck: a red cowl with three fat vents, falling away from the glass to the spout
  add(P(rb(.094,.04,.066,.017,3),RED,0,.088,-.153,-.22));for(let i=0;i<3;i++)add(P(rb(.058,.007,.0085,.0032),INK,0,.1065-i*.0036,-.135-i*.0155,-.22));
  add(B(turn([[.0,.198],[.039,.198],[.042,.202],[.042,.212],[.038,.217],[.03,.219],[.0,.219]]),0,AY,0));
  for(let i=0;i<6;i++){const a=(i+.5)/6*PI*2;add(P(ball(.004,8),INK,Math.sin(a)*.0345,AY+Math.cos(a)*.0345,-.2175))}
  // --- glass case: brass sill, four corner posts
  for(const x of[-1,1])for(const z of[-1,1])add(B(cyl(.0046,.0046,G1-G0+.006,10),x*(GX+.002),(G0+G1)/2,GZ+z*(GL+.002)),B(ball(.0072,10),x*(GX+.002),G0+.005,GZ+z*(GL+.002)));
  // --- grip, trigger, guard, magazine well, butter pipe on the outer side
  const gr=k.extrude([[-.028,.03],[.032,.03],[.029,-.03],[.044,-.098],[.03,-.114],[-.02,-.114],[-.029,-.098],[-.023,-.03]],.032,.0105,3).rotateY(-PI/2);add(P(gr,INK,0,-.03,.014));
  for(let i=0;i<4;i++)add(P(rb(.058,.0095,.03,.0045),RED,0,-.058-i*.018,.018+i*.0036,.2));add(B(rb(.046,.012,.066,.0055),0,-.147,.027));
  add(B(pipe([[0,-.012,-.022],[0,-.052,-.026],[0,-.07,-.048],[0,-.056,-.076],[0,-.012,-.084]],.0056,16)),P(rb(.012,.034,.011,.005),BUTTER,0,-.03,-.044,-.25));
  add(B(rb(.06,.022,.066,.009),0,-.017,-.125),B(pipe([[.03,-.02,-.125],[.064,-.012,-.128],[.07,.03,-.13],[.066,.075,-.128],[.05,.098,-.122]],.0062,16)),B(torus(.0095,.004,14),.0695,.03,-.13,PI/2));
  g.add(bake(st));
  // --- heat behind the warmer door: its own material, so it can brighten as you fire
  u.lamp=new THREE.Mesh(rb(.04,.03,.004,.0018,1),new THREE.MeshStandardMaterial({color:0xff8a1c,emissive:0xff7a10,emissiveIntensity:1,roughness:.5}));u.lamp.position.set(0,.036,.0655);u.lamp.rotation.x=lean;g.add(u.lamp);
  // --- brass spout: ringed neck and a fat rolled trumpet lip, one sliding piece
  u.spout=bake(k.group(B(turn([[.027,-.01],[.0275,.02],[.033,.023],[.033,.031],[.0275,.034],[.0275,.044],[.033,.047],[.033,.055],[.028,.059],[.029,.074],[.034,.09],[.044,.105],[.0535,.114],[.0565,.12],[.0545,.126],[.049,.127],[.04,.117],[.03,.1],[.024,.08],[.022,.05]],28)),mesh(paint(turn([[0,.052],[.0225,.053]],24),0x2a0d06),br)));
  u.spout.position.set(0,AY,-.212);g.add(u.spout);
  // --- roof: hinged at the front; scalloped awning, stepped red canopy, brass knob and sights
  const lid=new THREE.Group(),A=(...m)=>lid.add(...m),W=GX+.013,D=GL+.013,hz=GZ-D;
  A(B(rb(W*2+.004,.0085,D*2+.004,.004),0,.0042,D),B(rb(W*.76,.009,D*.76,.0042,2),0,.0455,D));
  const sc=w=>k.extrude([[-w/2,0],...Array.from({length:6},(_,i)=>[-w/2*Math.cos(i/5*PI),-.007-.0085*Math.sin(i/5*PI)]),[w/2,0]],.003,.0016,1),wx=(W*2)/5,wz=(D*2)/7,sx=sc(wx-.0034),sz=sc(wz-.0034);
  // the canopy itself: a little circus tent, one puffed panel per scallop, sweeping up to the brass cap
  const prof=[[1,.007],[.985,.0125],[.9,.0175],[.74,.0245],[.56,.0335],[.42,.0415],[.36,.0455]],panel=(ax,az,bx,bz,c)=>{const p=[],ix=[],n=4;prof.forEach(([q,y],j)=>{for(let i=0;i<=n;i++){const t=i/n,f=Math.sin(t*PI)*.0034*(.35+.65*q),x=ax+(bx-ax)*t,z=az+(bz-az)*t,l=Math.abs(ax-bx)<1e-6;
    p.push(x*q*.985+(l?Math.sign(ax)*f*.6:0),y+f,z*q*.985+(l?0:Math.sign(az)*f*.6));if(j&&i){const a=j*(n+1)+i;ix.push(a,a-1,a-n-2,a,a-n-2,a-n-1)}}});
    const h=new THREE.BufferGeometry();h.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));h.setIndex(ix);h.computeVertexNormals();return P(h,c,0,0,D)};
  for(let i=0;i<5;i++){const a=(i-2.5)*wx,b=a+wx,c=i%2?CREAM:RED;A(panel(a,D,b,D,c),panel(b,-D,a,-D,c))}
  for(let i=0;i<7;i++){const a=(i-3.5)*wz,b=a+wz,c=i%2?CREAM:RED;A(panel(W,b,W,a,c),panel(-W,a,-W,b,c))}
  for(let i=0;i<5;i++)for(const s of[0,1])A(P(sx.clone(),i%2?CREAM:RED,(i-2)*wx,.001,s?D*2:0));
  for(let i=0;i<7;i++)for(const s of[-1,1])A(P(sz.clone(),i%2?CREAM:RED,s*W,.001,D+(i-3)*wz,0,PI/2));
  for(const s of[-1,1])A(P(rb(.007,.014,.011,.003),CREAM,s*.0095,.054,D+.023));A(B(lathe([[0,-.004],[.011,-.004],[.012,0],[.006,.004],[.0045,.012],[0,.013]],16),0,.052,D-.018),P(ball(.0052,12),CREAM,0,.066,D-.018));
  u.lid=bake(lid);u.lid.position.set(0,G1,hz);g.add(u.lid);
  // --- kettle: hangs inside the case and tips with each shot
  u.kettle=bake(k.group(B(lathe([[0,-.036],[.014,-.0355],[.021,-.029],[.0225,-.02],[.021,-.0125],[.0235,-.0105],[.0225,-.008],[.012,-.0045],[0,-.0035]],24)),B(torus(.0125,.0021,16),0,-.004,0),B(rb(.012,.005,.012,.002,1),0,-.02,.0245)));u.kettle.position.set(0,G1+.003,GZ+.012);g.add(u.kettle);
  // --- cart wheel on the side you see, driven by the trigger
  const wh=new THREE.Group();wh.add(P(torus(.037,.0068,32),RED),B(torus(.0375,.0032,32),0,0,.0062),B(cylZ(.0115,.0095,.018,16),0,0,0),P(ball(.0068,12),RED,0,0,.0095,0,0,0,[1,1,.6]));
  for(let i=0;i<8;i++){const a=i/8*PI*2;wh.add(P(new THREE.CapsuleGeometry(.0033,.02,3,7),CREAM,-Math.sin(a)*.0222,Math.cos(a)*.0222,0,0,0,a))}
  const wb=bake(wh);u.wheel=wb;const wg=k.group(wb);wg.position.set(-.069,.03,-.075);wg.rotation.y=-PI/2;g.add(wg);
  // --- butter can: drops out of the well and is swapped on a reload
  const can=k.group(P(lathe([[0,-.104],[.026,-.104],[.0305,-.1],[.031,-.09],[.0295,-.086],[.0295,-.03],[.031,-.026],[.0305,-.016],[.024,-.009],[.016,-.005],[.016,.006],[0,.006]],22),BUTTER),B(torus(.0305,.0034,28),0,-.093,0,PI/2),B(torus(.0305,.0034,28),0,-.021,0,PI/2));
  const drop=k.extrude([[0,.02],[.0065,.008],[.0105,-.002],[.0095,-.0095],[.005,-.0135],[0,-.0145],[-.005,-.0135],[-.0095,-.0095],[-.0105,-.002],[-.0065,.008]],.004,.0018,1);
  for(const s of[-1,1])can.add(P(drop.clone(),CREAM,s*.0285,-.057,0,0,PI/2));
  u.can=bake(can);u.can.position.set(0,-.022,-.125);u.can.rotation.x=.1;g.add(u.can);
  // --- popcorn
  kern||=kernel(THREE,11,8);u.P=pour();const N=u.P.length;u.pop=new THREE.InstancedMesh(kern,popMat(k),N);u.pop.frustumCulled=false;u.pop.receiveShadow=true;g.add(u.pop);
  for(let i=0;i<N;i++)u.pop.setColorAt(i,tint.setHex([0xffffff,0xfff0c8,0xfffaee,0xffe2a0][i*7%4]));
  // --- glass: nearly clear, with painted diagonal reflections
  if(!paneMat){const t=canvasTex(256,128,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='rgba(226,244,255,.07)';c.fillRect(0,0,w,h);for(const[x,q,a]of[[.13,20,.36],[.25,7,.3],[.8,10,.24]]){c.fillStyle=`rgba(255,255,255,${a})`;c.beginPath();c.moveTo(w*x+34,8);c.lineTo(w*x+34+q,8);c.lineTo(w*x+q-26,h-8);c.lineTo(w*x-26,h-8);c.fill()}});paneMat=new THREE.MeshStandardMaterial({map:t,roughness:.05,transparent:true,depthWrite:false})}
  const pane=mesh(new THREE.BoxGeometry(GX*2,G1-G0+.004,GL*2),paneMat,0,(G0+G1)/2,GZ);pane.castShadow=pane.receiveShadow=false;pane.renderOrder=2;g.add(pane);
  Object.assign(u,{o:new THREE.Object3D(),off:new Float32Array(N),vel:new Float32Array(N),rot:new Float32Array(N),n:N,last:0,heat:0,ws:0,idle:.3,k:0,kv:0,l:0,lv:0,top:new V(0,G1-.01,GZ),muzzle:new V(0,AY,-.345),sight:new V(0,G1+.0675,GZ)});return g},
 anim(g,s,dt){const u=g.userData,o=u.o,f=s.fire,re=s.reload,on=re>=0,d=Math.min(dt||0,.033),N=u.P.length,shot=f>u.last+.15;u.last=f;
  if(shot){u.kv+=9+Math.random()*6;u.lv+=2.2+Math.random()*1.6;u.heat=Math.min(1,u.heat+.12)}
  u.heat*=Math.exp(-1.1*d);if(on&&re>.34)u.heat=Math.min(1,u.heat+d*2.4);u.lamp.material.emissiveIntensity=.7+1.3*u.heat+.4*f+.12*Math.sin(s.t*13);
  // wheel coasts up and down, kettle swings on a spring, roof rattles like a pot lid
  u.ws+=((s.spin>0||f>.3?26:on&&re>.33&&re<.93?20:0)-u.ws)*Math.min(1,d*(s.spin>0?9:2.2));u.wheel.rotation.z-=u.ws*d;
  u.kv+=(-u.k*190-u.kv*7)*d;u.k+=u.kv*d;u.kettle.rotation.x=Math.max(-.9,Math.min(.9,u.k));
  u.lv+=(-u.l*420-u.lv*16)*d;u.l+=u.lv*d;if(u.l<0){u.l=0;u.lv*=-.35}
  const boil=on?smooth(re,.42,.52)*(1-smooth(re,.76,.8)):0;u.lid.rotation.x=on?0:-Math.min(.2,u.l);
  const q=1+.2*f;u.spout.position.z=-.212+.022*f;u.spout.scale.set(q,q,1-.16*f);
  // popcorn: hidden above the ammo line; every shot makes some of it jump, and at rest one kernel still pops now and then
  const have=Math.ceil(s.ammo*N),n=on?Math.round(have+(N-have)*smooth(re,.38,.74)):have;for(let i=u.n;i<n;i++){u.off[i]=0;u.vel[i]=.7+Math.random()*.5}u.n=n;
  if(shot)for(let i=0;i<n;i++)if(Math.random()<.15+.4*i/n)u.vel[i]=.35+Math.random()*.75;
  if((u.idle-=d)<0&&n&&d){u.idle=.12+Math.random()*.5;const i=Math.max(0,n-1-(Math.random()*14|0));u.vel[i]=.45+Math.random()*.45}
  if(boil>.3&&n)u.vel[Math.random()*n|0]=.6+Math.random()*.5;
  for(let i=0;i<N;i++){const p=u.P[i];if(u.off[i]>0||u.vel[i]>0){u.vel[i]-=5.5*d;u.off[i]+=u.vel[i]*d;u.rot[i]+=d*14*p[6];const top=G1-KR*.8-p[1];if(u.off[i]>top){u.off[i]=Math.max(0,top);u.vel[i]*=-.3}if(u.off[i]<=0){u.off[i]=0;u.vel[i]=u.vel[i]<-.45?-.35*u.vel[i]:0}}
   lay(u,i,i<n,u.off[i])}
  u.pop.instanceMatrix.needsUpdate=true},
 beats:[[.06,'lift',.5],[.14,'out',.7,'crumb','can',0xffc52e],[.325,'slam',1,'steam','can'],[.45,'shake',.5],[.55,'shake',.65],[.635,'shake',.8],[.71,'shake',.95,'crumb','top',0xfff0c8],[.82,'pop',.8],[.93,'slam',1.2,'crumb','top',0xfff0c8],[1,'home',.8]],
 reload3d(t,o,u,x){act(o,t,MOVE);const r=rock(t,x.T),a=Math.abs(r),up=track(t,TOSS);
  o.x+=.034*r;o.rz-=.34*r;o.ry+=.12*r;o.y+=.018*a;o.s+=.05*a-.16*hump(t,.32,.4)+.12*hump(t,.79,.88)-.2*hump(t,.925,.985);o.rz+=.08*ring(t,.325,5)+.07*ring(t,.93,5);          // the pan
  if(t<.25)throwOut(u.can,t,.12,.24,OUT);else bringIn(u.can,t,.25,.325,IN,'in');part(u.can,t,SQ);
  u.lid.rotation.x+=track(t,ROOF)-.22*a-.1*ring(t,.93,6)*(t<.93?0:1);if(u.lid.rotation.x>0)u.lid.rotation.x=0;u.kettle.rotation.x+=.7*r;
  if(t>.4&&t<.93){const h=hump(t,.42,.82);for(let i=0;i<u.n;i++)lay(u,i,true,Math.max(up?0:u.off[i],h*.022*i/u.n*(1+.5*a)),up)}},
 // the can: tin on tin and a glug; the pan: a skillet full of peas, one step up each time; the toss: a slide whistle; the lid: a biscuit tin
 click:{out(v,d,w){v.noise({f:2300,q:3,t:.03,g:.5,delay:d}).tone({type:'triangle',f:640,f2:300,t:.09,g:.22,delay:d,fm:{f:60,d:90}}).tone({f:1650,f2:1500,t:.12,g:.08,delay:d})},
  shake(v,d,w,n){for(let i=0;i<4;i++){const f=330*1.13**n*(1+.3*(i%3));v.tone({f,f2:f*2.7,t:.028,g:.2*w,delay:d+i*.031}).noise({type:'highpass',f:3300,t:.014,g:.24*w,delay:d+i*.031})}v.noise({f:1500,f2:2600,q:1.5,t:.1,g:.22,a:.03,delay:d})},
  pop(v,d,w){v.tone({f:340,f2:1500,t:.15,g:.26,a:.01,delay:d}).noise({f:1200,f2:3600,q:1.2,t:.14,g:.35,a:.02,delay:d}).tone({type:'triangle',f:1480,t:.06,g:.1,delay:d})},
  slam(v,d,w,n){v.noise({f:2100,q:2,t:.045,g:.75,delay:d}).tone({type:'triangle',f:n>4?1180:760,f2:n>4?1090:640,t:.16,g:.2,delay:d,fm:{f:83,d:120}}).tone({type:'square',f:300,f2:140,t:.05,g:.22,lp:1700,delay:d}).thump(.75,150,.11,d);if(n<5)for(let i=0;i<3;i++)v.tone({f:190+i*45,f2:330+i*60,t:.055,g:.2,delay:d+.09+i*.06})}},
 // a kernel bursting in a tin pot: a crisp snap, a hollow "pop" that jumps upward in pitch, a ping of the kettle. Every pop is tuned differently
 fire(v){const j=.75+Math.random()*.6;
  v.noise({type:'highpass',f:3800,t:.014,g:.4}).noise({f:1500*j,f2:620,q:1.6,t:.045,g:.42}).tone({type:'sine',f:300*j,f2:920*j,t:.034,g:.5}).tone({type:'triangle',f:210*j,f2:95,t:.06,g:.36,drive:.2}).thump(.5,165,.075);
  if(Math.random()<.45)v.tone({f:2100+Math.random()*900,t:.05,g:.05,delay:.012});if(Math.random()<.3)v.tone({type:'sine',f:420*j,f2:1150*j,t:.024,g:.16,delay:.03})},
};
/** Kernel i in its heap, h higher; up = how far it is tossed out of the open roof (0..1). */
function lay(u,i,on,h,up=0){const o=u.o,p=u.P[i],X=GX-KR,x=p[0]+h*p[6]*.5,q=up*(.6+.4*Math.abs(p[6]));o.position.set(Math.max(-X,Math.min(X,x))*(1+.55*q),p[1]+h+q*(.055+p[1]*1.05),GZ+p[2]*(1+.4*q));o.rotation.set(p[3]+u.rot[i]+up*5*p[6],p[4],u.rot[i]*.6+up*4);
 o.scale.setScalar(on?KR*1.16*p[5]*(1+Math.min(.18,h*6)+.4*q):.0001);o.updateMatrix();u.pop.setMatrixAt(i,o.matrix)}
/** Popcorn takes its colours from the kernel; a little warmth of its own, as if lit by the heat lamp. */
function popMat(k){const m=k.mat(0xffffff,{rough:.72,emissive:0xffcf85,glow:.17,vc:1});m.vertexColors=true;return m}
