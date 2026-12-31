// Frame clock on pretend screens (sharpness control: pacer.mjs). No browser needed: node --import ./tools/tests/three-node.mjs would be overkill, so state.js is stubbed.
import fs from 'fs';import path from 'path';const root=path.resolve(import.meta.dirname,'../..');globalThis.self=globalThis;globalThis.document={hidden:false};let now=0;const perf={now:()=>now};
const util=await import(root+'/js/util.js');let src=fs.readFileSync(root+'/js/bench.js','utf8').replace(/^import .*$/gm,'');const {FrameClock}=new Function('G','bus','clamp','performance','OLD','PHONE',src.replace(/export /g,'')+';return {FrameClock}')({},util.bus,util.clamp,perf,()=>false,false);
let bad=0;const ok=(c,t)=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+t)};
// --- clock: even beat, right speed, no shiver
for(const [hz,limit,want] of [[60,'60',60],[59.94,'60',60],[75,'60',75],[120,'60',60],[144,'60',72],[165,'60',82.5],[240,'60',60],[60,'120',60],[144,'120',144],[240,'120',120],[144,'display',144],[50,'60',50]]){
 const c=new FrameClock();let t=1000,sum=0,n=0,t0=0,last=0,gaps=[],dts=[];for(let i=0;i<hz*12;i++){t+=1000/hz+(i%97===50?1000/hz:0);const jit=(Math.sin(i*7.1)*.35);const d=c.next(t+jit,limit);if(i<hz*3){t0=t;sum=0;continue}if(d){sum+=d;n++;if(last){gaps.push(t-last);dts.push(d*1000)}last=t}}
 const g=[...gaps].sort((a,b)=>a-b),fps=1000/g[g.length>>1],usual=dts.filter((d,i)=>Math.abs(gaps[i]-g[g.length>>1])<.5),spread=Math.max(...usual)-Math.min(...usual),drift=Math.abs(sum-(t-t0)/1000);
 ok(Math.abs(fps/want-1)<.01&&spread<.7&&drift<.06,`${hz} Hz, limit ${limit}: ${fps.toFixed(1)} a second, step varies ${spread.toFixed(2)} ms, clock off by ${(drift*1000).toFixed(0)} ms in 9 s`)}
// (sharpness control: pacer.mjs)
process.exit(bad?1:0);
