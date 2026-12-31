// The doorman of the palace: big, green, red coat, gold braid. He ran into the wall, and the plush ram trophy that hung there has been stuck on his head ever since, with its wooden shield, its nail and a strip of wallpaper. He is not amused.
// He walks. Then he digs his boot in, lowers the horns and charges in a straight line. Step aside and he falls flat on his face: the seam on his back bursts open and every hit counts double until he is up again.
import {Z,G,bus} from '../state.js';import {smooth} from '../../../util.js';
import {lite,soft,taper,joints,stitches,stuffing,at} from './runner.js';
const WOOL=0xf0e2c4,COAT=0xb5363c,GOLD=0xf0b03c,HORN=0xd6a157,FACE=0xc08f6a,NAVY=0x27304a,GREEN=0x9ac46e,DEEP=0x7fa85a,DARK=0x2a1a20,OAK=0x8a5530,PLASTER=0xf3ece0;
/** The numbers of his charge: seconds of warning, m/s, how far past you he runs, seconds on the floor, from/to metres, seconds between two charges. */
export const CHARGE={warn:.95,speed:14.5,past:7,floor:2.8,near:8,far:16,wait:5,open:2};
export default {id:'bouncer',name:'Doorman',hp:6,damage:1.7,tickets:5,speed:[3.2,5.2],height:2.4,radius:.62,reach:2.1,swing:1.15,first:6,looks:1,tough:true,push:.35,
 weight:n=>n>=6&&Z.horde.reduce((s,z)=>s+(z.alive&&z.kind==='bouncer'?1:0),0)<(n<11?1:n<17?2:3)?Math.min(.22,.09+.01*(n-6)):0,
 build(kit){const k=lite(kit),{root,parts,J}=joints(k),m=k.mesh,wool=k.matte(WOOL),coat=k.matte(COAT),gold=k.plastic(GOLD),green=k.matte(GREEN),deep=k.matte(DEEP),dark=k.matte(DARK),white=k.matte(0xf4efe4),oak=k.plastic(OAK),plaster=k.matte(PLASTER);
  const fluff=new k.THREE.SphereGeometry(1,7,5),curl=(r,x,y,z)=>m(fluff,wool,x,y,z,x*3,y*5,0,r);
  // the coat: closed, two rows of buttons, a sash, too tight in the middle
  const T=[[.001,-.1],[.3,-.08],[.44,.06],[.52,.28],[.53,.52],[.5,.76],[.4,.98],[.22,1.1],[.001,1.13]],front=(x,y,o=0)=>{let i=1;while(i<T.length-2&&T[i][1]<y)i++;const A=T[i-1],B=T[i],r=A[0]+(B[0]-A[0])*(y-A[1])/(B[1]-A[1]);return-.86*Math.sqrt(Math.max(.01,r*r-x*x))-o};
  J('body',0,.74,0,[m(soft(k,T,{sz:.86,n:26,seg:15}),coat),m(k.torus(.475,.05,24),gold,0,.1,0,Math.PI/2,0,0,[1,.87,1]),
   m(soft(k,[[.52,.225],[.556,.255],[.562,.34],[.558,.425],[.522,.455]],{sz:.862,n:26,seg:8}),k.matte(NAVY)),m(k.rbox(.2,.17,.05,.03),gold,0,.34,front(0,.34,.045)),m(k.rbox(.12,.095,.05,.02),k.matte(NAVY),0,.34,front(0,.34,.057)),
   m(k.tube([[.02,.2,front(.02,.2,.012)],[.035,.5,front(.035,.5,.016)],[.05,.8,front(.05,.8,.014)],[.06,.98,front(.06,.98,.01)]],.012,10),k.matte(0x7d1f2b)),
   ...[-1,1].flatMap(s=>[.53,.655,.78].map((y,i)=>{const x=.03+s*(.125+.02*i);return m(k.ball(.036,10),gold,x,y,front(x,y,.008),0,0,0,[1,1,.55])})),m(k.ball(.036,10),gold,-.1,.17,front(-.1,.17,.008),0,0,0,[1,1,.55]),
   m(k.tube([[.16,.2,front(.16,.2,.006)],[.165,.15,front(.165,.15,.03)],[.15,.1,-.44]],.006,8),k.matte(WOOL)),m(k.ball(.036,10),gold,.15,.085,-.455,.4,.5,0,[1,1,.55]),                                             // one button hangs on its thread
   // braid from the shoulders, shoulder boards, stiff collar, a bow tie that turned round
   ...[-1,1].flatMap(s=>[m(k.tube([[s*.2,1.03,-.24],[s*.33,.86,front(.33,.86,.012)],[s*.43,.62,front(.43,.62,.012)],[s*.4,.5,front(.4,.5,.012)]],.022,10),gold),m(k.cyl(.17,.19,.06,18),gold,s*.47,1.06,0,0,0,-s*.36),...[-2,-1,0,1,2].map(i=>m(k.cap(.026,.06,6),gold,s*(.65-Math.abs(i)*.02),.96,i*.075,0,0,s*.25))]),
   m(k.cyl(.235,.26,.1,20),k.matte(NAVY),0,1.08,-.02),m(k.torus(.24,.018,20),gold,0,1.13,-.02,Math.PI/2),m(k.ball(.085,10),k.plastic(0x1d2030),-.08,.895,-.405,-.2,0,.42,[1.05,.7,.55]),m(k.ball(.085,10),k.plastic(0x1d2030),.085,.92,-.4,-.2,0,.22,[1.05,.7,.55]),m(k.ball(.04,8),k.plastic(0x1d2030),.002,.905,-.435),
   m(k.extrude(k.star(.085,.05,6),.02,.008,1),gold,-.29,.76,front(.29,.76,.012),0,.55,0),
   // half the wall came along: plaster and a corner of brick on his shoulders
   ...[[-.5,1.15,.02,.09,.3],[-.41,1.13,-.12,.055,1],[-.56,1.1,-.1,.045,2],[.36,1.14,.1,.06,.5],[.5,1.12,-.08,.045,1.4]].map(([x,y,z,r,a])=>m(k.rbox(r*1.6,r,r*1.25,r*.22),plaster,x,y,z,a*.4,a,a*.3)),m(k.rbox(.17,.085,.1,.014),k.matte(0xc9694a),.46,1.16,.03,.2,.6,-.35),m(k.rbox(.172,.03,.102,.01),plaster,.452,1.2,.032,.2,.6,-.35),
   // the seam on his back
   m(k.ball(.1,10),dark,0,.62,.415,0,0,0,[.5,2.9,.4]),...[-2,-1,0,1,2].map(i=>m(k.cap(.017,.13,6),k.matte(WOOL),0,.63+i*.11,.462-Math.abs(i)*.012,0,0,Math.PI/2+(i%2?.3:-.25)))]);
  // what bursts out of that seam when he lies there (hidden inside until then)
  J('seam',0,.6,.16,[m(k.ball(.2,14),k.glow(0xffc23a,1.8),0,0,0,0,0,0,[.85,1.75,.8]),...[[-.17,.2],[.17,.12],[-.18,-.05],[.18,-.14],[-.13,-.28],[.1,.31]].map(([x,y])=>at(stuffing(k,.1,2),x,y,.06)),m(k.ball(.06,8),green,.02,.1,.16),m(k.ball(.045,8),green,-.05,-.1,.15)],'body');
  // his own face: wide, green, fed up. The eyes only just look out under the ram's chin
  const lamp=(s)=>[m(k.torus(.072,.017,16),deep,s*.1,.192,-.226,0,s*.36,0),m(k.ball(.07,14),k.glow(0xffb52e,2.5),s*.1,.192,-.224,0,s*.36,0,[1,.95,.75]),m(k.ball(.023,8),k.matte(0x2a1a10),s*.086,.18,-.281,0,0,0,[1,1,.6]),m(soft(k,[[.082,0],[.076,.034],[.046,.068],[.001,.082]],{n:14,seg:5}),deep,s*.1,.196,-.224,-.3,s*.36,s*.36),m(k.cap(.021,.105,8),k.matte(0x3f5a2c),s*.1,.247,-.286,0,s*.4,Math.PI/2+s*.36)];
  J('head',0,1.05,-.12,[m(soft(k,[[.001,-.06],[.15,-.05],[.235,.03],[.255,.14],[.235,.27],[.17,.37],[.001,.4]],{sz:.92,n:24,seg:14}),green),...lamp(-1),...lamp(1),m(k.ball(.066,12),deep,.004,.115,-.262,0,0,0,[1.15,.85,1]),
   ...[-1,1].flatMap(s=>[m(k.ball(.06,10),green,s*.262,.17,.01,0,0,0,[.55,1.15,.9]),m(k.ball(.034,8),deep,s*.285,.17,-.012,0,0,0,[.5,1.1,.8]),m(k.cap(.012,.05,6),deep,s*.16,.13,-.205,0,s*.5,s*.5)]),m(k.rbox(.085,.036,.012,.005),k.matte(0xf6e8d2),-.19,.075,-.185,0,.75,.5),m(k.rbox(.085,.036,.012,.005),k.matte(0xf6e8d2),-.19,.075,-.186,0,.75,-.9)],'body');                         // two plasters on his cheek
  J('jaw',0,.055,-.06,[m(soft(k,[[.001,-.09],[.13,-.08],[.2,-.02],[.21,.03],[.001,.04]],{sz:.9,n:20,seg:8}),green,0,-.005,-.025),m(k.tube([[-.115,-.005,-.185],[-.06,.028,-.218],[.0,.036,-.226],[.06,.028,-.218],[.115,-.005,-.185]],.014,14),k.matte(0x3a2530)),
   m(k.rbox(.042,.062,.03,.012),k.plastic(0xfff1d6),-.066,.045,-.222,-.1,.2,.06),m(k.rbox(.036,.048,.03,.012),k.plastic(0xfff1d6),.07,.04,-.22,-.1,-.2,-.08)],'head');                                                         // an underbite and a mouth that points down
  // the trophy: shield, plush ram, horns. It wobbles by itself (pose)
  const horn=s=>{const p=[];for(let i=0;i<=16;i++){const t=i/16,a=-.75+t*6.5,c=.29*(1-.62*t),u=.36*t,w=Math.sin(a)*c;p.push([s*(.2+u*.8+w*.7),.24+Math.cos(a)*c-.05*t,.06+w*.6-u*.5])}return k.group(m(taper(k,p,t=>(.145*(1-t*.7))*(1+.13*Math.sin(t*50)),26,8),k.plastic(HORN)),m(k.ball(.043),k.plastic(0xfff1d6),...p[16]))};
  const sh=w=>{const q=new k.THREE.Shape();q.moveTo(0,-.5*w);q.bezierCurveTo(-.2*w,-.4*w,-.37*w,-.22*w,-.37*w,.06*w);q.lineTo(-.4*w,.34*w);q.quadraticCurveTo(-.2*w,.33*w,0,.44*w);q.quadraticCurveTo(.2*w,.33*w,.4*w,.34*w);q.lineTo(.37*w,.06*w);q.bezierCurveTo(.37*w,-.22*w,.2*w,-.4*w,0,-.5*w);return q.getPoints(5).slice(0,-1).map(v=>[v.x,v.y])};
  const paper=[];for(let i=0;i<5;i++){const c=k.matte(i%2?0xf6e8d2:0x4fa7a0),x=(i-2)*.052,o=0;paper.push(m(k.rbox(.054,.34+o,.012,.004),c,x,-.15-o/2,0),m(k.rbox(.054,.14,.012,.004),c,x,-.365-o,.03,-.5),m(k.rbox(.054,.1,.012,.004),c,x,-.43-o,.1,-1.25),m(k.rbox(.054,.07,.012,.004),c,x,-.41-o,.155,-2.3))}
  J('ram',0,.275,-.02,[m(k.extrude(sh(1.02),.05,.018,2),oak,0,.12,.262),m(k.extrude(sh(.86),.03,.012,2),k.plastic(0xa86c3f),0,.12,.228),m(k.cap(.06,.08,10),wool,0,.12,.2,Math.PI/2),
   m(k.ball(.25,16),wool,0,.17,.0,0,0,0,[1,.95,.9]),...[[-.12,.38,-.08],[0,.42,-.1],[.12,.38,-.08],[-.2,.28,.02],[.2,.28,.02],[-.21,.1,-.04],[.21,.1,-.04],[0,.36,.06]].map(([x,y,z],i)=>curl(.095+.015*(i%3),x,y,z)),horn(-1),horn(1),
   // a friendly plush face: felt muzzle, button eyes, a stitched smile
   m(soft(k,[[.001,-.24],[.1,-.23],[.15,-.15],[.155,-.03],[.17,.1],[.001,.18]],{sx:1.05,sz:.74,n:18,seg:10}),k.matte(FACE),0,.12,-.17,Math.PI/2),m(k.ball(.05,10),k.matte(0x6b4334),0,.165,-.405,0,0,0,[1.35,.75,.6]),m(k.tube([[-.085,.09,-.355],[-.045,.062,-.392],[0,.074,-.408],[.045,.062,-.392],[.085,.09,-.355]],.0095,14),k.matte(0x4a2c22)),m(k.cap(.008,.05,6),k.matte(0x4a2c22),0,.11,-.408),
   ...[-1,1].flatMap(s=>[m(k.cyl(.052,.052,.022,16),k.plastic(0x23262e),s*.115,.27,-.222,Math.PI/2-.15,0,-s*.3),m(k.torus(.05,.009,16),k.plastic(0x3c414d),s*.115,.27,-.232,-.15,s*.3,0),...[.785,-.785].map(r=>m(k.cap(.006,.034,5),k.matte(WOOL),s*.117,.27,-.238,0,s*.3,r)),m(k.ball(.07,10),k.matte(FACE),s*.27,.14,-.1,0,s*.4,-s*.5,[1.35,.55,.4])]),
   // the nail it hung on, snapped, with a strip of wallpaper
   m(k.cyl(.017,.017,.15,8),k.metal(0xaab4c2),.17,.43,.36,1.1,0,-.35),m(k.cyl(.045,.045,.02,12),k.metal(0xaab4c2),.195,.462,.43,1.1,0,-.35),at(k.group(paper),.2,.43,.335,.1,.12,.16),
   // his own little hat, squashed on top
   at(k.group(m(k.cyl(.12,.13,.1,18),coat,0,.045,0),m(k.torus(.13,.019,18),gold,0,0,0,Math.PI/2),m(k.torus(.117,.013,18),gold,0,.095,0,Math.PI/2),m(k.ball(.028,8),gold,0,.112,0)),.02,.46,-.03,-.1,0,-.22)],'head');
  // sleeves, green wrists, white gloves; one glove has lost its fingers
  for(const[s,n]of[[-1,'armL'],[1,'armR']])J(n,s*.52,.88,0,[m(k.ball(.19,14),coat),m(soft(k,[[.15,-.44],[.17,-.3],[.185,-.1],[.17,.05]],{n:16,seg:6}),coat),m(k.torus(.155,.035,16),gold,0,-.44,0,Math.PI/2),m(k.cap(.112,.24,12),green,0,-.6,0),...[0,1].map(i=>m(k.ball(.02,8),gold,-s*.02+(i-.5)*.07,-.385,-.165)),
    m(k.ball(.155,14),white,0,-.86,0,0,0,0,[.85,1,1.05]),m(k.torus(.118,.034,14),white,0,-.74,0,Math.PI/2),...[-.095,0,.095].map(z=>m(k.cap(s<0?.056:.036,.1,8),s<0?white:green,-s*.01,-1.0,z,z*-2.4)),m(k.cap(s<0?.05:.034,.08,8),s<0?white:green,-s*.05,-.88,-.16,-.8)],'body');
  // trousers with a gold stripe, big polished boots with a turned-down cuff
  for(const[s,n]of[[-1,'legL'],[1,'legR']])J(n,s*.22,.74,0,[m(soft(k,[[.17,-.46],[.2,-.36],[.235,-.12],[.2,.06],[.001,.08]],{n:16,seg:8}),k.matte(NAVY)),m(k.rbox(.03,.36,.05,.012),gold,s*.215,-.22,0,0,0,s*.09),m(soft(k,[[.15,-.62],[.165,-.5],[.185,-.42],[.17,-.4]],{n:16,seg:5}),k.plastic(0x2b2f3a)),m(k.torus(.172,.026,16),k.plastic(0x8a5a35),0,-.425,0,Math.PI/2),
   m(soft(k,[[.001,-.705],[.15,-.7],[.165,-.64],[.12,-.55],[.001,-.53]],{sz:1.55,n:16,seg:7}),k.plastic(0x2b2f3a),0,0,-.055),m(k.ball(.13,14),k.plastic(0x2b2f3a),0,-.635,-.21,0,0,0,[1.05,.72,1]),m(soft(k,[[.001,-.742],[.158,-.74],[.165,-.72],[.158,-.698],[.001,-.695]],{sz:1.75,n:18,seg:5}),k.plastic(0x8a5a35),0,0,-.075)]);
  return{root,parts}},
 /** Digs, charges with the horns down, lies on his face with the seam open. z.bz says which. */
 pose(P,s,z){const b=z?.bz,L=P.legL.r,R=P.legR.r,B=P.body,H=P.head;if(P.seam)P.seam.p.z=0;if(s.dead>=0||s.rise>=0||s.climb>=0)return;if(P.jaw)P.jaw.r.x=-Math.abs(Math.sin(s.t*2.2+s.seed*9))*.16;const w=s.step||0,q=P.ram;if(q){q.r.z=Math.sin(w*2+.6)*.05+Math.sin(s.t*1.3+s.seed*5)*.03;q.r.x=.02+Math.sin(w*2)*.035}if(!b)return;
  if(b.s==='warn'){const u=smooth(b.t/.3),dig=Math.max(0,Math.sin(b.t*15));B.r.x=-.62*u;B.p.z=.12*u;H.r.x=-.35*u;H.r.z=Math.sin(b.t*38)*.05;R.x=(-.75*dig+.15)*u;L.x=.22*u;P.armL.r.x=P.armR.r.x=-.75*u;P.armL.r.z=-.45*u;P.armR.r.z=.45*u;if(P.jaw)P.jaw.r.x=.04*u;if(q){q.r.x=-.12*u;q.r.z=Math.sin(b.t*38+1)*.06*u}}
  else if(b.s==='charge'){const w=b.d*2.1;B.r.x=-.82;B.p.y=Math.abs(Math.sin(w))*.1;H.r.x=-.25;H.r.z=0;L.x=Math.sin(w)*1.05;R.x=-Math.sin(w)*1.05;P.armL.r.x=-1.15+Math.sin(w)*.3;P.armR.r.x=-1.15-Math.sin(w)*.3;P.armL.r.z=-.5;P.armR.r.z=.5;if(P.jaw)P.jaw.r.x=-.34;if(q){q.r.x=-.1+Math.sin(w*2)*.07;q.r.z=Math.sin(w)*.05}}
  else if(b.s==='floor'){const f=CHARGE.floor*(b.short?.42:1),u=Math.min(smooth(b.t/.28),smooth((f-b.t)/.55)),kick=Math.sin(b.t*11)*.22*u;B.r.x=-1.46*u;B.p.y=P.legL.p.y=P.legR.p.y=-.3*u;B.r.z=Math.sin(b.t*7)*.05*u;L.x=-1.4*u+kick;R.x=-1.4*u-kick;H.r.x=.5*u;P.armL.r.x=2.7*u;P.armR.r.x=2.5*u;P.armL.r.z=-.5*u;P.armR.r.z=.5*u;if(P.seam)P.seam.p.z=.25*u*(1+.06*Math.sin(b.t*18));if(P.jaw)P.jaw.r.x=-.3*u;if(q){const e=Math.exp(-b.t*3.2);q.r.x=-.2*u+Math.sin(b.t*24)*.3*e;q.r.z=.16*u+Math.sin(b.t*19)*.22*e}}},
 born(z){z.bz={s:'walk',t:0,d:0,cd:1.5}},
 think(z,dt,A){const b=z.bz||(z.bz={s:'walk',t:0,d:0,cd:1.5});b.t+=dt;
  if(b.s==='walk'){b.cd-=dt;if(b.cd>0||z.attack>=0||!z.onGround)return false;const t=A.target(z);if(!t)return false;const x=t.pos.x-z.pos.x,q=t.pos.z-z.pos.z,d=Math.hypot(x,q);if(d<CHARGE.near||d>CHARGE.far||!lane(z,x/d,q/d,d)){b.cd=.2;return false}
   to(z,'warn');aim(b,x,q);bus.emit('z:charge',{v:z,state:'warn',a:t})}
  if(b.s==='warn'){const t=A.target(z);if(t&&b.t<CHARGE.warn-.3)aim(b,t.pos.x-z.pos.x,t.pos.z-z.pos.z);A.go(z,dt,0,0,0,0,false);A.face(z,b.x,b.q,dt,9);                                                        // the last .3 s he no longer turns: that is when you step aside
   if(b.t>=CHARGE.warn){to(z,'charge');b.hit=new Set();bus.emit('z:charge',{v:z,state:'go'})}return true}
  if(b.s==='charge'){const x0=z.pos.x,q0=z.pos.z;z.slow=0;A.go(z,dt,b.x,b.q,CHARGE.speed,0,false);A.face(z,b.x,b.q,dt,12);const went=(z.pos.x-x0)*b.x+(z.pos.z-q0)*b.q,w=z.hitWall;b.d+=Math.max(0,went);b.slow=b.t>.3&&went<CHARGE.speed*dt*.3?b.slow+dt:0;
   for(const a of G.actors){if(a===z||!a.alive||a.down||a.out||b.hit.has(a))continue;const x=a.pos.x-z.pos.x,q=a.pos.z-z.pos.z,r=z.radius+a.radius+.3;if(x*x+q*q>r*r||Math.abs(a.pos.y-z.pos.y)>1.4||x*b.x+q*b.q<-.2||a.dash?.t>0)continue;b.hit.add(a);
    if(a.horde){const s=x*-b.q+q*b.x>0?1:-1;a.vx=a.vel.x+=(b.x*.6-b.q*s)*7;a.vz=a.vel.z+=(b.q*.6+b.x*s)*7;a.vel.y=4;a.onGround=false;A.stun(a,.7);continue}                                                        // his own guests fly aside like skittles
    const got=A.hit(z,a,1,{force:true,knock:0,throwBy:11,up:4.5});bus.emit('z:charge',{v:z,state:'hit',a,blocked:!got});return down(z,b,got?'fall':'crash',got)}                                                       // hit you: only a short stumble. Your shield stopped him: the full fall
   if(b.slow>.08||w&&w.x*b.x+w.z*b.q<-.6)return down(z,b,'crash');if(b.d>b.len)return down(z,b,'fall');return true}
  const f=CHARGE.floor*(b.short?.42:1);A.go(z,dt,0,0,0,0,false);z.stats.taken=!b.short&&b.t>.12&&b.t<f-.4?CHARGE.open:1;if(b.t>=f){z.stats.taken=1;z.height=2.4;to(z,'walk');b.cd=CHARGE.wait*(.8+Math.random()*.5)}return true},
 ko(z){if(z.stats)z.stats.taken=1}};
const to=(z,s)=>{const b=z.bz;b.s=s;b.t=b.d=b.slow=0;z.attack=-1};
const aim=(b,x,q)=>{const d=Math.hypot(x,q)||1;b.x=x/d;b.q=q/d;b.len=d+CHARGE.past};
/** Flat on his face, and as low as he looks, so aim lower. crash = into a wall or a shield (bounces back), fall = he missed and slides on. short = he got you, he is up again soon. */
function down(z,b,why,short=false){to(z,'floor');b.short=short;z.height=1.25;const v=why==='crash'?-5:8;z.vx=z.vel.x=b.x*v;z.vz=z.vel.z=b.q*v;z.knocked=.6;bus.emit('slam',{a:z,pos:z.pos.clone()});bus.emit('z:charge',{v:z,state:why,open:!short});return true}
let o=null,p=null;
/** Free way to run? Two shoulders at knee and chest height, and the floor doesn't drop away. */
function lane(z,x,q,d){o||=z.pos.clone();p||=z.pos.clone();const r=z.radius*.85,W=G.world;for(const s of[-r,r])for(const h of[.55,1.5]){o.set(z.pos.x-q*s,z.pos.y+h,z.pos.z+x*s);p.set(o.x+x*(d-.6),o.y,o.z+q*(d-.6));if(!W.los(o,p))return false}
 for(let i=2;i<d;i+=2){const y=W.ground(z.pos.x+x*i,z.pos.y+1,z.pos.z+q*i);if(y===null||y===undefined||Math.abs(y-z.pos.y)>.7)return false}return true}
/** Picture for the viewer: the three freaks in the moments that matter. view.html?kind=obj&file=game/zombies/kinds/bouncer.js&fn=model&night=1 */
export async function model(k){const R=(await import('./runner.js')).default,S=(await import('./gassy.js')).default,g=k.group(),J=()=>({r:new k.THREE.Vector3(),p:new k.THREE.Vector3(),s:1}),q=new k.THREE.Quaternion(),e=new k.THREE.Euler();
 const me=await import('./bouncer.js'),put=(K,x,s,z,yaw=.5)=>{const b=K.build(k,0),P={root:J()};for(const n in b.parts)P[n]=J();K.pose(P,{t:1.3,seed:.3,speed:0,step:1,attack:-1,flinch:0,dead:-1,rise:-1,climb:-1,stun:0,look:0,...s},z);for(const n in b.parts){const o=b.parts[n],j=P[n];o.quaternion.multiply(q.setFromEuler(e.set(j.r.x,j.r.y,j.r.z)));o.position.add(j.p);o.scale.setScalar(j.s)}b.root.position.x=x;b.root.rotation.y=Math.PI-yaw;g.add(b.root)};
 put(R,-4.4,{speed:10,step:.8},{});put(me.default,-2.5,{},{bz:{s:'warn',t:.7,d:0}},.9);put(me.default,.1,{},{bz:{s:'charge',t:.5,d:3.6}},1.1);put(me.default,2.9,{},{bz:{s:'floor',t:1.2,d:0}},1.3);put(S,5,{speed:3,step:1.4},{swell:0});put(S,7.2,{},{swell:.95});return g}
