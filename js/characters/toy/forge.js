// One look in, one finished toy out: plain numbers, ready for the graphics card. Runs in the worker (worker.js); in the page only where workers do not run. By Tobias.
import {make} from './cast.js';import {build} from './sew.js';import {warpOf,warp,jointsOf} from './warp.js';import {moved} from './face.js';import {pack,sheetData} from './sheet.js';import {B} from './body.js';
/** How high the bare skull reaches in today's game (people 1.66, small ones 1.58, animals 1.54 to 1.72; the game shoots at a body of 1.65). */
export const TALL=1.65,SMALL=1.6;
export {sheetData};
export function forge(look,team,levels,raw){const t0=performance.now(),log={},def=make(look,team),h=def.face,top=Math.max(def.info.skullTop,(def.info.eye||0)+(h?.r||0)*1.05),W0=warpOf(def.shape);
 // the same size as today's toys: the skull ends where the hit test thinks it ends
 def.shape={...def.shape,size:(def.look.build==='tiny'&&!def.info.wild?SMALL:TALL)/W0.at('head',[0,top,0])[1]};const W=warpOf(def.shape);
 const L=build(def,levels,log);for(const l of L)warp(l,W);const F=moved(def.face,p=>W.at('head',p)),J=jointsOf(W,def.joints),far=L[L.length-1],P=far.position,I=far.skinIndex,S=far.skinWeight;
 // what the game wants to know about it: how thick lying down, how far the belly sticks out, which bones are used, how long ears and tail are, how high it is with its hat
 const used=new Array(def.bones.length).fill(0),n=P.length/3,hip=J.hips[1],sh=J.armR[1];let front=0,back=0,head0=9,head1=-9,high=0,tail=0,ears=0,tailUp=0,tailBack=0,nt=0;for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2],b=I[i*4];for(let j=0;j<4;j++)if(S[i*4+j]>.2)used[I[i*4+j]]++;high=Math.max(high,y);
  if(b===B.tail||b===B.tail2){tail=Math.max(tail,Math.hypot(x-J.tail[0],y-J.tail[1],z-J.tail[2]));tailUp+=y-J.tail[1];tailBack+=z-J.tail[2];nt++}else if(b===B.earL)ears=Math.max(ears,Math.hypot(x-J.earL[0],y-J.earL[1],z-J.earL[2]));
  else if(b===B.head&&Math.abs(x)<.1&&y>J.head[1]+.12){head0=Math.min(head0,z);head1=Math.max(head1,z)}else if(y>hip&&y<sh&&Math.abs(x)<.2){front=Math.max(front,-z);back=Math.max(back,z)}}
 const eye=F?F.ey:W.at('head',[0,def.info.eye||1.2,0])[1],G=L.map((l,i)=>pack(l,F,i));
 return{G,F,J,info:{...def.info,skullTop:W.at('head',[0,def.info.skullTop,0])[1],eye,front,back,skull:Math.min(.36,(head1-head0)/2),used,high,tail,ears,fold:nt&&tailBack>0?Math.atan2(tailBack,Math.abs(tailUp))*(tailUp<0?1:-1):0,scale:W.k,race:def.look.race,ankle:J.footR[1]},ms:performance.now()-t0,tris:L.map(l=>l.tris),...(raw?{L,def,log}:{})}}
export const loads=o=>{const t=[];for(const l of o.G)for(const k in l)if(l[k]?.buffer&&!t.includes(l[k].buffer))t.push(l[k].buffer);return t};
