// Two things three.js does again in every picture though nothing changed. Both cost the processor only; the picture is the same.
// 1. Places: it works out where every thing is, also what nobody sees and what never moves (Suburb: 2286 things, 778 of them shown). Here hidden things wait until they show, and the solid arena is done once. ?old=still
// 2. Corners: copies in several places that share one shape each have their own list of places, so the card is told again before every draw how to read all of it (Suburb: 214 of 1900 calls a picture). With a shape object of their own (the same data, nothing twice on the card) it remembers. ?old=copies
import * as THREE from 'three';import {OLD} from './util.js';
const P=THREE.Object3D.prototype,still=OLD('still'),shared=OLD('copies');let lean=false;
const was=P.updateMatrixWorld;
/** The same sums as three.js. Only while a whole scene is walked (lean) are hidden branches left out; they are marked, so everything below them is done again as soon as they show. */
function places(force){if(!lean)return was.call(this,force);
 if(this.matrixAutoUpdate)this.updateMatrix();
 if(this.matrixWorldNeedsUpdate||force){if(this.matrixWorldAutoUpdate===true){if(this.parent===null)this.matrixWorld.copy(this.matrix);else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)}this.matrixWorldNeedsUpdate=false;force=true}
 const c=this.children;for(let i=0,l=c.length;i<l;i++){const q=c[i];if(q.visible===false)q.matrixWorldNeedsUpdate=true;else q.updateMatrixWorld(force)}}
if(!still)P.updateMatrixWorld=places;
/** This scene is walked once a picture and may leave out what is hidden. */
export function light(scene){if(still)return;scene.updateMatrixWorld=function(force){lean=true;try{places.call(this,force)}finally{lean=false}}}
const rest=()=>{};
/** A branch that never moves again: worked out now, never after. Showing and hiding its parts is fine. */
export function freeze(root){if(still)return;root.updateWorldMatrix(true,true);root.updateMatrixWorld=rest}
/** The same corners under a shape object of their own. */
export function own(g){if(shared)return g;const c=new THREE.BufferGeometry();for(const k in g.attributes)c.attributes[k]=g.attributes[k];c.index=g.index;for(const x of g.groups)c.groups.push(x);c.drawRange=g.drawRange;c.boundingSphere=g.boundingSphere;c.boundingBox=g.boundingBox;c.userData=g.userData;c.name=g.name;return c}
/** The other half of "send" in vendor/three.module.js: the shaders read lamps, sun and sky light from four rows of numbers, which go out once per program and view. Same numbers, same sums. ?old=send
 *  Call it last, when all other changes to the light code are in. A shader of our own that wants the sun writes SUN_DIR and SUN_COL. */
export function rowLamps(SC){if(OLD('send'))return;const P='lights_pars_begin',F='lights_fragment_begin',swap=(k,a,b)=>{const s=SC[k],t=s.replace(a,b);if(s===t)console.error('still: three.js light code changed: '+a);SC[k]=t};
 swap(P,'uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];','');swap(P,'uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];','');
 swap(P,'uniform PointLight pointLights[ NUM_POINT_LIGHTS ];','uniform vec4 slopLampP[ NUM_POINT_LIGHTS ];\nuniform vec4 slopLampC[ NUM_POINT_LIGHTS ];\nuniform float slopLit;');
 SC[P]='#if ( NUM_DIR_LIGHTS + NUM_HEMI_LIGHTS ) > 0\nuniform vec3 slopDir[ NUM_DIR_LIGHTS + NUM_HEMI_LIGHTS ];\nuniform vec3 slopCol[ NUM_DIR_LIGHTS + NUM_HEMI_LIGHTS * 2 ];\n#endif\n#define SUN_DIR slopDir[ 0 ]\n#define SUN_COL slopCol[ 0 ]\n'+SC[P];
 swap(F,/directionalLights\[( ?\w+ ?)\]/g,'DirectionalLight(slopDir[$1],slopCol[$1])');const U='UNROLLED_LOOP_INDEX';
 swap(F,/hemisphereLights\[ i \]/g,`HemisphereLight(slopDir[ NUM_DIR_LIGHTS + ${U} ],slopCol[ NUM_DIR_LIGHTS + ${U} * 2 ],slopCol[ NUM_DIR_LIGHTS + ${U} * 2 + 1 ])`);
 SC[F]=SC[F].replace(/pointLights\[ i \]\.position/g,'slopLampP[ i ].xyz').replace(/pointLights\[ i \]\.distance/g,'slopLampP[ i ].w').replace(/pointLights\[ i \]\.color/g,'slopLampC[ i ].xyz').replace(/pointLights\[ i \]\.decay/g,'slopLampC[ i ].w');
 swap(F,/pointLights\[ i \]/g,'PointLight(slopLampP[ i ].xyz,slopLampC[ i ].xyz,slopLampP[ i ].w,slopLampC[ i ].w)')}
