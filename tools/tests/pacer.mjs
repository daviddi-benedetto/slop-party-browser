// Sharpness control on pretend graphics cards: how many pictures come late, before (?old=pacer) and after, and does it pump? No browser. node tools/tests/pacer.mjs
//  The card: cost = share that stays + share that goes with the dots (24% and 76%, measured on an M4), times heavy moments. Pictures wait in line for it, at most two at a time, as in a browser.
import fs from 'fs';import path from 'path';const root=path.resolve(import.meta.dirname,'../..'),src=fs.readFileSync(root+'/js/engine.js','utf8'),a=src.indexOf('export class Pacer{'),b=src.indexOf('/** What the graphics card has to remember',a);if(a<0||b<0)throw Error('class Pacer not found');
const Pacer=new Function(src.slice(a,b).replace('export ','')+';return Pacer')();
let bad=0;const T=1000/60;
/** clock: 'timer' = an answer for every picture · 'fence' = one in eight, a bit late, whole milliseconds · 'none' */
function play(ms,{clock='timer',secs=90,heavy=()=>1,cpu=4,cap=1,old=false,tuned=false,seed=1}={}){let r=seed;const rnd=()=>(r=r*16807%2147483647)/2147483647,P=new Pacer(false,old);
 if(tuned){const f=t=>Math.sqrt(Math.max(0,t*T/ms-.24)/.76);P.scale=Math.max(.7,Math.min(1,Math.floor(f(.72)*50)/50));P.wall=f(.85)>=1?2:Math.max(P.scale,f(.85));P.hold=.5}
 let now=0,free=0,last=0,n=0,late=0,first=0,q=[],end=[],turns=0,dir=0,was=P.scale,low=1,sum=0,lateNow=0;const wait=[];
 while(now<secs*1000){while(end.length&&end[0]<=now)end.shift();if(end.length>=2||n&&now-last<T*cap-1){now+=T;continue}                              // two pictures still in the works: the browser leaves this refresh out
  const dt=now-last||T;last=now;n++;const isLate=dt>T*cap*1.4;if(isLate){late++;if(now<5000)first++}
  const c=ms*(.24+.76*P.scale**2)*[1,.88,.72][P.relief]*heavy(now/1000)*(1+.05*(rnd()-.5))*(rnd()<.004?1.6:1),start=Math.max(free,now+cpu);free=start+c;end.push(free);
  if(clock==='timer')q.push([free+T,c]);else if(clock==='fence'&&n%8===0)q.push([free+1,Math.max(1,Math.round(c+rnd()*1.2))]);let g=0;while(q.length&&q[0][0]<=now)g=q.shift()[1];
  P.step(dt,g,T,.7,true,clock==='fence');if(P.scale!==was){const d=Math.sign(P.scale-was);if(dir&&d!==dir)turns++;dir=d;was=P.scale}low=Math.min(low,P.scale);sum+=P.scale;now+=T}
 return{late:late/n*100,first,turns,changes:P.changes,scale:P.scale,low,mean:sum/n,relief:P.relief}}
const row=(name,o,ms,want)=>{const x=play(ms,{...o,old:true}),y=play(ms,o),z=play(ms,{...o,tuned:true}),f=r=>`${r.late.toFixed(1).padStart(5)}% late, sharp ${(r.mean*100).toFixed(0).padStart(3)}%${r.relief?' relief '+r.relief:''}, ${r.changes} changes, ${r.turns} turns`;const ok=want(y,z,x);if(!ok)bad++;console.log(`${ok?'ok  ':'FAIL'} ${name}\n       before ${f(x)}\n       now    ${f(y)}\n       + tune ${f(z)}`)};
const moments=t=>t>10&&t%15<2?1.4:1;
for(const clock of['timer','fence'])for(const ms of[13,15,18,22]){row(`${clock}: ${ms} ms at full sharpness`,{clock},ms,(y,z,x)=>y.late<=Math.max(1.2,x.late)&&z.late<1&&y.turns<=2&&z.turns<=2);row(`${clock}: ${ms} ms, every 15 s two heavy seconds (x1.4)`,{clock,heavy:moments},ms,(y,z,x)=>y.late<=x.late+.3&&z.late<2&&y.turns<=4&&z.turns<=4)}
for(const clock of['timer','fence']){row(`${clock}: strong card, 8 ms, heavy moments`,{clock,heavy:moments},8,(y,z)=>y.mean>.99&&z.mean>.99);
 row(`${clock}: slow processor (22 ms), card 8 ms`,{clock,cpu:22},8,(y,z)=>y.mean>.97);row(`${clock}: the system shows 30 only (saving power), card 10 ms`,{clock,cap:2},10,(y,z)=>y.mean>.97);
 row(`${clock}: far too slow, 45 ms`,{clock},45,(y,z)=>y.turns<=3)}
row('no clock at all: 18 ms',{clock:'none'},18,(y,z,x)=>y.late<=x.late+.1);
console.log(bad?`${bad} FAILED`:'ok');process.exit(bad?1:0);
