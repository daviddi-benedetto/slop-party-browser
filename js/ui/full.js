// Full screen, whatever you play on. Computers, iPads and Android ask the browser for it. An iPhone lets no page fill its screen, but a game on the Home Screen opens without any browser around it: there we say how.
import {h,button,panel,icon,focusScope,focusable,toast,TOUCH} from './kit.js';import {bus,load,save} from '../util.js';import {G} from '../game/state.js';
const root=document.documentElement,mq=q=>!!self.matchMedia?.(q).matches;
/** Opened from the Home Screen or as an installed app: there is no browser to get rid of. */
export const asApp=()=>navigator.standalone===true||mq('(display-mode:standalone)')||mq('(display-mode:fullscreen)')&&!document.fullscreenElement&&!self.desktop;
const ask=()=>root.requestFullscreen||root.webkitRequestFullscreen,now=()=>document.fullscreenElement||document.webkitFullscreenElement;
const iphone=()=>/iPhone|iPod/.test(navigator.userAgent),touch=()=>TOUCH;
export const isFull=()=>!!now()||mq('(display-mode:fullscreen)')||!touch()&&(innerWidth>=screen.width-1&&innerHeight>=screen.height-1);
/** Fill the screen or give it back. True = it worked. Has to come from a click or a key. */
export async function setFull(on,quiet){try{
  if(self.desktop?.setFullscreen){await self.desktop.setFullscreen(on);return true}
  if(!on){await (document.exitFullscreen||document.webkitExitFullscreen)?.call(document);return true}
  if(!ask()){howTo();return false}
  await ask().call(root,{navigationUI:'hide'});if(touch())screen.orientation?.lock?.('landscape')?.catch?.(()=>{});return true}
 catch{if(quiet)return false;if(touch())howTo();else toast({text:on?'Press F11 for full screen':'Press F11 to leave full screen',sub:'The browser only listens to a key or a click here',icon:'grow',time:4});return false}}
const CSS=`.fs-btn{position:absolute!important;right:max(1.2rem,calc(env(safe-area-inset-right) + .6rem));top:max(1.1rem,calc(env(safe-area-inset-top) + .5rem));z-index:4}.fs-btn .sp-cap{min-height:2.9rem;padding:.15rem 1rem!important;font-size:var(--t2)!important}
.mn.low .fs-btn{right:max(.8rem,env(safe-area-inset-right));top:.8rem}.mn.low .fs-btn .sp-cap{min-height:2.9rem;min-width:2.9rem;padding:.2rem .7rem!important}.mn.low .fs-btn .sp-btn-text{display:none}.mn.dress .fs-btn,.mn.aside .fs-btn,.mn.go .fs-btn,.mn.aside .fs-tip,.mn.go .fs-tip,.mn.dress .fs-tip{opacity:0;pointer-events:none!important}
.fs-how{position:fixed;inset:0;z-index:80;pointer-events:auto;display:grid;place-items:center;background:#12325ab0;padding:max(.7rem,env(safe-area-inset-top)) max(1rem,env(safe-area-inset-right)) max(.9rem,env(safe-area-inset-bottom)) max(1rem,env(safe-area-inset-left));animation:fs-in .18s ease-out}@keyframes fs-in{from{opacity:0}}.fs-how .sp-panel{width:min(39rem,100%);max-height:100%;overflow:auto;padding:1.2rem 1.6rem 1.6rem}
.fs-how h2{margin:.1rem 0 .7rem;font:400 var(--t4)/1.05 var(--num);text-align:center}.fs-how ol{list-style:none;margin:0 0 .5rem;padding:0;display:grid;gap:.5rem;font-size:var(--t3);line-height:1.25}.fs-how li{display:flex;align-items:center;gap:.8rem;min-height:2.6rem}.fs-how li>i{flex:none;display:grid;place-items:center;width:2.1rem;height:2.1rem;border-radius:50%;background:#ffb52e;color:#3a2405;font:400 var(--t3)/1 var(--num)}
.fs-how li small{display:block;font-size:var(--t2);font-weight:500;line-height:1.2;color:var(--ink-soft)}.fs-how .sp-btn{display:block;width:100%}.fs-how .chip{display:inline-grid;place-items:center;height:1.7em;min-width:1.7em;margin:0 .15em;padding:0 .3em;border-radius:.5em;vertical-align:middle;background:#fff;box-shadow:0 0 0 .08rem #cfa86c}.fs-how .chip svg{display:block;width:1.3em;height:1.3em}
.fs-tip{position:absolute;z-index:5;right:max(1.2rem,calc(env(safe-area-inset-right) + .6rem));top:calc(max(1.1rem,calc(env(safe-area-inset-top) + .5rem)) + 62px);display:flex;align-items:center;gap:.7rem;max-width:min(24rem,calc(100% - 2rem));min-height:56px;padding:.5rem .5rem .6rem 1rem!important;border-radius:1rem;background:linear-gradient(#4a515f,#343a45 45%)!important;color:var(--cream-hi)!important;box-shadow:0 .24rem 0 #1b1f27,0 .7rem 1.2rem rgba(22,48,84,.35);font:600 max(15px,var(--t2))/1.2 var(--font)!important;animation:fs-drop .3s var(--pop)}.mn.low .fs-tip{top:70px;right:max(.8rem,env(safe-area-inset-right));max-width:196px;gap:.2rem;padding-left:.8rem!important}
.fs-tip::before{content:"";position:absolute;right:18px;top:-7px;width:16px;height:16px;rotate:45deg;background:#4a515f}.fs-tip b{display:block;color:var(--amber);font:400 max(17px,var(--t3))/1.1 var(--num)}.fs-tip u{flex:none;display:grid;place-items:center;width:44px;height:44px;text-decoration:none}@keyframes fs-drop{from{transform:translateY(-.8rem);opacity:0}}
@media (hover:none) and (pointer:coarse){.fs-how{--t2:max(15px,calc(1.34rem*var(--text)*var(--k)))}.mn .fs-btn .sp-cap,.mn.low .fs-btn .sp-cap{min-height:44px;min-width:46px}}
@media (max-aspect-ratio:1/1){.mn .fs-btn .sp-btn-text{display:none}.mn .fs-btn .sp-cap{padding:.2rem .7rem!important}}`;
let styled=false;const style=()=>{if(!styled){styled=true;document.head.append(h('style',CSS))}};
const svg=(d,more='')=>'<svg viewBox="0 0 24 24" fill="none" stroke="#2b7fd6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>',chip=d=>h('span.chip',{html:svg(d)});
const SHARE='<path d="M12 15V3M8 6.500 12 2.500l4 4M7 10H5v11h14V10h-2"/>',DOTS='<path stroke-width="3.600" d="M5 12h.01M12 12h.01M19 12h.01"/>',PLUS='<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.500 12h7"/>';
let open=null;
/** The taps that make it a real app on a phone (Safari since iOS 26 keeps Share behind the dots; before that it was in the bar). */
export function howTo(){if(open)return;style();const step=(n,t,small)=>h('li',h('i',String(n)),h('span',t,small&&h('small',small))),out=()=>{open?.scope.release();open?.el.remove();open=null},ok=button({label:'Got it',kind:'primary',wide:true,onClick:out});
 const ua=navigator.userAgent,inside=iphone()&&!/Safari\//.test(ua),chrome=/CriOS|FxiOS|EdgiOS/.test(ua);                    // inside: another app shows the page, there is no Home Screen button in there
 const add=['Choose ',chip(PLUS),' ',h('b','Add to Home Screen')],go='Start Slop Party from your Home Screen.';
 const steps=inside?[step(1,'Open this page in Safari.','This app cannot put it on your Home Screen.'),step(2,['Tap ',chip(DOTS),' then Share ',chip(SHARE)]),step(3,add,'Scroll down a little to find it.')]
  :iphone()?[step(1,chrome?['Tap Share ',chip(SHARE),' in the address bar.']:['Tap ',chip(DOTS),' then Share ',chip(SHARE)],chrome?'':'No dots? Then Share is in the bar itself.'),step(2,add,'Scroll down a little to find it.'),step(3,go,'It fills the whole screen there.')]
  :[step(1,['Open the menu ',chip(DOTS.replace('M5 12h.01M12 12h.01M19 12h.01','M12 5h.01M12 12h.01M12 19h.01')),' of your browser.']),step(2,['Choose ',h('b','Add to Home screen'),' or ',h('b','Install'),'.']),step(3,go,'It fills the whole screen there.')];
 const el=h('div.fs-how',panel({screws:false},h('h2','Play it like a real app'),h('ol',steps),ok));el.addEventListener('click',e=>e.target===el&&out());(document.getElementById('ui')||document.body).append(el);open={el,scope:focusScope(el,{first:ok,back:out})}}
/** Somebody pressed Play on an Android phone: that tap may also fill the screen, like any game there. Not for people who left full screen on purpose. */
export function playFull(){const droid=/Android/.test(navigator.userAgent),no=load('nofull',false);if(!touch())return;if((droid||no)&&G.input)G.input.asked=true;if(droid&&!no&&ask()&&!now()&&!asApp())setFull(true,true)}   // asked: input.js need not do it again with the first tap of the match
/** For the pause menu on a phone: {label,on} or null when there is nothing to fill. */
export const fullWord=()=>!touch()||self.desktop||asApp()?null:{label:now()?'Leave full screen':'Full screen',on:!now()};
/** After the first match on a phone, once: a small plate under the button. */
let played=false,tip=null;const untip=()=>{const t=tip;tip=null;clearTimeout(t?._t);t?.remove()};
function hint(){if(tip||!played||!touch()||self.desktop||asApp()||now()||load('fstip',false))return;const at=document.querySelector('.mn');if(!at)return;save('fstip',true);style();
 const x=h('u',icon('close'));tip=focusable(h('button.fs-tip',{type:'button'},h('span',h('b','Full screen?'),'No bars, just the game'),x),{click(e){const no=x.contains(e.target);untip();if(!no)setFull(true)},sfx:'none'});at.append(tip);tip._t=setTimeout(untip,14e3)}
bus.on('play',()=>{played=true;untip()});bus.on('menu',()=>setTimeout(hint,1400));
/** The same from a button: what was chosen by hand is remembered. */
export const byHand=on=>{if(touch())save('nofull',!on);return setFull(on)};
/** The button in the corner of the main menu. Not there when nothing is left to fill. */
export function fullButton(){style();const b=button({label:'Full screen',icon:'grow',class:'fs-btn',onClick:()=>{untip();byHand(!now())}}),see=()=>{b.hidden=!!self.desktop||asApp();b.set?.({label:now()?'Leave full screen':'Full screen'})};b.setAttribute('aria-label','Full screen');
 for(const n of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(n,see);see();return b}
