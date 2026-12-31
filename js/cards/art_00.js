// Card pictures, box 0: long magazine, red dot sight, shell full of marbles, piercing bullet, giant duck in a tiny tub, teacup cannon, chain of bombs.
const P=Math.PI,cos=Math.cos,sin=Math.sin;
/** A curved bar: the piece of a flat ring between two radii and two angles. */
const arcShape=(k,r0,r1,a0,a1)=>{const s=new k.THREE.Shape();s.absarc(0,0,r1,a0,a1,false);s.absarc(0,0,r0,a1,a0,true);s.closePath();return s};
/** Fat moulded plus sign. */
const plus=(k,m,x,y,z,s=1,ry=0)=>{const a=.2,b=.07;return k.mesh(k.extrude([[-b,-a],[b,-a],[b,-b],[a,-b],[a,b],[b,b],[b,a],[-b,a],[-b,b],[-a,b],[-a,-b],[-b,-b]],.1,.035,4),m,x,y,z,0,ry,0,s)};
/** Toy cartridge standing on +Y: brass case with a rim, coloured nose. */
const round=(k,r,l,nose)=>k.group(
 k.mesh(k.lathe([[0,-l*.5],[r*1.08,-l*.5],[r*1.14,-l*.47],[r*1.08,-l*.43],[r*.86,-l*.41],[r*.86,-l*.37],[r,-l*.34],[r,l*.12],[r*.9,l*.17],[0,l*.17]],28),k.metal(k.C.gold)),
 k.mesh(k.lathe([[0,l*.1],[r*.86,l*.14],[r*.86,l*.24],[r*.74,l*.36],[r*.5,l*.46],[r*.24,l*.51],[0,l*.525]],28),nose));
/** Screw head facing +Z. */
const screw=(k,x,y,z,r=.045,a=.6)=>[k.mesh(k.lathe([[0,-.02],[r,-.02],[r,.012],[r*.75,.024],[0,.026]],18),k.metal(k.C.steel),x,y,z,P/2),k.mesh(k.rbox(r*1.4,r*.3,.012,.004),k.matte(k.C.charcoal),x,y,z+.024,0,0,a)];

export default {
 // An orange banana magazine full of brass, with a yellow extension clipped on the bottom and a plus.
 BiggerMag:{rarity:'common',build(k){const {C,mesh,plastic,metal,matte,extrude,rbox,group}=k,g=group(),R=1.5,D=P/180,at=(a,r=R)=>[cos(a*D)*r,sin(a*D)*r];
  const body=arcShape(k,R-.27,R+.27,-24*D,13*D),slot=new k.THREE.Path();slot.absarc(0,0,R+.17,-20*D,9*D,false);slot.absarc(0,0,R-.17,9*D,-20*D,true);slot.closePath();body.holes.push(slot);
  g.add(mesh(extrude(body,.3,.035,4),plastic(C.orange)),mesh(extrude(arcShape(k,R-.24,R+.24,-24*D,12*D),.1,0),matte(C.charcoal),0,0,-.08));
  for(let i=0;i<5;i++){const a=6.2-i*5.85,[x,y]=at(a),b=round(k,.07,.37,plastic(C.red));b.position.set(x+.01,y,.1);b.rotation.z=a*D+P/2;g.add(b)}
  g.add(mesh(extrude(arcShape(k,R-.3,R+.3,-41*D,-25*D),.36,.045,4),plastic(C.yellow)));                                   // the extra length
  for(const a of[-29,-33,-37])g.add(mesh(extrude(arcShape(k,R-.2,R+.2,(a-.8)*D,(a+.8)*D),.46,.012,2),plastic(C.amber)));
  g.add(mesh(extrude(arcShape(k,R-.33,R+.33,-26.2*D,-23.4*D),.4,.02,3),metal(C.steel)),mesh(extrude(arcShape(k,R-.36,R+.36,-44.5*D,-41*D),.42,.04,4),plastic(C.charcoal)));
  g.add(mesh(extrude(arcShape(k,R-.29,R+.29,12*D,15*D),.34,.025,3),metal(C.steel)));                                       // feed lips
  for(const s of[-1,1])g.add(mesh(extrude(arcShape(k,R-.16,R+.27,15*D,18.4*D),.03,.02,3),metal(C.steel),0,0,s*.15));
  const [tx,ty]=at(18.6),top=round(k,.115,.66,plastic(C.red));top.position.set(tx-.05,ty,0);top.rotation.z=16*D+P/2;g.add(top);
  g.add(...screw(k,...at(-25,R+.24),.23,.035),...screw(k,...at(-25,R-.24),.23,.035,-.4),plus(k,plastic(C.cream),.68,-.1,.12,1.45,.3));
  const o=k.bake(g);o.rotation.z=.12;return o}},

 // A fat tube sight looking straight at you: the red dot glows in the glass.
 RedDotSight:{rarity:'common',build(k){const {C,mesh,plastic,metal,matte,glow,mat,lathe,torus,rbox,cyl,group,extrude}=k,g=group();
  const tubeM=plastic(C.cream),dark=plastic(C.charcoal);
  g.add(mesh(lathe([[.44,-.62],[.5,-.6],[.52,-.5],[.5,-.4],[.43,-.34],[.43,.1],[.5,.18],[.56,.26],[.58,.4],[.56,.5],[.5,.53],[.46,.5],[.45,.36],[.45,-.5]],56),tubeM,0,.2,0,P/2));
  g.add(mesh(torus(.51,.05,56),dark,0,.2,.52),mesh(torus(.445,.028,56),plastic(C.orange),0,.2,-.2),mesh(torus(.445,.028,56),plastic(C.orange),0,.2,.06));
  // the glass: deep blue dome, a pale sweep of reflection, the dot
  g.add(mesh(lathe([[.46,0],[.3,.045],[.15,.062],[0,.068]],48),mat(0x123a5c,{rough:.12,clear:1}),0,.2,.33,P/2));
  g.add(mesh(extrude(arcShape(k,.36,.415,1.8,2.7),.01,.008,2),mat(0x9fdcff,{rough:.3,glow:.5}),0,.2,.38),mesh(extrude(arcShape(k,.36,.415,2.82,2.97),.01,.008,2),mat(0x9fdcff,{rough:.3,glow:.5}),0,.2,.38));
  g.add(mesh(torus(.235,.024,48),glow(0xff1408,.55),0,.2,.4),mesh(k.ball(.12,28),glow(0xff0c04,.95),0,.2,.4,0,0,0,[1,1,.5]));
  for(let i=0;i<4;i++)g.add(mesh(rbox(.05,.11,.03,.014),glow(0xff1408,.55),cos(i*P/2)*.3,.2+sin(i*P/2)*.3,.395,0,0,i*P/2+P/2));
  const knob=(x,y,rz)=>{const h=group(mesh(cyl(.17,.19,.1,32),dark),mesh(lathe([[0,.05],[.15,.05],[.155,.2],[.13,.235],[0,.24]],32),plastic(C.orange)),mesh(rbox(.2,.02,.04,.008),plastic(C.cream),0,.245,0));
   for(let i=0;i<14;i++)h.add(mesh(rbox(.026,.13,.026,.01),plastic(C.orange),cos(i/14*2*P)*.155,.125,sin(i/14*2*P)*.155));h.position.set(x,y,-.08);h.rotation.z=rz;return h};
  g.add(knob(0,.64,0),knob(.44,.2,-P/2));
  // mount, clamp and rail
  g.add(mesh(rbox(.42,.3,.62,.07),dark,0,-.36,-.04),mesh(rbox(.74,.16,.72,.06),tubeM,0,-.5,-.04),mesh(rbox(.9,.13,1.1,.04),dark,0,-.65,-.02));
  for(let i=0;i<5;i++)g.add(mesh(rbox(.96,.09,.11,.03),dark,0,-.74,-.46+i*.22));
  g.add(...screw(k,-.24,-.5,.33,.055,.5),...screw(k,.24,-.5,.33,.055,-.7),mesh(cyl(.1,.1,.1,6),metal(C.steel),.42,-.5,.1,0,0,P/2),mesh(cyl(.1,.1,.1,6),metal(C.steel),.42,-.5,-.2,0,0,P/2));
  return k.bake(g)}},

 // A red shell has burst open and spills a pocketful of glass marbles: a handful as always, plus three big ones.
 LooseMarbles:{rarity:'rare',build(k){const {C,THREE,mesh,plastic,metal,matte,mat,lathe,cap,ball,rbox,group}=k,g=group(),s=group();
  s.add(mesh(lathe([[0,-.8],[.12,-.8],[.13,-.78],[.13,-.8],[.4,-.8],[.45,-.77],[.45,-.7],[.4,-.67],[.4,-.36],[.415,-.33],[.4,-.3],[.37,-.29],[0,-.29]],48),metal(C.gold)),mesh(lathe([[0,-.815],[.1,-.815],[.12,-.79]],24),metal(0xd98a4a)));
  s.add(mesh(lathe([[.36,-.3],[.375,-.26],[.375,.42],[.39,.46],[.36,.49],[.32,.46],[.31,.1],[0,.1]],48),plastic(C.red)),mesh(lathe([[.31,.42],[.3,.12],[0,.12]],32),matte(0x4a1512)),mesh(lathe([[.38,-.14],[.402,-.13],[.402,0],[.38,.01]],48),plastic(C.cream)));
  for(let i=0;i<20;i++){const a=i/20*2*P;s.add(mesh(cap(.022,.58,8),plastic(C.red),cos(a)*.375,.08,sin(a)*.375))}
  for(let i=0;i<8;i++){const a=(i+.5)/8*2*P,h=group(mesh(rbox(.25,.26,.055,.026,4),plastic(C.red),0,.09,.05,.85));h.position.set(sin(a)*.36,.45,cos(a)*.36);h.rotation.y=a;s.add(h)}
  s.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(.72,-.36,.5).normalize());s.position.set(-.5,.42,-.25);s.scale.setScalar(1.12);g.add(s);
  // a marble: tinted glass, inside it two fat blades crossed and twisted, one in colour and one white
  const blade=(r,t0)=>{const p=[],I=[],n=24,m=20;for(let i=0;i<=n;i++){const v=Math.max(-.999,Math.min(.999,i/n*2-1)),R=r*.86*Math.sqrt(1-v*v),t=t0+v*1.7;for(let j=0;j<m;j++){const a=j/m*2*P,x=cos(a)*R,z=sin(a)*(.04*r+.2*R);p.push(cos(t)*x-sin(t)*z,v*r*.86,sin(t)*x+cos(t)*z);if(i<n){const q=(j+1)%m,A=i*m+j,B=i*m+q;I.push(A,A+m,B,B,A+m,B+m)}}}
   const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(p,3));e.setIndex(I);e.computeVertexNormals();return e};
  const marble=(x,y,z,r,c,rx,rz)=>{const b=group(mesh(blade(r,0),mat(c,{rough:.3,glow:.22})),mesh(blade(r,P/2),mat(0xffffff,{rough:.3,glow:.15}))),gl=mesh(ball(r,32),mat(c,{rough:.03,opacity:.36,clear:1}));b.add(gl);b.position.set(x,y,z);b.rotation.set(rx,.3,rz);g.add(b)};
  marble(.4,-.44,.62,.45,0x8fd61c,.5,.6);marble(1.1,.02,.34,.42,0xff8a14,.3,-.7);marble(1.14,-.86,.7,.42,0xff4f9a,-.4,.9);
  marble(.06,.06,.22,.2,0xff8a14,.2,.4);marble(.34,.24,.12,.2,0xff4f9a,.8,.2);marble(.02,.38,.02,.17,0x8fd61c,.1,1.1);marble(-.3,-.78,.6,.2,0xff8a14,.6,-.4);
  return k.bake(g)}},

 // One gold bullet, two tin targets, two holes.
 PiercingRounds:{rarity:'rare',build(k){const {C,mesh,plastic,metal,matte,glow,lathe,cone,ball,torus,rbox,cyl,group}=k,g=group();
  const disc=z=>{const d=group(mesh(lathe([[.2,-.05],[.6,-.05],[.65,-.02],[.66,.03],[.63,.07],[.58,.08],[.56,.05]],56),plastic(C.red),0,0,0,P/2),mesh(lathe([[.56,.045],[.41,.055]],56),plastic(C.cream),0,0,0,P/2),mesh(lathe([[.41,.055],[.39,.075],[.28,.08],[.27,.055]],56),plastic(C.red),0,0,0,P/2),mesh(lathe([[.27,.055],[.2,.075]],48),plastic(C.cream),0,0,0,P/2));
   for(let i=0;i<9;i++){const a=i/9*2*P+z,h=group(mesh(cone(.085,.24,4),metal(0xdfe5ee),0,.05,.06,.95,0,0,[1,1,.35]));h.position.set(-sin(a)*.22,cos(a)*.22,.05);h.rotation.z=a;d.add(h)}   // tin torn outward
   d.add(mesh(rbox(.12,.3,.08,.03),matte(C.wood),0,-.74,0),mesh(rbox(.46,.1,.3,.04),matte(C.wood),0,-.9,0),...screw(k,0,-.72,.05,.032));d.position.z=z;return d};
  g.add(disc(-.72),disc(.12));
  const b=round(k,.2,1.15,plastic(C.orange));b.rotation.x=P/2;b.position.z=.74;g.add(b,mesh(torus(.203,.02,32),plastic(C.cream),0,0,.66));
  for(const [z,l,r]of[[-.3,.6,.11],[-1.1,.55,.08]])g.add(mesh(k.cap(r,l,14),glow(C.amber,.8),0,0,z,P/2));
  const o=k.bake(g);o.rotation.y=1.12;return group(o)}},

 // A giant rubber duck that insists it still fits its bathtub.
 Giant:{rarity:'rare',build(k){const {C,mesh,plastic,ball,lathe,torus,group}=k,yel=k.mat(0xffb800,{rough:.42,clear:.45}),or=k.mat(0xff6a10,{rough:.3,clear:.8}),teal=k.mat(0x0a9c8c,{rough:.28,clear:.9}),cream=plastic(C.cream),br=k.mat(0xffb42e,{rough:.24,metal:.5,clear:.6}),suds=k.mat(0xffffff,{rough:.5,clear:.4}),blk=k.mat(C.black,{rough:.12,clear:1}),wet=k.mat(0x35c0ff,{rough:.1,clear:1,glow:.12}),g=group(),d=group();
  // one moulded skin over soft blobs: walk out from the middle until the skin is reached
  const len=Math.hypot,oval=(x,y,z,c,r)=>{x-=c[0];y-=c[1];z-=c[2];const a=len(x/r[0],y/r[1],z/r[2]),b=len(x/r[0]**2,y/r[1]**2,z/r[2]**2);return b?a*(a-1)/b:-1},mix=(a,b,q)=>{const h=Math.max(q-Math.abs(a-b),0)/q;return Math.min(a,b)-h*h*q/4};
  const blob=(f,c,n=96)=>{const s=new k.THREE.SphereGeometry(1,n,n*.7|0),p=s.attributes.position,q=s.attributes.normal,e=.002;for(let i=0;i<p.count;i++){const u=p.getX(i),v=p.getY(i),w=p.getZ(i),F=t=>f(c[0]+u*t,c[1]+v*t,c[2]+w*t);let t=.04;while(F(t)<0&&t<4)t+=.04;let a=t-.04,b=t;for(let j=0;j<14;j++){const m=(a+b)/2;F(m)<0?a=m:b=m}const x=c[0]+u*a,y=c[1]+v*a,z=c[2]+w*a;p.setXYZ(i,x,y,z);const X=f(x+e,y,z)-f(x-e,y,z),Y=f(x,y+e,z)-f(x,y-e,z),Z=f(x,y,z+e)-f(x,y,z-e),l=len(X,Y,Z)||1;q.setXYZ(i,X/l,Y/l,Z/l)}return s};
  d.add(mesh(blob((x,y,z)=>mix(mix(oval(x,y,z,[0,0,0],[.66,.52,.82]),oval(x,y,z,[0,.36,-.78],[.2,.2,.26]),.4),oval(x,y,z,[0,.8,.34],[.49,.47,.48]),.16),[0,.34,.06]),yel));
  for(const s of[-1,1]){const w=blob((x,y,z)=>mix(oval(x,y,z,[0,0,0],[.13,.26,.4]),oval(x,y,z,[0,.17,-.36],[.07,.13,.17]),.25),[0,.05,-.1],48);d.add(mesh(w,yel,s*.62,.1,-.12,0,s*-.12,s*-.16));
   d.add(mesh(ball(.092,24),blk,s*.235,.93,.72,-.15,s*.42,0,[.9,1.15,.5]),mesh(ball(.03,12),suds,s*.235+.035,.975,.765))}
  d.add(mesh(blob((x,y,z)=>mix(oval(x,y,z,[0,0,0],[.25,.085,.22]),oval(x,y,z,[0,.05,.16],[.17,.055,.12]),.12),[0,.01,.06],56),or,0,.75,.83),mesh(ball(.17,28),or,0,.675,.8,.18,0,0,[1,.42,.95]));
  // tub: much too small
  const tub=group(mesh(lathe([[0,-.8],[.3,-.8],[.4,-.75],[.47,-.62],[.505,-.45],[.525,-.3],[.5,-.29],[.3,-.4],[0,-.4]],64),teal),mesh(torus(.535,.06,64),cream,0,-.295,0,Math.PI/2));tub.scale.set(1.04,1.08,1.28);tub.position.y=.02;d.add(tub);
  for(const x of[-1,1])for(const z of[-1,1])d.add(mesh(ball(.1,20),br,x*.3,-.8,z*.42,0,0,0,[1,1.15,1]),mesh(ball(.085,18),br,x*.35,-.91,z*.49,0,0,0,[1.25,.7,1.35]));
  for(const [a,r,h] of [[.2,.12,.03],[.45,.09,.1],[.62,.13,-.01],[1.0,.08,.02],[1.75,.1,.02],[2.0,.14,.03],[2.2,.09,.12],[2.45,.11,0],[2.9,.09,.02],[-.3,.1,.02],[3.4,.12,.02]])d.add(mesh(ball(r,20),suds,Math.cos(a)*.6,-.235+h,Math.sin(a)*.73));
  for(const [a,l] of [[1.35,.2],[.82,.12],[2.65,.15]])d.add(mesh(lathe([[0,-.075],[.04,-.068],[.066,-.035],[.07,0],[.055,.045],[.032,.09],[.022,.13+l],[.03,.17+l],[0,.2+l]],24),wet,Math.cos(a)*.565,-.5-l,Math.sin(a)*.7));
  // a tap, to show how small the tub is
  d.add(mesh(k.tube([[.0,-.62,.6],[.0,-.45,.74],[.0,-.22,.82],[.0,-.1,.92],[.0,-.14,1.03],[.0,-.23,1.05]],.052,30),br),mesh(torus(.06,.022,24),br,0,-.235,1.05,Math.PI/2),mesh(k.cyl(.03,.03,.13,16),br,0,-.03,.9),mesh(k.cap(.036,.16,14),k.plastic(C.red),0,.04,.9,0,0,Math.PI/2));
  d.rotation.y=-.42;g.add(d);return k.bake(g)}},

 // Grandmother's best teacup lies on a red gun carriage and rolls on two saucers: it hits hard, and it already has a crack and a chip.
 TeacupCannon:{rarity:'epic',build(k){const {C,THREE,mesh,plastic,metal,matte,mat,lathe,torus,ball,rbox,cyl,tube,extrude,group}=k,g=group(),b=group(),china=mat(0xfdfaf4,{rough:.12,clear:1}),blue=mat(0x2b62d9,{rough:.25,clear:.8}),gold=metal(C.gold),red=plastic(C.red);
  const geo=(p,I)=>{const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(p,3));e.setIndex(I);e.computeVertexNormals();return e};
  // the cup, opening up +Y: outside, over the lip, inside; the lip dips where the chip is missing
  const R=y=>y<-.44?.27:.27+.33*Math.sin(Math.min(1,(y+.44)/.98)**.62*P*.5),CH=-.35,top=a=>{const d=Math.abs(Math.atan2(sin(a-CH),cos(a-CH)));return d<.26?.54-.17*(1-(d/.26)**1.6)-.035*(Math.sin(d*40+a*9)>.2?1:0)*(1-d/.26):.54};
  const N=144,rows=[],y0=-.44,F=(t,a,o)=>{const y=y0+(top(a)-y0)*t;return[R(y)-o,y+(o&&t<.2?.05*(1-t*5):0)]};
  for(let i=0;i<=22;i++)rows.push(a=>F(i/22,a,0));rows.push(a=>{const[r,y]=F(1,a,.022);return[r,y+.016]});for(let i=22;i>=0;i--)rows.push(a=>F(i/22,a,.045));rows.push(()=>[0,-.39]);
  const p=[],I=[];rows.forEach((f,i)=>{for(let j=0;j<N;j++){const a=j/N*2*P,[r,y]=f(a);p.push(sin(a)*r,y,cos(a)*r);if(i<rows.length-1){const q=(j+1)%N;I.push(i*N+j,i*N+q,i*N+N+q,i*N+j,i*N+N+q,i*N+N+j)}}});
  b.add(mesh(geo(p,I),china),mesh(lathe([[0,-.44],[.2,-.44],[.21,-.54],[.25,-.56],[.28,-.54],[.27,-.43]],56),china),mesh(torus(.275,.018,48),gold,0,-.535,0,P/2));
  const lip=[];for(let i=0;i<=80;i++){const a=CH+.27+i/80*(2*P-.54),r=R(.54)-.02;lip.push([sin(a)*r,.553,cos(a)*r])}b.add(mesh(tube(lip,.03,160),gold));
  // painted flowers pressed on the wall, the crack, the handle
  const on=(a,y,h=0)=>{const r=R(y)+h;return[sin(a)*r,y,cos(a)*r]},spot=(a0,y,rx,ry,t,h,m)=>{const q=[...on(a0,y,h)],J=[],n=20;for(const f of[.55,.85,1])for(let j=0;j<n;j++){const u=j/n*2*P,X=cos(u)*rx*f,Y=sin(u)*ry*f,x=cos(t)*X-sin(t)*Y,yy=sin(t)*X+cos(t)*Y;q.push(...on(a0+x/R(y),y+yy,f===1?-.006:h*(f<.6?1:.75)))}
   for(let j=0;j<n;j++){const z=(j+1)%n;J.push(0,1+j,1+z);for(const o of[0,n])J.push(1+o+j,1+o+n+j,1+o+n+z,1+o+j,1+o+n+z,1+o+z)}return mesh(geo(q,J),m)};
  const flower=(a,y,s,r0)=>{for(let i=0;i<5;i++){const t=r0+i/5*2*P,d=.082*s;b.add(spot(a+cos(t)*d/R(y),y+sin(t)*d,.068*s,.05*s,t,.018,blue))}b.add(spot(a,y,.042*s,.042*s,0,.032,plastic(C.yellow)))};
  flower(.34,.1,1.45,.3);flower(-1.0,.16,1.2,.1);flower(.98,.24,.9,.9);flower(-.02,-.24,.75,.5);flower(1.5,.0,1,.2);
  for(const[a,y,t]of[[.72,.05,.6],[.62,-.12,-.4],[.05,-.05,.9],[-.8,-.06,-.6]])b.add(spot(a,y,.07,.026,t,.012,blue));
  const cr=[[-.37,.375],[-.46,.29],[-.42,.27],[-.28,.18],[-.44,.07],[-.33,-.03],[-.48,-.14],[-.42,-.26]];for(const L of[cr,[[-.28,.18],[-.13,.15],[-.06,.05]],[[-.44,.07],[-.6,.06]]])for(let i=0;i<L.length-1;i++)b.add(mesh(tube([on(...L[i],.004),on((L[i][0]+L[i+1][0])/2,(L[i][1]+L[i+1][1])/2,.004),on(...L[i+1],.004)],.013,4),matte(0x3a4258)));
  b.add(mesh(tube([[-.5,.36,0],[-.72,.46,0],[-.95,.38,0],[-1.0,.14,0],[-.86,-.1,0],[-.62,-.2,0],[-.44,-.16,0]],.07,50),china),mesh(ball(.07),china,-.76,.5,0,0,0,.4,[1.5,1,1]),mesh(ball(.36,36),mat(0x2a2e38,{rough:.28,clear:.9}),0,.3,0));
  b.rotation.z=-P/2+.55;b.position.set(.04,.4,0);b.scale.setScalar(1.3);g.add(b);
  const bit=group(mesh(extrude([[-.16,.08],[-.13,-.01],[-.07,-.04],[-.03,-.12],[.05,-.07],[.09,.01],[.16,.08]],.03,.012,2),china),mesh(tube([[-.165,.09,0],[0,.098,0],[.165,.09,0]],.026,12),gold));bit.position.set(.84,-.66,.55);bit.rotation.set(-.35,.3,-.32);bit.scale.setScalar(1.25);g.add(bit);    // the missing chip, gold edge and all
  // carriage and saucers
  const cheek=[[-1.2,-.66],[-.92,-.72],[-.1,-.3],[.44,-.3],[.46,-.02],[.3,.12],[.05,.02],[-.2,.0],[-.42,-.12],[-1.2,-.44]];
  for(const s of[-1,1])g.add(mesh(extrude(cheek,.09,.035,4),red,0,0,s*.42));for(const[x,y]of[[-1.04,-.55],[-.3,-.24],[.3,-.09]])g.add(mesh(ball(.05,16),gold,x,y,.51,0,0,0,[1,1,.6]));g.add(mesh(rbox(.26,.16,.78,.05),red,-1.0,-.56,0),mesh(cyl(.06,.06,1.36),metal(C.steel),.14,-.4,0,P/2));
  for(const s of[-1,1]){const w=group(mesh(lathe([[0,-.03],[.2,-.03],[.24,-.05],[.27,-.02],[.4,.04],[.5,.1],[.51,.125],[.49,.13],[.38,.085],[.26,.035],[.22,.03],[.2,.045],[.18,.03],[0,.03]],64),china,0,0,0,P/2),mesh(torus(.5,.02,64),gold,0,0,.122),mesh(lathe([[.35,.0785],[.36,.086],[.44,.122],[.45,.119]],64),blue,0,0,0,P/2),mesh(ball(.1),gold,0,0,.04,0,0,0,[1,1,.8]));
   for(let i=0;i<8;i++)w.add(mesh(ball(.034,12),blue,cos(i*P/4)*.285,sin(i*P/4)*.285,.05,0,0,i*P/4,[1.5,.8,.4]));if(s<0)w.rotation.y=P;w.scale.setScalar(.86);w.position.set(.14,-.4,s*.62);g.add(w)}
  const o=k.bake(g);o.rotation.y=-.12;return group(o)}},

 // Three toy bombs on one fuse: the first has gone off and the spark is already on its way.
 ChainReaction:{rarity:'epic',build(k){const {C,mesh,plastic,metal,matte,glow,mat,lathe,torus,ball,cyl,tube,extrude,star,rbox,group}=k,g=group();
  const bomb=(x,y,z,r,rz)=>{const b=group(mesh(ball(1,40),plastic(C.teal)),mesh(lathe([[.985,-.13],[1.03,-.11],[1.03,.11],[.985,.13]],56),plastic(C.cream)),mesh(lathe([[.4,.86],[.42,.94],[.4,1.16],[.34,1.22],[.2,1.22],[.18,1.1],[0,1.1]],32),metal(C.gold)),mesh(torus(.42,.05,32),metal(C.gold),0,.95,0,P/2));
   for(let i=0;i<10;i++)b.add(mesh(ball(.07,10),metal(C.gold),sin(i*P/5)*1.02,0,cos(i*P/5)*1.02));b.position.set(x,y,z);b.scale.setScalar(r);b.rotation.set(.12,0,rz);return b};
  g.add(bomb(.3,-.38,.3,.52,.1),bomb(.98,.3,-.25,.4,-.15));
  const B=group();[[.86,.56,11,C.red,0],[.66,.42,11,C.orange,.12],[.44,.27,9,C.yellow,.25]].forEach(([R,r,n,c,z],i)=>B.add(mesh(extrude(star(R,r,n),.09,.05,4),i===2?glow(c,.7):plastic(c),0,0,z,0,0,i*.3)));
  B.add(mesh(ball(.17),glow(C.cream,1),0,0,.34,0,0,0,[1,1,.6]));
  for(const [a,d,s]of[[.75,.98,.1],[2.3,1.02,.12],[3.5,.98,.09],[4.4,.95,.11]])B.add(mesh(extrude([[-1,-.6],[.9,-.7],[.6,.7],[-.5,.8]],.5,.25,3),plastic(C.teal),cos(a)*d,sin(a)*d,.2,.5,.4,a,s));  // bits of the first bomb
  B.position.set(-.72,.2,-.15);B.rotation.y=.35;g.add(B);
  const rope=mat(C.cream,{rough:.85}),f1=[[-.5,.5,.2],[-.2,.88,.3],[.08,.86,.36],[.24,.5,.38],[.25,.2,.36]],f2=[[.27,.2,.36],[.42,.56,.22],[.66,.94,0],[.98,.98,-.2],[1.05,.74,-.24]];
  g.add(mesh(tube(f1,.04,30),rope),mesh(tube(f2,.036,30),rope));
  g.add(mesh(extrude(star(.27,.13,8),.05,.03,3),plastic(C.orange),.1,.88,.36,0,.35,.2),mesh(extrude(star(.17,.08,8),.05,.025,3),glow(C.yellow,.9),.12,.88,.43,0,.35,.5),mesh(ball(.065),glow(C.white,1.2),.14,.88,.5));
  return k.bake(g)}},
};
