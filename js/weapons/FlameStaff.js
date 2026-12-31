// S'more Trouble: three fat burnt roots twisted like rope, brass talons, and a ruby on fire. The embers in the grooves are the ammo: the glow
// creeps up towards the head as you shoot. Every fireball steals the flame off the stone, and it leaps back up. The fire leans when you run.
import {act,part,track,hump,hold,rattle,ring,seg,EASE} from '../game/reload.js';
const TAU=Math.PI*2,HZ=-.655,CZ=-.515,SHOT=0xff7a1c;                              // HZ = centre of the ruby, CZ = where the talons are hinged
const cl=x=>x<0?0:x>1?1:x,sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
/** The shaft: one swept skin with three lobes that wind round each other. aS = how deep in a groove, how far up (0 grip .. 1 head), place across the root, which root. */
function roots(THREE){const N=88,M=42,P=[],S=[],I=[],z0=.262,z1=-.53;
 for(let i=0;i<=N;i++){const f=i/N,z=z0+(z1-z0)*f,fat=.033+.012*sm(.4,1,f)+.004*sm(.16,0,f)+.0035*Math.sin(f*21+1),cx=.007*Math.sin(f*7.5),cy=.006*Math.sin(f*6+2);
  for(let j=0;j<=M;j++){const a=j/M*TAU,w=(a-f*8.2)*1.5,c=Math.abs(Math.cos(w)),lane=Math.floor(w/Math.PI+.5),gr=Math.pow(1-c,1.7),r=fat*(.66+.44*Math.pow(c,.62))*(1+.035*Math.sin(f*47+lane*2.4)*c+.02*Math.sin(f*90+a*3));
   P.push(cx+Math.cos(a)*r,cy+Math.sin(a)*r,z);S.push(gr,(.06-z)/.57,Math.sin(w),((lane%3)+3)%3)}}
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;I.push(a,a+1,b,a+1,b+1,b)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aS',new THREE.Float32BufferAttribute(S,4));g.setIndex(I);g.computeVertexNormals();return g}
/** A fat bent finger: a round section that swells and tapers along a path of [out from the axis, forward, thickness]. */
function finger(THREE,pts,n=22,m=12){const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(0,p[0],-p[1]))),R=new THREE.SplineCurve(pts.map((p,i)=>new THREE.Vector2(i,p[2]))),P=[],I=[],p=new THREE.Vector3(),t=new THREE.Vector3();
 for(let i=0;i<=n;i++){const f=i/n;c.getPoint(f,p);c.getTangent(f,t);let r=R.getPoint(f).y;if(f>.86)r*=Math.sqrt(Math.max(0,1-((f-.86)/.14)**2));for(let j=0;j<m;j++){const a=j/m*TAU,s=Math.sin(a)*r,q=Math.cos(a)*r*1.12;P.push(q,p.y+t.z*-s,p.z+t.y*s)}}
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*m+j,b=i*m+(j+1)%m,c=a+m,d=b+m;I.push(a,b,c,b,d,c)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
/** The ruby: rings of eight corners, each turned half a step, so every face is a proper cut facet. */
function ruby(THREE){const R=[[0,.086],[.043,.052],[.066,.008],[.062,-.014],[.043,-.052],[.022,-.074],[0,-.077]],V=[],P=[];R.forEach(([r,z],i)=>{const o=[];for(let j=0;j<8;j++){const a=(j+(i%2)*.5)/8*TAU+.2;o.push([Math.cos(a)*r,Math.sin(a)*r,z])}V.push(o)});
 for(let i=0;i<R.length-1;i++)for(let j=0;j<8;j++){const o=i%2,a=V[i][j],b=V[i][(j+1)%8],c=V[i+1][(j+o)%8],d=V[i+1][(j+o+1)%8],e=V[i+1][(j+o+7)%8];if(R[i][0])P.push(...a,...c,...b);if(R[i+1][0])P.push(...a,...(o?V[i+1][j]:e),...c)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();return g}
/** One tongue of fire: a round teardrop standing on y = 0. aF = height along it, its own rhythm. */
function tongue(THREE,h,r,ph,x=0,z=0,lean=0){const p=[];for(let i=0;i<=16;i++){const v=i/16;p.push(new THREE.Vector2(Math.max(.0001,r*Math.sin(Math.PI*Math.pow(v,.6))),v*h))}const g=new THREE.LatheGeometry(p,16),n=g.attributes.position.count,a=new Float32Array(n*2);for(let i=0;i<n;i++){a[i*2]=g.attributes.position.getY(i)/h;a[i*2+1]=ph}
 g.setAttribute('aF',new THREE.BufferAttribute(a,2));if(lean)g.rotateX(Math.hypot(x,z)?lean:0).rotateY(Math.atan2(x,z));g.translate(x,0,z);return g}
function merge(THREE,gs){const out=new THREE.BufferGeometry(),idx=[];let o=0;for(const g of gs){for(const i of g.index.array)idx.push(i+o);o+=g.attributes.position.count}
 for(const[n,s]of[['position',3],['normal',3],['aF',2]]){const a=new Float32Array(o*s);let k=0;for(const g of gs){a.set(g.attributes[n].array,k);k+=g.attributes[n].array.length}out.setAttribute(n,new THREE.BufferAttribute(a,s))}out.setIndex(idx);return out}
const GLSL_V='varying vec3 vG,vGn;\n',GLSL_F='varying vec3 vG,vGn;uniform float uT,uHeat,uGem,uA,uB;uniform vec3 uC;\n';
/** Give a standard material extra code: `body` may use vG (position), vGn (normal), uT, uHeat, uGem and the uniform uC. */
function hot(m,U,uC,key,body,vhead='',vbody='',fhead=''){m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{uC:{value:uC}});s.vertexShader=GLSL_V+vhead+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvG=position;vGn=normal;'+vbody);
  s.fragmentShader=GLSL_F+fhead+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+body)};m.customProgramCacheKey=()=>'flamestaff-'+key;return m}
const LIT='{vec3 d=uC-vG;float l=length(d),k=max(0.,1.-l/.2);totalEmissiveRadiance+=vec3(1.,.3,.045)*k*k*(.25+1.1*max(0.,dot(normalize(vGn),d/l)))*uHeat;}';   // metal is lit by the fire it holds, on the side that faces it

// the reload: pfft. It has gone out, in front of everybody. It hangs its head, coughs a little smoke, looks away. A box of giant matches hops up beside it; the first scratch only makes a spark. So it winds up properly, tears its own ruby down the box, and WHOOMP: claws shut round the fire, embers race down the wood, very much on fire again.
const OUT=.09,TRY=.4,LIGHT=.655,CLAP=.84,
 MOVE={x:[[0,0],[.09,-.01],[.2,-.005],[.32,.012],[.38,.0],[.46,.01],[.6,.03],[.66,-.01,'hard'],[.78,.02],[1,0]],
  y:[[0,0],[.05,.03,'out'],[.1,.02,'in'],[.2,.035],[.29,.03],[.37,.01],[.415,.05,'hard'],[.47,.03],[.6,.04],[.625,.035],[.665,.125,'hard'],[.72,.075],[.86,.085],[.92,.11,'out'],[1,0,'hard']],
  z:[[0,0],[.1,.02],[.3,.03],[.6,.075],[.665,-.07,'hard'],[.8,-.03],[1,0]],
  rx:[[0,0],[.05,.1,'out'],[.11,-.12,'in'],[.2,-.27],[.3,-.24],[.38,-.12],[.42,.05,'hard'],[.48,-.05],[.6,-.17],[.625,-.19],[.67,.36,'hard'],[.78,.2],[.9,.26],[.93,.34,'out'],[1,-.03,'hard']],
  ry:[[0,0],[.12,0],[.2,-.2],[.29,-.17],[.35,-.03,'out'],[.6,.1],[.67,-.06],[.8,.14],[1,0]],
  rz:[[0,0],[.12,.04],[.21,-.34],[.3,-.3],[.37,.02,'out'],[.6,.2],[.67,-.24,'hard'],[.8,.04],[1,0]],
  s:[[0,0],[.05,.1],[.11,-.14,'in'],[.2,-.08],[.36,0],[.415,.1,'hard'],[.47,0],[.6,-.19],[.665,.24,'hard'],[.73,-.06],[.8,0],[.93,.07],[1,-.06,'in']]},
 // the box, beside the ruby: hops in, is scratched, waits for the wind-up, is torn past, and tumbles away
 BOX={x:[[0,.55],[.27,.55],[.35,.106,'out'],[.6,.106],[.66,.106],[.8,.95,'lin']],y:[[0,-.5],[.27,-.5],[.35,.03,'back'],[.6,.03],[.66,.03],[.72,.2,'out'],[.8,-.1,'in']],z:[[0,-.05],[.35,-.05],[.385,-.12],[.42,.05,'hard'],[.5,-.03],[.6,-.2],[.625,-.21],[.668,.22,'hard'],[.8,.3]],
  rx:[[0,1.2],[.27,1.2],[.36,0,'back'],[.66,0],[.8,-4,'lin']],rz:[[0,-3],[.27,-3],[.36,-.5,'back'],[.66,-.5],[.8,-5,'lin']]},PEEK={z:[[0,0],[.12,0],[.22,-.05,'back'],[.8,-.05],[CLAP,0,'in']]};
export default {id:'FlameStaff',name:"S'more Trouble",desc:'Lobs fireballs that burst\nand leave a burn',tier:4,cls:'staff',
 auto:false,aim:'zoom',recoil:[2.6,.4],rpm:52,damage:88,head:1.3,mag:6,reload:1.8,equip:.4,spread:1.4,pellets:1,knock:.35,range:35,move:1,
 proj:{kind:'ball',color:SHOT,speed:52,gravity:5,radius:.15,life:2.4,explode:2.6,burn:8,trail:{color:SHOT,width:.13,life:.28},
  build(k){const {THREE,mesh,ball,glow,mat,group,bake}=k,g=group(),r=.15,heart=glow(0xffd766,2.6),fl=glow(0xff4a06,1.15),deep=glow(0xc81c04,.8),char=mat(0x33201c,{rough:.85});   // a white-hot heart in a shell of swirling tongues and crust
   g.add(mesh(ball(r*.74,18),heart));const tg=(h,w)=>tongue(THREE,h,w,0).rotateX(Math.PI/2);const A=tg(r*2.5,r*.5),B=tg(r*1.9,r*.36);
   for(let i=0;i<5;i++){const a=i/5*TAU;g.add(mesh(A,fl,Math.cos(a)*r*.52,Math.sin(a)*r*.52,-r*.62,Math.sin(a)*.2,-Math.cos(a)*.2+.22*Math.sin(a),0))}
   for(let i=0;i<5;i++){const a=(i+.5)/5*TAU;g.add(mesh(B,deep,Math.cos(a)*r*.6,Math.sin(a)*r*.6,-r*.45,Math.sin(a)*.3,-Math.cos(a)*.3+.25*Math.sin(a),0))}
   for(let i=0;i<6;i++){const a=i*2.4,q=.35+.5*(i/6);g.add(mesh(new THREE.DodecahedronGeometry(r*.2),char,Math.cos(a)*r*q*.9,Math.sin(a)*r*q*.9,-r*.84*Math.sqrt(1-q*q*.7),i,i*2,0,[1,1,.7]))}return bake(g)}},
 hip:[.335,-.45,-.265],hipRot:[.7,.17,0],adsDist:.36,zoom:.82,kick:2.3,
 build(k){const {C,THREE,rbox,cylZ,ball,lathe,torus,mesh,mat,plastic,glow,bake,group}=k,V=THREE.Vector3,g=group(),st=group(),PI=Math.PI,H=PI/2;
  const U={uT:{value:0},uHeat:{value:1},uGem:{value:1},uA:{value:0},uB:{value:1.2}},gem=new V(0,0,HZ),std=(c,r,m)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
  const brass=hot(std(0xf0a93a,.27,.78),U,gem,'lit',LIT),bronze=hot(std(0x9a5a22,.42,.65),U,gem,'lit',LIT),leather=mat(0xa82c22,{rough:.6}),seam=mat(0x5e1613,{rough:.75}),stud=mat(0xd3122c,{rough:.15,clear:1,emissive:0xff2a10,glow:.35});
  const turn=(p,n=32)=>lathe(p,n).rotateX(-H);                                 // [radius, forward]
  // the wood: brown and worn at the grip, burnt black at the head, with live embers down in the grooves and across the char
  const wood=hot(std(0xffffff,.78,0),U,gem,'wood',`{float gr=vS.x,p=vS.y,b=smoothstep(.05,.9,p),grain=.5+.28*sin(vS.z*8.+sin(p*17.+vS.w*2.)*1.8)+.22*sin(vS.z*15.+sin(p*39.+vS.w)*2.2+p*20.);
    float cell=p*(17.)+vS.w*.37+.16*sin(vS.z*4.+vS.w*3.),ck=smoothstep(.1,.02,abs(fract(cell)-.5))*smoothstep(.3,.75,p)*smoothstep(1.02,.7,abs(vS.z));
    vec3 c=mix(mix(vec3(.30,.125,.052),vec3(.44,.21,.09),grain),mix(vec3(.052,.03,.024),vec3(.1,.055,.038),grain),b);c=mix(c,c*1.7+.015,smoothstep(.35,0.,gr)*.6);c*=1.-.75*smoothstep(.15,.7,gr);c*=1.-.7*ck;diffuseColor.rgb=c;
    float on=smoothstep(uA-.05,uA+.05,p)*smoothstep(uB+.06,uB-.06,p),e=smoothstep(.5,.95,gr)+ck*.6*smoothstep(.45,.9,p),fl=.72+.28*sin(uT*3.1+p*23.+vS.w*2.)*sin(uT*4.7-p*11.);
    float edge=exp(-pow((p-(uB<1.05?uB:uA))*16.,2.));e*=on*fl*(.55+.65*p)+edge*.9*step(.02,on);totalEmissiveRadiance+=mix(vec3(1.,.085,.004),vec3(1.,.36,.03),e*e*.7)*e*(1.15+.8*uHeat);}`+LIT.replace('*uHeat','*uHeat*.45'),
   'attribute vec4 aS;varying vec4 vS;\n','vS=aS;','varying vec4 vS;\n');
  g.add(mesh(roots(THREE),wood));
  // grip: red leather wound in fat turns between two brass rings; brass foot with its own small ruby
  for(let i=0;i<9;i++)st.add(mesh(new THREE.TorusGeometry(.037,.0092,8,22),leather,0,.002,.092-i*.0165,.12,0,0,[1,1,1.15]));st.add(mesh(cylZ(.039,.039,.15,24),seam,0,.002,.026));
  for(const z of[.104,-.054])st.add(mesh(turn([[.03,-.009],[.045,-.0085],[.048,-.004],[.048,.004],[.045,.0085],[.03,.009]]),brass,0,.002,z));
  st.add(mesh(turn([[.0001,-.3],[.018,-.298],[.032,-.288],[.0385,-.272],[.0385,-.258],[.033,-.25],[.035,-.243],[.041,-.236],[.041,-.224],[.034,-.218]]),brass),mesh(new THREE.OctahedronGeometry(.016,1),stud,0,0,.299));
  // two brass bands with rivets, and the fluted cup the talons grow from
  for(const[z,r]of[[-.225,.043],[-.425,.0495]]){st.add(mesh(turn([[r-.012,-.0125],[r-.001,-.012],[r+.002,-.0085],[r,-.005],[r,.005],[r+.002,.0085],[r-.001,.012],[r-.012,.0125]]),brass,.002,0,z));for(let i=0;i<6;i++){const a=i/6*TAU+.3;st.add(mesh(ball(.0052,8),bronze,Math.cos(a)*r+.002,Math.sin(a)*r,z))}}
  st.add(mesh(turn([[.036,.468],[.047,.47],[.05,.476],[.047,.483],[.044,.488],[.05,.5],[.058,.513],[.0605,.522],[.058,.53],[.05,.533],[.036,.53],[.022,.548],[.0001,.552]],36),brass));
  for(let i=0;i<12;i++){const a=(i+.5)/12*TAU;st.add(mesh(rbox(.007,.006,.026,.003,2),bronze,Math.sin(a)*.0505,Math.cos(a)*.0505,-.4985,Math.cos(a)*.42,-Math.sin(a)*.42,-a))}
  const s=bake(st);while(s.children.length)g.add(s.children[0]);
  // four talons, drawn as one: brass fingers with a knuckle, burnt bronze nails. Local origin = hinge
  const local=new V(0,-.047,HZ-CZ),bl=hot(std(0xf0a93a,.27,.78),U,local,'lit',LIT),nl=hot(std(0x7d4218,.38,.6),U,local,'lit',LIT),path=[[-.004,-.012,.0135],[.02,.012,.0165],[.043,.046,.0155],[.051,.09,.0165],[.04,.132,.0145]],nail=[[.0435,.122,.0162],[.0335,.146,.015],[.014,.17,.0115],[-.008,.183,.0065]];
  const fg=bake(group(mesh(finger(THREE,path),bl),mesh(ball(.0195,14),bl,0,.0505,-.082,0,0,0,[1.02,.9,1]),mesh(torus(.0165,.004,18),bl,0,.0425,-.124,.32,0,0,[1.1,1,1]),mesh(ball(.0175,12),bl,0,0,0),mesh(finger(THREE,nail,16),nl)));
  const u=g.userData;u.claws=fg.children.map(m=>{const i=new THREE.InstancedMesh(m.geometry,m.material,4);i.frustumCulled=false;i.castShadow=i.receiveShadow=true;g.add(i);return i});
  // a box of giant matches for the reload, parked in the cup and out of sight
  const BX=group(mesh(rbox(.062,.13,.21,.012,3),leather),mesh(rbox(.05,.112,.222,.008,2),mat(0xf4e3c0)),mesh(rbox(.066,.096,.19,.004,2),mat(0x3a2622)),mesh(rbox(.05,.136,.12,.006,2),mat(0xf4e3c0)));
  for(const[h,w,m]of[[.075,.03,mat(0xf0a93a)],[.045,.017,leather]])BX.add(mesh(tongue(THREE,h,w,0).rotateX(-H),m,0,.069,h*.5-.002,0,0,0,[1,.28,1]));
  for(let i=0;i<4;i++)BX.add(mesh(ball(.011,10),leather,(i-1.5)*.0115,.03-.02*(i%2),.113));
  u.box=bake(BX);u.box.visible=false;u.box.position.z=HZ;g.add(u.box);
  // the burning ruby, its fire, and sparks
  const gm=new THREE.MeshPhysicalMaterial({color:0x96031a,roughness:.16,clearcoat:1,clearcoatRoughness:.06,flatShading:true});
  hot(gm,U,new V(),'gem',`{vec3 n=normalize(normal),v=normalize(vViewPosition);float f=max(0.,dot(n,v)),w=sin(vG.x*62.+uT*2.1)*sin(vG.y*55.-uT*2.6)*sin(vG.z*48.+uT*1.7+n.x*3.),q=smoothstep(.35,1.,f+w*.35);
    totalEmissiveRadiance+=(mix(vec3(.26,.0,.012),vec3(.95,.055,.008),q)+vec3(1.,.5,.1)*pow(q,7.)*.45)*uGem;}`);
  u.ruby=mesh(ruby(THREE),gm,0,0,HZ);g.add(u.ruby);
  const fire=new THREE.ShaderMaterial({uniforms:U,vertexShader:`attribute vec2 aF;uniform float uT;varying float vH,vP;varying vec3 vN,vV;void main(){float h=aF.x,p=aF.y;vec3 q=position;float w=h*sqrt(h);
     q.x+=w*.021*sin(h*7.-uT*10.+p);q.z+=w*.021*sin(h*8.-uT*8.6+p*1.7);q+=normal*.008*h*sin(h*13.-uT*15.+p*2.);q.y*=1.+.13*sin(uT*7.3+p*3.);vH=h;vP=p;vec4 m=modelViewMatrix*vec4(q,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}`,
   fragmentShader:`uniform float uT;varying float vH,vP;varying vec3 vN,vV;void main(){float f=abs(dot(normalize(vN),normalize(vV))),k=f*1.05-vH*.8-.12+.12*sin(vH*11.-uT*13.+vP);
     if(vH>.5&&sin(vH*19.-uT*12.+vP*3.)*.5+.5<(vH-.5)*1.1-f*.35)discard;vec3 c=mix(vec3(.74,.03,.004),vec3(1.,.17,.006),smoothstep(-.4,-.02,k));c=mix(c,vec3(1.,.42,.02),smoothstep(.12,.3,k));c=mix(c,vec3(1.,.8,.22),smoothstep(.5,.75,k));
     gl_FragColor=vec4(c*1.35,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});
  u.fire=new THREE.Mesh(merge(THREE,[tongue(THREE,.185,.046,0),tongue(THREE,.135,.03,2.1,.034,.012,.22),tongue(THREE,.12,.028,4,-.03,.022,.25),tongue(THREE,.145,.03,5.2,-.008,-.036,.2)]),fire);u.fire.position.z=HZ;u.fire.frustumCulled=false;g.add(u.fire);
  u.sparks=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.0052),glow(0xffa02c,2.6),6);u.sparks.frustumCulled=false;g.add(u.sparks);
  Object.assign(u,{U,o:new THREE.Object3D(),q:new THREE.Quaternion(),q2:new THREE.Quaternion(),up:new V(0,1,0),d:new V(0,1,0),e:new V(),p:new V(),was:new V(),lean:new V(),size:1,vs:0,last:-9,f0:0,open:0});
  u.muzzle=new V(0,0,HZ-.12);u.sight=new V(0,.2,0);return g},
 anim(g,s,dt){const u=g.userData,U=u.U;if(!U)return;const R=s.reload,on=R>=0,gap=s.t-u.last;u.last=s.t;dt=Math.min(dt||.016,.05);
  // the fire: a shot tears it off the stone and it springs back before the next one. Out of ammo or reloading it dies down
  const flick=on?(R<LIGHT?(1-sm(0,OUT,R))*(.7+.3*Math.sin(R*150)):1+.75*Math.exp(-(R-LIGHT)*11)):0,lit=!on||R>=LIGHT?1:0,out=on?1-Math.min(1,flick):0,want=on?flick:s.ammo<=0?.12:.8+.2*s.ammo+.12*s.spin;
  if(on&&R>=LIGHT&&u.lit===0){u.size=.9;u.vs=9}u.lit=lit;if(s.fire>u.f0+.2){u.size=.22;u.vs=0}u.f0=s.fire;u.vs+=((want-u.size)*190-u.vs*15)*dt;u.size=Math.min(on?1.75:1.35,Math.max(.02,u.size+u.vs*dt));if(gap>1||gap<0){u.size=want;u.vs=0}
  // it burns straight up in the world, whatever the staff does, and streams behind you when you move
  g.updateWorldMatrix(true,false);u.p.set(0,0,HZ).applyMatrix4(g.matrixWorld);if(gap>.3||gap<0||u.p.distanceToSquared(u.was)>9)u.was.copy(u.p);
  u.e.subVectors(u.p,u.was).multiplyScalar(-.05/dt).clampLength(0,.75);u.was.copy(u.p);u.lean.lerp(u.e,1-Math.exp(-dt*7));g.getWorldQuaternion(u.q).invert();u.d.copy(u.up).add(u.lean).normalize().applyQuaternion(u.q);
  u.fire.quaternion.setFromUnitVectors(u.up,u.d);const z=u.size,F=s.fire;u.fire.scale.set(.45+.55*z+.25*F,z,.45+.55*z+.25*F);u.fire.visible=z>.05;u.fire.position.set(0,0,HZ).addScaledVector(u.d,.024);
  // embers in the grooves: the ammo
  U.uT.value=s.t%500;U.uHeat.value=(.35+.5*z)*(.92+.08*Math.sin(s.t*13)*Math.sin(s.t*7.7))+2*F;U.uGem.value=(on?.12+.88*(1-out):.35+.65*cl(s.ammo*9))*(1+.12*Math.sin(s.t*5))+2.6*F+(on?.5*hump(R,TRY,TRY+.07)+(R>=LIGHT?3.2*Math.exp(-(R-LIGHT)*12):0):0);
  U.uA.value=on?(R<LIGHT?1.12-.87*s.ammo+(.1+.87*s.ammo)*sm(0,OUT,R):1.22-1.57*sm(LIGHT,.93,R)):1.12-.87*s.ammo-(s.ammo>=1?.6:0);U.uB.value=1.3;   // out: dark wood. Alight again: the fire eats its way down from the head
  // talons: breathe, jerk open with a shot, bloom wide on a reload and snap shut round the stone
  const op=(on?1.12*hold(R,.1,.24,CLAP-.035,CLAP,EASE.spring)+.22*hump(R,LIGHT,.78)-.06*ring(R,CLAP,6):0)+.3*F+.018*Math.sin(s.t*2.1),o=u.o;
  for(let i=0;i<4;i++){const a=i*TAU/4+TAU/8;o.position.set(-Math.sin(a)*.047,Math.cos(a)*.047,CZ);o.rotation.set(0,0,a);o.rotateX(op);o.scale.setScalar(1);o.updateMatrix();for(const c of u.claws)c.setMatrixAt(i,o.matrix)}for(const c of u.claws)c.instanceMatrix.needsUpdate=true;
  u.ruby.position.z=HZ+.012*F;u.ruby.rotation.z=Math.sin(s.t*.7)*.12;
  for(let i=0;i<6;i++){const q=(s.t*(.75+i*.07)+i*.37)%1,r=.03+.016*Math.sin(i*2.6);o.position.set(Math.sin(i*2.4+q*3)*r,.05+q*.2,Math.cos(i*2.4+q*3)*r).applyQuaternion(u.fire.quaternion);o.position.z+=HZ;o.rotation.set(q*9,i,0);o.scale.setScalar(Math.max(.001,Math.sin(q*Math.PI)*(z>.3?1:0)*(.7+.12*i)));o.updateMatrix();u.sparks.setMatrixAt(i,o.matrix)}u.sparks.instanceMatrix.needsUpdate=true},
 // "FWOOMPH": air sucked in, a fat burning roar that flutters like cloth in wind, a crackle after it and a small ring of brass
 fire(v){const j=.94+Math.random()*.12;
  v.noise({type:'highpass',f:3000,f2:1400,t:.03,g:.3}).noise({type:'lowpass',f:420*j,f2:2300,q:1.1,t:.12,g:.75,a:.012}).noise({f:1500*j,f2:260,q:.7,t:.42,g:.55,delay:.05,a:.03})
   .tone({type:'sawtooth',f:150*j,f2:52,t:.34,g:.34,a:.008,fm:{f:27,d:38},lp:620,drive:.5}).tone({type:'triangle',f:330*j,f2:96,t:.2,g:.3,fm:{f:19,d:40}}).thump(1,125,.22)
   .tone({f:1960,t:.3,g:.035,delay:.03}).tone({f:2940,t:.2,g:.02,delay:.035});
  for(let i=0;i<5;i++)v.noise({type:'bandpass',f:2600+Math.random()*2600,q:3,t:.018,g:.26-.03*i,delay:.12+i*.055+Math.random()*.03})},
 beats:[[OUT,'hiss',.8,'smoke','ruby'],[.235,'shake',.6,'smoke','ruby'],[.35,'pop',.6,null,'box'],[TRY,'tick',1,'spark','ruby'],[.625,'lift',.5],[LIGHT,'slam',1.3,'ember','ruby'],[.7,'out',.5,'spark','box'],[CLAP,'in',.9,'spark','ruby'],[1,'home',1.2,'ember','ruby']],
 reload3d(t,o,u,x){act(o,t,MOVE);const cough=hump(t,.225,.275)+.7*hump(t,.275,.315),fume=rattle(t,.5,.64,5,x.T);
  o.y+=.022*cough;o.rx+=.17*cough;o.s+=.1*cough;o.rz+=.05*fume;o.x+=.005*fume;o.rz+=.1*ring(t,CLAP,4);
  part(u.ruby,t,PEEK);u.fire.position.z+=track(t,PEEK.z);if(t>.27&&t<.8){u.box.visible=true;part(u.box,t,BOX)}},
 // snuffed out, an ashamed little cough, a cork, one dry scratch, a long one, and the whole kitchen goes up
 click:{hiss(v,d){v.noise({type:'highpass',f:5600,f2:1700,t:.3,g:.3,a:.01,delay:d}).tone({type:'triangle',f:520,f2:130,t:.3,g:.22,delay:d+.03,fm:{f:11,d:40}})},
  shake(v,d){for(let i=0;i<2;i++)v.noise({type:'lowpass',f:1100-250*i,f2:420,t:.07,g:.5-.14*i,delay:d+i*.1}).tone({type:'sawtooth',f:210-26*i,f2:120,t:.06,g:.16,lp:800,delay:d+i*.1})},
  tick(v,d){v.noise({f:2300,f2:4300,q:1.6,t:.075,g:.5,delay:d}).noise({type:'highpass',f:6000,t:.02,g:.3,delay:d+.05}).tone({type:'triangle',f:300,f2:200,t:.05,g:.14,delay:d+.1})},
  lift(v,d){v.noise({f:1500,f2:5200,q:1.3,t:.075,g:.6,a:.012,delay:d})},
  slam(v,d){v.noise({type:'highpass',f:5200,f2:2400,t:.05,g:.5,delay:d}).noise({type:'lowpass',f:380,f2:2700,q:1,t:.2,g:.8,a:.012,delay:d+.01}).noise({f:1400,f2:240,q:.7,t:.55,g:.5,a:.03,delay:d+.05}).tone({type:'sawtooth',f:120,f2:56,t:.4,g:.3,lp:640,drive:.5,delay:d,fm:{f:27,d:34}}).thump(1.05,112,.22,d)},
  in(v,d){v.tone({f:1480,t:.16,g:.16,delay:d}).tone({f:2220,t:.12,g:.09,delay:d+.004}).noise({f:2400,q:2,t:.026,g:.5,delay:d}).thump(.5,185,.08,d)},
  home(v,d){v.thump(1,104,.18,d).noise({type:'lowpass',f:500,f2:1900,t:.2,g:.45,a:.02,delay:d}).noise({f:1500,q:1.2,t:.03,g:.5,delay:d}).tone({f:1480,t:.2,g:.07,delay:d}).sample('reload',{g:.6,rate:.85,delay:d});for(let i=0;i<4;i++)v.noise({f:2600+i*420,q:4,t:.016,g:.2-.03*i,delay:d+.07+i*.05})}}};
