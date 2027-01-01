// Does class Fit (js/fit.js) find the right steps on pretend computers? No browser. node tools/tests/fit.mjs
globalThis.location={search:''};globalThis.localStorage={getItem:()=>null,setItem(){}};
const {Fit}=await import('../../js/fit.js');let bad=0;
/** card, proc: what a full picture costs each of them (ms). free: the screen takes a picture whenever it is there. floor: something else holds every picture up that long. */
function play(name,card,proc,people,o,want){const f=new Fit();f.begin(people);if(card>50&&!o.late)f.card=f.ladder.length-(card>83?1:2);/* behind the loading picture, engine.js suit() */let t=0,s=1,sum=0,n=0;const r=()=>(s=s*16807%2147483647)/2147483647,len=o.len||180,q=o.screen||16.67;
 while(t<len){const c=f.caps,w=f.work,x=o.calm?1+.06*(r()-.5):1+.25*Math.sin(t/7)+.15*(r()-.5),p=proc*(1-.11*(w.thrift||0));let g=card*((c.ao===1?.95:c.ao===0?.86:1)-(c.dof===0?.12:0)-(c.glow||0)*.03)*(.25+.75*f.sharp**2);g=Math.max(g,o.floor||0);
  const ms=Math.max(q,Math.max(g,p)*x);f.see(ms,p*x,Math.max(q,16.67));t+=ms/1000;if(t>len-60){sum+=ms;n++}}
 const fps=1e3*n/sum,ok=want(f,fps);if(!ok)bad++;console.log((ok?'ok   ':'BAD  ')+name.padEnd(44),'full picture',Math.round(1e3/Math.max(q,card,proc,o.floor||0)),'fps, fitted',Math.round(fps),'| card step',f.card,'processor step',f.proc)}
const none=f=>!f.card&&!f.proc;
play('a strong computer keeps everything',5,4,1,{},none);play('a slow screen (30 Hz, battery saver)',14,7,1,{screen:33.3},none);play('a quick screen (120 Hz)',10,5,1,{screen:8.33},none);
play('small laptop, 21 ms',21,7,1,{},(f,v)=>v>56&&f.sharp>.8&&!f.proc||v>56&&f.sharp>.8);play('weak chip, 30 ms',30,8,1,{},(f,v)=>v>50);play('very weak chip, 60 ms',60,10,1,{len:260},(f,v)=>v>42);play('old chip, 110 ms',110,14,1,{len:400},(f,v)=>v>22);
play('no graphics card, 600 ms, nothing measured before',600,20,1,{len:120,late:1},(f,v)=>v>4&&f.card===f.ladder.length-1);play('slow processor, 24 ms',12,24,1,{},(f,v)=>v>54&&f.sharp===1);play('both slow, 28 ms',28,28,1,{len:300},(f,v)=>v>45);play('six people, processor 22 ms',14,22,6,{len:300},(f,v)=>v>54&&f.sharp===1);
play('six people, a hair too slow, 18.6 ms',18.6,7,6,{len:400,calm:1},(f,v)=>v>58.5&&f.sharp>.9);play('one person, a hair too slow, 18.2 ms',18.2,7,1,{len:300,calm:1},(f,v)=>v>58.5&&f.sharp===1);play('six people, something else holds it at 57',14,6,6,{floor:17.5,len:400,calm:1},f=>f.sharp===1);
play('something else is slow: never softer for nothing',14,6,1,{floor:30,len:300},f=>f.sharp>.8);
/** A browser that takes as long as it likes, whatever is drawn (Safari on a MacBook: 21.5 ms, single seconds between 18 and 30). 40 fights of five minutes: how much of the time is the picture softer for nothing? */
{let soft=0,all=0,ends=0;for(let k=1;k<=40;k++){const f=new Fit();f.begin(1);let t=0,s=k*7919,sec=-1,m=21.5;const r=()=>(s=s*16807%2147483647)/2147483647;while(t<300){if((t|0)!==sec){sec=t|0;m=21.5*(1+(r()+r()+r()-1.5)*.28)}f.see(m,4,16.67);t+=m/1000;all+=m;if(f.sharp<1)soft+=m}if(f.ladder[(f.saved[1]||[0])[0]].sharp)ends++}
 const ok=ends<=2&&soft/all<.12;if(!ok)bad++;console.log((ok?'ok   ':'BAD  ')+'a browser with moods keeps its sharpness       soft',(soft/all*100).toFixed(1)+'% of the time,',ends,'of 40 fights end soft')}
console.log(bad?bad+' BAD':'all fine');process.exit(bad?1:0);
