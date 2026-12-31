// The shop window of the new cast: skeleton, Hattie's material and face, poses. See view.html beside it.
import * as THREE from 'three';import {T} from './cast.js';import {forge} from './forge.js';import {PARENT,BONES} from './body.js';import * as SKIN from './skin.js';import {place,Face} from './face.js';import {PRESETS,defaultOf,RACES,sanitize,randomLook} from '../look.js';
/** 'Kenneth', 'bear', '{"race":"cat",…}', 'bear;hat=crown;build=tiny', '#123' (dice) -> a look. */
export function lookOf(t){t=t.trim();if(t[0]==='{')return sanitize(JSON.parse(t));const[n,...o]=t.split(';'),k=n.toLowerCase().replace(/[^a-z#0-9]/g,''),base=n[0]==='#'?randomLook(+n.slice(1),'any'):PRESETS.find(p=>p.name.toLowerCase().replace(/[^a-z]/g,'')===k)||(RACES[k]?defaultOf(k):k==='person'?defaultOf('human'):null);if(!base)throw new Error('no look called '+n);const l={...base};for(const x of o){const[a,b]=x.split('=');l[a]=b}return sanitize(l)}
export {T};
const X=new THREE.Vector3(1,0,0),V=new THREE.Vector3(),Q=new THREE.Quaternion();
/** A living toy: {root, mesh, bone(name), pose(name), lv(0|1|2), log}. */
export function toy(look,team){const o=forge(look,team,undefined,true),{J,F,L,def,log}=o,geo=o.G.map(SKIN.geometry),U=SKIN.knobs(),bones=BONES.map(b=>{const g=new THREE.Bone();g.name=b;return g}),by=Object.fromEntries(BONES.map((b,i)=>[b,bones[i]]));for(const b of BONES){const p=PARENT[b];if(p){by[p].add(by[b]);by[b].position.set(...J[b].map((v,i)=>v-J[p][i]))}}place(U,F);
 const[mesh,pile]=SKIN.wear(geo,U),root=new THREE.Group();root.add(by.root,mesh);if(pile)root.add(pile);root.updateMatrixWorld(true);const sk=new THREE.Skeleton(bones);mesh.bind(sk);pile?.bind(sk);SKIN.dress(mesh,pile,geo,0,5,U);const mind=F?new Face(U,F,1):null;mind?.update(.016);
  const A={root,mesh,log,L,by,J,def,mind,U,info:o.info,lv(i){SKIN.dress(mesh,pile,geo,i,i?0:5,U);if(i>1)U.uDetail.value=0;return A},
  /** A mood of face.js, held: 'happy', 'angry', … */ mood(m){if(mind){mind.stay=m;for(let i=0;i<40;i++)mind.update(.02)}return A},pose(n){(POSES[n]||POSES.stand)(A);root.updateMatrixWorld(true);return A},
  /** arm: down = lowered to the side, fwd = swung forward, out = twist; bend = elbow. */
  arm(s,down,fwd,bend,tw=0,hx=0,hz=0){const r=s==='R'?1:-1,a=by['arm'+s];a.quaternion.setFromEuler(new THREE.Euler(fwd,0,-r*down,'XYZ'));if(tw)a.quaternion.multiply(Q.setFromAxisAngle(V.set(.6525*r,-.7578,0),tw*r));by['elbow'+s].quaternion.setFromAxisAngle(V.set(.7578,.6525*r,0).normalize(),bend);by['hand'+s].rotation.set(hx,0,hz*r)},
  leg(s,x,z,knee,foot=0){const r=s==='R'?1:-1;by['leg'+s].rotation.set(x,0,z*r);by['knee'+s].rotation.x=-knee;by['foot'+s].rotation.x=foot},
  rot(b,x,y=0,z=0){by[b].rotation.set(x,y,z)},lids(l,r=l){if(!mind)return;mind.shut=0;mind.blink=9;for(let i=0;i<30;i++)mind.update(.02);const v=U.uLid.value;if(l>1)v.x=1.02,v.z=.5;if(r>1)v.y=1.02,v.w=.5}};return A}
const POSES={bind(){},
 stand(A){A.arm('R',.5,.08,.25);A.arm('L',.5,.08,.25);A.lids(.12)},
 // a wave with the hips out: hello, take me home
 hero(A){A.by.root.position.y=0;A.rot('hips',0,0,.07);A.by.hips.position.x+=.03;A.rot('body',-.03,.1,-.05);A.rot('chest',.02,.12,-.1);A.rot('head',-.02,-.1,.16);A.arm('R',-.75,.2,1.35,1.35,.1,.1);A.arm('L',-.36,-.2,1.6,-1.4,0,.3);A.leg('L',.04,.05,.06);A.leg('R',.12,.2,.2,.05);A.by.footR.rotation.y=-.35;A.rot('earL',0,0,.05);A.lids(.02);A.rot('tail',0,.1,.1)},
 run(A){A.by.hips.position.y+=.03;A.rot('hips',-.08,-.18,0);A.rot('body',-.16,.05,0);A.rot('chest',-.1,.3,0);A.rot('head',.22,-.2,.03);A.arm('R',.42,-.95,1.45);A.arm('L',.42,.95,1.55);A.leg('R',1.05,.0,1.0,.1);A.leg('L',-.7,.0,.85,-.35);A.rot('tail',-.35,.2,.1);A.lids(-.05)},
 // fists on the hips, chest out
 proud(A){A.rot('hips',0,.1,-.05);A.rot('body',.05,0,.03);A.rot('chest',.08,-.1,.04);A.rot('head',.08,-.12,-.08);A.arm('R',-.38,-.12,1.6,-1.45,0,.35);A.arm('L',-.38,-.12,1.6,-1.45,0,.35);A.leg('L',.05,.16,.05);A.leg('R',.02,.1,.03);A.by.footL.rotation.y=.4;A.by.footR.rotation.y=-.25;A.lids(.16)},
 // both arms up, one knee up: won
 cheer(A){A.by.hips.position.y+=.05;A.by.root.position.y=.09;A.rot('hips',.04,.12,-.05);A.rot('body',.06,0,0);A.rot('chest',.1,.05,.06);A.rot('head',.0,-.05,.12);A.arm('R',-1.35,.15,.75,1.5);A.arm('L',-1.2,.2,1.0,1.5);A.leg('L',1.15,.12,1.35,.2);A.leg('R',-.12,.05,.25,-.35);A.rot('tail',.2,.2,.3);A.lids(-.05)},
 // points at you
 point(A){A.rot('hips',0,-.22,.04);A.rot('chest',.02,-.3,0);A.rot('head',-.05,.42,-.1);A.arm('R',.2,1.25,.18,.3);A.arm('L',.4,-.35,1.2,-.5);A.leg('L',.28,.06,.15);A.leg('R',-.25,.08,.2,.1);A.rot('tail',-.2,-.2,.1);A.lids(.08,.2)},
 // both elbows sharply bent: the rubber test
 bend(A){A.arm('R',.35,.5,1.9);A.arm('L',.5,.15,1.15);A.rot('head',.05,.25,0);A.rot('chest',0,.12,0);A.leg('L',.9,.05,1.2);A.lids(.0)},
 blink(A){POSES.hero(A);A.lids(1.95)},wink(A){POSES.hero(A);A.lids(.12,1.95)}};
/** For the dev viewer: ?kind=obj&file=characters/toy/show.js&arg=Kenneth */
export default function(kit,arg='human'){return toy(lookOf(arg)).pose('hero').root}
