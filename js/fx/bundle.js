// The still parts of an arena that wear the same material, drawn with ONE order to the graphics chip instead of one each.
// Every part keeps its own box, so a view still leaves out what it can't see; six people on one screen save hundreds of orders a picture. ?old=bundle
import * as THREE from 'three';
import {mergeGeometries} from './../../vendor/addons/BufferGeometryUtils.js';
import {OLD} from '../util.js';
/** What one view shows: byte offsets and lengths for multiDrawElements. */
const list=n=>({s:new Int32Array(n),c:new Int32Array(n),n:0});
/** What a triangle was before it was packed (level.js wore(): sparks and sounds of a hit ask for it) stays known. */
const told=parts=>{const U={};for(const k of['src','own'])if(parts.some(p=>p.geometry.userData[k])){const L=U[k]=[];let t=0;for(const p of parts){for(const[i,m]of p.geometry.userData[k]||[[0,p.material]])L.push([t+i,m]);t+=p.geometry.index.count/3}}return U};
export class Bundle extends THREE.Mesh{
 constructor(parts){const g=mergeGeometries(parts.map(p=>p.geometry),false);g.userData=told(parts);super(g,parts[0].material);this.isBundle=true;this.castShadow=parts.some(p=>p.castShadow);this.cast=parts.every(p=>p.castShadow===this.castShadow)?null:parts.map(p=>p.castShadow);this.receiveShadow=parts[0].receiveShadow;
  const n=parts.length,b=this.boxes=new Float32Array(n*6),a=this.at=new Int32Array(n+1);parts.forEach((p,i)=>{const q=p.geometry;if(!q.boundingBox)q.computeBoundingBox();const {min:l,max:h}=q.boundingBox;b.set([l.x,l.y,l.z,h.x,h.y,h.z],i*6);a[i+1]=a[i]+q.index.count;q.dispose()});
  this.seen=list(n);this.shade=list(n);g.computeBoundingSphere()}                             // the shadow map is drawn between choosing and drawing a view: it has its own list
 /** three.js asks here (projectObject and the shadow map) what of it the frustum holds. Neighbours in the buffer become one piece. */
 sift(f,shadow){const o=shadow?this.shade:this.seen,b=this.boxes,a=this.at,P=(f.planes?f:f.box).planes,n=a.length-1,w=this.geometry.index.array.BYTES_PER_ELEMENT;let k=0,open=false;
  for(let i=0,j=0;i<n;i++,j+=6){let on=!shadow||!this.cast||this.cast[i];if(on)for(let p=0;p<6;p++){const q=P[p],m=q.normal;if(m.x*(m.x>0?b[j+3]:b[j])+m.y*(m.y>0?b[j+4]:b[j+1])+m.z*(m.z>0?b[j+5]:b[j+2])+q.constant<0){on=false;break}}
   if(!on){open=false;continue}if(open)o.c[k-1]+=a[i+1]-a[i];else{o.s[k]=a[i]*w;o.c[k++]=a[i+1]-a[i];open=true}}
  o.n=k;return k>0}
}
/** Puts the parts of group g that share material, shadow and kind of corners together. */
export function bundle(g){if(OLD('bundle'))return;const M=new Map();for(const o of g.children){if(!o.isMesh||o.isInstancedMesh||o.isBundle||Array.isArray(o.material)||!o.geometry.index||o.material.transparent)continue;
  const k=[o.material.uuid,OLD('sheet')&&o.castShadow,o.receiveShadow,o.renderOrder,o.layers.mask,...Object.entries(o.geometry.attributes).map(([n,a])=>n+a.array.constructor.name+a.itemSize+a.normalized)].join();let l=M.get(k);if(!l)M.set(k,l=[]);l.push(o)}
 for(const l of M.values())if(l.length>1){for(const o of l)g.remove(o);g.add(new Bundle(l))}}
