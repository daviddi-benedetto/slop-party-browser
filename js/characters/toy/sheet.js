// What toys are made of, as plain numbers (no three.js: runs in a worker, in Node and in the page).
// 1. sheetData(): the one texture sheet every toy shares: 16 layers of 256 px (= 1024 x 1024), RGBA, seamless, made once from code (0.2 s: a worker may do it and hand the array to skin.js sheetTex(data)). Fibre layers: RG = slope, B = height, A = its own. Print layers: four masks.
// 2. CLOTH: more rows for FAB in sew.js. Tobias: please spread them in there: `export const FAB={…, ...CLOTH}` (import {CLOTH} from './sheet.js'). printed(FAB.x,'dots') gives the same cloth with a tone-in-tone print.
// 3. pack(level,F): what sew.js build() and face.js sew() gave for one level, made small (40 instead of 84 bytes a corner) and ready to post: feed it to skin.js geometry().
import {B} from './body.js';
/** New finishes in the form of FAB: roughness, fuzz, number of the cloth, depth. */
export const CLOTH={satin:[.34,.25,10,1],felt:[.95,.7,11,1],quilt:[.4,.1,12,1],twill:[.86,.2,3,.9],jersey:[.88,.36,13,1],metal:[.26,0,14,0],gold:[.22,0,14,0],velvet:[.9,1,11,.4]};
export const PRINT={none:0,stripes:1,tartan:2,dots:3,zigzag:4,stars:5,camo:6,hearts:7,flowers:8};
export const printed=(row,name)=>[row[0],row[1],row[2]+1000*(PRINT[name]||0),row[3]];
/** What the material knows. +20 = a lid (moved by uLid), +40 = a brow (moved by uBrow). */
export const K={solid:0,fur:1,skin:2,knit:3,rib:4,denim:5,fleece:6,jersey:7,leather:8,satin:9,felt:10,eye:11,quilt:12,hair:13,canvas:14,wool:15,metal:16,glow:17};
const kindOf=(n,depth)=>n>=100?n-100:n<.5?0:n<1.5?6:n<2.5?4:n<3.5?(depth<.7?14:5):n<4.5?3:n<5.5?(depth>1.2?15:1):n<6.5?8:n<7.5?2:n<8.5?17:n<9.5?13:[9,10,12,7,16][n-10]??0;
const {sin,cos,abs,min,max,sqrt,PI,floor,hypot,exp,pow}=Math,N=256,TAU=PI*2,step=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)},frac=x=>x-floor(x);
export const L={fur:0,knit:1,rib:2,twill:3,fleece:4,jersey:5,leather:6,satin:7,skin:8,printA:9,printB:10,iris:11,hair:12,felt:13,quilt:14,canvas:15};
const rnd=s=>()=>(s=(s*16807)%2147483647)/2147483647;
/** Points on a jittered grid that wraps; f(point, dx, dy) for the nine around x,y (units: cells). */
const cells=(n,seed,m=n)=>{const r=rnd(seed),P=[];for(let i=0;i<n*m;i++)P.push([r(),r(),r(),r()]);return(x,y,f)=>{const X=x*n,Y=y*m,i=floor(X),j=floor(Y);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const p=P[((j+b+m)%m)*n+(i+a+n)%n];f(p,X-i-a-p[0],Y-j-b-p[1])}}};
/** Value noise that wraps, n cells to the tile. */
const noise=(n,seed)=>{const r=rnd(seed),P=[...Array(n*n)].map(r),g=(i,j)=>P[((j%n+n)%n)*n+(i%n+n)%n];return(x,y)=>{const X=x*n,Y=y*n,i=floor(X),j=floor(Y);let a=X-i,b=Y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return(g(i,j)*(1-a)+g(i+1,j)*a)*(1-b)+(g(i,j+1)*(1-a)+g(i+1,j+1)*a)*b}};
/** There and back: for noise that is stretched along y and so does not close at the edge of the tile by itself. */
const fold=v=>abs(v*2-1);
let data;export let ms=0;
export function sheetData(){if(data)return data;const t0=performance.now(),D=new Uint8Array(N*N*4*16),q=v=>max(0,min(255,v*255+.5)),n4=noise(4,3),n8=noise(8,5),n16=noise(16,9),n32=noise(32,11),n64=noise(64,17),fbm=(x,y)=>.5*n8(x,y)+.3*n16(x,y)+.2*n32(x,y);
 const put=(l,k,h,a)=>{const H=new Float32Array(N*N),A=a&&new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){H[y*N+x]=h(x/N,y/N);if(a)A[y*N+x]=a(x/N,y/N)}const o=l*N*N*4;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,j=o+i*4;D[j]=q(.5+k*(H[y*N+(x+1)%N]-H[y*N+(x+N-1)%N]));D[j+1]=q(.5+k*(H[((y+1)%N)*N+x]-H[((y+N-1)%N)*N+x]));D[j+2]=q(H[i]);D[j+3]=q(A?A[i]:.5)}},
  four=(l,...f)=>{const o=l*N*N*4;for(let y=0;y<N;y++)for(let x=0;x<N;x++)for(let c=0;c<4;c++)D[o+(y*N+x)*4+c]=q(f[c](x/N,y/N))};
 // fur: B = how tall the hair is that stands here (every hair a cone), A = tufts: the same idea ten times as big
 {const S=cells(28,21),T=cells(6,33);put(L.fur,.9,(x,y)=>{let m=0;S(x,y,(p,a,b)=>{const d=hypot(a,b*.8)/.78;if(d<1)m=max(m,(.62+.38*p[2])*(1-d*d*.72))});return m},(x,y)=>{let m=0,w=.035*(n16(x,y)-.5);T(x+w,y+w*.6,(p,a,b)=>{const d=hypot(a,b)/.95;if(d<1)m=max(m,(.7+.3*p[2])*(1-d**1.6))});return m})}
 put(L.knit,.9,(x,y)=>{const u=frac(x*8),k=frac(y*10+abs(u-.5)*1.5),e=abs(abs(u-.5)-.25)*4;return sqrt(max(0,1-pow(k*2-1,2)*.92))*sqrt(max(0,1-e*e*.88))*(.94+.06*sin((k*3+u*2)*TAU))},(x,y)=>n64(x,y));
 put(L.rib,.8,(x,y)=>{const u=frac(x*12),e=abs(u-.5)*2,k=frac(y*20+e*.7);return sqrt(max(0,1-e*e*.96))*(.82+.18*sqrt(max(0,1-pow(k*2-1,2))))},(x,y)=>n64(x,y));
 // denim: slanted cords, broken into beads, with slubs (thicker threads) and pale worn threads in A
 put(L.twill,1.1,(x,y)=>{const c=frac((x+y)*24),b=frac((x-y*.5)*24);return .75*sqrt(sin(PI*c))*(.72+.28*sin(PI*b))+.25*n32(x,fold(y)*.25)},(x,y)=>.45*n64(fold(x)*.125,y)+.35*n64(x,fold(y)*.125)+.2*n32(x,y));
 {const C=cells(22,41);put(L.fleece,.8,(x,y)=>{let m=0;const w=.02*n8(x,y);C(x+w,y-w,(p,a,b)=>{const d=hypot(a,b)/.86;if(d<1)m=max(m,(.6+.4*p[2])*sqrt(1-d*d)*(1-.22*(1-d)))});return m},(x,y)=>fbm(x,y))}
 put(L.jersey,.8,(x,y)=>{const u=frac(x*32),k=frac(y*32+abs(u-.5)*.9);return sqrt(sin(PI*u))*(.55+.45*sin(PI*k))},(x,y)=>fbm(x,y));
 {const C=cells(15,51);put(L.leather,.75,(x,y)=>{let a1=9,a2=9;C(x+.012*n16(x,y),y+.012*n16(y,x),(p,a,b)=>{const d=hypot(a,b);if(d<a1){a2=a1;a1=d}else if(d<a2)a2=d});return .25+.65*step(.0,.32,a2-a1)+.1*n64(x,y)},(x,y)=>fbm(x,y))}
 put(L.satin,.35,(x,y)=>.5+.3*sin(y*TAU*64+sin(x*TAU*4))+.2*n32(fold(x)*.125,y),(x,y)=>n4(x,y));
 // skin: B = pores, A = soft blotches, the hand-painted look
 {const C=cells(40,61);put(L.skin,.55,(x,y)=>{let m=.75;C(x,y,(p,a,b)=>{const d=hypot(a,b)/.42;if(d<1)m-=.4*(1-d*d)*p[2]});return m+.22*(n32(x,y)-.5)},(x,y)=>fbm(x,y))}
 four(L.printA,(x,y)=>step(.32,.35,frac(y*4))*step(.68,.65,frac(y*4)),/* tartan */(x,y)=>.5*step(.09,.11,frac(x*2))*step(.42,.4,frac(x*2))+.5*step(.09,.11,frac(y*2))*step(.42,.4,frac(y*2)),(x,y)=>{const X=x*4,Y=y*4,o=floor(Y)&1?.5:0;return 1-step(.26,.3,hypot(frac(X+o)-.5,frac(Y)-.5))},/* zigzag */(x,y)=>{const z=frac(y*3+.22*abs(frac(x*6)*2-1));return step(.3,.34,z)*step(.68,.64,z)});
 {const star=(X,Y,r)=>{const a=Math.atan2(X,-Y),k=abs(frac(a/TAU*5)-.5)*2,R=r*(.5+.5*k*k);return 1-step(R-.03,R+.03,hypot(X,Y))},heart=(X,Y,r)=>{X=abs(X)/r;Y=-Y/r+.35;const d=X*X+pow(Y-.75*sqrt(X),2);return 1-step(.85,1.05,d)},cell=(x,y,n,f)=>{const Y=y*n,o=floor(Y)&1?.5:0;return f(frac(x*n+o)-.5,frac(Y)-.5)};
  four(L.printB,(x,y)=>cell(x,y,2,(X,Y)=>star(X,Y,.4)),(x,y)=>step(.5,.53,.6*n4(x,y)+.4*n8(x,y)),(x,y)=>cell(x,y,2,(X,Y)=>heart(X,Y,.3)),/* flowers */(x,y)=>cell(x,y,2,(X,Y)=>{const a=Math.atan2(Y,X),d=hypot(X,Y),R=.24+.12*abs(sin(a*2.5));return(1-step(R-.02,R+.02,d))*step(.055,.085,d)}))}
 // iris: x = round, y = from the pupil out. B = threads, A = the dark frill at the rim
 put(L.iris,.5,(x,y)=>{const w=.02*sin(y*TAU+x*TAU*3);return .5*n64(x+w,y*.08)+.3*n32(x+w,y*.2)+.2*n16(x,y)},(x,y)=>n32(x,0));
 // hair: strands run along y; every few strands make a lock that lies a little higher
 put(L.hair,.6,(x,y)=>{const w=.012*sin(y*TAU+x*TAU*2);return .5*n64(x+w,fold(y)*.04)+.3*n32(x+w,fold(y)*.06)+.2*pow(abs(sin((x+w)*TAU*4)),.6)},(x,y)=>n16(x,fold(y)*.12));
 {const r=rnd(77),H=new Float32Array(N*N).fill(.35);for(let i=0;i<1500;i++){let x=r()*N,y=r()*N,a=r()*TAU;const b=.4+.6*r(),l=14+r()*22;for(let k=0;k<l;k++){a+=(r()-.5)*.35;x+=cos(a);y+=sin(a);const j=((floor(y)%N+N)%N)*N+(floor(x)%N+N)%N;H[j]=max(H[j],b);H[(j+1)%(N*N)]=max(H[(j+1)%(N*N)],b*.8)}}put(L.felt,.35,(x,y)=>H[(y*N|0)*N+(x*N|0)],(x,y)=>fbm(x,y))}
 put(L.quilt,.8,(x,y)=>{const a=abs(sin((x+y)*TAU*2)),b=abs(sin((x-y)*TAU*2));return pow(a*b,.35)},(x,y)=>n8(x,y));
 // canvas: over, under
 put(L.canvas,.8,(x,y)=>{const X=x*28,Y=y*28,o=(floor(X)+floor(Y))&1,u=sin(PI*frac(X)),v=sin(PI*frac(Y));return o?.35+.6*sqrt(u)*(.6+.4*v):.25+.6*sqrt(v)*(.6+.4*u)},(x,y)=>.5*n64(fold(x)*.125,y)+.5*n64(x,fold(y)*.125));
 ms=performance.now()-t0;return data=D}

/** One level made small. l = arrays of sew.js (after face.js sew()), F = what face.js sew() gave (may be missing), li = level. */
export function pack(l,F,li=0){const n=l.position.length/3,P=l.position,N=l.normal,C=l.color,S=l.aSurf,W=l.skinWeight,sI=l.skinIndex,nr=new Int8Array(n*4),ti=new Uint8Array(n*4),su=new Uint8Array(n*4),sw=new Uint8Array(n*4),q=v=>v<0?0:v>1?255:v*255+.5|0,R=F?.skull,H=B.head,uv=l.uv;
 for(let i=0;i<n;i++){const a=i*3,b=i*4,x=P[a],y=P[a+1],z=P[a+2],X=abs(x);const pr=floor(S[b+2]/1000),k=S[b+2]===199?floor(C[b+2]/10+.01):kindOf(S[b+2]-pr*1000,S[b+3]),bone=sI[b];let ao=C[b+3],w=min(1,S[b+3]*.5),col=C,o=b;
  // eyes, lids and brows of face.js bring (u, v, number of their colour)
  if(k>19||k===K.eye){uv[i*2]=C[b];uv[i*2+1]=C[b+1];col=F?.cols[Math.round(C[b+2])%10]||[.5,.5,.5];o=0;ao=1}
  for(let j=0;j<3;j++){nr[b+j]=max(-127,min(127,Math.round(N[a+j]*127)));ti[b+j]=q(sqrt(max(0,col[o+j])))}ti[b+3]=q(ao);
  if(k===K.fur){ // how long the hair stands: 1 = 26 mm. Short on ears, paws and round eyes and mouth, none where cloth lies on it and under the feet
   w=bone===B.tail||bone===B.tail2?.8:bone===H?.42:bone===B.earL||bone===B.earR?.3:.34;w*=step(.3,.8,ao);if(N[a+1]<-.35&&y<.09)w=0;
   if(F&&bone===H&&z<.05){const e=hypot((X-F.ex)/F.r,(y-F.ey)/(F.r*1.1));w*=step(1.05,1.6,e);const m=hypot((x-F.mx)/F.mw,(y-F.my)/F.mw);w*=mix2(.25,1,step(.7,1.7,m));if(F.nose)w*=step(.03,.07,hypot(x-F.nose[0],y-F.nose[1],(z-F.nose[2])*.6));if(R&&y>R.c[1]+R.r[1]*.86)w*=.7}}
  else if(k===K.wool)w=.36*step(.3,.8,ao);
  else if(k===K.skin){ // what is thin glows when the sun stands behind it: ears, nose tip, fingers
   w=0;if(R&&bone===H){w=step(.92,1.12,X/R.r[0])*step(R.c[1]+R.r[1]*.55,R.c[1]+R.r[1]*.2,y);if(F.nose)w=max(w,.3*step(.045,.012,hypot(x-F.nose[0],y-F.nose[1],z-F.nose[2])))}else if(bone===B.handL||bone===B.handR)w=.8*step(.5,.61,X)}
  su[b]=k;su[b+1]=q(S[b]);su[b+2]=k?pr*16:q(S[b+1]);su[b+3]=q(w);let s=0,big=0;for(let j=0;j<4;j++){sw[b+j]=q(W[b+j]);s+=sw[b+j];if(sw[b+j]>sw[b+big])big=j}sw[b+big]+=255-s}
 const ix=l.index,fur=[];if(li<2)for(let i=0;i<ix.length;i+=3)if((su[ix[i]*4]===K.fur||su[ix[i]*4]===K.wool)&&max(su[ix[i]*4+3],su[ix[i+1]*4+3],su[ix[i+2]*4+3])>14)fur.push(ix[i],ix[i+1],ix[i+2]);
 return{position:P,normal:nr,aTint:ti,aSurf:su,uv:l.uv,skinIndex:sI,skinWeight:sw,index:ix,fur:new ix.constructor(fur),tris:ix.length/3,verts:n}}
const mix2=(a,b,t)=>a+(b-a)*t;
/** Dev only: one channel of the sixteen layers as a canvas, the way they lie in memory. */
export function sheetPicture(ch=2){const D=sheetData(),c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');for(let l=0;l<16;l++){const m=g.createImageData(N,N);for(let i=0;i<N*N;i++){const j=(l*N*N+i)*4;for(let k=0;k<3;k++)m.data[i*4+k]=l===9||l===10?D[j+k]:D[j+ch];m.data[i*4+3]=255}g.putImageData(m,(l&3)*N,(l>>2)*N)}return c}
