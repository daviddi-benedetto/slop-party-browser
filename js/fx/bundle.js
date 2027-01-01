// The still parts of an arena that wear the same material, drawn with ONE order to the graphics chip instead of one each.
// Every part keeps its own box, so a view still leaves out what it can't see; six people on one screen save hundreds of orders a picture. ?old=bundle
import * as THREE from 'three';
import {mergeGeometries} from './../../vendor/addons/BufferGeometryUtils.js';
import {OLD} from '../util.js';import {step} from './simpler.js';import {gpuName} from '../bench.js';
/** What one view shows: byte offsets and lengths for multiDrawElements. */
const list=n=>({s:new Int32Array(n),c:new Int32Array(n),n:0});
/** What a triangle was before it was packed (level.js wore(): sparks and sounds of a hit ask for it) stays known. */
const told=parts=>{const U={};for(const k of['src','own'])if(parts.some(p=>p.geometry.userData[k])){const L=U[k]=[];let t=0;for(const p of parts){for(const[i,m]of p.geometry.userData[k]||[[0,p.material]])L.push([t+i,m]);t+=p.geometry.index.count/3}}return U};
/** NEAR THINGS FIRST. A card that paints at once (Intel, AMD, NVIDIA) paints a far wall and then the near one over it; the other way round it skips every hidden dot. One order for everything took away the sorting three.js does, so the parts are dealt into rings by distance here (squared metres): up to a quarter less to paint, as good as if nothing hidden had been painted at all. Chips that sort by themselves (Apple, phones) keep the longer pieces. ?old=near */
const CUT=[16,64,196,484,1156,3025,1e12],RING=CUT.map(()=>new Int32Array(64)),FILL=new Int32Array(CUT.length);let sorts=null;
const near=()=>sorts??=!OLD('near')&&!/apple|adreno|mali|powervr|immortalis|xclipse|videocore/i.test(gpuName()||'');
export class Bundle extends THREE.Mesh{
 constructor(parts){const g=mergeGeometries(parts.map(p=>p.geometry),false);g.userData=told(parts);super(g,parts[0].material);this.isBundle=true;this.castShadow=parts.some(p=>p.castShadow);this.cast=parts.every(p=>p.castShadow===this.castShadow)?null:parts.map(p=>p.castShadow);this.receiveShadow=parts[0].receiveShadow;
  const n=parts.length,b=this.boxes=new Float32Array(n*6),a=this.at=new Int32Array(n+1);parts.forEach((p,i)=>{const q=p.geometry;if(!q.boundingBox)q.computeBoundingBox();const {min:l,max:h}=q.boundingBox;b.set([l.x,l.y,l.z,h.x,h.y,h.z],i*6);a[i+1]=a[i]+q.index.count;q.dispose()});
  this.levels=null;this.seen=list(n);this.shade=list(n);g.computeBoundingSphere()}                             // the shadow map is drawn between choosing and drawing a view: it has its own list
 /** three.js asks here (projectObject and the shadow map) what of it the frustum holds. dot: how big a dot is one metre away. Neighbours in the buffer become one piece; a part far away wears a shorter list of triangles (simpler.js). */
 sift(f,shadow,cam,dot){const o=shadow?this.shade:this.seen,b=this.boxes,a=this.at,P=(f.planes?f:f.box).planes,n=a.length-1,E=!shadow&&cam?.isPerspectiveCamera?cam.matrixWorld.elements:null,V=E&&dot>0?this.levels:null,ring=E&&near(),W=E&&THREE.THRIFT.walls?.cam===cam?THREE.THRIFT.walls:null;let k=0,end=-1;if(ring)FILL.fill(0);
  const w=this.geometry.index.array.BYTES_PER_ELEMENT,x=E?E[12]:0,y=E?E[13]:0,z=E?E[14]:0,put=(s,c)=>{if(!c)return;if(s===end)o.c[k-1]+=c;else{o.s[k]=s*w;o.c[k++]=c}end=s+c},part=(i,j)=>{if(V){const u=Math.max(b[j]-x,0,x-b[j+3]),v=Math.max(b[j+1]-y,0,y-b[j+4]),t=Math.max(b[j+2]-z,0,z-b[j+5]),l=step(Math.sqrt(u*u+v*v+t*t),dot);if(l>=0){put(V[l].s[i],V[l].c[i]);return}}put(a[i],a[i+1]-a[i])};
  for(let i=0,j=0;i<n;i++,j+=6){let on=!shadow||!this.cast||this.cast[i];if(on)for(let p=0;p<6;p++){const q=P[p],m=q.normal;if(m.x*(m.x>0?b[j+3]:b[j])+m.y*(m.y>0?b[j+4]:b[j+1])+m.z*(m.z>0?b[j+5]:b[j+2])+q.constant<0){on=false;break}}if(!on||W&&W.hides(b[j],b[j+1],b[j+2],b[j+3],b[j+4],b[j+5]))continue;
   if(!ring){part(i,j);continue}
   const d=((b[j]+b[j+3]-2*x)**2+(b[j+1]+b[j+4]-2*y)**2+(b[j+2]+b[j+5]-2*z)**2)/4;let r=0;while(d>CUT[r]&&r<CUT.length-1)r++;let L=RING[r];if(FILL[r]===L.length){const M=new Int32Array(L.length*2);M.set(L);L=RING[r]=M}L[FILL[r]++]=i}
  if(ring)for(let r=0;r<CUT.length;r++)for(let q=0,L=RING[r];q<FILL[r];q++)part(L[q],L[q]*6);
  o.n=k;return k>0}
}
/** Puts the parts of group g that share material, shadow and kind of corners together. */
export function bundle(g){if(OLD('bundle'))return;const M=new Map();for(const o of g.children){if(!o.isMesh||o.isInstancedMesh||o.isBundle||Array.isArray(o.material)||!o.geometry.index||o.material.transparent)continue;
  const k=[o.material.uuid,OLD('sheet')&&o.castShadow,o.receiveShadow,o.renderOrder,o.layers.mask,...Object.entries(o.geometry.attributes).map(([n,a])=>n+a.array.constructor.name+a.itemSize+a.normalized)].join();let l=M.get(k);if(!l)M.set(k,l=[]);l.push(o)}
 for(const l of M.values())if(l.length>1){for(const o of l)g.remove(o);g.add(new Bundle(l))}}
