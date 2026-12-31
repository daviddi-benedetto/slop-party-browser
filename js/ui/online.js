// Play online: the card on which you open a room or type a friend's code. What happens in the room is js/net/room.js; while you are in one, the main menu itself is the lobby (menu.js): everybody stands on the island.
// A link with ?room= and the long code opens this card with the code filled in; whoever has typed a name before goes straight in. While you are a guest the code stays in the address, so a reload brings you back.
import {h,button,panel,focusScope,toast,replay,hide,TOUCH} from './kit.js';import {bus,save,load} from '../util.js';import {seats} from '../game/seats.js';import * as net from '../net/room.js';import {call} from './customize.js';
import {playFull} from './full.js';
const CSS=`.onl{position:fixed;inset:0;z-index:70;pointer-events:auto;display:grid;place-items:center start;background:linear-gradient(90deg,rgba(22,34,52,.62),rgba(22,34,52,.3) 45%,transparent 75%);padding:max(var(--my),env(safe-area-inset-top)) max(var(--mx),env(safe-area-inset-right)) max(var(--my),env(safe-area-inset-bottom)) max(var(--mx),env(safe-area-inset-left));animation:onl-dim .16s ease-out}@keyframes onl-dim{from{background-color:#0000;opacity:0}}@keyframes onl-in{from{transform:translateX(-3rem);opacity:0}}
.onl.sp-out{pointer-events:none;animation:onl-bye .17s ease-in forwards}.onl.sp-out .sp-panel{animation:onl-off .17s ease-in forwards}@keyframes onl-bye{to{opacity:0}}@keyframes onl-off{to{transform:translateX(-2rem)}}
.onl .sp-panel{animation:onl-in .3s var(--out);width:min(calc(26rem + 8rem*var(--text)),100%);max-height:calc(100% - 1.2rem);margin-top:1.2rem;display:flex;flex-direction:column;padding:calc(var(--t4)*.62 + 1.5rem) 0 .8rem}/* the plate sits on the edge, so what scrolls is the inside */.onl .sp-panel-body{gap:.7rem;min-height:0;overflow:auto;padding:.2rem 1.5rem .8rem}
.onl label{display:block;font-size:var(--t2);font-weight:600;color:#4d4536}.onl-in{display:block;width:100%;margin-top:.25rem;padding:.35rem .9rem .4rem;border:0;border-radius:.85rem;background:#fff;box-shadow:inset 0 0 0 .1rem var(--cream-side),inset 0 .2rem .16rem rgba(130,84,20,.28);color:var(--ink);font:400 var(--t4)/1.25 var(--num);user-select:text;-webkit-user-select:text}.onl-in:focus{outline:none;box-shadow:inset 0 .1rem .12rem rgba(130,84,20,.2),0 0 0 .22rem var(--amber)}
.onl-code{font-size:calc(var(--t5)*1.05);letter-spacing:.24em;text-indent:.24em;text-align:center;text-transform:uppercase}.onl-in::placeholder{color:var(--cream-side);opacity:1}
.onl-or{display:flex;align-items:center;gap:.8rem;margin:.15rem 0 -.1rem;font-size:var(--t2);font-weight:600;color:#7a6442}.onl-or::before,.onl-or::after{content:"";flex:1;height:.14rem;border-radius:1rem;background:#e2cda2}
.onl-row{display:grid;grid-template-columns:1fr auto;gap:.7rem;align-items:stretch}.onl-row .onl-in{margin:0}.onl .sp-btn{display:block;width:100%}.onl .sp-cap{min-height:3.7rem}.onl .sp-btn--dark .sp-cap{min-height:3rem}
/* opened with a friend's link: the friend's room comes first, in gold */
.onl.asked .onl-row{grid-template-columns:1fr}.onl.asked .onl-new .sp-cap{min-height:3.2rem}
.onl-say{min-height:2.5em;margin:0;display:grid;place-content:center;text-align:center;text-wrap:balance;font-size:var(--t2);font-weight:600;line-height:1.22;color:#6a5636}.onl-say.bad{color:#b3261e;font-size:var(--t3)}.onl-say.wait::after{content:"";width:9rem;height:.4rem;margin:.55rem auto 0;border-radius:1rem;background:linear-gradient(90deg,#e2cda2 0 35%,var(--amber) 50%,#e2cda2 65%) 0 0/300% 100%;animation:onl-go 1.1s linear infinite}@keyframes onl-go{from{background-position:100% 0}to{background-position:-50% 0}}
@media (hover:none) and (pointer:coarse){.onl .sp-cap,.onl .sp-btn--dark .sp-cap{min-height:46px}.onl-in{min-height:46px;font-size:max(17px,var(--t4))}}
@media (max-height:460px){.onl .sp-panel{width:min(44rem,100%);padding:calc(var(--t4)*.62 + 1.3rem) 0 .8rem}.onl .sp-panel-body{padding:.2rem 1.2rem .6rem;display:grid;grid-template-columns:1fr 1fr;gap:.6rem 1.1rem;align-items:end}.onl-or,.onl-say,.onl-row{grid-column:1/3}.onl .onl-back{grid-column:1/3}
 .onl.asked .onl-row{display:contents}.onl.asked .onl-join{grid-column:1/3}.onl.asked .onl-or{display:none}.onl.asked :is(.onl-new,.onl-back){order:1;grid-column:auto}.onl.asked .onl-new .sp-cap{min-height:46px}}
@media (max-aspect-ratio:1/1){.onl{place-items:center}}@media (prefers-reduced-motion:reduce){.onl,.onl .sp-panel{animation:none}}`;
const HOME=document.querySelector('meta[property="og:url"]')?.content,web=/^https?:$/.test(location.protocol)&&!self.desktop;
/** The address that brings a friend into this room, with the ten letters more that nobody has to type (net/wires.js). */
export const link=code=>(web||!HOME?location.origin+location.pathname:HOME).replace(/index\.html$/,'')+'?room='+code;
/** Was this page opened with a friend's link? */
export const asked=()=>net.readCode(new URLSearchParams(location.search).get('room')||'');
/** Keep the code in the address while we are somebody's guest, take it out afterwards. */
export function note(code=''){if(!web)return;try{const u=new URL(location.href);if((u.searchParams.get('room')||'')===code)return;if(code)u.searchParams.set('room',code);else u.searchParams.delete('room');history.replaceState(null,'',u)}catch{}}
/** Give the link away: the share sheet of a phone, else the clipboard. True = it is on its way. */
export async function share(code){const url=link(net.room?.full||code);if(TOUCH&&navigator.share)try{await navigator.share({title:'Slop Party',text:`Play Slop Party with me. Room ${code}`,url});return true}catch(e){if(e.name==='AbortError')return false}
 try{await navigator.clipboard.writeText(url);return true}catch{}
 const t=h('textarea',{value:url,style:{position:'fixed',opacity:0}});document.body.append(t);t.select();let ok=false;try{ok=document.execCommand('copy')}catch{}t.remove();if(!ok)toast({text:url.replace(/^https?:\/\//,''),sub:'Send this address to your friends',time:12});return ok}

let el=null,scope=null,ui={},wait='';
export const isOpen=()=>!!el;
export function close(){if(!el)return;const e=el;el=null;wait='';scope?.release();scope=null;bus.emit('sheet',{el:null});hide(e).then(()=>e.remove());scrollTo(0,0)}
function say(t='',how=''){ui.say.textContent=t||"You connect straight to each other, so players in a room can see each other's internet address. Share the code only with people you know.";ui.say.className='onl-say '+how}
/** Everything rests while we are on our way. */
function busy(w){wait=w;for(const b of[ui.make,ui.join])b.set({disabled:!!w});ui.name.disabled=ui.code.disabled=!!w;ui.back.set({label:w?'Cancel':'Back'});ui.join.set({disabled:!!w||!typed()})}
/** The code in the field. The field shows five letters; `whole` keeps the long code of a link that was opened or pasted, as long as the five are still its own. */
let whole='';const typed=()=>{const c=net.readCode(ui.code.value);return c&&net.spoken(whole)===c?whole:c};
function named(){const n=ui.name.value.trim();if(n&&n!==seats[0].name)call(seats[0],n);save('netname',seats[0].name)}
function make(first){if(wait)return;named();if(!net.possible())return say('This browser cannot play online.','bad');busy('make');say('Opening your room','wait');net.host(first||{})}
function join(){const c=typed();if(wait)return;if(!c){replay(ui.code,'sp-no');ui.code.focus();return}named();if(!net.possible())return say('This browser cannot play online.','bad');ui.code.value=net.spoken(c);playFull();busy('join');say(`Looking for room ${net.spoken(c)}`,'wait');net.enter(c)}
/** o: {code: filled in, go: do not wait for a press, first(): what the room starts with} */
export function openOnline(o={}){if(el)return;whole=net.readCode(o.code);const ask=!!whole;if(!document.getElementById('onl-css'))document.head.append(h('style',{id:'onl-css'},CSS));
 const field=(c,a)=>{const i=h('input.onl-in'+c,{type:'text',autocomplete:'off',spellcheck:false,...a});i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();i===ui.code?join():i.blur()}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();e.stopPropagation();(i===ui.code?e.key==='ArrowUp'?ask?ui.name:ui.make:ui.join:e.key==='ArrowUp'?ui.back:ask?ui.code:ui.make).focus()}});i.addEventListener('blur',()=>scrollTo(0,0));return i};
 ui.name=field('',{value:seats[0].name||'',maxLength:16,placeholder:'A nickname',autocapitalize:'words',enterkeyhint:'done'});ui.code=field('.onl-code',{value:net.spoken(whole),maxLength:120,placeholder:'ABCDE',autocapitalize:'characters',enterkeyhint:'go','aria-label':'Room code'});
 ui.code.addEventListener('input',()=>{const v=ui.code.value,c=net.readCode(v);if(c.length>5)whole=c;ui.code.value=net.spoken(c)||v.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5);ui.join.set({disabled:!typed()});if(ui.say.classList.contains('bad'))say()});
 ui.make=button({label:'New room',icon:'home',kind:ask?'cream':'primary',size:ask?'md':'lg',class:'onl-new',onClick:()=>make(o.first?.())});ui.join=button({label:'Join',kind:ask?'primary':'good',size:'lg',class:'onl-join',disabled:!whole,onClick:join});ui.back=button({label:'Back',kind:'dark',sfx:'back',class:'onl-back',onClick:back});ui.say=h('p.onl-say',{role:'status'});
 const row=h('div.onl-row',ui.code,ui.join),or=t=>h('div.onl-or',t);
 el=h('div.onl'+(ask?'.asked':''),{onpointerdown:e=>{if(e.target===el&&!wait)close()}},panel({title:'Play online',icon:'person',screws:false},h('label','Your name',ui.name),...ask?[row,or('or open your own room'),ui.make]:[ui.make,or("or join a friend's room"),row],ui.say,ui.back));
 (document.getElementById('ui')||document.body).append(el);say();scope=focusScope(el,{first:ask?ui.join:ui.make,back});bus.emit('sheet',{el:el.querySelector('.sp-panel')});      // as in Settings: the column leaves, the toy steps aside. close() takes it back, and every way out goes through close()
 if(o.go)join();return el}
function back(){if(wait){net.room?.end();return}close()}
/** Not the friend's version: fetch the newest one and start again with it (renew in tools/boot/boot-inline.js; ?room= stays in the address). It only comes back when that did not work. */
async function newest(){const me=el;say('Looking for the new version','wait');const r=await self.__boot?.renew?.(p=>{if(el===me)say('Unpacking the new version, '+Math.round(p*100)+'%','wait')});if(el!==me)return;
 if(r==='busy')say('The game is open in another window too. Close that one, then press again.','bad');
 else if(r==='newest'){say('You have the newest version. Now your friend loads the page again, then you join once more.');ui.back.set({label:'Back',onClick:back})}else location.reload()}
bus.on('room',e=>{if(!el||!wait)return;const r=e.room;if(e.what==='gone'){busy('');say(e.text,e.text?'bad':'');note('');if(e.why==='version')ui.back.set({label:'Load the page again',onClick:()=>wait?back():newest()});return}
 if(e.found)say('Found it. Connecting','wait');if(r.state==='lobby'){if(!r.host)note(r.full);close()}});
bus.on('play',close);
/** view.html?kind=ui&file=online ; state=bye&wait=60 : on its way out */
export async function init(){}
export async function preview(state=''){document.body.style.background='linear-gradient(#4f9fe0,#bfe3fb)';openOnline({code:state==='bye'?'':state});if(state==='bye'){await new Promise(r=>setTimeout(r,600));close()}}
