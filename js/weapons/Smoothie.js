// Smoothie: a kitchen blender lying on its side, full of berry smoothie, that somebody gave a trigger. You look into its glass jug: a pink whirl climbs to the
// spout, fruit rides round in it, and it gets thinner as the magazine empties. The lid faces the player all game: two buttons, a fat knob and a pink arc that shows what is left.
import {toCreasedNormals} from '../../vendor/addons/BufferGeometryUtils.js';import {act,hump,rattle,ring,seg,EASE} from '../game/reload.js';
const TAU=Math.PI*2,H=Math.PI/2,AY=.064,PINK=0xff5f9c;                                                                       // AY = height of the barrel line above the grip
const c01=x=>Math.max(0,Math.min(1,x)),ez=x=>(x=c01(x),x*x*(3-2*x));
const JUG=[[.0465,-.053],[.0525,-.049],[.0605,-.036],[.0655,-.014],[.066,.01],[.0625,.037],[.0555,.062],[.049,.083],[.0455,.096]];     // the glass: [radius, distance forward]
const jugR=f=>{for(let i=1;i<JUG.length;i++)if(f<=JUG[i][1]){const [a,b]=JUG[i-1],[c,d]=JUG[i];return a+(c-a)*c01((f-b)/(d-b))}return .044};
const LEAN=.17,PA=.86,PR=.0495,PZ=.0615,HOLE=[-Math.sin(PA)*PR,AY+Math.cos(PA)*PR,PZ];                                       // how far the lid leans back; the filler hole: angle left of the top, radius, place
const RIDE=[[.018,2.4,.0056],[-.004,4.5,.0096],[-.03,.4,.0152]];                                                             // strawberry, banana, blueberry: distance forward, angle at the start, how far under the glass
// ---- the paint: one sheet for every solid part (flat colours below, pictures above), a second one says what is metal and how smooth it is
const A=1024,FLAT={mint:['#95dcc2',.3,0],chrome:['#d5dde4',.14,1],cream:['#fff0d6',.38,0],berry:['#5a1f45',.55,0],pink:['#ff4a90',.32,0],goo:['#ff4f93',.16,0],leaf:['#5fae3c',.5,0],cherry:['#c4143c',.12,0],flesh:['#ffe9a6',.45,0],blue:['#3b4f9e',.4,0],red:['#e8283a',.25,0],eye:['#3a1230',.06,0],white:['#ffffff',.2,0]},
 NAMES=Object.keys(FLAT),PIC={dial:[200,200,190],straw:[560,170,160],nana:[880,160,140],blue:[560,480,120],skin:[850,480,150]};   // pictures: middle and half size in dots
let M=null;
function mats(k){if(M)return M;const {THREE}=k,put=(g,f)=>NAMES.forEach((n,i)=>{g.fillStyle=f(FLAT[n]);g.fillRect(i*76,940,76,84)});
 const map=k.canvasTex(A,A,g=>{g.fillStyle='#fff0d6';g.fillRect(0,0,A,A);put(g,a=>a[0]);
  {const [x,y,R]=PIC.dial,S=R/.0395;g.save();g.translate(x,y);g.strokeStyle='#f3d9b4';g.lineWidth=7;g.beginPath();g.arc(0,0,R*.9,0,TAU);g.stroke();                // the dial: a smile that grows from thin to fat
   const n=60,a0=2.72,a1=.42,I=[],O=[];for(let i=0;i<=n;i++){const t=i/n,a=a0+(a1-a0)*t,w=(.0009+.0040*t**1.3)*S,r=.0268*S;I.push([Math.cos(a)*(r-w),Math.sin(a)*(r-w)]);O.push([Math.cos(a)*(r+w),Math.sin(a)*(r+w)])}
   g.fillStyle='#ff4a90';g.beginPath();for(const p of[...I,...O.reverse()])g.lineTo(...p);g.closePath();g.fill();g.beginPath();g.arc(Math.cos(a1)*.0268*S,Math.sin(a1)*.0268*S,.0049*S,0,TAU);g.fill();g.beginPath();g.arc(Math.cos(a0)*.0268*S,Math.sin(a0)*.0268*S,.0011*S,0,TAU);g.fill();
   g.fillStyle='rgba(255,130,170,.35)';for(const s of[-1,1]){g.beginPath();g.ellipse(s*.0292*S,-.0005*S,.0052*S,.0036*S,0,0,TAU);g.fill()}g.restore()}                  // and two rosy cheeks
  {const [x,y,R]=PIC.straw;g.save();g.translate(x,y);g.fillStyle='#d91f34';g.fillRect(-R,-R,R*2,R*2);const heart=(s,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(0,R*.86*s);g.bezierCurveTo(R*.5*s,R*.6*s,R*.86*s,R*.0,R*.7*s,-R*.5*s);g.bezierCurveTo(R*.5*s,-R*.86*s,R*.16*s,-R*.8*s,0,-R*.66*s);g.bezierCurveTo(-R*.16*s,-R*.8*s,-R*.5*s,-R*.86*s,-R*.7*s,-R*.5*s);g.bezierCurveTo(-R*.86*s,R*.0,-R*.5*s,R*.6*s,0,R*.86*s);g.fill()};
   heart(1,'#ff5a5e');heart(.8,'#ff8d86');heart(.52,'#ffd9cc');heart(.24,'#fff6ee');g.strokeStyle='rgba(255,236,226,.8)';g.lineWidth=6;for(let i=0;i<16;i++){const a=i/16*TAU;g.beginPath();g.moveTo(Math.cos(a)*R*.3,Math.sin(a)*R*.34);g.lineTo(Math.cos(a)*R*.55,Math.sin(a)*R*.62);g.stroke()}g.restore()}
  {const [x,y,R]=PIC.nana;g.save();g.translate(x,y);g.fillStyle='#ffe28a';g.fillRect(-R,-R,R*2,R*2);g.fillStyle='#fff3c4';g.beginPath();g.arc(0,0,R*.86,0,TAU);g.fill();g.fillStyle='#ffe9a0';g.beginPath();for(let i=0;i<=60;i++){const a=i/60*TAU,r=R*(.46+.1*Math.cos(a*3));g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.fill();
   g.fillStyle='#8a5a2c';for(let i=0;i<9;i++){const a=(i+(i%3-1)*-.18)/9*TAU;g.save();g.rotate(a);g.beginPath();g.ellipse(R*.27,0,R*.1,R*.042,0,0,TAU);g.fill();g.restore()}g.restore()}
  {const [x,y,R]=PIC.blue;g.save();g.translate(x,y);g.fillStyle='#3b4f9e';g.fillRect(-R,-R,R*2,R*2);const q=g.createRadialGradient(0,0,R*.1,0,0,R);q.addColorStop(0,'#7f95dc');q.addColorStop(.6,'#5268bb');q.addColorStop(1,'#33448f');g.fillStyle=q;g.fillRect(-R,-R,R*2,R*2);g.fillStyle='#1f2a63';g.beginPath();for(let i=0;i<=10;i++){const a=i/10*TAU,r=R*(i%2?.2:.46);g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.fill();g.restore()}
  {const [x,y,R]=PIC.skin;g.save();g.translate(x,y);g.fillStyle='#e8283a';g.fillRect(-R,-R,R*2,R*2);g.fillStyle='#ffd76a';for(let j=0;j<7;j++)for(let i=0;i<8;i++){g.beginPath();g.ellipse(-R+(i+.5+(j%2)*.5)*R/4,-R+(j+.5)*R/3.5,R*.028,R*.05,0,0,TAU);g.fill()}g.restore()}}),
  rm=k.canvasTex(256,256,g=>{g.fillStyle='rgb(0,90,0)';g.fillRect(0,0,256,256);g.scale(.25,.25);put(g,a=>`rgb(0,${Math.round(a[1]*255)},${a[2]?245:0})`)},{linear:true});
 const toy=new THREE.MeshPhysicalMaterial({map,roughnessMap:rm,metalnessMap:rm,roughness:1,metalness:1,clearcoat:.7,clearcoatRoughness:.16});
 // the smoothie: streaks of cream and dark berry along two ridges, seeds and bubbles. uv x goes round, the ridges are at 0 and .5
 const gm=k.canvasTex(512,512,(g,w)=>{const q=g.createLinearGradient(0,0,w,0);[[0,'#ff9cc6'],[.07,'#ff78ad'],[.17,'#f8387f'],[.27,'#cf1560'],[.37,'#f8387f'],[.45,'#ff78ad'],[.5,'#ff9cc6'],[.57,'#ff78ad'],[.67,'#f8387f'],[.77,'#cf1560'],[.87,'#f8387f'],[.95,'#ff78ad'],[1,'#ff9cc6']].forEach(a=>q.addColorStop(...a));g.fillStyle=q;g.fillRect(0,0,w,w);
  let s=7;const R=()=>(s=s*16807%2147483647)/2147483647;g.lineCap='round';for(let i=0;i<34;i++){const x=R()*w,y=R()*w,l=60+R()*200,c=['rgba(255,226,238,.75)','rgba(255,190,216,.7)','rgba(176,12,80,.55)','rgba(255,120,172,.8)'][i&3];g.strokeStyle=c;g.lineWidth=3+R()*9;for(const o of[-w,0,w]){g.beginPath();g.moveTo(x+o,y);g.quadraticCurveTo(x+o+14*R(),y+l/2,x+o,y+l);g.stroke()}}
  for(let i=0;i<70;i++){const x=R()*w,y=R()*w;g.fillStyle=i%3?'#7d0e41':'#ffe3a0';g.beginPath();g.ellipse(x,y,3.4,5.5,R()*3,0,TAU);g.fill()}for(let i=0;i<26;i++){const x=R()*w,y=R()*w,r=4+R()*8;g.fillStyle='rgba(255,214,230,.55)';g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.arc(x-r*.3,y-r*.3,r*.3,0,TAU);g.fill()}},{repeat:[1,1]});
 const goo=new THREE.MeshPhysicalMaterial({map:gm,roughness:.32,clearcoat:1,clearcoatRoughness:.12,emissive:0xffffff,emissiveMap:gm,emissiveIntensity:.22});
 // the glass: clear in the middle, bright at its edges, with everything it mirrors on top. Its sheet: a window that shines in it, and the printed measuring marks
 const pm=k.canvasTex(1024,512,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);const v=f=>h-(f+.052)/.148*h;for(const m of[0,1]){const X=u=>(m?1-u:u)*w,bar=(u,W,a,b,al)=>{const q=g.createLinearGradient(0,v(a),0,v(b));q.addColorStop(0,`rgba(255,0,0,${al})`);q.addColorStop(.6,`rgba(255,0,0,${al*.8})`);q.addColorStop(1,'rgba(255,0,0,.1)');g.strokeStyle=q;g.lineWidth=W*w;g.lineCap='round';g.beginPath();g.moveTo(X(u),v(a));g.lineTo(X(u+.002),v(b));g.stroke()};g.filter='blur(3px)';bar(.885,.03,-.03,.05,.95);bar(.921,.009,-.026,.03,.8);bar(.715,.012,-.02,.06,.4);g.filter='none'}
  g.globalCompositeOperation='lighter';g.fillStyle='rgb(0,255,0)';for(let i=0;i<8;i++){const L=i%2?.022:.045,y=v(-.03+i*.0125);g.beginPath();g.roundRect(.785*w,y-3.5,L*w,7,3.5);g.fill()}},{linear:true});
 const glass=new THREE.MeshPhysicalMaterial({color:0xe9fff8,map:pm,roughness:.05,metalness:0,transparent:true,depthWrite:false});
 glass.onBeforeCompile=x=>{x.fragmentShader=x.fragmentShader.replace('#include <map_fragment>','vec4 mk=texture2D(map,vMapUv);').replace('#include <opaque_fragment>',`float e=1.-abs(dot(normalize(normal),normalize(vViewPosition))),b=.1+.74*pow(e,2.1);vec3 sp=totalSpecular*1.4+vec3(1.)*mk.r*.85;float pr=mk.g*.92,s=clamp(max(sp.r,max(sp.g,sp.b)),0.,1.);
  float a=clamp(1.-(1.-b)*(1.-pr)*(1.-s),0.,1.);outgoingLight=(vec3(.84,1.,.95)*(.62+.42*e)*b+vec3(1.,.97,.9)*pr+sp)/max(a,.02);diffuseColor.a=a;
#include <opaque_fragment>`)};
 // what the icon's photographer (img/icon/shoot.mjs) needs to know: the colour at a point of the sheet, in linear light
 const RINGS={straw:[[.24,'#fff6ee'],[.52,'#ffd9cc'],[.8,'#ff8d86'],[9,'#ff5a5e']],nana:[[.18,'#ffe9a0'],[.36,'#a8793f'],[.56,'#ffe9a0'],[9,'#fff3c4']]};
 const lin=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]},FL=NAMES.map(n=>[lin(FLAT[n][0]),FLAT[n][1],FLAT[n][2]]),lite=lin('#ff9cc6'),deep=lin('#cf1560'),cr=[lin('#fff0d6'),.4,0],pic={straw:RINGS.straw.map(a=>[a[0],[lin(a[1]),.3,0]]),nana:RINGS.nana.map(a=>[a[0],[lin(a[1]),.4,0]]),blue:[lin('#5268bb'),.4,0],skin:FL[NAMES.indexOf('red')]};
 toy.userData.at=(u,v)=>{const x=u*A,y=(1-v)*A;if(y>938)return FL[Math.min(FL.length-1,x/76|0)];for(const n in pic){const p=PIC[n];if(Math.abs(x-p[0])<=p[2]&&Math.abs(y-p[1])<=p[2]){const q=pic[n],r=Math.hypot(x-p[0],y-p[1])/p[2];return Array.isArray(q[0])&&Array.isArray(q[0][1])?q.find(a=>r<a[0])[1]:q}}return cr};
 goo.userData.at=u=>{const t=.5+.5*Math.cos(u*TAU*2);return[lite.map((c,i)=>deep[i]+(c-deep[i])*t),.2,0]};glass.userData.pane=1;
 return M={toy,goo,glass}}
// ---- shapes
/** Paint a whole piece in one flat colour of the sheet. */
const flat=(g,n)=>{const u=g.attributes.uv,x=(NAMES.indexOf(n)*76+38)/A;for(let i=0;i<u.count;i++)u.setXY(i,x,1-982/A);return g};
/** Lay a picture of the sheet on a piece, seen along one axis: size = half its width in metres. */
const pic=(g,n,size,a='x',b='z',sb=-1)=>{const [x,y,R]=PIC[n],p=g.attributes.position,u=g.attributes.uv,G={x:i=>p.getX(i),y:i=>p.getY(i),z:i=>p.getZ(i)};for(let i=0;i<p.count;i++)u.setXY(i,(x+Math.max(-1,Math.min(1,G[a](i)/size))*R*.98)/A,1-(y-sb*Math.max(-1,Math.min(1,G[b](i)/size))*R*.98)/A);return g};
/** Half a strawberry, its cut face up (+Y), its leaves towards the player (+Z). */
function berry(k,r=.0155){const {THREE,mesh,group}=k,m=mats(k).toy,V=THREE.Vector2,P=[[0,-1.25],[.3,-1.12],[.62,-.72],[.88,-.2],[.94,.2],[.8,.58],[.45,.78],[0,.74]].map(p=>new V(p[0]*r,p[1]*r)),C=new THREE.SplineCurve(P).getPoints(10);C.forEach(p=>p.x=Math.max(0,p.x));
 const back=new THREE.LatheGeometry(C,9,-H,Math.PI);{const u=back.attributes.uv,[X,Y,R]=PIC.skin;for(let i=0;i<u.count;i++)u.setXY(i,(X+(u.getX(i)*2-1)*R*.95)/A,1-(Y+(u.getY(i)*2-1)*R*.95)/A)}const face=new THREE.ShapeGeometry(new THREE.Shape([...C,...C.slice(1,-1).reverse().map(p=>new V(-p.x,p.y))]),1);{const p=face.attributes.position,I=face.index.array;const u=face.attributes.uv,[X,Y,R]=PIC.straw;for(let i=0;i<p.count;i++)u.setXY(i,(X+p.getX(i)/(r*1.12)*R*.8)/A,1-(Y-(p.getY(i)/r+.24)/1.05*R*.84)/A);for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+1];I[i+1]=t}face.computeVertexNormals()}
 const g=group(mesh(back,m),mesh(face,m,0,0,-.0003));for(let i=0;i<5;i++){const a=(i-2)*.62;g.add(mesh(flat(new THREE.ConeGeometry(r*.24,r*.95,5).scale(1,1,.4).translate(0,r*.42,0),'leaf'),m,Math.sin(a)*r*.1,r*.7,r*.12,-.5,0,-a*1.25))}const o=group(g);g.rotation.x=H;return o}
/** A slice of banana, face up. */
function nana(k,r=.0145){const {mesh,group,lathe}=k,m=mats(k).toy,s=lathe([[0,-r*.26],[r*.86,-r*.26],[r,-r*.12],[r,r*.12],[r*.86,r*.26],[0,r*.26]],22);return group(mesh(pic(s,'nana',r*1.02),m))}
function blueb(k,r=.0118){const {mesh,group,ball}=k,m=mats(k).toy,g=ball(r,18).scale(1,.92,1);return group(mesh(pic(g,'blue',r),m))}
/** Three lumps grown into one: how far their common skin is from the middle, in every direction. */
function lumps(k,L,n=30){const g=new k.THREE.SphereGeometry(1,n,n*.7|0),p=g.attributes.position,v=new k.THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();let s=0;for(const [x,y,z,r]of L){const b=v.x*x+v.y*y+v.z*z,q=b*b-x*x-y*y-z*z+r*r;if(q>0)s+=Math.max(0,b+Math.sqrt(q))**9}s=s**(1/9);p.setXYZ(i,v.x*s,v.y*s,v.z*s)}g.computeVertexNormals();return g}
// ---- the reload: it has had too much. It swells and trembles, its plug pops with a pink splurt, it shakes itself dry like a wet dog, three fruits hop over the handle into the hole, the plug slams on, and the pink climbs until the smile is full
const MOVE={x:[[0,0],[.2,.02],[.3,.05,'out'],[.5,.045],[.72,.03],[.88,.02],[1,0,'in']],y:[[0,0],[.14,-.014],[.2,.02,'in'],[.25,-.03,'snap'],[.33,.085,'back'],[.48,.08],[.53,.066],[.72,.07],[.745,.09,'out'],[.775,.03,'hard'],[.86,.075,'back'],[.93,.095,'out'],[1,0,'hard']],z:[[0,0],[.14,.02],[.23,.05,'snap'],[.34,-.09],[.5,-.05],[.86,-.07],[1,0]],
  rx:[[0,0],[.14,-.05],[.2,.05],[.25,-.24,'snap'],[.34,.16,'back'],[.48,.12],[.54,.02],[.72,.04],[.775,-.12,'hard'],[.86,.2,'back'],[.93,.28,'out'],[1,-.02,'hard']],ry:[[0,0],[.18,.2],[.33,.52,'back'],[.5,.5],[.74,.46],[.9,.24],[1,0]],rz:[[0,0],[.2,.1],[.34,0],[.49,-.1],[.55,-.3,'back'],[.72,-.26],[.78,-.02,'back'],[.9,.06],[1,0]]},
 AT=[.5,.565,.63],HOP=.075,DIP=.05,FROM=[[.13,.05,-.03],[.15,.04,.02],[.13,.03,.05]];                                        // fruit i jumps off at AT[i], is at the hole HOP later, and in the jug DIP after that
const GULPS=AT.map(a=>a+HOP);
/** For view.html?kind=obj&file=weapons/Smoothie.js&fn=shot: the blob that flies. */
export const shot=k=>SMOOTHIE.proj.build(k);
const SMOOTHIE={id:'Smoothie',name:'Smoothie',desc:'Fat blobs of berry smoothie that splash\nnear misses still sting',tier:3,cls:'pistol',
 auto:false,aim:'sight',recoil:[2.2,.4],rpm:170,damage:50,head:1.5,mag:14,reload:2.1,equip:.35,spread:1,pellets:1,knock:.9,range:160,move:1,
 proj:{kind:'bolt',blob:1,color:PINK,speed:68,radius:.1,length:.9,life:2.5,explode:1.6,trail:{color:PINK,width:.075,life:.22,solid:true},
  // a wobbling blob of three lumps, the biggest in front, half a strawberry stuck in it, two drops behind
  build(k){const {mesh,group,ball}=k,{goo}=mats(k),b=berry(k,.036),n=nana(k,.03);b.position.set(-.012,.074,-.004);b.rotation.set(.5,.4,.12);n.position.set(-.07,.012,-.012);n.rotation.set(.35,0,1.35);
   return group(mesh(lumps(k,[[0,0,-.028,.078],[.036,.022,.034,.055],[-.032,-.018,.056,.05]]),goo),b,n,mesh(ball(.026,14),goo,.012,.006,.142,0,0,0,[1,1,1.35]),mesh(ball(.015,12),goo,-.008,-.01,.192,0,0,0,[1,1,1.5]))}},
 hip:[.17,-.175,-.36],hipRot:[.02,.12,.06],adsDist:.46,zoom:.8,kick:1.6,
 build(k){const {THREE,ball,lathe,tube,mesh,group,bake}=k,{toy,goo,glass}=mats(k),V=THREE.Vector3,g0=new THREE.Group(),add=(...o)=>g0.add(...o.flat()),
   T=(q,n,...a)=>mesh(flat(q,n),toy,...a),box=(w,h,d,r,s=2)=>k.rbox(w,h,d,r,s),tor=(R,r,n=32,a=TAU)=>new THREE.TorusGeometry(R,r,r<.003?5:7,n,a),turn=(p,n=32)=>lathe(p,n).rotateX(-H).translate(0,AY,0),spin=(p,n=24)=>lathe(p,n).rotateX(H),   // turn: [radius, forward] round the barrel line. spin: [radius, towards the player]
   lean=q=>{const p=q.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)-(p.getY(i)-AY)*LEAN*ez((p.getZ(i)-.054)/.03));q.computeVertexNormals();return q};
  // lid: a thick mint cap that leans back so its face looks up at you, a chrome band, the painted dial
  add(T(lean(turn([[.004,-.0865],[.0395,-.0865],[.0405,-.09],[.0432,-.0912],[.0475,-.0888],[.0505,-.083],[.0522,-.074],[.0525,-.061],[.0518,-.052],[.0495,-.0475],[.03,-.047]],40)),'mint'),T(tor(.0528,.0027,36),'chrome',0,AY,.0525));
  const face=new THREE.Group();face.position.set(0,AY,.0868);face.rotation.x=-Math.atan(LEAN);g0.add(face);
  face.add(mesh(pic(new THREE.CircleGeometry(.0395,40),'dial',.0395,'x','y',1),toy,0,0,.0004),T(tor(.0412,.0027,36),'chrome',0,0,.0016));for(const s of[-1,1])face.add(T(tor(.0092,.0018,20),'chrome',s*.0178,.0138,.0012));
  // filler hole on its shoulder: a mint collar with a chrome lip, dark inside
  const nk=new THREE.Group();nk.position.set(...HOLE);nk.rotation.z=PA;g0.add(nk);nk.add(T(lathe([[.0165,-.012],[.0168,.0015],[.0152,.0042],[.0125,.004],[.0122,-.008]],26),'mint'),T(tor(.0142,.002,26).rotateX(H),'chrome',0,.0042,0),T(new THREE.CircleGeometry(.0125,20).rotateX(-H),'berry',0,.0004,0));
  // handle: two chrome arches you look through, a mint bar with a cream inlay across them
  for(const [z,d,y,w]of[[.046,-.012,.0435,.0235],[-.089,.014,.0385,.0225]])add(T(tube([[-w,AY+y,z],[-w*1.03,AY+y+.022,z+d*.4],[-w*.7,AY+.0888,z+d*.9],[0,AY+.0958,z+d],[w*.7,AY+.0888,z+d*.9],[w*1.03,AY+y+.022,z+d*.4],[w,AY+y,z]],.0054,18),'chrome'),T(ball(.0088,8),'mint',-w,AY+y+.004,z,0,0,0,[1,.8,1]),T(ball(.0088,8),'mint',w,AY+y+.004,z,0,0,0,[1,.8,1]));
  add(T(lathe([[0,-.073],[.008,-.072],[.0122,-.066],[.0126,-.05],[.0142,0],[.0126,.05],[.0122,.066],[.008,.072],[0,.073]],20).rotateX(H).scale(1.12,.62,1),'mint',0,AY+.0972,-.0205),T(box(.013,.0035,.095,.0017,1),'cream',0,AY+.105,-.0205));for(const z of[.0385,-.0795])add(T(ball(.004,10),'chrome',0,AY+.1038,z,0,0,0,[1,.6,1]));
  // keel the jug lies in, grip with cream panels, trigger
  const side=(p,d,b)=>toCreasedNormals(k.extrude(p,d,b,2),.95).rotateY(-H),S=(...q)=>{const s=new THREE.Shape();s.moveTo(q[0],q[1]);for(let i=2;i<q.length;i+=4)s.quadraticCurveTo(q[i],q[i+1],q[i+2],q[i+3]);return s};
  add(T(box(.034,.02,.165,.009,2),'mint',0,-.009,-.028),T(box(.028,.024,.03,.006,1),'mint',0,.006,-.093),T(box(.028,.026,.024,.006,1),'mint',0,.007,.045),T(box(.0355,.006,.14,.0028,1),'chrome',0,-.006,-.028));
  add(T(side(S(-.03,-.004,-.022,-.03,-.004,-.056,.008,-.08,.012,-.106,.034,-.118,.06,-.11,.064,-.072,.046,-.042,.038,-.022,.05,-.004),.02,.0085),'mint'),T(side(S(-.012,-.024,-.002,-.042,.011,-.062,.02,-.082,.024,-.096,.036,-.103,.05,-.096,.05,-.068,.035,-.044,.026,-.03,.022,-.022,.004,-.016,-.012,-.024),.036,.0035),'cream'),T(side(S(.006,-.108,.034,-.116,.064,-.108,.071,-.117,.06,-.123,.036,-.131,.012,-.123,.002,-.116,.006,-.108),.026,.007),'berry'));
  for(const s of[-1,1]){for(let i=0;i<3;i++)add(T(ball(.0036,8),'berry',s*.0213,-.056-i*.0135,.021+i*.0064,0,0,0,[.5,1,1]));add(T(ball(.0048,10),'chrome',s*.021,-.033,.012,0,0,0,[.5,1,1]))}
  add(T(tor(.0245,.0044,28),'chrome',0,-.032,-.046,0,H),T(side(S(-.006,.012,-.001,-.006,-.009,-.024,.002,-.024,.009,-.006,.007,.012),.007,.003),'pink',0,-.024,-.036));
  // motor: chrome waist, mint housing with vents and three piano keys, four rubber feet turned outward
  add(T(turn([[.03,.084],[.0478,.085],[.0502,.0885],[.0505,.093],[.0485,.0965],[.03,.097]]),'chrome'),T(turn([[.02,.0955],[.047,.0958],[.0525,.0995],[.0548,.107],[.0552,.12],[.0535,.132],[.049,.1405],[.0425,.1445],[.02,.145]],36),'mint'),T(turn([[.052,.1125],[.0562,.1135],[.0562,.1165],[.052,.1175]],36),'cream'));
  for(let i=0;i<4;i++){const a=.785+i*H,q=new THREE.Group();q.position.set(Math.sin(a)*.0445,AY+Math.cos(a)*.0445,-.1385);q.rotation.set(0,0,-a);const f=group(T(lathe([[0,-.004],[.0098,-.004],[.0112,.003],[.0118,.011],[.0105,.0145],[.0072,.016],[.0045,.0135],[0,.0132]],14),'berry'));f.rotation.x=-.95;q.add(f);g0.add(q)}
  for(const s of[-1,1])for(let i=0;i<3;i++){const a=s*(1.35+i*.2),q=new THREE.Group();q.position.set(0,AY,-.1255);q.rotation.z=-a;q.add(T(box(.0055,.004,.0125,.0018,1),'berry',0,.0535,0,.12));g0.add(q)}
  for(let i=0;i<3;i++){const a=-.52-i*.24,q=new THREE.Group();q.position.set(0,AY,-.1045);q.rotation.z=-a;q.add(T(box(.0105,.007,.0125,.0025,1),i===1?'pink':'cream',0,.0555,0,i===1?.12:-.1));g0.add(q)}
  // front bead: a dollop of cream with a cherry on it; its top is where the shot goes, so it stands under the target and not on it
  add(T(lathe([[0,-.002],[.0128,-.002],[.0148,.002],[.0126,.0052],[.0108,.0056],[.0116,.0082],[.0092,.0112],[.0076,.0114],[.0078,.0134],[.004,.0165],[0,.0172]],20),'cream',0,AY+.0525,-.124,0,0,0,[1.12,.82,1.12]),T(ball(.0082,14),'cherry',0,AY+.0692,-.124,0,0,0,[1,.93,1]),T(tube([[.001,AY+.076,-.124],[.0055,AY+.0792,-.1245],[.0115,AY+.0798,-.125]],.0011,6),'leaf'));
  const g=bake(g0),u=g.userData;
  // the smoothie: two ridges wind to the spout like a soft ice cream
  {const n=44,m=26,f0=-.047,f1=.094,Q=[],U=[],I=[];for(let j=0;j<=m;j++){const v=j/m,f=f0+(f1-f0)*v,R=jugR(f)-.0082;for(let i=0;i<=n;i++){const t=i/n*TAU,q=t/TAU-v*.95,r=R*(.945+.055*Math.cos(q*TAU*2));Q.push(Math.cos(t)*r,Math.sin(t)*r,-f);U.push(q,v)}}
   for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;I.push(a,a+1,b,b,a+1,b+1)}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(Q,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));q.setIndex(I.reverse());q.computeVertexNormals();
   {const N=q.attributes.normal;for(let j=0;j<=m;j++){const a=j*(n+1),b=a+n,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l)}}
   u.whirl=mesh(q,goo,0,AY,0);g.add(u.whirl)}
  // fruit: three that also act in the reload, three more that ride along with the blades
  u.fr=[bake(berry(k)),bake(nana(k)),bake(blueb(k))];u.fr.forEach(f=>{const q=new THREE.Group();q.position.y=AY;q.add(f);g.add(q)});                                      // each on an arm of its own that turns round the barrel line
  {const o=new THREE.Group(),ride=(b,f,a,d)=>{const q=new THREE.Group();q.rotation.z=a;const r=jugR(f)-d;b.position.set(0,r,-f);q.add(b);o.add(q)};ride(nana(k,.0132),.045,.3,.0092);ride(berry(k,.0138),-.012,5.6,.0056);ride(blueb(k,.0106),.03,4.6,.0142);u.bits=bake(o);u.bits.position.y=AY;g.add(u.bits);
   const c=new THREE.Group();for(let i=0;i<4;i++){const q=new THREE.Group();q.rotation.z=i*H;q.add(T(box(.009,.031,.0022,.001,1),'chrome',0,.017,0,.35*(i%2?-1:1),.5));c.add(q)}c.add(T(ball(.008,12),'chrome',0,0,.002));u.blade=bake(c);u.blade.position.set(0,AY,-.083);g.add(u.blade)}
  // the glass: far wall first, then the near one, in one mesh; eight soft flutes
  {const w=(p,f)=>{const q=lathe(p,44).rotateX(-H),a=q.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),d=-a.getZ(i),e=1+.022*Math.cos(Math.atan2(x,y)*8)*ez((d+.05)/.03)*ez((.094-d)/.03);a.setXY(i,x*e,y*e)}const U=q.attributes.uv;for(let i=0;i<U.count;i++)U.setY(i,(-a.getZ(i)+.052)/.148);q.computeVertexNormals();if(f){const I=q.index.array,N=q.attributes.normal;for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+1];I[i+1]=t}for(let i=0;i<N.count;i++)N.setXYZ(i,-N.getX(i),-N.getY(i),-N.getZ(i))}return q},
    P=new THREE.SplineCurve(JUG.map(p=>new THREE.Vector2(...p))).getPoints(13).map(p=>[p.x,p.y]),a=w(P.map(([r,f])=>[r-.004,f]),1),b=w(P),n=a.attributes.position.count,q=new THREE.BufferGeometry();
   for(const s of['position','normal','uv']){const x=a.attributes[s],y=b.attributes[s],z=new Float32Array(x.array.length+y.array.length);z.set(x.array);z.set(y.array,x.array.length);q.setAttribute(s,new THREE.BufferAttribute(z,x.itemSize))}q.setIndex([...a.index.array,...Array.from(b.index.array,i=>i+n)]);
   u.jar=mesh(q,glass,0,AY,0);u.jar.castShadow=false;u.jar.renderOrder=1;g.add(u.jar)}
  // spout: a chrome mouth with a rolled lip, pink inside, three drips over its chin
  {const o=new THREE.Group(),W=(p,n=40)=>lathe(p,n).rotateX(-H),L=.0465,sw=q=>{const U=q.attributes.uv;for(let i=0;i<U.count;i++)U.setXY(i,U.getX(i)+U.getY(i)*.8,U.getY(i)*.6);return q},pale=q=>{const U=q.attributes.uv;for(let i=0;i<U.count;i++)U.setXY(i,.1+U.getX(i)*.07,U.getY(i)*.2);return q};o.add(T(W([[.02,.002],[.0285,.0045],[.0295,.012],[.0285,.02],[.0305,.032],[.0375,.046],[.0455,.0565],[.0495,.0612],[.0502,.0655],[.0478,.069],[.044,.0685],[.0385,.061],[.03,.05],[.022,.042]],34),'chrome'),T(tor(.0305,.0026,32),'mint',0,0,-.0115),mesh(sw(W([[.0375,.0535],[.03,.0525],[.02,.0545],[.01,.0575],[0,.0585]],24)),goo));
   o.add(mesh(pale(tor(L,.0068,20,2.5).rotateZ(-H-1.25).scale(1,1,.85)),goo,0,0,-.0665));for(const a of[-H-1.25,-H+1.25])o.add(mesh(pale(ball(.0068,10)),goo,Math.cos(a)*L,Math.sin(a)*L,-.0665,0,0,0,[1,1,.85]));                                                                       // it dribbles: five drops of different length hang over the lip
   for(const [a,l,r]of[[-2.25,.013,.95],[-1.66,.027,1.15],[-1.12,.01,.95],[-.72,.005,.9]])o.add(mesh(pale(lathe([[0,-l-.0068],[.0036,-l-.0056],[.0056,-l-.002],[.0052,-l+.002],[.0042,-l*.55],[.0056,-l*.2-.001],[.0078,-.0015],[.0066,.002],[0,.003]].map(p=>[p[0]*r,p[1]]),12)),goo,Math.cos(a)*L,Math.sin(a)*L,-.0672,0,0,0,[1,1,.85]));
   u.spout=bake(o);u.spout.position.set(0,AY,-.1425);g.add(u.spout)}
  // the lid's moving parts: rubber plug, knob with its pointer, the two buttons (they blink)
  u.plug=bake(group(T(lathe([[0,-.011],[.0095,-.011],[.0112,.003],[.0114,.005],[.0168,.0056],[.0188,.0082],[.0188,.0132],[.016,.0172],[.0065,.0186],[.0056,.0215],[.0088,.0242],[.009,.028],[.0062,.0312],[0,.032]],26),'pink'),T(tor(.0189,.0016,26).rotateX(H),'cream',0,.0106,0)));u.plug.position.set(...HOLE);u.plug.rotation.z=PA;g.add(u.plug);
  const D=u.face=new THREE.Group();D.position.copy(face.position);D.rotation.copy(face.rotation);g.add(D);
  u.knob=bake(group(T(spin([[0,.0135],[.0045,.0131],[.0082,.0114],[.0102,.0082],[.0108,.0045],[.0112,.0012],[.0126,.0002],[.0126,-.001]].reverse(),24),'cream'),T(k.extrude([[-.0034,.007],[.0034,.007],[.0012,.0208],[-.0012,.0208]],.0018,.001,1),'pink',0,0,.0032)));u.knob.position.set(0,-.0015,.001);
  u.eyes=bake(group(...[-1,1].flatMap(s=>[T(ball(.0083,14),'eye',s*.0178,0,0,0,0,0,[1,1,.75]),T(ball(.0025,8),'white',s*.0178-.0026,.003,.0052,0,0,0,[1,1,.5]),T(ball(.0012,6),'white',s*.0178+.0031,-.0029,.0049,0,0,0,[1,1,.5])])));u.eyes.position.set(0,.0138,.0012);D.add(u.knob,u.eyes);
  Object.assign(u,{idle:0,turn:0,w:3,nd:0,nv:0,full:1});u.muzzle=new V(0,AY,-.225);u.sight=new V(0,AY+.0775,0);return g},
 anim(g,s,dt){const u=g.userData,F=s.fire||0,R=s.reload??-1,on=R>=0,d=Math.min(dt||0,.05),am=s.ammo??1,mad=on&&R<.2?R/.2:0;                       // mad = the pressure before the plug goes
  const full=u.full=on?(R<.5?Math.max(am,mad)*(1-ez((R-.2)/.07)):ez((R-.775)/.16)):am,want=on?(R<.2?5+22*mad:R<.77?1.5:26):3.2+15*(s.spin||0)+F*14;
  u.w+=(want-u.w)*Math.min(1,d*(want>u.w?14:3));u.turn=(u.turn+u.w*d)%(TAU*20);                                                                            // turns lazily, races with the trigger and when it blends
  const thick=full<=0?.001:.2+.8*full,b=1+.05*Math.sin(s.t*3.1)*(1-full*.8)+.05*F;u.whirl.rotation.z=u.turn;u.whirl.scale.set(thick*b,thick*b,1);u.whirl.visible=full>.004;
  for(let i=0;i<3;i++){const p=u.fr[i],f=RIDE[i][0]+.006*Math.sin(s.t*(.9+i*.23)+i*2),a=RIDE[i][1]+u.turn*.8,r=(jugR(f)-RIDE[i][2])*(1-.05*F);p.parent.rotation.z=a;p.position.set(0,r,-f);p.rotation.set(0,i*.7+.3*Math.sin(s.t*1.3+i),0);p.scale.setScalar(1);p.visible=true}
  u.bits.rotation.z=u.turn*.8;u.bits.scale.setScalar(1);u.bits.visible=true;u.blade.rotation.z=u.turn*1.7;
  const q=4*F*(1-F),S=1+.14*q+.05*F;u.spout.scale.set(S,S,1-.12*q);                                                                                        // the spout gulps
  const hop=.0085*Math.sin(Math.PI*Math.min(1,F))+.004*F;u.plug.position.set(HOLE[0]-Math.sin(PA)*hop,HOLE[1]+Math.cos(PA)*hop,HOLE[2]);u.plug.rotation.set(0,0,PA+.22*q*Math.sin((s.shots||0)*2.4+1));
  u.idle=F>.02||on?0:u.idle+d;const c=(u.idle-2.4)%3.7,bl=u.idle>2.4&&c<.13?Math.abs(c/.065-1):1;u.eyes.scale.set(1,Math.max(.12,bl*(1-.62*Math.min(1,F*1.6))),1);u.jar.scale.set(1,1,1);                   // left alone the buttons blink now and then; they squint at every shot
  const go=on&&R<.2?am+(1.12-am)*mad+.05*mad*Math.sin(s.t*70):full,a=(go-u.nd)*300-u.nv*15;u.nv+=a*d;u.nd+=u.nv*d;if(!d||Math.abs(u.nd)>2||!u.woke){u.nd=go;u.nv=0;u.woke=1}u.knob.rotation.z=-(2.72+H)+2.3*u.nd+Math.PI*2},
 beats:[[.06,'tick',.6],[.11,'tick',.8],[.155,'tick',1],[.2,'pop',1.5,'goo','plug',PINK],[.215,'hiss',.9,'goo','plug',PINK],[.33,'shake',.9,'goo','jar',PINK],[.41,'shake',1.1,'goo','spout',PINK],...GULPS.map(t=>[t,'in',.7,'goo','plug',PINK]),[.775,'slam',1.1,'goo','plug',PINK],[.8,'lift',.7],[1,'home',1.1]],
 reload3d(t,o,u,x){act(o,t,MOVE);const mad=t<.2?(t/.2)**1.5:0,b=Math.sin(x.time*95)*mad,wet=rattle(t,.31,.485,4,x.T),e=u.eyes.scale;
  o.x+=.005*b;o.rz+=.06*b;o.s+=.1*mad-.2*hump(t,.198,.27)+.1*hump(t,.27,.34)-.2*hump(t,.77,.84)+.12*hump(t,.84,.92)-.07*hump(t,.94,1);
  o.rz+=.8*wet;o.roll+=.3*wet;o.x+=.016*wet;o.rx+=.1*Math.abs(wet);o.ry+=.14*wet;                                                                         // the wet dog
  const sw=1+.13*mad+.02*b;u.jar.scale.set(sw,sw,1);u.whirl.scale.x*=sw;u.whirl.scale.y*=sw;u.spout.rotation.z-=.5*wet;const sp=1+.2*mad+.16*hump(t,.33,.42)+.2*hump(t,.85,.95);u.spout.scale.x*=sp;u.spout.scale.y*=sp;
  // plug: lifts and rattles, flies away up to the right, comes back down like a hammer
  const p=u.plug,sx=-Math.sin(PA),sy=Math.cos(PA);
  if(t<.2){const h=.012*mad+.003*b;p.position.x+=sx*h;p.position.y+=sy*h;p.rotation.z+=.2*b}
  else if(t<.4){const s=(t-.2)/.2;p.position.x+=sx*.05*Math.min(1,s*5)+.3*s;p.position.y+=.04+.55*s-.42*s*s;p.position.z+=.04*s;p.rotation.z-=11*s;p.rotation.x+=7*s;p.scale.setScalar(1.35)}
  else if(t<.7)p.visible=false;
  else{const s=seg(t,.7,.775),h=.15*(1-EASE.in(s));p.position.x+=sx*h+.1*(1-s);p.position.y+=sy*h+.05*(1-s);p.rotation.z-=2.6*(1-s);p.scale.setScalar(1+.35*(1-s));p.position.y+=.004*ring(t,.775,6)}
  // fruit: goes with the splurt, comes back over the handle one after the other
  if(t<.27)u.bits.scale.multiplyScalar(Math.max(.001,1-seg(t,.2,.265)));else if(t<.8)u.bits.visible=false;else u.bits.scale.multiplyScalar(Math.max(.001,EASE.back(seg(t,.8,.93))));
  let gulp=0;for(let i=0;i<3;i++){const f=u.fr[i],a=AT[i],c=a+HOP;gulp+=hump(t,c-.01,c+.05);
   if(t<.27){f.scale.multiplyScalar(Math.max(.001,1-seg(t,.2,.265)));continue}if(t<a){f.visible=false;continue}
   const D=FROM[i],A=f.parent.rotation.z,ca=Math.cos(A),sa=Math.sin(A),hx=HOLE[0],hy=HOLE[1]-AY;
   if(t<c){const s=seg(t,a,c),q=1-s,h=.115*4*s*q*(1-.25*s),X=hx+D[0]*q,Y=hy+D[1]*q+h;f.position.set(X*ca+Y*sa,Y*ca-X*sa,HOLE[2]+D[2]*q);f.rotation.set(-.5+s*TAU*.5+i,i,PA-2.4*q-A);f.scale.setScalar(1.75-.55*s*s)}
   else if(t<c+DIP){const s=seg(t,c,c+DIP),q=1-s;f.position.x+=(hx*ca+hy*sa-f.position.x)*q;f.position.y+=(hy*ca-hx*sa-f.position.y)*q;f.position.z+=(HOLE[2]-f.position.z)*q;f.scale.setScalar(1+.2*q)}}
  o.s-=.07*gulp;o.y-=.012*gulp;o.rx-=.05*gulp;u.jar.scale.x*=1+.09*gulp;u.jar.scale.y*=1+.09*gulp;
  // its face: eyes wider and wider, shut tight while it shakes, a happy blink at every bite, and round when the pink climbs
  if(t<.2){e.set(1+.45*mad,1+.6*mad,1)}else if(t<.3){e.set(1.3,1.35,1)}else if(t<.5){e.set(1.25,.14,1)}else if(t<.76){e.set(1.12,Math.max(.14,1.15-1.1*gulp),1)}else if(t<.83)e.set(1.3,.12,1);else{const s=1+.3*hump(t,.83,1);e.set(s,s,1)}},
 // the lid rattles higher and higher; a cork and a wet splurt; a wet dog; three plips; rubber on steel and a long whirr
 click:{tick(v,d,w,n){v.noise({f:2300+400*n,q:5,t:.018,g:.3*w,delay:d}).tone({type:'triangle',f:500*1.22**n,f2:560*1.22**n,t:.05,g:.18,delay:d,fm:{f:60,d:50}})},
  pop(v,d,w){v.tone({f:300,f2:1250,t:.055,g:.55,delay:d}).tone({f:620,f2:120,t:.16,g:.26,delay:d+.035}).noise({f:1500,f2:420,q:1.1,t:.22,g:.42,a:.01,delay:d+.02}).thump(.5,140,.1,d)},
  hiss(v,d){for(let i=0;i<4;i++)v.tone({f:260+90*(i%3),f2:150+60*(i%2),t:.06,g:.2-.03*i,delay:d+.03+i*.055})},
  shake(v,d,w){for(let i=0;i<5;i++)v.noise({f:900+420*(i%2),f2:500,q:1.6,t:.045,g:.34-.045*i,a:.006,delay:d+i*.036}).tone({f:380+110*(i%2),f2:210,t:.035,g:.12,delay:d+i*.036})},
  in(v,d,w,n){const f=460*[1,1.26,1.5][Math.max(0,Math.min(2,n-7))];v.tone({f,f2:f*2.1,t:.075,g:.42,delay:d}).tone({f:f*2.5,f2:f*3.4,t:.04,g:.13,delay:d+.03}).noise({f:1300,f2:600,q:2,t:.05,g:.16,delay:d})},
  slam(v,d,w){v.thump(.85,125,.13,d).noise({f:1700,q:1.4,t:.03,g:.5,delay:d}).tone({type:'triangle',f:310,f2:170,t:.09,g:.36,delay:d})},
  lift(v,d){v.tone({type:'sawtooth',f:150,f2:430,t:.34,g:.15,a:.05,lp:1500,fm:{f:60,d:34},delay:d}).tone({type:'triangle',f:300,f2:860,t:.34,g:.13,a:.05,fm:{f:60,d:40},delay:d}).noise({f:700,f2:2100,q:1.2,t:.34,g:.16,a:.06,delay:d})}},
 // "vrrRRP-splop": the motor leaps up, a wet plop leaves the spout, the lid clacks behind it
 fire(v){const j=.95+Math.random()*.1;
  v.noise({f:2600,q:1.2,t:.018,g:.4}).tone({type:'sawtooth',f:180*j,f2:420*j,t:.09,g:.24,lp:1900,drive:.3,fm:{f:60,d:46}}).tone({type:'triangle',f:360*j,f2:840*j,t:.08,g:.14,fm:{f:60,d:50}})
   .tone({f:520*j,f2:140,t:.13,g:.62,delay:.035}).tone({f:1050*j,f2:330,t:.05,g:.2,delay:.035}).noise({f:1250,f2:360,q:1.3,t:.13,g:.46,delay:.03}).thump(.95,112,.17)
   .noise({f:3100,q:4,t:.014,g:.26,delay:.125}).tone({type:'triangle',f:720*j,f2:610,t:.035,g:.16,delay:.125})}};
export default SMOOTHIE;
