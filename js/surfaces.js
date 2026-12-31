// Tiling world materials. surface('stone',0xddd0b8) -> cached material with that texture set and tint.
// Each texture lives in js/surfaces/<name>.js (default export {size, rough, build(THREE,canvasTex)->{map,normalMap?,roughnessMap?}}).
import {THREE,canvasTex,C} from './kit.js';import {PHONE,OLD} from './util.js';const FLAT=OLD('slant')?8:2;
export const SURFACES=['grass','dirt','sand','snow','cobble','stone','brick','plaster','planks','woodboard','rooftile','metalpanel','grate','rubber','concrete','carpet','tiles','ice','hazard','asphalt','marble','fabric'];
const defs={},cache=new Map();
/** Loads every surface file. Missing ones fall back to plain colour. */
export async function loadSurfaces(){await Promise.all(SURFACES.map(n=>import(`./surfaces/${n}.js`).then(m=>{defs[n]=m.default}).catch(()=>{})))}
const texs={};
/** Phones get every world picture at half its width: a quarter of the memory, and on a small screen nobody can tell. The big original is let go. */
const half=t=>{const i=t?.image;if(!(i?.width>256)||!i.getContext)return;const c=document.createElement('canvas');c.width=i.width>>1;c.height=i.height>>1;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(i,0,0,c.width,c.height);t.image=c;i.width=i.height=1};
/** What the graphics card has taken the page need not hold a second time: one surface is two canvases of 4 MB, twenty of them 170 MB, and Safari throws the game's compiled code away when a page grows too fat. So once an arena stands, main.js empties every canvas in this list (stow).
 *  It stays the same canvas, and it paints itself again the moment anybody asks how wide it is. three.js asks exactly that before it loads a picture onto the card (another arena, the card was taken away), and at no other time.
 *  lend(textures, again): again() paints the same pictures anew, in the same order. */
const lent=[];
export function lend(pics,again,later){const e={pics:pics.map(t=>t.image),again,size:null,wait:later?pics.length:0};if(later)for(const t of pics)t.onUpdate=()=>{t.onUpdate=null;e.wait--};lent.push(e);return pics[0]}      // later: do not put them away before the card has them (a gun nobody has drawn yet)
// the same size is copied dot by dot: 'high' would soften it
const refill=e=>{const S=e.size;if(!S)return;e.size=null;stow.back++;for(const c of e.pics){delete c.width;delete c.height}const F=e.again().map(t=>t.image||t);
 e.pics.forEach((c,i)=>{[c.width,c.height]=S[i];const g=c.getContext('2d');g.imageSmoothingEnabled=F[i].width!==c.width;g.imageSmoothingQuality='high';g.drawImage(F[i],0,0,c.width,c.height);F[i].width=F[i].height=1})};
/** Empties them. root = the arena that stands: a phone, which takes everything off its card before every match, keeps the canvases of that one. Returns the megabytes that became free. */
export function stow(root){let b=0;const worn=new Set();if(PHONE)root?.traverse(o=>{for(const m of[].concat(o.material||[]))for(const k of KEYS)if(m[k])worn.add(m[k].image)});
 for(const e of lent){if(e.size||e.wait||e.pics.some(c=>worn.has(c)))continue;const S=e.pics.map(c=>[c.width,c.height]);for(const c of e.pics){b+=c.width*c.height*4;c.width=c.height=1;for(const k of['width','height'])Object.defineProperty(c,k,{configurable:true,get(){refill(e);return c[k]},set(v){refill(e);c[k]=v}})}e.size=S}return b/1048576}
stow.back=0;                                                            // how often one was painted again (tests)
const KEYS=['map','normalMap','roughnessMap'];
/** A freshly painted set of pictures, made fit for this machine. Maps that paint a surface of their own pass it through here too. again() = paint it once more: then its canvases can be put away (see lend). */
export function fit(t,again){const K=KEYS.filter(k=>t[k]?.image?.getContext);if(PHONE)for(const k of K)half(t[k]);if(again&&K.length)lend(K.map(k=>t[k]),()=>{const q=again();return K.map(k=>q[k])});return t}
const painted=n=>{const f=()=>defs[n].build(THREE,canvasTex);return fit(f(),f)};
/** Paint the next world texture that has not been painted yet; false when all are done. The first map spends most of its building time on these: call it now and then while somebody is still in the menu. names: only these. */
export function paintAhead(names=SURFACES){const n=names.find(n=>defs[n]&&!texs[n]);if(!n)return false;texs[n]=painted(n);return true}
/** o: {rough, metal, scale} scale multiplies the tile size. UVs are in metres (the level builder does that). */
export function surface(name,color=C.white,o={}){const k=name+color+JSON.stringify(o);let m=cache.get(k);if(m)return m;
 const d=defs[name];m=new THREE.MeshStandardMaterial({color,roughness:o.rough??d?.rough??.85,metalness:o.metal??d?.metal??0});
 if(d){const t=texs[name]||=painted(name),r=1/(d.size||4)/(o.scale||1);for(const p of['map','normalMap','roughnessMap'])if(t[p]){const q=t[p].source,v=q.version,x=t[p].clone();x.wrapS=x.wrapT=THREE.RepeatWrapping;x.repeat.set(r,r);x.anisotropy=PHONE?4:p==='map'?8:FLAT;x.needsUpdate=true;q.version=v;if(p!=='map')x.colorSpace=THREE.NoColorSpace;m[p]=x}   // seen at a slant the colours stay sharp (8 looks), the bumps need fewer (2). The picture itself is the same: without the old number three.js would load all of it onto the card again for every new tint
  if(t.normalMap)m.normalScale=new THREE.Vector2(d.bump??1,d.bump??1)}
 m.name='surf_'+name;m.userData.surf={name,o};cache.set(k,m);return m}
/** The same surface without a colour of its own: the colour comes from the corners, so all tints in a map are one draw call (level.js uses it). */
export function plainSurface(name,o={}){const k='plain'+name+JSON.stringify(o);let m=cache.get(k);if(m)return m;m=surface(name,0xffffff,o).clone();m.vertexColors=true;m.userData={};cache.set(k,m);return m}
/** Height canvas -> normal map canvas texture. draw(g,w,h) paints a grey height map that must tile. */
export function normalFromHeight(w,h,draw,strength=2){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});draw(g,w,h);const s=g.getImageData(0,0,w,h).data,o=g.createImageData(w,h),n=w*h,k=strength/255,D=new Uint32Array(o.data.buffer);
 // a million corners: whole numbers in, one packed pixel out, no function calls
 for(let y=0,i=0;y<h;y++){const up=(y?y-1:h-1)*w*4,dn=(y<h-1?y+1:0)*w*4,row=y*w*4;for(let x=0;x<w;x++,i++){const l=(x?x-1:w-1)*4,r=(x<w-1?x+1:0)*4,nx=(s[row+l]-s[row+r])*k,ny=(s[dn+x*4]-s[up+x*4])*k,q=127.5/Math.sqrt(nx*nx+ny*ny+1);
  D[i]=4278190080|(q+128)<<16|(ny*q+128)<<8|(nx*q+128)}}
 g.putImageData(o,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;return t}
