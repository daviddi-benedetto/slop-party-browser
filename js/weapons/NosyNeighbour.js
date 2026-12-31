// Nosy Neighbour: a big-game rifle as a toy. Walnut stock, fluted steel barrel, racing-green scope with amber glass, and a brass bolt that cycles after
// every shot. The bolt sits on the left so its owner can watch it work; the spare rounds in the leather loops are the ammo count.
// It is nosy: little lace curtains hang before both ends of the scope, nearly shut. One twitches now and then; they fly apart when you aim or shoot.
import {G} from '../game/state.js';import {act,track,hump,ring,throwOut,bringIn,seg as part01} from '../game/reload.js';
let walnut=null;
function wood(k){if(walnut)return walnut;let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647;                  // seeded: every Nosy Neighbour is cut from the same tree
 const map=k.canvasTex(512,256,(g,w,h)=>{s=7;g.fillStyle='#96532a';g.fillRect(0,0,w,h);
  for(let i=0;i<9;i++){const y=R()*h,b=g.createLinearGradient(0,y-34,0,y+34),c=i%2?'60,26,10':'205,128,66';b.addColorStop(0,`rgba(${c},0)`);b.addColorStop(.5,`rgba(${c},.38)`);b.addColorStop(1,`rgba(${c},0)`);g.fillStyle=b;g.fillRect(0,y-34,w,68)}
  for(let i=0;i<46;i++){const y=R()*h,a=3+R()*9,p=R()*6;g.strokeStyle=R()<.7?`rgba(58,24,9,${.2+R()*.4})`:`rgba(232,164,96,${.15+R()*.25})`;g.lineWidth=.8+R()*2.6;g.beginPath();for(let x=0;x<=w;x+=16){const v=y+Math.sin(x/w*Math.PI*2+p)*a+Math.sin(x/w*Math.PI*4+p*2)*a*.35;x?g.lineTo(x,v):g.moveTo(x,v)}g.stroke()}},{repeat:[2.6,5.2]});
 walnut=new k.THREE.MeshPhysicalMaterial({map,roughness:.42,clearcoat:.55,clearcoatRoughness:.3});return walnut}
let eye=null;
function eyeglass(k){if(eye)return eye;const map=k.canvasTex(256,256,(g,w)=>{const c=w/2,b=g.createRadialGradient(c,c*1.12,8,c,c,c);b.addColorStop(0,'#ffd36a');b.addColorStop(.42,'#ff9f2a');b.addColorStop(.8,'#a8480c');b.addColorStop(1,'#2c1206');g.fillStyle=b;g.fillRect(0,0,w,w);
  g.strokeStyle='rgba(52,20,6,.9)';g.lineWidth=5;g.beginPath();g.arc(c,c,c*.46,0,7);for(const[x,y]of[[1,0],[-1,0],[0,1],[0,-1]]){g.moveTo(c+x*c*.16,c+y*c*.16);g.lineTo(c+x*c*.74,c+y*c*.74)}g.stroke();g.fillStyle='#d8261c';g.beginPath();g.arc(c,c,7,0,7);g.fill();
  g.strokeStyle='rgba(255,246,220,.85)';g.lineWidth=13;g.lineCap='round';g.beginPath();g.arc(c,c,c*.76,3.5,4.5);g.stroke();g.beginPath();g.arc(c,c,c*.76,4.72,4.82);g.stroke()});
 eye=new k.THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.5,roughness:.08});return eye}
let lace=null;
/** Cream lace: threads, a row of flowers, a border of little arches; the gaps are painted a shade darker, so nothing has to be see-through. */
function laceMat(k){if(lace)return lace;const map=k.canvasTex(256,384,(g,w,h)=>{g.fillStyle='#d9bf98';g.fillRect(0,0,w,h);g.strokeStyle='#fff3da';g.lineWidth=3;
  for(let i=-24;i<24;i++)for(const s of[-1,1]){g.beginPath();g.moveTo(i*21.33,0);g.lineTo(i*21.33+s*h,h);g.stroke()}
  const flower=(x,y,r)=>{g.fillStyle='#fff8e8';for(let i=0;i<6;i++){const a=i/6*Math.PI*2;g.beginPath();g.arc(x+Math.cos(a)*r*.62,y+Math.sin(a)*r*.62,r*.42,0,7);g.fill()}g.fillStyle='#c9a877';g.beginPath();g.arc(x,y,r*.24,0,7);g.fill()};
  g.fillStyle='#fff3da';g.fillRect(0,0,w,46);g.fillRect(0,h-92,w,26);g.fillRect(0,h-30,w,30);for(let x=0;x<=w;x+=128){flower(x,120,38);flower(x+64,196,38);flower(x,268,30)}
  g.fillStyle='#c9a877';for(let x=16;x<w;x+=32){g.beginPath();g.arc(x,h-48,9,0,7);g.fill();g.beginPath();g.arc(x,h-79,4,0,7);g.fill()}},{repeat:[1,1]});
 lace=new k.THREE.MeshStandardMaterial({map,roughness:.85});return lace}
/** One curtain, 1 wide (from its hook at x 0) and 1 long, in folds, with a hem of arches; two skins back to back. */
function curtain(k){const X=30,Y=5,p=[],uv=[],ix=[];for(const b of[0,1])for(let j=0;j<=Y;j++)for(let i=0;i<=X;i++){const x=i/X,y=j/Y,hem=j===Y?.05*Math.abs(Math.sin(x*Math.PI*5)):0,f=.55+.45*y;p.push(x+.02*y*Math.sin(x*37),-y-hem,f*(Math.cos(x*Math.PI*8)+.25*Math.sin(x*21+y*2))+(b?-.12:.12));uv.push(x*1.5,1-y)}
 for(const b of[0,1])for(let j=0;j<Y;j++)for(let i=0;i<X;i++){const a=b*(X+1)*(Y+1)+j*(X+1)+i,c=a+X+1;b?ix.push(a,a+1,c,c,a+1,c+1):ix.push(a,c,a+1,c,c+1,a+1)}
 const g=new k.THREE.BufferGeometry();g.setAttribute('position',new k.THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new k.THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g}
// the two rails: place, half length, how long the curtains hang; 0 = your end, 1 = the end that looks out
const RAILS=[[.0435,.0555,.049,.078],[.0525,-.2865,.062,.1]];
/** Hang the four curtains: a, b = how far the left and the right one are pulled aside, 0..1 (a little more = whipped past); w = how much they still flutter. */
function hang(u,a,b,w,t){const d=u.o;for(let r=0;r<2;r++)for(let s=0;s<2;s++){const R=RAILS[r],o=s?b:a,k=1-.8*o;d.position.set((s?1:-1)*R[2],SY+R[0],R[1]);d.rotation.set(.05*w*Math.sin(t*31+s*2),s?Math.PI:0,(s?-1:1)*(.1*Math.max(0,o-1)-.12*o+.06*w*Math.sin(t*37+s)));d.scale.set(R[2]*.9*Math.max(.12,k),R[3],.0028+.0042*Math.min(1,o));d.updateMatrix();u.lace.setMatrixAt(r*2+s,d.matrix)}u.lace.instanceMatrix.needsUpdate=true}
const seg=(t,a,b)=>Math.min(1,Math.max(0,(t-a)/(b-a))),ease=t=>t*t*(3-2*t);
const CYCLE=.86,SY=.128,BY=.045;                                                                                     // bolt cycle s, scope and bore height
// the reload: a butler. Heels together, bolt open, the spent case shown out. Five fresh rounds file in, the same neat arc each. Bolt home. Then it leans over to have its eye wiped: a breath, two rubs, gleaming. Chin up, at your service.
const FILE=i=>.225+i*.045,LEAD=.095,
 MOVE={x:[[0,0],[.09,.02,'snap'],[.2,.055],[.5,.05],[.575,-.01,'back'],[.825,-.005],[.9,.02],[1,0,'in']],y:[[0,0],[.04,-.035,'out'],[.09,.135,'snap'],[.17,.11],[.5,.1],[.575,.135,'back'],[.825,.14],[.9,.16,'out'],[.94,.16],[1,0,'hard']],
  z:[[0,0],[.09,-.05,'out'],[.5,-.05],[.575,.05,'back'],[.825,.06],[.9,-.04],[1,0]],
  rx:[[0,0],[.04,-.06],[.09,.1,'snap'],[.17,.09],[.22,.03],[.5,.02],[.575,-.1,'back'],[.825,-.06],[.9,.38,'back'],[.94,.37],[1,-.02,'hard']],
  ry:[[0,0],[.09,.12,'snap'],[.17,.14],[.21,.54,'back'],[.5,.5],[.575,-.14,'back'],[.825,-.1],[.9,.16,'back'],[1,0]],rz:[[0,0],[.09,.03],[.17,0],[.21,-.24,'back'],[.5,-.2],[.575,.12,'back'],[.825,.08],[.9,0],[1,0]]},
 LIFT=[[0,0],[.1,0],[.13,1,'back'],[.485,1],[.515,0,'hard'],[1,0]],PULL=[[0,0],[.135,0],[.165,1,'snap'],[.435,1],[.47,0,'hard'],[1,0]],
 WIPEX=[[.58,.32],[.62,-.024,'out'],[.65,.026],[.68,-.026],[.71,.026],[.725,0],[.775,.32,'in']],WIPEY=[[.58,-.1],[.62,.016,'out'],[.635,-.018],[.665,.018],[.695,-.018],[.72,.014],[.775,.26,'in']],CASE=[.2,.3,.02, 2.5,0,-6,.42],DISH=[.05,.13,.02, .5,0,.8,0];
export default {id:'NosyNeighbour',name:'Nosy Neighbour',desc:'One body shot is enough\nbullet flies right through',tier:2,cls:'sniper',
 auto:false,aim:'scope',recoil:[4.4,.5],rpm:60,damage:165,head:2,mag:5,reload:1.7,equip:.42,spread:14,pellets:1,knock:2,range:200,adsSpread:.04,limb:.62,move:.98,falloff:[90,200,.9],
 proj:{kind:'hitscan',color:0xffd98c,pierce:1,radius:.05,length:3,trail:{color:0xffe9bd,width:.05,life:.35}},
 hip:[.17,-.183,-.375],hipRot:[.02,.05,0],adsDist:.17,zoom:.28,kick:2.8,
 build(k){const {THREE,cyl,cylZ,tube,mesh,lathe,extrude,plastic,matte,metal,mat,glow,group,bake}=k,P=Math.PI,g=new THREE.Group(),rbox=(w,h,d,r,s=1)=>k.rbox(w,h,d,r,s),torus=(R,r,n=28)=>new THREE.TorusGeometry(R,r,7,Math.min(n,30)),ball=(r,n=16)=>k.ball(r,n),V=(...a)=>new THREE.Vector3(...a);
  const steel=mat(0x56626f,{rough:.34,metal:.7}),dark=mat(0x23272f,{rough:.55,metal:.12}),brass=mat(0xf0b445,{rough:.24,metal:.88}),green=plastic(0x1c6a50),rubber=dark,leather=matte(0x6b3519),walnutM=wood(k);
  const lz=(p,n=40)=>lathe(p,n).rotateX(-P/2);                                                                       // [[radius, forward],…]: outside goes forward, inside comes back
  const S=new THREE.Group();
  // --- stock: one flowing piece of walnut
  const o=new THREE.Shape();o.moveTo(.385,.03);o.splineThru([[.408,.02],[.41,.002],[.385,-.014],[.28,-.024],[.16,-.03],[.075,-.03]].map(p=>new THREE.Vector2(...p)));
  o.splineThru([[.05,-.036],[.03,-.066],[.006,-.106],[-.012,-.134],[-.043,-.131],[-.045,-.112],[-.03,-.08],[-.043,-.053],[-.085,-.05],[-.19,-.092]].map(p=>new THREE.Vector2(...p)));
  o.lineTo(-.19,.036);o.splineThru([[-.15,.044],[-.1,.043],[-.066,.032],[-.046,.012],[-.02,.006],[.02,.012]].map(p=>new THREE.Vector2(...p)));o.lineTo(.385,.03);
  S.add(mesh(extrude(o.getPoints(4).map(p=>[p.x,p.y]),.034,.014,4).rotateY(P/2),walnutM));
  S.add(mesh(rbox(.056,.014,.05,.006,2),brass,0,-.147,.0285,-.06));
  S.add(mesh(rbox(.066,.14,.012,.005),brass,0,-.026,.199),mesh(rbox(.064,.142,.026,.012,3),rubber,0,-.026,.216));      // brass butt plate, recoil pad
  for(let i=0;i<4;i++)S.add(mesh(rbox(.067,.006,.018,.002),dark,0,-.068+i*.028,.216));
  S.add(mesh(rbox(.07,.05,.085,.02,3),leather,0,.028,.125));for(const s of[-1,1])for(let i=0;i<5;i++)S.add(mesh(ball(.0034,8),brass,s*.0347,.012,.094+i*.0155));                                           // cheek pad, tacked down
  S.add(mesh(cylZ(.0335,.034,.03,28),brass,0,.012,-.395,0,0,0,[.98,.78,1]));                                         // fore-end cap
  // --- receiver, port, plate, trigger
  S.add(mesh(rbox(.066,.066,.205,.02,3),steel,0,.044,-.09),mesh(rbox(.05,.02,.2,.008,2),steel,0,.075,-.09),mesh(cylZ(.0335,.035,.035,32),steel,0,BY,-.2),mesh(torus(.034,.0045,36),brass,0,BY,-.216));
  S.add(mesh(rbox(.012,.026,.07,.006),dark,.029,.056,-.1),mesh(rbox(.068,.004,.17,.0015),dark,0,.021,-.09));
  S.add(mesh(torus(.03,.0055,28),brass,0,-.05,-.062,0,P/2,0,[1,.9,1]),mesh(tube([[0,-.036,-.054],[0,-.052,-.056],[0,-.064,-.066]],.005,10),dark));
  S.add(mesh(cyl(.0165,.0165,.004,28),brass,.0335,.03,-.035,0,0,P/2),mesh(torus(.0095,.0018,24),dark,.0358,.03,-.035,0,P/2),mesh(ball(.0035,10),dark,.0358,.03,-.035));                 // target medallion
  for(const s of[-1,1])for(const z of[-.012,-.175])S.add(mesh(cyl(.0052,.0058,.005,14),brass,s*.0335,.034,z,0,0,P/2),mesh(rbox(.002,.0015,.008,.0005),dark,s*.0362,.034,z,s*.6));
  // --- leather side saddle
  S.add(mesh(rbox(.007,.04,.108,.003),leather,-.0345,.043,-.136));for(let i=0;i<5;i++)S.add(mesh(torus(.0098,.0026,16),leather,-.0435,.04,-.094-i*.0208,P/2,0,0,[1,1,2.6]));
  // --- scope: hollow, so you look into it
  const sc=new THREE.Group();sc.position.set(0,SY,.03);S.add(sc);
  sc.add(mesh(lz([[.0375,.012],[.0385,.018],[.0385,.062],[.036,.07],[.0265,.09],[.026,.1],[.026,.19],[.028,.2],[.0435,.238],[.0455,.248],[.0455,.306],[.044,.311],[.041,.312],[.0385,.308],[.0385,.24],[.021,.19],[.021,.09],[.031,.06],[.031,.012]],40),green),
   mesh(lz([[.031,.014],[.0335,-.004],[.0375,-.008],[.041,-.003],[.0405,.003],[.0385,.006],[.041,.01],[.0405,.016],[.0385,.018]],44),rubber),                                            // eyecup
   mesh(torus(.0387,.0034,44),brass,0,0,-.062),mesh(torus(.0457,.0038,48),brass,0,0,-.25),mesh(torus(.0425,.0032,48),brass,0,0,-.311));
  const lens=mat(0xff9a1e,{rough:.06,metal:.25,glow:.55,emissive:0xff7a00});
  sc.add(mesh(new THREE.CircleGeometry(.0325,40),eyeglass(k),0,0,-.011),mesh(lz([[.039,.3],[.024,.306],[0,.309]],36),lens));
  for(const z of[-.105,-.182])sc.add(mesh(cylZ(.0315,.0315,.02,32),brass,0,0,z),mesh(rbox(.034,.036,.022,.006),brass,0,-.034,z),mesh(cyl(.005,.005,.074,12),steel,0,-.016,z,0,0,P/2));     // clamps
  const knob=(x,y,rz)=>{const a=group(mesh(cyl(.0165,.018,.012,24),green,0,.004,0),mesh(cyl(.0145,.0145,.017,20),brass,0,.018,0),mesh(cyl(.0115,.0135,.004,20),brass,0,.028,0));for(let i=0;i<10;i++){const t=i/10*P*2;a.add(mesh(rbox(.0032,.013,.0032,.001),dark,Math.cos(t)*.0146,.018,Math.sin(t)*.0146,0,-t))}a.position.set(x,y,-.144);a.rotation.z=rz;return a};
  sc.add(knob(0,.024,0),knob(.024,0,-P/2));
  // --- a brass rail with a knob at each end before both ends of the scope, for the curtains
  for(const [y,z,l]of RAILS){S.add(mesh(cyl(.0026,.0026,l*2,8),brass,0,SY+y,z,0,0,P/2));for(const s of[-1,1])S.add(mesh(ball(.0062,10),brass,s*(l+.003),SY+y,z));S.add(mesh(rbox(.012,.008,.016,.003),brass,0,SY+y-.003,z+(z>0?-.007:.007)))}
  // --- folded bipod
  for(const s of[-1,1])S.add(mesh(cylZ(.0085,.0105,.12,14),steel,s*.02,-.018,-.45),mesh(cylZ(.0135,.0135,.034,16),rubber,s*.02,-.018,-.515),mesh(torus(.0125,.0025,18),brass,s*.02,-.018,-.496));S.add(mesh(rbox(.066,.026,.034,.009,2),dark,0,-.018,-.392));
  g.add(bake(S));
  // --- barrel: slams back on every shot
  const B=new THREE.Group(),f=new THREE.Shape(),n=96;for(let i=0;i<n;i++){const a=i/n*P*2,r=.0295-.0068*Math.max(0,Math.cos(a*8))**1.4;f[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}f.closePath();
  B.add(mesh(extrude(f,.26,.002,1),steel,0,BY,-.36),mesh(cylZ(.0315,.0315,.034,32),steel,0,BY,-.498),mesh(torus(.0322,.005,36),brass,0,BY,-.486));
  const fin=(z)=>[[.026,z],[.041,z+.002],[.0455,z+.006],[.0455,z+.015],[.041,z+.019],[.026,z+.021]];
  B.add(mesh(lz([[.026,.505],...fin(.514),...fin(.548),...fin(.582),[.028,.61],[.04,.614],[.0475,.619],[.0495,.626],[.0495,.637],[.045,.643],[.03,.643],[.02,.636],[.02,.58]],32),steel,0,BY),mesh(torus(.0395,.0075,30),brass,0,BY,-.642),mesh(cyl(.0205,.0205,.004,24),dark,0,BY,-.615,P/2));
  const barrel=bake(B);g.add(barrel);
  const hot=mesh(cylZ(.0285,.0285,.1,24),glow(0xff7a22,3),0,BY,-.558);hot.visible=false;g.add(hot);
  // --- bolt: turns up, slides back, slams home. Pivot on the bore line
  const bolt=bake(group(mesh(cylZ(.0165,.0165,.12,24),brass,0,0,-.045),mesh(cylZ(.0225,.019,.026,28),brass,0,0,.026),mesh(ball(.0135,18),dark,0,0,.038),mesh(torus(.0215,.0028,28),dark,0,0,.02),
   mesh(tube([[-.01,0,-.002],[-.036,-.004,0],[-.058,-.016,.006],[-.072,-.03,.01]],.0078,16),brass),mesh(ball(.0195,18),brass,-.079,-.038,.012),mesh(torus(.0185,.0026,26),dark,-.0795,-.0385,.012,.4,.9)));
  bolt.position.set(0,.052,.012);g.add(bolt);
  // --- spare rounds in the loops (drawn 5 to 0), and the one the bolt picks up
  const shell=()=>lathe([[0,-.024],[.0078,-.024],[.0085,-.0225],[.0085,-.0205],[.0074,-.019],[.0076,.008],[.0052,.0135],[.0052,.017],[.0042,.024],[.0018,.03],[0,.031]],12);
  const rounds=new THREE.InstancedMesh(shell(),brass,5);rounds.castShadow=true;g.add(rounds);
  const next=mesh(shell().rotateX(-P/2),brass,.018,.066,-.1);next.visible=false;g.add(next);
  // --- the reload only: a linen napkin held up by its middle, and the gleam on a clean lens
  const nap=new THREE.BoxGeometry(.116,.116,.004,24,24,1),np=nap.attributes.position,nc=new Float32Array(np.count*3),lin=new THREE.Color(0xfff6e6),hem=new THREE.Color(0x1c6a50);
  for(let i=0;i<np.count;i++){const x=np.getX(i),y=np.getY(i),r=Math.hypot(x,y),a=Math.atan2(y,x),q=r/.058,e=Math.max(Math.abs(x),Math.abs(y));(e>.04&&e<.052?hem:lin).toArray(nc,i*3);np.setZ(i,np.getZ(i)+.034*Math.exp(-r*r/.0005)+.0065*Math.min(1,q)*Math.sin(a*6+.6)-.016*q*q)}
  nap.setAttribute('color',new THREE.BufferAttribute(nc,3));nap.computeVertexNormals();const linen=mat(0xffffff,{rough:.8,vc:1});linen.vertexColors=true;
  const cloth=mesh(nap,linen,0,SY,.064);cloth.visible=cloth.receiveShadow=false;const gleam=mesh(extrude(k.star(.034,.0065,4),.002,.001,1),glow(0xfff0b8,2.2),-.02,SY+.02,.05);gleam.visible=gleam.castShadow=false;g.add(cloth,gleam);
  const lc=new THREE.InstancedMesh(curtain(k),laceMat(k),4);lc.castShadow=lc.receiveShadow=true;lc.frustumCulled=false;g.add(lc);
  Object.assign(g.userData,{lace:lc,ca:0,cb:0,va:0,vb:0,muzzle:V(0,BY,-.655),sight:V(0,SY,.03),bolt,barrel,hot,next,rounds,cloth,gleam,o:new THREE.Object3D(),since:9,last:0,gap:9});for(let i=0;i<5;i++)loop(g.userData,i,1);rounds.computeBoundingSphere();hang(g.userData,0,0,0,0);return g},
 anim(g,s,dt){const u=g.userData;if(!u.bolt)return;u.since+=dt;
  if(s.fire>u.last+.2){u.gap=u.since;u.since=0}u.last=s.fire;
  const len=Math.min(CYCLE,Math.max(.25,u.gap*.8)),r=s.reload;const t=r>=0?1:seg(u.since,.2*len,1.05*len);                       // after the shot; in a reload the act works it
  const up=ease(seg(t,0,.2))-ease(seg(t,.8,1)),back=ease(seg(t,.2,.42))-seg(t,.58,.8)**2;
  u.bolt.rotation.z=-1.15*up;u.bolt.position.z=.012+.085*back;u.next.visible=back>.25&&s.ammo>0;u.next.position.y=.05+.016*back;
  u.barrel.position.z=.042*s.fire*s.fire;const h=1-seg(u.since,.05,.8);u.hot.visible=h>.01;u.hot.scale.set(.8+.2*h,.8+.2*h,1);u.hot.position.z=-.558+u.barrel.position.z;
  const n=Math.ceil(s.ammo*5-.01);if(n!==u.n||r>=0){u.n=r>=0?-1:n;for(let i=0;i<5;i++)loop(u,i,i<n?1:0);u.rounds.instanceMatrix.needsUpdate=true}
  let vm=u.vm;if(vm===undefined||(g.parent?.id??0)!==u.par){vm=false;for(let p=g.parent;p;p=p.parent)if(p.name==='viewmodel')vm=true;u.vm=vm;u.par=g.parent?.id??0}
  // the curtains, on springs: wide open while you aim, shoot or reload; else nearly shut, and every few seconds somebody lifts one to look
  {const h=Math.min(dt||0,.03),open=vm&&(G.me?.ads||0)>.05||s.fire>.02||r>=0&&r<.86||u.since<.7,c=s.t*.29,n=Math.floor(c),e=(c-n)*3.45,peek=open?0:e<.16||e>.3&&e<.52?.42:0;
   u.va+=(((open?1:n%3===1?0:peek)-u.ca)*420-u.va*21)*h;u.vb+=(((open?1:n%3===1?peek:n%3===2?peek*.6:0)-u.cb)*420-u.vb*21)*h;u.ca+=u.va*h;u.cb+=u.vb*h;hang(u,u.ca,u.cb,Math.min(1,(Math.abs(u.va)+Math.abs(u.vb))*.12),s.t)}
  const hide=vm&&(G.me?.ads||0)>.8;if(hide!==u.hid){u.hid=hide;g.traverse(o=>{if(o.isMesh)o.layers[hide?'disable':'enable'](0)})}},     // through the scope you see the scope picture, not the gun
 beats:[[.04,'lift',.6],[.09,'heel',.7],[.125,'tick',.8],[.165,'rack',.8],...[0,1,2,3,4].map(i=>[.225+i*.045,'in',.3]),[.47,'rack',1.05],[.515,'tick',1],[.585,'hiss',.5,'steam','sight'],[.625,'wipe',.3],[.68,'wipe',.35],[.785,'gleam',.25],[1,'slam',1.15,'dust']],
 reload3d(t,o,u,x){act(o,t,MOVE);const have=Math.round(x.had*5),up=track(t,LIFT),back=track(t,PULL);
  u.bolt.rotation.z-=1.15*up;u.bolt.position.z+=.085*back;
  if(t<.36){if(u.next.visible=t>.15){u.next.position.y+=.02;throwOut(u.next,t,.15,.34,CASE);u.next.scale.setScalar(1.35)}}else if(t<.47){bringIn(u.next,t,.38,.43,DISH);u.next.position.z-=.05*(1-back)}
  // one after the other, upright, the same neat arc, the same small nod
  for(let i=have;i<5;i++){const c=FILE(i-have),h=part01(t,c-LEAD,c);if(h<1)loop(u,i,h?1:0,1-h,h);else loop(u,i,1);const n=hump(t,c,c+.042);o.y-=.008*n;o.rx-=.035*n}u.rounds.instanceMatrix.needsUpdate=true;
  // the eye: breath, napkin (the head follows every rub), gleam
  if(u.cloth.visible=t>.58&&t<.775){const wx=track(t,WIPEX),wy=track(t,WIPEY),on=t<.725?part01(t,.6,.62):0;u.cloth.position.x+=wx;u.cloth.position.y+=wy;u.cloth.position.z+=.06*hump(t,.58,.62)+.05*part01(t,.725,.775);u.cloth.rotation.set(-wy*3,wx*2,.2-wx*4);o.rz+=wx*2.4*on;o.y+=wy*.5*on;o.x+=wx*.35*on}
  const s=hump(t,.755,.85);u.gleam.visible=s>0;u.gleam.scale.setScalar(Math.max(.001,2.1*s));u.gleam.rotation.z=(t-.755)*9;
  o.z+=.035*hump(t,.15,.2)-.03*hump(t,.465,.51);o.rz+=.12*ring(t,.47,5)+.05*hump(t,.51,.555);o.s+=.09*hump(t,.05,.12)-.1*hump(t,.465,.51)+.07*hump(t,.77,.83)+.08*hump(t,.85,.93)},
 // heels, five rounds like glasses on a tray (rising), squeak, squeak, ting
 click:{heel(v,d){for(const q of[0,.03])v.noise({f:1700,q:2.6,t:.024,g:.5,delay:d+q}).tone({type:'square',f:290,f2:180,t:.03,g:.16,lp:1600,delay:d+q})},
  in(v,d,w,n){const f=1050*1.122**[0,2,4,5,7][Math.min(4,Math.max(0,n-4))];v.tone({type:'triangle',f,f2:f*.985,t:.16,g:.17,delay:d}).tone({f:f*2.76,t:.06,g:.05,delay:d}).noise({f:3300,q:3,t:.016,g:.3,delay:d}).thump(.16,230,.04,d)},
  wipe(v,d,w,n){const f=n&1?1:1.16;v.tone({f:880*f,f2:1560*f,t:.075,g:.13,a:.015,delay:d,fm:{f:58,d:70}}).tone({f:1500*f,f2:930*f,t:.07,g:.11,a:.015,delay:d+.085,fm:{f:58,d:70}}).noise({f:3000,q:1.2,t:.14,g:.1,a:.03,delay:d})},
  gleam(v,d){v.tone({f:2637,t:.4,g:.13,delay:d}).tone({f:3951,t:.3,g:.08,delay:d+.03}).tone({f:5274,t:.22,g:.045,delay:d+.06})},
  rack(v,d,w){v.noise({f:1500,f2:2300,q:1.6,t:.05,g:.2,delay:d}).noise({f:1300,f2:800,q:3,t:.035,g:.6,delay:d+.01}).tone({type:'square',f:520,f2:300,t:.035,g:.16,lp:2600,delay:d+.01}).thump(.3+.2*w,165,.08,d+.01)}},
 fire(v){v.noise({type:'highpass',f:5200,f2:2600,t:.035,g:.75}).noise({type:'bandpass',f:2100,f2:240,q:.6,t:.17,g:.8})                           // the crack
   .tone({type:'sawtooth',f:620,f2:48,t:.2,g:.42,drive:.6,lp:2400}).tone({type:'triangle',f:210,f2:38,t:.3,g:.5}).thump(1.1,105,.34)              // the slug leaving
   .noise({type:'lowpass',f:1500,f2:140,t:.75,g:.34,delay:.05,a:.03}).noise({type:'bandpass',f:900,f2:260,q:.9,t:.4,g:.13,delay:.21,a:.03});       // it rolls off the hills
  bolt(v,.17,.73)}};
/** Four clacks of the bolt: up, back, home, locked. d = when it starts, l = how long it takes. */
function bolt(v,d,l){const c=(t,f,g)=>v.noise({type:'bandpass',f,f2:f*.6,q:3.2,t:.035,g,delay:d+l*t}).tone({type:'square',f:f*.42,f2:f*.25,t:.03,g:g*.22,delay:d+l*t,lp:2600});
 c(.04,2600,.3);v.noise({type:'bandpass',f:1400,f2:2300,q:1.6,t:l*.2,g:.1,delay:d+l*.2,a:.02});c(.42,1500,.42);v.noise({type:'bandpass',f:2300,f2:1300,q:1.6,t:l*.18,g:.1,delay:d+l*.6,a:.02});c(.8,1150,.5);v.thump(.22,160,.07,d+l*.8);c(.98,3000,.3)}

/** Round i in its leather loop: size n (0 = not there); on its way in: k = how far away still, h = 0..1 of the arc. */
function loop(u,i,n,k=0,h=0){const d=u.o;d.position.set(-.0435-.05*k,.041-.24*k*k+.13*4*h*k,-.1772+i*.0208+.02*k);d.rotation.set(0,0,.35*k);d.scale.setScalar(n*(1+.75*Math.min(1,k*2.2)));d.updateMatrix();u.rounds.setMatrixAt(i,d.matrix)}
