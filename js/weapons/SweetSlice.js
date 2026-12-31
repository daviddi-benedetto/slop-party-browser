// Sweet Slice: a sword made of one giant boiled sweet. Raspberry candy glass with cream ribbons in it, a crust of white sugar for an edge, and somebody
// has already taken two bites out of its back. It comes in a wrapper: the twist pops off when you draw it, and when it is bored it wraps itself up again.
import {bus} from '../util.js';import {playFn} from '../audio.js';import {G} from '../game/state.js';import {track,rattle} from '../game/reload.js';
const HOT=0xff3f6c,TAU=Math.PI*2,sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},seg=(t,a,b)=>Math.min(1,Math.max(0,(t-a)/(b-a))),rnd=(a,b)=>a+Math.random()*(b-a);
const LEN=.6,Z0=-.112,bend=u=>.082*u*u;                                   // blade length, where it leaves the collar, how far it curves up to its back
const BITE=[[.69,.0365],[.79,.033]],back=u=>bend(u)+.047-.012*u,frost=u=>.25+.04*Math.sin(u*27)+.028*Math.sin(u*58+1)+.12*sm(.82,1,u);          // the two bites: where on the blade and how big; the back's height; how far the sugar reaches up
let candy=null,film=null,cuts=0;
/** Inside the sweet: u runs grip to tip, v runs edge (bottom) to back. Cream ribbons twist through raspberry, with a few bubbles. */
function boiled(k){return candy||=k.canvasTex(1024,256,(g,w,h)=>{let n=5;const R=()=>(n=(n*16807)%2147483647)/2147483647;
 let G=g.createLinearGradient(0,0,0,h);G.addColorStop(0,'#ff5f86');G.addColorStop(.16,'#e02a5c');G.addColorStop(.5,'#b80f42');G.addColorStop(.8,'#d42456');G.addColorStop(1,'#ff86a2');g.fillStyle=G;g.fillRect(0,0,w,h);
 for(let x=-h;x<w+h;x+=149)for(const[o,W,c]of[[0,34,'rgba(255,246,238,.93)'],[36,9,'rgba(255,214,222,.85)'],[-13,9,'rgba(255,214,222,.85)']]){g.fillStyle=c;g.beginPath();g.moveTo(x+o,h);g.bezierCurveTo(x+o+42,h*.7,x+o+107,h*.3,x+o+149,0);g.lineTo(x+o+149+W,0);g.bezierCurveTo(x+o+107+W,h*.3,x+o+42+W,h*.7,x+o+W,h);g.fill()}      // candy stripes: each leans by exactly one stripe, so they run round the blade without a seam
 G=g.createLinearGradient(0,0,0,h);G.addColorStop(0,'rgba(255,140,165,.25)');G.addColorStop(.3,'rgba(200,16,70,.1)');G.addColorStop(.62,'rgba(150,4,48,.42)');G.addColorStop(1,'rgba(255,120,150,.3)');g.fillStyle=G;g.fillRect(0,0,w,h);
 for(let i=0;i<34;i++){const x=R()*w,y=h*(.1+R()*.6),r=1.5+R()*5;g.fillStyle='rgba(120,4,40,.35)';g.beginPath();g.arc(x+1,y+1.5,r,0,TAU);g.fill();g.fillStyle='rgba(255,170,190,.55)';g.beginPath();g.arc(x,y,r*.86,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.arc(x-r*.3,y-r*.35,r*.3,0,TAU);g.fill()}
 G=g.createLinearGradient(0,h*.06,0,h*.24);G.addColorStop(0,'rgba(255,255,255,0)');G.addColorStop(.45,'rgba(255,236,240,.2)');G.addColorStop(.6,'rgba(255,236,240,.2)');G.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=G;g.fillRect(0,h*.06,w*.64,h*.18)})}
/** Clear wrapper with pink and white stripes. u runs along the stripes' way across, v from the twist outwards. */
function foil(k){if(film)return film;const {THREE}=k,map=k.canvasTex(256,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='rgba(255,244,248,.3)';g.fillRect(0,0,w,h);for(let i=0;i<8;i++){const x=i*32;g.fillStyle='rgba(255,255,255,.9)';g.fillRect(x+2,0,13,h);g.fillStyle='rgba(255,38,92,.97)';g.fillRect(x+17,0,12,h)}g.fillStyle='rgba(255,255,255,.95)';g.fillRect(0,0,w,5)},{repeat:[1,1]});
 return film=new THREE.MeshStandardMaterial({map,transparent:true,depthWrite:false,side:THREE.DoubleSide,roughness:.16,metalness:.05,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.22})}
const half=v=>v<.12?.5*Math.sqrt(v/.12):v<.55?.5+.5*Math.sin((v-.12)/.43*Math.PI/2):v<.9?1-.13*((v-.55)/.35)**2:.87*Math.sqrt(Math.max(0,1-((v-.9)/.1)**2));
/** One slice through the blade: bottom, full height, half thickness, and how much of the height the bites have left. */
function slice(u){const tip=sm(.8,1,u),cut=u>.8?Math.sqrt(Math.max(0,1-((u-.8)/.2)**2)):1,h=Math.max(.004,(.104-.016*u)*(.1+.9*cut)),top=back(u);let left=1;
 for(const[c,r]of BITE){const z=(u-c)*LEN,q=r*r-z*z;if(q>0)left=Math.min(left,(back(c)+.005-Math.sqrt(q)+.0016*Math.abs(Math.sin(z*330))-(top-h))/h)}
 return{b:top-h,h,T:.0325*(1-.14*u)*(.3+.7*Math.sqrt(Math.max(0,1-tip*.92))),left:Math.max(.2,left)}}
const surf=(g,THREE,P,U,I,K)=>{g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));if(U)g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));if(K)g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setIndex(I);g.computeVertexNormals();return g};
/** Sweep the slices along the curve. grow > 0 = a fatter copy for the halo. */
function bladeGeo(THREE,grow=0){const M=grow?8:14,A=[],P=[],U=[],I=[],n=grow?22:34;for(let i=0;i<=n;i++)A.push(1-(1-i/n)**1.35);if(!grow)for(let i=0;i<=30;i++)A.push(.62+i/30*.235);A.sort((a,b)=>a-b);const N=A.length-1;
 const W=M*2+2;                                                               // two sides, each with its own column at the back and at the edge: the other side reads the picture upside down, that is what makes the stripes go round
 A.forEach((u,i)=>{const q=slice(u),bit=q.left<.995;for(let j=0;j<W;j++){const s=j<=M?1:-1,t=j<=M?j/M:(W-1-j)/M,w=.5-.5*Math.cos(t*Math.PI),v=w*q.left,x=q.T*half(v)*(bit&&w>.9?Math.sqrt(Math.max(0,1-((w-.9)/.1)**2)):1),c=bit?sm(.8,.97,w):0,y=v*(1-c*.9)+.02;
   P.push(s*(x+grow*Math.sin(t*Math.PI)),q.b+q.h*v+grow*(w-.5)*2,Z0-LEN*u-(i===N?grow:0));U.push(u,s>0?y:1-y)}});
 for(let i=0;i<N;i++)for(let j=0;j<W-1;j++){if(j===M)continue;const a=i*W+j,b=a+1,c=a+W,d=b+W;I.push(a,b,c,b,d,c)}
 const c=P.length/3;P.push(0,bend(1)+.03,Z0-LEN-.003-grow);U.push(1,.5);for(let j=0;j<W-1;j++)if(j!==M)I.push(N*W+j,N*W+j+1,c);const g=surf(new THREE.BufferGeometry(),THREE,P,U,I),m=g.attributes.normal;
 for(let i=0;i<=N;i++)for(const[a,b]of[[i*W+M,i*W+M+1],[i*W,i*W+W-1]]){const y=m.getY(a)+m.getY(b),z=m.getZ(a)+m.getZ(b),L=Math.hypot(y,z)||1;m.setXYZ(a,0,y/L,z/L);m.setXYZ(b,0,y/L,z/L)}return g}
/** The edge: a rough crust of sugar that reaches up both sides in waves. */
function crust(THREE,R){const N=96,M=12,P=[],I=[],W=M+1;for(let i=0;i<=N;i++){const u=.004+i/N*.975,q=slice(u),f=frost(u);for(let j=0;j<=M;j++){const t=j/M*2-1,a=Math.abs(t),v=f*a**1.3,e=(1-a**8)*(.003+.0042*R());P.push(Math.sign(t)*(q.T*half(v)+e*a),q.b+q.h*v-e*(1-a)*1.6,Z0-LEN*u+(R()-.5)*.003)}}
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*W+j,b=a+1,c=a+W;I.push(a,c,b,b,c,c+1)}return surf(new THREE.BufferGeometry(),THREE,P,null,I)}
/** A pleated fan of wrapper: starts narrow, spreads over `wide` radians towards +X, its rim cut in zigzag. */
function fan(THREE,r0,r1,wide,folds){const N=9,M=folds*4,P=[],U=[],I=[],W=M+1;for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){const t=i/N,s=j/M*2-1,z=Math.abs((j/4)%1*2-1)*2-1,r=r0+(r1-r0)*t*(1-.1*s*s)+(i===N?z*.0045:0),a=s*wide*(.35+.65*Math.sqrt(t));P.push(Math.cos(a)*r,Math.sin(a)*r,z*(.0025+.0105*t)-.014*t*t);U.push(j/M*2,1-t)}
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*W+j,b=a+1,c=a+W;I.push(a,c,b,b,c,c+1)}return surf(new THREE.BufferGeometry(),THREE,P,U,I)}
/** The twist of wrapper that sits over the end of the blade: a crinkled sleeve, and its tail (a fan all the way round). Both start at the blade's tip. */
const TIP=[0,bend(1)+.026,Z0-LEN];
function sleeve(THREE){const N=22,M=40,P=[],U=[],I=[],W=M+1;for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){const t=i/N,u=Math.min(1,.6+t*.44),q=slice(Math.min(u,.985)),a=j/M*TAU,e=sm(.8,1,t),pl=Math.sin(j/M*TAU*10+t*5)*(.0022+.002*t),rx=(q.T+.0085)*(1-e)+.0085*e+pl,ry=((back(u)-(back(u)-q.h))/2+.0095)*(1-e)+.0085*e+pl,cy=(back(u)-q.h/2)*(1-e)+(TIP[1])*e;P.push(Math.cos(a)*rx,cy+Math.sin(a)*ry-TIP[1],Z0-LEN*(.6+t*.43)-TIP[2]);U.push(j/M*2+t*.7,1-t*.96)}
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*W+j,b=a+1,c=a+W;I.push(a,b,c,b,c+1,c)}return surf(new THREE.BufferGeometry(),THREE,P,U,I)}
function tail(THREE){const N=8,M=48,P=[],U=[],I=[],W=M+1;for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){const t=i/N,z=Math.abs((j/4)%1*2-1)*2-1,a=j/M*TAU+t*.5,r=.0085+.05*t**.8+(i===N?z*.004:0)+z*.006*t;P.push(Math.cos(a)*r,Math.sin(a)*r,-.018-.056*t-z*.005*t);U.push(j/M*2,1-t)}
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*W+j,b=a+1,c=a+W;I.push(a,b,c,b,c+1,c)}return surf(new THREE.BufferGeometry(),THREE,P,U,I)}
/** One flat cord wound round the oval grip; dir = which way it winds. It weaves over and under the other one. */
function cord(THREE,dir,off,z0,z1,turns){const N=84,P=[],I=[],S=[[-1,-.5],[-.8,.7],[-.3,1],[0,.72],[.3,1],[.8,.7],[1,-.5]],K=S.length,p=new THREE.Vector3(),t=new THREE.Vector3(),n=new THREE.Vector3(),b=new THREE.Vector3(),q=new THREE.Vector3();
 const at=(f,o)=>{const a=dir*f*turns*TAU+off,lift=.0021*Math.cos(f*turns*TAU*2+(dir>0?0:Math.PI)),bulge=1-.03*Math.sin(f*Math.PI);n.set(Math.cos(a)/.0245,Math.sin(a)/.0325,0).normalize();return o.set(Math.cos(a)*.0245*bulge+n.x*lift,Math.sin(a)*.0325*bulge+n.y*lift,z0+(z1-z0)*f)};
 for(let i=0;i<=N;i++){const f=i/N;at(Math.min(1,f+.004),q);at(Math.max(0,f-.004),t);t.subVectors(q,t).normalize();at(f,p);b.crossVectors(t,n).normalize();for(const[s,h]of S)P.push(p.x+b.x*s*.0088+n.x*h*.0038,p.y+b.y*s*.0088+n.y*h*.0038,p.z+b.z*s*.0088+n.z*h*.0038)}
 for(let i=0;i<N;i++)for(let j=0;j<K-1;j++){const a=i*K+j,c=a+K;I.push(a,a+1,c,a+1,c+1,c)}return surf(new THREE.BufferGeometry(),THREE,P,null,I)}

// ---- sounds of its own: a bite into hard sugar, wrapper crinkling, the twist popping off
const crunch=v=>{for(let i=0;i<6;i++){const d=i*.014+Math.random()*.008;v.noise({f:2300+Math.random()*2600,q:2.2,t:.014,g:.75-.09*i,delay:d})}v.noise({type:'highpass',f:5600,t:.05,g:.26}).tone({f:3520,t:.09,g:.16}).tone({f:5270,t:.06,g:.08}).tone({type:'triangle',f:340,f2:170,t:.05,g:.4})},
 crinkle=v=>{for(let i=0;i<11;i++)v.noise({type:'highpass',f:3600+Math.random()*3800,q:1.5,t:.008+Math.random()*.012,g:.14+Math.random()*.26,delay:i*.03+Math.random()*.02})},
 popOff=v=>{v.tone({f:430,f2:1420,t:.05,g:.6}).noise({f:1900,q:1.2,t:.02,g:.6}).noise({type:'highpass',f:5000,f2:3000,t:.12,g:.16,delay:.02}).tone({f:3136,t:.3,g:.07,delay:.05}).tone({f:4710,t:.18,g:.035,delay:.055});for(let i=0;i<4;i++)v.noise({type:'highpass',f:4800,t:.01,g:.2,delay:.05+i*.026})};
let bit=0;const CRUMB={pos:null,kind:'shard',n:7,size:[.03,.075],speed:4.2,spread:.8,life:.9,colors:[0xff6d92,0xd42456,0xffffff,0xfff0f4]};
const bite=(e,vol)=>{if(e.def?.id!=='SweetSlice'||!e.melee||!e.pos)return;const n=performance.now();if(n-bit<60)return;bit=n;playFn(crunch,{pos:e.a?.isMe?null:e.pos,vol,life:.5});CRUMB.pos=e.pos;G.fx?.particles?.burst?.(CRUMB)};
bus.on('hit',e=>bite(e,.55));bus.on('impact',e=>bite(e,.6));
// ---- its little plays, in seconds. fly = when the wrapper goes, tw = turns of its tail, on = how far it still has to come, b and d = the sword's own lean and dip
const DRAW={T:.62,fly:.2,tw:[[0,0],[.05,-.5,'out'],[.2,7,'in']],on:[[0,0]],b:[[0,0],[.18,.05],[.24,-.09,'out'],[.45,0,'back']],d:[[0,0],[.19,.006],[.23,-.014,'snap'],[.45,0]]},
 BORED={T:3.1,fly:2.55,tw:[[0,-3],[.45,-1.5],[.62,-1.5],[.86,-6.5,'snap'],[.95,-6.5],[1.18,-12,'snap'],[2.3,-12],[2.36,-12.6,'out'],[2.55,-3,'in']],on:[[0,1],[.42,.06,'io'],[.52,0,'in']],b:[[0,0],[.5,0],[.56,.05,'out'],[.7,0],[.8,-.05,'out'],[.95,0],[1.12,-.06,'out'],[1.3,0],[1.55,.05],[1.8,-.03],[2.05,.03],[2.3,0],[2.52,.06],[2.58,-.1,'snap'],[2.85,0,'back']],d:[[0,0],[.5,0],[.55,-.012,'snap'],[.75,0],[2.5,.006],[2.57,-.016,'snap'],[2.85,0]]},
 POP={T:.42,fly:0,tw:[[0,0],[.3,6,'out']],on:[[0,0]]},go=(f,n)=>{f.act=n;f.at=0},say=(f,a,vol)=>{if(f.mine)playFn(a,{vol,life:.8})};

export default {id:'SweetSlice',name:'Sweet Slice',desc:'Wide sweeping cuts\naim to block and bat shots back',tier:2,cls:'melee',
 auto:false,aim:'zoom',recoil:[0,0],rpm:176,damage:84,head:1,mag:1,reload:1,equip:.3,spread:0,pellets:1,knock:1.3,range:2.9,move:1.15,
 proj:{kind:'melee',color:HOT},melee:{reach:2.9,arc:100,time:0.34,style:'slash'},
 hip:[.285,-.215,-.47],hipRot:[.84,.36,-.56],adsDist:.4,zoom:.86,kick:1.1,
 build(k){const {C,THREE,rbox,cyl,ball,extrude,lathe,tube,mesh,plastic,matte,mat,bake}=k,g=new THREE.Group(),all=new THREE.Group(),s=new THREE.Group(),H=Math.PI/2;g.add(all);let n=9;const R=()=>(n=(n*16807)%2147483647)/2147483647;
  const brass=mat(0xf2b13c,{rough:.26,metal:.75}),dark=mat(0xa8691f,{rough:.45,metal:.6}),navy=mat(C.navy,{rough:.62}),cream=matte(C.cream),char=plastic(C.charcoal),berry=mat(0xd42456,{rough:.12,clear:1}),sugar=mat(0xfffaf6,{rough:.62,flat:true,glow:.16}),oval=(r1,r2,h)=>cyl(r1,r2,h,28).rotateX(-H),ring=(R,r,n=20)=>new THREE.TorusGeometry(R,r,7,n);
  // hilt: cream core, two pairs of navy cords woven over it, brass caps, a little brass sweet under the wrap, a raspberry drop for a pommel
  s.add(mesh(oval(.0215,.0215,.235),cream,0,0,.055,0,0,0,[1,1.36,1]));
  for(const o of[0,Math.PI])s.add(mesh(cord(THREE,1,o,-.05,.165,2.5),navy),mesh(cord(THREE,-1,o,-.05,.165,2.5),navy));
  for(const x of[-1,1]){s.add(mesh(ball(.0095,12),brass,x*.0262,0,.055,0,0,0,[.62,1,1.25]));for(const z of[-1,1])s.add(mesh(extrude([[0,0],[.009,.0085],[.0075,0],[.009,-.0085]],.003,.0012,1),brass,x*.0262,0,.055+z*.0095,0,z*-H))}
  s.add(mesh(oval(.0275,.0265,.026),brass,0,0,-.058,0,0,0,[1,1.32,1]),mesh(ring(.0265,.0034),dark,0,0,-.048,0,0,0,[1,1.32,1]),
   mesh(lathe([[.0265,-.008],[.0285,-.004],[.0292,.004],[.029,.017],[.0255,.026],[.0215,.03]],28).rotateX(H),brass,0,0,.168,0,0,0,[1,1.32,1]),mesh(ring(.0282,.003),dark,0,0,.165,0,0,0,[1,1.32,1]),mesh(ball(.0225,20),berry,0,0,.194,0,0,0,[1,1.3,.72]));
  // guard: a small four-lobed brass plate with a raised rim, four windows and sugar pearls
  const lobe=(R,w,n=36)=>{const S=new THREE.Shape();for(let i=0;i<=n;i++){const a=i/n*TAU,r=R*(1+w*Math.cos(a*4));S[i?'lineTo':'moveTo'](Math.cos(a)*r*.94,Math.sin(a)*r*1.06)}return S},plate=lobe(.064,.075),rim=lobe(.069,.075,72);
  for(let i=0;i<4;i++){const a=i*H+H/2,p=new THREE.Path();p.absellipse(Math.cos(a)*.0405,Math.sin(a)*.045,.0085,.012,0,TAU,true,a+H);plate.holes.push(p)}
  rim.holes.push(new THREE.Path(lobe(.0555,.075).getPoints().reverse()));
  s.add(mesh(extrude(plate,.012,.003,1),dark,0,0,-.082),mesh(extrude(rim,.02,.0055,2),brass,0,0,-.082));
  for(let i=0;i<4;i++){const a=i*H;for(const z of[-1,1])s.add(mesh(ball(.0078,10),cream,Math.cos(a)*.0455,Math.sin(a)*.05,-.082+z*.009,0,0,0,[1,1,.6]))}
  // collar: a navy socket with brass lips, the wrapper is knotted round it
  s.add(mesh(rbox(.06,.114,.044,.02,3),navy,0,-.005,-.11),mesh(rbox(.071,.124,.015,.0074,3),brass,0,-.005,-.133));for(const x of[-1,1])s.add(mesh(ball(.0125,14),brass,x*.032,-.003,-.112,0,0,0,[.7,1,1]));
  // the edge: sugar, with the bigger crystals stuck in it
  s.add(mesh(crust(THREE,R),sugar));for(let i=0;i<120;i++){const u=.02+R()*.93,q=slice(u),v=frost(u)*(R()<.45?.86+R()*.3:R()*.9),x=(R()<.5?-1:1)*(q.T*half(v)+.0012),c=.0018+R()*.0032;s.add(mesh(new THREE.OctahedronGeometry(c),sugar,x,q.b+q.h*v-(v<.05?.003:0),Z0-LEN*u,R()*3,R()*3,R()*3,[1,1,1.5]))}
  all.add(bake(s));
  // blade: one moulded piece of candy; a soft halo only while it is hot
  const U={uPulse:{value:-1},uHeat:{value:0}},tex=boiled(k),bm=new THREE.MeshPhysicalMaterial({map:tex,color:0xead2d9,roughness:.2,clearcoat:1,clearcoatRoughness:.07,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.24});
  bm.onBeforeCompile=S=>{Object.assign(S.uniforms,U);S.fragmentShader='uniform float uPulse,uHeat;\n'+S.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   {float u=vEmissiveMapUv.x,a=(u-uPulse)*7.+vEmissiveMapUv.y*1.6;float surge=exp(-a*a);vec3 n=normalize(normal);float rim=1.-abs(dot(n,normalize(vViewPosition)));
   totalEmissiveRadiance*=1.+.7*rim*rim+surge*.8+uHeat*.3;totalEmissiveRadiance+=vec3(.9,.1,.16)*(uHeat*.16+surge*.08);}`)};       // light gathers at the rim, as in real boiled sugar
  bm.customProgramCacheKey=()=>'sweetslice';
  const hm=new THREE.ShaderMaterial({uniforms:{uC:{value:new THREE.Color(HOT)},uHeat:U.uHeat},transparent:true,depthWrite:false,
   vertexShader:'varying vec3 vN,vV;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
   fragmentShader:'uniform vec3 uC;uniform float uHeat;varying vec3 vN,vV;void main(){float f=max(0.,dot(normalize(vN),normalize(vV)));gl_FragColor=vec4(uC*(1.+uHeat*.5),f*f*f*min(.2,.2*uHeat));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  const blade=mesh(bladeGeo(THREE),bm),halo=new THREE.Mesh(bladeGeo(THREE,.02),hm);halo.renderOrder=2;halo.visible=false;all.add(blade,halo);
  // the wrapper: two bows at the collar for good, and the twist over the tip that comes and goes
  const fm=foil(k),bows=[-1,1].map(x=>{const o=new THREE.Group(),m=mesh(fan(THREE,.008,.1,.84,8),fm);o.position.set(x*.032,-.003,-.113);if(x<0)m.rotation.z=Math.PI;m.castShadow=false;m.renderOrder=3;o.add(m);all.add(o);return o});
  const cap=new THREE.Group(),end=mesh(tail(THREE),fm),body=mesh(sleeve(THREE),fm);end.castShadow=body.castShadow=false;end.renderOrder=body.renderOrder=3;cap.add(body,end);cap.position.set(...TIP);cap.visible=false;all.add(cap);
  // lucky bell on a red string, tied to the guard's lower left lobe; it hangs along -Y and swings for real
  const L=.075,ch=new THREE.Group(),red=matte(C.red);ch.add(mesh(ring(.008,.0032,12),red,0,0,0,0,H),mesh(tube([[0,-.006,0],[.002,-.025,.001],[-.001,-.045,0],[0,-L+.012,0]],.0034,10),red),
   mesh(ball(.0075,10),red,0,-.022,0),mesh(ring(.006,.0022,10),dark,0,-L+.011,0),mesh(ball(.0195,16),brass,0,-L-.012,0),mesh(ring(.0195,.0026,16),dark,0,-L-.012,0,H),mesh(rbox(.005,.014,.03,.002,1),char,0,-L-.026,0),mesh(ball(.0055,8),char,0,-L-.023,0));
  const bell=bake(ch);bell.position.set(-.05,-.046,-.07);all.add(bell);
  const V=THREE.Vector3;g.userData.muzzle=new V(0,.075,Z0-LEN);g.userData.sight=new V(0,.12,0);
  g.userData.fx={U,all,blade,halo,bows,cap,end,bell,heat:0,last:-1,was:0,act:0,at:0,rest:0,next:7,spun:0,shine:9,open:1,openV:0,sway:0,swayV:0,mine:false,p:new V(),o:new V(),pv:new V(),v0:new V(),r:new V(0,-1,0),w:new V(),q:new THREE.Quaternion(),d:new V(),dn:new V(0,-1,0),L};return g},
 anim(g,s,dt){const f=g.userData.fx,U=f?.U;if(!U?.uHeat)return;const first=f.last<0,gap=s.t-f.last,fresh=!first&&(gap>.35||gap<0);f.last=s.t;dt=Math.min(dt||.016,.05);
  if(fresh){f.mine=false;for(let o=g;o;o=o.parent)if(o.name==='viewmodel')f.mine=true;f.rest=0;f.shine=9;f.openV=f.sway=f.swayV=0;if(s.fire>.5){f.act=0;f.open=1}else{go(f,1);f.open=.25}}                                                      // just drawn: still in its wrapper
  if(s.fire>f.was+.2){f.heat=Math.min(1,f.heat+.24);f.rest=0;f.shine=9;if(f.act===2&&f.at>.4&&f.at<BORED.fly||f.act===1&&f.at<DRAW.fly){go(f,3);say(f,popOff,.3)}else if(f.act===2&&f.at<=.4)f.act=0}else f.heat=Math.max(0,f.heat-dt*(s.spin>.4?.12:.42));f.was=s.fire;   // every slash stokes it, resting cools it
  f.rest+=dt;if(!f.act&&f.rest>f.next){f.rest=0;f.next=rnd(10,16);go(f,2)}
  let lean=0,dip=0;const P=f.act===1?DRAW:f.act===2?BORED:f.act===3?POP:null,c=f.cap;
  if(P){const t0=f.at,t=f.at+=dt,F=P.fly;if(P.b)lean=track(t,P.b);if(P.d)dip=track(t,P.d);
   if(f.act===1&&t<F)lean+=.02*rattle(t,.04,F,4);if(f.act===2){if(t0<.62&&t>=.62||t0<.95&&t>=.95)say(f,crinkle,.2);if(t0<.52&&t>=.52){f.openV-=5}f.open=Math.min(f.open,1-.55*sm(.5,1.2,t)*(1-sm(F-.01,F,t)))}
   if(t0<F&&t>=F||f.act===3&&t0===0){f.openV=11;f.open=Math.max(.3,f.open);f.shine=0;f.swayV+=9;if(f.act!==3)say(f,popOff,f.act===1?.26:.3)}
   const u=seg(t,F,F+.3),e=1-(1-u)**2,on=track(t,P.on);c.visible=u<1;
   c.position.set(TIP[0]+.15*on*on+.24*e,TIP[1]+.17*on+.24*e-.15*u*u,TIP[2]-.2*on-.09*e);c.rotation.set(-1.9*u-.9*on,2.6*u,.5*on);c.scale.setScalar(Math.max(.001,(1-.75*on)*(1+.35*Math.sin(Math.PI*Math.min(1,u*1.6))*(u<.62?1:0))*(1-u**4)));f.end.rotation.z=track(t,P.tw);
   if(t>=P.T){f.act=0;f.rest=0}}
  else{c.visible=false;c.scale.setScalar(1e-4)}                                                                          // size nothing: hold.js measures the resting sword, hidden parts too
  // the bows puff open with a spring, and flutter when it is swung
  g.updateWorldMatrix(true,false);f.p.copy(f.bell.position).applyMatrix4(g.matrixWorld);
  if(first||fresh||f.o.lengthSq()===0||f.p.distanceToSquared(f.o)>4){f.o.copy(f.p);f.v0.set(0,0,0);f.r.set(0,-1,0);f.w.set(0,0,0)}
  f.pv.subVectors(f.p,f.o).divideScalar(dt);f.o.copy(f.p);f.d.subVectors(f.pv,f.v0).divideScalar(dt).clampLength(0,70);f.v0.copy(f.pv);
  const e=g.matrixWorld.elements,push=(f.d.x*e[8]+f.d.y*e[9]+f.d.z*e[10])/(Math.hypot(e[8],e[9],e[10])||1),aim=f.act===2&&f.at>.5&&f.at<BORED.fly?f.open:1;
  f.openV+=((aim-f.open)*260-f.openV*11)*dt;f.open+=f.openV*dt;if(f.open<.2){f.open=.2;f.openV=Math.max(0,f.openV)}f.swayV+=(-f.sway*150-f.swayV*7-push*1.4)*dt;f.sway=Math.max(-.8,Math.min(.8,f.sway+f.swayV*dt));
  const o=f.open,fl=.03*Math.sin(s.t*2.3)+f.sway;for(let i=0;i<2;i++){const b=f.bows[i],x=i?1:-1;b.scale.set(.55+.45*o,o,.7+.3*o);b.rotation.set(0,x*(-.28-fl*.9),x*.1*Math.sin(s.t*1.7+i))}
  f.shine+=dt;U.uHeat.value=Math.min(1.2,f.heat+s.fire*.35);U.uPulse.value=s.fire>.01?1.15-s.fire*1.2:f.shine<.6?-.15+f.shine/.6*1.4:-1;f.halo.visible=U.uHeat.value>.04;
  const w=1+.1*s.fire;f.blade.scale.set(w,1,1);f.all.rotation.set(dip*2,0,lean);f.all.position.y=dip;
  // the bell: a pendulum in world space, so turning, jumping and slashing all throw it about
  f.w.addScaledVector(f.d,-dt*4.5);f.w.y-=9.8*dt*8;f.w.multiplyScalar(Math.exp(-dt*3.2));f.w.addScaledVector(f.r,-f.w.dot(f.r)).clampLength(0,16);
  f.r.addScaledVector(f.w,dt).normalize();g.getWorldQuaternion(f.q).invert();f.d.copy(f.r).applyQuaternion(f.q);f.bell.quaternion.setFromUnitVectors(f.dn,f.d)},
 fire(v){const n=cuts++%3,p=[1,1.14,.86][n];                               // three cuts, three pitches, like the three swings on screen
  v.noise({type:'highpass',f:5200,f2:2600,t:.035,g:.32}).noise({f:1300*p,f2:5600*p,q:1.3,t:.17,g:.42,a:.035}).noise({f:7200,f2:3000,q:5,t:.26,g:.12,delay:.07,a:.02})
   .tone({f:2093*p,t:.13,g:.26,delay:.012}).tone({f:3322*p,t:.09,g:.13,delay:.012}).tone({f:5480*p,t:.05,g:.07,delay:.012}).tone({type:'triangle',f:620*p,f2:240*p,t:.12,g:.2,a:.01})      // tink: a spoon against candy glass
   .thump(.6,120*p,.13,.05).tone({f:3136*p,t:.34,g:.05,delay:.1}).tone({f:4710*p,t:.2,g:.028,delay:.105})}};
