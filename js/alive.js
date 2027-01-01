// Staying alive on a phone: the screen stays awake in a match, sound and picture come back after a call, a locked screen or another app, and a phone that ran out of memory gets a simpler picture next time.
//  What is known about iPhones (WebKit bugs 263627, 281566, 255363, 262628): resume() may never answer and a "running" sound clock may stand still; the screen lock wants a tap; the graphics card can be taken away while you are in another app.
import {G} from './game/state.js';import {bus,load,save} from './util.js';import {sleepAudio,wakeAudio} from './audio.js';
const mq=q=>!!self.matchMedia?.(q).matches;
/** A phone or tablet played with fingers. */
export const phone=mq('(hover:none) and (pointer:coarse)');
const tab=(()=>{try{return self.sessionStorage||null}catch{return null}})(),get=k=>{try{return JSON.parse(tab?.getItem('slop.'+k)||'null')}catch{return null}},put=(k,v)=>{try{v==null?tab?.removeItem('slop.'+k):tab?.setItem('slop.'+k,JSON.stringify(v))}catch{}};
const inMatch=()=>G.phase==='play'||G.phase==='countdown';

// ---------------------------------------------------------------- the page died last time: a note in the tab that only a clean goodbye removes
const PARTS=['shadows','ao','aa','bloom','dof','effects','resScale'],STEPS=['low','medium','high','ultra'];
let where='boot',part='',since=Date.now();const note=()=>{if(!phone)return;const i=G.renderer?.info,n=document.hidden?null:{where,part,t:Date.now(),s:Math.round((Date.now()-since)/1e3),k:i?[i.programs?.length||0,i.memory.textures,i.memory.geometries]:[]};put('run',n);try{n?localStorage.setItem('slop.run',JSON.stringify(n)):localStorage.removeItem('slop.run')}catch{}};
/** Tell the note where we are: 'boot', 'menu', 'match', and in which step of it. If the phone closes the page, the next start knows. */
export const at=(w,p='')=>{if(w!==where)since=Date.now();where=w;part=p;note()};
/** What the page was doing when the phone closed it (null: it was never closed). */
export let lost=null;
/** Runs before the settings are read. A phone closes a page that takes too much memory without a word: then the graphics go one step down from what they were (chosen by hand, or found by the engine: phoneTier) and stay there, and the menu says so. */
export const news=(()=>{let run=get('run');try{run||=JSON.parse(localStorage.getItem('slop.run')||'null')}catch{}const back=get('back');put('back',null);if(!phone)return back?'back':'';const died=run&&Date.now()-run.t<36e5&&!back;if(!died)return back?'back':'';lost=run;
 const s=load('settings',null)||{},was=s.autoQuality===false?s.quality||'medium':load('phoneTier',s.quality||'medium'),i=STEPS.indexOf(was);if(was!=='low'){const n={...s,quality:i>0?STEPS[i-1]:'low',autoQuality:false};for(const k of PARTS)delete n[k];save('settings',n);save('phoneTier',n.quality);return'simpler'}
 if(s.quality!=='custom'||s.resScale>.7){save('settings',{...s,quality:'custom',autoQuality:false,shadows:'off',ao:'off',aa:'off',bloom:0,dof:false,effects:'low',resScale:.7});return'simpler'}return'died'})();   // simple was still too much: the barest picture there is
note();

// ---------------------------------------------------------------- the screen stays awake while there is a match
let lock=null,asking=false;
async function stay(){const w=navigator.wakeLock,want=phone&&!document.hidden&&(inMatch()||G.phase==='loading');if(!want){lock?.release().catch(()=>{});lock=null;return}
 if(!w||lock||asking)return;asking=true;try{const l=await w.request('screen');l.addEventListener('release',()=>{if(lock===l)lock=null});lock=l}catch{}asking=false}      // refused without a tap: the next one asks again
export const awake=()=>!!lock;

// ---------------------------------------------------------------- the picture was taken away
const CSS=`.al{position:fixed;inset:0;z-index:90;display:grid;place-items:center;padding:1rem max(1rem,env(safe-area-inset-right)) 1rem max(1rem,env(safe-area-inset-left));background:linear-gradient(#4f9fe0,#bfe3fb);color:#2e333d;font:500 18px/1.35 Fredoka,BootText,system-ui,sans-serif;transition:opacity .3s;pointer-events:auto;touch-action:none}.al.off{opacity:0;pointer-events:none}
.al>div{width:min(27rem,100%);box-sizing:border-box;padding:1.1em 1.4em 1.3em;border-radius:1.2em;text-align:center;background:linear-gradient(#fffaf0,#fff1d6 45%);box-shadow:inset 0 .12em 0 #fff,0 .3em 0 #d9bd8a,0 1em 1.8em #2a4a7040}.al h1{margin:0;font:400 28px/1.1 "Lilita One",BootNum,system-ui,sans-serif}.al p{margin:.45em 0 0}
.al button{margin-top:.8em;min-height:48px;padding:.3em 1.5em .4em;border:0;border-radius:.8em;background:linear-gradient(#ffd272,#ffb52e 45%);box-shadow:0 .26em 0 #c27a0e;font:400 22px/1.2 "Lilita One",BootNum,system-ui,sans-serif;color:#2e333d;touch-action:manipulation}`;
let sheet=null;
function cover(head,text,press){if(!head){const s=sheet;if(!s)return;sheet=null;s.classList.add('off');setTimeout(()=>s.remove(),350);return}
 if(!sheet){const c=document.createElement('style');c.textContent=CSS;sheet=document.createElement('div');sheet.className='al';sheet.setAttribute('role','status');sheet.append(c,document.createElement('div'));document.body.append(sheet)}
 const b=sheet.lastChild,h=document.createElement('h1'),p=document.createElement('p');h.textContent=head;p.textContent=text;b.replaceChildren(h,p);if(press){const k=document.createElement('button');k.type='button';k.textContent=press[0];k.onclick=press[1];b.append(k)}}
/** The version. Friends in an online room need the same one (js/net/room.js). */
export const build='1.9.6';
/** The last match was closed by the phone: say so once, with the numbers somebody needs to repair it (one screenshot is enough). */
export function report(){const r=lost;if(!r)return;const [a,b,c]=r.k||[];cover('The phone stopped that match','It ran out of room, so the picture is simpler now. Please try again. If it stops once more, a screenshot of this page helps us fix it.',['OK',()=>cover()]);
 const p=document.createElement('p');p.style.cssText='font-size:14px;opacity:.75;margin-top:.8em';p.textContent=[`Report ${build}: ${r.part||r.where} after ${r.s||0} s`,a?`${a} shaders, ${b} pictures, ${c} shapes`:'',`${innerWidth}x${innerHeight} at ${devicePixelRatio}`,load('phoneTier','medium')].filter(Boolean).join(' · ');sheet.lastChild.append(p)}
/** Start the page again. More than twice in three minutes helps nobody: then the person decides. */
function fresh(){const L=(get('fresh')||[]).filter(t=>Date.now()-t<18e4),go=()=>{put('fresh',[...L,Date.now()]);put('back',1);put('run',null);location.reload()};if(L.length>1)cover('The picture won\'t come back','Close a few other apps, then try again.',['Try again',go]);else go()}
/** canvas = the game's, again() = build everything the graphics card has forgotten; it throws when there is still no picture. In the menu there is nothing to lose: it starts again. */
export function guard(canvas,again){let gone=false,turn=0,t=0;
 const patience=()=>{clearTimeout(t);t=setTimeout(()=>{if(gone)document.hidden?patience():fresh()},5000)};
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();gone=true;turn++;self.__hold=true;if(inMatch()&&!G.paused)bus.emit('pause',{on:true});cover('One moment',phone?'Your phone took the picture away. Getting it back.':'The graphics card took a break. Getting it back.');patience()});
 canvas.addEventListener('webglcontextrestored',async()=>{gone=false;clearTimeout(t);const me=++turn;if(!inMatch())return fresh();
  try{await again();if(me!==turn)return;self.__hold=false;cover();self.__back=(self.__back||0)+1}catch(e){console.warn('picture',e.message);if(me===turn)fresh()}});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&gone)patience()})}

// ---------------------------------------------------------------- going away and coming back
function away(){note();if(phone)sleepAudio();stay()}
function here(){note();if(phone)wakeAudio();stay()}
document.addEventListener('visibilitychange',()=>document.hidden?away():here());
addEventListener('pagehide',()=>{put('run',null);try{localStorage.removeItem('slop.run')}catch{}if(phone){sleepAudio();if(inMatch()&&!G.paused)bus.emit('pause',{on:true})}});addEventListener('pageshow',e=>{if(e.persisted)here()});

if(phone){
 for(const e of['touchend','click'])addEventListener(e,()=>{if(!lock)stay();arm()},{capture:true,passive:true});
 for(const e of['play','levelready','menu','matchend'])bus.on(e,()=>setTimeout(stay,0));
 // two fingers are for playing, not for zooming; and a thumb that starts at the very edge must not turn the page back
 for(const e of['gesturestart','gesturechange','dblclick'])document.addEventListener(e,x=>x.preventDefault(),{passive:false});
 document.addEventListener('touchstart',e=>{const x=e.changedTouches[0].clientX;if(inMatch()&&!G.paused&&(x<26||x>innerWidth-26)&&e.cancelable&&!e.target.closest?.('button,a,input,[role=button]'))e.preventDefault()},{passive:false});
 // the keyboard of a phone pushes the page up and forgets to put it back
 document.addEventListener('focusout',()=>setTimeout(()=>{if(!/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName||''))scrollTo(0,0)},60));
 addEventListener('popstate',()=>{armed=false;if(inMatch()&&!G.paused)bus.emit('pause',{on:true});else if(G.phase!=='menu'&&G.phase!=='loading')bus.emit('menu')})}
/** The phone's own Back (button or swipe) pauses the match, pressed again it leads to the menu, and only from there out of the game. */
let armed=false;function arm(){if(armed||!inMatch())return;armed=true;try{history.pushState({slop:1},'')}catch{}}
