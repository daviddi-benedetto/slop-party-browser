// Card pictures 08: Marksman, Healing Guard, Ghost Dash, Vacuum Guard, Bloodthirst, Sunflower. One moulded toy each.
const {PI,sin,cos,max}=Math,TAU=PI*2;
/** Indexed grid of rings -> smooth closed skin. rows = [[Vector3…],…], every row the same length and wrapping round. */
function skin(k,rows){const {THREE}=k,n=rows[0].length,p=[],ix=[];for(const r of rows)for(const v of r)p.push(v.x,v.y,v.z);
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n,c=a+n,d=b+n;ix.push(a,c,d,a,d,b)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g}
/** Pillow: an outline inflated by rings of [scale, z], from the front middle outwards and round to the back. */
function puff(k,shape,rings,n=72,cy=0){const {THREE}=k;let o=shape.getSpacedPoints(n).slice(0,n);if(THREE.ShapeUtils.area(o)<0)o.reverse();
 return skin(k,rings.map(([s,z])=>o.map(p=>new THREE.Vector3(p.x*s,cy+(p.y-cy)*s,z))))}
/** Fat worm along points with its own radius at each point; fold = depth of cloth folds towards the end. */
function worm(k,pts,rad,n=40,m=28,fold=0){const {THREE}=k,c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),R=new THREE.CatmullRomCurve3(rad.map((r,i)=>new THREE.Vector3(i,r,0))),rows=[],Z=new THREE.Vector3(0,0,1),b=new THREE.Vector3(),q=new THREE.Vector3();
 for(let i=0;i<=n;i++){const t=i/n,P=c.getPoint(t),T=c.getTangent(t),r=max(.0005,R.getPoint(t).y);b.crossVectors(Z,T).normalize();q.crossVectors(T,b);
  rows.push(Array.from({length:m},(_,j)=>{const a=-j/m*TAU,f=r*(1+fold*t*cos(a*5+t*3));return P.clone().addScaledVector(b,cos(a)*f).addScaledVector(q,sin(a)*f)}))}
 return skin(k,rows)}
const bend=(g,c)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)-c*p.getX(i)**2);g.computeVertexNormals();return g};
const heart=(k,s)=>{const h=new k.THREE.Shape();h.moveTo(0,.52*s);h.bezierCurveTo(.12*s,.95*s,1.02*s,1.02*s,1*s,.3*s);h.bezierCurveTo(.98*s,-.22*s,.36*s,-.6*s,0,-.95*s);h.bezierCurveTo(-.36*s,-.6*s,-.98*s,-.22*s,-1*s,.3*s);h.bezierCurveTo(-1.02*s,1.02*s,-.12*s,.95*s,0,.52*s);return h};
const plus=(k,s,d=.1)=>{const a=s*.34;return k.extrude([[-a,-s],[a,-s],[a,-a],[s,-a],[s,a],[a,a],[a,s],[-a,s],[-a,a],[-s,a],[-s,-a],[-a,-a]],d,.035,4)};
/** Chunky cartridge along +Y, 1 long: brass case, groove, primer, painted nose. */
function bullet(k,nose=0xe5331f,shell=k.C.gold){const {mesh,lathe,metal,plastic}=k;return k.group(
 mesh(lathe([[0,0],[.075,0],[.08,.012],[.15,.012],[.17,.03],[.17,.075],[.155,.09],[.135,.1],[.135,.13],[.155,.145],[.168,.165],[.168,.52],[.16,.56],[.142,.585],[0,.585]],28),k.mat(shell,{rough:.28,metal:.55})),
 mesh(lathe([[.14,.57],[.15,.6],[.148,.66],[.132,.76],[.1,.87],[.055,.955],[.02,.985],[0,.99]],28),plastic(nose)),mesh(k.torus(.152,.014,28),metal(k.C.amber),0,.6,0,PI/2))}
/** Round toy shield facing +Z: domed face, contrast band, brass rim and rivets. */
function round(k,R,face,band){const {mesh,lathe,torus,ball,plastic,metal,C}=k,g=k.group(
 mesh(lathe([[0,-.09],[R*.98,-.09],[R,-.05],[R*.99,.02],[R*.9,.07],[R*.6,.15],[R*.3,.19],[0,.2]],56),plastic(face),0,0,0,PI/2),
 band&&mesh(lathe([[R*.86,.05],[R*.86,.105],[R*.82,.125],[R*.7,.16],[R*.66,.165],[R*.64,.12]],56),plastic(band),0,0,0,PI/2),mesh(torus(R,.075,56),k.mat(C.gold,{rough:.28,metal:.55})));
 for(let i=0;i<12;i++){const a=(i+.5)/12*TAU;g.add(mesh(ball(.034,12),plastic(C.cream),cos(a)*R,sin(a)*R,.07,0,0,0,[1,1,.6]))}return g}

export default {
 // A painted wooden target, two holes already in the bullseye and the third round on its way into the same spot
 Marksman:{rarity:'common',build(k){const {mesh,cyl,rbox,torus,plastic,matte,metal,C}=k,t=k.group(),g=k.group();
  t.add(mesh(cyl(.8,.8,.17,64),matte(C.wood),0,0,-.06,PI/2),mesh(torus(.79,.075,64),plastic(C.darkwood),0,0,0));
  [[.74,C.cream],[.58,C.red],[.42,C.cream],[.26,C.red]].forEach(([r,c],i)=>t.add(mesh(k.lathe([[r,0],[r,.02],[r-.008,.042],[r-.03,.05],[0,.05]],56),plastic(c),0,0,i*.022,PI/2)));
  for(const [x,y] of[[.13,.1],[.14,-.1]])t.add(mesh(cyl(.052,.052,.01,20),matte(C.black),x,y,.118,PI/2),mesh(torus(.058,.014,20),matte(0x8c1f1a),x,y,.116));
  for(const s of[-1,1])t.add(mesh(rbox(.15,.62,.12,.05),matte(C.wood),s*.42,-.86,-.12,0,0,s*.2),mesh(k.ball(.045,14),metal(C.gold),s*.38,-.72,-.03,0,0,0,[1,1,.5]));
  const b=bullet(k,C.charcoal);b.scale.setScalar(1.25);b.position.set(-.07,.02,1.3);b.rotation.x=-PI/2;t.add(b);
  [[-.36,.1,1.3,.5],[.1,.33,1.42,.4],[-.06,-.31,1.36,.5]].forEach(([x,y,z,l])=>t.add(mesh(k.cap(.042,l,12),plastic(C.amber),x,y,z,PI/2)));
  t.rotation.set(.06,-.36,0);g.add(t);return k.bake(g)}},

 // A knight's shield with a fat heart for a crest; the shot that hit it is squashed flat and turned into a plus
 HealingGuard:{rarity:'rare',build(k){const {mesh,plastic,metal,C,THREE}=k,g=k.group(),s=new THREE.Shape();
  s.moveTo(0,-1);s.bezierCurveTo(.5,-.72,.78,-.32,.78,.12);s.lineTo(.78,.6);s.quadraticCurveTo(.78,.7,.68,.69);s.quadraticCurveTo(.3,.66,0,.84);s.quadraticCurveTo(-.3,.66,-.68,.69);s.quadraticCurveTo(-.78,.7,-.78,.6);s.lineTo(-.78,.12);s.bezierCurveTo(-.78,-.32,-.5,-.72,0,-1);
  const o=s.getSpacedPoints(90).slice(0,90).map(p=>new THREE.Vector3(p.x,p.y,.02)),B=.22;
  g.add(mesh(bend(puff(k,s,[[0,.16],[.2,.155],[.4,.14],[.6,.115],[.8,.08],[.95,.04],[1,0],[1,-.08],[.95,-.1],[.5,-.1],[0,-.1]],90),B),plastic(C.cream)),
   mesh(bend(puff(k,s,[[.72,.1],[.73,.15],[.76,.155],[.84,.135],[.87,.125],[.88,.06]],90),B),plastic(C.teal)),
   mesh(bend(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(o,true),120,.08,12,true),B),k.mat(C.gold,{rough:.28,metal:.55})),
   mesh(puff(k,heart(k,.49),[[0,.24],[.25,.235],[.5,.205],[.72,.15],[.88,.085],[.97,.02],[1,-.05],[.97,-.12],[0,-.12]],84,.06),k.mat(0xe3241c,{rough:.2,clear:1}),0,-.02,.22));
  g.add(mesh(k.ball(.06,16),plastic(C.white),-.22,.2,.42,0,0,.6,[1.5,.8,.35]));
  g.add(mesh(plus(k,.26,.12),plastic(C.lime),.66,-.62,.34,0,0,.12));
  const b=bullet(k,C.gold);b.scale.set(1.1,.7,1.1);b.position.set(1.08,1.08,.94);b.rotation.set(-.8,0,2.45);g.add(b,mesh(k.extrude(k.star(.34,.2,8),.06,.05,4),plastic(C.orange),.6,.55,.3,-.35,.35,.2));
  g.rotation.y=.12;return k.bake(g)}},

 // The oldest ghost costume there is: a bed sheet with two holes and a patch, late for something in red sneakers. Nobody is under it.
 GhostDash:{rarity:'rare',build(k){const {mesh,plastic,C,THREE}=k,g=k.group(),V=(...a)=>new THREE.Vector3(...a),white=k.mat(0xf1f6ff,{rough:.55,clear:.25}),dark=k.matte(0x1b1f33),red=k.mat(0xd8241a,{rough:.42,clear:.5}),cream=plastic(C.cream),amber=k.mat(0xffb01e,{rough:.7});
  // the sheet: a(round the body), v(0 top .. 1 hem) -> a point
  const K=[[.36,1.02,0],[.36,1.015,.13],[.35,.965,.27],[.33,.86,.385],[.29,.7,.45],[.22,.46,.475],[.12,.18,.5],[.0,-.1,.55],[-.13,-.36,.63],[-.24,-.56,.72]],key=(v,i)=>{const q=v*(K.length-1),n=Math.min(K.length-2,q|0),t=q-n,at=j=>K[Math.min(K.length-1,Math.max(0,j))][i],a=at(n-1),b=at(n),c=at(n+1),d=at(n+2);return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)};
  const S=(a,v,o=0)=>{const w=max(0,(v-.3)/.7),r=max(0,key(v,2))*(1+.17*w*w*cos(a*7+1.2+w*1.4))+o,back=max(0,-cos(a-.15));return V(key(v,0)+cos(a)*r-.42*back*w**2.2,key(v,1)+.05*w*w*cos(a*7+2.2)+.24*back*w**2.4,sin(a)*r*.92)};
  const N=(a,v)=>{const e=.012,x=S(a+e,v).sub(S(a-e,v)),y=S(a,v+e).sub(S(a,v-e));return x.cross(y).normalize()};
  const on=(a,v,o)=>S(a,v).addScaledVector(N(a,v),o);
  const rows=(v0,v1,n,o=0,m=112)=>Array.from({length:n+1},(_,i)=>Array.from({length:m},(_,j)=>S(-j/m*TAU,v0+(v1-v0)*i/n,o))),cap=skin(k,rows(0,.875,56));g.add(mesh(cap,white));
  const inside=skin(k,rows(.45,1,24,-.02).reverse());g.add(mesh(inside,dark));
  // checked hem, woven of two colours, on a thin roll
  const cells=odd=>{const p=[],ix=[],n=32,h=.0625;for(let i=0;i<n;i++)for(let r=0;r<2;r++){if((i+r)%2!==odd)continue;const o=p.length/3;for(let y=0;y<=3;y++)for(let x=0;x<=4;x++){const q=S(-(i+x/4)/n*TAU,.875+(r+y/3)*h,.006);p.push(q.x,q.y,q.z)}for(let y=0;y<3;y++)for(let x=0;x<4;x++){const a=o+y*5+x,b=a+5;ix.push(a,b,a+1,a+1,b,b+1)}}
   const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(p,3));q.setIndex(ix);q.computeVertexNormals();return q};g.add(mesh(cells(0),red),mesh(cells(1),cream));
  const loop=(f,r,m,n=120)=>mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length:n},(_,i)=>f(i/n)),true),n*2,r,8,true),m);g.add(loop(t=>S(t*TAU,1),.02,red,160),loop(t=>on(t*TAU,.872,.004),.011,red,160));
  // two holes, cut by hand: not the same size, not quite level
  const patch=(f,o,m,n=40)=>{const p=[],ix=[];for(let r=0;r<=6;r++)for(let i=0;i<n;i++){const q=on(...f(i/n*TAU,r/6),o);p.push(q.x,q.y,q.z)}for(let r=0;r<6;r++)for(let i=0;i<n;i++){const a=r*n+i,b=r*n+(i+1)%n;ix.push(a,a+n,b,b,a+n,b+n)}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(p,3));q.setIndex(ix);q.computeVertexNormals();return mesh(q,m)};
  for(const [a0,v0,w,h,t] of [[.72,.425,.2,.078,.12],[1.4,.44,.225,.088,-.1]]){const f=(q,r)=>{const x=cos(q)*w*r,y=sin(q)*h*r*(1+.05*cos(q*3));return[a0+x*cos(t)-y*2.5*sin(t),v0+y*cos(t)+x*.4*sin(t)]};g.add(patch(f,.008,dark),loop(q=>on(...f(q*TAU,1.04),.006),.017,cream,44))}
  // the patch, sewn on in a hurry
  const sq=(q,r)=>{const c=cos(q),s=sin(q),m=Math.max(Math.abs(c),Math.abs(s))**.8;return[1.66+c/m*.235*r-s*.09*r,.69+s/m*.056*r]};g.add(patch(sq,.012,amber,48));
  for(let i=0;i<12;i++){const q=(i+.5)/12*TAU,a=on(...sq(q,.8),.02),b=on(...sq(q,1.17),.014);g.add(mesh(k.tube([a.toArray(),a.clone().lerp(b,.5).toArray(),b.toArray()],.0155,6),red))}
  // sneakers
  const len=Math.hypot,oval=(x,y,z,c,r)=>{x-=c[0];y-=c[1];z-=c[2];const a=len(x/r[0],y/r[1],z/r[2]),b=len(x/r[0]**2,y/r[1]**2,z/r[2]**2);return b?a*(a-1)/b:-1},mix=(a,b,q)=>{const h=max(q-Math.abs(a-b),0)/q;return Math.min(a,b)-h*h*q/4};
  const blob=(f,c,n=64)=>{const s=new THREE.SphereGeometry(1,n,n*.7|0),p=s.attributes.position,q=s.attributes.normal,e=.002;for(let i=0;i<p.count;i++){const u=p.getX(i),v=p.getY(i),w=p.getZ(i),F=t=>f(c[0]+u*t,c[1]+v*t,c[2]+w*t);let t=.02;while(F(t)<0&&t<4)t+=.02;let a=t-.02,b=t;for(let j=0;j<14;j++){const m=(a+b)/2;F(m)<0?a=m:b=m}const x=c[0]+u*a,y=c[1]+v*a,z=c[2]+w*a;p.setXYZ(i,x,y,z);const X=f(x+e,y,z)-f(x-e,y,z),Y=f(x,y+e,z)-f(x,y-e,z),Z=f(x,y,z+e)-f(x,y,z-e),l=len(X,Y,Z)||1;q.setXYZ(i,X/l,Y/l,Z/l)}return s};
  const plan=(s=1)=>{const o=new THREE.Shape();o.moveTo(-.33*s,0);o.bezierCurveTo(-.34*s,.15*s,-.16*s,.14*s,-.02*s,.125*s);o.bezierCurveTo(.12*s,.12*s,.2*s,.18*s,.32*s,.17*s);o.bezierCurveTo(.5*s,.15*s,.5*s,-.15*s,.32*s,-.17*s);o.bezierCurveTo(.2*s,-.18*s,.12*s,-.12*s,-.02*s,-.125*s);o.bezierCurveTo(-.16*s,-.14*s,-.34*s,-.15*s,-.33*s,0);return o};
  const shoe=()=>{const s=k.group();s.add(mesh(blob((x,y,z)=>Math.max(mix(oval(x,y,z,[.08,.02,0],[.36,.19,.155]),oval(x,y,z,[-.17,.2,0],[.15,.3,.14]),.16),-.0-y),[-.08,.1,0]),red),mesh(blob((x,y,z)=>Math.max(oval(x,y,z,[.09,.02,0],[.37,.19,.165]),.25-x+y*.5,-y),[.36,.05,0],36),cream));
   s.add(mesh(k.extrude(plan(1),.07,.03,4),cream,0,-.035,0,PI/2),mesh(k.extrude(plan(.985),.014,.036,3),red,0,-.045,0,PI/2));for(const[x,y]of[[.17,.175],[.09,.205],[.01,.26]])s.add(mesh(k.cap(.021,.12,10),cream,x,y,0,PI/2,0,0));return s};
  const a=shoe(),b=shoe();a.position.set(.5,-.74,.12);a.rotation.set(0,-.12,.5);b.position.set(-.46,-.9,.1);b.rotation.set(0,.05,-1.0);a.scale.setScalar(1.12);b.scale.setScalar(1.12);g.add(a,b);
  for(const[x,y,z,l]of[[-1.12,.42,0,.5],[-.98,.16,.1,.3],[-.86,.7,-.1,.34]])g.add(mesh(k.cap(.042,l,12),amber,x,y,z,0,0,PI/2));
  return k.bake(g)}},

 // A shield with a vacuum cleaner's mouth: two board-game pawns are being slurped in
 VacuumGuard:{rarity:'rare',build(k){const {mesh,lathe,torus,plastic,matte,C}=k,g=k.group(),R=.82;g.add(round(k,R,C.red,0));
  const p=[];for(let i=0;i<5;i++){const y=.16+i*.058,r=.27+i*.006;p.push([r,y],[r+.045,y+.014],[r+.045,y+.036],[r,y+.05])}
  g.add(mesh(lathe(p,40),plastic(C.charcoal),0,0,0,PI/2),mesh(lathe([[.29,.44],[.34,.47],[.42,.56],[.46,.66],[.4,.66],[.34,.56],[.25,.44],[.12,.3],[0,.24]],48),plastic(C.charcoal),0,0,0,PI/2),mesh(torus(.435,.062,48),plastic(C.yellow),0,0,.665));
  for(let j=0;j<3;j++){const q=[];for(let i=0;i<=8;i++){const t=i/8,a=j/3*TAU+t*3.4,r=.37*(1-t)+.03;q.push([cos(a)*r,sin(a)*r,.62-t*.3])}g.add(mesh(worm(k,q,[0,.06,.055,.035,.012],30,10),k.mat(0xfff1d6,{glow:.35,rough:.4})))}
  const dome=r=>r>.6*R?.15-(r/R-.6)/.3*.08:.19-(r/R-.3)/.3*.04;
  for(let j=0;j<7;j++){const q=[];for(let i=0;i<=8;i++){const t=i/8,a=j/7*TAU+t*1.15,r=.77-t*.5;q.push([cos(a)*r,sin(a)*r,dome(r)-.012])}g.add(mesh(worm(k,q,[.03,.105,.1,.085,.06,.05],26,14),plastic(C.cream)))}
  const pawn=(c,x,y,z,rz,rx,s)=>{const o=k.group(mesh(lathe([[0,0],[.2,0],[.23,.03],[.23,.08],[.19,.12],[.13,.17],[.095,.28],[.085,.36],[.14,.385],[.15,.41],[.13,.435],[0,.44]],32),plastic(c)),mesh(k.ball(.15,24),plastic(c),0,.55,0));o.position.set(x,y,z);o.rotation.set(rx,0,rz);o.scale.setScalar(s);g.add(o)};
  pawn(C.lime,-.86,.72,.72,-2.25,.2,.95);pawn(C.purple,.8,-.74,.78,.82,.15,.95);return k.bake(g)}},

 // The knife that did it, dripping red, crossed over a magazine packed to the brim
 Bloodthirst:{rarity:'rare',build(k){const {mesh,extrude,rbox,plastic,matte,metal,torus,cyl,C,THREE}=k,g=k.group(),m=k.group(),n=k.group(),jam=k.mat(0xc40f1c,{rough:.15,clear:1});
  m.add(mesh(rbox(.62,1.2,.36,.09,5),plastic(C.cream)),mesh(rbox(.74,.17,.46,.07,4),plastic(C.charcoal),0,-.62,0),mesh(rbox(.68,.12,.42,.05,4),plastic(C.amber),0,.52,0));
  for(let i=0;i<4;i++)m.add(mesh(rbox(.3,.17,.06,.03),matte(C.charcoal),-.1,.3-i*.225,.165),mesh(k.cap(.055,.14,14),metal(C.gold),-.1,.3-i*.225,.19,0,0,PI/2));
  [[0,.71,.13],[.02,.9,-.02]].forEach(([x,y,z],i)=>{const b=bullet(k);b.scale.setScalar(.86);b.position.set(x+.44,y-.01,0);b.rotation.z=PI/2;m.add(b)});
  m.position.set(-.36,.02,-.26);m.rotation.set(0,.1,.24);m.scale.setScalar(1.2);g.add(m);
  // knife along -Y, tip down
  n.add(mesh(extrude([[-.17,.02],[.17,.02],[.17,-.62],[.13,-.82],[.02,-1.05],[-.09,-1.16],[-.16,-1.0],[-.2,-.7]],.09,.035,5),k.mat(0xdde6f0,{rough:.25,metal:.5})),mesh(rbox(.05,.55,.15,.02),metal(C.grey),.06,-.3,0));
  const j=new THREE.Shape();for(let i=0;i<=24;i++){const t=i/24;j[i?'lineTo':'moveTo'](-.2+t*.375,-.5-t*.1+.04*sin(t*TAU*1.6+2.4))}j.lineTo(.135,-.83);j.lineTo(.02,-1.06);j.lineTo(-.09,-1.17);j.lineTo(-.165,-1);j.lineTo(-.208,-.7);j.closePath();n.add(mesh(extrude(j,.13,.035,5),jam));
  n.add(mesh(rbox(.6,.13,.26,.06,4),k.mat(C.gold,{rough:.28,metal:.55}),0,.07,0),mesh(k.cap(.135,.42,20),plastic(C.red),0,.4,0));for(let i=0;i<4;i++)n.add(mesh(torus(.135,.028,24),matte(C.charcoal),0,.22+i*.115,0,PI/2+.12));
  n.add(mesh(cyl(.16,.15,.1,24),k.mat(C.gold,{rough:.28,metal:.55}),0,.7,0),mesh(k.ball(.1,18),plastic(C.cream),0,.77,0));
  n.position.set(.3,.14,.28);n.rotation.set(0,-.12,-.84);n.scale.set(1.42,1.25,1.3);g.add(n);
  const d=k.group(mesh(k.lathe([[0,-.24],[.09,-.225],[.17,-.17],[.215,-.08],[.215,.01],[.17,.11],[.1,.22],[.045,.33],[0,.42]],32),jam),mesh(plus(k,.09,.03),plastic(C.yellow),.03,-.005,.21,-.1,.14,0));d.scale.setScalar(1.25);d.position.set(-.86,-1.22,.42);g.add(d);
  return k.bake(g)}},

 // A sunflower with teeth: between its twelve petals stand twelve bullets, ready to go off in every direction
 Sunflower:{rarity:'epic',build(k){const {mesh,plastic,matte,ball,torus,lathe,C,THREE}=k,g=k.group(),h=k.group(),seed=k.mat(0x7a4522,{rough:.6,clear:.2}),dot=k.mat(C.cream,{rough:.4,clear:.4}),pet=k.mat(0xffb01e,{rough:.38,clear:.5}),leaf=k.mat(0x57b947,{rough:.42,clear:.5});
  const Z=r=>.05+.2*Math.sqrt(Math.max(0,1-(r/.52)**2));
  h.add(mesh(lathe([[0,-.12],[.44,-.12],[.5,-.06],[.52,.02],[.5,.09],...[.46,.42,.36,.28,.2,.1,0].map(r=>[r,Z(r)])],64),seed,0,0,0,PI/2));
  for(let i=0;i<70;i++){const r=.4*Math.sqrt((i+.4)/70),a=i*2.39996;h.add(mesh(ball(.02+.013*r/.4,8),dot,cos(a)*r,sin(a)*r,Z(r)+.004))}
  for(let i=0;i<30;i++){const a=i/30*TAU;h.add(mesh(ball(.036,10),k.mat(0x5a3016,{rough:.6,clear:.2}),cos(a)*.462,sin(a)*.462,Z(.462)-.005))}
  // a petal: a folded pillow, lifted at the tip
  const P=k.THREE,N=20,rows=[];for(let i=0;i<=13;i++){const t=i/13,w=.165*Math.sin(PI*Math.min(1,.16+t*.84))**.72*(1-.0*t),y=.4+.6*t,z=.02+.13*Math.sin(t*2.2)-.1*t*t;rows.push(Array.from({length:N},(_,j)=>{const a=-j/N*TAU,x=cos(a)*max(w,.002),b=sin(a)*.045*(1-.5*t)*(i===13?0:1);return new P.Vector3(x,y,z+b+1.3*x*x-.02*Math.exp(-(x*x)/.0012)*(sin(a)>0?1:0))}))}
  const steel=k.mat(0xc9d2de,{rough:.25,metal:.5}),red=plastic(0xf0301c),case_=lathe([[0,0],[.17,0],[.17,.07],[.14,.1],[.14,.13],[.168,.16],[.168,.54],[.146,.6],[.156,.61],[.15,.64],[0,.64]],20),nose=lathe([[.145,.62],[.15,.68],[.136,.79],[.1,.9],[.05,.98],[0,1.01]],20);
  for(let i=0;i<12;i++){const a=i/12*TAU,p=mesh(skin(k,rows),pet);p.rotation.z=a;h.add(p);const b=k.group(mesh(case_,steel),mesh(nose,red)),q=k.group(b);b.scale.set(.74,.7,.74);b.position.set(0,.52,-.07);q.rotation.z=a+TAU/24;h.add(q)}
  h.add(mesh(torus(.56,.07,40),leaf,0,0,-.13));h.position.y=.32;h.rotation.set(-.06,.24,.04);g.add(h);
  g.add(mesh(k.tube([[0,.3,-.2],[.0,-.3,-.2],[-.05,-.9,-.12],[.06,-1.4,-.02]],.075,40),leaf));
  const lf=(x,y,r,s)=>{const R=[];for(let i=0;i<=18;i++){const t=i/18,w=.2*Math.sin(PI*Math.min(1,.05+t*.95))**.8;R.push(Array.from({length:22},(_,j)=>{const a=-j/22*TAU,X=cos(a)*max(w,.002);return new P.Vector3(X,t*.72,.03*sin(a)*(i%18?1:0)+.16*Math.sin(t*PI)+1.1*X*X-.022*Math.exp(-X*X/.0007)*(sin(a)>0?1:0))}))}const m=mesh(skin(k,R),leaf,x,y,-.08);m.rotation.set(.35,0,r);m.scale.setScalar(s);return m};
  g.add(lf(-.02,-1.18,1.12,1),lf(.02,-1.02,-1.05,.86));return k.bake(g)}},
};
