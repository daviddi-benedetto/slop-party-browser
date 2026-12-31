// LAB B. The one texture sheet every toy shares: 16 layers of 256 px (= 1024 x 1024), RGBA, seamless, made once from code. A layered texture, not an atlas: each layer repeats and has its own small versions, nothing bleeds.
// Fibre layers: RG = slope, B = height, A = something of its own (see each). Print layers: four masks, one per channel.
import * as THREE from 'three';
const {sin,cos,abs,min,max,sqrt,PI,floor,hypot,exp,pow}=Math,N=256,TAU=PI*2,step=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)},frac=x=>x-floor(x);
export const L={fur:0,knit:1,rib:2,twill:3,fleece:4,jersey:5,leather:6,satin:7,skin:8,printA:9,printB:10,iris:11,noise:12,felt:13,quilt:14,braid:15};
const rnd=s=>()=>(s=(s*16807)%2147483647)/2147483647;
/** Points on a jittered grid that wraps; f(point, dx, dy) for the nine around x,y (units: cells). */
const cells=(n,seed,m=n)=>{const r=rnd(seed),P=[];for(let i=0;i<n*m;i++)P.push([r(),r(),r(),r()]);return(x,y,f)=>{const X=x*n,Y=y*m,i=floor(X),j=floor(Y);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const p=P[((j+b+m)%m)*n+(i+a+n)%n];f(p,X-i-a-p[0],Y-j-b-p[1])}}};
/** Value noise that wraps, n cells to the tile. */
const noise=(n,seed)=>{const r=rnd(seed),P=[...Array(n*n)].map(r),g=(i,j)=>P[((j%n+n)%n)*n+(i%n+n)%n];return(x,y)=>{const X=x*n,Y=y*n,i=floor(X),j=floor(Y);let a=X-i,b=Y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return(g(i,j)*(1-a)+g(i+1,j)*a)*(1-b)+(g(i,j+1)*(1-a)+g(i+1,j+1)*a)*b}};
let tex;export let ms=0;
export function sheetTex(){if(tex)return tex;const t0=performance.now(),D=new Uint8Array(N*N*4*16),q=v=>max(0,min(255,v*255+.5)),n4=noise(4,3),n8=noise(8,5),n16=noise(16,9),n32=noise(32,11),n64=noise(64,17),fbm=(x,y)=>.5*n8(x,y)+.3*n16(x,y)+.2*n32(x,y);
 const put=(l,k,h,a)=>{const H=new Float32Array(N*N),A=a&&new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){H[y*N+x]=h(x/N,y/N);if(a)A[y*N+x]=a(x/N,y/N)}const o=l*N*N*4;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,j=o+i*4;D[j]=q(.5+k*(H[y*N+(x+1)%N]-H[y*N+(x+N-1)%N]));D[j+1]=q(.5+k*(H[((y+1)%N)*N+x]-H[((y+N-1)%N)*N+x]));D[j+2]=q(H[i]);D[j+3]=q(A?A[i]:.5)}},
  four=(l,...f)=>{const o=l*N*N*4;for(let y=0;y<N;y++)for(let x=0;x<N;x++)for(let c=0;c<4;c++)D[o+(y*N+x)*4+c]=q(f[c](x/N,y/N))};
 // fur: B = how tall the hair is that stands here (every hair a cone), A = tufts: the same idea ten times as big
 {const S=cells(28,21),T=cells(6,33);put(L.fur,.9,(x,y)=>{let m=0;S(x,y,(p,a,b)=>{const d=hypot(a,b*.8)/.78;if(d<1)m=max(m,(.62+.38*p[2])*(1-d*d*.72))});return m},(x,y)=>{let m=0,w=.035*(n16(x,y)-.5);T(x+w,y+w*.6,(p,a,b)=>{const d=hypot(a,b)/.95;if(d<1)m=max(m,(.7+.3*p[2])*(1-d**1.6))});return m})}
 put(L.knit,.9,(x,y)=>{const u=frac(x*8),k=frac(y*10+abs(u-.5)*1.5),e=abs(abs(u-.5)-.25)*4;return sqrt(max(0,1-pow(k*2-1,2)*.92))*sqrt(max(0,1-e*e*.88))*(.94+.06*sin((k*3+u*2)*TAU))},(x,y)=>n64(x,y));
 put(L.rib,.8,(x,y)=>{const u=frac(x*12),e=abs(u-.5)*2,k=frac(y*20+e*.7);return sqrt(max(0,1-e*e*.96))*(.82+.18*sqrt(max(0,1-pow(k*2-1,2))))},(x,y)=>n64(x,y));
 // denim: slanted cords, broken into beads, with slubs (thicker threads) and pale worn threads in A
 put(L.twill,1.1,(x,y)=>{const c=frac((x+y)*24),b=frac((x-y*.5)*24);return .75*sqrt(sin(PI*c))*(.72+.28*sin(PI*b))+.25*n32(x,y*.5)},(x,y)=>.45*n64(x*.25,y)+.35*n64(x,y*.25)+.2*n32(x,y));
 {const C=cells(22,41);put(L.fleece,.8,(x,y)=>{let m=0;const w=.02*n8(x,y);C(x+w,y-w,(p,a,b)=>{const d=hypot(a,b)/.86;if(d<1)m=max(m,(.6+.4*p[2])*sqrt(1-d*d)*(1-.22*(1-d)))});return m},(x,y)=>fbm(x,y))}
 put(L.jersey,.8,(x,y)=>{const u=frac(x*32),k=frac(y*32+abs(u-.5)*.9);return sqrt(sin(PI*u))*(.55+.45*sin(PI*k))},(x,y)=>fbm(x,y));
 {const C=cells(15,51);put(L.leather,.75,(x,y)=>{let a1=9,a2=9;C(x+.012*n16(x,y),y+.012*n16(y,x),(p,a,b)=>{const d=hypot(a,b);if(d<a1){a2=a1;a1=d}else if(d<a2)a2=d});return .25+.65*step(.0,.32,a2-a1)+.1*n64(x,y)},(x,y)=>fbm(x,y))}
 put(L.satin,.35,(x,y)=>.5+.3*sin(y*TAU*64+sin(x*TAU*4))+.2*n32(x*.25,y),(x,y)=>n4(x,y));
 // skin: B = pores and tiny wrinkles, A = freckles
 {const C=cells(40,61),F=cells(9,71);put(L.skin,.55,(x,y)=>{let m=.75;C(x,y,(p,a,b)=>{const d=hypot(a,b)/.42;if(d<1)m-=.4*(1-d*d)*p[2]});return m+.22*(n32(x,y)-.5)},(x,y)=>{let m=0;F(x,y,(p,a,b)=>{const r=.12+.17*p[2],d=hypot(a,b*1.12)/r;if(p[3]>.25)m=max(m,(1-step(.55,1,d))*(.55+.45*p[3]))});return m})}
 four(L.printA,(x,y)=>step(.32,.35,frac(y*4))*step(.68,.65,frac(y*4)),/* tartan */(x,y)=>.5*step(.09,.11,frac(x*2))*step(.42,.4,frac(x*2))+.5*step(.09,.11,frac(y*2))*step(.42,.4,frac(y*2)),(x,y)=>{const X=x*4,Y=y*4,o=floor(Y)&1?.5:0;return 1-step(.26,.3,hypot(frac(X+o)-.5,frac(Y)-.5))},/* zigzag */(x,y)=>{const z=frac(y*3+.22*abs(frac(x*6)*2-1));return step(.3,.34,z)*step(.68,.64,z)});
 {const star=(X,Y,r)=>{const a=Math.atan2(X,-Y),k=abs(frac(a/TAU*5)-.5)*2,R=r*(.5+.5*k*k);return 1-step(R-.03,R+.03,hypot(X,Y))},heart=(X,Y,r)=>{X=abs(X)/r;Y=-Y/r+.35;const d=X*X+pow(Y-.75*sqrt(X),2);return 1-step(.85,1.05,d)},cell=(x,y,n,f)=>{const Y=y*n,o=floor(Y)&1?.5:0;return f(frac(x*n+o)-.5,frac(Y)-.5)};
  four(L.printB,(x,y)=>cell(x,y,2,(X,Y)=>star(X,Y,.4)),(x,y)=>step(.5,.53,.6*n4(x,y)+.4*n8(x,y)),(x,y)=>cell(x,y,2,(X,Y)=>heart(X,Y,.3)),/* flowers */(x,y)=>cell(x,y,2,(X,Y)=>{const a=Math.atan2(Y,X),d=hypot(X,Y),R=.24+.12*abs(sin(a*2.5));return(1-step(R-.02,R+.02,d))*step(.055,.085,d)}))}
 // iris: x = round, y = from the pupil out. B = threads, A = the dark frill at the rim
 put(L.iris,.5,(x,y)=>{const w=.02*sin(y*TAU+x*TAU*3);return .5*n64(x+w,y*.08)+.3*n32(x+w,y*.2)+.2*n16(x,y)},(x,y)=>n32(x,0));
 four(L.noise,n4,n8,n16,n32);
 {const r=rnd(77),H=new Float32Array(N*N).fill(.35);for(let i=0;i<1500;i++){let x=r()*N,y=r()*N,a=r()*TAU;const b=.4+.6*r(),l=14+r()*22;for(let k=0;k<l;k++){a+=(r()-.5)*.35;x+=cos(a);y+=sin(a);const j=((floor(y)%N+N)%N)*N+(floor(x)%N+N)%N;H[j]=max(H[j],b);H[(j+1)%(N*N)]=max(H[(j+1)%(N*N)],b*.8)}}put(L.felt,.35,(x,y)=>H[(y*N|0)*N+(x*N|0)],(x,y)=>fbm(x,y))}
 put(L.quilt,.8,(x,y)=>{const a=abs(sin((x+y)*TAU*2)),b=abs(sin((x-y)*TAU*2));return pow(a*b,.35)},(x,y)=>n8(x,y));
 put(L.braid,.9,(x,y)=>{const u=frac(x*4),s=u<.5?1:-1,k=frac(y*6+s*u*1.4);return sqrt(max(0,1-pow(k*2-1,2)))*sqrt(sin(PI*frac(u*2)))},(x,y)=>n64(x,y));
 tex=new THREE.DataArrayTexture(D,N,N,16);tex.format=THREE.RGBAFormat;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;ms=performance.now()-t0;return tex}
/** Dev only: the sixteen layers as one picture (canvas), the way they lie in memory. */
export function sheetPicture(ch=2){const D=sheetTex().image.data,c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');for(let l=0;l<16;l++){const m=g.createImageData(N,N);for(let i=0;i<N*N;i++){const j=(l*N*N+i)*4;for(let k=0;k<3;k++)m.data[i*4+k]=l===9||l===10?D[j+k]:D[j+ch];m.data[i*4+3]=255}g.putImageData(m,(l&3)*N,(l>>2)*N)}return c}
