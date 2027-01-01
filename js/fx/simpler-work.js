// The helper of simpler.js: runs beside the game and makes the shorter lists of triangles (meshoptimizer, MIT licence, vendor/LICENSE-meshoptimizer.txt).
import {MeshoptSimplifier as M} from '../../vendor/meshopt_simplifier.js';
/** A post 5 cm wide may not lose 3 cm, or the fence is gone: every loose piece of a part (a post, a leaf, a car) gives up at most a part of its thickness t. Returns lists of triangles, each with how far its outline may move; the last one is left alone. */
const SHARE=[1,.7,.5,.35,.25,.18,.12];
function classes(off,T){const out=SHARE.map(k=>({off:off*k,L:[]}));out.push({off:0,L:[]});for(const c of T){let k=0;while(k<SHARE.length&&off*SHARE[k]>c.t)k++;out[k].L.push(c)}return out.filter(o=>o.L.length).map(o=>{let n=0;for(const c of o.L)n+=c.I.length;const a=new Uint32Array(n);let q=0;for(const c of o.L){a.set(c.I,q);q+=c.I.length}return{off:o.off,a}})}
function pieces(I,P){const id=new Map(),up=[],of=new Int32Array(I.length);for(let i=0;i<I.length;i++){const v=I[i]*3,k=Math.round(P[v]*2e3)+','+Math.round(P[v+1]*2e3)+','+Math.round(P[v+2]*2e3);let a=id.get(k);if(a===undefined){id.set(k,a=up.length);up.push(a)}of[i]=a}
 const top=a=>{while(up[a]!==a){up[a]=up[up[a]];a=up[a]}return a};for(let i=0;i<I.length;i+=3){const a=top(of[i]);up[top(of[i+1])]=a;up[top(of[i+2])]=a}
 const C=new Map();for(let i=0;i<I.length;i+=3){const r=top(of[i]);let c=C.get(r);if(!c)C.set(r,c={I:[],b:[1e9,1e9,1e9,-1e9,-1e9,-1e9],t:0});for(let k=0;k<3;k++){const v=I[i+k];c.I.push(v);for(let d=0;d<3;d++){const x=P[v*3+d];if(x<c.b[d])c.b[d]=x;if(x>c.b[d+3])c.b[d+3]=x}}}
 for(const c of C.values()){const b=c.b,m=[(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2],e=[b[3]-b[0],b[4]-b[1],b[5]-b[2]].sort((p,q)=>p-q);let V=0,F=0;for(let i=0;i<c.I.length;i+=3){const a=c.I[i]*3,q=c.I[i+1]*3,r=c.I[i+2]*3,ax=P[a]-m[0],ay=P[a+1]-m[1],az=P[a+2]-m[2],bx=P[q]-m[0],by=P[q+1]-m[1],bz=P[q+2]-m[2],cx=P[r]-m[0],cy=P[r+1]-m[1],cz=P[r+2]-m[2];
   V+=(ax*(by*cz-bz*cy)+ay*(bz*cx-bx*cz)+az*(bx*cy-by*cx))/6;const ux=bx-ax,uy=by-ay,uz=bz-az,wx=cx-ax,wy=cy-ay,wz=cz-az;F+=Math.hypot(uy*wz-uz*wy,uz*wx-ux*wz,ux*wy-uy*wx)/2}
  const thick=F?Math.abs(V)/F:0;c.t=thick<e[1]*.01?e[1]*.15:Math.min(thick,e[1]*.35)}                // a leaf has no inside: then its width counts
 return[...C.values()]}
onmessage=async e=>{const j=e.data,t0=performance.now();try{await M.ready;
 // what a corner looks like: normal, colour, shine and glow; for printed surfaces also where on the print it lies. Two corners that differ too much don't melt together
 const n=j.P.length/3,cols=[];for(const[q,w,m]of[[j.N,j.U?30:6,3],[j.K,1.5,3],[j.X,1.5,3]])if(q)for(let k=0;k<Math.min(m,q.z);k++)cols.push([q,k,w]);if(j.U)for(let k=0;k<2;k++)cols.push([j.U,k,.5]);
 const z=cols.length,A=new Float32Array(n*z);cols.forEach(([q,k],c)=>{for(let i=0;i<n;i++)A[i*z+c]=q.a[i*q.z+k]*q.k});
 const parts=j.at.length-1,out=[j.I],levels=j.off.map(()=>({s:new Int32Array(parts),c:new Int32Array(parts)}));let end=j.I.length;const full=Uint32Array.from(j.I),flags=['ErrorAbsolute','Sparse'];if(!j.U)flags.push('Permissive');
 for(let i=0;i<parts;i++){const b=i*6,ext=Math.max(j.box[b+3]-j.box[b],j.box[b+4]-j.box[b+1],j.box[b+5]-j.box[b+2])||1,own=full.subarray(j.at[i],j.at[i+1]);let s=j.at[i],m=own.length;const T=m>=90?pieces(own,j.P):null;
  j.off.forEach((off,l)=>{if(T){const L=classes(off,T).map(({off:w,a})=>w&&a.length>=36?M.simplifyWithAttributes(a,j.P,3,A,z,cols.map(x=>x[2]*w/ext),null,0,w,flags)[0]:a).filter(a=>a&&a.length),c=L.reduce((t,a)=>t+a.length,0);if(c<m*.85){out.push(...L);s=end;m=c;end+=c}}
   levels[l].s[i]=s;levels[l].c[i]=m})}
 const I=new j.I.constructor(end);let o=0;for(const a of out){I.set(a,o);o+=a.length}postMessage({id:j.id,I,levels,ms:performance.now()-t0},[I.buffer])}
 catch(x){console.warn('simpler',x.message);postMessage({id:j.id})}};
