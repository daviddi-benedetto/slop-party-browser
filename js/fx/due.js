// The moving things' shadow map (engine.js, sunLive) is a whole big picture of its own. Does it have to be drawn anew for this picture?
// Only when somebody would see that it is late: a body's shadow may lie at most LAG of the picture's height behind its feet (12 dots of 1200), and no map serves more than MOST pictures. A runner within about 9 m therefore gets a fresh one every time;
// with everybody far away, walking or standing, every second or third is enough. A turn or a step of the camera always brings a new one, or the box would no longer lie where you look.
// ?old=toyrate = every picture, as it was.
import {G} from '../game/state.js';import {OLD} from '../util.js';
const ALWAYS=OLD('toyrate'),LAG=.01,MOST=3,REST=.25,at=new Float32Array(6);let late=0,held=99;
/** Counts for tests: maps drawn, pictures asked. */
export const count={drawn:0,asked:0};
/** cam = the eye, dt = seconds since the last picture. */
export function due(cam,dt){count.asked++;if(ALWAYS){count.drawn++;return true}const e=cam.matrixWorld.elements,f=.5*cam.projectionMatrix.elements[5],w=1/cam.projectionMatrix.elements[0],L=G.actors;let most=0;
 for(let i=0;i<L.length;i++){const a=L[i],p=a.pos,v=a.vel;if(!p||!v||a===G.me)continue;const x=p.x-e[12],y=p.y+1-e[13],z=p.z-e[14],d=-(x*e[8]+y*e[9]+z*e[10]);if(d<-3||Math.abs(x*e[0]+y*e[1]+z*e[2])>Math.max(0,d)*w+4)continue;/* outside of the picture, and its shadow too */const s=(a.alive?REST:3)+Math.hypot(v.x,v.y,v.z),k=s/Math.max(1.5,Math.hypot(x,y,z));if(k>most)most=k}
 late+=most*dt*f;held++;
 if(held<MOST&&late<=LAG&&(e[12]-at[0])**2+(e[13]-at[1])**2+(e[14]-at[2])**2<.25&&e[8]*at[3]+e[9]*at[4]+e[10]*at[5]>.995)return false;
 late=0;held=0;at[0]=e[12];at[1]=e[13];at[2]=e[14];at[3]=e[8];at[4]=e[9];at[5]=e[10];count.drawn++;return true}
