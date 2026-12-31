// A match on film for reviewers: a bot plays your toy, a picture every few seconds of play and a burst of four when you hit somebody.
//   node tools/tests/film.mjs Castle,Suburb rounds /tmp/film/ [pictures 12] [bursts 2] [w 1280] [h 720] [extra=&q=ultra]     Zombies: mode zombies
import {start} from './lib.mjs';import fs from 'fs';const [ms='Castle',mode='rounds',D='/tmp/film/',N=12,B=2,w=1280,h=720,extra='&q=ultra']=process.argv.slice(2),maps=ms.split(',');fs.mkdirSync(D,{recursive:true});
const g=await start(`index.html?auto=${maps[0]}&mode=${mode}&bots=5${extra}`,{w:+w,h:+h}),p=g.p,clean=()=>g.flush().filter(l=>!/404/.test(l));console.log('boot',g.boot,clean());
for(const map of maps){const t0=Date.now(),log=[];
 if(map!==maps[0])await p.evaluate(async([map,mode])=>{await M_play({mode,map,bots:5,difficulty:'normal',target:20,team:0})},[map,mode]);
 await p.evaluate(()=>{self.__brain=new M.bot.Bot(G.me,'normal');self.__hits=0;if(!self.__heard){self.__heard=1;bus.on('hit',e=>{if(e.a===G.me)self.__hits++})}
  self.__go=s=>run(s,1/30,()=>{if(G.phase==='play'&&!G.me.bot&&G.me.alive)G.me.bot=self.__brain;if(G.match?.draft&&G.me._m?.hand&&G.match.draft.left<9.5)M.mat.pickCard(G.me,G.me._m.hand[0])});self.__go(5)});
 let bursts=0;for(let i=0;i<+N;i++){const r=await p.evaluate(burst=>{let k=0;const h0=self.__hits;self.__go(1.2+Math.random()*2.5);while(burst&&self.__hits===h0&&k++<150)self.__go(1/30);return[Math.round(G.match?.time||0),G.phase,G.me.weapon?.id,Math.round(G.me.hp),G.match?.draft?'draft':'',self.__hits-h0]},bursts<+B&&i%3===1);
  const n=String(i).padStart(2,'0');await g.shot(`${D}${map}-${mode}-${n}.jpg`);log.push(n+':'+r.join('/'));
  if(r[5]&&bursts<+B&&i%3===1){bursts++;for(let j=1;j<4;j++){await p.evaluate(()=>self.__go(1/12));await g.shot(`${D}${map}-${mode}-${n}-burst${j}.jpg`)}}}
 console.log(map,mode,Math.round((Date.now()-t0)/1e3)+' s',log.join(' '),clean())}
await g.b.close();
