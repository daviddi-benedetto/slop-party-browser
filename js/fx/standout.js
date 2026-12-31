// So you never lose a rival in the middle of a fight, however fast it gets (the owner: "they just blur into the environment").
// A map is as colourful as the toys, so colour alone hides them. Three things set every other player apart, on every map and at every distance:
//   a line in their own team colour around the whole toy, always the same few dots of the SCREEN wide, so somebody far away gets as clear an outline as somebody near;
//   the toy itself carries a little light of its own, so it never sinks into the shade (a lot in the dark palace, hardly any in the sun);
//   whoever hit you or was hit by you a moment ago wears a thicker line for a while: turn round after a dash and you know at once who it was.
// It is a skin turned inside out (one draw call per toy, the light version of its shape; the new cast: exactly the shape that is drawn), slipped a hand's width behind the toy: walls and boxes in front hide it like the toy itself, nobody shines through anything.
// It goes out with a knockout: no line = nobody to shoot at. Measured by tools/tests/standout.mjs.
import * as THREE from 'three';import {G} from '../game/state.js';import {bus,clamp} from '../util.js';
const W=3,PHONE=1.3,BACK=.14,CLOSE=[1,4],LOOSE=.009,HOT=2.6,FIRE=.75,FILL=.12,RIM=.6;      // width in dots of a 1080p picture; on a phone's small screen that much wider; metres behind the toy; how near it gets thinner; metres of slack up close for the old toys, where the full toy is a little rounder than its light version; seconds a fight is remembered and how much thicker that is; own light: everywhere / at the edge
const LEVEL={off:0,normal:1,strong:1.5};      // settings, Game, Player outline
/** One switch for tests: on 0..1.6, everything else as above. */
export const STAND=G.stand={on:1,w:W,fill:FILL,rim:RIM};
const VERT=`#include <common>
#include <skinning_pars_vertex>
attribute vec3 aOut;uniform float uW,uSlack;
#ifdef TOY
attribute vec4 aSurf;uniform float uFull;
#endif
void main(){
#include <skinbase_vertex>
vec3 objectNormal=aOut;
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vec4 p=modelViewMatrix*vec4(transformed,1.);float d=max(.05,-p.z);

#ifdef TOY
float s=aSurf.x<1.5&&aSurf.x>.5||aSurf.x>14.5&&aSurf.x<15.5?aSurf.w/255.*.026*uFull:0.;
#else
float s=uSlack*(1.-smoothstep(7.,16.,d));
#endif
p.xyz+=normalize(normalMatrix*objectNormal)*(uW*d*mix(.6,1.,smoothstep(${CLOSE[0].toFixed(2)},${CLOSE[1].toFixed(2)},d))+(uW>0.?s:0.));
p.xyz*=1.+${BACK.toFixed(2)}/d;gl_Position=projectionMatrix*p;}`,FRAG='uniform vec3 uC;void main(){gl_FragColor=vec4(uC,1.);}';
/** The light version of a toy with one way outward per spot, so the skin opens nowhere when it grows. */
function hullOf(A){if(A.toy)return A.toy.geo[0].body;/* the new cast: the very shape that is drawn, its corners know the way outward (characters/toy/forge.js), so the line lies on the toy like a contour, fur or not */if(A.hull)return A.hull;const g=A.whole,p=g.attributes.position,n=g.attributes.normal,by=new Map(),o=new Float32Array(p.count*3),at=new Array(p.count);
 for(let i=0;i<p.count;i++){const k=Math.round(p.getX(i)*2e3)+'_'+Math.round(p.getY(i)*2e3)+'_'+Math.round(p.getZ(i)*2e3);let e=by.get(k);if(!e)by.set(k,e=[0,0,0]);e[0]+=n.getX(i);e[1]+=n.getY(i);e[2]+=n.getZ(i);at[i]=e}
 if(A.toy)for(let r=0;r<3;r++){const S=new Map(),ix=g.index;for(let i=0;i<ix.count;i+=3)for(let j=0;j<3;j++){const a=at[ix.getX(i+j)],b=at[ix.getX(i+(j+1)%3)];let l=S.get(a);if(!l)S.set(a,l=[0,0,0]);const m=Math.hypot(b[0],b[1],b[2])||1;for(let k=0;k<3;k++)l[k]+=b[k]/m}for(const[e,l]of S){const n=Math.hypot(e[0],e[1],e[2])||1,m=Math.hypot(l[0],l[1],l[2])||1;for(let k=0;k<3;k++)l[k]=e[k]/n*.5+l[k]/m*.5}for(const[e,l]of S)for(let k=0;k<3;k++)e[k]=l[k]}
 for(let i=0;i<p.count;i++){const e=at[i],l=Math.hypot(e[0],e[1],e[2])||1;for(let j=0;j<3;j++)o[i*3+j]=e[j]/l}
 const h=new THREE.BufferGeometry();h.setAttribute('position',p);h.setAttribute('aOut',new THREE.BufferAttribute(o,3));h.setAttribute('skinIndex',g.attributes.skinIndex);h.setAttribute('skinWeight',g.attributes.skinWeight);h.setIndex(g.index);h.boundingSphere=g.boundingSphere;return A.hull=h}
const q={};
/** The team colour as light: full and bright enough for the shade, not so bright that it glows. */
const lineOf=team=>{const c=new THREE.Color(team);c.getHSL(q);return c.setHSL(q.h,Math.max(q.s,.95),clamp(q.l,.5,.6)).multiplyScalar(1.5)};
/** How fresh the fight between two toys is, 1 = this very moment, 0 = over. */
const heat=(a,b)=>{const t=a?._foes?.get(b?.id);return t===undefined?0:clamp(1-(G.time-t)/HOT,0,1)};
bus.on('hit',e=>{if(!e.a||!e.v||e.a===e.v)return;for(const[x,y]of[[e.a,e.v],[e.v,e.a]])(x._foes||=new Map()).set(y.id,G.time)});
bus.on('ko',e=>{e.v?._foes?.clear();for(const a of G.actors||[])a._foes?.delete(e.v?.id)});
/** Give a rig of puppet.js its line. */
export function dress(R,a){const T=!!R.A.toy,U={uW:{value:0},uSlack:{value:LOOSE},uC:{value:lineOf(a.team)}};if(T)U.uFull=R.U.uFull;const m=new THREE.ShaderMaterial({name:'standout',defines:T?{TOY:''}:{},uniforms:U,vertexShader:VERT,fragmentShader:FRAG,side:THREE.BackSide,fog:false,toneMapped:false}),o=new THREE.SkinnedMesh(hullOf(R.A),m);
 o.name='standout';o.castShadow=o.receiveShadow=false;o.boundingSphere=R.A.whole.boundingSphere;
 o.onBeforeRender=(r,s,cam)=>{const H=G.engine?.cell?.y||720,f=heat(G.me,a);      // G.me is whoever's view is being drawn
  U.uW.value=STAND.on*(LEVEL[G.settings?.outline]??1)*STAND.w*(G.phone?PHONE:1)*(1+FIRE*f*(2-f))*clamp(H/1080,.62,2)/H*2*Math.tan(cam.fov*Math.PI/360);m.uniformsNeedUpdate=true};
 R.root.add(o);o.bind(R.sk,new THREE.Matrix4());R.line=o}
/** On or off for this picture: off for the knocked out, at the winners' party and in the menu. */
export function show(R,on){const k=on?STAND.on*(LEVEL[G.settings?.outline]??1):0;if(R.line)R.line.visible=k>0;R.own.value.set(STAND.rim*k,STAND.fill*k)}
STAND.apply=()=>{for(const a of G.actors||[])if(a.puppet?.rig)show(a.puppet.rig,a.alive)};
/** A crumb of the line for the new cast, for the list that the graphics card prepares while loading. */
export function crumb(g,sk){const m=new THREE.ShaderMaterial({name:'standout',defines:{TOY:''},uniforms:{uW:{value:.001},uSlack:{value:0},uC:{value:new THREE.Color(1,1,1)},uFull:{value:0}},vertexShader:VERT,fragmentShader:FRAG,side:THREE.BackSide,fog:false,toneMapped:false}),o=new THREE.SkinnedMesh(g,m);o.bind(sk,new THREE.Matrix4());return o}
