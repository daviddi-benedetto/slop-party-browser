// BAKED LIGHT. What the sun, the sky and the map's own lamps do to an arena by way of its walls is worked out here, once, with real rays, and kept in js/light/<Map>.bin: a box of spots every half metre, each with
//   how much open sky it sees, how much light comes back from the things around it (two bounces), and from which side most of it comes. js/fx/book.js reads it in the game. Only for the day; only things that never move.
// node tools/light/bake.mjs Suburb [Castle ...]      (test server on 8123 must run; after every change to a map's walls, colours, lamps or sky)
import fs from 'fs';import os from 'os';import zlib from 'zlib';import {Worker} from 'worker_threads';import {createRequire} from 'module';import {fileURLToPath} from 'url';
const {chromium}=createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright'),HERE=fileURLToPath(new URL('.',import.meta.url)),ROOT=HERE+'../../',t0=Date.now(),say=(...a)=>console.log(((Date.now()-t0)/1e3).toFixed(0)+'s',...a),CELL=+process.env.CELL||.5,RAYS=+process.env.RAYS||160;
const b=await chromium.launch({args:['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const all={};
await Promise.all(process.argv.slice(2).map(async map=>{const p=await b.newPage({viewport:{width:64,height:64}});p.on('pageerror',e=>say('ERR',e.message));await p.goto(`http://127.0.0.1:8123/tools/light/bake.html?map=${map}`);await p.waitForFunction('self.__ready',null,{timeout:200000});
 const s=await p.evaluate(()=>scene());const f32=k=>{const u=Buffer.from(s[k],'base64');return new Float32Array(u.buffer.slice(u.byteOffset,u.byteOffset+u.length))};all[map]={...s,P:f32('P'),A:f32('A'),two:Uint8Array.from(Buffer.from(s.two,'base64'))};await p.close()}));await b.close();
/** Tree over the triangles: halves along the longest side of the middles. */
function tree(P,n){const C=new Float32Array(n*3),T=new Int32Array(n);for(let i=0;i<n;i++){T[i]=i;for(let k=0;k<3;k++)C[i*3+k]=(P[i*9+k]+P[i*9+3+k]+P[i*9+6+k])/3}
 const B=[],I=[];const go=(a,e)=>{const me=I.length/2;I.push(0,0);let l=[1e9,1e9,1e9],h=[-1e9,-1e9,-1e9],cl=[1e9,1e9,1e9],ch=[-1e9,-1e9,-1e9];for(let j=a;j<e;j++){const i=T[j];for(let k=0;k<3;k++){for(let v=0;v<3;v++){const q=P[i*9+v*3+k];if(q<l[k])l[k]=q;if(q>h[k])h[k]=q}const q=C[i*3+k];if(q<cl[k])cl[k]=q;if(q>ch[k])ch[k]=q}}
  B.push(l[0]-1e-4,l[1]-1e-4,l[2]-1e-4,h[0]+1e-4,h[1]+1e-4,h[2]+1e-4);if(e-a<=4){I[me*2]=a;I[me*2+1]=e-a;return me}
  // where to cut: sixteen slices along each side, the cheapest sum of surface times count
  let best=1e30,ax=0,cut=0;for(let k=0;k<3;k++){const w=ch[k]-cl[k];if(w<1e-5)continue;const M=16,cnt=new Int32Array(M),lo=new Float64Array(M*3).fill(1e9),hi=new Float64Array(M*3).fill(-1e9);for(let j=a;j<e;j++){const i=T[j],s=Math.min(M-1,(C[i*3+k]-cl[k])/w*M|0);cnt[s]++;for(let q=0;q<3;q++){const x=Math.min(P[i*9+q],P[i*9+3+q],P[i*9+6+q]),y=Math.max(P[i*9+q],P[i*9+3+q],P[i*9+6+q]);if(x<lo[s*3+q])lo[s*3+q]=x;if(y>hi[s*3+q])hi[s*3+q]=y}}
   const area=(L,H)=>{const x=H[0]-L[0],y=H[1]-L[1],z=H[2]-L[2];return x<0?0:x*y+y*z+z*x},right=new Float64Array(M);{let L=[1e9,1e9,1e9],H=[-1e9,-1e9,-1e9],c=0;for(let s=M-1;s>0;s--){c+=cnt[s];for(let q=0;q<3;q++){L[q]=Math.min(L[q],lo[s*3+q]);H[q]=Math.max(H[q],hi[s*3+q])}right[s]=c*area(L,H)}}
   let L=[1e9,1e9,1e9],H=[-1e9,-1e9,-1e9],c=0;for(let s=0;s<M-1;s++){c+=cnt[s];for(let q=0;q<3;q++){L[q]=Math.min(L[q],lo[s*3+q]);H[q]=Math.max(H[q],hi[s*3+q])}if(!c||c===e-a)continue;const v=c*area(L,H)+right[s+1];if(v<best){best=v;ax=k;cut=cl[k]+w*(s+1)/M}}}
  let m=a;if(best<1e30)for(let j=a;j<e;j++)if(C[T[j]*3+ax]<cut){const q=T[j];T[j]=T[m];T[m++]=q}if(m===a||m===e)m=(a+e)>>1;go(a,m);I[me*2]=go(m,e);return me};go(0,n);return{N:new Float32Array(B),I:new Int32Array(I),T}}
const share=a=>{const s=new SharedArrayBuffer(a.byteLength);new a.constructor(s).set(a);return s};
for(const map in all){const s=all[map],n=s.P.length/9,t=tree(s.P,n);say(map,n,'triangles, tree ready, lamps',s.lamps.length);
 const o=s.min,d=[0,1,2].map(k=>Math.ceil((s.max[k]-s.min[k])/CELL)),[nx,ny,nz]=d,M=nx*ny*nz;
 const DIR=new Float32Array(RAYS*3);{let m=0;const j=[...Array(RAYS).keys()].sort((a,b)=>(a*7919%RAYS)-(b*7919%RAYS));for(const i of j){const y=1-(i+.5)*2/RAYS,r=Math.sqrt(1-y*y),f=i*2.39996323;DIR.set([r*Math.cos(f)+1e-7,y+1e-7,r*Math.sin(f)+1e-7],m++*3)}}
 const P=new Float32Array(share(s.P)),A=new Float32Array(share(s.A)),two=new Uint8Array(share(s.two)),B0=share(t.N),B1=share(t.I),B2=share(t.T);
 const W=[...Array(Math.max(1,os.cpus().length-(+process.env.SPARE||0)))].map(()=>new Worker(HERE+'rays.mjs',{workerData:{P,A,two,n,B0,B1,B2,o,c:CELL,d,sun:s.sun,sunE:s.sunE,air:s.air,lamps:s.lamps,DIR}}));
 const run=(round,open,put)=>new Promise((ok,no)=>{let z=0,done=0;for(const w of W){const next=()=>{if(z<nz)w.postMessage({z:z++,round,open})};w.removeAllListeners('message');w.on('error',no);w.on('message',m=>{put(m.z,m.R);if(++done===nz)ok();else next()});next()}});
 const near=new Float32Array(M),open=new Float32Array(new SharedArrayBuffer(M*4)),V=new Float32Array(M*7),ok=new Uint8Array(M);
 await run(1,open,(z,R)=>{for(let i=0;i<nx*ny;i++){open[i+nx*ny*z]=R[i*8];near[i+nx*ny*z]=R[i*8+1]}});let dead=0;for(let i=0;i<M;i++)dead+=open[i]<0;say(map,d.join(' x '),'spots, inside things:',(dead/M*100).toFixed(0)+'%');
 await run(2,open,(z,R)=>{for(let i=0;i<nx*ny;i++)V.set(R.subarray(i*8,i*8+7),(i+nx*ny*z)*7)});for(let i=0;i<M;i++)ok[i]=open[i]>=0?1:0;
 // spots that no surface is near (1.6 m) are never read closely: they say what the last one before them said, which packs to nothing
 const idle=i=>!ok[i]||near[i]>1.6;
 // spots inside things take the mean of their neighbours, so that a wall between two rooms never pulls in black
 for(let r=0;r<8;r++){const N=[];for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const i=x+nx*(y+ny*z);if(ok[i])continue;let w=0;const S=new Float64Array(7);for(let c=-1;c<2;c++)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const X=x+a,Y=y+b,Z=z+c;if(X<0||Y<0||Z<0||X>=nx||Y>=ny||Z>=nz)continue;const j=X+nx*(Y+ny*Z);if(!ok[j])continue;const q=1/(a*a+b*b+c*c);w+=q;for(let k=0;k<7;k++)S[k]+=V[j*7+k]*q}if(w)N.push([i,S,w])}if(!N.length)break;for(const[i,S,w]of N){ok[i]=1;for(let k=0;k<7;k++)V[i*7+k]=S[k]/w}}
 const top=4;
 const L=new Uint8Array(M*4),D=new Uint8Array(M*4);for(let i=0;i<M;i++){if(i&&idle(i)){for(let k=0;k<4;k++){L[i*4+k]=L[i*4-4+k];D[i*4+k]=D[i*4-4+k]}continue}const v=V.subarray(i*7,i*7+7);for(let k=0;k<3;k++)L[i*4+k]=2*Math.round(127*Math.sqrt(Math.min(1,v[k]/top)));L[i*4+3]=Math.min(255,4*Math.round(64*Math.min(1,v[3])));const y=.3*v[0]+.6*v[1]+.1*v[2]+1e-5;for(let k=0;k<3;k++)D[i*4+k]=Math.min(255,8*Math.round(16+16*Math.max(-1,Math.min(1,v[4+k]/y))));D[i*4+3]=255}
 // kept layer by layer as the step from the spot before it: packs to about a third
 const H=new Float32Array([2,...o,CELL,...d,top]),plane=(a,k)=>{const q=new Uint8Array(M);let b=0;for(let i=0;i<M;i++){q[i]=a[i*4+k]-b;b=a[i*4+k]}return q},body=Buffer.concat([Buffer.from(H.buffer),...[[L,0],[L,1],[L,2],[L,3],[D,0],[D,1],[D,2]].map(([a,k])=>plane(a,k))]),z=zlib.gzipSync(body,{level:9});
 fs.writeFileSync(`${ROOT}js/light/${map}.bin`,z);say(map,'written',(z.length/1024).toFixed(0)+' KB');for(const w of W)w.terminate()}
process.exit();
