// self.__boot(p,text): progress of main.js, 0 to 1, and a few honest words. The files on the line count for the first quarter, by their weight. Never goes back.
(()=>{const $=i=>document.getElementById(i),B=$('boot'),F=$('bt-fill'),W=$('bt-walk'),T=$('bt-step');let shown=0,main=0,n=0,got=0,all=0,said=0,moved=Date.now();const gone=new Map();   // files that did not come, and why
// deal the ten jokes in a random order before the first picture; a rude one (data-r) goes last when they are switched off: ui/boot.js gives it another text long before its turn
const P=[...B.querySelectorAll('.bt-card p')];let nice=false;try{nice=JSON.parse(localStorage.getItem('slop.settings')).rude===false}catch{}
P.map(p=>[p,nice&&'r'in p.dataset?1:Math.random()]).sort((a,b)=>a[1]-b[1]).forEach(([p],i)=>p.style.setProperty('--j',i));
/*FILL*/   // fill() of js/ui/jokes.js, put here by build.mjs: every joke as big as its box
const big=()=>{if(B.isConnected)for(const p of B.querySelectorAll('.bt-card p'))fill(p)};big();addEventListener('resize',big);document.fonts?.load('600 20px BootText').then(big,()=>{});
const set=(to,ms)=>{to=Math.min(1,to);if(to<=shown)return;shown=to;const t='translate3d('+(to-1)*100+'%,0,0)';for(const e of[F,W]){e.style.transition='transform '+ms+'ms cubic-bezier(.25,.7,.3,1)';e.style.transform=t}};
const files=()=>all?Math.min(1,got/all):0,over=()=>self.__ready||!B.isConnected||B.classList.contains('bad'),mb=k=>(k/1e3).toFixed(1);
self.__boot=(p,text)=>{moved=Date.now();calm();main=Math.max(main,+p||0);if(text&&!B.classList.contains('bad')){said=1;T.textContent=text}set(.25*Math.max(files(),main>.2?1:0)+.75*main,650)};
const line=()=>{if(!said&&!note)T.textContent=all?(got>=all?'Everything is here':'Fetching the toys, '+mb(got)+' of '+mb(all)+' MB'):'Fetching the toys'};
// THE FILES. A browser asks for a module once. If that one try fails (a hiccup in the Wi-Fi), Safari even REMEMBERS the failure and never asks again, not after a reload either (WebKit bug 270357): one lost file of 160 and the game could never start on that phone.
// So nothing is left to the browser: every file is fetched by hand first, sixteen at a time, again and again if need be. Then they all lie in the browser's own store, and only then the modules are asked for, which take them from there.
const LIST=()=>JSON.parse($('bt-list').textContent),sleep=ms=>new Promise(r=>setTimeout(r,ms)),store=(k,v)=>{try{const s=sessionStorage;if(v===undefined)return JSON.parse(s.getItem(k)||'null');v===null?s.removeItem(k):s.setItem(k,JSON.stringify(v));return 1}catch{return null}};
const came=k=>{moved=Date.now();calm();got+=k;line();set(.25*files()+.75*main,300)};
/** One file into the browser's store. Five tries with growing pauses; past the store from the second on. A file that is really not there (404: an old list) is no reason to wait: the game knows how to live without it. */
async function get(f){for(let i=0,rest=0;i<5;i++){if(i)await sleep(Math.max(rest,[400,1200,3000,6000][i-1]*(.7+Math.random()*.6)));while(navigator.onLine===false)await sleep(500);
  const a=new AbortController(),t=setTimeout(()=>a.abort(),15000*(i+1));try{const r=await fetch('./'+f,{cache:i?'reload':store('slop.sure')?'no-cache':'default',signal:a.signal});await r.arrayBuffer();rest=Math.min(20,+r.headers.get('retry-after')||0)*1000;
   if(r.ok&&!/html/.test(r.headers.get('content-type')||'')){gone.delete(f);return true}gone.set(f,r.ok?'something else came':'answer '+r.status);if(r.status===404)return false}
  catch(e){gone.set(f,a.signal.aborted?'no answer':'the line broke')}finally{clearTimeout(t)}}
 return false}
const fetchAll=async(list,each)=>{const todo=[...list];let lost=0;await Promise.all(Array.from({length:16},async()=>{while(todo.length&&lost<6){const[f,k]=todo.shift();if(await get(f))each?.(k);else if(gone.get(f)!=='answer 404')lost++;else each?.(k)}}));return lost<6};
/** Ask the browser for the modules, 24 at a time (in a private window Safari keeps nothing and really fetches them again). Returns the ones it says it can't have. */
const links=async(list,each)=>{const todo=[...list],bad=[];await Promise.all(Array.from({length:24},async()=>{for(let q;q=todo.shift();){const[f,k]=q;if(await Promise.race([sleep(20000),new Promise(r=>{const l=document.createElement('link');l.rel='modulepreload';l.onload=()=>r();l.onerror=()=>r(1);l.href='./'+f;document.head.append(l)})]))bad.push(f);moved=Date.now();each?.(k)}}));return bad};
/** Start over by itself, with what was stuck fetched past every store (that is what makes Safari forget). At most twice in five minutes, the second time without the kept copy of the game. False = no more. */
const anew=async(stuck,text)=>{const w=store('slop.again'),n=w&&Date.now()-w.t<3e5?w.n:0;if(n>=2||old||navigator.onLine===false||!store('slop.again',{n:n+1,t:Date.now()}))return false;said=1;T.textContent=text;
 if(n)await clean();await Promise.all(stuck.map(f=>fetch('./'+f,{cache:'reload'}).then(r=>r.arrayBuffer()).catch(()=>{})));await sleep(500+n*1500);location.reload();return true};
/** Everything the start needs. main.js is only asked for when this is done. */
let first;self.__boot.files=()=>first||=(async()=>{const list=LIST(),kept=!!self.desktop||!!navigator.serviceWorker?.controller;for(const[,k]of list)all+=k;line();   // kept: the files are on this device already
 if(had)await self.__boot.fresh();   // a new version first, alone on the line: as long as the old worker is busy handing out files it cannot be replaced
 if(!kept&&!await fetchAll(list,came))throw Error('the files do not come');
 if(document.createElement('link').relList?.supports?.('modulepreload')){const stuck=(await links(list.filter(([f])=>!gone.has(f)),kept?came:null));   // iOS 16 does not know this kind of link: there the modules are simply imported
  if(stuck.length){if(kept&&!self.desktop)for(const f of stuck)await get(f);if(await anew(stuck,'One box got stuck. Fetching it again'))await new Promise(()=>{});for(const f of stuck)gone.set(f,'the browser refused it')}}
 else if(kept)came(all)})();
/** The files of Zombies, which the start does not need. Once, before anything of them is imported. */
let more;self.__boot.later=()=>more||=self.desktop||navigator.serviceWorker?.controller?Promise.resolve():fetchAll(JSON.parse($('bt-more').textContent)).then(ok=>{if(!ok)more=null});
/** What is missing, in words: "fx/blood.js (answer 503)". Files that really do not exist are left out. */
self.__boot.gone=()=>[...gone].filter(([,w])=>w!=='answer 404').map(([f,w])=>f.replace(/^js\//,'')+' ('+w+')');
self.__boot.well=()=>store('slop.again',null);   // the game stands
document.addEventListener('error',async e=>{const l=e.target;if(l?.rel!=='stylesheet'||(l.n|=0)>4)return;await sleep(500*(l.n+1));const c=l.cloneNode();c.n=l.n+1;c.href=l.href.replace(/\?.*/,'')+'?v=again'+c.n;l.replaceWith(c)},true);   // the look of the menus: same story
// The network is gone, or nothing has come for a long while: say so in place of the joke, with a button. The note leaves by itself when things move again.
let note=null;const calm=()=>{if(note){note.remove();note=null;B.classList.remove('told')}},again=()=>location.reload(),button=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;return b};
const tell=(t,f)=>{if(over()||note?.said===t)return;calm();note=document.createElement('div');note.said=t;note.className='bt-note';note.setAttribute('role','alert');const p=document.createElement('p');p.textContent=t;note.append(p,button('Try again',again));B.append(note);B.classList.add('told')};
const watch=setInterval(()=>{if(self.__ready||!B.isConnected)return clearInterval(watch);if(document.hidden){moved=Date.now();return}const s=(Date.now()-moved)/1e3,here=!gone.size&&(main>.2||got>=all&&all);
 if(!here&&navigator.onLine===false)tell('No internet right now. The game goes on by itself when it is back.');else if(!here&&s>12)tell('Nothing has arrived for a while. The connection is very slow or gone.');else if(s>60)tell('This takes far too long. Something is stuck.')},1000);
addEventListener('online',()=>{if(B.classList.contains('lost'))again();else{moved=Date.now();calm();line()}});
/** Try again after something broke: throw away what this phone has kept of the game, so nobody is ever stuck on a broken copy. Without a network it stays: it is all there is. */
const clean=async()=>{try{if(navigator.onLine!==false){const r=await navigator.serviceWorker?.getRegistration();if(r){await r.unregister();await caches.delete('slop-files')}}}catch{}},fresh=async()=>{store('slop.again',null);await clean();again()},old=!self.HTMLScriptElement?.supports?.('importmap');
/** Something broke: say it kindly, say what helps, offer a button that mouse, key, finger and gamepad can press. */
self.__calm=new Promise(r=>{self.__boot.calm=r});   // __calm: the menu stands and the line is free. For big things nobody waits for
let asking=0;self.__boot.fail=e=>{if(B.classList.contains('bad')||!B.isConnected)return;calm();
 // a file that got lost on the way: start over by itself first. Only when that did not help either it is worth a message
 const m=String(e?.message||e||'no reason given').slice(0,240),names=self.__boot.gone(),lost=names.length||/fetch|import|module|load|network|files/i.test(m);if(asking===1)return;if(lost&&!self.desktop&&!asking){asking=1;anew([...gone.keys(),...LIST().map(x=>x[0])].slice(0,200),'One box got lost. Asking for it again').then(ok=>{if(!ok){asking=2;self.__boot.fail(e)}});return}
 let gl=null;try{gl=document.createElement('canvas').getContext('webgl2')}catch{}
 const app=!!self.desktop,phone=matchMedia('(hover:none) and (pointer:coarse)').matches,[h,p]=old?['This '+(phone?'phone':'browser')+' is too old for the party',phone?'The game needs iOS 16.4 or an up-to-date Android browser. Look in Settings for an update, or play on another phone or a PC.':'Please update the browser, or try another one. Everything from spring 2023 on will do.']
  :!gl?['No 3D, no party','The game needs a graphics card it can draw with, and right now it can\'t reach one. '+(app?'Install the newest graphics driver and restart the computer.':'Switch on "graphics acceleration" in the browser\'s settings, restart the browser, or try another one.')]
  :lost&&!app&&navigator.onLine===false?['No internet','The toys are stuck on the way to you. The game starts by itself as soon as the connection is back.']
  :lost?['A box got lost in the post',(names.length>1?names.length+' files':'One file')+' of the game didn\'t arrive. '+(app?'Unpack the whole zip again and start it from there.':'Check the connection, then try again.')]
  :['The toys fell over getting up','That one is our fault, not yours. Try again. If it keeps happening, restart '+(app?'the computer':'the browser')+' and send us the small line below.'];
 const d=document.createElement('div');d.className='bt-oops';d.setAttribute('role','alert');for(const[t,x]of[['h1',h],['p',p],['small',names.length?names.slice(0,3).join(', ')+(names.length>3?' and '+(names.length-3)+' more':''):m]]){const c=document.createElement(t);c.textContent=x;d.append(c)}
 const b=button('Try again',fresh);d.append(b);B.classList.add('bad');if(lost)B.classList.add('lost');B.append(d);b.focus();
 let was=1;setInterval(()=>{const a=[...navigator.getGamepads?.()||[]].some(g=>g?.buttons[0]?.pressed);if(a&&!was)b.click();was=a},60)};
if(old)self.__boot.fail(Error('no import maps in '+navigator.userAgent));
// The worker (sw.js) keeps the game on this phone: next time it starts at once, also without a network. Not in the Windows app, not in a frame (claude.ai's viewer), not on a test computer unless asked with ?sw=1; ?sw=0 throws it away.
const q=new URLSearchParams(location.search).get('sw'),sw=navigator.serviceWorker,on=q!=='0'&&!self.desktop&&self===self.top&&(q==='1'||location.protocol==='https:'&&!/(^|\.)(claude|anthropic|claudeusercontent|githack)\./.test(location.hostname));
// A NEW VERSION AT ONCE. The old copy starts from this device, so without this everybody would play it once more. The only moment when nothing can be interrupted is now: no match, no room, nobody has joined, no sound (?room= stays in the address).
// So the page looks for a new version before it loads anything (one second at most; the files come from the device, so the line is free), lets it take over and starts again. If it is slow, offline, broken or open in another window too, the old one starts and the new one waits.
// It can never go round in circles: a tab leaves each version once (slop.left), and without that note it does not leave at all.
const V=document.documentElement.dataset.v,had=!!(sw&&on&&sw.controller),START=T.textContent;let leaving=false,once;
/** Start again, at most `most` times a minute. False = no more. */
const turn=(most=4)=>{const L=(store('slop.turns')||[]).filter(t=>Date.now()-t<6e4);if(L.length>=most||!store('slop.turns',[...L,Date.now()]))return false;location.reload();return true};
/** Ask a worker something. No answer in time: undefined. */
const ask=(w,m,ms)=>{const c=new MessageChannel();return Promise.race([new Promise(ok=>{c.port1.onmessage=e=>ok(e.data);w.postMessage(m,[c.port2])}),sleep(ms)])};
if(had)sw.addEventListener('controllerchange',()=>{if(leaving||!self.__ready)turn()});   // !ready: another tab that opened at the very same moment changed the version
else if(sw&&on&&performance.getEntriesByType('navigation')[0]?.workerStart>0){store('slop.sure',1);turn(1)}   // the page still came from the old worker, but that one is gone by now: page and files would not fit together
const same=had&&ask(sw.controller,{who:1},9000).then(v=>v&&v!==V&&!self.__ready&&turn()?new Promise(()=>{}):0);   // the same, but the new one is here already
/** asked = somebody pressed a button for it: more patience, and tell(part) hears how far it is. Never comes back when the page starts again, else: 'newest', 'busy' (open in another window too), 'later' (too slow, broken or no network). */
const renew=async(asked,tell)=>{const L=store('slop.left')||[],most=asked?60000:5000,t0=Date.now(),past=()=>Date.now()-t0;if(!had||!asked&&L.includes(V))return'later';
 const r=await Promise.race([sw.getRegistration(),sleep(800)]);if(!r)return'later';let w=r.waiting,no=false;
 if(!w){await Promise.race([r.update().catch(()=>{no=true}),sleep(asked?12000:800).then(()=>{no=true})]);w=r.waiting||r.installing;if(!w)return no?'later':'newest'}
 if(w.state==='installing'){let part=0,last=Date.now();const at=last,hear=e=>{if(!(e.data?.part>=0))return;part=Math.max(part,e.data.part);moved=last=Date.now();tell?.(part)};sw.addEventListener('message',hear);sw.startMessages?.();tell?.(0);
  await new Promise(ok=>{const t=setInterval(()=>{const s=Date.now()-at;if(w.state!=='installing'||past()>most||!asked&&past()>1200&&s>500&&(s/most>part||Date.now()-last>700)){clearInterval(t);ok()}},50)});sw.removeEventListener('message',hear)}   // slower than five seconds for all of it, or it stands still: not now
 if(w.state!=='installed')return'later'
 if(!store('slop.left',[...L.filter(x=>x!==V),V]))return'later'
 leaving=true;const yes=await ask(w,{take:Date.now()+1500},2200);
 if(yes!==true){leaving=false;store('slop.left',L);return yes===false?'busy':'later'}
 await sleep(5000);await clean();store('slop.sure',1);   // it takes a fifth of a second. Not this time: the old worker hangs on to something. So without any worker, straight from the website, like a first visit
 if(turn())await new Promise(()=>{});return'later'};
self.__boot.renew=tell=>renew(true,tell);
self.__boot.fresh=()=>once||=renew(false,p=>{if(!said)T.textContent='A new version is here. Unpacking it'+(p?', '+Math.round(p*100)+'%':'')}).catch(()=>'later').then(async x=>{await Promise.race([same,sleep(800)]);leaving=false;if(!said)T.textContent=START;return x});
if(sw&&q==='0')sw.getRegistration().then(async r=>{if(r){await r.unregister();await caches.delete('slop-files')}}).catch(()=>{});
if(sw&&on){const t0=Date.now(),t=setInterval(async()=>{if(!self.__ready&&Date.now()-t0<40000)return;clearInterval(t);   // first the game, then the copy: they would fight for the same line. A start that failed or hangs looks for a newer version too
 try{const r=await sw.register('./sw.js',{scope:'./',updateViaCache:'none'});await sw.ready;r.active?.postMessage({hello:document.documentElement.dataset.v,thrifty:!!navigator.connection?.saveData})}catch(e){console.warn('worker',e.message)}},500)}
})()
