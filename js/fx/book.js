// BAKED LIGHT: js/light/<Map>.bin, worked out ahead of time by tools/light/bake.mjs. A box of spots every half metre: how much open sky a spot sees, how much light the walls, floors and the map's own lamps give it, and from which side most of it comes.
// Read with one look into each of two small 3D pictures (js/engine.js, "the book"), it stands in for the map's lamps, which then cost nothing, and for the plain height map that darkened everything under a roof. Only by day. ?old=book, live: self.__old.book=true
import * as THREE from 'three';
export const BOOKS=new Set(['Suburb','Castle','Stadium','FrostLine','NeonYard']),TOP=4;
const none=()=>{const t=new THREE.Data3DTexture(new Uint8Array([0,0,0,255]),1,1,1);t.needsUpdate=true;return t},tex=(d,n)=>{const t=new THREE.Data3DTexture(d,...n);t.format=THREE.RGBAFormat;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.ClampToEdgeWrapping;t.unpackAlignment=1;t.needsUpdate=true;t.onUpdate=()=>{t.onUpdate=null;t.image.data=null};return t};
globalThis.slopBook={value:none()};globalThis.slopSide={value:none()};
/** {m: place in the world to place in the box} or null. The old pictures leave the card when the new ones come. */
export async function openBook(id){try{const r=await fetch(new URL(`../light/${id}.bin`,import.meta.url));if(!r.ok)throw Error(r.status);let b=new Uint8Array(await r.arrayBuffer());
  if(b[0]===31&&b[1]===139)b=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());      // some servers unpack it on the way
  const h=new Float32Array(b.buffer,0,9),[,x,y,z,c,...q]=h,n=q.slice(0,3),M=n[0]*n[1]*n[2],A=new Uint8Array(M*4),B=new Uint8Array(M*4);if(h[0]!==2)throw Error('old file');
  for(let k=0;k<7;k++){const o=k<4?A:B,s=k&3;let v=0,p=36+k*M;for(let i=s;i<M*4;i+=4)o[i]=v=v+b[p++]&255}
  return{A,B,n,m:new THREE.Matrix4().set(1/(n[0]*c),0,0,-x/(n[0]*c), 0,1/(n[1]*c),0,-y/(n[1]*c), 0,0,1/(n[2]*c),-z/(n[2]*c), 0,0,0,1)}}catch(e){console.warn('book: no baked light for '+id+', '+e.message);return null}}
export function lay(book){for(const[u,d]of[[globalThis.slopBook,book?.A],[globalThis.slopSide,book?.B]]){if(!d)continue;u.value.dispose();u.value=tex(d,book.n)}if(book)book.A=book.B=null}
/** After the card dropped out: the pages on it are gone and the copies were thrown away to save room. Blank until the engine has fetched the book again. */
export function shut(){globalThis.slopBook.value=none();globalThis.slopSide.value=none()}
export const BOOK_GLSL=`
 uniform sampler3D slopBook,slopSide;
`;
