// self.__boot(p,text): progress of main.js, 0 to 1, and a few honest words. The files on the line count for the first quarter, by their weight. Never goes back.
(()=>{const $=i=>document.getElementById(i),B=$('boot'),F=$('bt-fill'),W=$('bt-walk'),T=$('bt-step');let shown=0,main=0,n=0,got=0,all=0,said=0,moved=Date.now();const gone=[];   // files that did not come
// deal the ten jokes in a random order before the first picture
const o=[...B.querySelectorAll('.bt-card p')].map((_,i)=>i).sort(()=>Math.random()-.5);B.querySelectorAll('.bt-card p').forEach((p,i)=>p.style.setProperty('--j',o[i]));
const set=(to,ms)=>{to=Math.min(1,to);if(to<=shown)return;shown=to;const t='translate3d('+(to-1)*100+'%,0,0)';for(const e of[F,W]){e.style.transition='transform '+ms+'ms cubic-bezier(.25,.7,.3,1)';e.style.transform=t}};
const files=()=>all?Math.min(1,got/all):0,over=()=>self.__ready||!B.isConnected||B.classList.contains('bad'),mb=k=>(k/1e3).toFixed(1);
self.__boot=(p,text)=>{moved=Date.now();calm();main=Math.max(main,+p||0);if(text&&!B.classList.contains('bad')){said=1;T.textContent=text}set(.25*Math.max(files(),main>.2?1:0)+.75*main,650)};
const line=()=>{if(!said&&!note)T.textContent=all?(got>=all?'Everything is here':'Fetching the toys, '+mb(got)+' of '+mb(all)+' MB'):'Fetching the toys'};
const count=e=>{const l=e.target;if(l.rel!=='modulepreload')return;moved=Date.now();calm();n++;got+=+l.getAttribute('k')||1;if(e.type==='error')gone.push(l.href);line();if(all)set(.25*files()+.75*main,300)};
document.addEventListener('load',count,true);document.addEventListener('error',count,true);document.addEventListener('DOMContentLoaded',()=>{for(const l of document.querySelectorAll('link[rel=modulepreload]'))all+=+l.getAttribute('k')||1;if(!document.createElement('link').relList?.supports?.('modulepreload'))for(const l of document.querySelectorAll('link[rel=modulepreload]'))fetch(l.href).then(r=>r.arrayBuffer()).then(()=>count({target:l,type:'load'})).catch(()=>{});   // iOS 16 does not know this kind of link: fetched by hand, the modules then come from the browser's store
 line();set(.25*files()+.75*main,300)});
// The network is gone, or nothing has come for a long while: say so in place of the joke, with a button. The note leaves by itself when things move again.
let note=null;const calm=()=>{if(note){note.remove();note=null;B.classList.remove('told')}},again=()=>location.reload(),button=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;return b};
const tell=(t,f)=>{if(over()||note?.said===t)return;calm();note=document.createElement('div');note.said=t;note.className='bt-note';note.setAttribute('role','alert');const p=document.createElement('p');p.textContent=t;note.append(p,button('Try again',again));B.append(note);B.classList.add('told')};
const watch=setInterval(()=>{if(self.__ready||!B.isConnected)return clearInterval(watch);if(document.hidden){moved=Date.now();return}const s=(Date.now()-moved)/1e3,here=!gone.length&&(main>.2||got>=all&&all);
 if(!here&&navigator.onLine===false)tell('No internet right now. The game goes on by itself when it is back.');else if(!here&&s>12)tell('Nothing has arrived for a while. The connection is very slow or gone.');else if(s>60)tell('This takes far too long. Something is stuck.')},1000);
addEventListener('online',()=>{if(gone.length||B.classList.contains('lost'))again();else{moved=Date.now();calm();line()}});
/** Try again after something broke: throw away what this phone has kept of the game, so nobody is ever stuck on a broken copy. Without a network it stays: it is all there is. */
const fresh=async()=>{try{if(navigator.onLine!==false){const r=await navigator.serviceWorker?.getRegistration();if(r){await r.unregister();await caches.delete('slop-files')}}}catch{}again()},old=!self.HTMLScriptElement?.supports?.('importmap');
/** Something broke: say it kindly, say what helps, offer a button that mouse, key, finger and gamepad can press. */
/** How many files got lost on the way. One that is really not there (404: an old list) does not count, the game knows how to live without it. */
self.__boot.lost=async()=>{let n=0;for(const u of gone)try{if((await fetch(u,{method:'HEAD',cache:'no-store'})).status!==404)n++}catch{n++}return n};self.__calm=new Promise(r=>{self.__boot.calm=r});   // __calm: the menu stands and the line is free. For big things nobody waits for
self.__boot.fail=e=>{if(B.classList.contains('bad')||!B.isConnected)return;calm();
 // a single file that got lost on the way: ask once more by itself, everything else is still here. Only the second time in a row it is worth a message
 if(gone.length&&!old&&!self.desktop&&navigator.onLine!==false)try{const s=sessionStorage,k='slop.again';if(Date.now()-(+s.getItem(k)||0)>60000){s.setItem(k,Date.now());said=1;T.textContent='One box got lost. Asking for it again';setTimeout(again,700);return}}catch{}
 const m=String(e?.message||e||'no reason given').slice(0,240);let gl=null;try{gl=document.createElement('canvas').getContext('webgl2')}catch{}
 const app=!!self.desktop,phone=matchMedia('(hover:none) and (pointer:coarse)').matches,lost=gone.length||/fetch|import|module|load|network/i.test(m),[h,p]=old?['This '+(phone?'phone':'browser')+' is too old for the party',phone?'The game needs iOS 16.4 or an up-to-date Android browser. Look in Settings for an update, or play on another phone or a PC.':'Please update the browser, or try another one. Everything from spring 2023 on will do.']
  :!gl?['No 3D, no party','The game needs a graphics card it can draw with, and right now it can\'t reach one. '+(app?'Install the newest graphics driver and restart the computer.':'Switch on "graphics acceleration" in the browser\'s settings, restart the browser, or try another one.')]
  :lost&&!app&&navigator.onLine===false?['No internet','The toys are stuck on the way to you. The game starts by itself as soon as the connection is back.']
  :lost?['A box got lost in the post','One file of the game didn\'t arrive. '+(app?'Unpack the whole zip again and start it from there.':'Check the connection, then try again.')]
  :['The toys fell over getting up','That one is our fault, not yours. Try again. If it keeps happening, restart '+(app?'the computer':'the browser')+' and send us the small line below.'];
 const d=document.createElement('div');d.className='bt-oops';d.setAttribute('role','alert');for(const[t,x]of[['h1',h],['p',p],['small',m]]){const c=document.createElement(t);c.textContent=x;d.append(c)}
 const b=button('Try again',fresh);d.append(b);B.classList.add('bad');if(lost)B.classList.add('lost');B.append(d);b.focus();
 let was=1;setInterval(()=>{const a=[...navigator.getGamepads?.()||[]].some(g=>g?.buttons[0]?.pressed);if(a&&!was)b.click();was=a},60)};
if(old)self.__boot.fail(Error('no import maps in '+navigator.userAgent));
// The worker (sw.js) keeps the game on this phone: next time it starts at once, also without a network. Not in the Windows app, not in a frame (claude.ai's viewer), not on a test computer unless asked with ?sw=1; ?sw=0 throws it away.
const q=new URLSearchParams(location.search).get('sw'),sw=navigator.serviceWorker,on=q!=='0'&&!self.desktop&&self===self.top&&(q==='1'||location.protocol==='https:'&&!/(^|\.)(claude|anthropic|claudeusercontent|githack)\./.test(location.hostname));
if(sw&&q==='0')sw.getRegistration().then(async r=>{if(r){await r.unregister();await caches.delete('slop-files')}}).catch(()=>{});
if(sw&&on){const t0=Date.now(),t=setInterval(async()=>{if(!self.__ready&&Date.now()-t0<40000)return;clearInterval(t);   // first the game, then the copy: they would fight for the same line. A start that failed or hangs looks for a newer version too
 try{const r=await sw.register('./sw.js',{scope:'./',updateViaCache:'none'});await sw.ready;r.active?.postMessage({hello:document.documentElement.dataset.v,thrifty:!!navigator.connection?.saveData})}catch(e){console.warn('worker',e.message)}},500)}
})()
