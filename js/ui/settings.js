// Pause menu, settings (tabs), "click to play" plate and the frame counter. Exports the live `settings` object (saved in the browser) and PRESETS.
import {isRace} from '../game/modes.js';import {isFull,setFull,byHand,fullWord,howTo,asApp,escOurs,thrown,stayOut,follow} from './full.js';import {bus,clamp,load,save} from '../util.js';import {G} from '../game/state.js';import {withSeat,join,leave as getUp} from '../game/seats.js';import {volumes,setVolume,playFn} from '../audio.js';
import {h,icon,button,stepper,slider,toggle,tabs,panel,keycap,focusable,focusScope,show,hide,replay,toast,hex,setDevice} from './kit.js';

/** A phone or a tablet (iPads call themselves Macs, but no Mac has a touch screen); the same test as G.phone in engine.js. */
const phone=/[?&]phone=[01]/.test(location.search)?/[?&]phone=1/.test(location.search):!!(matchMedia?.('(hover:none) and (pointer:coarse)').matches||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),iphone=/iPhone|iPod/.test(navigator.userAgent),buzz='vibrate' in navigator,desk=()=>self.desktop||null;
/** What one quality step sets. Changing one of these by hand makes the quality 'custom'. engine.js, blur.js and particles.js read the single values. */
export const PRESETS={
 low:   {shadows:'low',   ao:'off', aa:'smaa',     bloom:.7,dof:false,effects:'low',   resScale:.8},
 medium:{shadows:'medium',ao:'low', aa:'smaa',     bloom:.9,dof:true, effects:'medium',resScale:1},
 high:  {shadows:'high',  ao:'high',aa:'smaa',     bloom:1, dof:true, effects:'high',  resScale:1},
 ultra: {shadows:'ultra', ao:'high',aa:'smaaultra',bloom:1, dof:true, effects:'high',  resScale:1}};
// phones: engine.js counts the dots of a small screen itself, so nothing is made softer here; Balanced goes without the three things a phone pays most for (speed20's numbers)
if(phone){for(const q of['low','medium','high'])PRESETS[q].resScale=1;Object.assign(PRESETS.medium,{ao:'off',aa:'smaa',dof:false})}
const PART=Object.keys(PRESETS.high),VER=9,FIRST=phone?'medium':'high';      // FIRST: the quality a new player starts with. Measured on a small laptop (MacBook Neo, full screen, full sharpness): simpler steps are not faster there
export const DEFAULTS={sens:1,aimSens:1,padSens:1,touchSens:1,touchSize:1,touchAlpha:.8,touchLeft:false,autoFire:false,autoQuality:true,invertY:false,aimAssist:1,rumble:true,pauseKey:'KeyP',
 toggleCrouch:false,toggleSprint:false,toggleAim:false,autoSprint:false,rawMouse:true,shake:1,numbers:true,crosshair:true,rude:true,firstCard:true,outline:'normal',
 quality:FIRST,...PRESETS[FIRST],resolution:'native',adaptive:phone,adaptiveMin:phone?.6:.75,frameRate:phone?'60':'display',vsync:true,      // a computer draws every dot of its screen at every refresh of it, and never gets softer by itself: clarity first, whoever wants it softer in heavy moments switches that on; a phone keeps what saves its battery
 speedBlur:0,sharpen:phone?.4:1,vignette:.5,brightness:1,contrast:1,saturation:1,fov:90,splitLayout:'side',showFps:false,textSize:1};
const VOL={master:.8,sfx:.9,music:.5,ui:.8},
 LIMIT={sens:[.1,4],aimSens:[.2,2],padSens:[.3,2.5],touchSens:[.3,2.5],touchSize:[.8,1.3],touchAlpha:[.3,1],aimAssist:[0,1],fov:[60,120],shake:[0,1],resScale:[.5,1.5],adaptiveMin:[.5,.9],bloom:[0,1.5],speedBlur:[0,1],sharpen:[0,1],vignette:[0,1],brightness:[.7,1.4],contrast:[.8,1.2],saturation:[0,1.4]},
 ONE={quality:['low','medium','high','ultra','custom'],resolution:['native','2160','1440','1080','900','720'],frameRate:['30','60','120','display','max'],shadows:['off','low','medium','high','ultra'],ao:['off','low','high'],aa:['off','smaa','smaaultra'],effects:['low','medium','high'],splitLayout:['side','stacked'],outline:['off','normal','strong'],textSize:[.9,1,1.15,1.3],pauseKey:['KeyP','KeyO','KeyL','KeyM','KeyB','KeyN']},      // pauseKey: only letters the game does not use (input.js, KEYS)
 WAS={fov:85,adaptive:true,frameRate:'60',speedBlur:1,sharpen:.4};                                                    // the defaults up to version 5
const same=(a,b)=>PART.every(k=>a[k]===b[k]),parts=s=>Object.fromEntries(PART.map(k=>[k,s[k]]));
/** Saved values, but only the ones that still make sense (right type, inside the range). Exported for tests. */
export function restore(o){const s={...DEFAULTS};o=o&&typeof o==='object'?{...o}:{};
 if(!(o.v>=2)){if(o.fov===100)delete o.fov;if(o.resScale===1)delete o.resScale;if(o.dof===true)delete o.dof}          // before 1.3: 100 degrees was our old default, not anybody's choice; the other two were the only setting there was
 if(o.v===4&&o.sens===.65)delete o.sens;                                                                            // for a few minutes 1.5.4 had a slower mouse: nobody chose that
 if(!(o.v>=6))for(const k in WAS)if(o[k]===WAS[k])delete o[k];                                                      // the whole list is saved at every start, so an old default looks just like a choice. Whatever still stands on it follows to the new one, once
 if(!phone&&!(o.v>=7)){if(o.adaptiveMin===.6)delete o.adaptiveMin;if(o.adaptive===false&&o.quality!=='ultra'&&o.quality!=='custom')delete o.adaptive}      // version 6 had it off on computers: whoever plays on the default quality follows to the new default, whoever picked 'ultra' or a mix keeps what was picked
 if(!phone&&!(o.v>=8)){if(o.adaptive===true&&(o.quality||FIRST)===FIRST)delete o.adaptive}      // version 7 had it on by default: full sharpness is the default again
 if(!phone&&!(o.v>=9)&&(o.quality||FIRST)===FIRST)delete o.autoQuality;      // until version 8 a computer never fitted itself (fit.js), and that was nobody's choice
 if(o.aa==='fxaa')o.aa='smaa';                                                                                      // one way of smoothing since 1.9.1
 if(phone&&!(o.v>=3)&&o.quality!=='custom')for(const k of PART)delete o[k];                                          // the presets got other numbers on phones: that is not a mix of your own
 if(PRESETS[o.quality])Object.assign(s,PRESETS[o.quality]);
 for(const k in s){const v=o[k];if(typeof v!==typeof s[k]||(typeof v==='number'&&!Number.isFinite(v))||(ONE[k]&&!ONE[k].includes(v)))continue;s[k]=LIMIT[k]?clamp(v,...LIMIT[k]):v}
 if(PRESETS[s.quality]&&!same(s,PRESETS[s.quality]))s.quality='custom';s.v=VER;if(o.mine&&PART.every(k=>typeof o.mine[k]===typeof s[k]))s.mine=o.mine;return s}
export const settings=restore(load('settings',{}));
G.settings=settings;const store=()=>save('settings',settings);store();
let wait=0,step=settings.quality;const tell=()=>{clearTimeout(wait);wait=setTimeout(()=>bus.emit('settings',{}),140)};   // the engine rebuilds its buffers on every `settings`: once per change, not once per slider step
function put(k,v){settings[k]=v;if(k==='quality'||PART.includes(k))settings.autoQuality=false;                      // chosen by hand: from now on the engine leaves it alone
 if(k==='quality'){if(PRESETS[v])Object.assign(settings,PRESETS[v]);else if(settings.mine)Object.assign(settings,settings.mine);step=v}
 else if(PART.includes(k)){settings.quality=step='custom';settings.mine=parts(settings)}
 store();if(k==='fov')lookAgain();if(k==='showFps')fps.hidden=!v||G.phase==='menu';tell()}
/** The cameras stand still while paused; wake them for one frame so a new field of view shows at once. */
function lookAgain(){if(G.paused)for(const s of G.seats||[])if(s.rig&&s.actor)try{withSeat(s,()=>s.rig.update(1/60))}catch{}}

const CSS=`
.st{--z:calc(var(--text)*var(--k,1));position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:flex-start;gap:1.7rem;padding:var(--my) var(--mx)}
.st-pause{z-index:50;display:grid;grid-template-columns:auto minmax(0,auto);justify-content:start;align-content:center;align-items:start}.st::before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(22,34,52,.62),rgba(22,34,52,.3) 45%,transparent 75%);pointer-events:none}.st>*{position:relative}
/* every width that holds words grows with the player's own text size (--text) */
.st-menu{width:calc(25rem*var(--z));flex:none}.st-menu .sp-panel-body{gap:.75rem}.st-menu .sp-cap{justify-content:flex-start;gap:.8rem;min-height:calc(3.4rem*var(--z));font-size:var(--t3)}.st-menu .sp-btn--lg .sp-cap{min-height:calc(4.4rem*var(--z));padding-left:1.2rem;font-size:var(--t4)}.st-menu .sp-btn--lg .sp-ico{margin-inline:calc((var(--t3) - var(--t4))*.62)}/* the big triangle sits right above the small icons, and all words start on one line */.st-menu.has-title,.st-cards.has-title{padding-top:calc(1.1rem + 2.1rem*var(--z))}
.st-wide .st-menu{width:calc(35rem*var(--z))}.st-own[hidden]{display:none}.st-own .sp-row-ctl{width:calc(15rem*var(--z))!important}.st-own .sp-btn{margin-top:.35rem}
.st-say{display:flex;align-items:center;gap:.6rem;padding:.1rem .3rem .15rem;font-weight:600;font-size:var(--t2);line-height:1.2;color:var(--ink-soft)}.st-say[hidden]{display:none}.st-say .sp-ico{flex:none;color:#c27a0e}
.st-by-who{display:flex;align-items:center;gap:.6rem;font-weight:600;font-size:var(--t2);line-height:1.15}.st-by-who i{flex:none;width:1.2rem;height:1.2rem;border-radius:50%;background:var(--c);box-shadow:0 0 0 .16rem #fff}
.st-place{display:flex;align-items:center;gap:.6rem;padding:0 .2rem;font-weight:600;font-size:var(--t2);color:var(--ink-soft);white-space:nowrap}.st-place b{font:400 var(--t4)/1 var(--num);color:var(--ink)}.st-place .sp-ico{color:#c27a0e;font-size:var(--t3)}
.st-cards{width:calc(35rem*var(--z));min-width:0}.st-list{display:flex;flex-direction:column;gap:.55rem;max-height:min(calc(35rem*var(--z)),calc(100vh - 2*var(--my) - 7.5rem));margin:0 -.5rem -.9rem 0;padding:.1rem .5rem 1.1rem 0;-webkit-mask:linear-gradient(#000 calc(100% - 1.1rem),transparent);mask:linear-gradient(#000 calc(100% - 1.1rem),transparent)}
.st-card{position:relative;flex:none;display:flex;align-items:center;gap:.95rem;min-height:5.1rem;padding:.35rem 1rem .4rem .45rem;border-radius:var(--r-m);background:#f6e2bb;box-shadow:inset 0 .14rem .16rem rgba(130,84,20,.24),0 .09rem 0 #fffdf6}
.st-pic{position:relative;flex:none;width:4.4rem;height:4.4rem;border-radius:.9rem;display:grid;place-items:center;font-size:2rem;color:#fff1d6;background:radial-gradient(circle at 38% 25%,color-mix(in srgb,var(--c),#fff 45%),var(--c) 72%);box-shadow:inset 0 .1rem 0 rgba(255,255,255,.5),0 .2rem 0 color-mix(in srgb,var(--c),#000 42%)}
.st-pic canvas.ready~.sp-ico{display:none}.st-pic canvas{position:absolute;inset:-.1rem;width:4.6rem;height:4.6rem}
.st-card b{display:block;font:400 var(--t3)/1.12 var(--num)}.st-card small{display:block;font-size:var(--t2);font-weight:600;line-height:1.15;color:var(--ink-soft);white-space:pre-line;text-wrap:balance}
.st-n{flex:none;margin-left:auto;padding:.25rem .6rem .3rem;border-radius:.7rem;background:var(--ink);color:var(--amber);font:400 var(--t3)/1 var(--num)}
.st-set{width:min(calc(59rem*var(--z)),100%);height:min(calc(50rem*var(--z)),calc(100% - 1.6rem));margin-top:.6rem;display:flex;flex-direction:column;padding:calc(1.1rem + 2.1rem*var(--z)) 1.5rem 1.6rem!important}.st-set>.sp-panel-body{flex:1;min-height:0;display:flex;flex-direction:column;gap:.65rem}
#ui .st-x{position:absolute;right:-.7rem;top:-.8rem;z-index:4}
.st-set>.sp-panel-body>.sp-tabs{gap:.35rem;margin:0 0 .15rem}.st-set>.sp-panel-body>.sp-tabs>.sp-tab{flex:1 1 0;min-width:0;flex-direction:column;gap:.1rem;height:calc(3.9rem*var(--z));padding:0 .1rem!important;font-size:var(--t2)!important;line-height:1.1;border-radius:.95rem}.st-set .sp-tab .sp-ico{font-size:var(--t2)}
.st-page{flex:1;min-height:0;scroll-padding:.6rem 0 1.5rem;margin:0 -.7rem 0 -.2rem;padding:.2rem .7rem 1.1rem .2rem;-webkit-mask:linear-gradient(#000 calc(100% - 1.1rem),transparent);mask:linear-gradient(#000 calc(100% - 1.1rem),transparent)}
.st-grid{display:flex;flex-direction:column;gap:.42rem}.st-grid .sp-row{flex:1 0 auto;min-height:calc(3.3rem*var(--z));max-height:calc(5rem*var(--z));padding:.12rem .6rem .12rem 1rem;border-radius:1rem}
.st-grid .sp-row-label{gap:.75rem;font-size:var(--t3);line-height:1.1}.st-grid .sp-row-label .sp-ico{font-size:var(--t3)}.st-grid .sp-row-label small{font-size:var(--t1);line-height:1.1}
.st-grid .sp-row-ctl{width:calc(21.5rem*var(--z));justify-content:flex-end;gap:.5rem}.st-grid .sp-stepper .sp-row-ctl{width:calc(21.5rem*var(--z));justify-content:space-between}.st-grid .sp-track{flex:1;width:auto}.st-grid .sp-slide-val{width:calc(4.6rem*var(--z));font-size:var(--t3)}.st-grid .sp-step-val{font-size:var(--t3)}
.st-grid .sp-row[data-k=resolution]{min-height:calc(4.2rem*var(--z));cursor:default}.st-grid .sp-row[aria-disabled=true]{cursor:default}.st-grid .sp-row[aria-disabled=true]>*{opacity:.5}
.st-def{position:absolute;top:.28rem;bottom:.28rem;left:calc((100% - 1.8rem)*var(--d) + .8rem);width:.2rem;border-radius:.1rem;background:#8a5a14;opacity:.6}
.st-mine .sp-row-label::after{content:"";flex:none;width:.7rem;height:.7rem;border-radius:50%;background:#e8920a;box-shadow:0 0 0 .12rem #fffaf0}
.st-h{flex:none;margin:.6rem .3rem 0;font:400 var(--t3)/1 var(--num);color:#8a5a14}.st-h:first-child{margin-top:.1rem}
.st-tell{flex:none;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.15rem 1.2rem;align-items:center;align-content:center;height:calc(7.7rem*var(--z));padding:.5rem 1rem .6rem 1.2rem;border-radius:1.1rem;color:var(--cream-hi);background:linear-gradient(#4a515f,#343a45 45%);box-shadow:inset 0 .11rem 0 rgba(255,255,255,.2),0 .22rem 0 #1b1f27}
.st-tell b{font:400 var(--t3)/1.1 var(--num);color:var(--amber)}.st-tell p{margin:0;font-weight:500;font-size:var(--t2);line-height:1.2;grid-column:1;text-wrap:pretty}.st-tell small{grid-column:1;display:flex;align-items:center;gap:.2rem 1.4rem;flex-wrap:wrap;margin-top:.2rem;font-size:var(--t1);line-height:1.2;font-weight:500;color:#e6e0d0}
.st-tell small span{display:inline-flex;align-items:center;gap:.5rem}.st-cost i{width:1.3rem;height:.6rem;border-radius:.25rem;background:rgba(255,255,255,.22)}.st-cost i.on{background:var(--amber)}.st-cost i.on.hot{background:#ff8a5c}
.st-undo{grid-column:2;grid-row:1/4}.st-grid>.sp-btn{flex:none;margin-top:.3rem}
.st-plate{flex:none;display:flex;align-items:center;gap:1rem;padding:.55rem 1.1rem .6rem 1rem;border-radius:1rem;background:#e4f1fb;color:#24405c;box-shadow:inset 0 .1rem .14rem rgba(50,90,130,.22),0 .09rem 0 #fffdf6;font-size:var(--t1);line-height:1.2;font-weight:600}.st-plate>.sp-ico{flex:none;font-size:var(--t4);color:#2f74b8}.st-plate>span{flex:1}.st-plate>.sp-btn{flex:none}.st-plate b{display:block;font-weight:600;font-size:var(--t2)}.st-plate.warn{background:#ffe0a3;color:#4d3000}.st-plate.warn>.sp-ico{color:#b05d00}
.st-key{position:relative;flex:none;display:grid;grid-template-columns:1fr calc(17rem*var(--z)) calc(7rem*var(--z));align-items:center;min-height:calc(3.1rem*var(--z));padding:.05rem .7rem .05rem 1.1rem;border-radius:1rem;background:#f6e2bb;box-shadow:inset 0 .12rem .14rem rgba(130,84,20,.22),0 .09rem 0 #fffdf6;font-weight:600;font-size:var(--t3);white-space:nowrap}[data-nav=keys] .st-key:focus{background:#fbeccc;box-shadow:0 0 0 .16rem var(--amber)}
.st-key>span{display:flex;gap:.4rem;align-items:center;justify-content:center}.st-key .sp-key{font-size:var(--t2)}.st-key i{font-style:normal;font-weight:500;font-size:var(--t1);color:var(--ink-soft)}
.st-key.top{background:none;box-shadow:none;min-height:2rem;color:#8a5a14}.st-key.top .sp-ico{font-size:var(--t4);color:#a87832}
.st-song{display:flex;gap:1.3rem;align-items:center;padding:.8rem 1.4rem .9rem 1.1rem;border-radius:1.2rem;background:linear-gradient(#4a515f,#343a45 45%);color:var(--cream-hi);box-shadow:inset 0 .11rem 0 rgba(255,255,255,.22),0 .24rem 0 #1b1f27}
.st-song>i{flex:none;width:7rem;height:7rem;border-radius:50%;background:radial-gradient(circle,#2e333d 0 7%,#ffb52e 8% 33%,#c9831a 34% 36%,transparent 37%),conic-gradient(from 20deg,#fff3 0 6%,transparent 12% 50%,#fff3 56%,transparent 62%),repeating-radial-gradient(circle,#1d2027 0 .1rem,#333945 .12rem .2rem);box-shadow:0 .18rem 0 #12141a;animation:st-turn 1.8s linear infinite}@keyframes st-turn{to{transform:rotate(1turn)}}
.st-song b{display:block;margin-bottom:.25rem;font:400 var(--t4)/1.1 var(--num);color:var(--amber)}.st-song p{margin:0;font-weight:500;font-size:var(--t2);line-height:1.28;overflow-wrap:anywhere}.st-song small{display:block;margin-top:.35rem;font-size:var(--t1);line-height:1.2;color:#e6e0d0}
.st-cred>.st-h{margin:1rem .3rem .45rem}.st-cred>.st-h:first-child{margin-top:.1rem}.st-priv{display:flex;flex-direction:column;gap:.5rem}.st-priv .st-by{flex-direction:row;align-items:flex-start;justify-content:flex-start;gap:.8rem;background:#e4f1fb;color:#24405c;box-shadow:inset 0 .1rem .14rem rgba(50,90,130,.22),0 .09rem 0 #fffdf6}.st-priv .st-by>.sp-ico{flex:none;margin-top:.1rem;font-size:var(--t3);color:#2f74b8}.st-by p{margin:.1rem 0 0;font-weight:500;font-size:var(--t2);line-height:1.24;text-wrap:pretty;overflow-wrap:anywhere}
.st-cred .st-by,.st-cred .st-song{position:relative}.st-cred a{color:inherit;text-decoration:underline;text-underline-offset:.16em;border-radius:.3rem;position:relative}.st-cred{display:flex;flex-direction:column}.st-cred>*{flex:none}.st-cred .st-grid{flex:1 0 auto;grid-auto-rows:minmax(min-content,1fr);display:grid;grid-template-columns:1fr 1fr;gap:.55rem .9rem}.st-cred .wide{grid-column:1/-1}
.st-set>.sp-panel-body>.sp-tabs>.sp-tab.st-long{flex-grow:1.75;white-space:nowrap}
.st-by{display:flex;flex-direction:column;justify-content:center;padding:.4rem 1.1rem .5rem;border-radius:1rem;background:#f6e2bb;box-shadow:inset 0 .12rem .14rem rgba(130,84,20,.22),0 .09rem 0 #fffdf6}.st-by b{font-weight:600;font-size:var(--t3);line-height:1.15}.st-by b a{text-decoration-color:rgba(46,51,61,.35)}.st-by small{text-wrap:balance;font-size:var(--t1);font-weight:600;line-height:1.2;color:var(--ink-soft)}
.st-click{z-index:48;cursor:pointer;flex-direction:column;gap:1.1rem}.st-click .sp-title{font-size:var(--t6)}.st-click .st-mouse{font-size:6rem;color:var(--cream-hi);filter:drop-shadow(0 .3rem 0 var(--ink-deep));animation:st-nod 1s ease-in-out infinite alternate}
@keyframes st-nod{to{transform:translateY(-.5rem) rotate(4deg)}}
.st-hint{position:fixed;left:50%;top:62%;translate:-50% 0;z-index:44;font-size:var(--t3);pointer-events:none}
.st-click{justify-content:center!important}.st-click::before{background:rgba(22,34,52,.55)}
.st-fps{position:fixed;right:max(.8rem,env(safe-area-inset-right));top:.6rem;z-index:65;text-align:right;font-size:var(--t2);line-height:1.15;pointer-events:none;color:var(--cream-hi)}.st-fps.bad b{color:#ff9d7e}.st-fps b{font-weight:400}.st-fps small{display:block;font:600 var(--t1)/1.2 var(--font)}
@media (max-height:520px),(max-width:900px){.st{padding:1.1rem max(.7rem,env(safe-area-inset-left)) .7rem}.st-set{width:min(calc(59rem*var(--z)),100%);height:calc(100% - .6rem)}.st-set>.sp-panel-body>.sp-tabs>.sp-tab{height:calc(2.6rem*var(--z))}.st-set>.sp-panel-body>.sp-tabs .sp-tab>.sp-ico,.st-tell small{display:none}.st-tell{height:auto;min-height:calc(4.4rem*var(--z));padding:.35rem .8rem .45rem .9rem}.st-list{max-height:calc(100vh - 9rem)}.st-menu .sp-panel-body{gap:.4rem}.st-menu .sp-cap{min-height:2.6rem}.st-menu .sp-btn--lg .sp-cap{min-height:3.2rem}.st-cards{flex:1 1 0}}
@media (max-aspect-ratio:1/1){.st-pause{grid-template-columns:1fr}.st-menu,.st-cards{width:100%;flex:none}.st-list{max-height:34vh}.st-cred .st-grid{grid-template-columns:1fr}.st-song>i{display:none}
 .st-set>.sp-panel-body>.sp-tabs>.sp-tab:not(.on){flex:.6 1 0}.st-set>.sp-panel-body>.sp-tabs>.sp-tab:not(.on)>span{display:none}.st-set>.sp-panel-body>.sp-tabs>.sp-tab{flex:1.8 1 0}.st-set>.sp-panel-body>.sp-tabs>.sp-tab.st-long.on{flex-grow:3.6}.st-set>.sp-panel-body>.sp-tabs>.sp-tab.st-long:not(.on){flex-grow:.6}.st-set>.sp-panel-body>.sp-tabs .sp-tab:not(.on)>.sp-ico{display:block}
 .st-grid .sp-row{padding:.1rem .4rem .1rem .7rem;gap:.4rem}.st-grid .sp-row-label{font-size:var(--t2);white-space:normal}.st-grid .sp-row-label>.sp-ico{display:none}.st-grid .sp-row-ctl,.st-grid .sp-stepper .sp-row-ctl{width:13.5rem}.st-grid .sp-step-val,.st-grid .sp-slide-val{font-size:var(--t2)}.st-key{grid-template-columns:1fr 10.5rem 4rem;font-size:var(--t2)}.st-key .sp-key{font-size:var(--t1)}}
/* fingers: nothing under 14 px, nothing to hit under 44 px, room for the notch and the home bar */
.st-thumbs{grid-column:3;grid-row:1/4;position:relative;display:block;width:7.6rem;height:3.6rem;border-radius:.6rem;background:linear-gradient(#6db4ee,#bfe3fb 62%,#e9e2d2 62%);box-shadow:0 0 0 .18rem #14171d;overflow:hidden}.st-thumbs u{position:absolute;opacity:var(--a);border-radius:50%;background:#fff1d6;box-shadow:0 0 0 .06rem #2e333d66;width:calc(var(--d)*.72rem*var(--u));aspect-ratio:1;right:calc(.45rem - var(--x)*.72rem*var(--u));bottom:calc(.4rem - var(--y)*.72rem*var(--u))}
.st-thumbs u.fire{background:#ffb52e}.st-thumbs u.stick{--d:2;right:auto;left:.7rem;bottom:.6rem;background:radial-gradient(circle,#fff1d6 0 36%,#2e333d55 40% 62%,#fff1d6 66%)}.st-thumbs.left{transform:scaleX(-1)}
@media (hover:none) and (pointer:coarse){.st,.st-hint,.st-fps{--t1:max(14px,calc(1.12rem*var(--text)*var(--k)));--t2:max(15px,calc(1.34rem*var(--text)*var(--k)))}
 .st{padding-left:max(.7rem,env(safe-area-inset-left));padding-right:max(.7rem,env(safe-area-inset-right));padding-top:max(1.1rem,env(safe-area-inset-top));padding-bottom:max(.7rem,env(safe-area-inset-bottom))}
 .st-grid{gap:8px}.st-grid .sp-row{min-height:52px;max-height:none;flex:none}.st-set>.sp-panel-body>.sp-tabs{gap:6px}.st-set>.sp-panel-body>.sp-tabs>.sp-tab{height:44px;min-height:44px}.st-tell{grid-template-columns:minmax(0,1fr) auto auto}.st-page{scroll-padding:8px}.st-page.sp-scroll{scrollbar-width:none}
 .st-menu .sp-cap{min-height:46px!important}.st-menu .sp-btn--lg .sp-cap{min-height:56px!important}.st-menu .sp-panel-body{gap:9px!important}.st-menu .sp-btn:not(.sp-btn--lg) .sp-cap{white-space:normal;line-height:1.05;padding:.15rem .8rem;gap:.55rem}.st-place,.st-by-who{grid-column:1/-1}.st-list{gap:8px;scrollbar-width:none}.st-pause .st-menu>.sp-panel-body{display:grid;grid-template-columns:1fr 1fr}.st-menu .sp-btn--lg,.st-pause .st-own,.st-pause .st-odd{grid-column:1/-1}#ui .st-x{right:-.4rem;top:-.7rem}#ui .st-x::before{content:"";position:absolute;inset:-6px}}
@media (hover:none) and (pointer:coarse) and (max-height:560px) and (min-aspect-ratio:1/1){.st-pause .st-menu{width:min(29rem,54vw);padding-top:calc(1.2rem + 1.7rem*var(--z))!important;padding-bottom:1.4rem}.st-place{position:absolute;right:0;top:-1.95rem}.st-place b{font-size:var(--t3)}.st-w{display:none}.st-pause{grid-template-columns:auto minmax(0,1fr)!important}.st-cards{width:100%;max-width:calc(35rem*var(--z))}.st-pause{gap:1.2rem}.st-list{max-height:calc(100dvh - 8.5rem)}.st-set{width:100%;padding:calc(1rem + 1.7rem*var(--z)) 1rem 1.1rem!important}.st-tell{min-height:58px;padding:.3rem .8rem .4rem .9rem}}
@media (hover:none) and (pointer:coarse) and (max-aspect-ratio:1/1){.st-tell{min-height:84px}.st-grid .sp-row{flex-wrap:nowrap}.st-pause{align-content:center}.st-list{max-height:max(8rem,calc(100dvh - 37rem))}}
.st-fps:has(~.st .st-set){display:none}   /* a small screen has no room for both: the counter would lie on the X */
@media (min-width:1000px) and (min-height:521px){.st-fps:has(~.st .st-set){display:block}.st-fps[hidden]{display:none}}
@media (prefers-reduced-motion:reduce){.st-click .st-mouse,.st-song>i{animation:none}}`;


let root,fps,hint,clicker,pauseEl,setEl,pScope,sScope,cScope,page='',body,tabBar,card,padSeen=false,left=null,R={},now=null;
const inFight=()=>G.phase==='play'||G.phase==='countdown';
const open=e=>e&&!e.hidden&&!e.classList.contains('sp-out');

// ---------------------------------------------------------------- pause
const nap=ms=>new Promise(r=>setTimeout(r,ms)),fresh=()=>navigator.userActivation?.isActive!==false&&!(G.input?.escAt>=G.input?.deskAt),wantsMouse=()=>{const i=G.input;return!!i&&i.device==='keyboard'&&!i.free&&!!i.canvas?.requestPointerLock};
// fresh: a click or key close by that a browser lets us do things with. Escape is none, even when a click was just before it
let way=0,openAt=0;
/** Back to the fight. A browser only hands over the mouse after a click or a normal key, not after Esc (unless we gave it away ourselves): then ask for a click, still paused. */
function resume(){closePause();if(wantsMouse()&&!fresh()&&!G.input.gave)return askClick();back()}
function askClick(){if(clicker.hidden===false&&cScope)return;show(clicker);cScope=focusScope(clicker,{first:clicker,back,key:e=>e.code===settings.pauseKey&&!e.repeat&&(back(),true)})}
/** Straight from the click or key. If Escape threw us out of full screen, that comes back first: the match waits until the screen stands still and the mouse is ours again (Safari drops it while the window grows). */
async function back(){closeClick();if(!(thrown()&&fresh()&&G.input?.device!=='touch'))return go();
 const i=G.input,mine=++way;if(wantsMouse())i.early?.();if(await setFull(true,true)){const t=performance.now();for(let calm=0;calm<4&&performance.now()-t<2400;){await nap(60);if(isFull()&&wantsMouse()&&!i.locked&&!i.asking&&!i.again&&performance.now()-t<950){i.grab();calm=0;continue}calm=isFull()&&(!wantsMouse()||i.locked||!i.asking&&!i.again)?calm+1:0}}
 if(mine!==way||!G.paused||pauseEl)return;if(wantsMouse()&&!i.locked)return askClick();go()}
function go(){way++;closeClick();bus.emit('pause',{on:false})}
function closeClick(){cScope?.release();cScope=null;if(clicker)clicker.hidden=true}
function closePause(){pScope?.release();pScope=null;tellFull=()=>{};if(pauseEl){const e=pauseEl;pauseEl=null;hide(e).then(()=>e.remove())}}
function closeAll(){closeSettings();closePause();closeClick()}
/** What the pause menu says about full screen; again when Escape ends it while the menu is open. */
let tellFull=()=>{};
/** The letter on the pause key, as this keyboard prints it. */
const keyName=(c=settings.pauseKey)=>(G.input?.layout?.get(c)||c.slice(3)).toUpperCase();
/** A button that asks once more before it throws a running match away. */
function sure(o,ask){let t=0;const b=button({...o,onClick(){if(G.mode==='practice'||t){clearTimeout(t);t=0;o.onClick();return}
 b.set({label:ask});replay(b,'sp-no');t=setTimeout(()=>{t=0;b.set({label:o.label})},2600)}});return b}
const TH=['','1st','2nd','3rd'];
function place(){if(!isRace(G.mode)||!G.me||G.seats?.length>1)return null;const t=G.match?.table?.()||[],r=t.find(x=>x.isMe)?.rank||1,n=G.match?.target;if(!t.some(x=>x.kos>0))return null;      // nobody has a point yet: no places either
 return h('div.st-place',icon('trophy'),h('b',TH[r]||r+'th'),h('span',(G.me.kos||0)+(n>0?` of ${n}`:''),h('span.st-w',' knockouts')))}
/** With several people: whose button was it? */
const paused=s=>s&&G.seats?.length>1?h('div.st-by-who',h('i',{style:{'--c':hex(s.team)}}),h('span',(s.name||'Player '+(s.i+1))+' stopped the game')):null;
function cardList(a=G.me){const n=new Map();for(const id of a?.cards||[])n.set(id,(n.get(id)||0)+1);if(!n.size)return null;
 const list=h('div.st-list.sp-scroll'),p=panel({title:'Your cards',icon:'cards',class:'st-cards',screws:false},list);
 Promise.all([import('./draft.js'),import('./cardpics.js')]).then(([d,pics])=>{for(const [id,c] of n){const i=d.cardInfo(id);let art=null;try{art=i.weapon?pics.weaponImage(i.weapon,128):pics.cardImage(id,128)}catch{}
  list.append(h('div.st-card',h('span.st-pic',{style:{'--c':i.c}},art,icon(i.weapon?'gun':'star')),h('span',h('b',i.name),h('small',i.line||i.desc)),c>1&&h('span.st-n','\u00d7'+c)))}}).catch(e=>console.warn('pause cards',e.message));return p}
// Six people, six thumbs: what a person sets here counts for their own gamepad only (input.js reads seat.prefs before the settings). Kept per gamepad until tomorrow, so the next evening's guests start fresh
const OWN=load('padprefs',{}),own=!(Date.now()-OWN.t<432e5)||!OWN.p||typeof OWN.p!=='object'?{}:OWN.p,MINE=['padSens','invertY','aimAssist','rumble'];
const prefsOf=s=>{const o=own[s.device.pad],r={};for(const k of MINE){const v=o?.[k];if(typeof v===typeof DEFAULTS[k]&&(typeof v!=='number'||Number.isFinite(v)))r[k]=LIMIT[k]?clamp(v,...LIMIT[k]):v}return r};
/** The rows of one person's gamepad, and the button that opens them in place of the other buttons. */
function mine(seat,rest){if(!(seat&&G.seats?.length>1&&seat.device?.kind==='pad'))return[];
 const row=k=>{const d=K[k],o={label:d.label,icon:d.ic,value:seat.prefs?.[k]??settings[k],class:'st-r',onChange(v){seat.prefs={...seat.prefs,[k]:v};own[seat.device.pad]=seat.prefs;save('padprefs',{t:Date.now(),p:own});if(k==='rumble'&&v)G.input?.of?.(seat).rumble(.5,.8,160,true)}};return LIMIT[k]?slider({...o,min:LIMIT[k][0],max:LIMIT[k][1],step:k==='aimAssist'?.25:.05,format:d.f}):toggle(o)};
 const rows=MINE.map(row),box=h('div.st-grid.st-own',{hidden:true},...rows,button({label:'Done',icon:'check',kind:'primary',wide:true,sfx:'back',onClick:()=>flip(false)}));
 const b=button({label:'My gamepad',icon:'pad',wide:true,onClick:()=>flip(true)}),flip=on=>{box.hidden=!on;for(const e of[b,...rest])e.hidden=on;pauseEl?.classList.toggle('st-wide',on);(on?rows[0]:b).focus({preventScroll:true})};
 b.shut=()=>!box.hidden&&(flip(false),true);return[b,box]}
function openPause(seat=null){if(open(pauseEl))return;closeAll();way++;openAt=performance.now();
 const first=button({label:'Resume',icon:'play',kind:'primary',size:'lg',wide:true,onClick:resume}),word=h('div.st-say',{hidden:true},icon('grow'),h('span')),small=button({label:'Stay in the window',icon:'close',wide:true,onClick(){stayOut();resume()}});
 const cards=cardList(G.seats?.length>1?seat?.actor||null:G.me);if(cards)focusable(cards.querySelector('.st-list'),{sfx:'none',adjust:null});
 const wide=fullWord(),many=G.seats?.length>1,far=!!G.net,host=far&&G.net.host,others=far&&G.room?.people.length>1;           // far: an online match; it does not wait for us
 const guest=seat&&G.seats?.indexOf(seat)>0,rest=[first,!phone&&small,button({label:'Weapons and cards',icon:'cards',wide:true,onClick:()=>bus.emit('playground',{seat:seat||G.seats?.[0],book:G.mode!=='practice',paused:true})}),
   button({label:'Settings',icon:'gear',wide:true,onClick:()=>openSettings()}),
   guest&&sure({label:'I have to go',icon:'bot',wide:true,onClick(){getUp(seat);resume()}},'A bot takes your toy. Go?'),
   wide&&button({label:wide.label,icon:'grow',wide:true,onClick(){byHand(wide.on);if(!wide.on||!iphone)resume()}}),
   (!far||host)&&sure({label:'End match',icon:'trophy',wide:true,onClick:end},many||others?'End it for everybody?':'End it now?'),
   sure({label:far?'Back to the lobby':'Main menu',icon:'home',kind:'danger',wide:true,sfx:'back',onClick:leave},host&&others?'End it for everybody?':far&&!host?'A bot plays on. Go?':many?'Leave the match?':'Really leave?')].filter(Boolean),pad=mine(seat,rest.filter(b=>b!==small));if((rest.length-1+(pad.length?1:0))%2)rest.at(-1).classList.add('st-odd');      // two columns on a low phone: nobody stands there alone
 pauseEl=h('div.sp-screen.st.st-pause',panel({title:far?'Online match':'Paused',icon:far?'clock':'pause',class:'st-menu',screws:false},others?h('div.st-by-who',h('span','The others play on')):paused(seat),place(),first,word,...pad,...rest.slice(1)),cards);
 tellFull=()=>{const lost=thrown(),once=!lost&&!!document.fullscreenElement&&performance.now()-(G.input?.escAt??-1e4)<700&&escOurs()&&!self.desktop&&!load('eschint',false);small.hidden=!lost;word.hidden=!lost&&!once;word.lastChild.textContent=lost?`${keyName()} pauses without leaving full screen.`:'Hold Escape to leave full screen.';first.set({sub:lost?'In full screen again':''});if(once)save('eschint',true)};tellFull();
 const list=pauseEl.querySelector('.st-list');root.append(pauseEl);show(pauseEl);
 pScope=focusScope(pauseEl,{first,back(){if(!pad[0]?.shut()&&performance.now()-openAt>250)resume()},key(e){if(e.code===settings.pauseKey){if(!e.repeat)resume();return true}const d=e.code==='ArrowDown'||e.code==='KeyS'?1:e.code==='ArrowUp'||e.code==='KeyW'?-1:0;if(!d||!list||document.activeElement!==list)return false;const o=list.scrollTop;list.scrollTop+=d*70;return list.scrollTop!==o||list.scrollHeight>list.clientHeight}})}
/** To the final score. `menu` and endMatch change the phase first, so the un-pause that follows cannot start the old match again for a moment. */
function end(){closeAll();import('../game/match.js').then(m=>m.endMatch()).catch(e=>console.error('end match',e.message)).then(()=>bus.emit('pause',{on:false}))}
function leave(){closeAll();bus.emit('menu',{});bus.emit('pause',{on:false})}

// ---------------------------------------------------------------- what computer is this?
let gpuName='';
/** 'ANGLE (NVIDIA, NVIDIA GeForce RTX 2070 (0x00001F07) Direct3D11 vs_5_0 ps_5_0, D3D11)' -> 'NVIDIA GeForce RTX 2070' */
export const shortGpu=s=>{s=String(s||'');const w=/swiftshader|llvmpipe|basic render/i.exec(s);if(w)return w[0]+' (no graphics card)';const m=/^ANGLE \([^,]*, *(.*?)(?:, [^,]*)?\)$/.exec(s);return(m?m[1]:s).replace(/ANGLE Metal Renderer: /,'').replace(/\((0x|TM|R|C)[^)]*\)/gi,'').replace(/( (Direct3D|OpenGL|Vulkan|vs_)|\/PCIe).*$/,'').replace(/\s+/g,' ').trim()};
function gpu(){if(gpuName)return gpuName;let n=desk()?.gpu?.renderer;if(!n)try{const g=G.renderer.getContext(),x=g.getExtension('WEBGL_debug_renderer_info');n=g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER)}catch{}return gpuName=shortGpu(n)||'Unknown graphics card'}
const soft=()=>/swiftshader|llvmpipe|basic render|software/i.test(gpu());
// The screen's rhythm: the shortest gap between two pictures that comes back again and again. Only watched while somebody looks at it.
const RATES=[24,25,30,48,50,60,72,75,90,100,120,144,165,180,240,360],gaps=[];let watch=0,lastT=0,hz=0;
/** Gaps in ms -> refreshes a second, or 0 when they are too uneven to tell. Exported for tests. */
export function rate(g){if(g.length<40)return 0;const s=[...g].sort((a,b)=>a-b),lo=s[s.length/10|0],near=s.filter(v=>Math.abs(v/lo-1)<.12);if(near.length<g.length*.4)return 0;const t=near.reduce((a,b)=>a+b)/near.length;if(s.filter(v=>v<t*.7).length>g.length*.04)return 0;const f=1000/t,r=RATES.reduce((a,b)=>Math.abs(b-f)<Math.abs(a-f)?b:a);return Math.abs(f/r-1)<.04?r:Math.round(f)}
function tick(t){if(!setEl&&!settings.showFps){watch=0;return}watch=requestAnimationFrame(tick);const d=t-lastT;lastT=t;if(d>1&&d<200){gaps.push(d);if(gaps.length>150)gaps.splice(0,60);if(gaps.length%30===0){const n=rate(gaps);if(n&&n!==hz){hz=n;facts()}}}}
const look=()=>{if(!watch){gaps.length=0;lastT=performance.now();watch=requestAnimationFrame(tick)}};
/** {hz, sure}: Windows itself knows best (desktop app); else our own count, which is only believed when the machine has nothing heavy to do. */
function screenHz(){const d=desk()?.screenHz,v=typeof d==='number'?d:0;if(v>0)return{hz:Math.round(v),sure:true};const g=G.engine?.gpu,c=G.clock;return{hz,sure:hz>=50||(!!c?.steady&&Math.abs(c.hz-hz)<1)||(!!hz&&!soft()&&!!g?.x&&g.ms>0&&g.ms<1000/hz*.6)}}
// ---- dots. The window's own (as many as the screen has there), and what the game draws of them
const win=()=>{const c=G.engine?.canvas,d=self.devicePixelRatio||1;return[Math.round((c?.clientWidth||self.innerWidth||1920)*d),Math.round((c?.clientHeight||self.innerHeight||1080)*d)]};
const beat=()=>!desk()?.setSwitch||settings.vsync!==false,lines=()=>win()[1],by=([w,h])=>w+' x '+h,dots=n=>{const[w,h]=win();return by([Math.round(n*w/h/2)*2,n])};
/** The world as it reaches the screen right now: the picture, less what the adaptive resolution takes off it. */
const drawn=()=>{const S=sheet(),k=Math.min(G.engine?.picture?.scale||1,1);return S&&[Math.round(S[0]*k),Math.round(S[1]*k)]};
/** The picture of a match. The main menu paints its toys in a size of its own (stage.js), so there the engine's own ratio tells what the next match will have. */
const sheet=()=>{const E=G.engine,P=E?.picture,c=E?.canvas;return!P?null:G.phase==='menu'&&E._pr>0?[Math.floor(c.clientWidth*E._pr),Math.floor(c.clientHeight*E._pr)]:P.size};
/** Why the picture has fewer dots than the window: a list of words, empty when it has them all (or when only the quality step says how many are enough on a screen with tiny dots). Exported for tests. */
export function softer(S,n,scale=1){const L=[];if(+S.resolution&&+S.resolution<n-8)L.push(`Resolution is set to ${S.resolution} lines`);if(S.resScale<.995)L.push(`Picture scale is set to ${Math.round(S.resScale*100)}%`);if(scale<.995)L.push('Adaptive resolution is saving speed');return L}
/** The choices of the row, from soft to sharp, in the words of what they do. A fixed number of lines stays the same when the window grows, so only Native follows your screen. Exported for tests. */
export function sizes(n,chosen,dots,own){const V=['720','900','1080','1440','2160'],one=v=>[v,(Math.abs(+v-n)<=8?'Always '+v+' lines':+v<n?'Softer, faster':'Sharper, slower')+' ('+dots(+v)+')'],keep=v=>v===chosen||Math.abs(+v-n)>8&&+v<=n*2+8;
 return[...V.filter(v=>+v<n&&keep(v)).map(one),['native','Native ('+own+')'],...V.filter(v=>+v>=n&&keep(v)).map(one)]}
/** One button for all of it. */
function toNative(){settings.resolution='native';if(settings.adaptive&&(G.engine?.picture?.scale||1)<.995)settings.adaptive=false;put(settings.resScale<1?'resScale':'resolution',settings.resScale<1?1:'native');refresh('resolution')}
const setWin=async on=>{await byHand(on);setTimeout(()=>R.win?.set(isFull()),350)};
let info=null;
/** The plate on top of the Display page: card, screen, and what is really being drawn. */
function facts(){if(!info?.isConnected)return;const s=screenHz(),W=win(),D=drawn(),P=G.engine?.picture,L=handy()?[]:softer(settings,W[1],P?.scale),slow=s.hz&&s.hz<50&&!L.length,same=!D||Math.abs(D[0]-W[0])<3&&Math.abs(D[1]-W[1])<3,more=D&&D[1]>W[1]+2;
 const head=L.length&&D?`The game draws ${by(D)} of your ${by(W)} dots.`:`Your window has ${by(W)} dots. The game draws ${same?'every one of them':by(D)}.`,card=`${gpu()}${s.hz?', '+s.hz+' Hz screen':''}.`+(soft()?' There is no real graphics card at work here.':'');
 info.className='st-plate'+(slow||L.length?' warn':'');
 info.replaceChildren(...[icon(slow?'clock':L.length?'eye':same?'check':'bot'),h('span',h('b',slow?s.sure?`Your screen is set to ${s.hz} Hz`:`Your screen seems to show only ${s.hz} pictures a second`:head),
  slow?`So you never see more than ${s.hz} pictures a second. To change it: Windows Settings > System > Display > Advanced display > 60 Hz.`
  :L.length?`So it looks soft. ${L.join('. ')}.`
  :more?'More than your screen has: extra smooth edges, but slower. '+card:same||handy()?card:'As many as this quality draws on a screen with such tiny dots. '+card),L.length&&button({label:'Back to native',icon:'restart',kind:'primary',size:'sm',onClick:toNative})].filter(Boolean));
 if(R.resolution)R.resolution.fresh()}

// ---------------------------------------------------------------- settings: one table row per knob. why = one short line, cost 0..3 = nothing, a little, some, a lot
const x=v=>v.toFixed(2).replace(/0$/,''),pct=v=>Math.round(v*100)+'%',COST=['Nothing','A little','Some','A lot'];
let popT=0;const pop=()=>{const t=performance.now();if(t-popT<170)return;popT=t;playFn(v=>v.sample('shot_zapper',{g:.7}).thump(.6,140,.14))};
const ops=(...a)=>a.map(([value,label])=>({value,label}));
const HOLD=ops([false,'Hold'],[true,'Tap']);
const K={
 // game
 textSize:{label:'Text size',ic:'text',o:ops([.9,'Small'],[1,'Normal'],[1.15,'Large'],[1.3,'Huge']),why:'Every word and number, in the menus and in the match.'},
 shake:{label:'Camera shake',ic:'boom',f:pct,st:.1,why:'How hard bangs shake your view. Turn it down if you get dizzy.'},
 numbers:{label:'Damage numbers',ic:'bolt',why:'Little numbers jump out of whoever you hit.'},
 rude:{label:'Rude jokes',ic:'ghost',why:'Swear words and dirty jokes on the loading screens and in the big knockout words. Off keeps it clean.'},
 firstCard:{label:'Card at the start',ic:'cards',why:'Chaos: everybody picks a card before 3, 2, 1. Online the host decides.'},
 crosshair:{label:'Crosshair',ic:'target',why:'Off gives you a free picture. Your hits flash where they land, and one tiny dot shows while you aim a gun without a sight.'},
 aimAssist:{label:'Aim help',ic:'magnet',f:pct,st:.1,why:()=>phone&&!padSeen?'Your view sticks to a rival a little. At 0% you aim all by yourself.':'Slows the stick near a rival. Only for gamepad and touch, never for the mouse.'},
 rumble:{label:'Vibration',ic:'pad',why:()=>phone&&!padSeen?'A small buzz with every tap and every hit you take.':'The gamepad shakes with your shots, hits and landings.'},
 toggleAim:{label:'Aim',ic:'sight',o:HOLD,why:'Hold the button, or tap once to start and once to stop.'},
 toggleCrouch:{label:'Crouch',ic:'down',o:HOLD,why:'Hold the key, or tap once to go down and once to get up.'},
 sprint:{label:'Sprint',ic:'speed',o:ops(['hold','Hold'],['tap','Tap'],['auto','Always']),def:'hold',why:'Always: you run as soon as you push forward.',
  get:()=>settings.autoSprint?'auto':settings.toggleSprint?'tap':'hold',set:v=>{settings.toggleSprint=v==='tap';put('autoSprint',v==='auto')}},
 // controls
 sens:{label:'Mouse speed',ic:'mouse',f:v=>v>0?'+'+v:v<0?'\u2212'+-v:'0',st:.5,lim:[-10,10],def:0,get:()=>Math.round(10*Math.log2(settings.sens))/2,set:v=>put('sens',2**(v/5)),why:'0 is your mouse just as it is. Left turns slower, right turns faster.'},   // settings.sens stays the factor it always was: five steps are twice as fast
 padSens:{label:'Stick speed',ic:'pad',f:x,st:.05,why:'How fast the view turns with the right stick.'},
 outline:{label:'Player outline',ic:'person',cost:0,o:ops(['off','Off'],['normal','Normal'],['strong','Strong']),why:'A line in their own colour around everybody else, so you never lose them. Thicker for whoever you are fighting.'},
 touchSens:{label:'Swipe speed',ic:'swipe',f:x,st:.05,why:'How far the view turns when you swipe.'},
 touchSize:{label:'Button size',ic:'grow',f:pct,st:.05,why:'Bigger for big thumbs, smaller to see more of the game.'},
 touchAlpha:{label:'Button strength',ic:'half',f:pct,st:.05,why:'Lower lets the game shine through the buttons.'},
 touchLeft:{label:'Left-handed',ic:'restart',why:'Swaps the sides: shoot with the left thumb, walk with the right.'},
 autoFire:{label:'Shoot automatically',ic:'gun',why:'Fires as long as you point at a rival. You only move and aim.'},
 aimSens:{label:'Speed while aiming',ic:'sight',f:x,st:.05,why:'Lower it for a calmer hand when you look down the sight.'},
 invertY:{label:'Invert up and down',ic:'restart',why:()=>phone&&!padSeen?'Swipe up to look down, like in a plane.':'Push forward to look down, like in a plane.'},
 pauseKey:{label:'Pause key',ic:'pause',o:()=>ops(...ONE.pauseKey.map(c=>[c,keyName(c)])),why:'Pauses and plays on, and never leaves full screen. Escape pauses too, but in some browsers it also ends full screen.'},
 rawMouse:{label:'Raw mouse input',ic:'mouse',why:()=>(G.input?.rawOk===false?'Raw input does not work in this browser, so the game uses the ordinary mouse.':'The view follows your hand exactly, without the mouse acceleration of your system. If the view does not move with it, switch it off.')+(G.input?.last?` Mouse in the game just now: ${G.input.last}.`:'')},
 // display
 win:{label:phone?'Screen':'Window',ic:'grow',o:ops([false,phone?'With browser':'In a window'],[true,'Full screen']),def:true,get:isFull,set:setWin,why:phone?'Nothing but the game on your screen.':()=>'Full screen runs smoothest. '+(self.desktop?'F11 does the same.':escOurs()?'Hold Escape to leave it.':`Pause with ${keyName()} there, because Escape may close it.`)},
 resolution:{label:'Resolution',ic:'screen',cost:()=>({native:2,720:0,900:1,1080:2,1440:3,2160:3})[settings.resolution],o:()=>{const D=sheet(),W=win(),own=D&&settings.resolution==='native'&&settings.resScale>=.995&&settings.resScale<=1.005?D:W;return ops(...sizes(W[1],settings.resolution,dots,by(own)))},
  why:'Native: one dot for every dot of your screen, also when the window grows. The others always draw that many lines, whatever screen you have.'},
 resScale:{label:'Picture scale',ic:'grow',f:pct,st:.05,cost:3,why:'100% is sharp. Lower is softer and faster, higher is extra smooth and slower.'},
 adaptive:{label:'Adaptive resolution',ic:'speed',cost:0,why:'On: the picture gets softer in heavy moments, so the motion stays smooth. Off: always sharp.'},
 adaptiveMin:{label:'Never softer than',ic:'down',f:pct,st:.05,cost:0,off:()=>!settings.adaptive,why:'The limit for the row above. Higher looks better, lower is faster.'},
 frameRate:{label:'Frame limit',ic:'clock',cost:phone?2:null,sub:()=>phone?'':/^\d/.test(settings.frameRate)?`Never more than ${settings.frameRate} a second`:beat()?'VSync: your screen sets the pace':'As many as the machine can',o:()=>{const c=settings.frameRate,N=[['30','30'],['60','60'],['120','120']];
   if(phone)return ops(...N,['display','Same as screen'],['max','No limit']).filter(p=>p.value===c||p.value==='30'||p.value==='60'||p.value==='display'&&hz>65);
   return ops(...N,...beat()?[[c==='max'?'max':'display','Off']]:[['display','Same as screen'],['max','No limit']])},
  why:phone?'Pictures a second. 30 saves battery and keeps the phone cool.':()=>`Off: a new picture every time your screen can show one${hz>40?', '+hz+' times a second':''}. A limit only saves power.`},
 vsync:{label:'VSync',ic:'check',cost:0,off:()=>!desk()?.setSwitch,sub:()=>desk()?.setSwitch?'':'Always on in a browser',set:v=>{put('vsync',v);Promise.resolve(desk().setSwitch('vsync',v)).catch(e=>console.warn('vsync',e.message));again()},why:'No torn pictures. Off reacts a touch faster. Needs a restart.'},
 fov:{label:'Field of view',ic:'wide',f:v=>v+'\u00b0',st:1,cost:1,why:'How much you see to the sides. Wider feels faster, and everything looks smaller.'},
 splitLayout:{label:'Split screen for two',ic:'cards',o:ops(['side','Side by side'],['stacked','Top and bottom']),cost:0,why:'How two people share the screen. Three or more get a grid.'},
 brightness:{label:'Brightness',ic:'star',f:pct,st:.05,cost:0,why:'Turn it up until you can see into the darkest corner.'},
 contrast:{label:'Contrast',ic:'dice',f:pct,st:.02,cost:0,why:'Between dark and light. Too much hides things in the shade.'},
 saturation:{label:'Colour',ic:'drop',f:pct,st:.05,cost:0,why:'Zero is black and white, 100% is how we painted it.'},
 showFps:{label:'Frame counter',ic:'clock',cost:0,why:'Pictures a second, in the corner during a match.'},
 // graphics
 quality:{label:'Quality',ic:'star',o:phone?()=>ops(['low','Smooth'],['medium','Balanced'],['high','Beautiful'],['ultra','Ultra'],['custom','My own mix']).filter(p=>p.value===settings.quality||(p.value!=='ultra'&&(p.value!=='custom'||settings.mine))):ops(['low','Low'],['medium','Medium'],['high','High'],['ultra','Ultra'],['custom','Custom']),
  why:()=>(phone?{low:'The fastest one. Simple shadows, and the battery lasts longer.',medium:'Smooth and pretty. Right for most phones.',high:'Fine shadows and soft light. For new, strong phones.',ultra:'Everything on. Too much for nearly every phone.',custom:'Your own mix. We remember it when you try the others.'}:{low:'For old laptops: soft picture, simple shadows.',medium:'Simpler shadows, fewer sparks, just as sharp.',high:'What we made the game for: fine shadows, soft light, all sparks.',ultra:'The finest shadows and edges, for strong graphics cards.',custom:'Your own mix. We remember it when you try the others.'})[settings.quality],cost:()=>({low:0,medium:1,high:2,ultra:3})[settings.quality]},
 shadows:{label:'Shadows',ic:'ghost',cost:3,o:ops(['off','Off'],['low','Low'],['medium','Medium'],['high','High'],['ultra','Ultra']),why:'How fine the sun\'s shadows are. Off makes everybody float a little.'},
 ao:{label:'Contact shadows',ic:'ground',cost:2,o:ops(['off','Off'],['low','Low'],['high','High']),why:'The soft dark line where things touch (ambient occlusion).'},
 aa:{label:'Anti-aliasing',ic:'stairs',cost:1,o:ops(['off','Off'],['smaa','On'],['smaaultra','Best']),why:'No jagged edges. Best looks harder and costs a good deal more.'},
 effects:{label:'Particles',ic:'flame',cost:1,o:ops(['low','Few'],['medium','Medium'],['high','All']),why:'Sparks, stuffing, smoke and stars.'},
 autoQuality:{label:'Fits your computer',ic:'speed',cost:0,why:'On: if your computer can\'t keep up, the game drops what you would miss least, such as contact shadows and far details. Sharpness goes last. Off: it always draws exactly what you picked.'},
 bloom:{label:'Glow',ic:'bolt',f:pct,st:.1,cost:1,why:'Bright things shine past their edges (bloom).'},
 dof:{label:'Depth of field',ic:'focus',cost:2,why:'Soft focus past the edge of the arena. Where you fight stays sharp.'},
 speedBlur:{label:'Motion blur',ic:'dash',f:v=>v?pct(v):'Off',st:.1,cost:1,why:'The edges streak when you dash.'},
 sharpen:{label:'Sharpening',ic:'knife',f:pct,st:.05,cost:0,why:'Makes fine detail crisper. 100% is as crisp as it gets.'},
 vignette:{label:'Dark corners',ic:'corners',f:pct,st:.05,cost:0,why:'Slightly darker corners, like a photo (vignette).'}};
for(const [k,label,ic,why,test] of[['master','Everything','sound','All sound together.',pop],['sfx','Fight','gun','Shots, steps, bangs and squeaks.',pop],['music','Music','music','The songs in the menu and in the match.'],['ui','Menus','cards','Clicks, cards and the announcer.']])
 K['vol_'+k]={label,ic,f:pct,st:.05,lim:[0,1],def:VOL[k],get:()=>volumes[k],set:v=>{setVolume(k,v);test?.()},why};
/** Build the row of one knob. Every row knows how to show itself again when something else changed it. */
function knob(k){const d=K[k],get=d.get||(()=>settings[k]),set=v=>{(d.set||(v=>put(k,v)))(v);refresh(k)},def=()=>d.def??(PART.includes(k)&&PRESETS[settings.quality]||DEFAULTS)[k],lim=d.lim||LIMIT[k],sub=d.sub?.(),o={label:d.label,icon:d.ic,sub,value:get(),onChange:set,class:'st-r'};
 const r=d.o?stepper({...o,options:typeof d.o==='function'?d.o():d.o,wrap:typeof d.o==='object'&&d.o.length===2}):lim?slider({...o,min:lim[0],max:lim[1],step:d.st,format:d.f}):toggle(o);
 const mark=lim&&!d.o&&h('i.st-def');if(mark)r.querySelector('.sp-track').append(mark);
 r.dataset.k=k;const small=d.sub&&r.querySelector('.sp-row-label small');
 if(k==='resolution'){r.fresh=()=>{const L=d.o(),t=JSON.stringify(L);if(t!==r.told){r.told=t;r.setOptions(L,settings.resolution)}};r.addEventListener('click',e=>{if(!e.target.closest('.sp-step-btn')){e.stopImmediatePropagation();explain(k)}},true)}      // only its arrows change it: people click a row to read what it is, and this one follows them into every window
 r.get=get;Object.defineProperty(r,'def',{get:def});r.again=()=>{r.fresh?.();if(r.value!==get())r.set(get());if(small){const t=d.sub();if(small.textContent!==t)small.textContent=t}if(mark)mark.style.setProperty('--d',(def()-lim[0])/(lim[1]-lim[0]));r.classList.toggle('st-mine',get()!==def()&&k!=='win');const off=!!d.off?.();r.setAttribute('aria-disabled',off)};
 r.word=v=>d.o?(typeof d.o==='function'?d.o():d.o).find(p=>p.value===v)?.label||String(v):lim?d.f(v):v?'On':'Off';r.reset=()=>{const v=def();if(get()===v)return false;(d.set||(v=>put(k,v)))(v);refresh(k);return true};R[k]=r;r.again();return r}
function refresh(k){for(const n in R)R[n].again();if(now===k||now===null)explain(k);if(/^(resolution|resScale|quality|adaptive)$/.test(k))setTimeout(facts,320)}
/** The plate below the list: what is it, what does it cost, what was it before you touched it. */
function explain(k){if(!card)return;now=k;const d=K[k],r=R[k],m=KEYS.find(m=>'key_'+m[0]===k);let c=d?.cost;if(typeof c==='function')c=c();const why=typeof d?.why==='function'?d.why():d?.why;
 card.hidden=!(d&&r||m);if(card.hidden)return;if(m){card.replaceChildren(h('b',m[0]),h('p',m[3]));return}
 const undo=k!=='win'&&r.get()!==r.def&&button({label:'Reset',icon:'restart',size:'sm',key:{kb:'X',pad:'X'},onClick:()=>undoOne()});if(undo){undo.removeAttribute('data-f');undo.tabIndex=-1;undo.classList.add('st-undo')}
 card.replaceChildren(...[h('b',d.label),undo,/^touch(Size|Alpha|Left)$/.test(k)&&thumbs(),h('p',why),h('small',c!=null&&h('span.st-cost','Costs speed: '+COST[c].toLowerCase(),h('span',[1,2,3].map(n=>h('i',{class:n<=c?c>2?'on hot':'on':''})))),k!=='win'&&h('span','Default: '+r.word(r.def)))].filter(Boolean))}
/** A little phone with your buttons on it: size, strength and side change while you drag. */
function thumbs(){const s=settings,z=s.touchSize,B=[[0,0,1.5,1],[-1.35,.1,.9],[-1.1,-1.05,.9],[-.05,-1.4,.9],[-2.25,.35,.75]];
 return h('i.st-thumbs',{'aria-hidden':'true',class:s.touchLeft?'left':'',style:{'--a':s.touchAlpha,'--u':z}},h('u.stick'),B.map(([x,y,d,f])=>h('u',{class:f?'fire':'',style:{'--x':x,'--y':y,'--d':d}})))}
function undoOne(){const r=R[now];if(!r)return false;bus.emit('ui',{name:r.reset()?'back':'error'});replay(r,'sp-no');r.focus({preventScroll:true});return true}
/** VSync only changes when the app starts again: offer that right under the row. */
function again(){if(!R.vsync||body.querySelector('.st-again'))return;const b=button({label:'Restart now',sub:'VSync changes with the next start',icon:'restart',kind:'primary',class:'st-again',onClick:()=>desk()?.restart?.()});if(!desk()?.restart)b.set({label:'Close and start the game again',disabled:true});R.vsync.after(b)}
const head=t=>h('div.st-h',t),list=(...a)=>h('div.st-grid',a.filter(Boolean).map(k=>typeof k==='string'?k[0]==='#'?head(k.slice(1)):knob(k):k));
/** What belongs on a phone: no mouse, no keys, a gamepad only when one is there. */
const handy=()=>phone||G.input?.device==='touch',padHere=()=>padSeen||G.input?.device==='pad';
const fullRow=()=>asApp()?null:iphone?button({label:'Fill the whole screen',icon:'grow',wide:true,onClick:howTo}):'win';
const PAGES={
 touch:()=>list('touchSens','aimSens','aimAssist','autoFire','#Buttons','touchSize','touchAlpha','touchLeft',(buzz||padHere())&&'rumble','invertY',padHere()&&'#Gamepad',padHere()&&'padSens',wipe()),
 game(){const pad=padHere(),t=handy();return t?list('textSize','outline','crosshair','shake','numbers','rude','firstCard','sprint',wipe()):list('textSize','outline','crosshair','shake','numbers','rude','firstCard',pad&&'aimAssist',pad&&'rumble','#Hold or tap','sprint','toggleAim','toggleCrouch',wipe())},
 controls(){const pad=padHere(),t=handy();return list(!t&&'sens',!t&&'rawMouse',!t&&'pauseKey',pad&&'padSens',t&&'touchSens','aimSens','invertY',wipe(),!t&&'#What the buttons do',!t&&keys())},
 display(){info=h('div.st-plate');queueMicrotask(facts);const t=handy();return t?list(fullRow(),'frameRate','fov','brightness','contrast','saturation',padHere()&&'splitLayout','#For the curious',info,'adaptive','adaptiveMin','showFps',wipe()):list(info,'win','resolution','resScale','adaptive','adaptiveMin','frameRate','vsync','#View','fov','splitLayout','brightness','contrast','saturation','showFps',wipe())},
 graphics:()=>list('quality',...(phone?[]:['autoQuality']),'#In detail','shadows','ao','aa','effects','bloom','dof','#To your taste','speedBlur','sharpen','vignette',wipe()),
 sound:()=>list('vol_master','vol_sfx','vol_music','vol_ui',wipe()),
 credits};
const OLD={aim:'controls',video:'graphics',keys:'controls',settings:null};
/** The last row of a page puts the whole page back. */
const wipe=()=>button({label:'Reset this page',icon:'restart',kind:'ghost',size:'sm',onClick:()=>{let n=0;for(const k in R)if(k!=='win'&&R[k].reset())n++;toast({text:n?'Back to our defaults':'Nothing to reset',sub:n?n+(n===1?' change undone':' changes undone'):'',icon:'restart'})}});
// with a gamepad, or in the app (it opens no web pages), a link would swallow the press without a word: there it is plain text with its address
const dead=()=>!!desk()||G.input?.device==='pad';
const link=(t,u)=>dead()?h('span',t):focusable(h('a',{href:u,target:'_blank',rel:'noopener noreferrer'},t),{sfx:'none'});
/** The page on GitHub where people ask questions, worked out from the game's own public address. */
const asks=()=>{const m=/^https:\/\/([\w-]+)\.github\.io\/([\w.-]+)/.exec(document.querySelector('meta[property="og:url"]')?.content||'');return m?`https://github.com/${m[1]}/${m[2]}/issues`:''};
/** What a player has to know before anything else, in plain words. Every line is true of the code: storage in util.js and sw.js, who hears of whom in js/net, the shut doors of the app in desktop/app/main.js. */
const privacy=()=>{const q=asks(),ask=q&&['heart','Questions?',dead()?'Ask on the Issues page of the game at GitHub.':link('Ask on the Issues page of the game at GitHub',q)];return(desk()?[
  ['lock','This app never goes online','No accounts, no ads, no tracking. Your name, look, settings and records stay in one folder on this computer: AppData, Roaming, Slop Party. Delete it and they are gone.'],
  ['pad','Playing with friends far away','Online play is only in the browser version of the game.'],ask]:[
  ['lock','No accounts, no ads, no tracking','Your name, look, settings and records stay in this browser. Clear its site data to delete them. GitHub hosts the game and logs the internet address (IP address) of every visitor for security.'],
  ['pad','When you play online',"The browsers in a room connect straight to each other. Everybody in it sees your name and look, and players can see each other's internet address, so share a code only with people you know. To find each other, the browsers use free public services: Google, Cloudflare, HiveMQ, EMQX, Mosquitto and Nostr relays. These see your internet address too, but only scrambled messages."],
  ['shield','Under 13?','Ask a grown-up before you play online, and never use your real name.'],ask]).filter(Boolean)};
const SONGS=[['Lobby Time','USUAN1600054'],['Raving Energy','USUAN1900013'],['Shiny Tech','USUAN1100078'],['Brain Dance','USUAN2300006']],SONG='https://incompetech.com/music/royalty-free/index.html?isrc=';
// the music line is the exact wording its licence asks for: do not shorten it. Where every sound comes from: audio/SOURCES.md. The texts of all licences: vendor/NOTICES.txt
function credits(){const row=e=>dead()?focusable(e,{sfx:'none'}):e,by=(n,w,l,u,c='')=>row(h('div.st-by',{class:c},h('b',u?link(n,u):n),h('small',w+(l?', '+l:'')+(u&&dead()?', '+u.replace(/^https:\/\//,''):''))));return h('div.st-cred',
 head('Privacy'),h('div.st-priv',privacy().map(([i,t,p])=>{const e=h('div.st-by',icon(i),h('div',h('b',t),h('p',p)));return p.nodeType?e:focusable(e,{sfx:'none'})})),
 head('Music'),row(h('div.st-song',h('i'),h('div',h('p',SONGS.map(([t,n],i)=>[i?i>2?' and ':', ':'','"',link(t,SONG+n),'"']),' by Kevin MacLeod (',link('incompetech.com','https://incompetech.com'),'), licensed under Creative Commons: By Attribution 4.0, ',link('http://creativecommons.org/licenses/by/4.0/','https://creativecommons.org/licenses/by/4.0/')),
  h('small','Changes: silence at the ends cut off, volume evened out, re-encoded. During a match the game also plays them softer, duller or faster.'),dead()&&h('small','Song pages: '+SONG.slice(8)+' plus '+SONGS.map(s=>s[1]).join(', '))))),
 head('Sounds and fonts'),h('div.st-grid',by('Recorded sounds','Kenney','CC0 1.0','https://kenney.nl','wide'),by('Zombie voices','People on OpenGameArt and Freesound','CC0 1.0','https://www.npmjs.com/package/game-sound-effects','wide'),by('Fredoka','The Fredoka Project Authors','Open Font License 1.1','https://openfontlicense.org'),by('Lilita One','Juan Montoreano','Open Font License 1.1','https://openfontlicense.org')),
 head('Code by other people'),h('div.st-grid',by('three.js','three.js authors','MIT','https://threejs.org'),by('three-mesh-bvh','Garrett Johnson','MIT','https://github.com/gkjohnson/three-mesh-bvh'),
  by('postprocessing','Raoul van R\u00fcschen','Zlib','https://github.com/pmndrs/postprocessing'),by('n8ao','N8python','CC0 1.0','https://github.com/N8python/n8ao'),
  by('noble-secp256k1','Paul Miller','MIT','https://github.com/paulmillr/noble-secp256k1'),by('meshoptimizer','Arseny Kapoulkine','MIT','https://github.com/zeux/meshoptimizer'),
  desk()&&by('Electron and Chromium','MIT, BSD and others: LICENSES.chromium.html in the game folder'),
  dead()?by('All licence texts',desk()?'resources, game, vendor, NOTICES.txt in the game folder':'vendor/NOTICES.txt on the page of the game','',null,desk()?'wide':''):by('All licence texts','Of all of these and the small pieces inside them','',new URL('./vendor/NOTICES.txt',document.baseURI).href)),
 head('Everything else'),focusable(h('div.st-by',h('p','This game was made with the help of AI: it wrote the code and shaped the toys, maps and pictures. A human had the ideas, made the choices and played it until it was fun.')),{sfx:'none'}))}
// action, keyboard, gamepad, what it does
const KEYS=[['Move',['W','A','S','D'],'LS','Run around. You never have to stand still to shoot.'],['Look',['mouse'],'RS','Turn your head.'],['Jump',['Space'],'A','Again in the air for a second jump. Off a wall you jump further.'],['Sprint',['Shift'],'L3','Faster. Along a wall you keep running on the wall.'],['Crouch, slide',['Ctrl','C'],'B','While you run it is a slide. Downhill it gets faster and faster.'],['Dash',['Q'],'RB','A quick burst the way you are going, every 3 seconds.'],['Shield',['E','F'],'LB','Throws shots back for a moment. Face them. F also takes guns and opens doors.'],
 ['Shoot',['Left','mouse'],'RT','One press, one shot. Automatic guns keep going.'],['Aim',['Right','mouse'],'LT','Closer and steadier. With melee weapons you block.'],['Knife',['V'],'R3','For when they stand right in front of you.'],['Reload',['R'],'X','It also happens by itself when you are empty.'],['Swap weapon',['1','to','9','Wheel'],'Y','The next gun you carry.'],['Weapons and cards',['Tab'],'View','In the Playground you take what you like. In a match you only read.'],['Pause',['Esc','pauseKey'],'Menu','Stops the game for everybody.']];
const SONY={A:'Cross',B:'Circle',X:'Square',Y:'Triangle',LB:'L1',RB:'R1',LT:'L2',RT:'R2',View:'Share',Menu:'Options'},NIN={A:'B',B:'A',X:'Y',Y:'X',LB:'L',RB:'R',LT:'ZL',RT:'ZR',View:'-',Menu:'+'};
function padcap(n){const k=G.input?.kind,t=k==='sony'?SONY[n]||n:k==='nintendo'?NIN[n]||n:n,c=k==='xbox'||!k?{A:'#5fb548',B:'#e0523f',X:'#3f86d8',Y:'#e8a821'}[n]:null;return h('kbd.sp-key.sp-key--pad',{class:c?'sp-key--round':'',style:c?{'--kc':c}:{}},h('span',t))}
function keys(){return[h('div.st-key.top',h('b'),h('span',icon('mouse')),h('span',icon('pad'))),...KEYS.map(([a,k,p])=>{const r=focusable(h('div.st-key',h('b',{style:{fontWeight:600}},a),h('span',k.map(t=>t==='to'?h('i','to'):keycap(t==='pauseKey'?keyName():t))),h('span',padcap(p))),{sfx:'none'});r.dataset.k='key_'+a;return r})]}
function draw(p=page){page=p;R={};now=null;info=null;const n=PAGES[p]();n.classList.add('st-page','sp-scroll');body.replaceWith(n);body=n;
 const f=n.querySelector('[data-k]');explain(f?.dataset.k);
 if(sScope&&document.documentElement.dataset.nav==='keys'&&!tabBar.contains(document.activeElement))(n.querySelector('[data-f]')||tabBar.querySelector('.on')).focus({preventScroll:true});if(R.vsync&&left!==null&&left!==settings.vsync)again()}
/** Open the settings over whatever is showing (main menu, pause screen). tab: 'game' | 'controls' | 'display' | 'graphics' | 'sound' | 'credits'. */
export function openSettings(tab){if(!root)return;tab=PAGES[tab]?tab:OLD[tab];if(open(setEl)){if(tab)tabBar._go?.(tab);return}if(tab)page=tab;setEl?.remove();left??=settings.vsync;
 body=h('div');card=h('div.st-tell');const t=handy();if(page==='controls'&&t||!page)page=t?'touch':'game';if(page==='touch'&&!t)page='controls';
 tabBar=tabs({items:[...t?[['touch','Touch','target'],['game','Game','play']]:[['game','Game','play'],['controls','Controls','pad']],['display','Display','grow'],['graphics','Graphics','eye'],['sound','Sound','sound'],['credits','Credits and privacy','heart']].map(([value,label,icon])=>({value,label,icon})),value:page,onChange:draw});
 [...tabBar.querySelectorAll('.sp-tab')].at(-1).classList.add('st-long');tabBar._go=v=>{tabBar.set(v);draw(v)};
 const box=panel({title:'Settings',icon:'gear',class:'st-set',screws:false},tabBar,body,card);box.append(button({icon:'close',title:'Close',class:'st-x',sfx:'back',onClick:closeSettings}));box.querySelector('.st-x').removeAttribute('data-f');
 let out=false;setEl=h('div.sp-screen.st',{onpointerdown(e){out=e.target===setEl},onclick(e){if(e.target===setEl){if(out)closeSettings()}else{const k=e.target.closest?.('[data-k]')?.dataset.k;if(k&&k!==now)explain(k)}}},box);   // closes on the click, not on the touch: or the same tap would press what lies behind
 setEl.addEventListener('focusin',e=>{const k=e.target.closest?.('[data-k]')?.dataset.k;if(k&&k!==now)explain(k)});
 let rest=0;setEl.addEventListener('pointerover',e=>{clearTimeout(rest);if(e.pointerType!=='mouse')return;const k=e.target.closest?.('[data-k]')?.dataset.k;if(k&&k!==now)rest=setTimeout(()=>{if(setEl&&R[k]||k.startsWith('key_'))explain(k)},160)});   // the mouse rests on a row: explain that one (passing over it on the way to Reset does not)
 root.append(setEl);draw();if(pauseEl)pauseEl.style.visibility='hidden';show(setEl);bus.emit('sheet',{el:box});look();
 sScope=focusScope(setEl,{first:body.querySelector('[data-f]')||tabBar.querySelector('.on'),tabs:tabBar,back:closeSettings,
  key(e){return/^(KeyX|Minus|Delete|Backspace)$/.test(e.code)&&!e.repeat?undoOne():false}})}
export function closeSettings(){if(!setEl)return;const e=setEl;setEl=null;info=null;card=null;R={};if(pauseEl)pauseEl.style.visibility='';sScope?.release();sScope=null;bus.emit('sheet',{el:null});hide(e).then(()=>e.remove())}

// ---------------------------------------------------------------- wiring
export function init(r){root=r;document.head.append(h('style',CSS));
 fps=h('div.st-fps.sp-num.sp-outline',{hidden:!settings.showFps});hint=h('div.st-hint.sp-chip',{hidden:true},icon('mouse'),'Click to look around');
 clicker=focusable(h('div.sp-screen.st.st-click',{hidden:true},h('span.st-mouse',icon('mouse')),h('div.sp-title','Click to play')),{click:back,sfx:'confirm'});r.append(fps,hint,clicker);
 bus.on('pause',e=>{if(e?.click){closeAll();askClick()}else if(e?.on)openPause(e.seat);else closeAll()});bus.on('menu',()=>{closeAll();fps.hidden=true});bus.on('play',()=>{closeAll();fps.hidden=!settings.showFps});bus.on('matchend',closeAll);bus.on('opensettings',e=>openSettings(e?.tab));
 // somebody else (the desktop app's command line, the bench) wrote settings.quality: bring the single values along before the engine reads them
 bus.on('settings',()=>{if(settings.quality!==step){step=settings.quality;if(PRESETS[step])Object.assign(settings,PRESETS[step])}});
 follow();bus.on('fullout',()=>tellFull());
 const later=()=>{if(R.win)setTimeout(()=>{R.win?.again();facts()},200)};for(const n of['resize','fullscreenchange'])addEventListener(n,later);bus.on('sized',later);bus.on('settings',()=>setTimeout(facts,60));
 // everybody's own gamepad settings sit down with them; somebody left alone is back on the settings of the menu
 bus.on('join',e=>{for(const s of G.seats)if(s.device.kind==='pad')s.prefs=prefsOf(s)});bus.on('leave',e=>{e.seat.prefs=null;if(G.seats.length<2)G.seats[0].prefs=null});
 bus.on('device',e=>{if(e.device==='pad'&&G.phase==='menu')setDevice('pad','keys');                     // a pad woke up in the menu: show where the ring is, before its next press does something
  if(e.device==='pad'&&!padSeen){padSeen=true;if(setEl&&(page==='game'||page==='controls'||page==='touch')){const k=document.activeElement?.dataset?.k;draw();(k&&body.querySelector(`[data-k="${k}"]`)||body.querySelector('[data-f]'))?.focus({preventScroll:true})}}})}
let frames=0,since=0,lost=0;
export function update(dt){if(!root)return;const i=G.input;
 if(pauseEl&&!setEl){const v=root.classList.contains('pg-open')||root.querySelector('.seat[data-shelf]')?'hidden':'';if(pauseEl.style.visibility!==v)pauseEl.style.visibility=v}   // the weapon book lies on top
 // the browser did not hand over the mouse (it wants a click close by): somebody playing alone gets a waiting game and "Click to play" instead of a mouse that wanders out of the window; with others on the sofa the game goes on and a line asks for the click
 lost=i?.lacking&&inFight()&&!G.paused&&!G.draft&&!G.seats[0].auto?lost+dt:0;if(lost>.2&&G.seats.length<2&&(!navigator.webdriver||/[?&]mouse/.test(location.search))){lost=0;bus.emit('pause',{on:true,click:true});return}
 const need=lost>1.3;if(hint.hidden===need)hint.hidden=!need;
 if(!settings.showFps)return;look();frames++;const t=performance.now();if(t-since>500){const f=Math.round(frames*1000/(t-since));if(since&&t-since<2000)count(f);frames=0;since=t}}
function count(f){const s=screenHz(),want=Math.min(s.hz||60,{30:30,60:60,120:120}[settings.frameRate]||999);fps.replaceChildren(h('b',f+' fps'),h('small',(s.hz?s.hz+' Hz screen, ':'')+gpu()));fps.classList.toggle('bad',f<want*.85)}
/** view.html?kind=ui&file=settings&state=pause | rounds | sofa | click | game | controls | display | graphics | sound | credits | pad | tv30 | soft (a saved 720 lines) */
export async function preview(state){G.phase='play';G.input={device:state==='pad'?'pad':'keyboard',kind:'xbox'};
 if(state==='pause'||state==='rounds'||state==='sofa'){G.mode=state==='pause'?'practice':'rounds';G.me={isMe:true,kos:4,cards:state==='rounds'?['BiggerMag','BiggerMag','Vampire','Jetpack','QuickHands','FastFeet']:[]};G.match={target:10,table:()=>[{isMe:false,rank:1},{isMe:true,rank:2}]};G.paused=true;await (await import('./draft.js')).init(h('div'));const s=state==='sofa'?join({kind:'pad',pad:1}):null;openPause(s);if(s&&/mine/.test(location.hash))[...pauseEl.querySelectorAll('.sp-btn')].find(b=>/My gamepad/.test(b.textContent))?.click();return}
 if(state==='click'){show(clicker);return}
 if(state==='soft'){settings.resolution='720';const c={clientWidth:innerWidth,clientHeight:innerHeight};G.engine={canvas:c,resize(){},get picture(){const n=+settings.resolution||innerHeight;return{size:[Math.floor(innerWidth*n/innerHeight),n],scale:1}}};hz=75;gpuName='Apple M4';state='display'}
 if(state==='tv30'){hz=30;gpuName='NVIDIA GeForce RTX 2070'}settings.showFps=true;fps.hidden=false;count(60);if(state==='pad'){padSeen=true;document.documentElement.dataset.device='pad';document.documentElement.dataset.nav='keys'}openSettings(state==='pad'?'game':state==='tv30'?'display':state||'game')}
