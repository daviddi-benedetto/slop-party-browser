// Slop Palace answers. Balloons pop and come back, arcade cabinets count your hits on their screen, machines, the band and a few other things ring, squeak or spill. For the eyes and ears only: no rule of the game hangs on it.
// rooms.js hands over what stands where while it builds: balloons(), cabinets(), things(). Every shot is followed from the eye to where it ended (combat.js: shot, tracer, impact), so nothing here asks the walls. Slow projectiles are followed step by step.
// The listeners live as long as the palace: wake() at building, sleep() as soon as another map is ready.
import {THREE,canvasTex} from '../lean.js';
import {bus} from '../../util.js';import {G} from '../../game/state.js';
const PI=Math.PI,R=Math.random,V=(...p)=>new THREE.Vector3(...p),UP=V(0,1,0),CONF=[0xe5584a,0x4aa3e0,0xffc445,0x5cb872,0xef8cb4,0xfff1d6];
const BACK=25,GAP=.07;                                              // seconds until a balloon is back · shortest time between two sounds of this file
let home=null,offs=[],lots=[],cabs=[],boxes=[],who=null,sndT=-9,popT=-9,run=0;const eye=V(),p0=V(),p1=V(),hp=V(),dv=V(),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(0,0,0,'YXZ'),S=V(),lie=1.85,col=new THREE.Color();
let burst=()=>{},playFn=()=>{},play=()=>{},flying=[];
import('../../fx/particles.js').then(m=>burst=m.burst).catch(()=>{});import('../../audio.js').then(m=>{playFn=m.playFn;play=m.play}).catch(()=>{});import('../../game/combat.js').then(m=>flying=m.projectiles).catch(()=>{});
const here=()=>home!==null&&G.level===home,powered=()=>!G.Z?.on||!!G.Z.power;
/** One sound at a time, 0.07 s apart: a minigun in the arcade must not fill every voice there is. f = a voice function, or the name of a sound that exists. */
function say(pos,f,vol=.8,arg){const t=G.time;if(t>=sndT&&t-sndT<GAP)return;sndT=t;typeof f==='string'?play(f,{pos,vol,arg}):playFn(f,{pos,vol,life:2})}

/* ---------- balloons ---------- */
let shape=null,skin=null;
const RAD=.26,TALL=1.12;
/** Balloons that pop. list: [[x,y,z,ry,size,colour],…]. One mesh per call, so call it once per room. */
export function balloons(L,list){const n=list.length;for(const b of list)if(b[1]<.36)b[1]=Math.min(.35,Math.max(b[1],RAD*b[4]));      // those on the floor lie on their side, not in it
 shape||=new THREE.LatheGeometry([[0,-1.4],[.13,-1.38],[.05,-1.24],[.42,-.98],[.85,-.4],[1,.14],[.9,.62],[.52,1],[0,1.14]].map(p=>new THREE.Vector2(p[0]*RAD,p[1]*RAD)),10);skin||=new THREE.MeshStandardMaterial({roughness:.3});
 const m=new THREE.InstancedMesh(shape,skin,n),l={m,n,list,off:new Float32Array(n*2),vel:new Float32Array(n*2),gone:new Float32Array(n),due:new Float32Array(n).fill(-1),grow:new Float32Array(n).fill(1),busy:false,c:V(),r:0};
 m.name='balloons';m.receiveShadow=true;m.castShadow=false;list.forEach((b,i)=>{m.setColorAt(i,col.setHex(b[5]));put(l,i)});m.computeBoundingSphere();m.boundingSphere.radius+=.5;l.c.copy(m.boundingSphere.center);l.r=m.boundingSphere.radius;lots.push(l);L.live(m)}
function put(l,i){const b=l.list[i],x=l.off[i*2],z=l.off[i*2+1],s=l.grow[i]*b[4];l.m.setMatrixAt(i,M.compose(p1.set(b[0]+x,b[1],b[2]+z),Q.setFromEuler(E.set(z*1.6+(b[1]<.36?lie:0),b[3],-x*1.6)),S.set(s,s,s)))}
function pop(l,i){if(l.gone[i]>0)return;const b=l.list[i],t=G.time;l.gone[i]=BACK+R()*4;l.due[i]=-1;l.grow[i]=0;l.busy=true;put(l,i);l.m.instanceMatrix.needsUpdate=true;
 run=t-popT<.12&&t>=popT?run+1:0;popT=t;hp.set(b[0],b[1],b[2]);                  // a rocket in the arch: many at once share their confetti
 burst({pos:hp,n:run<3?16:5,kind:'chunk',colors:CONF,size:.11,glow:.45,speed:5.5,dir:UP,spread:.85,life:2,gravity:5,drag:2.4});if(run<8)burst({pos:hp,n:run<3?6:3,kind:'shard',color:b[5],size:.17,glow:.4,speed:6.5,spread:1,life:.6,gravity:9});
 const k=.85+.4*R()-(b[4]-.9)*.5;say(hp,v=>v.noise({type:'highpass',f:1500,f2:3800,t:.03,g:1}).noise({f:900*k,f2:380,q:.9,t:.05,g:.8}).tone({f:640*k,f2:170,t:.05,g:.55}).thump(.45,190*k,.06).noise({type:'highpass',f:4200,t:.16,g:.1,delay:.05}),.85);
 for(let j=0;j<l.n;j++){if(l.gone[j]>0)continue;const q=l.list[j],x=q[0]-b[0],y=q[1]-b[1],z=q[2]-b[2],d=x*x+y*y+z*z;if(d>2.9)continue;const f=1.9/(.35+d);l.vel[j*2]+=x*f;l.vel[j*2+1]+=z*f}}      // the others feel it
/** Everything on the way from a to b pops. wide: how far beside the line still counts. */
function line(a,b,wide=.05,wait=0){dv.subVectors(b,a);const len=dv.lengthSq()||1e-9;for(const l of lots){let k=((l.c.x-a.x)*dv.x+(l.c.y-a.y)*dv.y+(l.c.z-a.z)*dv.z)/len;k=k<0?0:k>1?1:k;const X=a.x+dv.x*k-l.c.x,Y=a.y+dv.y*k-l.c.y,Z=a.z+dv.z*k-l.c.z;if(X*X+Y*Y+Z*Z>(l.r+wide)**2)continue;
  for(let i=0;i<l.n;i++){if(l.gone[i]>0)continue;const q=l.list[i];k=((q[0]-a.x)*dv.x+(q[1]-a.y)*dv.y+(q[2]-a.z)*dv.z)/len;k=k<0?0:k>1?1:k;const x=a.x+dv.x*k-q[0],y=(a.y+dv.y*k-q[1])/TALL,z=a.z+dv.z*k-q[2];if(x*x+y*y+z*z>(RAD*q[4]+wide)**2)continue;if(wait){l.due[i]=wait;l.busy=true}else pop(l,i)}}}
function swell(l,dt){let on=false,moved=false;for(let i=0;i<l.n;i++){
  if(l.due[i]>=0){on=true;if((l.due[i]-=dt)<=0){pop(l,i);moved=true}continue}
  if(l.gone[i]>0){on=true;if((l.gone[i]-=dt)<=0){l.gone[i]=0;l.off[i*2]=l.off[i*2+1]=l.vel[i*2]=l.vel[i*2+1]=0;l.grow[i]=.02}continue}
  const o=i*2,g=l.grow[i]<1;if(g){l.grow[i]=Math.min(1,l.grow[i]+dt*(.35+1.5*l.grow[i]));on=true}                                                                                              // somebody blows: slow at first, then all at once
  const e=Math.abs(l.off[o])+Math.abs(l.off[o+1])+Math.abs(l.vel[o])*.1+Math.abs(l.vel[o+1])*.1;if(e>.003){on=true;for(const k of[o,o+1]){l.vel[k]+=(-46*l.off[k]-3.4*l.vel[k])*dt;l.off[k]+=l.vel[k]*dt}}else if(!g)continue;put(l,i);moved=true}
 if(moved)l.m.instanceMatrix.needsUpdate=true;l.busy=on}

/* ---------- arcade cabinets: every hit pays into the score on their screen ---------- */
// Ten steps, then TILT. Without power the machine only talks in its sleep.
const SAY=['10','20','30','50','80','130','210','340','550','TILT!','ZZZ','OUCH','HEY!','LATER','NO!',''],TILT=9,SLEEP=10,PENTA=[0,3,5,7,10,12,15,17,19],LONG=.95;let film=null,glare=null;
const paintSay=g=>{g.fillStyle='#000';g.fillRect(0,0,512,512);SAY.forEach((s,i)=>{const x=(i%4)*128,y=(i>>2)*128;g.save();g.beginPath();g.rect(x,y,128,128);g.clip();g.fillStyle='rgb(96,0,0)';g.fillRect(x,y,128,128);g.fillStyle='rgb(150,0,0)';for(let k=0;k<8;k++){g.beginPath();g.moveTo(x+64,y+64);g.arc(x+64,y+64,100,k*.785,k*.785+.39);g.fill()}
 g.font=`${s.length>4?42:s.length>3?48:s.length>2?58:72}px "Lilita One",Fredoka,Arial Black,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=14;g.strokeStyle='#000';g.strokeText(s,x+64,y+68);g.fillStyle='rgb(0,255,0)';g.fillText(s,x+64,y+68);g.fillStyle='rgba(0,0,0,.28)';for(let k=0;k<32;k++)g.fillRect(x,y+k*4,128,1.4);g.restore()})};
/** list: [[x,z,ry,colour],…]; the screen is where rooms.js cabinet() puts it. font: a promise, the figures are painted again when it is there. */
export function cabinets(L,list,font){const N=8;film||=canvasTex(512,512,paintSay,{linear:true});font?.then(()=>{paintSay(film.image.getContext('2d'));film.needsUpdate=true});
 if(!glare){glare=new THREE.MeshBasicMaterial({map:film,toneMapped:false,fog:false});glare.onBeforeCompile=s=>{s.vertexShader='attribute vec2 aCell;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=(uv+aCell)*.25;');s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','vec4 say=texture2D(map,vMapUv);').replace('#include <color_fragment>','diffuseColor.rgb=mix(vColor*say.r*1.7,vec3(max(vColor.r,max(vColor.g,vColor.b)))*1.15,say.g);')};glare.customProgramCacheKey=()=>'palace score'}
 const g=new THREE.PlaneGeometry(.7,.62),cell=new THREE.InstancedBufferAttribute(new Float32Array(N*2),2),m=new THREE.InstancedMesh(g,glare,N);g.setAttribute('aCell',cell);m.name='scores';m.castShadow=m.receiveShadow=false;M.makeScale(0,0,0);for(let i=0;i<N;i++){m.setMatrixAt(i,M);m.setColorAt(i,col.setScalar(1))}m.count=1;
 const face=new THREE.Matrix4().makeRotationX(-.2).setPosition(0,1.38,.105).multiply(new THREE.Matrix4().makeTranslation(0,0,.014));let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
 cabs=list.map(([x,z,ry,c])=>{x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);return{x,z,s:Math.sin(ry),c:Math.cos(ry),hue:new THREE.Color(c),m:new THREE.Matrix4().makeRotationY(ry).setPosition(x,0,z).multiply(face),n:0,t:-99}});cabs.show={m,cell,slots:Array.from({length:N},()=>({c:null,t:0,cell:0,on:false})),live:0};
 m.boundingSphere=new THREE.Sphere(V((x0+x1)/2,1.4,(z0+z1)/2),Math.hypot(x1-x0,z1-z0)/2+1);L.live(m)}
function cabAt(p){if(p.x>-13||p.y>2.2)return null;let best=null,b=.56;for(const c of cabs){const x=p.x-c.x,z=p.z-c.z,w=Math.abs(x*c.c-z*c.s),d=x*c.s+z*c.c;if(w<b&&d>-.52&&d<.7){b=w;best=c}}return best}
function pay(c){const t=G.time,q=t-c.t;if(q>=0&&q<.09)return;c.n=q<0||q>7||c.n>=TILT?0:c.n+1;c.t=t;const on=powered(),D=cabs.show;let s=D.slots.find(s=>s.c===c&&s.t<LONG)||D.slots.reduce((a,b)=>!a.c?a:!b.c||b.t>a.t?b:a);
 s.t=s.c===c&&s.t<LONG?.06:0;s.c=c;s.on=on;s.cell=on?c.n:SLEEP+c.n%5;D.live=1;hp.set(c.x+c.s*.5,1.45,c.z+c.c*.5);const n=c.n;
 if(on&&n===TILT){burst({pos:hp,n:12,kind:'star',colors:[c.hue.getHex(),0xffd84a,0xfff1d6],size:.16,speed:5,dir:dv.set(c.s,1,c.c),spread:.4,life:.9,gravity:8});say(hp,v=>{[12,7,3,0].forEach((k,i)=>v.tone({type:'square',f:523*2**(k/12),t:.09,g:.17,delay:i*.075,lp:2600}));v.sample('glass',{g:.25,rate:1.6}).thump(.5,120,.12)})}
 else if(on)say(hp,v=>{const f=.95+.1*R(),k=440*2**(PENTA[n]/12);v.noise({type:'highpass',f:5200,t:.012,g:.3}).tone({f:2350*f,t:.13,g:.15}).tone({f:3620*f,t:.09,g:.09}).tone({f:1790*f,t:.1,g:.1,delay:.05}).tone({type:'square',f:k,t:.05,g:.13,delay:.05,lp:2600}).tone({type:'square',f:k*1.5,t:.09,g:.13,delay:.1,lp:2600})});      // the coin falls, the machine counts
 else say(hp,v=>v.thump(.4,130,.08).noise({f:1500,q:1.4,t:.03,g:.3}).tone({type:'square',f:170,f2:82,t:.26,g:.15,delay:.03,lp:700}),.7)}
function screens(dt){const D=cabs.show;if(!D?.live)return;let top=0;D.slots.forEach((s,i)=>{if(!s.c)return;s.t+=dt;const t=s.t;if(t>LONG){s.c=null;D.m.setMatrixAt(i,M.makeScale(0,0,0));return}top=i+1;
  const a=Math.min(1,t/.06),z=Math.max(0,(t-LONG+.16)/.16),w=z>.6?1-(z-.6)/.4:.4+.6*a,h=z>0?Math.max(.03,1-z*1.7):.06+.94*a;D.m.setMatrixAt(i,M.copy(s.c.m).scale(S.set(Math.max(w,.001),h,1)));                    // an old tube: a line opens to a picture and falls back to a line
  D.m.setColorAt(i,col.copy(s.c.hue).multiplyScalar(s.on?1.25+2.2*Math.exp(-t*16):.3+.22*(Math.sin(t*61)*Math.sin(t*37)>.2?1:0)));D.cell.setXY(i,s.cell%4,3-(s.cell>>2))});
 D.m.count=Math.max(1,top);D.m.instanceMatrix.needsUpdate=D.m.instanceColor.needsUpdate=D.cell.needsUpdate=true;if(!top)D.live=0}

/* ---------- the other things people shoot first ---------- */
const rnd=(a,b)=>a+(b-a)*R(),spill=(p,kind,n,colors,size=.1,o={})=>burst({pos:p,n,kind,colors,size,glow:.35,speed:4.5,dir:UP,spread:.6,life:1,gravity:13,...o}),bell=(v,f,d=0,g=.24,t=.7)=>v.tone({f,t,g,delay:d}).tone({f:f*2.76,t:t*.4,g:g*.4,delay:d}).tone({f:f*5.4,t:t*.12,g:g*.25,delay:d});
const LA=[['a','o'],['o','u'],['e','a'],['i','e']],KIND={
 bell:p=>say(p,v=>{bell(v,1568);bell(v,1568,.11,.14)}),
 ding:(p,b)=>{spill(p,'star',3,[0xffd84a,0xfff1d6],.14);say(p,v=>bell(v,1047*2**(PENTA[b.n%5]/12),0,.26))},
 glass:p=>say(p,v=>bell(v.sample('glass',{g:.22,rate:1.7}),1319*rnd(.9,1.12),.02,.2,1)),
 gum:p=>{spill(p,'chunk',9,CONF,.075,{spread:.75,life:1.8});say(p,v=>{for(let i=0;i<8;i++)v.noise({f:rnd(2300,5200),q:5,t:.012,g:.8,delay:i*rnd(.03,.05)});v.thump(.3,210,.05)})},
 claw:p=>{spill(p,'star',3,[0xffd84a,0xef8cb4],.14);say(p,v=>{for(const[k,d]of[[0,0],[4,.08],[-1,.16]])v.tone({type:'square',f:660*2**(k/12),t:.07,g:.14,delay:d,lp:2400});v.thump(.35,140,.08)})},
 change:p=>{spill(p,'chunk',7,[0xf2b84b,0xffd98a],.07,{life:1.6});say(p,v=>{for(let i=0;i<6;i++){const f=rnd(.88,1.15),d=i*rnd(.03,.06);v.tone({f:2050*f,t:.12,g:.13,delay:d}).tone({f:3170*f,t:.08,g:.08,delay:d})}})},
 squeak:p=>{spill(p,'fluff',3,[0xffffff,0xfff4e2],.12);say(p,'toysqueak',.9,{p:rnd(.7,1.35),k:.6})},
 cake:p=>{spill(p,'drop',8,[0xf6e2e6,0xe79aae,0xfff6ea],.13);say(p,'z_splat',.8)},
 pan:p=>say(p,v=>{const f=rnd(.75,1.4);v.tone({f:430*f,t:.7,g:.24}).tone({f:1130*f,t:.45,g:.16}).tone({f:1790*f,t:.3,g:.12}).tone({f:2870*f,t:.12,g:.1}).noise({f:3200,t:.014,g:.5})}),
 sing:(p,b)=>say(p,v=>v.vox([[...LA[b.n%4],1,1.02,.3]],{f:220*2**([0,3,5,7,10,7,5,3][b.n%8]/12),g:.9,rough:.12,breath:.12,size:.9})),      // the next note of his only song
 banjo:(p,b)=>say(p,v=>{const f=196*2**([0,5,3,7,10,12,7,5][b.n%8]/12);v.tone({type:'triangle',f:f*1.02,f2:f,t:.55,g:.36}).tone({type:'square',f:f*2,t:.12,g:.1,lp:3200}).tone({f:f*3.01,t:.2,g:.1}).noise({f:2600,q:2,t:.012,g:.4})}),
 drums:p=>p.y>2.05&&Math.abs(p.x-3.2)>.75?say(p,v=>v.noise({type:'highpass',f:4200,t:.55,g:.22}).tone({f:527,t:.6,g:.12}).tone({f:1311,t:.5,g:.09}).tone({f:2240,t:.35,g:.07})):p.y>2.2?KIND.squeak(p):say(p,v=>{const f=rnd(.8,1.35);v.thump(.8,150*f,.16).tone({type:'triangle',f:240*f,f2:150*f,t:.12,g:.3}).noise({f:1200*f,t:.03,g:.4})})};
/** list: [[x,y (bottom),z,w,h,d,kind],…], straight boxes. */
export function things(L,list){for(const[x,y,z,w,h,d,k]of list)boxes.push({a:[x-w/2,y,z-d/2],b:[x+w/2,y+h,z+d/2],f:KIND[k],n:0,t:-9})}
function ring(b,p){const t=G.time;if(t>=b.t&&t-b.t<.09)return;b.n=t-b.t>12||t<b.t?0:b.n+1;b.t=t;b.f(p,b)}
const AX=['x','y','z'];
/** The first thing on the way from a to b (a little longer, so what stands at the end counts too). */
function touch(a,b){dv.subVectors(b,a);const l=dv.length()||1;dv.multiplyScalar(1+.1/l);let best=null,bk=2;for(const q of boxes){let k0=0,k1=1;for(let i=0;i<3&&k0<=k1;i++){const o=a[AX[i]],d=dv[AX[i]];if(Math.abs(d)<1e-9){if(o<q.a[i]||o>q.b[i])k1=-1;continue}const u=(q.a[i]-o)/d,v=(q.b[i]-o)/d;k0=Math.max(k0,Math.min(u,v));k1=Math.min(k1,Math.max(u,v))}if(k0<=k1&&k0<bk&&k0>0){bk=k0;best=q}}
 if(best)ring(best,p1.copy(a).addScaledVector(dv,bk))}
const gap=(b,p)=>Math.hypot(Math.max(b.a[0]-p.x,p.x-b.b[0],0),Math.max(b.a[1]-p.y,p.y-b.b[1],0),Math.max(b.a[2]-p.z,p.z-b.b[2],0));

/* ---------- ears ---------- */
const HEAR={
 shot(e){if(!e.pos||!e.dir)return;who=e.a;eye.copy(e.pos);if(e.def?.proj?.kind==='flame'){p0.copy(e.pos).addScaledVector(e.dir,.6);line(p0,hp.copy(e.pos).addScaledVector(e.dir,(e.a?.stats?.range||8)*.85),.45)}},
 tracer(e){if(!e.from||!e.to)return;const a=e.a===who&&!e.chain?eye:e.from;line(a,e.to);touch(p0.copy(a),e.to)},
 impact(e){if(!e.pos)return;const c=cabAt(e.pos);if(c)return pay(c);for(const b of boxes)if(gap(b,e.pos)<.16){ring(b,p1.copy(e.pos));break}},
 explode(e){if(!e.pos||!(e.r>0))return;const r=e.r;for(const l of lots)if(l.c.distanceTo(e.pos)<l.r+r)for(let i=0;i<l.n;i++){const q=l.list[i],d=Math.hypot(q[0]-e.pos.x,q[1]-e.pos.y,q[2]-e.pos.z);if(!(l.gone[i]>0)&&d<r+.4){l.due[i]=.02+d*.03+R()*.22;l.busy=true}}
  let n=0;for(const c of cabs)if(n<6&&Math.hypot(c.x-e.pos.x,c.z-e.pos.z)<r*.8&&e.pos.y<3){n++;pay(c)}n=0;for(const b of boxes)if(n<2&&gap(b,e.pos)<r*.6){n++;ring(b,p1.set((b.a[0]+b.b[0])/2,(b.a[1]+b.b[1])/2,(b.a[2]+b.b[2])/2))}},
 swing(e){const a=e.a;if(!a?.alive||!a.pos)return;p0.set(a.pos.x,a.pos.y+(a.eye||1.6),a.pos.z);const c=Math.cos(a.pitch||0);hp.set(-Math.sin(a.yaw)*c,Math.sin(a.pitch||0),-Math.cos(a.yaw)*c).multiplyScalar(2).add(p0);line(p0,hp,.28,.1);touch(p0,hp)},
 land(e){const p=e.a?.pos;if(p&&e.speed>5)line(p0.copy(p),hp.copy(p).setY(p.y+.5),.3)}};
/** Called by rooms.js before the rooms are built. */
export function wake(L){sleep();home=L;for(const k in HEAR)offs.push(bus.on(k,e=>{if(here())HEAR[k](e)}));offs.push(bus.on('levelready',e=>{if(e?.level&&e.level!==home)sleep()}));
 L.tick.push((t,dt)=>{if(!here())return;dt=Math.min(dt,.05);if(flying.length)for(const p of flying)if(p.alive&&!p.stuck&&!(p.hole>0))line(p.prev,p.pos,Math.min(.2,.04+(p.radius||0)));for(const l of lots)if(l.busy)swell(l,dt);screens(dt)})}
export function sleep(){for(const f of offs)f();offs=[];lots=[];cabs=[];boxes=[];home=who=null}
/** For tests: what is there and what is gone right now. */
export const census=()=>({ears:offs.length,balloons:lots.reduce((s,l)=>s+l.n,0),gone:lots.reduce((s,l)=>s+l.gone.reduce((a,b)=>a+(b>0),0),0),cabinets:cabs.length,scores:cabs.map(c=>c.n),things:boxes.length,first:lots[0]?.list});
