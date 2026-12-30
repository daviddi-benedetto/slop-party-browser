// Service worker: the second start comes from the phone itself, and the game works without a network once it has been loaded.  Written into /sw.js by tools/boot/build.mjs (which fills in V, CORE and MEDIA): change it there, never in sw.js.
// How it stays honest: every file is kept under its name AND the hash of its content, and one version of this worker only ever asks for the hashes it was built with. So old and new files can never meet in one game.
// A new version is fetched whole in the background (only what really changed). If one file does not fit its hash (the website is just being updated), nothing happens and the next start tries again. It takes over at the next start, when the old game is closed.
const V='__V__',CORE=__CORE__,MEDIA=__MEDIA__;   // file -> hash. CORE = code, letters, the page: all of it or nothing. MEDIA = pictures and sounds: kept when they were used once; the marked ones (SOON) are fetched when the menu is calm
const SOON=/^(img\/cards\/toys-|js\/ui\/mapshots\/|audio\/[^\/]+$|img\/icon\/)/,BOX='slop-files',HOME=new URL('./',self.location.href),key=f=>new Request(new URL(f,HOME).href+'?h='+(CORE[f]||MEDIA[f]));
const hash=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('');
/** Get one file from the network and keep it, but only if it is exactly the one this version was built with. First from the browser's own store (it has just loaded the page), then past every store. */
async function bring(f,box){const want=CORE[f]||MEDIA[f],url=new URL(f,HOME).href;for(const[u,cache]of[[url,'default'],[url+'?v='+want,'reload']]){const r=await fetch(u,{cache});if(!r.ok)continue;const b=await r.arrayBuffer();if(await hash(b)!==want)continue;
  const a=new Response(b,{headers:{'content-type':r.headers.get('content-type')||'application/octet-stream','content-length':b.byteLength}});await box.put(key(f),a.clone());return a}
 throw Error('not the file of this version: '+f)}
/** Several at once, six at a time. hard = the first one that fails ends it. */
async function all(list,hard){const box=await caches.open(BOX),have=new Set((await box.keys()).map(r=>r.url)),todo=list.filter(f=>!have.has(key(f).url));let bad=null;
 await Promise.all(Array.from({length:6},async()=>{while(todo.length&&!bad){const f=todo.shift();try{await bring(f,box)}catch(e){if(hard)bad=e}}}));if(bad)throw bad}
self.addEventListener('install',e=>e.waitUntil(all(Object.keys(CORE),true)));
self.addEventListener('activate',e=>e.waitUntil((async()=>{const box=await caches.open(BOX),mine=new Set([...Object.keys(CORE),...Object.keys(MEDIA)].map(f=>key(f).url));for(const r of await box.keys())if(!mine.has(r.url))await box.delete(r)})()));   // the old game is closed now: what only it needed goes
self.addEventListener('message',e=>{const m=e.data||{};if(m.go)self.skipWaiting();
 if(m.hello===V)e.waitUntil((async()=>{await self.clients.claim();if(!m.thrifty)await all(Object.keys(MEDIA).filter(f=>SOON.test(f)))})())});   // the page on the very first visit: same version, so it may be served from here at once
/** A song or a sound asks for a part of its file: cut it out of the kept one. iPhones play nothing without this. */
async function part(r,range){const m=/bytes=(\d*)-(\d*)/.exec(range);if(!m)return r;const b=await r.arrayBuffer(),n=b.byteLength,a=m[1]?+m[1]:n-m[2],z=m[1]&&m[2]?Math.min(+m[2],n-1):n-1;if(a>z)return new Response(null,{status:416,headers:{'content-range':'bytes */'+n}});
 return new Response(b.slice(a,z+1),{status:206,headers:{'content-type':r.headers.get('content-type'),'content-range':`bytes ${a}-${z}/${n}`,'content-length':z-a+1,'accept-ranges':'bytes'}})}
let swapped=0;
/** The page itself. Is a finished new version waiting and nobody else playing the old one? Then it takes over now, and the page asks again at once. */
async function page(){const W=self.registration.waiting;if(W&&Date.now()-swapped>9000&&(await self.clients.matchAll({type:'window'})).length<2){swapped=Date.now();W.postMessage({go:1});return new Response('',{headers:{'content-type':'text/html','refresh':'0'}})}
 return give('index.html')}
async function give(f,range,e){const box=await caches.open(BOX),r=await box.match(key(f));if(r)return range?part(r,range):r;
 if(range){e?.waitUntil(bring(f,box).catch(()=>{}));return fetch(e.request)}   // a song that is not here yet plays from the network and is kept on the side
 try{return await bring(f,box)}catch(x){if(CORE[f])return Response.error();return fetch(new URL(f,HOME).href)}}
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==HOME.origin||!u.pathname.startsWith(HOME.pathname))return;
 const f=decodeURIComponent(u.pathname.slice(HOME.pathname.length))||'index.html';if(q.mode==='navigate'){if(f==='index.html')e.respondWith(page());return}
 if(u.searchParams.has('v')||!(CORE[f]||MEDIA[f]))return;e.respondWith(give(f,q.headers.get('range'),e))});
