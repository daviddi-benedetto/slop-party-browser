// Flying Saucers: grandmother's best tea set, thrown one saucer at a time. A teapot on a pistol grip; its long spout carries a gold stick, and one big
// saucer spins on it like a circus plate. Five small ones stand in a toast rack: the next hops onto the stick after every shot (the ammo counter).
import {toCreasedNormals} from '../../vendor/addons/BufferGeometryUtils.js';
import {bus} from '../util.js';import {playFn} from '../audio.js';import {act,part,track,hump,rattle,ring,bringIn,seg,EASE} from '../game/reload.js';
const TAU=Math.PI*2,H=Math.PI/2,N=5,DY=.128,DZ=-.392,DR=.15,BR=.06,SM=BR/DR,LY=.1255,LZ=.012;                                  // loaded saucer: height, place, radius; spares: how many, radius; lid: height, place
const SX=i=>(i-(N-1)/2)*.0185,SY=.142,SZ=-.15,SRY=.34,SRZ=1.3;                                                              // where spare i stands, and how it leans
const c01=x=>Math.min(1,Math.max(0,x)),pop=x=>(x=c01(x),1+2.7*(x-1)**3+1.7*(x-1)**2);
// ---- the painting: one sheet for all the china. Saucer from above (round), belly (strip), spout (strip), and plain patches. A second sheet says where the paint is real gold.
const A=1024,DC=320,DP=312,FLAT={white:[700,540],gold:[800,540],coral:[900,540],tea:[980,540]};
let CHINA=null;
function rose(g,x,y,r,a=0,leaves=3){g.save();g.translate(x,y);g.rotate(a);
 for(let i=0;i<leaves;i++){g.save();g.rotate(i/leaves*TAU+.5);g.fillStyle=i%2?'#7f9f63':'#93b276';g.beginPath();g.moveTo(r*.7,0);g.quadraticCurveTo(r*1.25,-r*.52,r*1.85,0);g.quadraticCurveTo(r*1.25,r*.52,r*.7,0);g.fill();g.strokeStyle='#5f7f49';g.lineWidth=r*.06;g.beginPath();g.moveTo(r*.8,0);g.lineTo(r*1.7,0);g.stroke();g.restore()}
 const petal=(d,q,n,o,f,e)=>{for(let i=0;i<n;i++){const t=i/n*TAU+o,X=Math.cos(t)*d*r,Y=Math.sin(t)*d*r;g.fillStyle=e;g.beginPath();g.arc(X,Y,q*r,0,TAU);g.fill();g.fillStyle=f;g.beginPath();g.arc(X-Math.cos(t)*r*.05,Y-Math.sin(t)*r*.05,q*r*.9,0,TAU);g.fill()}};
 petal(.52,.5,5,.2,'#ef5a4e','#b9352d');petal(.3,.42,4,.8,'#f6796b','#c9443a');petal(.13,.3,3,.3,'#ff9d8c','#d9564a');
 g.strokeStyle='#b9352d';g.lineWidth=r*.09;g.lineCap='round';g.beginPath();for(let i=0;i<=22;i++){const t=i/22*TAU*1.4,q=r*(.03+.2*i/22);g.lineTo(Math.cos(t)*q,Math.sin(t)*q)}g.stroke();g.restore()}
const bud=(g,x,y,r,a)=>{g.save();g.translate(x,y);g.rotate(a);g.strokeStyle='#7f9f63';g.lineWidth=r*.3;g.lineCap='round';g.beginPath();g.moveTo(-r*2.6,r*.6);g.quadraticCurveTo(-r*1.4,-r*.4,0,0);g.stroke();g.fillStyle='#93b276';g.beginPath();g.ellipse(-r*1.5,r*.5,r*.8,r*.35,.5,0,TAU);g.fill();g.fillStyle='#ef5a4e';g.beginPath();g.arc(0,0,r,0,TAU);g.fill();g.fillStyle='#ff9d8c';g.beginPath();g.arc(-r*.2,-r*.2,r*.5,0,TAU);g.fill();g.restore()};
function flowers(g){g.fillStyle='#e6dccc';g.fillRect(0,0,A,A);const at=(r,a)=>[DC+Math.cos(a)*r*DP,DC+Math.sin(a)*r*DP],hoop=(r,w,c)=>{g.strokeStyle=c;g.lineWidth=w*DP;g.beginPath();g.arc(DC,DC,r*DP,0,TAU);g.stroke()};
 hoop(.885,.085,'#ef5a4e');for(let i=0;i<40;i++){const p=at(.842,i/40*TAU);g.fillStyle='#e6dccc';g.beginPath();g.arc(p[0],p[1],DP*.026,0,TAU);g.fill()}                             // coral lace edge
 for(let i=0;i<5;i++){const a=i/5*TAU;rose(g,...at(.6,a),DP*.165,a+1,3);bud(g,...at(.54,a+.55),DP*.036,a+2.1);bud(g,...at(.72,a+.7),DP*.034,a-1)}rose(g,DC,DC,DP*.2,0,5);
 // belly: big roses where they are seen, small ones between. u 0 = the handle, .5 = the spout; the sheet closes on itself
 const Y=v=>1018-v*364;g.fillStyle='#ef5a4e';g.fillRect(0,Y(.9),A,20);g.fillRect(0,Y(.1),A,16);
 for(const [u,v,r,a]of[[.86,.6,56,.3],[.76,.42,40,1.4],[.94,.36,34,2],[.66,.62,44,2.2],[.14,.6,56,.8],[.24,.42,40,1.1],[.06,.36,34,.2],[.34,.62,44,2.6]])rose(g,u*A,Y(v),r,a,4);
 for(const [u,v,a]of[[.8,.72,.4],[.705,.36,2.6],[.905,.76,2],[.2,.72,2.6],[.295,.36,.4],[.095,.76,1],[.6,.38,.4],[.4,.38,2.6],[.98,.6,2.4],[.02,.62,.6]])bud(g,u*A,Y(v),11,a);
 // the glaze: the pot never turns in your hand, so the window it mirrors may be painted on, left and right of the handle; and it grows a little darker towards its foot
 {const q=g.createLinearGradient(0,Y(.5),0,Y(.1));q.addColorStop(0,'rgba(120,84,70,0)');q.addColorStop(1,'rgba(120,84,70,.3)');g.fillStyle=q;g.fillRect(0,Y(.5),A,Y(.12)-Y(.5));const w=g.createLinearGradient(0,Y(.84),0,Y(.5));w.addColorStop(0,'rgba(255,255,255,1)');w.addColorStop(.45,'rgba(255,255,255,.72)');w.addColorStop(1,'rgba(255,255,255,.05)');g.fillStyle=w;g.shadowColor='#fff';g.shadowBlur=7;
  for(const m of[0,1])for(const [u,W,v0,v1]of[[.8,.034,.55,.835],[.843,.013,.6,.825]]){const X=x=>(m?1-x:x)*A,c=(v0+v1)/2;g.beginPath();g.moveTo(X(u),Y(v1-.03));g.quadraticCurveTo(X(u+W*.4),Y(v1+.012),X(u+W),Y(v1-.012));g.quadraticCurveTo(X(u+W*.72),Y(c),X(u+W*.8),Y(v0+.02));g.quadraticCurveTo(X(u+W*.4),Y(v0-.012),X(u+W*.05),Y(v0+.012));g.quadraticCurveTo(X(u-W*.22),Y(c),X(u),Y(v1-.03));g.fill()}g.shadowBlur=0}
 g.save();g.translate(834,0);g.scale(1.6,1);for(const [x,y,r,a]of[[0,90,24,.4],[-62,190,20,1],[62,190,20,2],[0,270,18,.2]])rose(g,x,y,r,a,3);for(const [x,y,a]of[[-40,130,1],[40,130,2.2],[0,335,1.5],[-90,90,1],[90,90,2]])bud(g,x,y,7,a);g.restore();
 for(const [n,c]of[['white','#e6dccc'],['coral','#ef5a4e'],['tea','#8a4312']]){g.fillStyle=c;g.fillRect(FLAT[n][0]-40,FLAT[n][1]-60,80,120)}}
/** Everything that is gold, in one colour: once on the painting, once on the sheet that tells metal from glaze. */
function gilt(g,c){g.fillStyle=g.strokeStyle=c;const hoop=(r,w)=>{g.lineWidth=w*DP;g.beginPath();g.arc(DC,DC,r*DP,0,TAU);g.stroke()};hoop(.972,.075);hoop(.79,.014);hoop(.405,.022);
 const Y=v=>1018-v*364;for(const [v,h]of[[.985,16],[.86,7],[.05,9],[.135,5]])g.fillRect(0,Y(v)-h/2,A,h);
 g.lineWidth=4;for(let i=0;i<32;i++){const x=(i+.5)/32*A;g.beginPath();g.arc(x,Y(.86)+5,15,0,Math.PI);g.stroke();g.beginPath();g.arc(x,Y(.86)+27,3.4,0,TAU);g.fill()}
 for(const y of[14,22,392])g.fillRect(652,y,372,y===22?3:9);g.fillRect(FLAT.gold[0]-50,FLAT.gold[1]-60,100,120)}
function china(k){if(CHINA)return CHINA;const {THREE}=k,m=CHINA=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:1,metalness:1,ior:2.05,clearcoat:1,clearcoatRoughness:.13});
 m.map=k.canvasTex(A,A,g=>{flowers(g);gilt(g,'#f0b445')});m.metalnessMap=m.roughnessMap=k.canvasTex(512,512,g=>{g.fillStyle='rgb(0,13,0)';g.fillRect(0,0,512,512);g.scale(.5,.5);gilt(g,'rgb(0,62,235)')},{linear:true});return m}
// ---- shapes
/** Paint a whole piece in one plain colour of the sheet. */
const plain=(g,n)=>{const u=g.attributes.uv,[x,y]=FLAT[n];for(let i=0;i<u.count;i++)u.setXY(i,x/A,1-y/A);return g};
/** Seen from above: the saucer's painting, whatever the size. */
const above=(g,R)=>{const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,(DC+p.getX(i)/R*DP)/A,1-(DC+p.getZ(i)/R*DP)/A);return g};
/** A turned shape whose strip of painting runs once round and from its first point to its last, by length. */
function strip(k,p,n,y0,y1){const g=k.lathe(p,n),u=g.attributes.uv,L=[0];for(let i=1;i<p.length;i++)L.push(L[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));for(let i=0;i<u.count;i++)u.setY(i,1-(y0+(y1-y0)*L[i%p.length]/L.at(-1))/A);return g}
/** The saucer, lying flat: a shallow dish with a soft wavy rim, a well for the cup and a foot. */
function saucer(k,R=DR,n=60){const q=R/.15,wave=g=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z)/R,w=(1-2*(1-Math.abs(Math.sin(Math.atan2(z,x)*5+n*0)))**1.7)*c01((r-.5)/.5)**2;p.setXYZ(i,x*(1+.022*w),p.getY(i)+.0014*q*w,z*(1+.022*w))}return g},s=a=>a.map(p=>[p[0]*q,p[1]*q]);
 const top=wave(above(k.lathe(s([[.1494,.0268],[.1502,.0292],[.1488,.0308],[.1455,.0298],[.132,.0235],[.112,.0162],[.09,.0105],[.066,.0068],[.0605,.0078],[.0565,.0066],[.052,.0042],[.028,.0034],[0,.0034]]).reverse(),n),R));
 const low=wave(plain(k.lathe(s([[0,-.001],[.044,-.001],[.047,-.006],[.0525,-.006],[.0555,-.0005],[.09,.0055],[.13,.0185],[.1496,.0272]]),n),'white'));
 return k.bake(k.group(k.mesh(toCreasedNormals(flip(k,top),.9),china(k)),k.mesh(toCreasedNormals(low,.9),china(k)),k.mesh(plain(new k.THREE.TorusGeometry(.0498*q,.0032*q,6,n>>1).rotateX(H),'gold'),china(k),0,-.0058*q)))}
/** A lathe drawn from the middle outwards looks inside out: turn its triangles. */
function flip(k,g){const i=g.index.array;for(let j=0;j<i.length;j+=3){const t=i[j];i[j]=i[j+1];i[j+1]=t}g.computeVertexNormals();return g}
/** A pipe that changes its thickness: P = [[y,z,radius],…] in the middle plane, painted with the spout's strip. */
function pipe(k,P,n=30,m=16,tint){const {THREE}=k,c=new THREE.CatmullRomCurve3(P.map(p=>new THREE.Vector3(p[2]*0,p[0],p[1]))),g=new THREE.TubeGeometry(c,n,1,m),p=g.attributes.position,u=g.attributes.uv,v=new THREE.Vector3();
 for(let i=0;i<=n;i++){const t=i/n;c.getPointAt(t,v);const f=c.getUtoTmapping(t)*(P.length-1),a=Math.min(P.length-2,f|0),e=f-a,r=P[a][2]+(P[a+1][2]-P[a][2])*(e*e*(3-2*e));for(let j=0;j<=m;j++){const q=i*(m+1)+j;p.setXYZ(q,v.x+(p.getX(q)-v.x)*r,v.y+(p.getY(q)-v.y)*r,v.z+(p.getZ(q)-v.z)*r);u.setXY(q,(652+364*j/m)/A,1-(396-388*t)/A)}}
 g.computeVertexNormals();return tint?plain(g,tint):g}
let O=null;const SAG=.105,LK=9;                                                                                            // the lid's chain: its length and links
/** Hang the chain from the handle to the lid's knob, wherever the lid is: slack it sags to the player's side, pulled tight it is a straight line. */
function hang(u){const l=u.lid,c=u.chain,k=O.k;k.set(0,.026,0).applyEuler(l.rotation).add(l.position);const b=O.b,dx=b.x-k.x,dy=b.y-k.y,dz=b.z-k.z,d=Math.hypot(dx,dy,dz),sag=Math.sqrt(Math.max(0,SAG*SAG-d*d))*.5;
 for(let i=0;i<LK;i++){const t=(i+.5)/LK,s=4*t*(1-t)*sag,e=4*(1-2*t)*sag;O.o.position.set(k.x+dx*t-s*.42,k.y+dy*t-s*.8,k.z+dz*t+s*.25);O.t.set(O.o.position.x+dx-e*.42,O.o.position.y+dy-e*.8,O.o.position.z+dz+e*.25);O.o.up.set(1,0,0);O.o.lookAt(O.t);O.o.rotateZ(i%2*H);O.o.updateMatrix();c.setMatrixAt(i,O.o.matrix)}c.instanceMatrix.needsUpdate=true}
// ---- the reload: a kettle that is started like a lawn mower. The lid is yanked twice, it boils over, five saucers jump out of the pot into the rack, and the last one is caught like a circus plate
const MOVE={x:[[0,0],[.06,.005],[.1,-.05,'out'],[.17,-.02],[.22,-.085,'out'],[.32,-.015],[.6,0],[.72,.02],[.78,.06],[.84,.005],[.9,.03],[1,0,'in']],y:[[0,0],[.06,-.02],[.11,.085,'snap'],[.17,.05,'in'],[.22,.115,'snap'],[.32,.1],[.6,.085],[.66,.12,'out'],[.715,.05,'hard'],[.88,.075],[.92,.1,'out'],[1,0,'hard']],z:[[0,0],[.11,.05,'snap'],[.17,-.02],[.22,.06,'snap'],[.34,-.05],[.8,-.06],[1,0]],
  rx:[[0,0],[.06,-.08],[.11,.2,'snap'],[.17,.06,'in'],[.22,.3,'snap'],[.33,.32],[.6,.36],[.655,.5,'out'],[.715,.12,'hard'],[.86,.22],[.92,.34,'out'],[1,0,'hard']],ry:[[0,0],[.12,.12],[.26,.34,'back'],[.62,.36],[.8,.26],[1,0]],rz:[[0,0],[.11,-.12,'out'],[.17,.06],[.22,-.2,'out'],[.32,.16],[.6,.12],[.715,-.05],[.77,.2],[.83,-.15],[.89,.07],[1,0,'in']]},
 LID={y:[[0,0],[.075,0],[.105,.06,'snap'],[.165,0,'hard'],[.195,0],[.225,.092,'snap'],[.29,.062],[.58,.066],[.615,.085,'out'],[.665,0,'hard']],z:[[0,0],[.075,0],[.105,.02,'snap'],[.165,0],[.195,0],[.23,.03,'snap'],[.32,.052],[.6,.052],[.665,0,'in']],x:[[0,0],[.195,0],[.235,-.05,'snap'],[.32,-.03],[.6,-.03],[.665,0]],rx:[[0,0],[.075,0],[.11,.35,'snap'],[.165,0,'in'],[.195,0],[.24,1,'back'],[.6,.9],[.665,0,'in']],rz:[[0,0],[.195,0],[.26,.35],[.6,.3],[.665,0]]},
 COME=i=>.31+i*.058,HOP=.085,FROM=Array.from({length:N},(_,i)=>[-SX(i),LY-.01-SY,LZ-SZ, -4.2,-SRY,-SRZ, .085]),
 BIG=[0,LY-DY,LZ-DZ, 0,0,0, .2],LEAP=[0,.004,0, 0,0,0, .13],TURN=[[0,-TAU],[.6,-TAU],[.7,.42,'lin'],[.71,.42]],TIP=[[0,0],[.7,0],[.712,.5],[.78,.42],[.86,.2],[.9,0,'in']],GROW=[[0,-.72],[.6,-.72],[.69,0,'out']],
 PUFFED={s:[[0,0],[.12,0],[.21,.09],[.24,-.05,'snap'],[.3,0]]};
let broke=0;const TING=[1,1.122,1.26,1.498,1.682,2];                                                                       // the five notes of the rack and the high one
/** Struck china: a hard tick and three short overtones that do not fit together. f = note, g = loud, t = how long. */
const ding=(v,f,g=.3,t=.16,d=0)=>v.tone({f,t,g,delay:d}).tone({f:f*1.508,t:t*.7,g:g*.45,delay:d}).tone({f:f*2.216,t:t*.45,g:g*.32,delay:d}).noise({f:5200,q:2,t:.008,g:g*1.2,delay:d});
// every wall is a clink one note higher; the last one breaks it
bus.on('bounce',e=>{if(e.def?.id==='FlyingSaucers'&&e.pos)playFn(v=>ding(v,1480*TING[Math.min(5,e.n||1)],.42,.22),{pos:e.pos,vol:.9,life:.5})});
bus.on('impact',e=>{if(e.def?.id!=='FlyingSaucers'||e.melee||!e.pos)return;const n=performance.now();if(n-broke<45)return;broke=n;playFn(v=>ding(v.sample('glass',{g:.75,rate:1.25}).sample('glass',{g:.35,rate:1.7,delay:.05}).thump(.3,210,.06),2350,.2,.08).tone({f:3300,t:.05,g:.09,delay:.09}).tone({f:2700,t:.05,g:.07,delay:.15}),{pos:e.pos,vol:.9,life:.9})});

export default {id:'FlyingSaucers',name:'Flying Saucers',desc:'Saucers that bounce off walls\nand cut through three enemies',tier:2,cls:'heavy',
 auto:false,aim:'zoom',recoil:[2.3,.4],rpm:114,damage:72,head:1.4,pellets:1,mag:6,reload:1.8,equip:.4,spread:.8,knock:1.3,range:120,move:.96,
 proj:{kind:'disc',color:0xfff0dc,speed:56,gravity:0,radius:.13,life:4,bounces:3,pierce:3,trail:{color:0xfff1dc,width:.06,life:.2,solid:true},build:k=>saucer(k,.17,60)},
 hip:[.2,-.265,-.42],hipRot:[.17,.14,.16],adsDist:.42,zoom:.82,kick:2.1,
 build(k){const {C,THREE,mesh,cyl,ball,tube,mat,group,bake}=k,g=new THREE.Group(),st=new THREE.Group(),add=(...m)=>st.add(...m.flat()),M=china(k),rub=mat(C.black,{rough:.8}),
   gold=(q,...a)=>mesh(plain(q,'gold'),M,...a),pot=(q,...a)=>mesh(plain(q,'white'),M,...a),rbox=(w,h,d,r,s=2)=>k.rbox(w,h,d,r,s),tor=(R,r,n=28,a)=>new THREE.TorusGeometry(R,r,8,n,a);
  O||={o:new THREE.Object3D(),k:new THREE.Vector3(),t:new THREE.Vector3(),b:new THREE.Vector3(-.004,.139,.121)};
  // belly: foot, a round body a little flat, neck and a gold lip; tea inside
  const prof=[[.043,-.004],[.048,-.003],[.049,.003],[.05,.007]];for(let i=0;i<=18;i++){const a=(-.92+1.86*i/18);prof.push([.036+.0505*Math.cos(a)**.8,.0625+.0675*Math.sin(a)])}prof.push([.0475,.119],[.0482,.1235],[.0455,.1262],[.0425,.124]);
  add(mesh(toCreasedNormals(strip(k,prof,48,1022,650),1.1),M,0,0,LZ),mesh(plain(k.lathe([[.0425,.124],[.041,.112],[0,.112]],28),'tea'),M,0,0,LZ));
  // the spout: a long swan neck, and at its lip the stick with a gold button
  add(mesh(pipe(k,[[.05,-.045,.04],[.034,-.088,.032],[.02,-.145,.0225],[.017,-.215,.0175],[.026,-.29,.0145],[.052,-.35,.0125],[.079,-.386,.0118],[.09,-.392,.0155]],34,18),M),gold(tor(.0152,.0026,22),0,.0905,-.3925,H-.25));
  add(gold(cyl(.0032,.0044,.052,10),0,DY-.026,DZ),gold(ball(.0085,12),0,DY-.004,DZ,0,0,0,[1,.55,1]));
  // handle: an ear of china with a gold back and a curl for the thumb
  const ear=[[.1,.075,.0095],[.119,.1,.0088],[.123,.128,.0085],[.106,.153,.0088],[.074,.158,.0085],[.043,.142,.008],[.024,.112,.0075],[.02,.075,.009]];
  add(mesh(pipe(k,ear,34,12,'white'),M),mesh(pipe(k,ear.slice(1,7).map(([y,z,r],i)=>{const n=[[1,-.1],[.9,.45],[.45,.9],[-.2,1],[-.7,.75],[-1,.2]][i],L=Math.hypot(...n);return[y+n[0]/L*r*.72,z+n[1]/L*r*.72,.0042]}),30,8,'gold'),M),gold(ball(.0095,14),0,.131,.121),gold(ball(.006,10),0,.0405,.147));
  // grip of black rubber with gold ends, trigger and guard
  const gr=group(mesh(rbox(.05,.122,.06,.022,3),rub,0,-.062,0),gold(rbox(.054,.012,.066,.0055),0,-.126,0),gold(ball(.0095,12),0,-.135,0,0,0,0,[1,.7,1]));for(let i=0;i<5;i++)gr.add(mesh(rbox(.0535,.008,.046,.0036,1),rub,0,-.034-i*.0185,.008));gr.position.set(0,-.01,.02);gr.rotation.x=.26;add(gr);
  add(gold(cyl(.046,.04,.012,34),0,-.009,LZ),gold(tor(.033,.0058,26,Math.PI).rotateY(H),0,-.012,-.058,0,0,Math.PI),mesh(plain(rbox(.013,.038,.012,.0055),'coral'),M,0,-.026,-.05,.25));
  // toast rack: rubber tray on two gold legs, gold hoops between the saucers
  add(mesh(rbox(.112,.011,.07,.005),rub,0,.0775,SZ),gold(rbox(.117,.0045,.075,.002),0,.0705,SZ),gold(cyl(.0042,.0055,.05,10),0,.048,SZ+.022),gold(cyl(.0042,.0055,.05,10),0,.048,SZ-.022));
  for(let i=0;i<=N;i++){const x=(i-N/2)*.0185;add(gold(tor(.031,.0021,18,Math.PI).rotateY(H),x,.098,SZ,0,SRY));for(const s of[-1,1])add(gold(cyl(.0021,.0021,.022,6),x+s*.031*Math.sin(SRY),.088,SZ+s*.031*Math.cos(SRY)))}
  g.add(bake(st));
  // --- moving parts: saucer on the stick with its blur, spares, lid, chain
  const saw=new THREE.Group(),d=saucer(k,DR,60),bm=new THREE.MeshBasicMaterial({color:0xff9a8a,transparent:true,opacity:0,depthWrite:false}),blur=new THREE.Mesh(new THREE.RingGeometry(.066,.122,44,1).rotateX(-H),bm);blur.position.y=.021;saw.position.set(0,DY,DZ);saw.add(d,blur);g.add(saw);
  const one=saucer(k,BR,40),sp=[];for(let i=0;i<N;i++){const b=i?one.clone():one;sp.push(b);g.add(b)}
  const R=.0485,lid=bake(group(mesh(above(toCreasedNormals(flip(k,k.lathe([[0,.0185],[.012,.018],[.026,.0148],[.038,.009],[.046,.0025],[R,-.0008],[.0475,-.0032]],36)),.9),R),M),pot(k.lathe([[0,-.004],[.041,-.0045],[.0475,-.0032]],30)),gold(cyl(.005,.0075,.01,14),0,.021,0),gold(ball(.0115,16),0,.0325,0,0,0,0,[1,.86,1]),gold(ball(.0036,8),0,.0428,0)));lid.position.set(0,LY,LZ);g.add(lid);
  const chain=new THREE.InstancedMesh(plain(tor(.0048,.00135,12).rotateY(H).scale(1,1,1.5),'gold'),M,LK);chain.frustumCulled=false;chain.castShadow=true;g.add(chain);
  Object.assign(g.userData,{muzzle:new THREE.Vector3(0,DY,DZ-.12),sight:new THREE.Vector3(0,.212,0),saw,d,blur,bm,sp,lid,chain,w:4,pf:0,since:9,rat:0});return g},
 anim(g,s,dt){const u=g.userData,f=s.fire||0,D=Math.min(dt||0,.05),re=s.reload??-1,on=re>=0,am=s.ammo??1,l=u.lid;
  if(f>u.pf+.2){u.since=0;u.w=9;u.rat=1}u.pf=f;u.since+=D;u.rat*=Math.exp(-8*D);
  const want=on?(re>.88?40:re>.7?9:3):am<=0?2:4.5+37*Math.max(s.spin||0,f>.02?.6:0);u.w+=(want-u.w)*Math.min(1,D*(want>u.w?9:2.2));u.d.rotation.y+=u.w*D;                       // idles lazily, screams up while you hold fire
  const left=am>0?Math.ceil(am*(N+1)-.01)-1:0,t=on?1:am>0?c01((u.since-.05)/.24):0,fast=c01((u.w-14)/24),slow=1-fast;                                                              // left = spares still standing
  for(let i=0;i<N;i++){const b=u.sp[i];b.visible=i<left;b.position.set(SX(i),SY+u.rat*.004*Math.abs(Math.sin(s.t*48+i*2)),SZ);b.rotation.set(0,SRY,SRZ+u.rat*.09*Math.sin(s.t*60+i*1.7));b.scale.setScalar(1)}
  // the saucer leaves with the shot; the next one hops out of the rack onto the stick, tips, and finds its balance
  const w=u.saw,e=t*t*(3-2*t),q=1-e,i=Math.min(N-1,left),tip=.035*slow+.0045+.3*u.rat*e;w.visible=am>0&&t>0;w.position.set(SX(i)*q,DY+(SY-DY)*q+.085*Math.sin(Math.PI*e),DZ+(SZ-DZ)*q);w.scale.setScalar(SM+(1-SM)*Math.min(1.05,pop(t)));
  w.rotation.set(.2*slow*e+tip*Math.cos(s.t*(4+fast*30)),SRY*q,SRZ*q+tip*Math.sin(s.t*(4+fast*30)));u.bm.opacity=fast*.5;u.blur.visible=fast>.02;
  const h=on?0:Math.max(0,Math.sin(Math.PI*c01(u.since/.15)))*.024+Math.max(0,Math.sin(Math.PI*c01((u.since-.15)/.09)))*.006;l.position.set(0,LY+h+.0006*fast*Math.sin(s.t*90),LZ+h*.4);l.rotation.set(h*13,0,h*4*Math.sin((s.shots||0)*2.4)+.02*fast*Math.sin(s.t*71));hang(u)},                                       // the lid hops with every shot, and chatters when it boils
 beats:[[.08,'tick',.8],[.2,'tick',1.2,'steam','lid'],[.225,'hiss',1.5,'steam','saw'],...Array.from({length:N},(_,i)=>[COME(i)+HOP,'in',.55]),[.605,'pop',.9],[.665,'rack',.8],[.705,'slam',.9],[.765,'shake',.8],[.89,'lift',1.2,'spark','saw'],[1,'home',1.1]],
 reload3d(t,o,u,x){act(o,t,MOVE);act(o,t,PUFFED);const had=x.had>0?Math.ceil(x.had*(N+1)-.01)-1:-1,boil=hump(t,.12,.3);o.x+=.004*boil*Math.sin(x.time*90);o.rz+=.03*boil*Math.sin(x.time*77);
  part(u.lid,t,LID);let jolt=0;
  for(let i=0;i<N;i++){const a=COME(i),b=a+HOP,p=u.sp[i],F=FROM[i];jolt+=hump(t,a-.012,a+.04);if(i<had){p.rotation.z+=.25*ring(t,b,6);continue}bringIn(p,t,a,b,F,'io');if(p.visible){p.scale.multiplyScalar(.35+.65*EASE.out(seg(t,a,a+.05)));p.rotation.z-=.35*ring(t,b,5);p.position.y+=.012*hump(t,b,b+.05)}}      // out of the pot, a somersault, clink
  u.lid.rotation.x+=.3*jolt;u.lid.position.y+=.014*jolt;o.s-=.035*jolt;
  // the big one: leaps, lands on the stick badly, reels like a dropped coin; the gun runs after it and catches it
  const w=u.saw,tip=track(t,TIP),a=(t-.7)*x.T*26*(1+t);bringIn(w,t,.6,.705,had<0?BIG:LEAP,'io');if(w.visible){if(had<0)w.scale.multiplyScalar(Math.max(.05,1+track(t,GROW)));w.rotation.x+=t<.7?track(t,TURN):tip*Math.cos(a);w.rotation.z+=tip*Math.sin(a);w.position.y+=.05*tip+.03*hump(t,.9,.97);w.position.x+=.05*tip*Math.sin(a)}else if(had>=0){w.visible=true;w.position.y+=.02*boil}
  o.s-=.12*hump(t,.69,.75)-.09*hump(t,.88,.95);hang(u)},
 click:{ // the chain runs out and the lid clinks; a kettle finds its voice; china on china, five steps up; a plate that reels, and one clear bell
  tick(v,d,w,n){for(let i=0;i<4;i++)v.noise({f:3600+500*(i%2),q:6,t:.012,g:.22+.05*i,delay:d+i*.014});ding(v,n?1180:980,.26*w,.12,d+.055)},
  hiss(v,d,w){v.noise({type:'highpass',f:3000,f2:6200,t:.5,g:.3,a:.02,delay:d}).tone({f:1250,f2:2350,t:.5,g:.11,a:.09,delay:d,fm:{f:17,d:40}}).tone({f:1262,f2:2790,t:.44,g:.06,a:.12,delay:d+.03}).noise({f:900,f2:420,q:.9,t:.25,g:.2,delay:d})},
  in(v,d,w,n){ding(v,1320*TING[Math.max(0,Math.min(4,n-3))],.4,.2,d);v.thump(.14,330,.04,d)},
  pop(v,d){v.noise({f:900,f2:3400,q:1.2,t:.13,g:.34,a:.03,delay:d}).tone({f:420,f2:1250,t:.09,g:.24,delay:d})},
  rack(v,d){ding(v,740,.34,.09,d);v.noise({f:2100,q:2,t:.02,g:.4,delay:d}).thump(.35,190,.07,d)},
  slam(v,d){ding(v,990,.42,.14,d);v.noise({f:2600,q:1.4,t:.02,g:.4,delay:d}).thump(.5,150,.1,d)},
  shake(v,d){let t=d;for(let i=0;i<6;i++){v.tone({f:1480*(1+.05*(i%2)),t:.05,g:.24-.02*i,delay:t}).noise({f:3000,q:4,t:.01,g:.26,delay:t});t+=.052*.86**i}},
  lift(v,d){ding(v,2640,.34,.42,d);v.noise({f:1400,f2:4800,q:1.3,t:.24,g:.18,a:.05,delay:d})}},
 // "fff-TING": a breath of air, a struck cup, a small thump under it; the lid clacks back down
 fire(v){const r=.97+Math.random()*.06;v.noise({f:1500,f2:5200,q:1.1,t:.1,g:.46,a:.012}).noise({type:'highpass',f:5200,t:.02,g:.4,delay:.03}).thump(1.12,138,.18)
  .tone({f:1850*r,t:.32,g:.4,delay:.03}).tone({f:2790*r,t:.2,g:.2,delay:.03}).tone({f:4100*r,t:.12,g:.11,delay:.03}).tone({type:'triangle',f:620*r,f2:300,t:.07,g:.26,delay:.02}).noise({f:2300,q:3,t:.016,g:.24,delay:.17}).tone({f:1180*r,t:.06,g:.12,delay:.17})}};
