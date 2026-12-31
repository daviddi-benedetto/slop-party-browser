// Every card in every view: do the cards keep their shape, stay inside the picture, fill it, and do all their words fit?
//   node tools/tests/draftfit.mjs            all three parts: 1 where the cards lie, 2 the words by sums with the real letters (both without a browser, a second), 3 the words as the shared browser on port 8123 really sets them
//   node tools/tests/draftfit.mjs --quick    parts 1 and 2
// Ends with 1 if anything is wrong. Run it after a new card, a new weapon, or a change to ui/draft.js or the fonts.
import './nodegame.mjs';import {createRequire} from 'module';
const ROOT=new URL('../../',import.meta.url),{createCanvas,GlobalFonts}=createRequire('/opt/node-tools/node_modules/x.js')('@napi-rs/canvas');for(const [f,n] of[['Fredoka','Fredoka'],['LilitaOne','Lilita One']])GlobalFonts.registerFromPath(new URL(`fonts/${f}.ttf`,ROOT).pathname,n);
const pen=createCanvas(8,8).getContext('2d'),plain=document.createElement;document.createElement=t=>t==='canvas'?{...plain(t),getContext:()=>pen}:plain(t);      // the game measures words with a canvas: here it gets one that knows the letters
const {WEAPONS,loadWeapons}=await import(ROOT+'js/weapons/index.js');await loadWeapons();const S=await import(ROOT+'js/game/stats.js'),{init,spread,tell,CARD}=await import(ROOT+'js/ui/draft.js'),RATIO=5/7;self.__calm=new Promise(()=>{});await init(document.createElement('div'));let bad=0;const say=(ok,t)=>{if(!ok){bad++;console.log('  WRONG  '+t)}};
// ---- 1. the plan. [name, view w, view h, height of the whole window, finger?]
const V=[['1080p',1920,1080,1080],['ultrawide',2560,1080,1080],['1440p',2560,1440,1440],['4:3',1280,960,960],['720p',1280,720,720],['phone lying',844,390,390,1],['phone upright',390,844,844,1],['small phone',667,375,375,1],['tablet',1024,768,768,1],
 ['2 people 1080p',960,1080,1080],['4 people 1080p',960,540,1080],['6 people 1080p',640,540,1080],['4 people ultrawide',1280,540,1080],['6 people ultrawide',853,540,1080],['4 people 720p',640,360,720],['6 people 720p',427,360,720]];
console.log('view                 size        '+[2,3,4,5].map(n=>(n+' cards: rows, card, share, words').padEnd(38)).join(''));
let least=1e9,most=0;
for(const [name,W,H,win,T] of V){let line=name.padEnd(20)+(W+'x'+H).padEnd(12);for(const n of[2,3,4,5]){
 const o=spread(n,W,H,win,!!T),g=o.g,room=H-o.bar,text=o.h*o.near*CARD.text/100,share=n*o.w*o.h/(W*H);
 say(Math.abs(o.w/o.h-RATIO)<.001,`${name}, ${n} cards: shape ${(o.w/o.h).toFixed(3)}`);say(o.per*o.w+(o.per+1)*g<=W+.5&&o.rows*o.h+(o.rows+1)*g<=room+.5,`${name}, ${n} cards: outside the view`);say(o.w*o.near<=W-2*g+.5&&o.h*o.near<=room-2*g+.5,`${name}, ${n} cards: the chosen one is outside`);
 say(text>=14.5,`${name}, ${n} cards: words of the chosen card only ${text.toFixed(1)} px`);least=Math.min(least,o.h);most=Math.max(most,o.h*o.near);
 line+=`${o.rows}  ${Math.round(o.w)}x${Math.round(o.h)}  ${Math.round(share*100)}%  ${(o.h*CARD.text/100).toFixed(0)}${o.near>1.04?' > '+text.toFixed(0):''} px`.padEnd(38)}console.log(line)}
console.log(`smallest card ${Math.round(least)} px high, largest ${Math.round(most)} px`);
// ---- 2. the words by sums. Every card with every text it can have (each further copy says something else), every gun with the longest "Swaps your ..."
if(!tell('Vampire',{cards:[]}).line)throw Error('the draft does not know the cards');
const longGuns=Object.keys(WEAPONS).sort((a,b)=>WEAPONS[b].name.length-WEAPONS[a].name.length).slice(0,3),faces=[];for(const c of[...S.CARDS,...S.weaponCards()]){const seen=new Set();for(let k=0;k<(c.weapon?longGuns.length:Math.min(c.max,6));k++){const i=tell(c.id,c.weapon?{gun:longGuns[k],cards:[]}:{cards:Array(k).fill(c.id)}),key=i.line+(i.swap||'');if(!seen.has(key)){seen.add(key);faces.push({i,k,key})}}
 for(const b of S.CARDS)if(S.pairOf?.([b.id],c.id)){const i=tell(c.id,{cards:[b.id]});faces.push({i,k:0,key:i.line+' / '+i.pair})}}      // beside a card it does something together with
{const em=(t,f)=>{pen.font=f;return pen.measureText(t).width/100},D='700 100px Fredoka',lines=(t,w)=>{let n=0;for(const p of t.split('\n')){let x=0;n++;for(const q of p.split(' ')){const e=em(q,D)*(/^[+\-]?\d/.test(q)?1.16:1);if(e>w)return 99;if(x&&x+.26+e>w){n++;x=e}else x+=(x?.26:0)+e}}return n};
 const top=CARD.edge+CARD.window+1.6+CARD.head+CARD.name+CARD.rule,room=100-CARD.edge*1.15-CARD.foot-top,L=[];
 for(const {i,k,key} of faces){const t=CARD.text*1.14,h=(i.big?CARD.number*.95:0)+lines(i.rest,CARD.column/CARD.text)*t+(i.swap||i.pair?lines(i.swap||i.pair,CARD.column/CARD.text/.9)*t*.9:0),name=em(i.name,"100px 'Lilita One'")*CARD.name,tag=(em(i.label,D)+1.9)*CARD.tag,at=`${i.id} (${k} held) "${key.replace(/\n/g,' / ')}"`;L.push([room-h,at]);
  say(h<=room,`${at}: words ${(h-room).toFixed(1)} units too high`);say(name<=CARD.column+2,`${at}: the name is ${name.toFixed(1)} wide, there is room for ${CARD.column+2}`);say(CARD.w/2+tag/2<CARD.w-CARD.edge*1.5-7.8,`${at}: "${i.label}" runs into the count`)}
 L.sort((a,b)=>a[0]-b[0]);console.log(`${faces.length} faces by sums. Room for ${room.toFixed(1)} units of words; tightest: ${L[0][0].toFixed(1)} left, ${L[0][1]}`)}
// ---- 3. the same words in a real browser, at the smallest and the largest size
if(!process.argv.includes('--quick')){
 const test=`(async()=>{const X=self.__draft,out=[],S=X.stats,ids=[...S.CARDS.map(c=>c.id),...S.weaponCards().map(c=>c.id)],box=document.createElement('div');box.style.cssText='position:fixed;left:0;top:0;z-index:99';document.getElementById('ui').append(box);await document.fonts.ready;
  const guns=Object.keys(X.WEAPONS).sort((a,b)=>X.WEAPONS[b].name.length-X.WEAPONS[a].name.length).slice(0,3),rect=e=>{const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect()};let n=0,tight=[1,''],names=[0,''];
  for(const H of [${Math.floor(least)},400,${Math.ceil(most)}])for(const id of ids){const c=S.cardById(id),seen=new Set();for(let k=0;k<(c.weapon?guns.length:Math.min(c.max,6));k++){const i=X.tell(id,c.weapon?{gun:guns[k],cards:[]}:{cards:Array(k).fill(id)});const key=i.line+(i.swap||'');if(seen.has(key))continue;seen.add(key);n++;
   const e=X.cardEl(id,{info:i,count:k,px:64});e.style.setProperty('--u',H/100+'px');box.replaceChildren(e);const q=s=>e.querySelector(s),E=e.getBoundingClientRect(),N=rect(q('.sc-name')),D=rect(q('.sc-desc')),P=q('.sc-plate').getBoundingClientRect(),B=q('.sc-desc').getBoundingClientRect(),T=q('.sc-tag').getBoundingClientRect(),O=q('.sc-own')?.getBoundingClientRect(),u=H/100,f=[];
   if(Math.abs(E.width/E.height-5/7)>.004)f.push('shape '+(E.width/E.height).toFixed(3));if(N.height>u*X.CARD.name*1.5)f.push('name on two lines');if(N.left<P.left+u*2||N.right>P.right-u*2)f.push('name too wide');if(N.top<T.bottom-u*.6)f.push('name under the tag');
   if(D.left<P.left+u*1.5||D.right>P.right-u*1.5)f.push('words too wide');if(D.top<N.bottom-u*1.2||D.bottom>P.bottom-u*.5)f.push('words too high by '+((D.height-B.height)/u).toFixed(1));if(O&&O.left<T.right)f.push('count on the tag');
   const free=(B.height-D.height)/u;if(free<tight[0]||!tight[1])tight=[+free.toFixed(1),id+': '+key];if(N.width/u>names[0])names=[+(N.width/u).toFixed(1),i.name];if(f.length)out.push(H+' px '+id+' ('+k+' held) "'+key+'": '+f.join(', '))}}
  box.remove();return JSON.stringify({n,out,tight,names,column:X.CARD.column})})()`;
 const r=await fetch('http://127.0.0.1:8123/',{method:'POST',body:JSON.stringify({url:'view.html?kind=ui&file=draft&state=!FastFeet',w:1000,h:700,steps:[{js:test}]}),signal:AbortSignal.timeout(110000)}).then(r=>r.json()).catch(e=>({error:e.cause?.code||e.message}));
 if(!r.res?.[0]||/^ERR/.test(r.res[0])){bad++;console.log('words not checked: '+(r.error||r.res?.[0]||JSON.stringify(r.logs)))}
 else{const o=JSON.parse(r.res[0]);for(const l of o.out)say(false,l);console.log(`${o.n} faces laid out, ${o.out.length} with words that do not fit. Tightest: ${o.tight[0]} units free (${o.tight[1].replace(/\n/g,' / ')}). Widest name: ${o.names[1]}, ${o.names[0]} of ${o.column+2}`)}}
console.log(bad?bad+' wrong':'all good');process.exit(bad?1:0);
