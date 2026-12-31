// Zombies: the strip along the top that shows where they all are. The middle is straight ahead, its ends are your sides; whoever is behind you waits dim at the end where you would turn, with a small tail.
// Nearer = bigger and brighter. A small arrow beside a head = one floor up or down. Every kind has its own head, a friend on the floor is a red heart; a green drop or a present is a place worth the walk (Z.marks). One small canvas per person, all pictures cut from one sheet that is painted once.
import {G} from '../game/state.js';import {Z} from '../game/zombies/state.js';
const INK='#2e333d',CREAM='#fff1d6',S=96,PI=Math.PI,SIDE=112*PI/180,REACH=.84,MAX=96,FLOOR=2.2,{hypot,atan2,min,max,abs,sin}=Math;
const HEADS=['guest','runner','gassy','bouncer','leftover','pinata','boss','heart','slop','present'];
let sheet=null;
/** The sheet: one square of S for each head, drawn around its middle in a space of 64. */
function paint(){const c=document.createElement('canvas');c.width=S*HEADS.length;c.height=S;const g=c.getContext('2d');g.lineJoin=g.lineCap='round';
 const P=(d,fill,w=5,line=INK)=>{const p=new Path2D(d);if(w){g.lineWidth=w;g.strokeStyle=line;g.stroke(p)}if(fill){g.fillStyle=fill;g.fill(p)}};
 const eyes=(y=30,x=8,s=1)=>{for(const q of[-1,1])P(`M${32+q*(x+7*s)} ${y-4*s}L${32+q*(x-4*s)} ${y+1*s}L${32+q*(x-2*s)} ${y+7*s}L${32+q*(x+5*s)} ${y+5*s}Z`,INK,0)};
 const skull='M32 9C46 9 53 18 53 30C53 38 50 43 46 46L45 56H19L18 46C14 43 11 38 11 30C11 18 18 9 32 9Z',teeth='M23 49h18v4H23z';
 const D={guest(){P(skull,'#a6e23c');eyes();P(teeth,INK,0)},
  runner(){P('M12 24L8 6L22 12L30 1L37 12L52 4L52 24Z','#ff8a3a');P('M32 14C43 14 48 21 48 31C48 38 46 43 43 46L42 56H22L21 46C18 43 16 38 16 31C16 21 21 14 32 14Z','#a6e23c');eyes(32,7,.9);P('M25 49h14v4H25z',INK,0)},
  gassy(){P('M32 2L40 18H24Z','#b07ad6');P('M32 15A22 22 0 1 1 31.900 15Z','#d8f25a');eyes(34,8,.9);P('M27 48a5 4 0 1 0 10 0a5 4 0 1 0 -10 0Z',INK,0)},
  bouncer(){P('M12 28C2 26 1 12 9 7C9 14 12 16 18 16ZM52 28C62 26 63 12 55 7C55 14 52 16 46 16Z','#ffc65a');P('M14 12H50V48L46 57H18L14 48Z','#8ccf3a');eyes(30,9,1.05);P('M20 48h24v4H20z',INK,0)},
  leftover(){P('M32 17C46 17 54 27 54 40V47H10V40C10 27 18 17 32 17Z','#a6e23c');eyes(35,9,.95);P('M8 51h48','',5,'#c79bff')},
  pinata(){P('M17 24L14 3L29 14ZM47 24L50 3L35 14Z','#ff86b8');P('M32 12C44 12 49 20 49 30C49 40 44 44 43 50C42 57 38 60 32 60C26 60 22 57 21 50C20 44 15 40 15 30C15 20 20 12 32 12Z','#ff86b8');P('M17 36H47L45 43H19Z','#59d8cf',0);eyes(28,8,.9)},
  boss(){P('M32 20C48 20 56 28 56 40C56 53 47 60 32 60C17 60 8 53 8 40C8 28 16 20 32 20Z','#a6e23c');P('M9 27L7 5L20 15L32 2L44 15L57 5L55 27Z','#ffcf4a');eyes(40,10,1.15);P('M21 52h22v4H21z',INK,0)},
  heart(){P('M32 56C14 44 7 34 7 24C7 14 14 8 21 8C26 8 30 11 32 15C34 11 38 8 43 8C50 8 57 14 57 24C57 34 50 44 32 56Z','#ff5a45',11,INK);P('M32 56C14 44 7 34 7 24C7 14 14 8 21 8C26 8 30 11 32 15C34 11 38 8 43 8C50 8 57 14 57 24C57 34 50 44 32 56Z','#ff5a45',5,CREAM)},
  slop(){const d='M32 5C38 17 53 27 53 40C53 52 44 60 32 60C20 60 11 52 11 40C11 27 26 17 32 5Z';P(d,'#7ddc1f',11);P(d,'#7ddc1f',5,CREAM);P('M20 40C20 34 23 29 27 25','',5,'#dcff9a')},
  present(){const d='M9 25H55V58H9Z';P(d,'#e5483b',11);P(d,'#e5483b',5,CREAM);P('M28 25h8v33h-8zM9 36h46v7H9z','#ffcf4a',0);P('M32 24C20 24 14 17 18 11C23 5 31 14 32 24C33 14 41 5 46 11C50 17 44 24 32 24Z','#ffcf4a',5)}};
 HEADS.forEach((n,i)=>{g.save();g.translate(i*S+S*.08,S*.08);g.scale(S*.84/64,S*.84/64);D[n]();g.restore()});return c}
const N={x:new Float32Array(MAX),d:new Float32Array(MAX),k:new Uint8Array(MAX),f:new Int8Array(MAX),b:new Uint8Array(MAX)},order=new Uint8Array(MAX);
/** For one person: returns draw(a,P). a = whose picture it is, P = real pixels for one design pixel. Every second picture is enough from three people on. */
export function strip(cv,seat){sheet||=paint();const g=cv.getContext('2d'),side=new WeakMap();let W=0,H=0,key='',odd=0;
 return(a,P)=>{const n=G.seats.length;if(n>2&&((odd^=1)))return;const q=devicePixelRatio||1,k0=P+'|'+innerWidth+'|'+innerHeight+'|'+n+'|'+q;
  if(k0!==key){const w=cv.clientWidth,h=cv.clientHeight;if(!w)return;key=k0;const r=min(2,q);cv.width=W=Math.round(w*r);cv.height=H=Math.round(h*r)}
  const e=seat.camera.matrixWorld.elements,fx=-e[8],fz=-e[10],l=hypot(fx,fz)||1,ax=fx/l,az=fz/l,cx=e[12],cz=e[14],y0=a.pos.y,half=W/2,R=half*REACH;let m=0;
  /* one thing to show: where, how near, which head */
  const put=(o,kind)=>{if(m>=MAX)return;const dx=o.pos.x-cx,dz=o.pos.z-cz,s=-dx*az+dz*ax,f=dx*ax+dz*az;let t=atan2(s,f);const u=abs(t);if(u<2.9){const v=t<0?-1:1;if(side.get(o)!==v)side.set(o,v)}else t=u*(side.get(o)||1);      // right behind you nobody jumps from one end to the other
   const back=u>SIDE,x=back?R+(half*.9-R)*(u-SIDE)/(PI-SIDE):R*u/SIDE,dy=o.pos.y-y0;N.x[m]=half+(t<0?-x:x);N.d[m]=hypot(dx,dz,dy);N.k[m]=kind;N.f[m]=dy>FLOOR?1:dy<-FLOOR?-1:0;N.b[m]=back?1:0;let i=m;while(i>0&&(kind>6?0:N.k[order[i-1]]>6||N.d[order[i-1]]<N.d[m])){order[i]=order[i-1];i--}order[i]=m;m++};
  for(const z of Z.horde)if(z.alive)put(z,z.boss?6:max(0,HEADS.indexOf(z.kind)));for(const b of G.actors)if(b!==a&&b.down&&b.alive&&b.side==='sofa')put(b,7);for(const q of Z.marks)put(q,q.head==='present'?9:8);
  g.clearRect(0,0,W,H);const turn=atan2(-ax,-az),st=PI/12;g.fillStyle=CREAM;                                                                  // small marks that slide along: you see how far you turned
  for(let i=Math.ceil((turn-SIDE)/st);i*st<turn+SIDE;i++){const x=half-(i*st-turn)/SIDE*R,big=((i%6)+6)%6===0;g.globalAlpha=(big?.6:.32)*(1-(abs(x-half)/R)**2*.7);g.fillRect(x-H*.02,H*(big?.74:.82),max(1,H*.04),H*(big?.26:.18))}
  g.globalAlpha=.95;g.beginPath();g.moveTo(half,H*.80);g.lineTo(half-H*.13,H);g.lineTo(half+H*.13,H);g.fill();
  const last=Z.phase==='fight'&&Z.left<=3,beat=.5+.5*sin(G.time*7);
  for(let i=0;i<m;i++){const j=order[i],kind=N.k[j],near=max(0,1-N.d[j]/32),s=H*(kind>7?.74+.05*beat:kind===7?.8+.08*beat:kind===6?.96:.5+.4*near*near),x=N.x[j],y=H*.42;g.globalAlpha=kind>5?1:(.55+.45*min(1,near*1.6))*(N.b[j]?.72:1);
   if(last&&kind<7){g.strokeStyle='#ff5a45';g.lineWidth=H*.06;g.beginPath();g.arc(x,y,min(H*.38,s*(.56+.07*beat)),0,PI*2);g.stroke()}
   g.drawImage(sheet,kind*S,0,S,S,x-s/2,y-s/2,s,s);
   if(N.b[j]){const q=x<half?-1:1,t=x+q*s*.62;g.fillStyle=CREAM;g.beginPath();g.moveTo(t+q*H*.13,y);g.lineTo(t,y-H*.12);g.lineTo(t,y+H*.12);g.fill()}
   if(N.f[j]){const q=N.f[j],t=x+s*.52,v=y-q*s*.16;g.fillStyle=CREAM;g.strokeStyle=INK;g.lineWidth=H*.06;g.beginPath();g.moveTo(t,v-q*H*.17);g.lineTo(t-H*.13,v+q*H*.1);g.lineTo(t+H*.13,v+q*H*.1);g.closePath();g.stroke();g.fill()}}
  g.globalAlpha=1}}
