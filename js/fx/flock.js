// The circles, jump pads and tins that are far away, with the guns that float there, drawn with ONE order to the graphics chip instead of about fifteen in every view.
// All their simplest shapes lie in one body. Where each part is, how it turns and its colour come from a small picture of numbers that is sent once per picture, however many people look. Farther away still, each piece wears a shorter list of triangles (lay, simpler.js). ?old=flock
import * as THREE from 'three';
import {lump} from '../level.js';import {simpler,step} from './simpler.js';
const W=4,col=new THREE.Color(),LAMP=255;
/** The average colour of a printed surface: what is left of it from afar. */
const means=new WeakMap();function meanOf(t){const i=t?.image;if(!i)return null;let c=means.get(t);if(c)return c;try{const e=document.createElement('canvas');e.width=e.height=8;const x=e.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0,8,8);const d=x.getImageData(0,0,8,8).data,S=t.colorSpace===THREE.SRGBColorSpace?THREE.SRGBColorSpace:THREE.LinearSRGBColorSpace;c=new THREE.Color(0,0,0);for(let k=0;k<64;k++){col.setRGB(d[k*4]/255,d[k*4+1]/255,d[k*4+2]/255,S);c.r+=col.r/64;c.g+=col.g/64;c.b+=col.b/64}}catch{c=new THREE.Color(1,1,1)}means.set(t,c);return c}
/** One shape (a few bodies in a few paints) as one body: colour, shine, metal and glow in its corners. fx: rough, metal, glow/8, 255 = lamp (its colour is its light). */
const bodies=new WeakMap();function bodyOf(list){const k=list[0].geometry;let b=bodies.get(k);if(b)return b;const g=new THREE.Group(),own=new Map();let lamp=false;for(const m of list){let a=m.material;if(a.name==='lamp')lamp=true;if(a.map){let c=own.get(a);if(!c){c=new THREE.MeshStandardMaterial({roughness:a.roughness,metalness:a.metalness,vertexColors:a.vertexColors});c.color.copy(a.color).multiply(meanOf(a.map)||c.color);own.set(a,c)}a=c}g.add(new THREE.Mesh(m.geometry,a))}
 g.updateMatrixWorld(true);const A=lump(g).geometry,X=A.attributes.aFx.array;for(let i=0;i<X.length;i+=4){if(!lamp&&X[i+3]){const c=X[i+3]/255;X[i]=Math.round(X[i]*(1-c)+(X[i]*.5+255*.12)*c)}X[i+3]=lamp?LAMP:0}
 b={P:A.attributes.position.array,N:A.attributes.normal.array,K:A.attributes.color.array,X,I:A.index.array,n:A.attributes.position.count};bodies.set(k,b);return b}
/** A gun as puppet.js melts it (colour in aTint; rough, metal, lacquer and glow in aSurf). */
function gunBody(g){let b=bodies.get(g);if(b)return b;const A=g.attributes,n=A.position.count,N=new Int16Array(n*4),K=new Uint16Array(n*4),X=new Uint8Array(n*4),q=A.normal.array,t=A.aTint.array,s=A.aSurf.array;for(let i=0;i<n;i++){for(let j=0;j<3;j++){N[i*4+j]=q[i*3+j]*32767;K[i*4+j]=Math.min(1,t[i*3+j])*65535}const c=s[i*4+2];X[i*4]=Math.min(1,s[i*4]*(1-c)+(s[i*4]*.5+.12)*c)*255;X[i*4+1]=s[i*4+1]*255;X[i*4+2]=Math.min(1,s[i*4+3]/8)*255}
 b={P:A.position.array,N,K,X,I:g.index.array,n};bodies.set(g,b);return b}
function paint(tex){const m=new THREE.MeshStandardMaterial({vertexColors:true});m.name='flock';m.customProgramCacheKey=()=>'flock';
 m.onBeforeCompile=s=>{s.uniforms.uPl={value:tex};s.vertexShader='attribute vec4 aFx;varying vec4 vFx;uniform highp sampler2D uPl;\n'+s.vertexShader
   .replace('#include <color_vertex>','#include <color_vertex>\nint fq=int(color.a*65535.+.5);vec4 fA=texelFetch(uPl,ivec2(0,fq),0),fB=texelFetch(uPl,ivec2(1,fq),0),fC=texelFetch(uPl,ivec2(2,fq),0);vColor.rgb*=texelFetch(uPl,ivec2(3,fq),0).rgb;vColor.a=1.;vFx=aFx;')
   .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n{mat3 im=mat3(fA.x,fB.x,fC.x,fA.y,fB.y,fC.y,fA.z,fB.z,fC.z);objectNormal/=max(vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])),vec3(1e-9));objectNormal=im*objectNormal;}')
   .replace('#include <begin_vertex>','vec4 fp=vec4(position,1.);vec3 transformed=vec3(dot(fA,fp),dot(fB,fp),dot(fC,fp));');
  s.fragmentShader='varying vec4 vFx;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=vFx.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vFx.y;')
   .replace('#include <emissivemap_fragment>','if(vFx.w>.5){float L=max(vColor.r,max(vColor.g,vColor.b));diffuseColor.rgb*=.75;totalEmissiveRadiance+=vColor.rgb*smoothstep(.1,.9,L)*.85;}else totalEmissiveRadiance+=vColor.rgb*vFx.z*8.;')};return m}
export class Flock extends THREE.Mesh{
 /** kinds: shrine.js Spots.kinds (each spot one piece, all its parts side by side). guns: [[key, geometry]], each with a place of its own. */
 constructor(kinds,guns){const put=[],at=[0];let q=0,ni=0,nv=0;const add=(b,slot)=>{put.push([b,slot,at.length-1]);ni+=b.I.length;nv+=b.n};
  const from=[];for(const k of kinds){k.first=at.length-1;for(const I of k.insts){I.slot=q;I.sent=-1;q+=I.n;from.push(I)}for(let s=0;s<k.list.length;s++){for(const I of k.insts){const L=I.L.filter(Boolean).at(-1),b=bodyOf(L);for(let j=0;j<I.per;j++)add(b,I.slot+s*I.per+j)}at.push(ni)}}
  const gun=new Map();for(const[id,g]of guns){gun.set(id,{i:at.length-1,slot:q,seen:false});add(gunBody(g),q++);at.push(ni)}
  const P=new Float32Array(nv*3),N=new Int16Array(nv*4),K=new Uint16Array(nv*4),X=new Uint8Array(nv*4),I=nv<65535?new Uint16Array(ni):new Uint32Array(ni);let v=0,i=0;for(const e of put){const[b,slot]=e;e.push(v);P.set(b.P,v*3);N.set(b.N,v*4);K.set(b.K,v*4);X.set(b.X,v*4);for(let j=v;j<v+b.n;j++)K[j*4+3]=slot;for(let j=0;j<b.I.length;j++)I[i+j]=b.I[j]+v;v+=b.n;i+=b.I.length}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,4,true));g.setAttribute('color',new THREE.BufferAttribute(K,4,true));g.setAttribute('aFx',new THREE.BufferAttribute(X,4,true));g.setIndex(new THREE.BufferAttribute(I,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e3);
  const data=new Float32Array(q*W*4),tex=new THREE.DataTexture(data,W,q,THREE.RGBAFormat,THREE.FloatType);super(g,paint(tex));this.name='flock';this.isBundle=true;this.receiveShadow=true;this.matrixAutoUpdate=false;this.tex=tex;this.data=data;this.from=from;this.gun=gun;this.at=at;this.on=new Uint8Array(at.length-1);this.far=new Float32Array(at.length-1);this.put=put;this.levels=null;this.fits=tex.image.height<=2048;
  for(let k=0;k<q;k++)data.fill(1,k*16+12,k*16+15);this.seen={s:new Int32Array(at.length),c:new Int32Array(at.length),n:0};this.shade={s:new Int32Array(0),c:new Int32Array(0),n:0}}
 _put(slot,M,o){const D=this.data,d=slot*16;for(let r=0;r<3;r++){D[d+r*4]=M[o+r];D[d+r*4+1]=M[o+4+r];D[d+r*4+2]=M[o+8+r];D[d+r*4+3]=M[o+12+r]}}
 /** Once per picture, before the first view draws: whatever moved or changed colour. shows(put) names the guns that hang somewhere: put(id, matrix). */
 sync(R,shows){let any=false;for(const I of this.from){if(I.sent===I.v)continue;I.sent=I.v;any=true;for(let i=0;i<I.n;i++){this._put(I.slot+i,I.at,i*16);if(I.tint){const d=(I.slot+i)*16+12;this.data[d]=I.tint[i*3];this.data[d+1]=I.tint[i*3+1];this.data[d+2]=I.tint[i*3+2]}}}
  shows((id,M)=>{const g=this.gun.get(id);if(g){this._put(g.slot,M.elements,0);any=true}});if(any){this.tex.needsUpdate=true;R?.initTexture(this.tex)}}
 /** The shorter lists for afar: worked out once per shape by the helper of simpler.js, then put behind the full ones, piece by piece. Until then, and where the helper can't work, everything is drawn in full. */
 async lay(drop){const todo=[...new Set(this.put.map(e=>e[0]))].filter(b=>!b.short);if(todo.length){let nv=0,ni=0;for(const b of todo){nv+=b.n;ni+=b.I.length}
   const P=new Float32Array(nv*3),N=new Int16Array(nv*4),K=new Uint16Array(nv*4),X=new Uint8Array(nv*4),I=new Uint32Array(ni),at=[0],from=[],boxes=new Float32Array(todo.length*6);let v=0,i=0;
   todo.forEach((b,q)=>{P.set(b.P,v*3);N.set(b.N,v*4);K.set(b.K,v*4);X.set(b.X,v*4);for(let j=0;j<b.I.length;j++)I[i+j]=b.I[j]+v;for(let d=0;d<3;d++){let lo=1e9,hi=-1e9;for(let j=d;j<b.n*3;j+=3){const x=b.P[j];if(x<lo)lo=x;if(x>hi)hi=x}boxes[q*6+d]=lo;boxes[q*6+d+3]=hi}from.push(v);v+=b.n;at.push(i+=b.I.length)});
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,4,true));g.setAttribute('color',new THREE.BufferAttribute(K,4,true));g.setAttribute('aFx',new THREE.BufferAttribute(X,4,true));g.setIndex(new THREE.BufferAttribute(I,1));
   const job={geometry:g,at,boxes,parent:this,levels:null};await simpler([job]);if(!job.levels)return;const J=g.index.array;todo.forEach((b,q)=>b.short=job.levels.map(l=>J.slice(l.s[q],l.s[q]+l.c[q]).map(x=>x-from[q])))}
  const was=this.geometry?.index;if(!this.parent||!was||this.levels)return;const n=this.on.length,S=this.put[0][0].short.length,L=Array.from({length:S},()=>({s:new Int32Array(n),c:new Int32Array(n)}));let end=was.count;const more=[];
  for(let p=0,k=0;p<n;p++){const e0=k;while(k<this.put.length&&this.put[k][2]===p)k++;let s=this.at[p],c=this.at[p+1]-s;for(let l=0;l<S;l++){let m=0;for(let j=e0;j<k;j++)m+=this.put[j][0].short[l].length;if(m<c*.85){for(let j=e0;j<k;j++)more.push([this.put[j][0].short[l],this.put[j][3]]);s=end;c=m;end+=m}L[l].s[p]=s;L[l].c[p]=c}}
  const I=new was.array.constructor(end);I.set(was.array);let i=was.count;for(const[a,v]of more){for(let j=0;j<a.length;j++)I[i+j]=a[j]+v;i+=a.length}this.geometry.setIndex(new THREE.BufferAttribute(I,1));this.levels=L;drop?.(was)}
 clear(){this.on.fill(0)}
 whole(){this.on.fill(1);this.far.fill(0)}
 /** d: how many metres away it begins. */
 show(kind,i,d){const k=kind.first+i;this.on[k]=1;this.far[k]=d}
 showGun(id,d){const g=this.gun.get(id);if(g){this.on[g.i]=1;this.far[g.i]=d}}
 /** three.js asks here what of it this view shows (see bundle.js). */
 sift(f,shadow,cam,dot){if(shadow)return false;const o=this.seen,a=this.at,w=this.geometry.index.array.BYTES_PER_ELEMENT,V=dot>0?this.levels:null;let k=0,end=-1;for(let i=0;i<this.on.length;i++){if(!this.on[i])continue;const l=V?step(this.far[i],dot):-1,s=l<0?a[i]:V[l].s[i],c=l<0?a[i+1]-a[i]:V[l].c[i];if(!c)continue;if(s===end)o.c[k-1]+=c;else{o.s[k]=s*w;o.c[k++]=c}end=s+c}o.n=k;return k>0}
 dispose(){this.geometry.dispose();this.material.dispose();this.tex.dispose()}}
