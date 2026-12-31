// Throwing Knives: three fat circus knives fanned out of a ratchet hub by their ring pommels. The front one flies, the hub clicks round,
// the next takes its place; the fan closes as the hand runs out, and a reload is a card trick.
import {act,track,hump,ring,seg,EASE} from '../game/reload.js';
const TAU=Math.PI*2,sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},FAN=.5,B0=.106,BL=.198;   // angle between knives; where the blade starts, how long it is
let steel=null,paintM=null,throws=0;
/** One material for every painted part; the colour lives in the geometry, so a whole knife is three meshes. */
const paint=(k,g,c)=>{const n=g.attributes.position.count,a=new Float32Array(n*3),q=new k.THREE.Color(c);for(let i=0;i<n;i++)q.toArray(a,i*3);g.setAttribute('color',new k.THREE.BufferAttribute(a,3));return g};
const coat=k=>paintM||=new k.THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.38,clearcoat:.6,clearcoatRoughness:.25});
const tipQ=t=>Math.max(0,(t-.6)/.4),wide=t=>(.0215+.0125*sm(.1,.2,t)+.003*sm(.2,.6,t)-.003*Math.exp(-(((t-.085)/.035)**2)))*Math.pow(Math.max(0,1-tipQ(t)**1.55),.8);   // shoulders, straight sides, a blunt point
/** Painted steel: dark flat, bright ground bevel, brushed lines, a few honest scratches. u runs edge to edge, v guard to tip. */
const blade=k=>steel||=new k.THREE.MeshPhysicalMaterial({metalness:.72,roughness:.27,clearcoat:.3,clearcoatRoughness:.2,map:k.canvasTex(512,1024,(g,w,h)=>{let sd=11;const R=()=>(sd=sd*16807%2147483647)/2147483647;
 const G=g.createLinearGradient(0,0,w,0);for(const[p,c]of[[0,'#ffffff'],[.045,'#ffffff'],[.06,'#c3cfde'],[.2,'#dde6f0'],[.215,'#ffffff'],[.232,'#46536c'],[.25,'#6d7d98'],[.36,'#7b8ba6'],[.385,'#38445c'],[.41,'#4b5973'],[.5,'#5b6a86']]){G.addColorStop(p,c);G.addColorStop(1-p,c)}g.fillStyle=G;g.fillRect(0,0,w,h);
 for(let i=0;i<260;i++){const x=R()*w,y=R()*h,l=60+R()*220;g.strokeStyle=i%2?'rgba(255,255,255,.13)':'rgba(60,80,120,.1)';g.lineWidth=1+R()*2;g.beginPath();g.moveTo(x,y);g.lineTo(x+R()*6-3,y+l);g.stroke()}
 for(let i=0;i<16;i++){const x=(i%2?.06:.74)*w+R()*w*.18,y=R()*h*.8,d=(R()-.5)*50;g.lineCap='round';g.strokeStyle='rgba(84,102,134,.55)';g.lineWidth=2.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+d,y+22+R()*30);g.stroke();g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=1.5;g.beginPath();g.moveTo(x+3,y);g.lineTo(x+d+3,y+24);g.stroke()}})});
/** The blade: a fat leaf with a rolled edge, a ground bevel, a raised flat and a fuller down the middle. */
function bladeGeo(THREE){const S=[0,.1,.18,.22,.25,.52,.55,.58,.78,.9,.96,.99,1],H=[.42,.45,.62,.9,1,1,.97,.86,.6,.44,.34,.2,0],row=[...S.slice(1).reverse().map(s=>-s),...S],hh=[...H.slice(1).reverse(),...H],m=row.length,N=26,P=[],U=[],I=[];
 for(const f of[1,-1]){const o=P.length/3;for(let i=0;i<=N;i++){const t=1-(1-i/N)**1.5,w=wide(t),q=tipQ(t),T=.0108*(1-.2*t)*Math.sqrt(Math.max(0,1-q**3))+.0006,gr=sm(.0,.08,t)*(1-sm(.5,.66,t));
   for(let j=0;j<m;j++){const s=Math.abs(row[j]),y=s<.25?1+(hh[j]-1)*gr:hh[j];P.push(row[j]*w,f*T*y,-B0-BL*t);U.push(row[j]*.5+.5,t)}}
  for(let i=0;i<N;i++)for(let j=0;j<m-1;j++){const a=o+i*m+j,b=a+1,c=a+m,d=c+1;f>0?I.push(a,b,c,b,d,c):I.push(a,c,b,b,c,d)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g}
/** One knife: ring pommel at the origin, point toward -Z, flat side up. */
function knife(k,col){const {THREE,C,mesh,lathe,torus,cyl,ball,rbox,extrude,star,metal,bake}=k,g=new THREE.Group(),H=Math.PI/2,brass=metal(0xe0a23c),pm=coat(k),add=(geo,c,...a)=>g.add(mesh(paint(k,geo,c),pm,...a));
 g.add(mesh(bladeGeo(THREE),blade(k)));
 const hr=z=>.0136+.003*Math.sin(Math.PI*sm(0,1,(z-.02)/.076)),oval=(p,n=22)=>lathe(p,n).rotateX(-H).scale(1.14,.96,1),pr=[[.0001,.018],[.012,.018]];
 for(let i=0;i<=12;i++){const z=.02+i*.00625;pr.push([hr(z)-(i==0||i==12?.002:0),z])}pr.push([.011,.098],[.0001,.098]);add(oval(pr),col);
 add(oval([[hr(.087)-.002,.0815],[hr(.087)+.0012,.083],[hr(.087)+.0012,.0905],[hr(.087)-.002,.092]]),C.cream);
 for(const s of[-1,1]){add(rbox(.014,.005,.048,.0024,2),C.charcoal,0,s*.0146,-.052);for(const z of[-.0375,-.0665])g.add(mesh(cyl(.0042,.005,.004,14),brass,0,s*.0178,z,s<0?Math.PI:0));   // inlay and rivets
  add(extrude(star(.0175,.0086),.003,.0016,2).rotateX(-H),col,0,s*.0078,-B0-BL*.5,0,s<0?Math.PI:0,0)}                                // an enamel star let into the steel
 g.add(mesh(torus(.0155,.0062,20),brass,0,0,0,H),mesh(cyl(.0085,.0105,.014,16),brass,0,0,-.0185,-H),mesh(rbox(.062,.03,.0155,.0072,3),brass,0,0,-.103));
 for(const x of[-1,1])g.add(mesh(ball(.0108,14),brass,x*.032,0,-.103));
 return bake(g)}
const COL=k=>[k.C.red,k.C.amber,k.C.teal];

// the reload: a stage magician. The empty hub is his coin: flicked up, it rings and turns over, twice, nothing on this side, nothing on that; he catches it and a pack of six leaps out, is swept open into a peacock's tail one click at a time, admired, clapped shut and dealt.
const MOVE={x:[[0,0],[.17,-.015,'back'],[.36,0],[.6,.07],[.8,.065],[1,0,'in']],y:[[0,0],[.06,-.03,'out'],[.105,.06,'snap'],[.22,.05],[.35,.06],[.375,.0,'out'],[.42,.065,'snap'],[.76,.075],[.8,.1,'out'],[.85,.02,'hard'],[.92,.05,'out'],[1,0,'hard']],z:[[0,0],[.12,-.03,'out'],[.35,-.04],[.42,-.24],[.8,-.24],[1,0]],
  rx:[[0,0],[.06,-.3],[.105,.35,'snap'],[.35,.1],[.38,-.2,'out'],[.43,.72,'snap'],[.78,.66],[.85,.2,'hard'],[1,0,'in']],ry:[[0,0],[.06,.15],[.2,-.1],[.36,.1],[.42,-.1,'snap'],[.8,.05],[1,0]],
  rz:[[0,0],[.06,.12],[.2,-.2],[.36,-.35],[.42,-.45,'snap'],[.62,-.12],[.8,-.2],[.86,.1,'hard'],[1,0]]},
 COINY=[[.095,0],[.225,.25,'out'],[.36,0,'in']],COINR=[[.095,0],[.36,-Math.PI*4,'lin']],COINX=[[.095,0],[.2,-.05,'out'],[.36,0]],BIG=[[0,1],[.06,.85],[.2,1.8,'back'],[.26,1.8],[.36,1.15,'in'],[.385,.8,'out'],[.43,1.45,'back'],[.8,1.4],[.85,1,'hard']],SWEEP=[[.37,-1.2],[.43,-1.2],[.64,1.2,'io']],LEAP=[[.37,0],[.43,1,'back']],WIDE=[[.64,1],[.72,1.07,'spring'],[.79,1.14,'out'],[.85,.02,'hard'],[.92,.02],[1,1,'in']];
export default {id:'ThrowingKnives',name:'Throwing Knives',desc:'Six quick knives, then reload\nlight on your feet',tier:0,cls:'thrown',
 auto:false,aim:'zoom',recoil:[.9,.25],rpm:150,damage:52,head:2,mag:6,reload:.9,equip:.2,spread:.6,pellets:1,knock:.5,range:110,move:1.08,
 proj:{kind:'ball',color:0xdfe9f5,speed:60,gravity:7,radius:.07,life:2.5,spin:26,sticky:.8,trail:{color:0xf2f7ff,width:.05,life:.12},
  build(k){const o=knife(k,COL(k)[0]);o.position.z=.155;const r=k.group(o);r.rotation.z=Math.PI/2;r.scale.setScalar(1.35);return k.bake(k.group(r))}},   // on edge, so it cartwheels in the plane of its blade
 hip:[.2,-.165,-.31],hipRot:[.62,.2,-.1],adsDist:.36,zoom:.8,kick:0.8,
 build(k){const {THREE,C,mesh,lathe,cyl,torus,extrude,star,metal,bake}=k,g=new THREE.Group(),F=new THREE.Group(),hub=new THREE.Group(),dial=new THREE.Group(),brass=metal(0xe0a23c),pm=coat(k),H=Math.PI/2;
  F.rotation.x=.2;g.add(F);
  // the hub: a charcoal saucer below, a six-lobed cap on top that ratchets one click per throw, a brass star bolt through both
  hub.add(mesh(paint(k,lathe([[0,-.033],[.02,-.033],[.028,-.029],[.0305,-.023],[.028,-.018],[0,-.017]],36),C.charcoal),pm),mesh(torus(.0292,.0028,28),brass,0,-.0225,0,H),mesh(cyl(.0095,.0095,.04,18),brass),mesh(cyl(.013,.015,.006,18),brass,0,-.034,0));
  const lobe=new THREE.Shape();for(let i=0;i<=72;i++){const a=i/72*TAU,r=.0262*(1+.085*Math.cos(a*6));lobe[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
  dial.add(mesh(paint(k,extrude(lobe,.007,.0035,3).rotateX(-H),C.charcoal),pm,0,.0215,0),mesh(torus(.0165,.0023,28),brass,0,.0275,0,H),mesh(extrude(star(.0118,.0062),.005,.0018,2).rotateX(-H),brass,0,.029,0));
  for(let i=0;i<6;i++){const a=i/6*TAU;dial.add(mesh(paint(k,k.ball(.0037,10),i?C.cream:COL(k)[0]),pm,Math.cos(a)*.0229,.0275,Math.sin(a)*.0229))}
  const D=bake(dial);F.add(bake(hub),D);
  const kn=COL(k).map(c=>{const o=knife(k,c);F.add(o);return o});
  const ex=kn.map(o=>{const c=o.clone();c.visible=false;F.add(c);return c});                                      // the other half of the pack: same knives again, only seen in the trick
  const tip=new THREE.Vector3(-Math.sin(FAN),0,-Math.cos(FAN)).multiplyScalar(B0+BL);tip.y=.012;tip.applyAxisAngle(new THREE.Vector3(1,0,0),.2);
  g.userData={muzzle:tip,tipL:new THREE.Vector3(0,.1,-.24),sight:new THREE.Vector3(0,.115,0),fx:{kn,ex,D,F,q:[0,1,2],slot:[0,1,2],size:[1,1,1],fly:-1,ft:9,was:0,click:0,turn:0,open:1,wind:0}};return g},
 anim(g,s,dt){const f=g.userData.fx;if(!f?.kn)return;dt=Math.min(dt||.016,.05);const r=s.reload,e=x=>1-Math.exp(-dt*x);
  if(s.fire>f.was+.2){f.fly=f.q.shift();f.q.push(f.fly);f.ft=0;f.click++}f.was=s.fire;                         // the front knife leaves, everybody moves up one
  if(f.ft<1&&(f.ft+=dt/.07)>=1){f.slot[f.fly]=3.1;f.size[f.fly]=0;f.fly=-1}
  const n=r>.42?3:Math.min(3,Math.ceil(s.ammo*6-.01));
  if(r>.37){f.fly=-1;for(let i=0;i<3;i++){f.slot[f.q[i]]=i;f.size[f.q[i]]=1}}                                        // the new pack is there: whole at once, reload3d shows it
  f.wind+=((s.spin||0)*(1-s.fire)-f.wind)*e(26);f.turn+=(f.click-f.turn)*e(24);
  f.D.rotation.y=f.turn*TAU/6;
  for(let i=0;i<3;i++){const o=f.kn[i],at=f.q.indexOf(i),fly=f.fly===i,on=at<n,to=n>2?at:n===2?at+.5:1;
   if(!fly){f.slot[i]+=(to-f.slot[i])*e(22);f.size[i]+=((on?1:0)-f.size[i])*e(on?20:40)}
   const S=fly?0:f.slot[i],k=1-S,z=fly?f.ft*f.ft*.42:0,lead=at===0&&!fly?f.wind:0,a=k*FAN+Math.sin(s.t*1.7+i*2.1)*.014;
   o.visible=fly||f.size[i]>.03;o.scale.setScalar(Math.max(.03,f.size[i]));o.rotation.set((fly?-f.ft*.5:0)+lead*.12,a,Math.sin(s.t*1.3+i)*.02+k*.05);
   o.position.set(-Math.sin(a)*z,.012*k,-Math.cos(a)*z+lead*.014)}},
 beats:[[.06,'lift',.4],[.1,'toss',.7,'spark'],[.36,'rack',.7],[.42,'pop',1.1,'spark'],[.475,'tick',.4],[.505,'tick',.5],[.53,'tick',.6],[.555,'tick',.7],[.585,'tick',.85],[.64,'hiss',.6,'spark','tipL'],[.85,'slam',1],[1,'slam',.9]],
 reload3d(t,o,u,x){act(o,t,MOVE);const f=u.fx,S=track(t,SWEEP),L=track(t,LEAP),W=track(t,WIDE);
  o.s+=.14*hump(t,.4,.52)-.12*hump(t,.84,.92);o.rz+=.12*ring(t,.42,5)+.07*ring(t,.85,5);o.ry+=.12*Math.sin(seg(t,.64,.8)*TAU);                         // the tail catches the light
  f.F.scale.multiplyScalar(track(t,BIG));const up=track(t,COINY),lean=.62+o.rx;f.F.position.y+=up*Math.cos(lean);f.F.position.z-=up*Math.sin(lean);f.F.position.x+=track(t,COINX);if(t<.36)f.F.rotation.x+=track(t,COINR)+.75*hump(t,.1,.36);f.D.rotation.y-=TAU*EASE.io(seg(t,.43,.64));
  if(t<.37){const k=EASE.in(seg(t,.0,.06)),z=EASE.in(seg(t,.03,.095));for(const i of f.q){const n=f.kn[i];if(i===f.fly||!n.visible)continue;n.rotation.y*=1-k;n.position.z+=.3*z;n.scale.multiplyScalar(1-.9*z);if(z>=1)n.visible=false}}   // what is left goes up the sleeve
  else for(let j=0;j<6;j++){const n=(j&1?f.ex:f.kn)[f.q[2-(j>>1)]],home=((j>>1)-1)*FAN,far=-1.2+j*.48,b=t<.85?(Math.min(S,far))*W:home*W,late=EASE.back(seg(S,far-.42,far+.02));                   // j 0 = right end
    n.visible=L>.04&&(t<.985||!(j&1));n.scale.setScalar(Math.max(.05,L)*(1+.05*(t<.85?late:0)));n.rotation.set(0,b,t<.85?(1-late)*-.5*(j?1:0):0);n.position.set(0,.004*(j&1?-1:j)*(t<.85?1:1-seg(t,.86,1))+.012*((j>>1)-1)*seg(t,.86,1),.16*(1-L))}},
 // a coin that rings, a felt glove that shuts; a spring; six clicks up a scale and a chord; a pack of cards the size of a door
 click:{toss(v,d){v.tone({f:2637,t:.26,g:.12,delay:d,fm:{f:15,d:22}}).tone({f:3951,t:.2,g:.07,delay:d}).tone({f:7100,t:.07,g:.04,delay:d}).noise({f:3600,q:4,t:.012,g:.4,delay:d}).noise({f:800,f2:2200,q:1.4,t:.09,g:.2,a:.02,delay:d})},
  rack(v,d,w){v.noise({f:900,f2:2600,q:1.4,t:.09,g:.34,a:.02,delay:d}).noise({f:3000,q:4,t:.014,g:.2,delay:d+.06})},
  tick(v,d,w,n){const f=1180*[1,1.122,1.26,1.5,1.682][Math.max(0,n-4)%5];v.noise({type:'highpass',f:4600,t:.014,g:.34,delay:d}).tone({f,t:.2,g:.09,delay:d}).tone({f:f*2.76,t:.1,g:.045,delay:d}).tone({type:'square',f:f*.6,f2:f*.35,t:.014,g:.1,delay:d})},
  hiss(v,d,w){for(let i=0;i<4;i++)v.tone({f:2360*[1,1.26,1.5,2][i],t:.34-.04*i,g:.06,delay:d+i*.018});v.noise({type:'highpass',f:6000,t:.2,g:.1,a:.02,delay:d})},
  slam(v,d,w,n){v.noise({f:n>8?1900:3400,f2:n>8?6500:1500,q:1.6,t:n>8?.09:.04,g:.6,delay:d}).noise({type:'highpass',f:4200,t:.018,g:.45,delay:d}).tone({f:3380,t:n>8?.3:.08,g:.07,delay:d}).tone({f:5070,t:n>8?.2:.05,g:.04,delay:d}).thump(.55,185,.09,d)}},
 // steel leaving a fan of steel: a ratchet tick, a "shing" that rings in three pitches, the flutter of a spinning blade going away
 fire(v){const p=[1,1.122,.944][throws++%3];v.noise({type:'highpass',f:6500,f2:4200,t:.022,g:.4}).tone({type:'square',f:2100*p,f2:1300*p,t:.014,g:.1}).noise({f:2600*p,f2:7800*p,q:3,t:.11,g:.34,a:.012})
  .tone({f:3380*p,t:.26,g:.075,delay:.012}).tone({f:5230*p,t:.17,g:.045,delay:.012}).tone({f:7410*p,t:.1,g:.025,delay:.012}).noise({f:900,f2:320,q:1.1,t:.13,g:.4,a:.018});
  for(let i=0;i<4;i++)v.noise({f:1700-i*230,q:2.2,t:.034,g:.2-i*.042,delay:.07+i*.042,a:.01});v.thump(.5,175,.09)}};
