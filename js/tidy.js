// Safari on computers: keeps the browser's own clean-up going.
// Safari clears away unused script memory in small rounds every second and in full rounds now and then. In about one session of three the full rounds stop for good while a match loads or soon after (we think: the next one is planned by how much the last one won, and one that seems to win nothing plans none), and old maps and old compiled code pile up: 3 MB a second, 2.3 GB after three matches. From 1.5 GB on Safari stops the game for 50 ms every 30 seconds.
// Nobody can order a full round, but two empty blocks of 1 GB make it look: they are only addresses, never written to, so they take no memory, and they are gone a moment later. After that Safari goes on by itself.
import {bus,PHONE} from './util.js';
const mac=typeof navigator!=='undefined'&&/^Apple/.test(navigator.vendor||'')&&typeof FinalizationRegistry==='function'&&!PHONE;
const LONG=30e3,wait=ms=>new Promise(f=>setTimeout(f,ms));
export const stats={full:0,pushed:0,failed:0};
let full=0,kept=null,since=0,busy=false,R=null;
/** A small thing that is kept for three seconds, so the small rounds no longer look at it, and then let go: when it is gone there was a full round. */
function mark(){const o=kept={};R.register(o,0);since=0;setTimeout(()=>{if(kept===o)kept=null;since=performance.now()},3000)}
async function push(){if(busy||self.__noTidy)return;busy=true;const was=full,h=[];try{for(let i=0;i<4&&full===was;i++){h.push(new ArrayBuffer(2**30));await wait(20)}for(let i=0;i<10&&full===was;i++)await wait(20)}catch{}h.length=0;stats.pushed++;if(full===was)stats.failed++;busy=false}
if(mac){R=new FinalizationRegistry(()=>{full++;stats.full++;mark()});mark();
 bus.on('levelready',()=>{if(since)push()});      // the old map has just been let go, and the curtain is still down
 setInterval(()=>{if(since&&performance.now()-since>LONG&&!document.hidden){since=performance.now();push()}},5000)}
