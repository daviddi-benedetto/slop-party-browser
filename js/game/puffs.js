// Little toy clouds, sparks and crumbs that come out of your own gun while it reloads. They live in the same space as the gun (camera space), one draw call per person, nothing is made while playing.
import * as THREE from 'three';import {rand,TAU} from '../util.js';
/** n pieces, colour (more than 1 = glows), size from and to (m), speed (m/s) out and up, life s, pull = gravity (minus = rises), drag. */
export const PUFF={
 steam:{n:10,c:[.95,.98,1.02],r0:.0035,r1:.0155,v:.24,up:.15,life:.46,pull:-.22,drag:4.5},
 smoke:{n:6,c:[.3,.31,.34],r0:.004,r1:.019,v:.16,up:.12,life:.55,pull:-.2,drag:4},
 dust:{n:7,c:[.86,.76,.6],r0:.004,r1:.013,v:.34,up:.05,life:.32,pull:.1,drag:6},
 spark:{n:9,c:[5,2.9,.8],r0:.0034,r1:.0006,v:.75,up:.3,life:.3,pull:2.6,drag:1.5},
 crumb:{n:8,c:[1.1,.82,.3],r0:.0062,r1:.0035,v:.42,up:.45,life:.55,pull:2.6,drag:.8},
 goo:{n:7,c:[.35,1.1,.2],r0:.0075,r1:.003,v:.36,up:.32,life:.5,pull:2.4,drag:1},
 frost:{n:9,c:[.95,1.25,1.5],r0:.0036,r1:.013,v:.24,up:-.02,life:.5,pull:.25,drag:4},
 ember:{n:9,c:[5,1.5,.3],r0:.0042,r1:.0008,v:.26,up:.3,life:.6,pull:-.35,drag:2}};
const N=44,M=new THREE.Matrix4(),W=new THREE.Color();let geo=null,mat=null;
export class Puffs{
 constructor(root){geo||=new THREE.IcosahedronGeometry(1,2);mat||=new THREE.MeshStandardMaterial({roughness:1,metalness:0,emissive:0xffffff,emissiveIntensity:.06});
  const m=this.mesh=new THREE.InstancedMesh(geo,mat,N);m.name='puffs';m.setColorAt(0,W.setRGB(1,1,1));m.frustumCulled=m.castShadow=m.receiveShadow=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);for(let i=0;i<N;i++)m.setMatrixAt(i,M.makeScale(0,0,0));m.visible=false;root.add(m);
  this.P=new Float32Array(N*13);this.next=0;this.live=0}                                                            // x y z vx vy vz age life r0 r1 pull drag on
 /** kind = a name above; p = where (camera space), k = how big (1), c = colour (0xffd23a) instead of its own. */
 burst(kind,p,k=1,c=null){const s=PUFF[kind];if(!s)return;const n=Math.round(s.n*Math.min(1.4,.6+.4*k)),A=this.P,m=this.mesh;if(c!=null)W.setHex(c);else W.setRGB(...s.c);
  for(let i=0;i<n;i++){const q=this.next;this.next=(q+1)%N;const j=q*13,a=(i+rand())/n*TAU,e=rand(-.5,1),v=s.v*rand(.5,1.15)*k,h=Math.sqrt(1-e*e*.8);A[j]=p.x+Math.cos(a)*s.r0;A[j+1]=p.y+rand(-1,1)*s.r0;A[j+2]=p.z+Math.sin(a)*s.r0;
   A[j+3]=Math.cos(a)*h*v;A[j+4]=e*v*.7+s.up*rand(.6,1.2);A[j+5]=Math.sin(a)*h*v*.6;A[j+6]=-i*.006;A[j+7]=s.life*rand(.65,1.1);const g=rand(.65,1.25)*Math.sqrt(k);A[j+8]=s.r0*g;A[j+9]=s.r1*g;A[j+10]=s.pull;A[j+11]=s.drag;A[j+12]=1;m.setColorAt(q,W)}
  this.live=1;m.instanceColor.needsUpdate=true}
 clear(){if(!this.live)return;for(let i=0;i<N;i++)this.P[i*13+12]=0;this.live=0;this.mesh.visible=false}
 update(dt){if(!this.live)return;const A=this.P,m=this.mesh;let live=0;
  for(let i=0;i<N;i++){const j=i*13;if(!A[j+12]){m.setMatrixAt(i,M.makeScale(0,0,0));continue}const t=A[j+6]+=dt,u=t/A[j+7];if(u>=1){A[j+12]=0;m.setMatrixAt(i,M.makeScale(0,0,0));continue}live=1;if(t<0){m.setMatrixAt(i,M.makeScale(0,0,0));continue}
   const f=Math.exp(-A[j+11]*dt);A[j+3]*=f;A[j+4]=A[j+4]*f-A[j+10]*dt;A[j+5]*=f;A[j]+=A[j+3]*dt;A[j+1]+=A[j+4]*dt;A[j+2]+=A[j+5]*dt;
   const grow=1-(1-u)**3,r=(A[j+8]+(A[j+9]-A[j+8])*grow)*Math.min(1,(1-u)*2.6);M.makeScale(r,r,r);M.setPosition(A[j],A[j+1],Math.min(A[j+2],-.1));m.setMatrixAt(i,M)}
  this.live=live;m.visible=!!live;m.instanceMatrix.needsUpdate=true}
}
