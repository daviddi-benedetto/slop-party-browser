// Full screen, whatever you play on. Computers, iPads and Android ask the browser for it. An iPhone lets no page fill its screen, but a game on the Home Screen opens without any browser around it: there we say how.
import {h,button,panel,icon,focusScope,toast} from './kit.js';
const root=document.documentElement,mq=q=>!!self.matchMedia?.(q).matches;
/** Opened from the Home Screen or as an installed app: there is no browser to get rid of. */
export const asApp=()=>navigator.standalone===true||mq('(display-mode:standalone)')||mq('(display-mode:fullscreen)')&&!document.fullscreenElement&&!self.desktop;
const ask=()=>root.requestFullscreen||root.webkitRequestFullscreen,now=()=>document.fullscreenElement||document.webkitFullscreenElement;
const iphone=()=>/iPhone|iPod/.test(navigator.userAgent),touch=()=>mq('(hover:none) and (pointer:coarse)');
export const isFull=()=>!!now()||mq('(display-mode:fullscreen)')||(innerWidth>=screen.width-1&&innerHeight>=screen.height-1);
/** Fill the screen or give it back. True = it worked. Has to come from a click or a key. */
export async function setFull(on){try{
  if(self.desktop?.setFullscreen){await self.desktop.setFullscreen(on);return true}
  if(!on){await (document.exitFullscreen||document.webkitExitFullscreen)?.call(document);return true}
  if(!ask()){howTo();return false}
  await ask().call(root,{navigationUI:'hide'});if(touch())screen.orientation?.lock?.('landscape').catch(()=>{});return true}
 catch{if(touch())howTo();else toast({text:on?'Press F11 for full screen':'Press F11 to leave full screen',sub:'The browser only listens to a key or a click here',icon:'grow',time:4});return false}}
const CSS=`.fs-btn{position:absolute!important;right:max(1.2rem,calc(env(safe-area-inset-right) + .6rem));top:max(1.1rem,calc(env(safe-area-inset-top) + .5rem));z-index:4}.fs-btn .sp-cap{min-height:2.9rem;padding:.15rem 1rem!important;font-size:var(--t2)!important}
.mn.low .fs-btn{right:max(.8rem,env(safe-area-inset-right));top:.8rem}.mn.low .fs-btn .sp-cap{min-height:2.9rem;min-width:2.9rem;padding:.2rem .7rem!important}.mn.low .fs-btn .sp-btn-text{display:none}.mn.dress .fs-btn,.mn.aside .fs-btn,.mn.go .fs-btn{opacity:0;pointer-events:none!important}
.fs-how{position:fixed;inset:0;z-index:80;pointer-events:auto;display:grid;place-items:center;background:#12325ab0;padding:1rem max(1rem,env(safe-area-inset-left));animation:fs-in .18s ease-out}@keyframes fs-in{from{opacity:0}}.fs-how .sp-panel{width:min(34rem,100%);max-height:100%;overflow:auto}
.fs-how h2{margin:.1rem 0 .7rem;font:400 var(--t4)/1.05 var(--num);text-align:center}.fs-how ol{list-style:none;margin:0 0 1rem;padding:0;display:grid;gap:.55rem;font-size:var(--t3);line-height:1.25}.fs-how li{display:flex;align-items:center;gap:.8rem}.fs-how li>i{flex:none;display:grid;place-items:center;width:2.1rem;height:2.1rem;border-radius:50%;background:#ffb52e;color:#3a2405;font:400 var(--t3)/1 var(--num)}
.fs-how svg.sh{width:1.5em;height:1.5em;vertical-align:-.35em;margin:0 .1em}`;
let styled=false;const style=()=>{if(!styled){styled=true;document.head.append(h('style',CSS))}};
const SHARE='<svg class="sh" viewBox="0 0 24 24" fill="none" stroke="#2b7fd6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M8 6.500 12 2.500l4 4M7 10H5v11h14V10h-2"/></svg>';
let open=null;
/** The three taps that make it a real app on a phone. */
export function howTo(){if(open)return;style();const step=(n,...k)=>h('li',h('i',String(n)),h('span',k)),share=h('span',{html:SHARE}),out=()=>{open?.scope.release();open?.el.remove();open=null},ok=button({label:'Got it',kind:'primary',onClick:out});
 const steps=iphone()?[step(1,'Tap Share ',share,' in Safari. It may hide behind the dots.'),step(2,'Choose ',h('b','Add to Home Screen'),'.'),step(3,'Open Slop Party from there. It fills the whole screen.')]
  :[step(1,'Open the menu of your browser.'),step(2,'Choose ',h('b','Add to Home screen'),' or ',h('b','Install'),'.'),step(3,'Open Slop Party from there. It fills the whole screen.')];
 const el=h('div.fs-how',panel({screws:false},h('h2','Play it like a real app'),h('ol',steps),ok));el.addEventListener('click',e=>e.target===el&&out());(document.getElementById('ui')||document.body).append(el);open={el,scope:focusScope(el,{first:ok,back:out})}}
/** The button in the corner of the main menu. Not there when nothing is left to fill. */
export function fullButton(){style();const b=button({label:'Full screen',icon:'grow',class:'fs-btn',onClick:()=>setFull(!now())}),see=()=>{b.hidden=!!self.desktop||asApp();b.set?.({label:now()?'Leave full screen':'Full screen'})};b.setAttribute('aria-label','Full screen');
 for(const n of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(n,see);see();return b}
