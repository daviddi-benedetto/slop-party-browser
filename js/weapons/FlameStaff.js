// S'more Trouble: three fat burnt roots twisted like rope, a s'more for a collar, and on two twig prongs a marshmallow as big as a fist, on
// fire. The embers in the grooves are the ammo: the glow creeps up towards the head as you shoot, and the marshmallow gets blacker. Every shot
// is that marshmallow: a new one blows up on the prongs like a bubble. It is soft: it sags, wobbles and drips, and the fire leans when you run.
import {act,part,track,hump,rattle,ring,seg} from '../game/reload.js';
const TAU=Math.PI*2,HZ=-.662,MR=.074,ML=.15,SHOT=0xff7a1c;                              // HZ = centre of the marshmallow, MR, ML = its radius and length
const cl=x=>x<0?0:x>1?1:x,sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
/** The shaft: one swept skin with three lobes that wind round each other. aS = how deep in a groove, how far up (0 grip .. 1 head), place across the root, which root. */
function roots(THREE){const N=88,M=42,P=[],S=[],I=[],z0=.262,z1=-.53;
 for(let i=0;i<=N;i++){const f=i/N,z=z0+(z1-z0)*f,fat=.033+.012*sm(.4,1,f)+.004*sm(.16,0,f)+.0035*Math.sin(f*21+1),cx=.007*Math.sin(f*7.5),cy=.006*Math.sin(f*6+2);
  for(let j=0;j<=M;j++){const a=j/M*TAU,w=(a-f*8.2)*1.5,c=Math.abs(Math.cos(w)),lane=Math.floor(w/Math.PI+.5),gr=Math.pow(1-c,1.7),r=fat*(.66+.44*Math.pow(c,.62))*(1+.035*Math.sin(f*47+lane*2.4)*c+.02*Math.sin(f*90+a*3));
   P.push(cx+Math.cos(a)*r,cy+Math.sin(a)*r,z);S.push(gr,(.06-z)/.57,Math.sin(w),((lane%3)+3)%3)}}
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;I.push(a,a+1,b,a+1,b+1,b)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aS',new THREE.Float32BufferAttribute(S,4));g.setIndex(I);g.computeVertexNormals();return g}
/** A twig: a round section that swells and tapers along a path of [out from the axis, forward, thickness]. */
function finger(THREE,pts,n=22,m=12){const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(0,p[0],-p[1]))),R=new THREE.SplineCurve(pts.map((p,i)=>new THREE.Vector2(i,p[2]))),P=[],I=[],p=new THREE.Vector3(),t=new THREE.Vector3();
 for(let i=0;i<=n;i++){const f=i/n;c.getPoint(f,p);c.getTangent(f,t);let r=R.getPoint(f).y;if(f>.86)r*=Math.sqrt(Math.max(0,1-((f-.86)/.14)**2));for(let j=0;j<m;j++){const a=j/m*TAU,s=Math.sin(a)*r,q=Math.cos(a)*r*1.12;P.push(q,p.y+t.z*-s,p.z+t.y*s)}}
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*m+j,b=i*m+(j+1)%m,c=a+m,d=b+m;I.push(a,b,c,b,d,c)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
/** A marshmallow lying along Z: a pinched soft cylinder that hangs a little and has two fat drips on its belly. paint(x,y,z,n) -> [r,g,b] for the one that flies. */
function mallow(THREE,R,L,N=30,M=40,paint){const P=[],I=[],k=R/MR;
 for(let i=0;i<=N;i++){const th=(i/N-.5)*Math.PI,s=Math.sin(th),c=Math.max(0,Math.cos(th)),z0=L/2*Math.sign(s)*Math.abs(s)**.52,r0=R*c**.25*(1+.05*c);
  for(let j=0;j<M;j++){const a=j/M*TAU,sa=Math.sin(a),r=r0*(1+.03*Math.sin(a*2+z0*40/k)+.018*Math.sin(a*3-z0*60/k+1)),z=z0*(1-.07*sa),low=Math.max(0,-sa)**5*c;let y=sa*r;if(y<0)y*=1.1;y-=k*low*(.03*Math.exp(-(((z/k-.03)/.017)**2))+.02*Math.exp(-(((z/k+.026)/.014)**2)));P.push(Math.cos(a)*r,y,z)}}
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*M+j,b=i*M+(j+1)%M,c=a+M,d=b+M;I.push(a,b,c,b,d,c)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
 if(paint){const p=g.attributes.position,n=g.attributes.normal,C=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)C.set(paint(p.getX(i)/k,p.getY(i)/k,p.getZ(i)/k,n.getY(i)*.55-n.getZ(i)*.83),i*3);g.setAttribute('color',new THREE.BufferAttribute(C,3))}return g}
/** The same toast as in the shader below, for the one that flies: cream, gold, brown, black. */
const toast=(x,y,z,up)=>{const n=.5+.27*Math.sin(x*58+1.9*Math.sin(z*44+y*31)+.8)+.23*Math.sin(y*71-z*52+1.7*Math.sin(x*49+2)),k=.2+.42*sm(.62,1,Math.abs(z)/.073)*sm(.35,.9,Math.hypot(x,y)/MR)+.56*sm(-.45,1,up)+(n-.5)*.55,c=[1,.86,.66];
 for(const[p,q,t]of[[.3,.5,[.9,.5,.16]],[.52,.76,[.36,.12,.03]],[.8,.98,[.035,.018,.014]]]){const f=sm(p,q,k);for(let i=0;i<3;i++)c[i]+=(t[i]-c[i])*f}return c};
let flown=null;
/** One tongue of fire: a round teardrop standing on y = 0. aF = height along it, its own rhythm. */
function tongue(THREE,h,r,ph,x=0,z=0,lean=0){const p=[];for(let i=0;i<=16;i++){const v=i/16;p.push(new THREE.Vector2(Math.max(.0001,r*Math.sin(Math.PI*Math.pow(v,.6))),v*h))}const g=new THREE.LatheGeometry(p,16),n=g.attributes.position.count,a=new Float32Array(n*2);for(let i=0;i<n;i++){a[i*2]=g.attributes.position.getY(i)/h;a[i*2+1]=ph}
 g.setAttribute('aF',new THREE.BufferAttribute(a,2));if(lean)g.rotateX(Math.hypot(x,z)?lean:0).rotateY(Math.atan2(x,z));g.translate(x,0,z);return g}
function merge(THREE,gs){const out=new THREE.BufferGeometry(),idx=[];let o=0;for(const g of gs){for(const i of g.index.array)idx.push(i+o);o+=g.attributes.position.count}
 for(const[n,s]of[['position',3],['normal',3],['aF',2]]){const a=new Float32Array(o*s);let k=0;for(const g of gs){a.set(g.attributes[n].array,k);k+=g.attributes[n].array.length}out.setAttribute(n,new THREE.BufferAttribute(a,s))}out.setIndex(idx);return out}
const GLSL_V='varying vec3 vG,vGn;uniform vec3 uW;\n',GLSL_F='varying vec3 vG,vGn;uniform float uT,uHeat,uGem,uA,uB,uTo;uniform vec3 uC;\n';
/** Give a standard material extra code: `body` may use vG (position), vGn (normal), uT, uHeat, uGem and the uniform uC. */
function hot(m,U,uC,key,body,vhead='',vbody='',fhead=''){m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{uC:{value:uC}});s.vertexShader=GLSL_V+vhead+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvG=position;vGn=normal;'+vbody);
  s.fragmentShader=GLSL_F+fhead+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+body)};m.customProgramCacheKey=()=>'flamestaff-'+key;return m}
const LIT='{vec3 d=uC-vG;float l=length(d),k=max(0.,1.-l/.2);totalEmissiveRadiance+=vec3(1.,.3,.045)*k*k*(.25+1.1*max(0.,dot(normalize(vGn),d/l)))*uHeat;}';   // metal is lit by the fire it holds, on the side that faces it

// the reload: pfft. It has gone out, in front of everybody. It hangs its head, the marshmallow droops, coughs a little smoke, looks away. A box of giant matches hops up beside it; the first scratch only makes a spark (and sticks). So it winds up properly, tears its own marshmallow down the box, and WHOOMP: it blows up fresh and white, spits goo, plops back down on its prongs and toasts itself brown while embers race down the wood.
const OUT=.09,TRY=.4,LIGHT=.655,CLAP=.84,
 MOVE={x:[[0,0],[.09,-.01],[.2,-.005],[.32,.012],[.38,.0],[.46,.01],[.6,.03],[.66,-.01,'hard'],[.78,.02],[1,0]],
  y:[[0,0],[.05,.03,'out'],[.1,.02,'in'],[.2,.035],[.29,.03],[.37,.01],[.415,.05,'hard'],[.47,.03],[.6,.085],[.625,.08],[.665,.125,'hard'],[.72,.075],[.86,.085],[.92,.11,'out'],[1,0,'hard']],
  z:[[0,0],[.1,.02],[.3,.03],[.6,.075],[.665,-.07,'hard'],[.8,-.03],[1,0]],
  rx:[[0,0],[.05,.1,'out'],[.11,-.12,'in'],[.2,-.27],[.3,-.24],[.38,-.12],[.42,.05,'hard'],[.48,-.05],[.6,-.17],[.625,-.19],[.67,.36,'hard'],[.78,.2],[.9,.26],[.93,.34,'out'],[1,-.03,'hard']],
  ry:[[0,0],[.12,0],[.2,-.2],[.29,-.17],[.35,-.03,'out'],[.6,.1],[.67,-.06],[.8,.14],[1,0]],
  rz:[[0,0],[.12,.04],[.21,-.34],[.3,-.3],[.37,.02,'out'],[.6,.2],[.67,-.24,'hard'],[.8,.04],[1,0]],
  s:[[0,0],[.05,.1],[.11,-.14,'in'],[.2,-.08],[.36,0],[.415,.1,'hard'],[.47,0],[.6,-.19],[.665,.24,'hard'],[.73,-.06],[.8,0],[.93,.07],[1,-.06,'in']]},
 // the box, beside the marshmallow: hops in, is scratched, waits for the wind-up, is torn past, and tumbles away
 BOX={x:[[0,.55],[.27,.55],[.35,.106,'out'],[.6,.106],[.66,.106],[.8,.95,'lin']],y:[[0,-.5],[.27,-.5],[.35,.03,'back'],[.6,.03],[.66,.03],[.72,.2,'out'],[.8,-.1,'in']],z:[[0,-.05],[.35,-.05],[.385,-.12],[.42,.05,'hard'],[.5,-.03],[.6,-.2],[.625,-.21],[.668,.22,'hard'],[.8,.3]],
  rx:[[0,1.2],[.27,1.2],[.36,0,'back'],[.66,0],[.8,-4,'lin']],rz:[[0,-3],[.27,-3],[.36,-.5,'back'],[.66,-.5],[.8,-5,'lin']]},// the marshmallow climbs up its prongs, and is home again with a plap; s = how it blows up
 PEEK={z:[[0,0],[.12,0],[.22,-.03,'back'],[.8,-.035],[CLAP,0,'in']],s:[[0,0],[.12,-.1],[.3,-.06],[.62,-.05],[LIGHT,-.12],[LIGHT+.045,.5,'out'],[.75,.32],[CLAP,.3],[CLAP+.03,.02,'out'],[.92,.1],[1,0]]},
 LIMP=[[0,0],[.06,0],[.2,1,'back'],[.36,.8],[.6,.9],[LIGHT,0,'in'],[1,0]],TOAST=[[0,1.32],[LIGHT-.01,1.32],[LIGHT+.01,.12],[CLAP,.3],[1,1]];
export default {id:'FlameStaff',name:"S'more Trouble",desc:'Lobs burning marshmallows\nthat burst, stick and burn',tier:4,cls:'staff',
 auto:false,aim:'zoom',recoil:[2.6,.4],rpm:52,damage:88,head:1.3,mag:6,reload:1.8,equip:.4,spread:1.4,pellets:1,knock:.35,range:35,move:1,
 proj:{kind:'ball',color:SHOT,speed:52,gravity:5,radius:.15,life:2.4,explode:2.6,burn:8,goo:0xffe6bd,trail:{color:SHOT,width:.13,life:.28},
  build(k){const {THREE,mesh,ball,glow,mat,group,bake}=k,g=group(),fl=glow(0xff5a0a,1.3),deep=glow(0xd42806,.9),goo=mat(0xffe9c4,{rough:.3,emissive:0xff8a2a,glow:.3});   // a tumbling marshmallow, flames streaming off its rim, and a long string of goo that will not let go
   flown||=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,emissive:0xff6a1c,emissiveIntensity:.16});
   g.add(mesh(mallow(THREE,.118,.2,20,26,toast),flown,0,0,-.02,.42,.5,0));const tg=(h,w)=>tongue(THREE,h,w,0).rotateX(Math.PI/2),A=tg(.46,.062),B=tg(.32,.052);
   for(let i=0;i<6;i++){const a=i/6*TAU+.3;g.add(mesh(i%2?B:A,i%2?deep:fl,Math.cos(a)*.094,Math.sin(a)*.094+.014,-.05+.03*(i%3),Math.sin(a)*.13-.06,-Math.cos(a)*.13,0))}
   const at=f=>[.045*Math.sin(f*9)*f+.012,-.03-.05*f+.035*Math.cos(f*7)*f,.06+f*.82],n=30,m=8,P=[],I=[];for(let i=0;i<=n;i++){const f=i/n,[x,y,z]=at(f),q=(.04*(1-f)**1.6+.0115)*(1+.35*Math.sin(f*26))*Math.sqrt(Math.max(.001,1-Math.max(0,(f-.94)/.06)**2));for(let j=0;j<m;j++){const a=j/m*TAU;P.push(x+Math.cos(a)*q,y+Math.sin(a)*q,z)}}
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*m+j,b=i*m+(j+1)%m,c=a+m,d=b+m;I.push(a,b,c,b,d,c)}const s=new THREE.BufferGeometry();s.setAttribute('position',new THREE.Float32BufferAttribute(P,3));s.setIndex(I);s.computeVertexNormals();g.add(mesh(s,goo));
   for(const[f,q]of[[.42,.024],[.72,.019],[.985,.023]])g.add(mesh(ball(q,10),goo,...at(f),0,0,0,[1,1,1.35]));return bake(g)}},
 hip:[.335,-.45,-.265],hipRot:[.7,.17,0],adsDist:.36,zoom:.82,kick:2.3,
 build(k){const {C,THREE,rbox,cylZ,ball,lathe,torus,mesh,mat,plastic,glow,bake,group}=k,V=THREE.Vector3,g=group(),st=group(),PI=Math.PI,H=PI/2;
  const U={uT:{value:0},uHeat:{value:1},uGem:{value:1},uA:{value:0},uB:{value:1.2},uTo:{value:1},uW:{value:new V()}},gem=new V(0,0,HZ),std=(c,r,m)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
  const brass=hot(std(0xf0a93a,.27,.78),U,gem,'lit',LIT),bronze=hot(std(0x9a5a22,.42,.65),U,gem,'lit',LIT),leather=mat(0xa82c22,{rough:.6}),seam=mat(0x5e1613,{rough:.75}),cream=mat(0xffeccb,{rough:.5}),bark=hot(std(0x5a341b,.8,0),U,gem,'lit',LIT);
  const turn=(p,n=32)=>lathe(p,n).rotateX(-H);                                 // [radius, forward]
  // the wood: brown and worn at the grip, burnt black at the head, with live embers down in the grooves and across the char
  const wood=hot(std(0xffffff,.78,0),U,gem,'wood',`{float gr=vS.x,p=vS.y,b=smoothstep(.05,.9,p),grain=.5+.28*sin(vS.z*8.+sin(p*17.+vS.w*2.)*1.8)+.22*sin(vS.z*15.+sin(p*39.+vS.w)*2.2+p*20.);
    float cell=p*(17.)+vS.w*.37+.16*sin(vS.z*4.+vS.w*3.),ck=smoothstep(.1,.02,abs(fract(cell)-.5))*smoothstep(.3,.75,p)*smoothstep(1.02,.7,abs(vS.z));
    vec3 c=mix(mix(vec3(.30,.125,.052),vec3(.44,.21,.09),grain),mix(vec3(.052,.03,.024),vec3(.1,.055,.038),grain),b);c=mix(c,c*1.7+.015,smoothstep(.35,0.,gr)*.6);c*=1.-.75*smoothstep(.15,.7,gr);c*=1.-.7*ck;diffuseColor.rgb=c;
    float on=smoothstep(uA-.05,uA+.05,p)*smoothstep(uB+.06,uB-.06,p),e=smoothstep(.5,.95,gr)+ck*.6*smoothstep(.45,.9,p),fl=.72+.28*sin(uT*3.1+p*23.+vS.w*2.)*sin(uT*4.7-p*11.);
    float edge=exp(-pow((p-(uB<1.05?uB:uA))*16.,2.));e*=on*fl*(.55+.65*p)+edge*.9*step(.02,on);totalEmissiveRadiance+=mix(vec3(1.,.085,.004),vec3(1.,.36,.03),e*e*.7)*e*(1.15+.8*uHeat);}`+LIT.replace('*uHeat','*uHeat*.45'),
   'attribute vec4 aS;varying vec4 vS;\n','vS=aS;','varying vec4 vS;\n');
  g.add(mesh(roots(THREE),wood));
  // grip: red leather wound in fat turns between two brass rings; in the brass foot, mounted like a jewel, a very small marshmallow
  for(let i=0;i<9;i++)st.add(mesh(new THREE.TorusGeometry(.037,.0092,8,22),leather,0,.002,.092-i*.0165,.12,0,0,[1,1,1.15]));st.add(mesh(cylZ(.039,.039,.15,24),seam,0,.002,.026));
  for(const z of[.104,-.054])st.add(mesh(turn([[.03,-.009],[.045,-.0085],[.048,-.004],[.048,.004],[.045,.0085],[.03,.009]]),brass,0,.002,z));
  st.add(mesh(turn([[.0001,-.3],[.018,-.298],[.032,-.288],[.0385,-.272],[.0385,-.258],[.033,-.25],[.035,-.243],[.041,-.236],[.041,-.224],[.034,-.218]]),brass),mesh(mallow(THREE,.023,.044,14,20),cream,0,0,.306));
  // two brass bands with rivets
  for(const[z,r]of[[-.225,.043],[-.425,.0495]]){st.add(mesh(turn([[r-.012,-.0125],[r-.001,-.012],[r+.002,-.0085],[r,-.005],[r,.005],[r+.002,.0085],[r-.001,.012],[r-.012,.0125]]),brass,.002,0,z));for(let i=0;i<6;i++){const a=i/6*TAU+.3;st.add(mesh(ball(.0052,8),bronze,Math.cos(a)*r+.002,Math.sin(a)*r,z))}}
  // the collar is a s'more: cracker, a slab of chocolate that has begun to run, cracker, all put on by hand
  const biscuit=mat(0xd8984c,{rough:.82}),crumb=mat(0x9a5f28,{rough:.9}),choc=mat(0x43200f,{rough:.24,clear:.8});
  for(const[z,a]of[[-.4555,.07],[-.5025,-.1]]){const b=group(mesh(rbox(.134,.134,.0165,.0075,3),biscuit));b.position.z=z;b.rotation.z=a;for(const x of[-1,0,1])for(const y of[-1,0,1])if(x||y)for(const q of[-1,1])b.add(mesh(new THREE.SphereGeometry(.0042,6,4),crumb,x*.048,y*.048,q*.0078,0,0,0,[1,1,.4]));for(let i=-2;i<3;i++)for(const q of[-1,1])b.add(mesh(new THREE.SphereGeometry(.0038,6,4),crumb,i*.025,q*.0665,0,0,0,0,[1,.4,1]),mesh(new THREE.SphereGeometry(.0038,6,4),crumb,q*.0665,i*.025,0,0,0,0,[.4,1,1]));st.add(b)}
  st.add(mesh(rbox(.126,.126,.031,.012,4),choc,0,0,-.479,0,0,-.02));
  for(const[x,y,z,l]of[[-.034,.063,-.464,.02],[.021,.064,-.469,.011],[.063,.012,-.465,.017],[-.063,-.02,-.466,.014],[.03,-.062,-.462,.02]])st.add(mesh(new THREE.CapsuleGeometry(.0085,l,4,10),choc,x,y,z,H,0,0));
  // two twig prongs with knots; one of them still has a leaf
  st.add(mesh(ball(.041,18),bark,0,0,-.52,0,0,0,[1.1,.95,.85]));
  const twig=[[-.004,.515,.02],[.022,.545,.0185],[.047,.572,.0145],[.056,.588,.0178],[.049,.612,.0125],[.034,.66,.0115],[.031,.71,.0105],[.032,.745,.0095],[.036,.766,.006]];
  for(const q of[-1,1])st.add(mesh(finger(THREE,twig.map(([a,b,c])=>[a,b+(q>0?.008:0),c]),30,10),bark,0,0,0,0,0,q*H));
  st.add(mesh(finger(THREE,[[0,.0,.0085],[.016,.018,.0075],[.026,.04,.0055]],10,8),bark,.052,.006,-.575,0,0,-.75),mesh(finger(THREE,[[0,.0,.0085],[.02,.012,.007],[.03,.026,.005]],10,8),bark,-.05,.004,-.583,0,0,.9));
  const leaf=new THREE.Shape();leaf.moveTo(0,0);leaf.quadraticCurveTo(.02,.016,0,.058);leaf.quadraticCurveTo(-.02,.016,0,0);st.add(mesh(k.extrude(leaf,.0025,.002,2),mat(0x7fb52e,{rough:.55}),.073,.026,-.607,-.7,.25,-.65),mesh(k.tube([[0,.002,.0032],[0,.026,.0042],[0,.05,.0032]],.0014,8),cream,.073,.026,-.607,-.7,.25,-.65));
  const s=bake(st);while(s.children.length)g.add(s.children[0]);
  const u=g.userData;
  // a box of giant matches for the reload, parked in the marshmallow and out of sight
  const BX=group(mesh(rbox(.062,.13,.21,.012,3),leather),mesh(rbox(.05,.112,.222,.008,2),mat(0xf4e3c0)),mesh(rbox(.066,.096,.19,.004,2),mat(0x3a2622)),mesh(rbox(.05,.136,.12,.006,2),mat(0xf4e3c0)));
  for(const[h,w,m]of[[.075,.03,mat(0xf0a93a)],[.045,.017,leather]])BX.add(mesh(tongue(THREE,h,w,0).rotateX(-H),m,0,.069,h*.5-.002,0,0,0,[1,.28,1]));
  for(let i=0;i<4;i++)BX.add(mesh(ball(.011,10),leather,(i-1.5)*.0115,.03-.02*(i%2),.113));
  u.box=bake(BX);u.box.visible=false;u.box.position.z=HZ;g.add(u.box);
  // the marshmallow: toasted where the fire is, live embers along the edge of the black, raw and creamy towards you; its front end swings on uW. Then its fire, drips and sparks
  const mm=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.5,clearcoat:.45,clearcoatRoughness:.3});
  hot(mm,U,new V(),'mallow',`{vec3 p=vG,q=normalize(vGn);float n=.5+.27*sin(p.x*58.+1.9*sin(p.z*44.+p.y*31.)+.8)+.23*sin(p.y*71.-p.z*52.+1.7*sin(p.x*49.+2.)),up=q.y*.55-q.z*.83;
    float k=(.2+.42*smoothstep(.62,1.,abs(p.z)/.073)*smoothstep(.35,.9,length(p.xy)/.074)+.56*smoothstep(-.45,1.,up)+(n-.5)*.55)*uTo+(uTo-1.)*.3;
    vec3 c=mix(vec3(1.,.86,.66),vec3(.9,.5,.16),smoothstep(.3,.5,k));c=mix(c,vec3(.36,.12,.03),smoothstep(.52,.76,k));c=mix(c,vec3(.035,.018,.014),smoothstep(.8,.98,k));diffuseColor.rgb=c;
    float e=exp(-pow((k-.9)*13.,2.))*(.7+.3*sin(uT*4.+p.x*90.+p.y*50.));totalEmissiveRadiance+=(vec3(1.,.22,.015)*e*1.5+c*vec3(1.,.55,.25)*(.1+.3*smoothstep(-.2,1.,up)))*uGem;}`,
   '','{float k=smoothstep(.075,-.075,position.z);transformed+=uW*(.25+.75*k)*(1.-.35*step(0.,position.y)*k);}');
  u.mallow=mesh(mallow(THREE,MR,ML),mm,0,0,HZ);g.add(u.mallow);
  u.drips=new THREE.InstancedMesh(lathe([[.0001,0],[.0052,-.004],[.0036,-.02],[.0062,-.034],[.0088,-.044],[.0076,-.053],[.0001,-.058]],12),mat(0xfff0d2,{rough:.35,emissive:0xff8a2a,glow:.22}),7);u.drips.frustumCulled=false;g.add(u.drips);
  const fire=new THREE.ShaderMaterial({uniforms:U,vertexShader:`attribute vec2 aF;uniform float uT;varying float vH,vP;varying vec3 vN,vV;void main(){float h=aF.x,p=aF.y;vec3 q=position;float w=h*sqrt(h);
     q.x+=w*.021*sin(h*7.-uT*10.+p);q.z+=w*.021*sin(h*8.-uT*8.6+p*1.7);q+=normal*.008*h*sin(h*13.-uT*15.+p*2.);q.y*=1.+.13*sin(uT*7.3+p*3.);vH=h;vP=p;vec4 m=modelViewMatrix*vec4(q,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}`,
   fragmentShader:`uniform float uT;varying float vH,vP;varying vec3 vN,vV;void main(){float f=abs(dot(normalize(vN),normalize(vV))),k=f*1.05-vH*.8-.12+.12*sin(vH*11.-uT*13.+vP);
     if(vH>.5&&sin(vH*19.-uT*12.+vP*3.)*.5+.5<(vH-.5)*1.1-f*.35)discard;vec3 c=mix(vec3(.74,.03,.004),vec3(1.,.17,.006),smoothstep(-.4,-.02,k));c=mix(c,vec3(1.,.42,.02),smoothstep(.12,.3,k));c=mix(c,vec3(1.,.8,.22),smoothstep(.5,.75,k));
     gl_FragColor=vec4(c*1.35,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});
  u.fire=new THREE.Mesh(merge(THREE,[tongue(THREE,.185,.046,0),tongue(THREE,.135,.03,2.1,.034,.012,.22),tongue(THREE,.12,.028,4,-.03,.022,.25),tongue(THREE,.145,.03,5.2,-.008,-.036,.2)]),fire);u.fire.position.z=HZ;u.fire.frustumCulled=false;g.add(u.fire);
  u.sparks=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.0052),glow(0xffa02c,2.6),6);u.sparks.frustumCulled=false;g.add(u.sparks);
  Object.assign(u,{U,o:new THREE.Object3D(),q:new THREE.Quaternion(),q2:new THREE.Quaternion(),up:new V(0,1,0),dn:new V(0,-1,0),w:new V(),wv:new V(),g:new V(),puff:1,pv:0,d:new V(0,1,0),e:new V(),p:new V(),was:new V(),lean:new V(),size:1,vs:0,last:-9,f0:0});
  u.muzzle=new V(0,0,HZ-.12);u.sight=new V(0,.2,0);return g},
 anim(g,s,dt){const u=g.userData,U=u.U;if(!U)return;const R=s.reload,on=R>=0,gap=s.t-u.last;u.last=s.t;dt=Math.min(dt||.016,.05);
  // the fire: a shot tears it off the marshmallow and it springs back before the next one. Out of ammo or reloading it dies down
  const flick=on?(R<LIGHT?(1-sm(0,OUT,R))*(.7+.3*Math.sin(R*150)):1+.75*Math.exp(-(R-LIGHT)*11)):0,lit=!on||R>=LIGHT?1:0,out=on?1-Math.min(1,flick):0,want=on?flick:s.ammo<=0?.12:.8+.2*s.ammo+.12*s.spin;
  if(on&&R>=LIGHT&&u.lit===0){u.size=.9;u.vs=9}u.lit=lit;if(s.fire>u.f0+.2){u.size=.22;u.vs=0;u.puff=.4;u.pv=0;u.wv.z+=.9;u.wv.y+=.25}u.f0=s.fire;u.vs+=((want-u.size)*190-u.vs*15)*dt;u.size=Math.min(on?1.75:1.35,Math.max(.02,u.size+u.vs*dt));u.pv+=((1-u.puff)*230-u.pv*13)*dt;u.puff+=u.pv*dt;if(gap>1||gap<0){u.size=want;u.vs=0;u.puff=1;u.pv=0;u.w.set(0,0,0);u.wv.set(0,0,0)}
  // it burns straight up in the world, whatever the staff does, and streams behind you when you move
  g.updateWorldMatrix(true,false);u.p.set(0,0,HZ).applyMatrix4(g.matrixWorld);if(gap>.3||gap<0||u.p.distanceToSquared(u.was)>9)u.was.copy(u.p);
  u.e.subVectors(u.p,u.was).multiplyScalar(-.05/dt).clampLength(0,.75);u.was.copy(u.p);u.lean.lerp(u.e,1-Math.exp(-dt*7));g.getWorldQuaternion(u.q).invert();u.d.copy(u.up).add(u.lean).normalize().applyQuaternion(u.q);
  u.fire.quaternion.setFromUnitVectors(u.up,u.d);const z=u.size,F=s.fire;u.fire.scale.set(.45+.55*z+.25*F,z,.45+.55*z+.25*F);u.fire.visible=z>.05;u.fire.position.set(0,0,HZ).addScaledVector(u.d,.052);
  // it is soft: it hangs towards the ground, swings after every move, and is as limp as a sock once it is cold
  u.dn.copy(u.up).applyQuaternion(u.q).negate();u.g.copy(u.lean).applyQuaternion(u.q).multiplyScalar(.045).addScaledVector(u.dn,.004+(on?.05*track(R,LIMP):0));if(on){u.g.x+=.035*hump(R,TRY,TRY+.1)-.05*hump(R,LIGHT-.03,LIGHT+.02);u.g.z-=.03*hump(R,LIGHT,LIGHT+.1)}
  u.wv.addScaledVector(u.g.sub(u.w),240*dt).multiplyScalar(Math.max(0,1-9*dt));u.w.addScaledVector(u.wv,dt).clampLength(0,.07);U.uW.value.copy(u.w);
  // embers in the grooves: the ammo
  U.uT.value=s.t%500;U.uHeat.value=(.35+.5*z)*(.92+.08*Math.sin(s.t*13)*Math.sin(s.t*7.7))+2*F;U.uGem.value=(on?.12+.88*(1-out):.35+.65*cl(s.ammo*9))*(1+.12*Math.sin(s.t*5))+2.6*F+(on?.5*hump(R,TRY,TRY+.07)+(R>=LIGHT?3.2*Math.exp(-(R-LIGHT)*12):0):0);
  U.uA.value=on?(R<LIGHT?1.12-.87*s.ammo+(.1+.87*s.ammo)*sm(0,OUT,R):1.22-1.57*sm(LIGHT,.93,R)):1.12-.87*s.ammo-(s.ammo>=1?.6:0);U.uB.value=1.3;   // out: dark wood. Alight again: the fire eats its way down from the head
  U.uTo.value=on?(R<LIGHT?track(R,TOAST)-.32*s.ammo*(1-seg(R,0,OUT)):track(R,TOAST)):1.32-.32*s.ammo;
  const o=u.o,pf=u.puff,breathe=1+.012*Math.sin(s.t*2.4);u.mallow.position.set(0,0,HZ+.02*(1-pf));u.mallow.rotation.set(0,0,Math.sin(s.t*.7)*.06);u.mallow.scale.set(pf*breathe,pf*breathe,pf*(2-breathe)*(1+.35*(1-pf)));
  // goo: three drops that get longer and longer and let go, and four that are spat out when it catches
  for(let i=0;i<7;i++){const wet=i<3;let k=0,y=0,l=1,x=0,zz=0;if(wet){const q=(s.t*(.19+.035*i)+i*.37)%1,h=Math.min(1,q/.68),f=Math.max(0,(q-.68)/.32);k=(on&&R<LIGHT?0:1)*Math.min(1,h*4)*(1-f**4)*Math.min(1,pf*pf);l=f?.75:.35+1.25*h*h;y=.05+.34*f*f;x=(i-1)*.026;zz=(1-i%2*2)*.026-.004}
   else if(on&&R>LIGHT&&R<LIGHT+.27){const f=(R-LIGHT)/.27,a=i*2.3+.6;k=1.5*(1-f**3);l=.9+.4*(1-f);y=-.05-.34*f+.62*f*f;x=Math.cos(a)*(.05+.24*f);zz=Math.sin(a)*(.05+.16*f)}
   o.quaternion.setFromUnitVectors(u.e.set(0,-1,0),u.dn);o.position.set(x,0,HZ+zz).addScaledVector(u.dn,y);o.scale.set(Math.max(.001,k),Math.max(.001,k*l),Math.max(.001,k));o.updateMatrix();u.drips.setMatrixAt(i,o.matrix)}u.drips.instanceMatrix.needsUpdate=true;
  for(let i=0;i<6;i++){const q=(s.t*(.75+i*.07)+i*.37)%1,r=.03+.016*Math.sin(i*2.6);o.position.set(Math.sin(i*2.4+q*3)*r,.05+q*.2,Math.cos(i*2.4+q*3)*r).applyQuaternion(u.fire.quaternion);o.position.z+=HZ;o.rotation.set(q*9,i,0);o.scale.setScalar(Math.max(.001,Math.sin(q*Math.PI)*(z>.3?1:0)*(.7+.12*i)));o.updateMatrix();u.sparks.setMatrixAt(i,o.matrix)}u.sparks.instanceMatrix.needsUpdate=true},
 // "FWOOMPH": air sucked in, a fat burning roar that flutters like cloth in wind, a crackle after it, and the sticky plap of something soft that has left
 fire(v){const j=.94+Math.random()*.12;
  v.noise({type:'highpass',f:3000,f2:1400,t:.03,g:.3}).noise({type:'lowpass',f:420*j,f2:2300,q:1.1,t:.12,g:.75,a:.012}).noise({f:1500*j,f2:260,q:.7,t:.42,g:.55,delay:.05,a:.03})
   .tone({type:'sawtooth',f:150*j,f2:52,t:.34,g:.34,a:.008,fm:{f:27,d:38},lp:620,drive:.5}).tone({type:'triangle',f:330*j,f2:96,t:.2,g:.3,fm:{f:19,d:40}}).thump(1,125,.22)
   .noise({type:'lowpass',f:1500,f2:420,q:2.5,t:.05,g:.55,delay:.028}).tone({f:410*j,f2:120,t:.07,g:.26,delay:.03}).tone({f:640,f2:900,t:.03,g:.09,delay:.085});
  for(let i=0;i<5;i++)v.noise({type:'bandpass',f:2600+Math.random()*2600,q:3,t:.018,g:.26-.03*i,delay:.12+i*.055+Math.random()*.03})},
 beats:[[OUT,'hiss',.8,'smoke','mallow'],[.235,'shake',.6,'smoke','mallow'],[.35,'pop',.6,null,'box'],[TRY,'tick',1,'spark','mallow'],[.625,'lift',.5],[LIGHT,'slam',1.3,'ember','mallow'],[.7,'out',.5,'spark','box'],[CLAP,'in',.9,'spark','mallow'],[1,'home',1.2,'ember','mallow']],
 reload3d(t,o,u,x){act(o,t,MOVE);const cough=hump(t,.225,.275)+.7*hump(t,.275,.315),fume=rattle(t,.5,.64,5,x.T);
  o.y+=.022*cough;o.rx+=.17*cough;o.s+=.1*cough;o.rz+=.05*fume;o.x+=.005*fume;o.rz+=.1*ring(t,CLAP,4);
  part(u.mallow,t,PEEK);u.fire.position.z+=track(t,PEEK.z);if(t>.27&&t<.8){u.box.visible=true;part(u.box,t,BOX)}},
 // snuffed out, an ashamed little cough, a cork, one dry scratch, a long one, and the whole kitchen goes up
 click:{hiss(v,d){v.noise({type:'highpass',f:5600,f2:1700,t:.3,g:.3,a:.01,delay:d}).tone({type:'triangle',f:520,f2:130,t:.3,g:.22,delay:d+.03,fm:{f:11,d:40}})},
  shake(v,d){for(let i=0;i<2;i++)v.noise({type:'lowpass',f:1100-250*i,f2:420,t:.07,g:.5-.14*i,delay:d+i*.1}).tone({type:'sawtooth',f:210-26*i,f2:120,t:.06,g:.16,lp:800,delay:d+i*.1})},
  tick(v,d){v.noise({f:2300,f2:4300,q:1.6,t:.075,g:.5,delay:d}).noise({type:'highpass',f:6000,t:.02,g:.3,delay:d+.05}).tone({type:'triangle',f:300,f2:200,t:.05,g:.14,delay:d+.1})},
  lift(v,d){v.noise({f:1500,f2:5200,q:1.3,t:.075,g:.6,a:.012,delay:d})},
  slam(v,d){v.noise({type:'highpass',f:5200,f2:2400,t:.05,g:.5,delay:d}).noise({type:'lowpass',f:380,f2:2700,q:1,t:.2,g:.8,a:.012,delay:d+.01}).noise({f:1400,f2:240,q:.7,t:.55,g:.5,a:.03,delay:d+.05}).tone({type:'sawtooth',f:120,f2:56,t:.4,g:.3,lp:640,drive:.5,delay:d,fm:{f:27,d:34}}).thump(1.05,112,.22,d)},
  in(v,d){v.noise({type:'lowpass',f:1700,f2:380,q:3,t:.065,g:.85,delay:d}).tone({f:430,f2:110,t:.085,g:.42,delay:d}).tone({f:560,f2:1050,t:.035,g:.13,delay:d+.075}).thump(.5,150,.09,d)},   // plap, and it lets go of itself again
  home(v,d){v.thump(1,104,.18,d).noise({type:'lowpass',f:500,f2:1900,t:.2,g:.45,a:.02,delay:d}).noise({f:1500,q:1.2,t:.03,g:.5,delay:d}).tone({f:380,f2:140,t:.07,g:.2,delay:d}).sample('reload',{g:.6,rate:.85,delay:d});for(let i=0;i<4;i++)v.noise({f:2600+i*420,q:4,t:.016,g:.2-.03*i,delay:d+.07+i*.05})}}};
