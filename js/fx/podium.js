// The light on the winner: a warm beam from above, a bright pool on the floor and two soft ones for second and third place. The toys themselves are lit by the two lamps of the explosions (blast.js, lend): when the match is over nothing explodes any more.
// One shape, one small program, made behind the loading picture; during the match nothing of it is drawn.
import * as THREE from 'three';import {bus,clamp,easeOutBack} from '../util.js';import * as blast from './blast.js';
const SIDE=1.45,FRONT=.25,BACK=.35,TALL=5.2,WAIT=.3;                  // where match.js, podium() puts the three; -z is towards the camera · how high the beam starts · s of the cut before the light goes on
let mesh=null,mat=null,warm=0,t=-1,who=null,high=0;const at=new THREE.Vector3(),q=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0);
function shape(){const P=[],D=[],I=[],add=(x,y,z,a,b,k)=>{P.push(x,y,z);D.push(a,b,k);return P.length/3-1};
 // the beam: a = from its foot (0) to the lamp (1), b = around, k = 2
 const N=40;for(let i=0;i<=N;i++){const w=i/N*Math.PI*2,c=Math.cos(w),s=Math.sin(w);add(c*1.12,0,-FRONT+s*1.12,0,i/N,2);add(c*.12,TALL,-FRONT+s*.12,1,i/N,2)}for(let i=0;i<N;i++){const j=i*2;I.push(j,j+2,j+1,j+1,j+2,j+3)}
 // the pools: a = from the middle (0) to the rim (1), k = how bright
 for(const[x,z,r,k]of[[0,-FRONT,1.5,1],[SIDE,BACK,1,.42],[-SIDE,BACK,1,.42]]){const m=add(x,.035,z,0,0,k);for(let i=0;i<=32;i++){const w=i/32*Math.PI*2;add(x+Math.cos(w)*r,.035,z+Math.sin(w)*r,1,0,k)}for(let i=1;i<=32;i++)I.push(m,m+i+1,m+i)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('d',new THREE.Float32BufferAttribute(D,3));g.setIndex(I);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,TALL/2,0),4);return g}
export function init(scene){mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,fog:false,uniforms:{k:{value:0},c:{value:new THREE.Color(1,.79,.44)}},
  vertexShader:`attribute vec3 d;varying vec3 vD;varying vec3 vP;varying vec3 vN;void main(){vD=d;vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;vN=normalMatrix*vec3(position.x,0.,position.z+${FRONT.toFixed(2)});gl_Position=projectionMatrix*p;}`,
  fragmentShader:`uniform float k;uniform vec3 c;varying vec3 vD;varying vec3 vP;varying vec3 vN;void main(){float a;if(vD.z>1.5){float f=dot(normalize(vN),normalize(vP));if(f<0.)discard;a=pow(f,1.7)*mix(.26,.8,vD.x*vD.x)*smoothstep(1.,.9,vD.x)*smoothstep(0.,.08,vD.x);}else{float r=1.-vD.x;a=r*r*(3.-2.*r)*.62*vD.z;}gl_FragColor=vec4(c*a*k,1.);}`});   // of the beam only the far side: the winner stands in front of it and stays clear
 mesh=new THREE.Mesh(shape(),mat);mesh.name='winner light';mesh.renderOrder=5;mesh.visible=false;mesh.frustumCulled=false;scene.add(mesh)}
function off(){t=-1;who=null;if(mesh&&!warm)mesh.visible=false;blast.lend?.(null)}
bus.on('levelready',()=>{off();if(!mesh)return;warm=3;mat.uniforms.k.value=0;mesh.scale.setScalar(1e-4);mesh.visible=true});
for(const n of['menu','play'])bus.on(n,()=>{warm=0;off()});
bus.on('matchend',e=>{const p=e?.podium;if(!mesh||!p?.pos)return;warm=0;t=high=0;who=e.winner||null;at.copy(p.pos);mesh.position.copy(at);mesh.rotation.y=p.yaw||0;mesh.scale.setScalar(1);mesh.visible=true;mat.uniforms.k.value=0});
export function update(dt){if(warm>0){if(--warm===0&&t<0)mesh.visible=false;return}if(t<0)return;t+=dt;const x=clamp((t-WAIT)/.35,0,1),k=x<=0?0:Math.max(0,easeOutBack(x));mat.uniforms.k.value=k;
 const L=blast.lend?.(true);if(!L)return;const set=(l,sx,y,sz,col,far,i)=>{l.color.setHex(col);l.position.copy(q.set(sx,y,sz).applyAxisAngle(UP,mesh.rotation.y)).add(at);l.distance=far;l.intensity=i*k};
 high=who?.pos?Math.max(0,who.pos.y-at.y):0;                             // the lamp goes up with a jump: a white toy that jumps into it would burn out
 set(L[0],.4,4+high,-FRONT-2.5,0xffd9a0,8.5,24);set(L[1],0,2.6+high*.5,-3.6,0xffe6c4,9,14)}
export const look={get mesh(){return mesh},get t(){return t}};
