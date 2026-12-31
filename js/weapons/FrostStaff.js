// Snowman's Arm: an arm that a snowman is missing. Three strands of dark bark twisted into one, opening into twig fingers with a knot at every
// joint; they drum when bored and flick open with a shot. They hold an ice crystal, ten shards circle it (the ammo). He left his knitted navy
// mitten on it, his red scarf, his coal buttons (set in brass, like jewels) and, on the far end, his nose.
import {act,part,track,hump,rattle,ring,throwOut,seg,EASE} from '../game/reload.js';
const TAU=Math.PI*2,sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
const HEAD=.6,SHARDS=10;                                                       // how far forward the crystal floats; shards = magazine
let woodMat=null,knitMat=null,shotMat=null;
/** A fat bent limb: p(f)->[x,y,z], r(f) thickness, col(f,a,out) paint. Ends are rounded off. f runs 0..1. */
function limb(THREE,p,r,col,n=60,m=12,rep=6){const P=[],U=[],K=[],I=[],A=new THREE.Vector3(),B=new THREE.Vector3(),T=new THREE.Vector3(),N=new THREE.Vector3(0,1,0),Q=new THREE.Vector3(),c=[1,1,1];
 for(let i=0;i<=n;i++){const f=i/n;A.set(...p(Math.max(0,f-.004)));B.set(...p(Math.min(1,f+.004)));T.subVectors(B,A).normalize();N.addScaledVector(T,-N.dot(T)).normalize();Q.crossVectors(T,N);A.set(...p(f));
  const e=Math.sqrt(Math.max(.0004,1-Math.max(0,1-f/.025)**2))*Math.sqrt(Math.max(.0004,1-Math.max(0,(f-.965)/.035)**2)),R=r(f)*e;
  for(let j=0;j<=m;j++){const a=j/m*TAU,x=Math.cos(a),y=Math.sin(a),k=R*(1+.05*Math.sin(a*3+f*21)+.035*Math.sin(a*2-f*47));
   P.push(A.x+(N.x*x+Q.x*y)*k,A.y+(N.y*x+Q.y*y)*k,A.z+(N.z*x+Q.z*y)*k);U.push(j/m,f*rep);col(f,P[P.length-3],P[P.length-2],P[P.length-1],c);K.push(...c)}}
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+m+1;I.push(a,b,a+1,a+1,b,b+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setIndex(I);g.computeVertexNormals();return g}
/** A cut ice crystal along -Z. Every face has a pale bevelled rim and a deep blue heart. rings=[[forward,radius]…], first and last are points. */
function crystal(THREE,rings,sides=6,rough=.12,rim=.12){const P=[],K=[],pt=(i,j)=>{const[f,r]=rings[i],a=(j%sides+.5*(i%2)*0)/sides*TAU,w=1+rough*Math.sin((j%sides)*2.4+1);return[Math.cos(a)*r*w,Math.sin(a)*r*w,-f]};
 const deep=[.002,.07,.4],mid=[.01,.26,.74],pale=[.55,.86,1],V=(p,c)=>{P.push(...p);K.push(...c)};
 let nf=0;const face=q=>{const n=q.length,h=[1,.5,1.5,.75,1.25,.6][nf++*5%6],heart=[deep[0]+.05*(h>1?h-1:0),deep[1]*h,deep[2]*(.55+.45*h)],body=mid.map(x=>x*(.62+.38*h)),c=[0,1,2].map(k=>q.reduce((s,p)=>s+p[k],0)/n),L=Math.hypot(c[0],c[1])||1,inn=q.map(p=>p.map((x,k)=>mix(x,c[k],rim)+(k<2?c[k]/L*.0022:0)));
  for(let i=0;i<n;i++){const a=q[i],b=q[(i+1)%n],d=inn[i],e=inn[(i+1)%n];V(a,pale);V(b,pale);V(d,body);V(b,pale);V(e,body);V(d,body);V(d,body);V(e,body);V(c.map((x,k)=>x+(k<2?c[k]/L*.0015:0)),heart)}};
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<sides;j++){const a=pt(i,j),b=pt(i,j+1),c=pt(i+1,j+1),d=pt(i+1,j);face(rings[i][1]===0?[a,c,d]:rings[i+1][1]===0?[a,b,d]:[a,b,c,d])}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.computeVertexNormals();return g}
/** Ice that is lit from inside: its painted colours also glow, and its silhouette is edged in deep blue, so it stands out against a bright sky too. */
function iceMat(THREE,glow){const U={uG:{value:glow}},m=new THREE.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,roughness:.14,clearcoat:1,clearcoatRoughness:.06,emissive:0x000000});m.userData.U=U;
 m.onBeforeCompile=S=>{S.uniforms.uG=U.uG;S.fragmentShader='uniform float uG;\n'+S.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  {float f=1.-abs(dot(normalize(vViewPosition),normal));totalEmissiveRadiance+=vColor.rgb*uG+vec3(.03,.2,1.)*f*f*(.3+uG*.5);}`)};m.customProgramCacheKey=()=>'frostice';return m}
const LONG=[[-.15,0],[-.065,.086],[.05,.094],[.185,0]],WRIST=-.345;                 // WRIST = where the fingers bend

// the reload: it has caught a cold. Ah... aah... CHOO: the spent crystal and all its snow are gone. Shivering, it grows three long icicles, crack by crack, until they meet in the middle and burst into a new crystal. Ten shards ring out, chin up, never better.
const CRACK=[.4,.49,.58],BORN=.7,SNEEZE=.235,
 MOVE={x:[[0,0],[.08,.0],[.2,-.03],[.25,-.005,'in'],[.34,.02],[.6,.015],[.7,.02],[1,0]],
  y:[[0,0],[.075,.025,'out'],[.105,.01],[.18,.06,'out'],[.212,.07],[.25,-.03,'in'],[.32,-.015,'out'],[.4,.012],[.6,.02],[.68,-.035],[.725,.085,'snap'],[.88,.075],[.92,.095,'out'],[1,0,'hard']],
  z:[[0,0],[.075,.025,'out'],[.105,.012],[.2,.045,'out'],[.25,-.08,'in'],[.36,0],[.6,.03],[.68,.06],[.73,-.05,'snap'],[1,0]],
  rx:[[0,0],[.075,.2,'out'],[.105,.1],[.185,.5,'out'],[.212,.54],[.25,-.42,'in'],[.31,-.3,'out'],[.4,.02],[.6,.06],[.68,-.16],[.73,.3,'snap'],[.88,.22],[.92,.36,'out'],[1,-.03,'hard']],
  ry:[[0,0],[.2,-.14],[.25,.1,'in'],[.4,.16],[.68,.1],[.76,-.1],[1,0]],
  rz:[[0,0],[.075,-.08,'out'],[.19,-.2,'out'],[.25,.16,'in'],[.4,.05],[.68,.02],[.74,-.16,'snap'],[.88,-.1],[1,0,'in']],
  s:[[0,0],[.075,-.05],[.105,0],[.2,-.16],[.25,.24,'in'],[.3,-.04],[.36,0],[.6,0],[.685,-.17],[.725,.18,'snap'],[.8,0],[.93,.06],[1,-.06,'in']]},
 // the fingers: sniff, spread wide for the sneeze, clench and shiver, and fly open round the new crystal
 FLEX=[[0,0],[.075,.09,'out'],[.105,.03],[.2,.15,'out'],[.225,.13],[.262,.4,'snap'],[.34,.08],[.42,-.07],[.64,-.09],[BORN-.01,-.12],[.735,.27,'snap'],[.85,.02],[.92,.1,'out'],[1,0,'in']],
 GONE=[1.15,.95,-.1, 9,3,7, 1.1],FLY=[[.7,.5,-.3],[.1,.62,-.5],[.85,.2,-.2],[.4,.8,-.1],[1,.45,.1]],TAIL={rx:[[0,0],[.18,.35],[.27,-1.7,'snap'],[.4,.2],[.5,0],[.68,.15],[.75,-1,'snap'],[.92,.1],[1,0]]};
export default {id:'FrostStaff',name:"Snowman's Arm",desc:'Ice shards that seek their target\nand chill whoever they hit',tier:4,cls:'staff',
 auto:false,aim:'zoom',recoil:[1.3,.25],rpm:64,damage:50,head:1.5,mag:SHARDS,reload:1.5,equip:.45,spread:1,pellets:1,knock:.6,range:100,move:1,
 // barely a trail, on purpose: in the old game its blue line covered the screen
 proj:{kind:'ball',color:0x8fdcff,speed:44,gravity:0,radius:.12,life:3,homing:1.3,frost:.35,trail:{color:0xbfeeff,width:.03,life:.07},
  build(k){const {THREE,group,mesh,bake}=k,M=shotMat||=iceMat(THREE,.5),g=group(mesh(crystal(THREE,[[-.15,0],[-.05,.07],[.03,.075],[.24,0]]),M));
   for(let i=0;i<3;i++){const a=i/3*TAU+.4;g.add(mesh(crystal(THREE,[[-.07,0],[-.01,.026],[.09,0]],5),M,Math.cos(a)*.085,Math.sin(a)*.085,.085,-Math.sin(a)*.4,Math.cos(a)*.4))}
   return bake(g)}},
 hip:[.225,-.262,-.29],hipRot:[.5,.13,-.1],adsDist:.62,zoom:.8,kick:1.2,
 build(k){const {C,THREE,rbox,ball,torus,lathe,mesh,group,matte,mat,bake,canvasTex}=k,V=THREE.Vector3,s=new THREE.Group(),PI=Math.PI,add=(...o)=>s.add(...o);
  // painted wood grain: long soft streaks and a few knots
  if(!woodMat){const t=canvasTex(256,512,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);let q=7;const R=()=>(q=q*16807%2147483647)/2147483647;g.lineCap='round';
    for(let i=0;i<46;i++){const x=R()*w,y=R()*h,l=90+R()*240,b=6+R()*12;g.strokeStyle=R()<.6?`rgba(150,92,48,${.25+R()*.35})`:`rgba(255,250,232,.8)`;g.lineWidth=2+R()*6;for(const oy of[-h,0,h])for(const ox of[-w,0,w]){g.beginPath();g.moveTo(x+ox,y+oy);g.bezierCurveTo(x+b+ox,y+l*.3+oy,x-b+ox,y+l*.7+oy,x+ox,y+l+oy);g.stroke()}}
    for(const[x,y]of[[70,120],[180,330]])for(const[r,c]of[[17,'rgba(150,96,54,.5)'],[11,'#f3dcb4'],[6,'rgba(120,74,40,.75)']]){g.fillStyle=c;g.beginPath();g.ellipse(x,y,r*.62,r*1.3,0,0,TAU);g.fill()}},{repeat:[1,1]});
   woodMat=new THREE.MeshStandardMaterial({map:t,vertexColors:true,roughness:.78})}
  // knitting: rows of fat V stitches
  if(!knitMat){const t=canvasTex(128,128,(g,w)=>{g.fillStyle='#a8a8a8';g.fillRect(0,0,w,w);g.lineCap='round';for(let y=-1;y<5;y++)for(let x=0;x<4;x++)for(const d of[-1,1]){for(const[lw,c]of[[13,'#e2e2e2'],[7,'#ffffff']]){g.strokeStyle=c;g.lineWidth=lw;g.beginPath();g.moveTo(x*32+16+d*12,y*32+4);g.lineTo(x*32+16+d*4,y*32+28);g.stroke()}}},{repeat:[1,1]});
   knitMat=new THREE.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:1.6,vertexColors:true,roughness:.92,side:THREE.DoubleSide})}
  const brass=mat(0xf0ab3c,{rough:.28,metal:.75}),dark=mat(0xa5661f,{rough:.45,metal:.6}),navy=mat(0x2c4c86,{rough:.6}),snow=mat(0xf6fbff,{rough:.75}),ice=iceMat(THREE,.25),u0={};
  const turn=(p,n=28)=>lathe(p,n).rotateX(-PI/2);                                // [radius, forward]
  // the wood: three strands wound round each other up to the wrist, then three fingers. J = joints [forward, away from the axis, sideways]; a finger is straight between them, like a twig
  const claw=[{a:-PI/2+.32,r:.0265,J:[[.32,.0225,0],[.425,.082,.1],[.55,.163,-.08],[.7,.146,.16],[.83,.04,.02]]},{a:-PI/2+.32+TAU/3,r:.0245,J:[[.32,.0225,0],[.41,.075,-.12],[.525,.152,.1],[.645,.145,-.1],[.735,.085,.06]]},{a:-PI/2+.32-TAU/3,r:.0245,J:[[.32,.0225,0],[.42,.078,.14],[.51,.148,-.06],[.625,.152,.12],[.725,.088,-.08]]}],Z0=-.36,TW=15;
  const at=(J,z,k)=>{let i=1;while(i<J.length-1&&z>J[i][0])i++;const q=J[i-1],w=J[i],t=(z-q[0])/(w[0]-q[0]);return q[k]+(w[k]-q[k])*(.65*t+.35*t*t*(3-2*t))};
  const stem=c=>f=>{const z=mix(Z0,.35,f),a=c.a+(z-.32)*TW;return[Math.cos(a)*.0225,Math.sin(a)*.0225,-z]};
  for(const c of claw){c.end=c.J.at(-1)[0];c.path=f=>{const z=mix(.32,c.end,f),R=at(c.J,z,1),a=c.a+at(c.J,z,2)*1.1;return[Math.cos(a)*R,Math.sin(a)*R,-z]};
   c.thick=f=>{const z=mix(.32,c.end,f);let r=mix(c.r*.92,.0118,sm(.34,c.end,z));for(let i=1;i<c.J.length-1;i++)r+=(.0098-.0012*i)*Math.exp(-(((z-c.J[i][0])/.0125)**2));return r}}
  const bark=(f,x,y,z,o)=>{const d=Math.hypot(x,y),F=-z,cr=F<.37?mix(.3,1,sm(.024,.041,d)):1,n=.85+.15*Math.sin(F*140+x*60)*Math.sin(x*110-y*90),fr=.5*sm(.55,1,Math.sin(x*130+F*30)*Math.sin(y*120-F*47)*.5+.5)*sm(.36,.6,F),k=mix(1,.62,sm(.3,.6,F))*cr*n;o[0]=mix(.25*k,.6,fr);o[1]=mix(.118*k,.8,fr);o[2]=mix(.058*k,1,fr)};
  for(const c of claw)add(mesh(limb(THREE,stem(c),f=>c.r*(.9+.1*Math.sin(f*18+c.a)),bark,52,10,4),woodMat));
  const u1=claw.map((c,i)=>{const F=new THREE.Group(),n=c.J[2],b=c.J[3],stub=(z,l,s)=>{const q=c.path((z-.32)/(c.end-.32)),h=Math.hypot(q[0],q[1])||1;return mesh(limb(THREE,f=>[q[0]+(q[0]/h*.8+q[1]/h*s)*l*f,q[1]+(q[1]/h*.8-q[0]/h*s)*l*f,q[2]-l*.75*f],f=>.0092-.0042*f,bark,10,8,1),woodMat)};   // a snapped-off side twig or two
   F.add(mesh(limb(THREE,c.path,c.thick,bark,76,10,4),woodMat),stub(n[0]+.004,.05,i%2?.7:-.7),stub(b[0]-.01,.034,i%2?-.8:.8));
   const f=bake(F);f.children.forEach(m=>m.geometry.translate(0,0,-WRIST));f.position.z=WRIST;f.userData={};return{f,ax:new V(Math.sin(c.a),-Math.cos(c.a),0)}});
  const SNOW=[],ICE=[];                                                         // both are copies in an InstancedMesh: they leave and grow back in the reload
  // snow resting on the upper side of the claws, fat icicles under them
  for(const[c,fs]of[[0,[.42,.6,.86]],[1,[.62]],[2,[.7]]])for(const f of fs){const q=claw[c].path(f),t=claw[c].thick(f);SNOW.push([q[0],q[1]+t*.75,q[2],c])}
  for(const[i,f,l]of[[0,.72,.6],[0,.9,.42],[1,.7,.62],[1,.86,.42],[2,.6,.72],[2,.8,.45]]){const q=claw[i].path(f),t=claw[i].thick(f);ICE.push([q[0],q[1]-t*.7,q[2],l,i])}
  // a small sprig growing from the shaft, with snow on it
  const tw=f=>[.03+.03*f,.014+.024*f,-.176-.026*f];add(mesh(limb(THREE,tw,f=>.0125-.003*f+.004*Math.exp(-(((f-.5)/.12)**2)),bark,14,8,1),woodMat),mesh(ball(.0155,14),snow,.058,.042,-.2,0,0,-.5,[1.05,.55,1.05]));
  // brass collar at the wrist with his coal buttons set in it like jewels; on the other end his nose
  const coal=mat(0x1b1d24,{rough:.3,flat:true}),root=mat(0xff7d1f,{rough:.55}),ridge=mat(0xc9500c,{rough:.7});
  add(mesh(turn([[.036,.286],[.049,.288],[.0535,.295],[.05,.303],[.0465,.308],[.0475,.342],[.051,.348],[.058,.355],[.055,.364],[.04,.367]],32),brass));
  for(let i=0;i<5;i++){const a=PI/2+i/5*TAU,b=group(mesh(new THREE.TorusGeometry(.0135,.0036,7,18),brass),mesh(new THREE.DodecahedronGeometry(.0128),coal,0,0,.002,i,i*2,0));b.position.set(Math.cos(a)*.049,Math.sin(a)*.049,-.3255);b.rotation.set(0,PI/2,0);const h=group(b);b.position.set(.049,0,-.3255);h.rotation.z=a;add(h)}
  add(mesh(turn([[.0001,-.372],[.03,-.371],[.044,-.363],[.047,-.35],[.045,-.336],[.051,-.33],[.051,-.318],[.04,-.314]],30),brass));
  {const c=lathe([[.0001,.078],[.0045,.076],[.0085,.062],[.0135,.044],[.0185,.026],[.023,.01],[.0245,0],[.02,-.008]],18).rotateX(PI/2),q=c.attributes.position;for(let i=0;i<q.count;i++){const z=q.getZ(i);q.setY(i,q.getY(i)-1.9*Math.max(0,z)**2)}c.computeVertexNormals();add(mesh(c,root,0,0,.371));for(const[z,r,a]of[[.012,.0228,.4],[.029,.0178,2.6],[.046,.0132,1.2]])add(mesh(new THREE.TorusGeometry(r,.0016,5,14,2.2),ridge,0,-1.9*z*z,.371+z,0,0,a))}
  // scarf: a fat knitted loop, a knot, and two tails that hang and flap
  const RED=[.86,.1,.07],CRM=[1,.9,.74],knit=(g,fn)=>{const p=g.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)c.set(fn(p.getX(i),p.getY(i),p.getZ(i)),i*3);g.setAttribute('color',new THREE.BufferAttribute(c,3));return g},reps=(g,x,y)=>{const q=g.attributes.uv;for(let i=0;i<q.count;i++)q.setXY(i,q.getX(i)*x,q.getY(i)*y);return g};
  const loop=(R,r)=>knit(reps(torus(R,r,40),12,2),()=>RED);
  add(mesh(loop(.05,.0165),knitMat,0,0,-.245,.12,0,0,[1,1,1.25]),mesh(loop(.047,.014),knitMat,0,.002,-.213,-.16,.1,0,[1,1,1.2]),mesh(knit(reps(ball(.025,16),3,2),()=>RED),knitMat,-.055,-.02,-.23,0,0,.6,[.9,1.15,1.1]));
  // the mitten, pulled over the shaft: a ribbed cream cuff, two stripes and a row of zigzag, and a thumb that is always up
  const NAVY=[.035,.085,.3],PR=new THREE.SplineCurve([[.046,-.112],[.0585,-.107],[.0605,-.088],[.0575,-.066],[.0525,-.06],[.0565,-.045],[.0605,0],[.0605,.05],[.057,.095],[.048,.125],[.034,.14]].map(q=>new THREE.Vector2(...q))),mz=PR.getPoints(46).map(q=>[q.x,q.y]);
  const hand=reps(turn(mz,56),9,5);{const q=hand.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),k=z>.062&&z<.108?1+.045*Math.sign(Math.sin(Math.atan2(y,x)*14)):1;q.setXYZ(i,x*k*1.06,y*k*.98,z)}hand.computeVertexNormals()}
  const zig=(x,y,z)=>{const F=-z;if(F<-.061)return CRM;if(F>.092&&F<.099)return CRM;const t=Math.abs(((Math.atan2(y,x)/TAU*7)%1+1)%1-.5)*2;return Math.abs(F-(.05+.026*t))<.0062?CRM:NAVY};
  add(mesh(knit(hand,zig),knitMat));
  const th=reps(new THREE.CapsuleGeometry(.0205,.046,8,18),4,2);{const q=th.attributes.position;for(let i=0;i<q.count;i++){const y=q.getY(i);q.setX(i,q.getX(i)*(1-y*3)-1.6*y*y)}th.computeVertexNormals()}
  add(mesh(knit(th,()=>NAVY),knitMat,-.052,.052,-.045,-.35,0,.42));
  const g=bake(s),u=g.userData;u.fing=u1.map(q=>q.f);u.axis=u1.map(q=>q.ax);for(const f of u.fing)g.add(f);
  const strip=(y0,l,w)=>knit(reps(rbox(w,l,.015,.0072,3).translate(0,-l/2,0),1,l>.06?1.4:1),(x,y)=>{const d=y0-y;return d>.098&&d<.112||d>.122&&d<.136?CRM:RED});
  u.tails=[[-.062,-.028,-.238,.05,-.3],[-.052,-.036,-.214,.046,.12]].map(([x,y,z,w,rz],i)=>{const a=new THREE.Group(),b=new THREE.Group();a.position.set(x,y,z);a.rotation.set(-.5,.5,rz);b.position.y=-.072;
   const fr=group(mesh(strip(.072,.082-.018*i,w),knitMat));for(let j=0;j<4;j++)fr.add(mesh(knit(new THREE.CapsuleGeometry(.0045,.014,3,7),()=>CRM),knitMat,(j-1.5)*w*.24,-.09+.018*i,0));
   a.add(mesh(strip(0,.082,w),knitMat),b);b.add(bake(fr));a.userData.b=b;a.userData.rz=rz;g.add(a);return a});
  // the crystal, the shards that circle it, and a little snow that falls off it
  u.ice=iceMat(THREE,.3);u.gem=mesh(crystal(THREE,LONG),u.ice,0,0,-HEAD);g.add(u.gem);
  u.sh=new THREE.InstancedMesh(crystal(THREE,[[-.033,0],[-.004,.0185],[.046,0]],5,.12,.13),u.ice,SHARDS);u.fl=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.0034),mat(0xf2fbff,{glow:.6,emissive:0xbfe8ff,rough:.6}),12);
  u.caps=new THREE.InstancedMesh(ball(.019,12),snow,SNOW.length);u.ici=new THREE.InstancedMesh(crystal(THREE,[[-.012,.011],[.0,.014],[.085,0]],6,.1,.12),ice,ICE.length+3);u.SNOW=SNOW;u.ICE=ICE;
  // the three long ones of the reload: from the inside of each claw to the middle
  u.LONG=claw.map((c,i)=>{const f=(HEAD-.01+.03*i-.32)/(c.end-.32),q=c.path(f),d=new V(-q[0],-q[1],-HEAD-q[2]),l=d.length();return{q,l,t:new THREE.Quaternion().setFromUnitVectors(new V(0,0,-1),d.normalize())}});
  for(const i of[u.sh,u.fl,u.caps,u.ici]){i.frustumCulled=false;g.add(i)}
  u.o=new THREE.Object3D();u.sc=new Float32Array(SHARDS).fill(1);u.turn=0;u.orb=0;u.hop=0;u.hv=0;u.flap=0;u.fx=0;u.fv=0;u.qs=claw.map(()=>new THREE.Quaternion());u.pv=new V(0,0,WRIST);u.was=0;
  u.LONG.forEach((L,i)=>u['c'+i]=new V(...L.q).multiplyScalar(.55).setZ(-HEAD+.05));u.muzzle=new V(0,0,-HEAD-.17);u.sight=new V(0,.2,-.1);return g},
 anim(g,s,dt){const u=g.userData,o=u.o,F=s.fire,R=s.reload,on=R>=0,d=Math.min(dt||0,.05),t=s.t;
  if(F>u.was+.3){u.hv+=1.5;u.flap=1}u.was=F;u.hv+=(-u.hop*420-u.hv*17)*d;u.hop+=u.hv*d;u.flap*=Math.exp(-d*3.2);   // each shot kicks the crystal forward on a spring
  u.turn+=d*(.75+s.spin*.8+F*16+(on&&R>BORN?16*(1-sm(BORN,.95,R)):0));u.orb+=d*(.9+s.spin*1.1+F*5+(on&&R>BORN?7*(1-sm(BORN,1,R)):0));
  // the fingers: a slow breath, a bored drumming every now and then, a flick with each shot
  if(F>.5&&u.fx<.05)u.fv=2.6;u.fv+=(-u.fx*300-u.fv*19)*d;u.fx+=u.fv*d;const bored=on?0:sm(.55,.8,Math.sin(t*.63))*(1-F),flex=on?track(R,FLEX):0,brr=on?.05*sm(.3,.42,R)*(1-sm(.62,.69,R)):0;
  for(let i=0;i<3;i++){const a=flex+u.fx+.012*Math.sin(t*1.7+i)-.075*bored*Math.max(0,Math.sin(t*8.5-i*1.15))**3+brr*Math.sin(R*170+i*2.1);u.fing[i].quaternion.copy(u.qs[i].setFromAxisAngle(u.axis[i],a))}
  const G=u.gem,q=1;G.rotation.z=u.turn;G.position.set(0,.004*Math.sin(t*1.9),-HEAD-u.hop+.004*Math.sin(t*1.3));G.scale.set(q*(1-F*.16),q*(1-F*.16),q*(1+F*.28));
  u.ice.userData.U.uG.value=.3+.05*Math.sin(t*2.1)+1.5*F+(on?R<BORN?-.22*sm(0,.15,R):2.4*Math.exp(-(R-BORN)*16):0);
  const have=Math.ceil(s.ammo*SHARDS-.01);
  for(let i=0;i<SHARDS;i++){const want=on?(R>BORN+.03+i*.02?1:i<have&&R<SNEEZE?1:0):i<have?1:0;u.sc[i]+=(want-u.sc[i])*Math.min(1,d*(on?34:16)||1);
   const a=u.orb+i/SHARDS*TAU,r=.127+.006*Math.sin(t*2+i*2.1)+F*.014,k=Math.max(.001,u.sc[i]);o.position.set(Math.cos(a)*r,Math.sin(a)*r,-HEAD+.02+.018*Math.sin(a*2+t*.8)-u.hop*.6);o.rotation.set(0,0,a);o.scale.setScalar(k*(1+.5*k*(1-k)*4));o.updateMatrix();u.sh.setMatrixAt(i,o.matrix)}
  u.sh.instanceMatrix.needsUpdate=true;
  for(let i=0;i<12;i++){const p=(t*(.34+.03*(i%5))+i*.618)%1,a=i*2.4;o.position.set(Math.cos(a)*(.07+.03*p)+.012*Math.sin(t*2+i),Math.sin(a)*.03-.17*p,-HEAD+.07*Math.sin(i*5.1));o.rotation.set(t+i,t*1.3,i);o.scale.setScalar(Math.max(.001,Math.sin(p*Math.PI)*(1+F)));o.updateMatrix();u.fl.setMatrixAt(i,o.matrix)}
  u.fl.instanceMatrix.needsUpdate=true;
  {                                                                             // snow and icicles sit on the fingers and go where they go
   for(let i=0;i<u.SNOW.length;i++){const q=u.SNOW[i],f=on?seg(R,SNEEZE,SNEEZE+.17+.02*(i%3)):0,b=on?R>.8?EASE.back(seg(R,.8+i*.02,.9+i*.02)):0:1,k=!on||R<SNEEZE?1:f<1?1.9-.6*f:b;
    o.position.set(q[0],q[1],q[2]-WRIST).applyQuaternion(u.qs[q[3]]).add(u.pv);if(f>0&&f<1){const w=FLY[i];o.position.x+=w[0]*f;o.position.y+=w[1]*f-.8*f*f;o.position.z+=w[2]*f}
    o.rotation.set(f<1?f*5:0,f<1?f*i:0,0);o.scale.set(k,k*.62,k*1.5);if(k<=.001)o.scale.setScalar(.0005);o.updateMatrix();u.caps.setMatrixAt(i,o.matrix)}
   for(let i=0;i<u.ICE.length;i++){const q=u.ICE[i],c=CRACK[i%3]+.03*(i/3|0),k=!on||R<SNEEZE?1:R<c?.0005:EASE.spring(seg(R,c,c+.16))*(1+1.9*(1-sm(.74,.96,R)));o.position.set(q[0],q[1],q[2]-WRIST).applyQuaternion(u.qs[q[4]]).add(u.pv);o.rotation.set(-Math.PI/2,0,0);o.scale.set(Math.min(2.2,k),Math.min(2.2,k),k*q[3]);o.updateMatrix();u.ici.setMatrixAt(i,o.matrix)}
   for(let i=0;i<3;i++){const L=u.LONG[i],c=CRACK[i],j=CRACK[i+1]??.64,k=!on||R<c||R>.84?0:(.62*EASE.back(seg(R,c,c+.045))+.18*EASE.back(seg(R,j,j+.045))+.22*EASE.in(seg(R,.63,BORN)))*(1-EASE.in(seg(R,BORN,.84)));   // every crack makes the others longer too
    o.position.set(L.q[0],L.q[1],L.q[2]-WRIST).applyQuaternion(u.qs[i]).add(u.pv);o.quaternion.copy(L.t);o.scale.set(.0005+3.1*Math.min(1,k*1.6),.0005+3.1*Math.min(1,k*1.6),.0005+k*L.l/.085);o.updateMatrix();u.ici.setMatrixAt(6+i,o.matrix)}
   u.caps.instanceMatrix.needsUpdate=u.ici.instanceMatrix.needsUpdate=true}
  u.tails.forEach((T,i)=>{const w=Math.sin(t*2.3+i*1.4),f=u.flap*Math.sin(t*19+i);T.rotation.x=-.5+.07*w-u.flap*.75+f*.2;T.rotation.z=T.userData.rz+.05*Math.sin(t*1.7+i*2);T.userData.b.rotation.x=.16+.12*Math.sin(t*2.3+i*1.4-.9)-u.flap*.5+f*.4})},
 // "ksshh-TIING": a snap of cracking ice, a cold breath that rushes away, and a glass chime that is never quite the same note
 fire(v){const p=[1,1.122,1.26,.944][Math.random()*4|0];
  v.noise({type:'highpass',f:6800,f2:3800,t:.022,g:.42}).noise({f:3100,f2:1500,q:3.5,t:.045,g:.42,delay:.012}).noise({f:900,f2:5200,q:1.1,t:.2,g:.26,a:.03})
   .tone({f:1480*p,f2:1440*p,t:.34,g:.17}).tone({f:2218*p,f2:2190*p,t:.24,g:.1,delay:.012}).tone({f:3975*p,t:.15,g:.06,delay:.02})
   .tone({type:'triangle',f:740*p,f2:240*p,t:.13,g:.3}).thump(.62,150,.13)},
 beats:[[.05,'lift',.6],[.135,'lift',1],[SNEEZE,'out',1.3,'frost','gem'],[CRACK[0],'tick',.8,'frost','c0'],[CRACK[1],'tick',1],[CRACK[2],'tick',1.2,'frost','c2'],[BORN,'slam',1.1,'frost','gem'],[.76,'pop',.5],[1,'home',1.1,'frost']],
 reload3d(t,o,u,x){act(o,t,MOVE);
  const brr=(rattle(t,.27,.68,13,x.T)*1.1+.35*rattle(t,.12,.235,5,x.T)),k=hump(t,CRACK[0],CRACK[0]+.06)-hump(t,CRACK[1],CRACK[1]+.06)+hump(t,CRACK[2],CRACK[2]+.06);
  o.x+=.007*brr;o.rz+=.055*brr+.13*k;o.ry+=.1*k;o.y-=.012*Math.abs(k);o.rz+=.12*ring(t,BORN,4);
  if(t<.5)throwOut(u.gem,t,SNEEZE,.4,GONE);else if(t<BORN)u.gem.visible=false;else{const g=EASE.back(seg(t,BORN,.765))+.42*hump(t,.71,.83);u.gem.scale.multiplyScalar(Math.max(.05,g));u.gem.scale.z*=1+.35*hump(t,BORN,.8)}
  for(let i=0;i<2;i++){const T=u.tails[i];part(T,t-.012*i,TAIL);T.rotation.z+=.25*brr;T.userData.b.rotation.x+=track(t-.03-.012*i,TAIL.rx)*.6}},
 // two sniffs that climb, a sneeze made of snow, three cracks in a frozen pond, a glass burst and ten notes up the scale
 click:{lift(v,d,w,n){v.noise({f:700+500*n,f2:2300+900*n,q:1.6,t:.09+.05*n,g:.24+.08*n,a:.05,delay:d}).tone({type:'triangle',f:420*1.25**n,f2:620*1.3**n,t:.09+.04*n,g:.12,a:.03,delay:d,fm:{f:17,d:26}})},
  out(v,d,w){v.noise({type:'highpass',f:2600,f2:7000,t:.05,g:.42,delay:d}).noise({f:2400,f2:480,q:.7,t:.26,g:.6,delay:d+.012}).tone({type:'triangle',f:880,f2:210,t:.13,g:.3,delay:d}).thump(.55,170,.12,d).tone({f:2350,f2:2280,t:.2,g:.06,delay:d+.07}).tone({f:3140,t:.14,g:.04,delay:d+.12})},
  tick(v,d,w,n){const q=1.19**(n-3);v.noise({type:'highpass',f:4200*q,t:.014,g:.55,delay:d}).noise({f:1700*q,f2:900,q:3,t:.05,g:.5,delay:d+.008}).noise({f:3300*q,q:5,t:.02,g:.3,delay:d+.034}).tone({type:'square',f:230*q,f2:120,t:.03,g:.16,lp:1600,delay:d}).tone({f:1175*q,f2:1160*q,t:.2,g:.1,delay:d+.01})},
  slam(v,d,w){v.noise({type:'highpass',f:6200,f2:3000,t:.04,g:.55,delay:d}).noise({f:2800,f2:900,q:1.4,t:.12,g:.5,delay:d}).tone({f:1175,f2:1160,t:.5,g:.17,delay:d}).tone({f:1760,t:.42,g:.12,delay:d+.01}).tone({f:2960,t:.3,g:.06,delay:d+.02}).thump(.8,130,.16,d)},
  pop(v,d){for(let i=0;i<10;i++)v.tone({f:1175*2**([0,2,4,7,9,12,14,16,19,21][i]/12),t:.13,g:.09,delay:d+i*.028})},
  home(v,d,w){v.thump(.85,112,.15,d).noise({f:1500,q:1.2,t:.03,g:.5,delay:d}).noise({type:'highpass',f:5200,t:.03,g:.26,delay:d}).tone({f:2350,f2:2330,t:.4,g:.1,delay:d+.02}).tone({f:3525,t:.24,g:.05,delay:d+.03}).sample('reload',{g:.6,rate:.95,delay:d})}}};
