// Reload performances. A gun has no hands, so its reload is a little act by the toy itself: reload3d(t,o,u,x) in its weapon file.
// Here are the tools for writing one, and the table of beats: the moments viewmodel.js gives weight to (kick of the gun, nudge of the eye, sound, puff).
// How to: CONTRACT.md "Reload acts". Nothing in this file makes anything while playing: tracks and throws are constants of the weapon file.
import {TAU} from '../util.js';
/** 0 before a, 1 after b, straight in between. */
export const seg=(t,a,b)=>t<=a?0:t>=b?1:(t-a)/(b-a);
/** How something gets from one place to the next. */
export const EASE={lin:t=>t,io:t=>t*t*(3-2*t),
 in:t=>t*t,hard:t=>t**4,                         // falls, arrives fast (a landing): hard = hangs, then strikes
 out:t=>1-(1-t)**3,snap:t=>1-(1-t)**5,           // leaves fast, arrives softly (a jump)
 wind:t=>t*t*(2.9*t-1.9),                        // steps back first, then goes: anticipation in one key
 back:t=>1+2.9*(t-1)**3+1.9*(t-1)**2,            // shoots past and comes back
 spring:t=>1-Math.exp(-5*t)*Math.cos(t*TAU*1.75)*(1-t*t),   // shoots past, wobbles to rest
 bounce:t=>t<.5?4*t*t:t<.82?1-.22*(1-((t-.66)/.16)**2):1-.06*(1-((t-.91)/.09)**2)};   // falls, hops twice
/** Value of a track at t. K = [[t,value,ease],…], a constant OUTSIDE the function; ease = how it gets to this key from the one before (default io). */
export function track(t,K){let a=K[0];if(t<=a[0])return a[1];for(let i=1;i<K.length;i++){const b=K[i];if(t<b[0]){const e=EASE[b[2]]||EASE.io;return a[1]+(b[1]-a[1])*e((t-a[0])/(b[0]-a[0]))}a=b}return a[1]}
/** Adds a whole move to a pose: M={x:[…track…],y:[…],rx:[…]}. Works on o (the gun) and, with keys x y z rx ry rz s, through part() on a part. */
export function act(o,t,M){for(const k in M)o[k]+=track(t,M[k])}
const P={x:0,y:0,z:0,rx:0,ry:0,rz:0,s:0};
/** The same for a part of the gun: metres and radians away from where it rests, s = extra size (.2 = a fifth bigger). */
export function part(p,t,M){P.x=P.y=P.z=P.rx=P.ry=P.rz=P.s=0;act(P,t,M);p.position.x+=P.x;p.position.y+=P.y;p.position.z+=P.z;p.rotation.x+=P.rx;p.rotation.y+=P.ry;p.rotation.z+=P.rz;if(P.s)p.scale.multiplyScalar(Math.max(.001,1+P.s))}
/** 0, up between a and b, stays 1, down again between c and d: "open while". */
export const hold=(t,a,b,c,d,up=EASE.back,down=EASE.in)=>t<=a||t>=d?0:t<b?up((t-a)/(b-a)):t<=c?1:1-down((t-c)/(d-c));
/** One hump, 0 to 1 to 0. */
export const hump=(t,a,b)=>t<=a||t>=b?0:Math.sin(Math.PI*(t-a)/(b-a));
/** n shakes between a and b, strongest in the middle, -1..1. Give it x.T: a short reload gets fewer shakes instead of a flicker. */
export const rattle=(t,a,b,n,T=1)=>t<=a||t>=b?0:Math.sin((t-a)/(b-a)*TAU*Math.min(n,(b-a)*T*11))*Math.sin(Math.PI*(t-a)/(b-a));
/** What still rings after a hit at a: starts at 0, swings n times a second, gone after about .3 of the reload. */
export const ring=(t,a,n=3)=>t<=a?0:Math.exp(-11*(t-a))*Math.sin((t-a)*n*TAU)*(1-seg(t,.9,1));
/** Part p flies off between a and b and is gone. D=[x,y,z, rx,ry,rz, fall]: speed as metres over the whole flight, turns in radians, fall = how far gravity pulls it (default .5). */
export function throwOut(p,t,a,b,D){if(t<=a)return;const s=(t-a)/(b-a);if(s>=1){p.visible=false;return}p.position.x+=D[0]*s;p.position.y+=D[1]*s-(D[6]??.5)*s*s;p.position.z+=D[2]*s;p.rotation.x+=D[3]*s;p.rotation.y+=D[4]*s;p.rotation.z+=D[5]*s}
/** Part p comes in from F=[x,y,z, rx,ry,rz, hop] and is home at b. Hidden before a. hop = height of an arc on the way. ease 'in' lands hard, 'wind' takes a run-up, 'back' pushes too deep and settles. */
export function bringIn(p,t,a,b,F,ease='in'){if(t<=a){p.visible=false;return}p.visible=true;const s=seg(t,a,b),k=1-EASE[ease](s);p.position.x+=F[0]*k;p.position.y+=F[1]*k+(F[6]||0)*4*s*(1-s);p.position.z+=F[2]*k;p.rotation.x+=F[3]*k;p.rotation.y+=F[4]*k;p.rotation.z+=F[5]*k}

// ---- beats: [t,kind,weight 1,puff,part,colour]
/** What each kind does to the gun: springs dy, dr (muzzle), krz (lean), sq (squash), kz (back), and the eye (metres down). */
export const KICK={
 lift:[.5,1.1,0,.7,0,0],        // it jumps up out of the grip: anticipation
 out:[.6,2.4,1.3,1,0,0],        // something leaves it
 pop:[1.3,3.4,-1.6,2.4,0,.004], // like a toaster
 in:[-.9,-1.6,.9,-1.7,0,-.003], // something is seated
 tick:[-.2,-.4,.6,-.6,0,0],     // a small click, a ratchet
 rack:[.15,1,0,-1.3,1.2,-.003], // pump or bolt slams
 slam:[-1.9,-5,2,-3.4,.5,-.01], // the heavy one
 shake:[.35,.6,3.2,-.4,0,0],hiss:[.25,.7,.4,.9,.2,0],
 home:[-2.1,-7,2.6,-3.6,.6,0]}; // the end: back in its corner, loaded
const known=new Map();
/** A weapon's beats, ready to use: {list, home}. The beat at t 1 (or a plain 'home') is played at the moment the bullets are there. */
export function beatsOf(d){let r=known.get(d);if(r)return r;const all=(d.beats||[]).map(([t,kind,w=1,puff=null,at=null,col])=>({t,kind,w,puff,at,col})).sort((a,b)=>a.t-b.t),last=all.at(-1),home=last?.t>=1?all.pop():{t:1,kind:'home',w:1,puff:null,at:null};known.set(d,r={list:all,home});return r}
/** Guns filled shell by shell: when click i falls (0..1), the same times combat.js counts by. */
export const clickAt=(d,i)=>Array.isArray(d.shells)?(d.shells[0]+i*d.shells[1])/d.reload:.15+i*.7/d.mag;
