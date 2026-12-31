// Service worker: the second start comes from the phone itself, and the game works without a network once it has been loaded.  Written into /sw.js by tools/boot/build.mjs (which fills in V, CORE and MEDIA): change it there, never in sw.js.
// How it stays honest: every file is kept under its name AND the hash of its content, and one version of this worker only ever asks for the hashes it was built with. So old and new files can never meet in one game.
// A new version is fetched whole in the background (only what really changed). If one file does not fit its hash (the website is just being updated), nothing happens and the next start tries again.
// It takes over when the last window is closed (every browser does that by itself), or when a page asks for it at its very start, before there is a game (boot-inline.js, fresh). Then the NEW worker counts the windows and says no if there is more than that one: a match next door keeps its files.
const V='__V__',CORE=__CORE__,MEDIA=__MEDIA__;   // file -> hash. CORE = code, letters, the page: all of it or nothing. MEDIA = pictures and sounds: kept when they were used once; the marked ones (SOON) are fetched when the menu is calm
const SOON=/^(img\/cards\/toys-|js\/ui\/mapshots\/|audio\/[^\/]+$|img\/icon\/)/,BOX='slop-files',HOME=new URL('./',self.location.href),key=f=>new Request(new URL(f,HOME).href+'?h='+(CORE[f]||MEDIA[f]));
const hash=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('');
/** Get one file from the network and keep it, but only if it is exactly the one this version was built with. First from the browser's own store (it has just loaded the page), then past every store. */
async function bring(f,box){const want=CORE[f]||MEDIA[f],url=new URL(f,HOME).href;for(const[u,cache]of[[url,'default'],[url+'?v='+want,'reload']]){const r=await fetch(u,{cache});if(!r.ok)continue;const b=await r.arrayBuffer();if(await hash(b)!==want)continue;
  const a=new Response(b,{headers:{'content-type':r.headers.get('content-type')||'application/octet-stream','content-length':b.byteLength}});await box.put(key(f),a.clone());return a}
 throw Error('not the file of this version: '+f)}
/** Several at once, six at a time. hard = the first one that fails ends it. tell(part) hears how far it is, 0 to 1. */
async function all(list,hard,tell){const box=await caches.open(BOX),have=new Set((await box.keys()).map(r=>r.url)),todo=list.filter(f=>!have.has(key(f).url)),of=todo.length;let bad=null,n=0;
 await Promise.all(Array.from({length:6},async()=>{while(todo.length&&!bad){const f=todo.shift();try{await bring(f,box);tell?.(++n/of)}catch(e){if(hard)bad=e}}}));if(bad)throw bad}
const windows=()=>self.clients.matchAll({type:'window',includeUncontrolled:true});
self.addEventListener('install',e=>e.waitUntil(all(Object.keys(CORE),true,part=>windows().then(L=>L.forEach(c=>c.postMessage({part}))).catch(()=>{}))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{const box=await caches.open(BOX),mine=new Set([...Object.keys(CORE),...Object.keys(MEDIA)].map(f=>key(f).url));for(const r of await box.keys())if(!mine.has(r.url))await box.delete(r)})()));   // the old game is closed now: what only it needed goes
self.addEventListener('message',e=>{const m=e.data||{};   // up to 1.7.0 the old worker asked with {go} while it was opening a page: then that page and the files did not fit together, and sometimes it stayed white. Not answered any more: such a window plays the old version until it is closed
 // take = until when the page waits for an answer (a worker may wake up slowly). One window, the one that asks: yes. Any other number: no
 if(m.take)e.waitUntil(windows().then(L=>{const yes=L.length===1&&Date.now()<m.take;e.ports[0]?.postMessage(yes);if(yes)return self.skipWaiting()}));
 if(m.who)e.ports[0]?.postMessage(V);
 if(m.hello===V)e.waitUntil((async()=>{await self.clients.claim();if(!m.thrifty)await all(Object.keys(MEDIA).filter(f=>SOON.test(f)))})())});   // the page on the very first visit: same version, so it may be served from here at once
/** A song or a sound asks for a part of its file: cut it out of the kept one. iPhones play nothing without this. */
async function part(r,range){const m=/bytes=(\d*)-(\d*)/.exec(range);if(!m)return r;const b=await r.arrayBuffer(),n=b.byteLength,a=m[1]?+m[1]:n-m[2],z=m[1]&&m[2]?Math.min(+m[2],n-1):n-1;if(a>z)return new Response(null,{status:416,headers:{'content-range':'bytes */'+n}});
 return new Response(b.slice(a,z+1),{status:206,headers:{'content-type':r.headers.get('content-type'),'content-range':`bytes ${a}-${z}/${n}`,'content-length':z-a+1,'accept-ranges':'bytes'}})}
async function give(f,range,e){const box=await caches.open(BOX),r=await box.match(key(f));if(r)return range?part(r,range):r;
 if(range){e?.waitUntil(bring(f,box).catch(()=>{}));return fetch(e.request)}   // a song that is not here yet plays from the network and is kept on the side
 try{return await bring(f,box)}catch(x){if(CORE[f])return Response.error();return fetch(new URL(f,HOME).href)}}
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==HOME.origin||!u.pathname.startsWith(HOME.pathname))return;
 const f=decodeURIComponent(u.pathname.slice(HOME.pathname.length))||'index.html';if(q.mode==='navigate'){if(f==='index.html')e.respondWith(give('index.html'));return}
 if(u.searchParams.has('v')||!(CORE[f]||MEDIA[f]))return;e.respondWith(give(f,q.headers.get('range'),e))});
