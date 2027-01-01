// A browser that paints with the processor instead of the graphics card runs the game ten times slower, and mostly it is one forgotten switch.
// So the main menu says it once per visit, with the way to that switch. Nobody else ever sees or loads anything of it. ?nocard shows it for a look.
import {gpuName} from '../bench.js';
import {G} from '../game/state.js';
const ASKED=/[?&]nocard\b/.test(location.search);
/** True when no real graphics card is at work. Names: Chrome and Edge, Linux, Windows without a driver, Apple's, Firefox's. */
export const noCard=()=>{try{return ASKED||/swiftshader|llvmpipe|softpipe|basic render|software/i.test(gpuName())}catch{return false}};
/** Where the switch is, in the words of that browser. */
export function where(ua=navigator.userAgent){
 if(/Edg\//.test(ua))return'In Edge: Settings, System and performance, turn on graphics acceleration, then restart Edge.';
 if(/OPR\//.test(ua))return'In Opera: Settings, System, turn on hardware acceleration, then restart Opera.';
 if(/Firefox\//.test(ua))return'In Firefox: Settings, General, Performance, turn on hardware acceleration, then restart Firefox.';
 if(/Chrome\//.test(ua))return'In Chrome: Settings, System, turn on graphics acceleration, then restart Chrome.';
 return'Look for hardware acceleration in the settings of your browser, or try another browser.'}
export async function warnNoCard(){if(navigator.webdriver&&!ASKED||!noCard())return false;
 try{if(!ASKED&&sessionStorage.getItem('slop.nocard'))return false;sessionStorage.setItem('slop.nocard','1')}catch{}
 const {toast}=await import('./kit.js');await new Promise(r=>setTimeout(r,2500));if(G.phase!=='menu')return false;
 toast({text:'Your browser is not using your graphics card, so the game will be slow',sub:where(),icon:'bolt',time:16});return true}
