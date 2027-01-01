// Things on the floor you use: summoning circles (Rounds), jump pads and first-aid tins. Models, idle motion, rules.
// Live state for bots and HUD: level.shrines[i] / level.healths[i] get {ready,left,def}; seat.near={def,ready,left,weaker,eta,close,slip} while that person can have the gun of a circle by pressing now (G.near = the first person's).
import * as K from '../kit.js';
import {surface} from '../surfaces.js';
import {WEAPONS,TIERS} from '../weapons/index.js';
import {fuse,melt} from '../level.js';import {rollGun} from './odds.js';
import {G} from './state.js';import {worldGun} from './viewmodel.js';import {onePiece} from './puppet.js';import {Flock} from '../fx/flock.js';
import {OLD,now,bus,clamp,damp,lerp,smooth,easeOutBack,rand,TAU,Spring,sendTop,sendAll} from '../util.js';import {seatOf} from './seats.js';
const {THREE,C,mesh,group,rbox,cyl,ball,torus,lathe,extrude,tube,mat,plastic,matte,metal}=K;
export const REFILL=12,HEAL_TIME=15,HEAL=50;
const SWAP=1.8,SLOWER=1.3,SLOWEST=5,CALM=3,STAND=1,GRACE=.18,REACH=1.45,GRAB=2.3,HIGH=2,LOW=1,EARLY=.35,LATE=.35,AHEAD=4.2,RUNES=12,PIPS=15,WAKE=9;                 // WAKE: a person this near (m) wakes an empty circle: its clock runs 3 times as fast, 6 times while they stand in it. Not for the one who just emptied it, not while a rival stands in it
// SWAP: seconds a gun hangs there. Every gun you let pass hangs SLOWER times longer than the last (SLOWEST at most), so waiting for the best one costs more and more; back to normal once nobody has stood there for CALM seconds. REACH: standing in it (m): the clock slows down, a bot helps itself. STAND: s in there without shooting. GRACE: pressed just as it changed, you get the one you were looking at
// Taking a gun in passing: one tap is enough within GRAB m of the middle (from LOW m below to HIGH m above), from EARLY s before you get there until LATE s after you left, whatever your legs and hands are doing. Whoever runs towards it sees the button from AHEAD m on, and where the button shows, a tap counts
let give=null;import('./combat.js').then(m=>give=m.giveWeapon).catch(e=>console.warn('shrine: no combat',e.message));
const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),Q2=new THREE.Quaternion(),E=new THREE.Euler(),P=new THREE.Vector3(),S=new THREE.Vector3(),D=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),X=new THREE.Vector3(1,0,0),col=new THREE.Color(),TINT=new THREE.Color(),B=new THREE.Vector3();
const DARK=new THREE.Color(0x2a2622),AMBER=new THREE.Color(0xffa21f),MINT=new THREE.Color(0x35e07c),EMBER=new THREE.Color(0xc8431c),TIERC=TIERS.map(t=>new THREE.Color(t.c));
TIERC[0].set(0xffc878);TIERC[1].set(0x1f86f0);TIERC[2].set(0x9a3fe0);TIERC[3].set(0xff6a10);TIERC[4].set(0xff3f94);
const puff=o=>G.fx.particles?.burst?.(o);

// ---------- drawing tools ----------
/** Many copies of one toy part, in up to three shapes: near, middle, far. Before every view the copies that stand in the picture are packed to the front of the shape that fits their distance; the rest costs nothing.
 *  The body that only throws a shadow is always there with all copies (its shadow may fall into the picture from outside), but never drawn itself. per: copies that belong to one spot. */
const OLDST=OLD('stands'),LOD=OLDST?[8,18]:[8,12,18],SHADE=24,hush=m=>{let n=0;m.onBeforeRender=()=>{n=m.count;m.count=0};m.onAfterRender=()=>{m.count=n}},hyp=(x,z)=>Math.sqrt(x*x+z*z);
/** The same for a single body: in the picture it has no corners. */
const mute=m=>{const g=m.geometry;m.onBeforeRender=()=>g.setDrawRange(0,0);m.onAfterRender=()=>g.setDrawRange(0,Infinity)};
/** The shadow of what never moves belongs into the arena's own shadow map, which engine.js (_bakeSun) draws once: the body is there only while that happens, and only in a mode that has circles. SHADE: metres from which the shadows of what does move are left out. */
const nail={on:true,all:[]},fix=I=>{let c=true;Object.defineProperty(I,'castShadow',{configurable:true,get:()=>c,set(v){c=v;I.visible=v&&nail.on}});nail.all.push(I);return I};
class Copies{constructor(shapes,n,parent,{per=1,tint=false,still=false,floor=null}={}){this.n=n;this.per=per;this.at=new Float32Array(n*16);this.tint=tint?new Float32Array(n*3):null;this.v=1;this.done=0;this.was=new Int8Array(n/per).fill(-2);this.m=[];this.sh=null;
  this.L=shapes.map((g,l)=>{if(l&&g===shapes[l-1])return null;let M=null,K=null;return g.children.filter(c=>c.material!==ghost).map(c=>{const I=new THREE.InstancedMesh(c.geometry,c.material,n);if(M)I.instanceMatrix=M;else M=I.instanceMatrix.setUsage(THREE.DynamicDrawUsage);if(tint)I.instanceColor=K||=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3).setUsage(THREE.DynamicDrawUsage);
    I.receiveShadow=true;I.frustumCulled=false;I.boundingSphere=BALL;parent.add(I);this.m.push(I);return I})});
  const b=shapes[0].children.find(c=>c.material===ghost);if(b){const I=this.sh=new THREE.InstancedMesh(b.geometry,ghost,n);I.castShadow=true;I.frustumCulled=false;I.boundingSphere=BALL;if(!still)I.instanceMatrix.setUsage(THREE.DynamicDrawUsage);hush(I);this.m.push(I);if(floor&&still&&!OLDST){floor.add(fix(I));this.floor=true}else parent.add(I)}
  this.few=!!this.sh&&!this.floor&&!OLDST;this.cv=0;this.cw=new Int8Array(n/per).fill(-1)}
 set(i,m){m.toArray(this.at,i*16);this.v++;if(this.sh&&!this.few){this.sh.setMatrixAt(i,m);this.sh.instanceMatrix.needsUpdate=true}}
 color(i,c){c.toArray(this.tint,i*3);this.v++}
 /** near[spot] = its shadow can fall into the picture: only those bodies go into the shadow map of the moving things. */
 cast(near){if(!this.few)return;let same=this.cv===this.v;for(let i=0;i<near.length;i++)if(this.cw[i]!==near[i]){this.cw[i]=near[i];same=false}if(same)return;this.cv=this.v;const I=this.sh,A=I.instanceMatrix.array,p=this.per;let c=0;
  for(let s=0;s<near.length;s++)if(near[s])for(let i=s*p;i<s*p+p;i++,c++)for(let j=0;j<16;j++)A[c*16+j]=this.at[i*16+j];I.count=c;I.visible=c>0;if(c)sendTop(I.instanceMatrix,c)}
 /** pick[spot] = which shape it wears in this view, -1 = not in the picture. */
 view(pick){let same=this.done===this.v;for(let i=0;i<pick.length;i++)if(this.was[i]!==pick[i]){this.was[i]=pick[i];same=false}if(same)return;this.done=this.v;const p=this.per;
  for(let l=0;l<this.L.length;l++){const M=this.L[l];if(!M?.length)continue;let last=l;while(this.L[last+1]===null)last++;const at=M[0].instanceMatrix,k=M[0].instanceColor;let c=0;
   for(let s=0;s<pick.length;s++)if(pick[s]>=l&&pick[s]<=last)for(let i=s*p;i<s*p+p;i++,c++){for(let j=0;j<16;j++)at.array[c*16+j]=this.at[i*16+j];if(k)for(let j=0;j<3;j++)k.array[c*3+j]=this.tint[i*3+j]}
   for(const I of M){I.count=c;I.visible=c>0}if(c){sendTop(at,c);if(k)sendTop(k,c)}}}
 /** Everything at once in every shape: for the warm-up behind the loading picture. */
 whole(){this.done=0;for(const M of this.L){if(!M?.length)continue;M[0].instanceMatrix.array.set(this.at);sendAll(M[0].instanceMatrix);if(this.tint){M[0].instanceColor.array.set(this.tint);sendAll(M[0].instanceColor)}for(const I of M){I.count=this.n;I.visible=true}}if(this.few){this.cv=0;this.sh.instanceMatrix.array.set(this.at);sendAll(this.sh.instanceMatrix);this.sh.count=this.n;this.sh.visible=true}}
 dispose(){if(this.floor)this.sh.removeFromParent();for(const I of this.m)I.dispose()}}
const BALL=new THREE.Sphere(new THREE.Vector3(),1e3);
/** All spots of a map. three.js asks before every view it draws (isLOD), so six people each get their own choice. */
const FR=new THREE.Frustum(),VP=new THREE.Matrix4(),BS=new THREE.Sphere();
class Spots extends THREE.Object3D{constructor(){super();this.isLOD=this.autoUpdate=true;this.kinds=[];this.flock=null;this.sent=-1}
 /** All that is far away in one body, see fx/flock.js. Last of the children: by then every gun knows how far away it is. */
 gather(){const guns=[];for(const id in shows){const t=shows[id]?.userData.tiny;if(t?.main)guns.push([id,t.main.geometry])}this.flock=new Flock(this.kinds,guns);this.add(this.flock);this.flock.lay(a=>G.renderer?.dropAttribute(a)).catch(e=>console.warn('flock',e.message))}
 kind(list,r,insts){this.kinds.push({list,r,insts,pick:new Int8Array(list.length),near:new Uint8Array(list.length)})}
 update(c){const F=this.flock;if(F){F.clear();if(this.sent!==ticks.n){this.sent=ticks.n;F.sync(G.renderer,put=>{for(const s of shrines)if(s.obj)put(s.id,s.obj.userData.tiny?.main?.matrixWorld||s.obj.matrixWorld)})}}if(!c.isPerspectiveCamera){for(const k of this.kinds){k.pick.fill(-1);for(let i=0;i<k.list.length;i++){const s=k.list[i];let n=OLDST?1:0;for(const q of G.seats){const e=q.camera?.position;if(e&&Math.sqrt((e.x-s.mid.x)**2+(e.y-s.mid.y)**2+(e.z-s.mid.z)**2)<SHADE)n=1}k.near[i]=n;if(s.obj)shade(s,n)}for(const I of k.insts){I.view(k.pick);I.cast(k.near)}}return}                 // a map drawn from above, or only shadows: the shadow bodies are there anyway
  FR.setFromProjectionMatrix(VP.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));const e=c.matrixWorld.elements,zoom=Math.min(1,Math.tan(c.fov*Math.PI/360)/.7)/high(c);
  const Q=I.runes;let far=0,lit=0;for(const k of this.kinds){for(let i=0;i<k.list.length;i++){const s=k.list[i];BS.center.copy(s.mid);BS.radius=k.r;const m=Math.sqrt((e[12]-s.mid.x)**2+(e[13]-s.mid.y)**2+(e[14]-s.mid.z)**2);let l=-1;if(FR.intersectsSphere(BS)){const d=(m-1)*zoom;l=0;while(l<LOD.length&&d>=LOD[l])l++;if(l&&G.engine?.thrift&&!now('thrift'))l=LOD.length;s.seen=ticks.n;s.far=l}if(F&&l===LOD.length){if(k.list!==shrines||ring.visible)F.show(k,i,m-k.r);k.pick[i]=-1}else k.pick[i]=l;if(s.runes){if(Q){s.runes.visible=l===0;if(l>0)far|=1<<i;if(l>=0)lit|=1<<i}else s.runes.geometry=protos.runes[l<1?0:1]}
   if(!OLDST){let n=0;if(m<SHADE){BS.radius=k.r+3;n=l>=0||FR.intersectsSphere(BS)?1:0}k.near[i]=n;if(s.obj)shade(s,n)}}for(const I of k.insts){I.view(k.pick);I.cast(k.near)}}if(Q){Q.show(far);I.light.show(lit)}}
 whole(){for(const k of this.kinds)for(const I of k.insts)I.whole();this.flock?.whole();if(I.runes){I.runes.show(-1);I.light.show(-1)}}}
const shade=(s,n)=>{const h=s.obj.userData.sh;if(h)h.visible=!!n};
/** A gun on show: every screw near you, a simple cast of it further away, a few hundred triangles across the map. */
class Pick extends THREE.Object3D{constructor(full,plain,tiny){super();this.isLOD=this.autoUpdate=true;this.full=full;this.plain=plain;this.tiny=tiny;plain.visible=false;this.add(full,plain);if(tiny){tiny.visible=false;this.add(tiny)}}
 update(c){if(!c.isPerspectiveCamera)return;const a=c.matrixWorld.elements,b=this.matrixWorld.elements,away=Math.sqrt((a[12]-b[12])**2+(a[13]-b[13])**2+(a[14]-b[14])**2),d=away*Math.min(1,Math.tan(c.fov*Math.PI/360)/.7)/high(c),far=d>GUNFAR,off=far&&!!this.tiny&&(d>GUNOFF||!!this.tiny.one&&!!G.engine?.thrift&&!now('thrift'));this.full.visible=!far;this.plain.visible=far&&!off;if(this.tiny){this.tiny.visible=off;const F=root?.flock,m=this.tiny.main;if(m){m.visible=!F;if(off&&F)F.showGun(this.id_,away-.5)}}}}
/** In a view of half the height everything is half as large, so the simpler shapes may come twice as near. */
const high=OLD('tall')?()=>1:c=>c.userData.tall||1;
const GUNFAR=7,GUNOFF=14,plainOf=(g,cell)=>{const o=new THREE.Group();for(const c of g.children)if(c.material!==ghost){const m=new THREE.Mesh(c.geometry,c.material);m.castShadow=false;o.add(m)}return fuse(o,{cell})},shapesOf=(g,a,b)=>OLDST?[g,plainOf(g,a),plainOf(g,b)]:[g,plainOf(g,a),plainOf(g,a*1.9),plainOf(g,b)];
/** Lathe for things seen from above: profile runs from the middle outward and down. */
const top=(p,n)=>lathe(p.reverse(),n);
/** Lamp plastic: the copy's colour is its light. Dark colour = switched off. */
const lamp=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.35});lamp.name='lamp';
lamp.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#ifdef USE_COLOR\nfloat L=max(vColor.r,max(vColor.g,vColor.b));diffuseColor.rgb*=.75;totalEmissiveRadiance+=vColor.rgb*smoothstep(.1,.9,L)*.85;\n#endif\n')};
/** Rune light: vertices carry aIdx (which rune); uFill runes are lit, a slow wave runs round the ring. */
function runeMat(){const u={uFill:{value:RUNES},uTime:{value:0},uCol:{value:new THREE.Color()},uFlash:{value:0},uShow:{value:0}},m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.4});m.userData.u=u;m.customProgramCacheKey=()=>'shrineRune';
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aIdx;varying float vI;\n#ifdef LIT\nattribute vec4 aA,aC;flat varying vec4 vA,vC;uniform int uShow;\n#endif').replace('#include <begin_vertex>','#include <begin_vertex>\nvI=aIdx;').replace('#include <project_vertex>','#include <project_vertex>\n#ifdef LIT\nvA=aA;vC=aC;if((uShow>>gl_InstanceID&1)==0)gl_Position=vec4(2.,2.,2.,1.);\n#endif');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vI;\n#ifdef LIT\nflat varying vec4 vA,vC;\n#define uFill vA.x\n#define uTime vC.w\n#define uFlash vA.y\n#define uCol vC.xyz\n#else\nuniform float uFill,uTime,uFlash;uniform vec3 uCol;\n#endif')
   .replace('#include <color_fragment>','float lit=smoothstep(0.,.35,uFill-vI);float fresh=lit*exp(-3.*max(0.,uFill-vI-.35))*step(uFill,11.99);diffuseColor.rgb=mix(vec3(.07,.065,.06),uCol*.55,lit);')
   .replace('#include <emissivemap_fragment>','float wave=.72+.5*pow(.5+.5*sin(uTime*1.9-vI*.5236),3.);totalEmissiveRadiance+=mix(uCol,vec3(1.,.95,.85),clamp(fresh+uFlash,0.,1.)*.6)*lit*(1.05*wave+fresh*2.5+uFlash*3.);')};return m}
/** All the light of a circle in one mesh and one draw: the soft column (aK 0), rings that run over the stones (aK 1, uv.y = metres from the middle) and the glow behind the gun (aK 2, always turned to whoever looks).
 *  What it says, without a word: a ring that closes in = come and touch me · a glow on the gun when it arrives · a ring that bursts outward = taken, or a new gun is here · a dull ember rim = not now.
 *  uR where the ring is (m), uP how strong it is, uIn somebody stands in reach, uGun glow of the gun, uOut the burst 0..1, uNo the ember. Rings darken the stone under them a little, so they read in bright sun too. */
function lightMat(){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
 uniforms:{uCol:{value:new THREE.Color()},uTime:{value:0},uA:{value:1},uFl:{value:0},uR:{value:9},uP:{value:0},uIn:{value:0},uGun:{value:0},uOut:{value:1},uNo:{value:0},uShow:{value:0}},
 vertexShader:`attribute float aK;varying vec2 vU;varying float vF,vK;
#ifdef LIT
attribute vec4 aA,aB,aC;flat varying vec4 vA,vB,vC;uniform int uShow;
#define uFl aA.y
#define uGun aB.y
#define uIn aB.x
#define MV modelViewMatrix*instanceMatrix
#else
uniform float uFl,uGun,uIn;
#define MV modelViewMatrix
#endif
void main(){vU=uv;vK=aK;vF=1.;vec4 p;if(aK>1.5){p=MV*vec4(0.,.05,0.,1.);float k=.8+.25*uGun+uIn*.6,b=.3+.25*uIn;p.xy+=position.xy*k;p.z-=b;vF=smoothstep(-1.02,-.3,.05+position.y*k*viewMatrix[1][1]-b*viewMatrix[1][2]);}
  else{vec3 q=position;if(aK<.5)q.xz*=1.+uFl*.5;p=MV*vec4(q,1.);vF=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));}gl_Position=projectionMatrix*p;
#ifdef LIT
vA=aA;vB=aB;vC=aC;if((uShow>>gl_InstanceID&1)==0)gl_Position=vec4(2.,2.,2.,1.);
#endif
}`,
 fragmentShader:`varying vec2 vU;varying float vF,vK;
#ifdef LIT
flat varying vec4 vA,vB,vC;
#define uCol vC.xyz
#define uTime vC.w
#define uA vA.x
#define uR vA.z
#define uP vA.w
#define uIn vB.x
#define uGun vB.y
#define uOut vB.z
#define uNo vB.w
#else
uniform vec3 uCol;uniform float uTime,uA,uR,uP,uIn,uGun,uOut,uNo;
#endif
  float line(float r,float at,float w){r=(r-at)/w;return exp(-r*r);}
  void main(){vec3 c;float over=0.;const vec3 STAR=vec3(1.,.9,.7),GOLD=vec3(1.,.62,.24);
  if(vK<.5){float s=.75+.25*sin(vU.x*25.13+uTime*1.3)*sin(vU.x*43.98-uTime*.9),a=pow(1.-vU.y,1.8)*smoothstep(0.,.06,vU.y)*pow(vF,1.6)*s*uA;c=mix(uCol,STAR,.35*uGun)*a*a*(.55+.5*uGun);}
  else if(vK<1.5){float r=vU.y,edge=1.-smoothstep(2.2,2.48,r),head=line(r,uR,.055),tail=step(uR,r)*exp(-(r-uR)*2.8)*.5;
   vec2 g=vec2(vU.x*96.,r*13.),f=fract(g)-.5;float h=fract(sin(dot(floor(g),vec2(12.99,78.23)))*43758.5),dust=step(.84,h)*exp(-dot(f,f)*46.)*(.5+.5*sin(uTime*5.+h*50.));
   float rim=line(r,1.6,.045)*uIn*(.55+.45*uGun),o=line(r,mix(.3,2.4,1.-(1.-uOut)*(1.-uOut)),.09)*(1.-uOut),no=(line(r,1.6,.06)+.35*line(r,.95,.05))*uNo;
   c=(mix(GOLD,STAR,head)*(head*2.+tail*.9)+STAR*dust*(tail*4.+head*2.))*uP+uCol*tail*uP*.5+mix(GOLD,STAR,.4)*rim*1.8+mix(mix(uCol,GOLD,.5),STAR,.4)*o*2.4+vec3(.9,.16,.03)*no*1.7;c*=edge;
   over=clamp((head*.75+tail*.35)*uP+rim*.6+o*.6+no*.75,0.,.8)*edge;}
  else{vec2 q=vU*2.-1.;float l=length(q),k=max(0.,1.-l),glow=k*k*k*.55,ray=(exp(-abs(q.x)*24.)*exp(-abs(q.y)*4.6)+exp(-abs(q.y)*24.)*exp(-abs(q.x)*4.6))*k;c=(mix(uCol,STAR,.6)*glow*(1.+uIn*1.6)+STAR*ray)*uGun*1.8*vF;over=glow*uGun*uIn*.5*vF;}
  gl_FragColor=vec4(c,over);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`})}
/** The same light (or the runes) of all circles with one order to the chip: what is special about each travels with its copy. A view says by bits which ones it sees. ?old=rings */
class Lit extends THREE.InstancedMesh{constructor(geo,mat,list,y,parts){const g=new THREE.BufferGeometry();g.index=geo.index;for(const k in geo.attributes)g.setAttribute(k,geo.attributes[k]);mat.defines={...mat.defines,LIT:''};super(g,mat,list.length);this.b=parts.map(k=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(list.length*4),4);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);return a});
  list.forEach((s,i)=>this.setMatrixAt(i,M4.makeRotationY(s.d.yaw||0).setPosition(s.pos.x,s.pos.y+y,s.pos.z)));this.computeBoundingSphere();this.frustumCulled=false;this.seen=mat.userData.u?.uShow||mat.uniforms.uShow}
 put(k,i,a,b,c,d){const A=this.b[k].array;i*=4;A[i]=a;A[i+1]=b;A[i+2]=c;A[i+3]=d;this.b[k].needsUpdate=true}
 show(bits){this.seen.value=bits;this.visible=bits!==0}
 dispose(){super.dispose();this.geometry.dispose();this.material.dispose()}}
/** The three shapes of the light. The rings follow the stones: over the carved blocks, down the apron, out to the grass. Origin = 1.2 m above the floor. */
function lightGeo(){const P=[],N=[],U=[],K=[],I=[],n=56,H=[[.05,.16],[.3,.155],[.4,.125],[.97,.12],[1.02,.128],[1.56,.128],[1.7,.1],[1.95,.082],[2.5,.075]],c=new THREE.CylinderGeometry(.62,.24,2.3,40,1,true),q=c.attributes;
 for(let i=0;i<q.position.count;i++){P.push(q.position.getX(i),q.position.getY(i),q.position.getZ(i));N.push(q.normal.getX(i),q.normal.getY(i),q.normal.getZ(i));U.push(q.uv.getX(i),q.uv.getY(i));K.push(0)}I.push(...c.index.array);
 let b=K.length;for(const[r,y]of H)for(let i=0;i<=n;i++){const a=i/n*TAU;P.push(Math.sin(a)*r,y-1.2,Math.cos(a)*r);N.push(0,1,0);U.push(i/n,r);K.push(1)}
 for(let j=0;j<H.length-1;j++)for(let i=0;i<n;i++){const o=b+j*(n+1)+i;I.push(o,o+n+1,o+1,o+1,o+n+1,o+n+2)}
 b=K.length;for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(x,y,0);N.push(0,0,1);U.push(x*.5+.5,y*.5+.5);K.push(2)}I.push(b,b+1,b+2,b,b+2,b+3);
 const g=new THREE.BufferGeometry(),A=(k,a,s)=>g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(a),s));A('position',P,3);A('normal',N,3);A('uv',U,2);A('aK',K,1);g.setIndex(I);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),2.9);return g}
/** UVs in metres from the flattest direction, so stone tiles at its real size. */
function uvm(g){g=g.index?g.toNonIndexed():g;const p=g.attributes.position,n=g.attributes.normal,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),c=Math.abs(n.getZ(i)),x=p.getX(i),y=p.getY(i),z=p.getZ(i);u[i*2]=b>=a&&b>=c?x:a>=c?z:x;u[i*2+1]=b>=a&&b>=c?z:y}g.setAttribute('uv',new THREE.BufferAttribute(u,2));return g}
const tag=(g,i)=>{g=g.index?g.toNonIndexed():g;g.setAttribute('aIdx',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(i),1));return g};
/** Piece of a flat ring: radii a..b, angle span, thickness, bevel. Lies on the floor, bottom at y=0. */
function wedge(a,b,span,h,bev){const s=new THREE.Shape(),g=bev/((a+b)/2);s.absarc(0,0,b-bev,-span/2+g,span/2-g,false);s.absarc(0,0,a+bev,span/2-g,-span/2+g,true);s.closePath();return extrude(s,h-2*bev,bev,2).rotateX(-Math.PI/2).translate(0,h/2,0)}
const around=(n,r,f,off=0)=>Array.from({length:n},(_,i)=>{const a=(i+off)/n*TAU,g=f(i);const o=g.isObject3D?group(g):g;o.position.set(Math.sin(a)*r,0,Math.cos(a)*r);o.rotation.y=a;return o});
const plusShape=(R,w)=>[[-w,-R],[w,-R],[w,-w],[R,-w],[R,w],[w,w],[w,R],[-w,R],[-w,w],[-R,w],[-R,-w],[-w,-w]];
const box=new THREE.Box3();
/** One coarse body that only throws a shadow: all parts melted, corners snapped to a grid (size/n), flat leftovers dropped. A 20,000 triangle gun becomes about 1,000, its soft shadow looks the same. */
const ghost=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});ghost.name='shadow only';
function shadowBody(root,n=30,pick=()=>true){root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),V=[],at=new Map(),I=[],p=new THREE.Vector3(),m=new THREE.Matrix4(),tri=[0,0,0];let step=0;box.makeEmpty();const bb=new THREE.Box3();
 const parts=[];root.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.visible&&o.castShadow&&!o.material.transparent&&pick(o)){parts.push(o);if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();box.union(bb.copy(o.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(inv,o.matrixWorld)))}});if(!parts.length)return null;const s=box.getSize(new THREE.Vector3());step=Math.max(s.x,s.y,s.z)/n;
 const seen=new Set();for(const o of parts){const a=o.geometry.attributes.position,ix=o.geometry.index,c=ix?ix.count:a.count;m.multiplyMatrices(inv,o.matrixWorld);
  for(let i=0;i<c;i++){p.fromBufferAttribute(a,ix?ix.getX(i):i).applyMatrix4(m);const k=Math.round(p.x/step)*4000003+Math.round(p.y/step)*2003+Math.round(p.z/step);let v=at.get(k);if(v===undefined){at.set(k,v=V.length/3);V.push(p.x,p.y,p.z)}tri[i%3]=v;
   if(i%3===2&&tri[0]!==tri[1]&&tri[1]!==tri[2]&&tri[0]!==tri[2]){const q=[...tri].sort((x,y)=>x-y).join();if(!seen.has(q)){seen.add(q);I.push(...tri)}}}
  o.castShadow=false}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setIndex(I);const b=new THREE.Mesh(g,ghost);b.castShadow=true;b.receiveShadow=false;return b}
/** Swap the shadows of a finished toy part for one coarse body. */
const thrift=(g,n,pick)=>{const b=shadowBody(g,n,pick);if(pick)dim(g);if(b)g.add(b);return g};const dim=g=>{for(const m of g.children)m.castShadow=false;return g};

// ---------- summoning circle model ----------
// The signs on the ring, as strokes on a small grid: [x1,y1,x2,y2]… Paw, star, spring, cake, duck, bolt, twice round
const TOYS=[[-.7,-1.4,.7,-1.4,-.35,-.8,.35,-.8,-1.4,-.1,-1.4,.25,-.5,.9,-.5,1.3,.5,.9,.5,1.3,1.4,-.1,1.4,.25],[0,1.9,1.05,-1.45,1.05,-1.45,-1.7,.62,-1.7,.62,1.7,.62,1.7,.62,-1.05,-1.45,-1.05,-1.45,0,1.9],[-1.1,-1.9,1.1,-1.9,1.1,-1.9,-1.1,-.6,-1.1,-.6,1.1,.6,1.1,.6,-1.1,1.9,-1.1,1.9,1.1,1.9],[-1.4,-1.8,1.4,-1.8,1.4,-1.8,1.4,-.2,1.4,-.2,-1.4,-.2,-1.4,-.2,-1.4,-1.8,0,.4,0,1.1,0,1.95,0,1.95],[-1,-1.5,.7,-1.5,-1,-1.5,-1.65,0,-1.65,0,-.1,-.2,-.1,-.2,-.1,1.4,-.1,1.4,.9,1.4,.9,1.4,.7,-1.5,.9,.7,1.75,.7],[.8,2,-.8,.1,-.8,.1,.8,.1,.8,.1,-.8,-2]],GLYPH=[...TOYS,...TOYS];
function strokes(gl,th,h,box){const out=[],k=.062;for(let i=0;i<gl.length;i+=4){const [a,b,c,d]=gl.slice(i,i+4).map(v=>v*k),L=Math.hypot(c-a,d-b),g=box?new THREE.BoxGeometry(th,h,L+th):rbox(th,h,L+th,th*.3,1);g.rotateY(Math.atan2(c-a,-(d-b)));g.translate((a+c)/2,0,-(b+d)/2);out.push(g)}return out}
const LEAN=!OLD('posts');      // the brass of a circle: rods of 4 cm with 6 sides instead of 10, and so on: 9,000 triangles instead of 16,000. ?old=posts
let protos=null;
function buildProtos(){if(protos)return protos;
 const stone=surface('stone',0xd8c8ac),pale=surface('stone',0xf0e3c8),dark=surface('stone',0x9b8d78),slate=mat(0x34464d,{rough:.75}),pit=mat(0x2f2a26,{rough:1}),brass=mat(0xe2a63c,{rough:.28,metal:.9}),old=mat(0xa06a28,{rough:.45,metal:.8});
 // circle: apron, 12 carved blocks, dark well with brass inlay, four lamp posts. Everything flat lies higher than 6 cm: the thickest rug a circle stands on (Castle) ends there
 const st=group(mesh(uvm(lathe([[0,0],[1.72,0],[1.72,.035],[1.66,.068],[1.5,.074],[0,.074]],64)),dark)),runes=[],runes2=[],R=1.24,step=TAU/RUNES;
 for(let i=0;i<RUNES;i++){const a=i*step,g=new THREE.Group();g.rotation.y=-a;const h=.085+(i*7%5)*.004;
  const w=mesh(uvm(wedge(.98,1.56,step*.965,h,.022)),i%2?stone:pale);w.rotation.y=Math.PI/2;g.add(w);
  g.add(mesh(rbox(.3,.012,.4,.05,2),slate,0,h-.001,-R-.03));for(const s of strokes(GLYPH[i],.06,.016,1))g.add(mesh(s,pit,0,h+.001,-R-.03));
  st.add(g);for(const box of[0,1])for(const s of strokes(GLYPH[i],.036,.03,box)){s.translate(0,h+.006,-R-.03);s.rotateY(-a);(box?runes2:runes).push(tag(s,i))}}
 const ring=(R,r,n)=>LEAN?new THREE.TorusGeometry(R,r,7,n):torus(R,r,n);st.add(mesh(cyl(.98,.98,.05,48),slate,0,.052),mesh(ring(.93,.028,64),brass,0,.079,0,Math.PI/2,0,0,[1,1,.55]),mesh(ring(.5,.02,48),brass,0,.079,0,Math.PI/2,0,0,[1,1,.6]));
 st.add(...around(12,.715,i=>mesh(rbox(i%3?.022:.05,.02,i%3?.3:.36,.008,LEAN?1:2),brass,0,.08,0)));
 st.add(...around(6,.715,()=>mesh(ball(.036,12),old,0,.084,0),.5));
 st.add(mesh(lathe([[.0,.05],[.36,.05],[.38,.099],[.35,.129],[.3,.134],[.27,.109],[0,.109]],40),brass),...around(8,.325,()=>mesh(ball(.017,8),old,0,.132,0)));
 for(const g of [torus(.255,.016,40).rotateX(Math.PI/2).translate(0,.116,0),top([[0,.139],[.12,.132],[.2,.112],[.2,.104]],32)])runes.push(tag(g,0));runes2.push(tag(top([[0,.139],[.12,.132],[.26,.114],[.27,.104]],12),0));
 const orbs=[];
 for(let i=0;i<4;i++){const a=(i+.5)*TAU/4,p=group(
   mesh(uvm(rbox(.4,.12,.4,.035,2)),stone,0,.06),mesh(uvm(rbox(.3,.09,.3,.03,2)),pale,0,.16),
   mesh(lathe([[.13,.2],[.135,.225],[.1,.25],[.066,.29],[.058,.34],[.076,.4],[.084,.47],[.07,.56],[.05,.63],[.048,.66],[.078,.68],[.078,.705],[.05,.725],[.052,.76],[.1,.8],[.108,.825],[.09,.84],[0,.84]],28),brass),
   mesh(torus(.074,.016,24),old,0,.4,0,Math.PI/2),mesh(torus(.082,.014,24),old,0,.52,0,Math.PI/2),
   ...around(4,0,()=>mesh(LEAN?new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0,.81,.085],[0,.87,.142],[0,.96,.146],[0,1.03,.095]].map(a=>new THREE.Vector3(...a))),7,.018,6):tube([[0,.81,.085],[0,.87,.142],[0,.96,.146],[0,1.03,.095]],.018,10),brass)),...around(4,0,()=>mesh(LEAN?new THREE.SphereGeometry(.026,8,5):ball(.026,10),brass,0,1.035,.093)));
  p.position.set(Math.sin(a)*1.78,0,Math.cos(a)*1.78);p.rotation.y=a;st.add(p);orbs.push([p.position.x,.935,p.position.z])}
 const hoop=group(mesh(torus(.8,.04,72),brass,0,0,0,Math.PI/2,0,0,[1,1,1.5]),mesh(torus(.8,.047,72),old,0,0,0,Math.PI/2,0,0,[1,1,.35]),...around(12,.8,i=>i%3?mesh(ball(.03,10),old,0,.055,0):mesh(rbox(.12,.16,.13,.03,2),brass)));
 const beads=around(4,.8,()=>mesh(ball(.044,12),lamp,0,0,.055)).map(g=>g);
 // jump pad: rubber foot, eight coil springs, padded ring on top
 const PB=group(mesh(top([[0,.02],[.7,.02],[.74,.05],[1.0,.05],[1.03,.075],[1.12,.07],[1.17,.035],[1.18,0]],48),mat(C.charcoal,{rough:.7})),mesh(torus(.87,.02,48),metal(),0,.055,0,Math.PI/2),
  ...around(8,1.1,()=>group(mesh(rbox(.2,.05,.13,.02,2),plastic(C.cream),0,.055,0),mesh(cyl(.028,.032,.025,6),metal(),0,.09,0)),.5));
 const hel=[];for(let i=0;i<=40;i++){const a=i/40*TAU*3.6;hel.push([Math.cos(a)*.08,i/40,Math.sin(a)*.08])}
 const coil=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hel.map(p=>new THREE.Vector3(p[0],p[1]*.2,p[2]))),56,.018,6);
 const SP=group(...around(8,.88,()=>mesh(coil,metal(0xd5dbe4))));
 const PT=group();
 for(let i=0;i<8;i++){const arc=TAU/8,g=new THREE.TorusGeometry(.92,.15,14,12,arc),p=g.attributes.position;for(let j=0;j<p.count;j++){const x=p.getX(j),y=p.getY(j),a=Math.atan2(y,x),t=clamp(a/arc,0,1),q=.8+.2*Math.pow(Math.sin(Math.PI*clamp(t,.001,.999)),.45),r=.92+(Math.hypot(x,y)-.92)*q;p.setXYZ(j,Math.cos(a)*r,Math.sin(a)*r,p.getZ(j)*q*.8)}g.computeVertexNormals();
  PT.add(mesh(g,i%2?plastic(C.cream):plastic(C.red),0,.02,0,-Math.PI/2,0,i*arc))}
 PT.add(...around(8,.92,()=>mesh(torus(.128,.026,20),mat(C.charcoal,{rough:.6}),0,.02,0,0,0,0,[1,.85,1.5]),0).map((o,i)=>{const a=i/8*TAU+TAU/4;o.position.set(Math.cos(a)*.92,0,-Math.sin(a)*.92);o.rotation.y=a+Math.PI/2+Math.PI/2;o.children[0].rotation.y=Math.PI/2;return o}));
 PT.add(mesh(top([[0,-.035],[.3,-.028],[.6,-.004],[.82,.035],[.82,-.02],[.6,-.05],[0,-.08]],48),mat(0x27406e,{rough:.75})),mesh(torus(.74,.014,56),matte(C.cream),0,.022,0,Math.PI/2),
  ...around(24,.665,()=>mesh(rbox(.02,.012,.055,.005,1),matte(C.cream),0,.014,0,-.1)));
 const chev=group(mesh(extrude([[-.23,-.1],[0,.1],[.23,-.1],[.23,.03],[0,.23],[-.23,.03]],.05,.022,3).translate(0,-.06,0),lamp));
 // first-aid tin: floor dial, tin, lid
 const enam=mat(0xfff4e0,{rough:.3,clear:.7}),grn=mat(0x22a65c,{rough:.32,clear:.7}),wht=mat(0xffffff,{rough:.35,clear:.5}),tan=mat(0xf0b27c,{rough:.7});
 const HB=group(mesh(top([[0,.05],[.3,.05],[.32,.062],[.47,.062],[.49,.075],[.58,.068],[.62,.03],[.62,0]],48),enam),mesh(torus(.565,.026,56),grn,0,.066,0,Math.PI/2,0,0,[1,1,.7]),mesh(cyl(.3,.3,.012,40),mat(0x1b6f44,{rough:.7}),0,.05),mesh(extrude(plusShape(.2,.068),.012,.006,2),wht,0,.058,0,-Math.PI/2),mesh(torus(.4,.052,56),mat(C.charcoal,{rough:.8}),0,.058,0,Math.PI/2,0,0,[1,1,.22]));
 const pip=group(mesh(rbox(.05,.04,.085,.018,2),lamp));
 const roundel=(z,ry)=>group(mesh(cyl(.1,.105,.02,36),grn,0,0,0,Math.PI/2),mesh(torus(.102,.012,36),brass),mesh(extrude(plusShape(.066,.023),.018,.007,2),wht,0,0,.014)).translateZ(z).rotateY(ry).translateY(.15);
 const TN=group(mesh(rbox(.56,.27,.3,.055,4),enam,0,.135),mesh(rbox(.572,.045,.312,.02,2),grn,0,.05),mesh(rbox(.5,.02,.24,.01,1),pit,0,.268),roundel(.146,0),roundel(-.146,Math.PI),
  ...[-1,1].flatMap(x=>[-1,1].map(z=>mesh(ball(.047,12),brass,x*.247,.035,z*.117,0,0,0,[1,.9,1]))),
  mesh(cyl(.058,.058,.1,24),wht,-.13,.29,.01,Math.PI/2),mesh(cyl(.02,.02,.104,16),tan,-.13,.29,.01,Math.PI/2),mesh(lathe([[0,.26],[.045,.26],[.045,.31],[.02,.33],[.02,.345],[0,.345]],20),mat(0xc9701c,{rough:.2,clear:.8}),.03,0,0),mesh(cyl(.027,.027,.03,16),enam,.03,.345,0),mesh(rbox(.05,.09,.11,.012,2),grn,.15,.29,0,0,0,.2),
  group(mesh(rbox(.19,.06,.012,.028,3),tan),mesh(rbox(.06,.05,.016,.008,2),mat(0xffdcb4,{rough:.8})),...[-1,1].flatMap(s=>[-1,1].map(q=>mesh(ball(.006,6),mat(0xb87844),s*.06,q*.012,.006)))).translateX(.19).translateY(.105).translateZ(.151).rotateZ(.6));
 // lid: origin on the hinge line (back edge)
 const LD=group(mesh(rbox(.58,.12,.32,.05,4),grn,0,.05,.15),mesh(rbox(.59,.028,.33,.012,2),enam,0,.008,.15),mesh(rbox(.49,.012,.23,.006,1),pit,0,-.008,.15),mesh(extrude(plusShape(.075,.026),.014,.007,2),wht,-.0,.112,.15,-Math.PI/2),
  mesh(rbox(.09,.06,.03,.012,2),brass,0,.012,.318),mesh(ball(.016,10),old,0,.006,.335),...[-1,1].map(s=>mesh(cyl(.018,.018,.09,12),brass,s*.17,.0,-.008,0,0,Math.PI/2)),
  mesh(tube([[-.17,.09,.15],[-.165,.17,.15],[-.1,.205,.15],[.1,.205,.15],[.165,.17,.15],[.17,.09,.15]],.016,24),brass),mesh(cyl(.028,.028,.17,16),mat(C.wood,{rough:.5,clear:.4}),0,.205,.15,0,0,Math.PI/2),...[-1,1].map(s=>mesh(cyl(.036,.036,.02,16),brass,s*.17,.112,.15)));
 const b=K.bake,lv=shapesOf,small=(g,f)=>OLDST?[g,f,f]:[g,f,f,f],far=(L,g)=>[...L.slice(0,-1),g];return protos={st:lv(thrift(b(st),70,o=>o.material.metalness>.5),.024,.085),runes:[mergeRunes(runes),mergeRunes(runes2)],orbs,hoop:far(lv(thrift(b(hoop),36),.022,.05),group(mesh(new THREE.TorusGeometry(.8,.05,5,28),brass,0,0,0,Math.PI/2,0,0,[1,1,1.5]))),beads:small(dim(b(group(...beads))),b(group(...[0,1,2,3].map(i=>mesh(new THREE.OctahedronGeometry(.048,1),lamp,Math.sin(i*TAU/4)*.8,.055,Math.cos(i*TAU/4)*.8))))),orb:small(dim(b(group(mesh(ball(.105,20),lamp)))),group(mesh(new THREE.SphereGeometry(.105,10,7),lamp))),PB:lv(dim(b(PB)),.022,.07),SP:far(lv(dim(b(SP)),.024,.05),b(group(...around(8,.88,()=>mesh(new THREE.CylinderGeometry(.085,.085,.2,7,2,true),metal(0xaab2bd),0,.1,0))))),PT:lv(thrift(b(PT),26),.024,.085),chev:small(dim(b(chev)),dim(b(chev))),HB:lv(dim(b(HB)),.018,.06),pip:small(dim(b(pip)),group(mesh(new THREE.BoxGeometry(.05,.04,.085),lamp))),TN:lv(thrift(b(TN),16),.016,.045),LD:lv(thrift(b(LD),14),.016,.045),beam:lightGeo()}}
function mergeRunes(list){let n=0;for(const g of list)n+=g.attributes.position.count;const o=new THREE.BufferGeometry();for(const [k,s] of [['position',3],['normal',3],['aIdx',1]]){const a=new Float32Array(n*s);let i=0;for(const g of list){a.set(g.attributes[k].array,i);i+=g.attributes[k].array.length}o.setAttribute(k,new THREE.BufferAttribute(a,s))}return o}

// ---------- the weapons on show ----------
const shows={};
/** The simple cast of a gun: corners melt until about 5,000 triangles are left (a gun has 22,000 to 31,000). What a gun shows many times over (bullets, lamps, corn) comes along as plain parts. */
const triOf=g=>{let t=0;g.traverse(m=>{if(m.isMesh)t+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1)});return t};
/** Paint whose colours sit in the corners of the shape: fuse() knows one colour per part and would turn it white. So it is taken apart by colour first, and all of it ends up in the same shared paint again. -> [[shape, material],…] */
const byColour=(g,ma)=>{const C=g.attributes.color;if(!C||!ma.vertexColors||!ma.userData.kit||ma.transparent)return[[g,ma]];const p=g.attributes.position,n=g.attributes.normal,I=g.index,N=I?I.count:p.count,R=new Map(),q=x=>Math.min(15,Math.max(0,Math.sqrt(x)*15.99|0));
 for(let i=0;i+2<N;i+=3){const a=I?I.getX(i):i,k=q(C.getX(a))<<8|q(C.getY(a))<<4|q(C.getZ(a));let r=R.get(k);if(!r)R.set(k,r={c:a,P:[],N:[],J:[],at:new Map()});for(let j=0;j<3;j++){const v=I?I.getX(i+j):i+j;let w=r.at.get(v);if(w===undefined){r.at.set(v,w=r.at.size);r.P.push(p.getX(v),p.getY(v),p.getZ(v));r.N.push(n.getX(v),n.getY(v),n.getZ(v))}r.J.push(w)}}
 return[...R.values()].map(r=>{const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(r.P,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(r.N,3));o.setIndex(r.J);return[o,mat(col.setRGB(C.getX(r.c),C.getY(r.c),C.getZ(r.c)).multiply(ma.color).getHex(),{rough:ma.roughness,metal:ma.metalness,...ma.clearcoat>0?{clear:ma.clearcoat}:{}})]})};
const meanOf=(g,c)=>{const a=g.attributes.color;if(!a)return c;let x=0,y=0,z=0;for(let i=0;i<a.count;i++){x+=a.getX(i);y+=a.getY(i);z+=a.getZ(i)}c.r*=x/a.count;c.g*=y/a.count;c.b*=z/a.count;return c};
export function castOf(g,k){g.updateMatrixWorld(true);const plain=[],many=[],seen=o=>{for(let p=o;p&&p!==g;p=p.parent)if(!p.visible)return false;return true};
 g.traverse(m=>{if(m.isMesh&&seen(m))(m.isInstancedMesh?many:plain).push(m)});
 const put=(o,geo,ma,M)=>{const n=new THREE.Mesh(geo,ma);n.matrixAutoUpdate=false;n.matrix.copy(M);o.add(n)},parts=[],own=new Set(plain.map(m=>m.material)),lacquer=plain.some(m=>m.material.userData.kit&&m.material.clearcoat>0),bare=plain.some(m=>m.material.userData.kit&&!m.material.transparent&&!m.material.clearcoat);
 // Copies must not cost a draw call: one whose paint no other part wears is painted in its colour with the paint that is there already.
 const whole=plain.flatMap(m=>byColour(m.geometry,m.material).map(x=>[...x,m.matrixWorld]));
 for(const m of many){const ma=m.material,cut=own.has(ma)?byColour(m.geometry,ma):null;if(ma.transparent&&!own.has(ma))continue;for(let i=0;i<m.count;i++){m.getMatrixAt(i,M4);if(Math.abs(M4.determinant())<1e-12)continue;let q=ma;
   if(!own.has(ma)){if(!lacquer&&!bare)continue;col.copy(ma.color||AMBER);if(ma.vertexColors)meanOf(m.geometry,col);if(m.instanceColor)col.multiply(TINT.fromArray(m.instanceColor.array,i*3));const t=Math.max(1,col.r,col.g,col.b);q=mat(col.multiplyScalar(1/t).getHex(),{rough:ma.roughness??.4,metal:ma.metalness??0,...bare?{}:{clear:.6}})}
   const at=new THREE.Matrix4().multiplyMatrices(m.matrixWorld,M4);for(const x of cut||[[m.geometry,q]])parts.push([...x,at])}}
 let f=null;for(let c=.034/k,i=0;i<3&&(!f||triOf(f)>(parts.length?6400:5600));c*=1.35,i++){const o=new THREE.Group();for(const p of whole)put(o,...p);for(const p of parts)put(o,...p);f=fuse(o,{cell:c})}f.traverse(m=>{m.castShadow=false});return f}
/** The cast once more for across the map: corners that share a cell of the grid melt into one, everything a corner knows (colour, shine) stays, and so does every paint. So it looks the same and is nothing new for the graphics card: no shader, no kind of corner that the cast does not have already. */
export const thinOf=(far,cell)=>{const out=new THREE.Group();for(const m of far.children){const n=new THREE.Mesh(thin(m.geometry,cell),m.material);n.position.copy(m.position);n.quaternion.copy(m.quaternion);n.scale.copy(m.scale);n.matrixAutoUpdate=m.matrixAutoUpdate;n.matrix.copy(m.matrix);n.receiveShadow=m.receiveShadow;n.renderOrder=m.renderOrder;out.add(n)}return out};
function thin(g,cell){const A=g.attributes,P=A.position,N=A.normal,C=A.color,I=g.index,n=P.count,box=new Map(),at=new Map(),own=new Int32Array(n),cel=new Int32Array(n),mid=[],rep=[],nor=[],J=[],had=new Set();if(!I||n<60)return g;
 for(let i=0;i<n;i++){const h=(Math.round(P.getX(i)/cell)+512)*1048576+(Math.round(P.getY(i)/cell)+512)*1024+Math.round(P.getZ(i)/cell)+512;let c=box.get(h);if(c===undefined){box.set(h,c=mid.length/4);mid.push(0,0,0,0)}cel[i]=c;mid[c*4]+=P.getX(i);mid[c*4+1]+=P.getY(i);mid[c*4+2]+=P.getZ(i);mid[c*4+3]++;
  const x=N.getX(i),y=N.getY(i),z=N.getZ(i),a=Math.abs(x),b=Math.abs(y),d=Math.abs(z),side=a>=b&&a>=d?x>0?0:1:b>=d?y>0?2:3:z>0?4:5,k=(c*6+side)*4096+(C?(C.getX(i)*15|0)<<8|(C.getY(i)*15|0)<<4|C.getZ(i)*15|0:0);let v=at.get(k);if(v===undefined){at.set(k,v=rep.length);rep.push(i);nor.push(0,0,0)}own[i]=v;nor[v*3]+=x;nor[v*3+1]+=y;nor[v*3+2]+=z}
 for(let i=0;i+2<I.count;i+=3){const p=I.getX(i),q=I.getX(i+1),r=I.getX(i+2),a=cel[p],b=cel[q],c=cel[r];if(a===b||b===c||a===c)continue;const k=[own[p],own[q],own[r]].sort((x,y)=>x-y).join();if(had.has(k))continue;had.add(k);J.push(own[p],own[q],own[r])}
 if(!J.length)return g;const o=new THREE.BufferGeometry();for(const k in A){const w=A[k].itemSize,F=A[k].array.constructor,z=new F(rep.length*w);for(let v=0;v<rep.length;v++)for(let j=0;j<w;j++)z[v*w+j]=A[k].array[rep[v]*w+j];o.setAttribute(k,new THREE.BufferAttribute(z,w,A[k].normalized))}
 for(let v=0;v<rep.length;v++){const c=cel[rep[v]]*4,m=mid[c+3],l=Math.hypot(nor[v*3],nor[v*3+1],nor[v*3+2])||1;o.attributes.position.setXYZ(v,mid[c]/m,mid[c+1]/m,mid[c+2]/m);o.attributes.normal.setXYZ(v,nor[v*3]/l,nor[v*3+1]/l,nor[v*3+2]/l)}
 o.setIndex(J);return o}
/** One display copy per weapon (a twin of the one gun viewmodel.js built), centred, about a metre long. Made once, lent to one circle at a time. */
/** The gun across the map: few corners, few orders. A spear keeps its stick: whoever loses an end when corners melt together melts less. */
const skin=o=>{let A=0;for(const m of o.children){const p=m.geometry.attributes.position,I=m.geometry.index;if(!I)continue;m.updateMatrix();for(let i=0;i<I.count;i+=3){P.fromBufferAttribute(p,I.getX(i)).applyMatrix4(m.matrix);S.fromBufferAttribute(p,I.getX(i+1)).applyMatrix4(m.matrix).sub(P);D.fromBufferAttribute(p,I.getX(i+2)).applyMatrix4(m.matrix).sub(P);A+=S.cross(D).length()}}return A};
export const speck=(far,k)=>{const one=!OLD('melt')&&melt(far)||far,full=skin(one);let t;for(const c of[.055,.03,.015]){t=thinOf(one,c/k);if(OLD('melt')||skin(t)>full*.65)break}return t};
function show(id){if(id in shows)return shows[id];const d=WEAPONS[id];let o=null;try{const g=worldGun(d),h=new THREE.Group();box.setFromObject(g);const s=box.getSize(new THREE.Vector3()),k=Math.min(1.15/Math.max(s.x,s.y,s.z),3);box.getCenter(g.position).multiplyScalar(-1);const sh=shadowBody(g),far=castOf(worldGun(d,true),k);const tiny=OLDST?null:!OLD('onegun')&&onePiece(d)||speck(far,k);const P=new Pick(g,far,tiny);P.id_=id;h.add(P);far.position.copy(g.position);tiny?.position.copy(g.position);if(sh){sh.position.copy(g.position);h.add(sh);if(!OLDST)mute(sh)}h.scale.setScalar(k);const w=new THREE.Group();w.add(h);w.userData={g,d,used:null,sh,tiny};w.visible=false;o=w}catch(e){console.warn('shrine show '+id,e.message)}return shows[id]=o}
/** For view.html?kind=obj&file=game/shrine.js&fn=onShow&arg=Smoothie: the gun as a circle shows it. */
export const onShow=id=>{const o=show(id);if(o)o.visible=true;return o};
const held=a=>a?.weapon?.def?.tier??0,own=a=>a?.weapon?.def?.id;
/** The deck of this match (odds.js): all circles deal from it, for everybody alike, whatever you hold. */
let bag={};
/** Next weapon to show: rarity sets the odds. Not the one that hung here, not what the person in front of it holds already; never the same one in two circles at once (there is one model of each gun), and hardly ever here again after a short while. */
const nextId=(s,a)=>{const mine=a?.person?own(a):null;return rollGun(bag,{fit:id=>id===s.id||id===mine||shrines.some(o=>o!==s&&o.id===id)?0:s.last.includes(id)?.04:1})||Object.keys(WEAPONS)[0]||null};
/** What a rival takes: a better gun at once, one as good when its own has got old, a slightly weaker one when it has had the same for very long. So the guns you meet stay mixed. */
const tempts=(b,d)=>{if(!b||!d||d.id===own(b))return false;const up=d.tier-held(b),had=G.time-(b.bot?.gunT??G.time);return up>0||up===0&&had>15||up===-1&&had>45};

// ---------- state ----------
const NONE=new THREE.BufferGeometry(),BARE={runes:[NONE,NONE],beam:NONE,orbs:[45,135,225,315].map(a=>[Math.sin(a*TAU/360)*1.78,.935,Math.cos(a*TAU/360)*1.78])};class NoInst{set(){}color(){}view(){}whole(){}dispose(){}}
let naked=false,level=null,root=null,ring=null,shrines=[],pads=[],tins=[],I={},lastMatch=null,time=0;
/** bare: only the rules, no models (tests in Node). */
export function buildSpots(L,bare,mode=G.mode){nail.all.length=0;nail.on=mode==='rounds';for(const k in I)I[k]?.dispose();for(const s of shrines){s.rm.dispose();s.bm.dispose();if(s.obj){s.obj.removeFromParent();s.obj.visible=false}}root?.removeFromParent();root?.flock?.dispose();
 level=L;root=new Spots();root.name='spots';ring=new THREE.Group();root.add(ring);I={};shrines=[];pads=[];tins=[];lastMatch=null;G.near=null;const p=bare?BARE:buildProtos(),Inst=bare?NoInst:Copies;naked=!!bare;
 const nS=L.shrines.length,nP=L.pads.length,nH=L.healths.length;
 if(nS){if(!bare)for(const id of Object.keys(WEAPONS))show(id);
  I.st=new Inst(p.st,nS,ring,{still:true,floor:L.dynamic});I.hoop=new Inst(p.hoop,nS,ring);I.beads=new Inst(p.beads,nS,ring,{tint:true});I.orb=new Inst(p.orb,nS*4,ring,{per:4,tint:true});
  L.shrines.forEach((d,i)=>{const rm=runeMat(),bm=lightMat(),r=new THREE.Mesh(p.runes[0],rm),b=new THREE.Mesh(p.beam,bm),pos=new THREE.Vector3(d.x,d.y,d.z);r.position.copy(pos);r.rotation.y=d.yaw||0;r.receiveShadow=true;b.position.set(d.x,d.y+1.2,d.z);b.renderOrder=3;const hold=new THREE.Group();hold.position.set(d.x,d.y+1.25,d.z);ring.add(r,b,hold);
   I.st.set(i,M4.makeRotationY(d.yaw||0).setPosition(pos));
   const cy=Math.cos(d.yaw||0),sy=Math.sin(d.yaw||0);
   const s={i,d,pos,mid:pos.clone().setY(d.y+1.1),runes:r,rm,bm,hold,beam:b,by:null,rate:1,posts:p.orbs.map(o=>[d.x+o[0]*cy+o[2]*sy,d.y+o[1],d.z-o[0]*sy+o[2]*cy]),id:null,prev:null,obj:null,last:[],left:0,t:i*.37,wait:SWAP,idle:9,no:0,inv:0,inn:0,ph:i*.31%1,out:1,trod:false,lean:0,pop:1,yaw:i,fly:null,hy:1.25,hv:0,tilt:0,spin:0,spinV:1,flash:0,fill:RUNES,col:new THREE.Color(1,.8,.5),lit:-1};
   s.posts.forEach((q,j)=>I.orb.set(i*4+j,M4.makeTranslation(q[0],q[1],q[2])));shrines.push(s)});root.kind(shrines,2.5,[I.st,I.hoop,I.beads,I.orb]);
  if(!bare&&!OLD('rings')&&nS<31){I.runes=new Lit(p.runes[1],runeMat(),shrines,0,['aA','aC']);I.runes.receiveShadow=true;I.light=new Lit(p.beam,lightMat(),shrines,1.2,['aA','aB','aC']);I.light.renderOrder=3;ring.add(I.runes,I.light);for(const s of shrines)s.beam.removeFromParent()}}
 if(nP){I.pb=new Inst(p.PB,nP,root,{still:true});I.sp=new Inst(p.SP,nP,root);I.pt=new Inst(p.PT,nP,root);I.ch=new Inst(p.chev,nP*6,root,{per:6,tint:true});
  L.pads.forEach((d,i)=>{const [dx,dz]=d.push||[0,0],h=Math.hypot(dx,dz),aim=new THREE.Vector3(dx,Math.sqrt(2*15.7*(d.h||6)),dz).normalize(),s={i,d,pos:new THREE.Vector3(d.x,d.y,d.z),dir:h>.5,yaw:h>.5?Math.atan2(-dx,-dz):Math.PI/8,aim,sp:new Spring(330,8),t:i*1.7,near:0};s.mid=s.pos.clone().addScaledVector(aim,.9);
   I.pb.set(i,M4.makeRotationY(s.yaw).setPosition(s.pos));pads.push(s)});root.kind(pads,2.3,[I.pb,I.sp,I.pt,I.ch])}
 if(nH){I.hb=new Inst(p.HB,nH,root,{still:true});I.pip=new Inst(p.pip,nH*PIPS,root,{per:PIPS,tint:true});I.tn=new Inst(p.TN,nH,root);I.ld=new Inst(p.LD,nH,root);
  L.healths.forEach((d,i)=>{const s={i,d,pos:new THREE.Vector3(d.x,d.y,d.z),mid:new THREE.Vector3(d.x,d.y+.55,d.z),left:0,t:i*2.3,show:1,open:0,no:0,noCd:0,shown:-1,got:0};I.hb.set(i,M4.makeTranslation(d.x,d.y,d.z));
   for(let j=0;j<PIPS;j++){const a=-(j+.5)/PIPS*TAU;I.pip.set(i*PIPS+j,M4.makeRotationY(a).setPosition(d.x-Math.sin(a)*.4,d.y+.075,d.z-Math.cos(a)*.4))}tins.push(s)});root.kind(tins,1.2,[I.hb,I.pip,I.tn,I.ld])}
 if(!bare&&!OLDST&&!OLD('flock'))root.gather();L.dynamic.add(root);reset();stepSpots(0)}
/** Behind the boot picture: cast the models and wrap every gun that a circle can offer, so the first arena opens sooner and no circle ever builds one during a fight. */
export function prepare(){buildProtos();for(const id of Object.keys(WEAPONS))show(id)}
/** Every gun that can appear in a circle, for the warm-up behind the loading picture. */
export function showcase(){const g=new THREE.Group();if(shrines.length)for(const id in shows){const o=shows[id];if(o&&!o.parent)g.add(o)}return g}
function reset(){bag={};for(const q of G.seats){q.was=null;if(q.grab)q.grab.s=null}for(const s of shrines){s.id=null;s.wait=SWAP;s.idle=9;s.no=0;s.left=0;s.by=null;s.rate=1;s.last.length=0;s.fly=null;swap(s,nextId(s,null),true)}for(const s of tins){s.left=0;s.show=1;s.open=0}}
// One model per gun: a circle that gets it takes it away from any other (a guest of an online match, whose own first guns give way to the host's), so that one's next change cannot hide it.
function swap(s,id,quiet){if(!id)return;if(s.obj){s.obj.visible=false;s.obj.removeFromParent()}s.prev=s.id;s.id=id;s.last.push(id);if(s.last.length>3)s.last.shift();s.obj=naked?null:show(id);s.pop=0;s.t=0;if(s.obj){for(const q of shrines)if(q!==s&&q.obj===s.obj)q.obj=null;s.hold.add(s.obj);s.obj.visible=true}if(!quiet)bus.emit('shrine',{pos:s.pos,def:WEAPONS[id],taken:false})}
// Online (js/net/sync.js) the host turns the circles; whoever takes a gun or a tin has it at once, and the others hear of it.
const host=()=>!G.net||G.net.host,tellAll=m=>{if(G.net?.running)G.net.send(m)};
function turn(s,id){s.wait=s.idle<CALM?Math.min(SLOWEST,s.wait*SLOWER):SWAP;swap(s,id);if(G.net?.host)tellAll(['w',s.i,[id]])}
/** The runes are full again: a new gun jumps up. */
function rise(s){s.out=0;s.left=0;s.by=null;s.rate=1;s.wait=SWAP;s.prev=null;s.flash=1;s.hv=5;s.fly=null;P.copy(s.pos).y+=1.1;puff({pos:P.clone(),n:16,colors:[s.col.getHex(),0xfff1d6],kind:'star',size:.13,size2:.02,speed:4,spread:1,life:.6,gravity:5,drag:2,glow:1.5})}
/** For pictures and tests: the circles with everything they think of. */
export const __shrines=()=>shrines;
/** What every circle offers, and how long it still rests: [[id, seconds]]. */
export const shown=()=>shrines.map(s=>[s.id,Math.round(s.left*10)/10]);
/** The host says what circle i offers now. */
export function offers(i,x){const s=shrines[i],[id,left]=Array.isArray(x)?x:[x];if(!s||!WEAPONS[id])return;if(left>0){if(s.id!==id)swap(s,id,true);s.left=+left;return}const back=s.left>0;if(back||s.id!==id)swap(s,id);if(back)rise(s)}
/** Somebody in another browser took the gun of circle i. */
export function taken(i,a,id){const s=shrines[i];if(!s||!a||!WEAPONS[id])return;if(s.id!==id)swap(s,id,true);gone(s,a,WEAPONS[id])}
/** Somebody in another browser took tin i. */
export function tinTaken(i,a){const s=tins[i];if(s&&a)eaten(s)}
function eaten(s){s.left=HEAL_TIME;s.got=.3;s.shown=-1;P.copy(s.pos).y+=.6;puff({pos:P.clone(),n:14,colors:[0xffffff,0xfff1d6,0x35c874],kind:'puff',size:.16,size2:.03,speed:3.5,dir:UP,spread:.8,life:.55,gravity:4,drag:2})}
function take(s,a,id=s.id){if(id!==s.id&&!shrines.some(o=>o!==s&&o.id===id))swap(s,id,true);a._got=G.time;
 const def=WEAPONS[id];if(!def)return;if(give)give(a,id);else a.weapon.def=def;tellAll(['t',s.i,a.nid,id]);gone(s,a,def)}
/** Who else was about to take it: a person whose button just showed this gun or who ran straight at it (unless it is weaker than theirs), a rival on their way to it. A person comes first. */
const runs=(s,o)=>{const x=s.pos.x-o.pos.x,z=s.pos.z-o.pos.z,d=Math.hypot(x,z),v=Math.hypot(o.vel.x,o.vel.z);return d<9&&v>3&&(x*o.vel.x+z*o.vel.z)/Math.max(d*v,.01)>.85&&Math.abs(s.pos.y-o.pos.y)<2};
function loser(s,a){if(G.phase!=='play'||!a)return null;let got=null;for(const o of G.actors){if(o===a||!o.alive||o.horde)continue;const q=seatOf(o),n=q?.sees;
  if(q?WEAPONS[s.id]&&s.id!==own(o)&&WEAPONS[s.id].tier>=held(o)&&(n?.at===s&&G.time-n.seenT<.15||runs(s,o)):o.remote?far(o,s)<6.8:o.bot?.goalKind==='shrine'&&o.bot.box===s.d&&far(o,s)<144){if(q)return o;got||=o}}return got}
function gone(s,a,def){s.out=0;s.trod=true;s.left=REFILL;s.by=a;s.fly={a,t:0};s.flash=1;s.hv=2.2;bus.emit('shrine',{pos:s.pos,def,taken:true,a,from:loser(s,a)});
 const c=TIERC[def.tier].getHex(),q=P.copy(s.pos);q.y+=1.2;puff({pos:q.clone(),n:26,colors:[c,0xffe6b0,0xffffff],kind:'spark',size:.09,size2:.01,speed:6,spread:1,life:.5,gravity:6,drag:2,stretch:.6,glow:2});q.y=s.pos.y+.15;puff({pos:q.clone(),n:14,colors:[0xe8d8bc,0xcdbb9c],kind:'puff',size:.3,size2:.7,speed:3,dir:UP,spread:1,life:.7,gravity:-.3,drag:3,jitter:.7})}

// ---------- every frame ----------
export const ticks={n:0};                                             // how often the spots moved on (the Node tests look at it, so they never step them twice)
export function stepSpots(dt){ticks.n++;if(!level||!root)return;time+=dt;const t=time,rounds=G.mode==='rounds';
 if(G.match!==lastMatch){lastMatch=G.match;reset()}
 ring.visible=rounds;if(nail.all.length&&nail.on!==rounds&&G.phase==='loading'&&G.engine?.level===level){nail.on=rounds;try{G.engine._bakeSun()}catch(e){console.warn('stands',e.message)}}      // the same arena, another mode: circles come or go, and their shadows with them
 for(const q of G.seats){q.near=null;const a=q.actor;if(a&&rounds){a._stood=a.alive&&!(a.weapon.fireT>0)&&G.time-(a._m?.hitT??-9)>2&&shrines.some(s=>far(a,s)<REACH*REACH&&Math.abs(a.pos.y-s.pos.y)<1.6)?(a._stood||0)+dt:0;if(a.intent.use)press(q);else if(G.time-(a._tap??-9)<=EARLY)press(q,G.time-a._tap)}}G.near=null;if(rounds){for(const s of shrines)stepShrine(s,dt,t);for(const q of G.seats)look(q)}
 for(const s of pads)stepPad(s,dt,t);for(const s of tins)stepTin(s,dt,t);G.near=G.seats[0].near}
const inside=[],EYE=new THREE.Vector3(),GUN=new THREE.Vector3(),far=(a,s)=>(a.pos.x-s.pos.x)**2+(a.pos.z-s.pos.z)**2;
/** X on a gamepad (and the bullets on the glass) also reloads: with room in the magazine it never swaps for a weaker gun in passing, only after standing there calmly. */
const slip=(a,d)=>d.tier<held(a)&&!((a._stood||0)>STAND)&&a.weapon.ammo<(a.stats?.mag||0);
/** May this person have gun id? Anything but their own. Hands that are a bot's take a weaker one only after standing there. */
const may=(q,id)=>{const a=q.actor,d=WEAPONS[id];return !!d&&id!==own(a)&&!(a.bot&&d.tier<held(a)&&!((a._stood||0)>STAND))&&!(q.hands?.device==='pad'&&slip(a,d))};
const open=(a,s)=>!G.world?.los||G.world.los(EYE.set(a.pos.x,a.pos.y+Math.min(1,(a.height||1.7)*.6),a.pos.z),GUN.set(s.pos.x,s.pos.y+1.2,s.pos.z));      // no hands through walls
/** Close enough to take it, at any speed, on the ground or in the air. */
function here(a,s){const d=far(a,s),dy=a.pos.y-s.pos.y;return d<GRAB*GRAB&&dy>-LOW&&dy<HIGH&&(d<REACH*REACH||open(a,s))}
/** Seconds until this person gets to circle s: 0 = there, or just gone; -1 = not on their way. */
function due(q,s){const a=q.actor,d=far(a,s),dy=a.pos.y-s.pos.y;if(here(a,s)||q.was===s&&G.time-q.wasT<=LATE)return 0;if(d>120||dy<-1.5||dy>4)return -1;if(d<GRAB*GRAB)return dy>=HIGH&&a.vel.y<0?.1:-1;
 const vx=a.vel.x,vz=a.vel.z,v=vx*vx+vz*vz,b=(a.pos.x-s.pos.x)*vx+(a.pos.z-s.pos.z)*vz,D=b*b-v*(d-GRAB*GRAB);if(v<4||b>=0||D<0)return -1;const t=(-b-Math.sqrt(D))/v;if(!(t<=EARLY||t<1&&d<AHEAD*AHEAD))return -1;if(open(a,s)){q.clear=s;q.clearT=G.time}else if(q.clear!==s||G.time-q.clearT>.25)return -1;return Math.max(t,.001)}      // a post that slips past in between does not make the button blink
/** The circle whose gun this person would get now: the one they are at, else the one they run to. */
function offer(q){const a=q.actor;let got=null,k=1e9;q.eta=0;if(!a?.alive)return null;for(const s of shrines){if(s.off||s.left>0)continue;const t=due(q,s);if(t<0)continue;if(s.id===own(a)){s.mine=a;continue}if(!may(q,s.id))continue;const v=t*10+Math.sqrt(far(a,s))*.1;if(v<k){k=v;got=s;q.eta=t}}return got}
/** One tap, ago seconds back: remember which gun it was for. stepShrine() hands it over as soon as they are there. */
function press(q,ago=0){const s=offer(q);if(!s||ago&&(q.eta>0||WEAPONS[s.id].tier<held(q.actor)))return;const n=q.sees,old=ago?s.t<ago&&s.prev:n?.at===s&&G.time-n.oldT<GRACE&&n.old,p=WEAPONS[old],g=q.grab||={s:null,id:null,till:0};q.actor._tap=-9;g.s=s;g.id=p&&p.tier>=WEAPONS[s.id].tier&&may(q,old)?old:s.id;g.till=G.time+Math.max(EARLY,q.eta+.3)}
/** What the button says, after everything has moved. */
function look(q){const a=q.actor;if(!a?.alive){q.was=null;if(q.grab)q.grab.s=null;if(a)a._tap=-9;return}let d=1e9;for(const s of shrines){const e=far(a,s);if(e<d&&e<GRAB*GRAB&&here(a,s)){d=e;q.was=s;q.wasT=G.time}}
 const s=offer(q);if(!s)return;const n=q.sees||={ready:true,left:0,at:null,id:null,old:null,oldT:-9,seenT:-9};if(n.at!==s||n.id!==s.id){n.old=n.at===s&&G.time-n.seenT<.1?n.id:null;n.oldT=G.time;n.at=s;n.id=s.id}n.seenT=G.time;n.def=WEAPONS[s.id];n.weaker=n.def.tier<held(a);n.slip=slip(a,n.def);n.eta=q.eta;n.close=far(a,s)<REACH*REACH&&Math.abs(a.pos.y-s.pos.y)<1.6;q.near=n}
/** The eyes nearest to a spot: arrows turn to them. */
function eyesAt(p){let c=null,b=1e18;for(const q of G.seats){const e=q.camera.position,d=(e.x-p.x)**2+(e.z-p.z)**2;if(d<b){b=d;c=e}}return c}
/** What only looks nice moves on 20 times a second where nobody looks, 30 times further than 12 m away, and every picture near you. The rules never wait. true = not now. */
const rest=(s,dt)=>{s.lag=Math.min(.1,(s.lag||0)+dt);return !OLDST&&!naked&&s.lag<(s.seen>=ticks.n-1?s.far>1?.03:0:.045)};
function stepShrine(s,dt,t){if(s.off)return;let who=null,best=1e9,meIn=false,guest=false,botIn=null,wake=1,held1=false,mine=99;inside.length=0;
 for(const a of G.actors){if(!a.alive)continue;const dx=a.pos.x-s.pos.x,dz=a.pos.z-s.pos.z,d=dx*dx+dz*dz,dy=a.pos.y-s.pos.y;if(a.isMe&&dy>-2&&dy<4&&d<mine)mine=d;if(a.person&&a!==s.by&&d<WAKE*WAKE&&dy>-2&&dy<4)wake=Math.max(wake,d<REACH*REACH?6:3);if(d>16||dy<-1||dy>2.2)continue;if(!a.person&&d<REACH*REACH)held1=true;const r=a.person?d-3:d;if(r<best){best=r;who=a}if(d<REACH*REACH&&dy<1.6){if(a.isMe){meIn=true;inside.push(a)}else if(a.person)guest=true;else if(!a.remote)botIn||=a}
  // the posts are solid enough to slide around
  if(dy<1&&d>1)for(const q of s.posts){const px=a.pos.x-q[0],pz=a.pos.z-q[2],l=hyp(px,pz),m=.13+(a.radius||.4);if(l<m&&l>.001){a.pos.x+=px/l*(m-l);a.pos.z+=pz/l*(m-l)}}}
 if(s.left<=0&&G.phase==='play'){let got=null;for(const q of G.seats){const g=q.grab,a=q.actor;if(g?.s!==s)continue;if(!a?.alive||G.time>g.till||g.id===own(a))g.s=null;else if((here(a,s)||q.was===s&&G.time-q.wasT<=LATE)&&(!got||far(a,s)<far(got.actor,s)))got=q}      // two people press at once: the nearer hand wins
  if(got){const id=got.grab.id;for(const q of G.seats)if(q.grab?.s===s)q.grab.s=null;take(s,got.actor,id)}}
 s.t+=dt;if(s.left<=0||held1)wake=1;if(wake>s.rate){s.flash=Math.max(s.flash,.5);if(!s.fly)s.hv+=1.2}s.rate=wake;
 if(s.left>0){s.left-=dt*wake;if(s.left<=0){if(host()){turn(s,nextId(s,who));rise(s)}else s.left=.01}}      // a guest waits for the host's word

 else{if(host()&&(s.t>=s.wait||s.mine||who?.person&&s.id===own(who)))turn(s,nextId(s,s.mine||who||G.seats.find(q=>q.clear===s&&G.time-q.clearT<.2)?.actor));s.mine=null;      // your own gun is no offer: the next one comes at once
  if(G.phase==='play'&&s.t>(meIn||guest?.7:.25)&&tempts(botIn,WEAPONS[s.id]))take(s,botIn)}   // a bot is polite for a moment while you choose
 s.idle=meIn||guest?0:s.idle+dt;
 const ready=s.left<=0,def=ready?WEAPONS[s.id]:null;s.d.ready=ready;s.d.left=s.left;s.d.def=def;
 // seat.near (look): the button, the hint and the keys listen to it. An empty circle offers nothing: its light says so, and the shield stays a shield
 if(ready||!meIn)s.trod=false;else for(const a of inside)if(!s.trod||a!==s.by&&(a.intent.use||a.intent.shield)){s.trod=true;s.no=1;s.hv+=1.1}
 if(rest(s,dt))return;dt=s.lag;s.lag=0;
 // look: light follows the rarity on show
 const k=ready?1:1-s.left/REFILL,tier=WEAPONS[s.id]?.tier||0;s.col.lerp(ready?TIERC[tier]:AMBER,1-Math.exp(-9*dt));s.flash=Math.max(0,s.flash-dt*3);
 // the invitation: a ring of light closes in from the rim to the middle, lamps, runes and beads light up as it passes, and when it arrives the gun glows. Calm from far away, stronger within 5 m, quick when you could reach out
 const nigh=Math.sqrt(mine);s.inv=damp(s.inv,ready?1-smooth(clamp((nigh-4)/2.5,0,1)):0,5,dt);s.inn=damp(s.inn,ready&&meIn?1:0,9,dt);s.ph=(s.ph+dt/lerp(lerp(3.2,1.7,s.inv),1.05,s.inn))%1;s.out=Math.min(1,s.out+dt*2.2);s.no=Math.max(0,s.no-dt*1.5);
 const go=clamp(s.ph/.7,0,1),R=lerp(2.45,.1,go**1.4),on=ready?.55+.45*s.inv:0,soft=smooth(clamp(s.ph*7,0,1))*(1-smooth(clamp((s.ph-.62)*11,0,1))),by=r=>Math.exp(-(((R-r)/.24)**2))*soft*on,gun=ready?Math.exp(-(((s.ph-.75)/.1)**2))*on:0,ember=s.no*(.6+.4*Math.cos((1-s.no)*17));
 s.fill=ready?RUNES+1:k*RUNES;
 const u=s.rm.userData.u;u.uFill.value=s.fill;u.uTime.value=t;u.uCol.value.copy(s.col);u.uFlash.value=s.flash*s.flash+(ready&&s.t<.2?(.2-s.t)*1.6:0)+by(1.27)*.34;
 const bu=s.bm.uniforms;bu.uTime.value=t+s.i*3;bu.uCol.value.copy(s.col);bu.uA.value=damp(bu.uA.value,ready?1:.12+k*.2+(s.rate>1?.15:0),8,dt);bu.uFl.value=s.flash;bu.uR.value=R;bu.uP.value=soft*on;bu.uIn.value=s.inn;bu.uGun.value=Math.max(gun,s.inn*(.35+.65*gun),s.flash*(ready?.8:0));bu.uOut.value=s.out;bu.uNo.value=ember;
 if(I.runes){const c=s.col,i=s.i,b=bu;I.runes.put(0,i,s.fill,u.uFlash.value,0,0);I.runes.put(1,i,c.r,c.g,c.b,t);I.light.put(0,i,b.uA.value,b.uFl.value,b.uR.value,b.uP.value);I.light.put(1,i,b.uIn.value,b.uGun.value,b.uOut.value,ember);I.light.put(2,i,c.r,c.g,c.b,b.uTime.value)}
 for(let j=0;j<4;j++){const l=clamp((k*4-j)*4,0,1)*(ready?.86+.14*Math.sin(t*2.4+j*1.57):.85);I.orb.color(s.i*4+j,s.no>0?col.lerpColors(DARK,EMBER,ember):col.lerpColors(DARK,s.col,l).multiplyScalar(1+by(1.78)*1.5))}
 // hoop: hovers round the gun, falls when it is taken, climbs back with the runes
 const goal=ready?1.25+Math.sin(t*1.3+s.i)*.05:.13+k*k*.75;if(!ready&&s.fly){s.hv-=22*dt;s.hy+=s.hv*dt;if(s.hy<.13){s.hy=.13;if(s.hv<-1.5){s.hv*=-.38;P.copy(s.pos).y+=.12;if(s.hv>1)puff({pos:P.clone(),n:8,colors:[0xe8d8bc],kind:'puff',size:.2,size2:.5,speed:2.5,spread:1,life:.5,drag:3,jitter:.75})}else{s.hv=0;s.landed=1}}if(s.landed&&s.left<REFILL-1.6){s.fly=null;s.landed=0}}
 else{s.hv+=((goal-s.hy)*90-s.hv*9)*dt;s.hy+=s.hv*dt}
 s.spinV=damp(s.spinV,ready?.7:.15+k*2.2+(s.rate-1)*.8,3,dt);s.spin+=s.spinV*dt;s.tilt=damp(s.tilt,ready?.3:k*.16,4,dt);
 Q.setFromAxisAngle(D.set(Math.cos(t*.8+s.i),0,Math.sin(t*.8+s.i)),s.tilt+Math.sin(s.no*26)*s.no*.22);Q.multiply(Q2.setFromAxisAngle(UP,s.spin));M4.compose(P.set(s.pos.x,s.pos.y+s.hy,s.pos.z),Q,S.set(1,1,1));I.hoop.set(s.i,M4);I.beads.set(s.i,M4);I.beads.color(s.i,col.lerpColors(DARK,s.col,ready?1:k*.8).multiplyScalar(1+by(.8)*1.6+s.inn*gun*.8));
 // the gun on show
 const o=s.obj;if(o){s.pop=Math.min(1,s.pop+dt*5);s.yaw+=dt*(1.1-.6*s.inn+(1-s.pop)*14);if(ready){const y=eyesAt(s.pos),dx=y?y.x-s.pos.x:0,dz=y?y.z-s.pos.z:0,h=Math.hypot(dx,dz),w=h>.3?s.inn*(.08+.06*gun)/h:0;      // in reach the gun leans over to you
   s.hold.position.set(s.pos.x+dx*w,s.pos.y+1.25+Math.sin(t*2+s.i)*.05,s.pos.z+dz*w);const e=easeOutBack(s.pop)*(1+gun*.07);o.visible=true;o.scale.set(e,.4*e+.6*e*e,e)}
  else if(s.fly&&s.fly.t<.2){const f=s.fly;f.t+=dt;const q=clamp(f.t/.2,0,1),z=q*q;s.hold.position.set(lerp(s.pos.x,f.a.pos.x,z),lerp(s.pos.y+1.25,f.a.pos.y+.6*(f.a.scale||1),z),lerp(s.pos.z,f.a.pos.z,z));o.scale.setScalar(Math.max(.01,(1-q)**2))}else o.visible=false;   // small long before it is near: it never stands in front of your eyes
  if(o.visible){E.set(.2,s.yaw,0,'YXZ');s.hold.quaternion.setFromEuler(E);const d=o.userData,e=eyesAt(s.pos);if(d.d.anim&&(!e||(e.x-s.pos.x)**2+(e.z-s.pos.z)**2<(GUNFAR+6)**2))try{d.d.anim(d.g,ANIM(t),dt)}catch{d.d=Object.create(d.d,{anim:{value:null}})}}}}
const as={t:0,fire:0,spin:0,reload:-1,ammo:1,charge:0},ANIM=t=>(as.t=t,as);
function stepPad(s,dt,t){if(rest(s,dt))return;dt=s.lag;s.lag=0;const cam=eyesAt(s.pos),dc=cam?hyp(cam.x-s.pos.x,cam.z-s.pos.z):9;
 let near=0;for(const a of G.actors)if(a.alive&&Math.abs(a.pos.y-s.pos.y)<3){if((a.pos.x-s.pos.x)**2+(a.pos.z-s.pos.z)**2<16)near=1}
 s.near=damp(s.near,near,6,dt);s.t+=dt*(1+s.near*1.6);s.sp.update(dt);
 const x=Math.max(-.85,s.sp.x),y=.29+x*.2+Math.sin(s.t*2.2)*.006,wob=clamp(s.sp.x,-1,1.4);Q.setFromAxisAngle(UP,s.yaw);if(s.dir)Q.multiply(Q2.setFromAxisAngle(X,-.1));
 M4.compose(P.set(s.pos.x,s.pos.y+y,s.pos.z),Q,S.set(1-wob*.05,1+wob*.25,1-wob*.05));I.pt.set(s.i,M4);
 for(let j=0;j<3;j++){ // printed on the mat, lighting up one after another
  const w=smooth(1-Math.abs(((s.t*1.5-j*.33)%1+1)%1-.5)*2.6);E.set(-Math.PI/2+(s.dir?0:0),0,0);B.set(0,.03,.34-j*.3);if(!s.dir){const a=j*TAU/3;B.set(Math.sin(a)*.38,.03,Math.cos(a)*.38)}
  Q2.setFromEuler(E);if(!s.dir)Q2.premultiply(new4.setFromAxisAngle(UP,j*TAU/3));const m=m2.compose(B,Q2,S.setScalar(s.dir?1.15:.85));m.premultiply(M4);I.ch.set(s.i*6+j,m);I.ch.color(s.i*6+j,col.lerpColors(DIM,AMBER,clamp(.12+w*.9+s.near*.15,0,1)))}
 M4.compose(P.set(s.pos.x,s.pos.y+.065,s.pos.z),Q.setFromAxisAngle(UP,s.yaw),S.set(1,Math.max(.12,(y-.065)/.2),1));I.sp.set(s.i,M4);
 // chunky arrows drifting along the way it throws you
 const away=smooth((dc-1.6)/1.6),yaw=s.dir?s.yaw:cam?Math.atan2(cam.x-s.pos.x,cam.z-s.pos.z):0;
 if(s.dir){Q.setFromUnitVectors(UP,s.aim);Q.multiply(Q2.setFromAxisAngle(UP,s.yaw+Math.PI/2))}else Q.setFromAxisAngle(UP,yaw);
 for(let j=0;j<3;j++){const f=((s.t*.42+j/3)%1+1)%1,z=Math.pow(Math.sin(Math.PI*f),.6)*away;P.copy(s.pos).addScaledVector(s.aim,.75+f*1.35);P.y+=.1;M4.compose(P,Q,S.setScalar(Math.max(.001,z*(.85+s.near*.15))));I.ch.set(s.i*6+3+j,M4);I.ch.color(s.i*6+3+j,col.lerpColors(DIM,AMBER,.55+.45*z))}}
const new4=new THREE.Quaternion(),m2=new THREE.Matrix4(),DIM=new THREE.Color(0x6b4310);
function stepTin(s,dt,t){s.t+=dt;s.noCd-=dt;
 if(s.left>0){s.left-=dt;if(s.left<=0){s.left=0;s.show=0;P.copy(s.pos).y+=.5;puff({pos:P.clone(),n:10,colors:[0x35c874,0xffffff],kind:'star',size:.11,size2:.02,speed:3,spread:1,life:.5,gravity:5,drag:2})}}
 else for(const a of G.actors){if(!a.alive||a.remote)continue;const dx=a.pos.x-s.pos.x,dz=a.pos.z-s.pos.z,dy=a.pos.y-s.pos.y;if(dx*dx+dz*dz>1.1||dy>1.4||dy<-1)continue;
  if(a.hp<a.maxHp){const n=Math.min(HEAL,a.maxHp-a.hp);a.hp+=n;tellAll(['n',s.i,a.nid]);bus.emit('heal',{a,amount:n,tin:true,pos:s.pos});eaten(s);break}
  if(s.noCd<0){s.no=1;s.noCd=1.2}}                     // full health: it shakes its head and waits
 s.d.ready=s.left<=0;s.d.left=s.left;if(rest(s,dt))return;dt=s.lag;s.lag=0;s.no=Math.max(0,s.no-dt*2);
 const n=s.left>0?Math.floor((1-s.left/HEAL_TIME)*PIPS+.001):PIPS;if(n!==s.shown||s.left>0){s.shown=n;for(let j=0;j<PIPS;j++){const age=(1-s.left/HEAL_TIME)*PIPS-j,l=j<n?(s.left>0?.75+.25*Math.exp(-3*Math.max(0,age-1)):.8):j===n&&s.left>0?.12+.12*Math.sin(t*7):0;I.pip.color(s.i*PIPS+j,col.lerpColors(DARK,MINT,clamp(l,0,1)))}}
 let k=1,y=.3+Math.sin(s.t*1.8)*.05,sq=1,yaw=s.t*.9,open=0;
 if(s.left>0){s.got-=dt;const q=clamp(1-s.got/.3,0,1);if(q>=1)k=0;else{k=1-q*q*q;y+=Math.sin(q*Math.PI*.7)*.55;open=q*2.2;yaw+=q*3;sq=1+Math.sin(q*TAU)*.25}}
 else{s.show=Math.min(1,s.show+dt*2.6);k=Math.max(.001,easeOutBack(s.show));y+=(1-s.show)*.4;yaw+=Math.sin(s.no*22)*s.no*.35;const h=s.t%4.2;if(h<.5){const w=Math.sin(h/.5*Math.PI);y+=w*.1;open=Math.abs(Math.sin(h/.5*TAU))*.28;sq=1+Math.sin(h/.5*TAU)*.07}} // a little hiccup now and then
 k*=1.15;Q.setFromEuler(E.set(.06*Math.sin(s.t*1.1),yaw,.05*Math.sin(s.t*1.4)));M4.compose(P.set(s.pos.x,s.pos.y+y,s.pos.z),Q,S.set(k/Math.sqrt(sq),k*sq,k/Math.sqrt(sq)));if(k<=0)M4.makeScale(0,0,0).setPosition(s.pos);I.tn.set(s.i,M4);
 m2.makeRotationX(-open).setPosition(0,.272,-.15);I.ld.set(s.i,m2.premultiply(M4))}
bus.on('pad',e=>{const p=e?.pad;let s=pads.find(q=>q.d===p);if(!s&&e?.a)s=pads.reduce((m,q)=>!m||q.pos.distanceToSquared(e.a.pos)<m.pos.distanceToSquared(e.a.pos)?q:m,null);if(!s)return;
 s.sp.x=-.75;s.sp.v=30;P.copy(s.pos).y+=.2;puff({pos:P.clone(),n:12,colors:[0xfff1d6,0xffd9a0],kind:'puff',size:.22,size2:.5,speed:4,dir:UP,spread:1,life:.5,drag:3.5,jitter:.6});puff({pos:P.clone(),n:8,colors:[0xffb52e,0xef4b3f],kind:'star',size:.13,size2:.03,speed:6,dir:s.aim,spread:.45,life:.6,gravity:9,drag:1})});
