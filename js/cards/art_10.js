// Card pictures: Feather Fall, Bouncy, Thorns, Shrapnel, Firecrackers, Buddy Drone. One moulded toy each, facing +Z.
let paint;                                                   // glossy plastic that takes its colour from the vertices
const P=Math.PI,lerp=(a,b,t)=>a+(b-a)*t,clamp=x=>Math.max(0,Math.min(1,x)),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
/** Moulded sheet: f(u,v) -> [x,y,z], hue(u,v) -> THREE.Color; u and v run 0..1. */
function sheet(k,nu,nv,f,hue){const {THREE}=k,p=[],c=[],ix=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv;p.push(...f(u,v));const h=hue(u,v);c.push(h.r,h.g,h.b);
  if(i<nu&&j<nv){const a=j*(nu+1)+i,b=a+nu+1;ix.push(a,a+1,b,a+1,b+1,b)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();
 paint??=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.45,clearcoat:.45,clearcoatRoughness:.3,side:THREE.DoubleSide});return k.mesh(g,paint)}
/** Tube that changes thickness along its length: r(t). */
function taper(k,pts,r,n=40){const {THREE}=k,c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),g=new THREE.TubeGeometry(c,n,1,14),a=g.attributes.position,q=new THREE.Vector3(),o=new THREE.Vector3();
 for(let i=0;i<=n;i++){c.getPointAt(i/n,o);for(let j=0;j<=14;j++){const m=i*15+j;q.fromBufferAttribute(a,m).sub(o).multiplyScalar(r(i/n)).add(o);a.setXYZ(m,q.x,q.y,q.z)}}return g}
/** Point a mesh's +Y along dir. */
const aim=(k,m,d)=>{m.quaternion.setFromUnitVectors(new k.THREE.Vector3(0,1,0),d.clone().normalize());return m};
const turn=(o,x=0,y=0,z=0,p=[0,0,0])=>{o.rotation.set(x,y,z);o.position.set(...p);return o};

export default {
 // A fat curled feather rocking down on two soft swooshes of air.
 FeatherFall:{rarity:'common',build(k){const {C,THREE}=k,g=k.group(),col=h=>new THREE.Color(h),cream=col(0xfffaf0),blush=col(0xffa06e),hot=col(C.red),shade=col(0xf2c9a4);
  const spine=t=>[.2*Math.sin(t*2.5)-.1,lerp(-.72,1,t),.34*t*t-.05],cuts={'-1':[.27,.6],'1':[.42,.76]};
  const wide=(t,s)=>{let w=.56*Math.pow(Math.sin(P*Math.pow(clamp(t*.985+.01),.8)),.62)*(s<0?1.1:.88);for(const c of cuts[s])w*=1-.55*Math.exp(-(((t-c)/.014)**2));return w*(1-.022*Math.cos(t*P*2*13))};
  for(const s of [-1,1])for(const f of [1,-1])g.add(sheet(k,150,16,(t,v)=>{const [x,y,z]=spine(t),w=wide(t,s)*v,groove=.011*Math.cos(t*P*2*13)*smooth(.05,.35,v);
    return[x+s*w*.86,y+w*.6,z+f*(.1*Math.sqrt(1-v*v*.999)*Math.min(1,wide(t,s)*4)+(f>0?groove:0))-.35*w*w]},
   (t,v)=>cream.clone().lerp(shade,.38*(.5-.5*Math.cos(t*P*2*13))*smooth(.1,.5,v)).lerp(blush,smooth(.5,.72,t+v*.08)).lerp(hot,smooth(.74,.92,t+v*.08))));
  g.add(k.mesh(taper(k,[[-.34,-1.12,-.06],[-.2,-.9,-.05],...[.1,.3,.5,.7,.9].map(t=>{const p=spine(t);p[2]+=.1;return p})],t=>lerp(.062,.016,t)),k.plastic(C.amber)));
  for(const [s,y,l] of [[-1,-.8,.26],[1,-.8,.22],[-1,-.68,.33],[1,-.7,.3],[-1,-.56,.36],[1,-.58,.34]]){const x=spine((y+.72)/1.72)[0];g.add(k.mesh(taper(k,[[x,y,0],[x+s*l*.55,y+.03,.05],[x+s*l,y+.2,.07],[x+s*l*.8,y+.3,.06]],t=>.012+.05*Math.sin(P*Math.min(1,t*.8+.18)),18),k.plastic(0xfff8ec)))}
  turn(g,-.12,-.25,-.62,[.02,.16,0]);
  const air=(pts,r)=>k.mesh(taper(k,pts,t=>.008+r*Math.sin(P*t)**.6),k.plastic(0xbfeaff));
  return k.bake(k.group(g,air([[-.42,-.72,0],[-.12,-.92,.1],[.3,-.9,.14],[.68,-.62,.1],[.84,-.3,0]],.066),air([[-.1,-1.1,0],[.2,-1.16,.08],[.52,-1.06,.08],[.76,-.86,0]],.052)))}},

 // A bullet with a coil spring for a waist, at the end of a path that has bounced twice.
 Bouncy:{rarity:'rare',build(k){const {C,THREE}=k,b=k.group(),brass=k.metal(C.gold),R=.3;
  b.add(k.mesh(k.lathe([[0,-.86],[.27,-.86],[.33,-.83],[.33,-.76],[.27,-.73],[.27,-.69],[R,-.65],[R,-.28],[.33,-.26],[.33,-.18],[.29,-.15],[0,-.15]],40),brass));
  b.add(k.mesh(k.cyl(.12,.12,.04),k.metal(0xd98f2a),0,-.87,0));
  b.add(k.mesh(k.lathe([[0,.2],[.29,.2],[.33,.23],[.33,.31],[.3,.34],[.3,.42],[.285,.58],[.24,.76],[.16,.91],[.07,.98],[0,.995]],40),k.plastic(C.red)));
  b.add(k.mesh(k.lathe([[.302,.42],[.307,.44],[.3,.52],[.293,.545]],40),k.plastic(C.cream)));
  const coil=[];for(let i=0;i<=60;i++){const t=i/60,a=t*P*2*3.25;coil.push([Math.cos(a)*.225,lerp(-.15,.21,t),Math.sin(a)*.225])}
  b.add(k.mesh(k.tube(coil,.046,160),k.plastic(C.white)),k.mesh(k.cyl(.11,.11,.4),k.plastic(C.navy),0,.02,0));
  b.scale.setScalar(.86);turn(b,.15,.2,-.6,[.5,.42,.05]);const g=k.group(b),n=[];
  const arc=(x0,y0,x1,y1,h,t)=>[lerp(x0,x1,t),lerp(y0,y1,t)+h*4*t*(1-t)];
  for(const [x0,y0,x1,y1,h,a,b,r0,r1] of [[-1.3,.42,-.95,-.8,.12,.04,1,.03,.06],[-.95,-.8,-.12,-.8,.86,0,1,.06,.085],[-.12,-.8,.12,-.2,.06,0,.62,.085,.1]]){for(let i=0;i<=12;i++)n[i]=[...arc(x0,y0,x1,y1,h,lerp(a,b,i/12)),0];
   g.add(k.mesh(taper(k,n,t=>lerp(r0,r1,t),44),k.plastic(C.amber)),k.mesh(k.ball(r0,16),k.plastic(C.amber),...n[0]),k.mesh(k.ball(r1,16),k.plastic(C.amber),...n[12]))}
  for(const [x,s] of [[-.95,.85],[-.12,1.05]])g.add(k.mesh(k.lathe([[0,-.03],[.2,-.03],[.24,0],[.2,.04],[0,.05]],30),k.plastic(C.red),x,-.9,0,0,0,0,s),k.mesh(k.torus(.33*s,.036*s),k.plastic(C.cream),x,-.9,0,P/2,0,0,[1,1,.8]));
  return k.bake(g)}},

 // A shield grown out of cactus: ribs, fat thorns, a wooden rim and one flower.
 Thorns:{rarity:'rare',build(k){const {C,THREE}=k,g=k.group(),lo=new THREE.Color(0x1c7a4a),hi=new THREE.Color(0x7fd04a);
  const half=y=>y>.25?.8+.04*(y-.25):.8*Math.pow(1-Math.pow((.25-y)/1.3,2.1),.8),Y=v=>lerp(-1.045,.82,v),top=u=>.09*u*u-.02;
  const at=(u,v)=>{const y=Y(v),dome=Math.pow(Math.max(0,1-u*u),.5)*Math.min(1,Math.sqrt(Math.max(0,1-Math.pow(v,9))))*Math.min(1,half(y)*2.2);return[u*half(y),y+top(u)*smooth(.6,1,v),.06+dome*(.24+.1*Math.abs(Math.cos(u*P*3.5))**.7)]};
  g.add(sheet(k,126,48,(a,v)=>at(a*2-1,v),(a,v)=>lo.clone().lerp(hi,Math.abs(Math.cos((a*2-1)*P*3.5))**.9*.95)));
  const edge=[];for(let i=0;i<=22;i++){const v=i/22;edge.push([half(Y(v))+.03,Y(v)+top(1)*smooth(.6,1,v)])}
  const loop=[[0,-1.09],...edge.slice(1),...[.5,0,-.5].map(u=>[u*half(.82),.84+top(u)]),...edge.slice(1).reverse().map(p=>[-p[0],p[1]])];
  g.add(k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop.map(p=>new THREE.Vector3(p[0],p[1],.04)),true,'centripetal'),180,.085,14,true),k.plastic(C.amber)));
  for(const s of [-1,1])g.add(k.mesh(k.ball(.125,20),k.plastic(C.amber),s*(half(.82)+.02),.82+top(1),.04));
  g.add(k.mesh(k.extrude(loop,.08,.02),k.matte(C.darkwood),0,0,-.03));
  for(let i=0;i<loop.length;i+=5)g.add(k.mesh(k.ball(.045,14),k.metal(C.cream),loop[i][0],loop[i][1],.12));
  const V=a=>new THREE.Vector3(...a),up=[];for(const [j,vs] of [[-3,[.62,.88]],[-2,[.44,.7]],[-1,[.32,.56,.82]],[0,[.2,.43,.68]],[1,[.32,.56,.82]],[2,[.44,.7]],[3,[.62]]])for(const v of vs)up.push([j*2/7,v]);
  for(const [u,v] of up){const p=V(at(u,v)),n=V(at(u+.12,v)).sub(V(at(u-.12,v))).cross(V(at(u,v+.03)).sub(V(at(u,v-.03)))).normalize();n.x+=u*.75;n.y+=(v-.35)*.7;n.normalize();
   g.add(aim(k,k.mesh(k.lathe([[.085,-.03],[.082,.02],[.055,.1],[.03,.22],[.012,.31],[0,.32]],16),k.plastic(C.cream),p.x,p.y,p.z),n),k.mesh(k.torus(.085,.03,18),k.matte(0xf0b46a),p.x+n.x*.01,p.y+n.y*.01,p.z+n.z*.01));aim(k,g.children.at(-1),n);g.children.at(-1).rotateX(P/2)}
  const f=k.group();for(let i=0;i<7;i++){const a=i/7*P*2;f.add(k.mesh(k.ball(.13,16),k.plastic(C.pink),Math.cos(a)*.15,Math.sin(a)*.15,0,0,0,a,[1.15,.72,.45]))}
  f.add(k.mesh(k.ball(.1,16),k.plastic(C.yellow),0,0,.06,0,0,0,[1,1,.7]));g.add(turn(f,-.25,.25,0,[.6,.84,.24]));
  return k.bake(k.group(turn(g,-.04,-.02,.07)))}},

 // A brick block takes a hit and four red-hot shards fly out of it.
 Shrapnel:{rarity:'rare',build(k){const {C,THREE}=k,w=k.group(),tones=[0xe0704a,0xcf5f3e,0xec8258];
  w.add(k.mesh(k.rbox(1.36,1.5,.34,.05),k.matte(0xf3dfc0),0,0,-.03));
  for(let r=0;r<5;r++)for(let i=-1;i<=2;i++){const L=.5,off=r%2?-.25:0,x0=Math.max(-.72,i*L-.25+off-.25),x1=Math.min(.72,(i+1)*L-.25+off-.25),y=(r-2)*.3;if(x1-x0<.12)continue;
   w.add(k.mesh(k.rbox(x1-x0-.045,.255,.42,.05),k.matte(tones[(r*2+i+5)%3]),(x0+x1)/2,y,(r*7+i*3+9)%4*.012))}
  const st=(R,r,n,d,m,z)=>k.mesh(k.extrude(k.star(R,r,n),d,.035),m,0,0,z,0,0,.2);
  w.add(st(.5,.27,9,.06,k.plastic(C.orange),.25),st(.32,.17,9,.06,k.plastic(C.yellow),.34),k.mesh(k.ball(.12),k.glow(0xfff3c4,1.2),0,0,.4,0,0,0,[1,1,.5]));
  w.scale.setScalar(.8);const g=k.group(turn(w,0,.38,0,[0,0,-.5])),o=new THREE.Vector3(.06,0,-.1);
  // four fat chunks of torn metal, faceted like broken toffee, still glowing where they broke off, each on a flame streak from the hit
  const steel=k.mat(0xe9eef4,{rough:.3,metal:.35,clear:.5,flat:true}),ember=k.mat(0xff5a14,{glow:.9,rough:.4,flat:true});
  [[-.84,.72,.35,.5],[.86,.7,.45,-.35],[-.82,-.68,.55,-.6],[.84,-.66,.5,.45]].forEach(([x,y,z,roll],i)=>{const e=new THREE.Vector3(x,y,z),d=e.clone().sub(o),L=d.length(),c=aim(k,k.group(),d);
   c.add(k.mesh(new THREE.OctahedronGeometry(.34,0),steel,0,.1,0,0,roll,.12,[.86,1.35,.7]),k.mesh(new THREE.DodecahedronGeometry(.23,0),steel,i%2?.1:-.1,-.04,.05,roll,i,0,[1,1.1,.9]),k.mesh(new THREE.DodecahedronGeometry(.21,0),ember,0,-.2,.02,i,roll,0,[1.05,.9,.95]),
    k.mesh(k.lathe([[0,-L+.3],[.03,-L+.32],[.15,-.36],[.13,-.24],[0,-.2]],20),k.mat(C.amber,{glow:.5,rough:.4})));c.position.copy(e);g.add(c)});
  return k.bake(g)}},

 // A brass round dressed up for new year: a string of red paper crackers wound round it, the first one already going off.
 Firecrackers:{rarity:'epic',build(k){const {C,THREE}=k,b=k.group(),V=(...a)=>new THREE.Vector3(...a),{sin,cos}=Math,brass=k.mat(0xffb42e,{rough:.24,metal:.5,clear:.6}),gold=k.mat(0xffcf4a,{rough:.3,metal:.35,clear:.6}),red=k.mat(0xd4201a,{rough:.5,clear:.4}),cream=k.plastic(C.cream),cord=k.matte(0xf3dcae);
  b.add(k.mesh(k.lathe([[0,-1.05],[.37,-1.05],[.42,-1.02],[.42,-.93],[.37,-.9],[.33,-.87],[.33,-.82],[.385,-.77],[.385,.3],[.375,.36],[.33,.44],[.33,.5],[0,.5]],56),brass),k.mesh(k.lathe(new THREE.SplineCurve([[.31,.46],[.325,.5],[.32,.66],[.285,.85],[.215,1.02],[.12,1.13],[.04,1.17],[0,1.172]].map(q=>new THREE.Vector2(...q))).getPoints(40).map(q=>[Math.max(0,q.x),q.y]),64),cream),k.mesh(k.torus(.328,.03,48),brass,0,.5,0,P/2));
  // the string winds down the case, a cracker at every knot
  const at=t=>{const a=-.5+t*P*2*2.35;return V(cos(a)*.42,.42-t*1.12,sin(a)*.42)},n=13,pts=[];for(let i=0;i<=90;i++)pts.push(at(i/90).toArray());b.add(k.mesh(k.tube(pts,.03,240),cord));
  const cracker=()=>{const g=k.group(k.mesh(k.lathe([[0,0],[.095,0],[.11,.015],[.11,.465],[.095,.48],[0,.48]],26),red));for(const y of[.055,.425])g.add(k.mesh(k.lathe([[.11,-.03],[.119,-.024],[.119,.024],[.11,.03]],26),gold,0,y,0));g.add(k.mesh(k.cyl(.066,.066,.012,20),cord,0,.48,0),k.mesh(taper(k,[[0,0,0],[.012,-.06,0],[0,-.12,0]],()=>.022,8),cord));g.scale.setScalar(1.3);return g};
  for(let i=0;i<n;i++){const t=(i+.4)/n,p=at(t),o=V(p.x,0,p.z).normalize(),side=V(-o.z,0,o.x).multiplyScalar(i%2?.32:-.22),c=cracker(),d=o.clone().multiplyScalar(.72).add(side).add(V(0,-.78,0)).normalize();aim(k,c,d);c.position.copy(p).addScaledVector(d,.1);b.add(c)}
  // from the last knot up over the nose: the lit end
  const s=at(0);b.add(k.mesh(taper(k,[s.toArray(),[.46,.62,-.1],[.36,.95,.1],[.42,1.2,.2],[.6,1.3,.22]],()=>.032,40),cord));
  const sp=(R,m,z,q)=>k.mesh(k.extrude(k.star(R,R*.48,8),.04,.025),m,.62,1.32,.24+z,0,.1,q);b.add(sp(.27,k.plastic(C.orange),0,0),sp(.17,k.glow(0xffe98a,1.2),.06,.35));
  turn(b,.12,0,.3,[.0,0,0]);
  // the last one is off already
  const bang=(x,y,z,s,q)=>{const g=k.group();[[.46,k.plastic(0xf0441c),0],[.34,k.plastic(C.orange),.08],[.21,k.glow(0xffe98a,1),.16]].forEach(([R,m,d],i)=>g.add(k.mesh(k.extrude(k.star(R,R*.6,10),.05,.035,4),m,0,0,d,0,0,i*.3)));g.scale.setScalar(s);return turn(g,-.15,.25,q,[x,y,z])};
  return k.bake(k.group(b,bang(-.52,-.86,.42,1.12,.1)))}},

 // A drone is a bee: a fat clockwork bumblebee with propellers for wings, a key in its back, a scarf, and a gun for a sting.
 BuddyDrone:{rarity:'epic',build(k){const {C,THREE}=k,g=k.group(),V=(...a)=>new THREE.Vector3(...a),{sin,cos}=Math,amb=k.mat(0xffb000,{rough:.42,clear:.55}),dark=k.mat(0x2b2f3a,{rough:.42,clear:.55}),cream=k.plastic(C.cream),wing=k.mat(0xf6e3bd,{rough:.6}),red=k.mat(0xd8241a,{rough:.4,clear:.5}),br=k.mat(0xffc24a,{rough:.24,metal:.55,clear:.6}),blk=k.mat(C.black,{rough:.08,clear:1}),steel=k.mat(0xcfd7e2,{rough:.22,metal:.45,clear:.7});
  // body along Z, face to +Z: rings striped amber and charcoal, all one plump shape
  const K=[[-.86,-.12,.0],[-.84,-.12,.07],[-.74,-.08,.2],[-.55,-.02,.37],[-.3,.02,.5],[-.02,.03,.55],[.2,.03,.52],[.36,.04,.45]],key=(t,i)=>{const q=t*(K.length-1),n=Math.min(K.length-2,q|0),u=q-n,at=j=>K[Math.min(K.length-1,Math.max(0,j))][i],a=at(n-1),b=at(n),c=at(n+1),d=at(n+2);return .5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u*u*u)};
  const band=(t0,t1,m)=>{const p=[],ix=[],n=56,N=12;for(let j=0;j<=N;j++){const t=t0+(t1-t0)*j/N,puff=1+.05*sin(j/N*P);for(let i=0;i<=n;i++){const a=i/n*P*2,r=Math.max(0,key(t,2))*puff;p.push(cos(a)*r,key(t,1)+sin(a)*r*.97,key(t,0))}}for(let j=0;j<N;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;ix.push(a,a+1,b,a+1,b+1,b)}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(p,3));q.setIndex(ix);q.computeVertexNormals();return k.mesh(q,m)};
  [0,.3,.44,.58,.72,.86,1].forEach((t,i,a)=>i&&g.add(band(a[i-1],t,i%2?dark:amb)));
  const f=k.group();f.position.set(0,.1,.4);f.add(k.mesh(k.ball(.47,56),amb,0,0,0,0,0,0,[1.04,.95,.9]));
  for(const s of[-1,1]){f.add(k.mesh(k.ball(.15,32),blk,s*.2,.05,.37,-.1,s*.42,0,[.95,1.12,.5]),k.mesh(k.ball(.043,14),k.glow(C.white,.8),s*.2+.05,.12,.44),k.mesh(k.ball(.075,20),k.plastic(C.coral),s*.33,-.13,.29,0,s*.8,0,[1.1,.75,.35]));
   f.add(k.mesh(taper(k,[[s*.13,.38,.1],[s*.17,.58,.16],[s*.29,.7,.26]],t=>.028,20),dark),k.mesh(k.ball(.068,20),dark,s*.3,.71,.27))}
  g.add(f);
  // scarf with two flying ends
  g.add(k.mesh(k.torus(.44,.1,56),red,0,.045,.17,.06,0,0,[1.06,1.02,1]));for(const[a,b,z]of[[.66,.24,0],[.56,-.1,.08]]){const t=u=>[.38+u*a,-.12+b*u*1.2+.07*sin(u*6.5),.18-u*.4-z],cut=(u,v)=>Array.from({length:7},(_,i)=>t(u+(v-u)*i/6)),R=q=>.07+.045*q;for(const[u,v,m]of[[0,.62,red],[.62,.78,cream],[.78,1,red]])g.add(k.mesh(taper(k,cut(u,v),q=>R(u+(v-u)*q)+(m===cream?.009:0),16),m));g.add(k.mesh(k.ball(.115,20),red,...t(1)))}
  g.add(k.mesh(k.ball(.12,20),red,.4,-.12,.22));
  // propellers: round tips, three blades, on two little masts
  for(const s of[-1,1]){const r=k.group();for(let i=0;i<3;i++){const a=i/3*P*2+(s<0?-.4:-.55),q=k.group(k.mesh(k.extrude((()=>{const o=new THREE.Shape();o.moveTo(.03,-.04);o.bezierCurveTo(.16,-.12,.42,-.17,.47,0);o.bezierCurveTo(.46,.12,.2,.09,.03,.04);return o})(),.02,.014,3),wing,0,0,0,P/2-.28));q.rotation.y=a;r.add(q)}
   r.add(k.mesh(k.lathe([[0,-.06],[.075,-.05],[.085,.02],[.06,.08],[0,.1]],28),br));r.position.set(s*.62,.72,-.08);r.rotation.set(.12,0,-s*.24);g.add(r,k.mesh(taper(k,[[s*.3,.4,-.1],[s*.46,.56,-.1],[s*.6,.7,-.08]],t=>.062-.02*t,14),dark))}
  // key
  const ky=k.group(k.mesh(k.cyl(.045,.045,.3,18),steel,0,.0,0),k.mesh(k.torus(.115,.045,30),steel,-.125,.24,0),k.mesh(k.torus(.115,.045,30),steel,.125,.24,0),k.mesh(k.cyl(.09,.1,.05,24),steel,0,-.1,0));g.add(turn(ky,-.35,.2,0,[0,.66,-.38]));
  // the sting
  const gun=k.group(k.mesh(k.rbox(.2,.18,.34,.05),dark),k.mesh(k.cylZ(.075,.085,.34,28),steel,0,0,.3),k.mesh(k.lathe([[.06,-.05],[.1,-.05],[.13,.03],[.12,.07],[.08,.07],[.05,.02]],32).rotateX(P/2),br,0,0,.48),k.mesh(k.torus(.09,.024,28),red,0,0,.2),k.mesh(k.cylZ(.05,.05,.02),blk,0,0,.5));
  g.add(k.mesh(taper(k,[[0,-.14,-.78],[0,-.36,-.72],[0,-.52,-.46],[0,-.58,-.1]],t=>.13-.035*t,24),dark),turn(gun,.05,0,0,[0,-.6,.05]));
  return k.bake(k.group(turn(g,.1,-.42,.06)))}},
};
