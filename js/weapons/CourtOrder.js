// Court Order: a judge's gavel as big as a bin, and it wears the judge's wig. Three brass studs on its cheeks light up one by one as you heave it
// (one, two, three, guilty), the felt plate is rammed in when it lands, and the wig hops, sits crooked, and is tossed straight again when nobody looks.
import {bus} from '../util.js';import {playFn} from '../audio.js';import {G} from '../game/state.js';import {track} from '../game/reload.js';
const TAU=Math.PI*2,H=Math.PI/2,ZH=-.335,OUT=.018,WY=.074,PUFFS=22,CREAM=0xfff0d2,sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},rnd=(a,b)=>a+Math.random()*(b-a);   // ZH = where the head sits on the handle, OUT = how far the plate stands off, WY = the middle of the wig
let tex=null;
/** Polished mahogany (the grain runs along the piece) and combed horsehair. Made once. */
function paint(k){if(tex)return tex;let n=11;const R=()=>(n=(n*16807)%2147483647)/2147483647;
 const wood=k.canvasTex(512,512,(g,w,h)=>{n=11;g.fillStyle='#96402a';g.fillRect(0,0,w,h);
  for(let i=0;i<9;i++){const x=R()*w,r=30+R()*60;for(const o of[-w,0,w]){const q=g.createLinearGradient(x+o-r,0,x+o+r,0),c=i%2?'60,18,10':'186,84,48';q.addColorStop(0,`rgba(${c},0)`);q.addColorStop(.5,`rgba(${c},.4)`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(x+o-r,0,r*2,h)}}
  for(let i=0;i<120;i++){const x=R()*w,a=3+R()*9,p=R()*6,d=R()<.62;g.strokeStyle=d?`rgba(48,13,7,${.12+R()*.34})`:`rgba(222,124,74,${.1+R()*.22})`;g.lineWidth=.8+R()*(d?3:4.5);for(const o of[-w,0,w]){g.beginPath();for(let y=0;y<=h;y+=8)g.lineTo(x+o+Math.sin(y/h*TAU+p)*a+Math.sin(y/h*TAU*2+p*2)*a*.35,y);g.stroke()}}
  for(const [x,y]of[[120,250],[380,300]])for(let j=0;j<7;j++){g.strokeStyle=`rgba(52,14,8,${.42-j*.04})`;g.lineWidth=3.4-j*.3;g.beginPath();for(let q=-1;q<=1.001;q+=.1)g.lineTo(x+q*(12+j*9),y-120+j*20+q*q*(150+j*16));g.stroke()}
  g.fillStyle='rgba(40,10,5,.34)';for(let i=0;i<420;i++)g.fillRect(R()*w,R()*h,1.2,5+R()*13)},{repeat:[1,1]});
 const n1=n,hair=k.canvasTex(256,256,(g,w,h)=>{n=n1;/* each picture starts its row of dice where it did the first time: it is painted again after a lost graphics card */g.fillStyle='#fff3dc';g.fillRect(0,0,w,h);for(let i=0;i<210;i++){const x=R()*w,a=2+R()*7,p=R()*6;g.strokeStyle=R()<.5?`rgba(176,142,98,${.08+R()*.2})`:`rgba(255,255,250,${.25+R()*.5})`;g.lineWidth=.8+R()*2.4;for(const o of[-w,0,w]){g.beginPath();for(let y=0;y<=h;y+=8)g.lineTo(x+o+Math.sin(y/h*TAU+p)*a,y);g.stroke()}}},{repeat:[1,1]});
 return tex={wood,hair}}
/** A grid of points as a surface: f(i,j) gives [x,y,z, crest 0..1, u,v]. Creases are the colour of old cream. shut = the last column is the first. */
function skin(k,N,M,f){const {THREE}=k,P=[],U=[],K=[],I=[],W=M+1,lo=new THREE.Color(0xb08d5e),hi=new THREE.Color(0xffffff),c=new THREE.Color();
 for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){const[x,y,z,q,u,v]=f(i/N,j/M);P.push(x,y,z);U.push(u,v);c.copy(lo).lerp(hi,Math.min(1,Math.max(0,q)));K.push(c.r,c.g,c.b)}
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*W+j,b=a+1,e=a+W;I.push(a,b,e,b,e+1,e)}
 const g=new THREE.BufferGeometry(),F=(n,a,s)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));F('position',P,3);F('uv',U,2);F('color',K,3);g.setIndex(I);g.computeVertexNormals();
 const n=g.attributes.normal;for(let i=0;i<n.count;i+=W){const e=i+W-1,x=n.getX(i)+n.getX(e),y=n.getY(i)+n.getY(e),z=n.getZ(i)+n.getZ(e),L=Math.hypot(x,y,z)||1;n.setXYZ(i,x/L,y/L,z/L);n.setXYZ(e,x/L,y/L,z/L)}return g}
/** The crown of the wig: a cap with four rows of combed waves that run round it. */
const crown=k=>skin(k,22,52,(t,s)=>{const p=-.3+t*(H+.3),a=s*TAU,w=Math.abs(Math.sin(p*5.4+.42*Math.sin(a*7)+.2*Math.sin(a*3+1)+1.1)),o=w**.7,R=.0955+.0105*o*Math.min(1,(1-t)*5+.25),b=Math.cos(p)**.86;return[Math.sin(a)*R*b,Math.sin(p)*R*.94,Math.cos(a)*R*b,.05+1.1*o,s*7,t*1.6]});
/** What one sees of it from below, when it flies: the same cap turned inside out. */
const lining=k=>skin(k,7,28,(t,s)=>{const p=-.28+t*(H+.28),a=-s*TAU,b=Math.cos(p)**.86*.0945;return[Math.sin(a)*b,Math.sin(p)*.0885,Math.cos(a)*b,.42+.3*t,s*7,t*1.6]});
/** One fat rolled curl, its axis along X: hair wound round it in ridges, a snail at each end. */
const curl=(k,r,l)=>skin(k,13,12,(t,s)=>{const a=s*TAU,x=t*2-1,e=Math.abs(x),cap=e>.72,q=cap?1-(e-.72)/.28:1,d=cap?Math.sqrt(1-(1-q)**2)*.98+.0:1,rg=Math.abs(Math.sin(x*7.4)),sn=((q*1.6+a/TAU*Math.sign(x)+2)%1),R=r*(cap?.94*Math.max(.02,q**.55):.94+.09*rg**.8),X=Math.sign(x)*l*(cap?.8+.2*Math.sin((1-q)*H)-(1-q)**4*.22:e/.72*.8);
 return[X,Math.sin(a)*R,-Math.cos(a)*R,cap?(sn<.3?.1:.9):.1+.95*rg**.7,x*1.4,s*2]});
/** A tail of the wig: a ringlet that hangs along -Y. */
const ringlet=(k,L,r)=>skin(k,30,12,(t,s)=>{const a=-s*TAU,q=Math.abs(Math.sin(t*Math.PI*4.6+a*.5)),b=r*Math.min(1,t*9+.35)*(1-.38*t)*Math.sqrt(Math.min(1,(1-t)*9)),R=b*(.74+.34*q**.75);return[Math.sin(a)*R+.004*Math.sin(t*9+a),-L*t,Math.cos(a)*R,.05+q,s*2,t*4]});

/** GUILTY: a hard wooden tok and the smaller second knock every judge gives. Sounds when it really lands (the blast event), so a swing at thin air stays a whoosh. */
let rang=0;
const tok=(v,d,k)=>v.tone({type:'triangle',f:320*k,f2:210*k,t:.075,g:.95/k**2,drive:.5,delay:d}).tone({f:548*k,f2:470*k,t:.1,g:.34/k,delay:d}).tone({f:905*k,f2:830*k,t:.05,g:.2/k,delay:d}).noise({f:1900*k,q:1.1,t:.018,g:.85/k,delay:d}).noise({type:'highpass',f:4200,t:.007,g:.4/k,delay:d});
const bonk=v=>{tok(v.thump(1,92,.3).noise({type:'lowpass',f:2300,f2:200,t:.12,g:.55}).noise({type:'lowpass',f:420,f2:90,t:.42,g:.3,delay:.04,a:.02}),0,1);tok(v,.12,1.32);v.thump(.3,150,.09,.12).noise({f:5200,f2:2600,q:.8,t:.3,g:.06,delay:.2,a:.09})};   // … and a rustle of paper
/** The wig is back on: a soft pat of hair and two small raps, order please. */
const pat=v=>v.noise({type:'lowpass',f:900,f2:300,t:.07,g:.5}).noise({f:2600,f2:1500,q:.7,t:.11,g:.16,a:.02}).tone({type:'triangle',f:410,f2:300,t:.045,g:.3,delay:.1}).noise({f:2200,q:1.4,t:.01,g:.3,delay:.1}).tone({type:'triangle',f:430,f2:310,t:.045,g:.34,delay:.2}).noise({f:2300,q:1.4,t:.01,g:.32,delay:.2});
const PV={x:0,y:0,z:0},PO={color:CREAM,size:.2,life:2.6};
bus.on('explode',e=>{if(e.def?.id!=='CourtOrder')return;const n=performance.now();if(n-rang<70)return;rang=n;playFn(bonk,{pos:e.a?.isMe?null:e.pos,vol:.85});
 const T=G.fx?.hits?.toss,c=G.camera?.position;if(!T||!e.pos||c&&c.distanceToSquared(e.pos)>1600)return;                  // the paperwork flies up
 for(let i=0;i<7;i++){const a=(i+Math.random())/7*TAU,s=rnd(1.4,3);PV.x=Math.cos(a)*s;PV.z=Math.sin(a)*s;PV.y=rnd(3.4,6);PO.size=rnd(.17,.27);PO.color=i%3?CREAM:0xffffff;PO.life=rnd(2,3);T('confetti',e.pos,PV,PO)}});

// ---- the wig's little plays, in seconds: y = how far it is off the head, r = how crooked it sits, b = the gavel's own lean, d = its dip
const DRAW={T:.62,hit:.31,y:[[0,.19],[.1,.17],[.31,0,'hard'],[.37,.012,'out'],[.44,0,'in']],r:[[0,-.75],[.31,.3,'in'],[.4,.3],[.52,0,'back']],b:[[0,0],[.31,0],[.35,-.05,'out'],[.41,-.05],[.5,.06,'out'],[.62,0]],d:[[0,0],[.3,0],[.34,-.014,'snap'],[.5,0]]},          // the gavel is up, the wig comes in late and plops down
 HOP={T:.36,hit:.31,y:[[0,0],[.03,-.004],[.15,.068,'out'],[.31,0,'in'],[.36,0]]},                                                                                                                                      // thrown up by the blow
 SLIDE={T:1.75,hit:9,r:[[0,0],[.22,.13,'out'],[.5,.15],[.72,.3,'out'],[1,.32],[1.25,.56,'in'],[1.75,.56]],b:[[0,0],[1.3,0],[1.42,-.035,'out'],[1.75,-.035]]},                                                              // it slips by itself, bit by bit … the gavel notices
 FIX={T:.74,hit:.47,y:[[0,0],[.2,0],[.33,.085,'out'],[.47,0,'in'],[.53,.01,'out'],[.6,0,'in']],r:[[0,1],[.2,1.1],[.34,-.25,'out'],[.47,0],[.74,0]],b:[[0,0],[.18,-.15,'out'],[.29,.17,'snap'],[.44,.05],[.49,.09],[.74,0]],d:[[0,0],[.18,-.016,'out'],[.28,.018,'snap'],[.46,.004],[.5,-.012,'snap'],[.66,0]]},ACTS=[null,DRAW,HOP,SLIDE,FIX],go=(f,n)=>{f.act=n;f.at=0};   // a toss of the head, and it lands straight

export default {id:'CourtOrder',name:'Court Order',desc:'Massive overhead BONK\naim to block and bat shots back',tier:2,cls:'melee',
 auto:false,aim:'zoom',recoil:[0,0],rpm:75,damage:150,head:1,mag:1,reload:1,equip:.3,spread:0,pellets:1,knock:3,range:2.5,move:.86,
 proj:{kind:'melee',color:0xffd28a,explode:2.4},melee:{reach:2.5,arc:80,time:.8,style:'slam'},
 hip:[.4,-.315,-.45],hipRot:[.82,.2,-.86],adsDist:.4,zoom:.86,kick:2.6,
 build(k){const {C,THREE,cyl,ball,extrude,lathe,mesh,mat,bake}=k,T=paint(k),g=new THREE.Group(),all=new THREE.Group(),s=new THREE.Group(),V=THREE.Vector3;g.add(all);
  const wood=new THREE.MeshPhysicalMaterial({map:T.wood,roughness:.36,clearcoat:.7,clearcoatRoughness:.16}),brass=mat(0xf0ac38,{rough:.27,metal:.78}),burnt=mat(0x2c0f08,{rough:.6}),felt=mat(0x2c7a4c,{rough:.95}),black=mat(C.black,{rough:.38}),hair=new THREE.MeshStandardMaterial({map:T.hair,vertexColors:true,roughness:.82});
  const ring3=(R,r,n=36,m=7)=>new THREE.TorusGeometry(R,r,m,n),along=(p,m,n=28)=>mesh(lathe(p.map(q=>[q[0],q[1]]).reverse(),n).rotateX(H),m),hoop=(R,r,y,m)=>mesh(ring3(R,r,38,r>.003?8:4),m,0,y,ZH,H);                  // along = turned round the handle, second number = metres towards you
  // head: one turned block, slim at the waist, fat at both ends, burnt lines and a brass hoop on each side
  const half=[[.0715,0],[.072,.018],[.0735,.03],[.077,.0385],[.0815,.0425],[.0825,.0475],[.0835,.052],[.0875,.0555],[.0895,.062],[.09,.072],[.0885,.0765],[.0868,.078],[.0885,.0795],[.09,.084],[.09,.106],[.0885,.112],[.084,.116]];
  s.add(mesh(lathe([[0,-.116],...half.map(p=>[p[0],-p[1]]).reverse(),...half.slice(1,-4),[.0895,.086],[.086,.099],[.077,.111],[.062,.1195],[.034,.1245],[0,.126]],36),wood,0,0,ZH));
  for(const y of[-1,1])s.add(hoop(.0815,.0062,y*.047,brass),hoop(.0868,.0016,y*.078,burnt),hoop(.0732,.0014,y*.027,burnt));
  // the brass socket the handle goes into, with a collar
  s.add(along([[.05,-.268],[.049,-.262],[.043,-.257],[.036,-.25],[.031,-.24],[.0295,-.228],[.0325,-.2245],[.0335,-.22],[.0325,-.2155],[.027,-.213]],brass));
  // handle: turned like a chair leg, a ball at the end
  s.add(along([[0,.178],[.012,.177],[.0215,.171],[.0275,.16],[.0285,.15],[.026,.139],[.0195,.131],[.0145,.127],[.0145,.123],[.0205,.12],[.0225,.115],[.0205,.11],[.0165,.106],[.018,.09],[.0215,.06],[.0238,.025],[.0238,-.01],[.0218,-.045],[.0185,-.072],[.0175,-.08],[.0215,-.0835],[.024,-.089],[.0215,-.0945],[.018,-.098],[.0205,-.102],[.0265,-.113],[.0285,-.127],[.0265,-.143],[.0205,-.16],[.0175,-.17],[.0175,-.176],[.0225,-.18],[.0235,-.186],[.021,-.192],[.0195,-.2],[.021,-.225]],wood,22));
  s.add(mesh(ring3(.0185,.0042,22),brass,0,0,.125),mesh(ring3(.0202,.0034,22),brass,0,0,-.0775),mesh(ring3(.0202,.0034,22),brass,0,0,-.173),mesh(ball(.0075,12),brass,0,0,.178,0,0,0,[1,1,.6]));for(const [r,z]of[[.0283,.15],[.0283,-.127],[.0225,.06],[.0225,-.045]])s.add(mesh(ring3(r,.0012,20,4),burnt,0,0,z));
  all.add(bake(s));
  // three brass studs on each cheek, each in a dark dish: they fill with light as you heave
  const studs=[0,1,2].map(()=>new THREE.Group()),dish=new THREE.Group();
  for(const x of[-1,1])for(let i=0;i<3;i++){const a=(i-1)*.62,o=new THREE.Group(),q=new THREE.Group();for(const e of[o,q]){e.position.set(x*Math.cos(a)*.0705,0,ZH+Math.sin(a)*.0705);e.rotation.y=x>0?H-a:-H+a}o.add(mesh(ball(.0128,14),brass,0,0,.003,0,0,0,[1,1,.62]));q.add(mesh(ring3(.0148,.0034,16,6),brass,0,0,.0015),mesh(cyl(.0145,.0145,.004,14),burnt,0,0,.001,H));studs[i].add(o);dish.add(q)}
  all.add(bake(dish));const heat=studs.map(a=>{const b=bake(a).children[0],m=b.material=brass.clone();m.emissive=new THREE.Color(0xff8a1e);m.emissiveIntensity=0;all.add(b);return m});
  // the striking plate: a brass dish on a plunger with green felt under it
  const plate=new THREE.Group(),p=new THREE.Group();p.add(mesh(lathe([[.079,-.143],[.0865,-.1425],[.0915,-.139],[.093,-.133],[.0915,-.127],[.0865,-.1235],[.06,-.1225],[0,-.1225]],38),brass,0,0,ZH),mesh(cyl(.045,.045,.04,24),brass,0,-.108,ZH),
   mesh(lathe([[0,-.1515],[.04,-.1512],[.072,-.1495],[.0785,-.146],[.0795,-.14]],34),felt,0,0,ZH));plate.add(bake(p));plate.position.y=-OUT;all.add(plate);
  // the wig: crown, two rows of five curls on hinges at each side, a black bow with two ringlets at the back
  const wig=new THREE.Group(),cap=new THREE.Group();wig.position.set(0,WY,ZH);cap.add(mesh(crown(k),hair),mesh(lining(k),hair));
  const loop=new THREE.Shape();loop.moveTo(0,0);loop.bezierCurveTo(.008,.02,.036,.022,.037,.004);loop.bezierCurveTo(.038,-.014,.012,-.014,0,0);const end=[[0,0],[.011,-.036],[.017,-.031],[.024,-.034],[.008,.001]];
  for(const x of[-1,1]){const o=new THREE.Group();o.position.set(0,-.021,.107);o.scale.x=x;o.add(mesh(extrude(loop,.006,.003,2),black,.002,0,0,0,-.3,.12),mesh(extrude(end,.003,.0014,1),black,0,-.004,.002,0,0,.25));cap.add(o)}cap.add(mesh(ball(.0095,14),black,0,-.0205,.111,0,0,0,[1,1.1,.7]));
  wig.add(bake(cap));const flaps=[-1,1].map(x=>{const f=new THREE.Group(),o=new THREE.Group();f.position.set(x*.082,.012,0);
   for(let r=0;r<2;r++)for(let i=0;i<5;i++){const a=(37+i*28+r*4)*Math.PI/180,R=.0985-r*.004,m=mesh(curl(k,.0188,.0242),hair,x*Math.sin(a)*R-f.position.x,-.006-r*.0335-f.position.y,-Math.cos(a)*R);m.rotation.set(0,x*(H-a)+(x>0?H:-H)+(x>0?-H:H),0);m.rotation.y=-x*(a);o.add(m)}
   f.add(bake(o));wig.add(f);return f});
  const tails=[[.125,.0165],[.112,.0155]].map(([L,r],i)=>{const m=mesh(ringlet(k,L,r),hair,(i?1:-1)*.017,-.03,.112);wig.add(m);return{m,L,r:new V(0,-1,0),w:new V()}});all.add(wig);
  // powder: a ring of soft balls that puffs out from under the wig when it lands
  const dust=new THREE.InstancedMesh(new THREE.SphereGeometry(.016,7,5),mat(0xfffaf0,{rough:1,opacity:.5}),PUFFS);dust.castShadow=false;dust.frustumCulled=false;dust.visible=false;dust.position.set(0,WY-.02,ZH);all.add(dust);
  g.userData.muzzle=new V(0,-.1,ZH);g.userData.sight=new V(0,.17,0);
  g.userData.fx={all,wig,flaps,tails,heat,plate,dust,last:-1,was:0,arm:-1,fall:false,charge:0,flash:0,hot:0,ram:0,ramV:0,ready:0,y:0,act:0,at:0,rest:0,next:7,slip:0,side:1,mine:false,puff:9,wy:0,wr:0,fl:0,flV:0,flA:0,p:new V(),o:new V(),pv:new V(),v0:new V(),a:new V(),d:new V(),dn:new V(0,-1,0),q:new THREE.Quaternion(),m4:new THREE.Matrix4()};return g},
 anim(g,s,dt){const f=g.userData.fx;if(!f?.heat)return;const first=f.last<0,gap=s.t-f.last,fresh=first||gap>.35||gap<0;f.last=s.t;dt=Math.min(dt||.016,.05);
  g.updateWorldMatrix(true,false);const e=g.matrixWorld.elements,y=-e[9]/Math.hypot(e[8],e[9],e[10]),vy=fresh?0:(y-f.y)/dt;f.y=y;                       // y = how high the head points
  if(fresh){f.ready=0;f.arm=-1;f.charge=f.rest=f.slip=f.wy=f.wr=f.fl=f.flV=0;f.act=0;f.puff=9;f.mine=false;for(let o=g;o;o=o.parent)if(o.name==='viewmodel')f.mine=true;if(s.fire>.5){f.flash=1;f.ram=1}else if(!first){go(f,1);f.wy=DRAW.y[0][1];f.wr=DRAW.r[0][1]}}
  else if(s.fire>f.was+.2){f.arm=0;f.fall=false;f.act=0;f.rest=0}f.was=s.fire;f.ready=Math.min(1.6,f.ready+dt*3.2);
  // heave: the studs fill up. Landing = the head was falling fast and has just stopped, whatever the swing speed is
  if(f.arm>=0){f.arm+=dt;f.charge=Math.min(1,f.charge+dt*5.5);if(vy<-4)f.fall=true;if(f.fall&&vy>-1.5||f.arm>.75){if(f.fall){f.flash=1;f.hot=Math.min(1,f.hot+.34);f.ramV=26;go(f,2);f.side=-f.side;f.slip=Math.min(1,f.slip+.55);f.flV+=9}f.arm=-1;f.charge=0}}
  else f.charge=Math.max(0,f.charge-dt*4);
  f.flash*=Math.exp(-dt*6.5);f.hot=Math.max(0,f.hot-dt*.22);
  f.ramV+=(-f.ram*420-f.ramV*15)*dt;f.ram+=f.ramV*dt;if(f.ram>1){f.ram=1;f.ramV*=-.25}f.plate.position.y=-OUT*(1-Math.max(-.35,f.ram));   // rammed in, springs out, overshoots
  for(let i=0;i<3;i++){const run=Math.max(0,1-Math.abs(f.ready*3-.6-i)*1.1);f.heat[i].emissiveIntensity=sm(i*.3,i*.3+.3,f.charge)*1.8+f.flash*3+f.hot*(.35+.1*Math.sin(s.t*5+i*1.7))+run*1.1}
  // the wig. After a blow it sits crooked until the gavel has a moment; left alone it slips by itself
  if(f.arm<0){f.rest+=dt;if(!f.act&&f.slip>.05&&f.rest>1.15)go(f,4);else if(!f.act&&f.rest>f.next){f.rest=0;f.next=rnd(8,13);f.side=-f.side;go(f,3)}}
  let Y=0,R=f.slip*.42,lean=0,dip=0;const P=ACTS[f.act];
  if(P){const t0=f.at,t=f.at+=dt;if(P.y)Y=track(t,P.y);if(P.b)lean=track(t,P.b);if(P.d)dip=track(t,P.d);if(f.act===1)R=track(t,P.r);else if(f.act===3)R=track(t,P.r);else if(f.act===4)R=f.slip*.42*track(t,P.r);
   if(t0<P.hit&&t>=P.hit){f.puff=0;f.flV+=f.act===2?8:11;if(f.act!==2&&f.mine)playFn(pat,{vol:.34,life:.6})}
   if(t>=P.T){const n=f.act;f.act=0;f.rest=0;if(n===3){f.slip=1.33;f.rest=9}else if(n===4)f.slip=0}}
  if(f.arm>=0&&vy<-3)Y+=Math.min(.05,(-vy-3)*.006);                                                                          // hold on to your hat
  const w0=f.wy,q=1-Math.exp(-dt*(f.act?70:34));f.wy+=(Y-f.wy)*q;f.wr+=(R*f.side-f.wr)*(1-Math.exp(-dt*(f.act?60:20)));const wv=(f.wy-w0)/dt;
  f.wig.position.set(-.03*f.wr,WY+f.wy+.012*Math.abs(f.wr),ZH);f.wig.rotation.set(-.35*f.wy*4,0,f.wr);const sq=f.puff<.2?.16*Math.sin(Math.PI*f.puff/.2):0;f.wig.scale.set(1+sq*.45,1-sq,1+sq*.45);
  f.all.rotation.set(0,0,lean*f.side);f.all.position.y=dip;
  // its curls are hinged like ears: up when it falls, down when it flies
  f.p.set(0,WY,ZH).applyMatrix4(g.matrixWorld);if(fresh||f.p.distanceToSquared(f.o)>4){f.o.copy(f.p);f.v0.set(0,0,0);for(const t of f.tails){t.r.set(0,-1,0);t.w.set(0,0,0)}}
  f.pv.subVectors(f.p,f.o).divideScalar(dt);f.o.copy(f.p);f.a.subVectors(f.pv,f.v0).divideScalar(dt).clampLength(0,60);f.v0.copy(f.pv);
  const L=Math.hypot(e[4],e[5],e[6])||1,up=(f.a.x*e[4]+f.a.y*e[5]+f.a.z*e[6])/L;f.flV+=(-f.fl*190-f.flV*9-wv*42-up*1.1)*dt;f.fl+=f.flV*dt;if(f.fl<-.06){f.fl=-.06;f.flV*=-.35}if(f.fl>1){f.fl=1;f.flV=0}
  f.flaps[0].rotation.z=-f.fl;f.flaps[1].rotation.z=f.fl;
  // powder
  const D=f.dust;D.visible=f.puff<.42;if(D.visible){const u=f.puff/.42,o=1-(1-u)**3,z=Math.sin(Math.PI*Math.min(1,u*.86+.14))*1.05;for(let i=0;i<PUFFS;i++){const a=i*TAU/PUFFS+.3*(i%2),r=.112+o*(.026+.017*(i*7%5)),b=z*(.55+.23*(i*5%4));f.m4.makeScale(b,b,b);f.m4.setPosition(Math.sin(a)*r,-.05+o*(.003+.011*(i*3%5)),Math.cos(a)*r);D.setMatrixAt(i,f.m4)}D.instanceMatrix.needsUpdate=true}f.puff=Math.min(9,f.puff+dt);
  // the two ringlets: pendulums in world space, so turning, jumping and slamming throw them about; they never hang into the wood
  f.wig.getWorldQuaternion(f.q).invert();
  for(let i=0;i<2;i++){const t=f.tails[i];t.w.addScaledVector(f.a,-dt*(.42/t.L));t.w.y-=9.8*dt*(.85/t.L);t.w.multiplyScalar(Math.exp(-dt*(3.6+i)));t.w.addScaledVector(t.r,-t.w.dot(t.r)).clampLength(0,15);
   t.r.addScaledVector(t.w,dt).normalize();f.d.copy(t.r).applyQuaternion(f.q);f.d.x+=(i?1:-1)*.16;f.d.z=Math.max(f.d.z,.05);t.m.quaternion.setFromUnitVectors(f.dn,f.d.normalize())}},
 fire(v){v.noise({f:240,f2:900,q:1.1,t:.36,g:.5,a:.2}).tone({type:'sawtooth',f:58,f2:104,t:.32,g:.3,a:.16,lp:420,drive:.3}).noise({f:620,f2:190,q:5,t:.12,g:.24,a:.02})          // the heave: air, weight, creaking wood
   .noise({f:700,f2:2300,q:1.4,t:.16,g:.4,delay:.17,a:.1}).tone({type:'triangle',f:210,f2:96,t:.15,g:.2,delay:.18,a:.06})}};
