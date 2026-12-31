// What the cast has to say. Every species has a voice of its own and three short lines, no words, half a second each:
//   hi = a greeting (wardrobe, the toy on the menu's island, a friend who is back on their feet) · down = knocked out, more offended than hurt · win = on top of the podium
// voice(race) for menus; in a match combat.js decides who may speak (talk): one toy at a time, never at every hit. All of it is synthesised here: no recordings, nobody's voice.
import {playFn} from '../audio.js';
/** A jaw that shuts: two rows of felt teeth. */
const clap=(v,d,k=1)=>v.noise({f:2300,q:1,t:.018,g:.6*k,delay:d}).thump(.5*k,190,.07,d);
const reed=(v,d,f,f2,t,g=.1)=>v.tone({type:'sawtooth',f,f2,t,g,delay:d,a:.008,lp:2400});
const peep=(v,d,f,f2,t=.055,g=.24)=>v.tone({f,f2,t,g,delay:d,a:.006});
const chew=(v,d,k=1)=>v.noise({f:2700,q:2,t:.028,g:.4*k,delay:d}).noise({f:1500,q:1.6,t:.02,g:.25*k,delay:d+.022});
const LINES={
 human:{hi:v=>v.vox([['m','m',1,1,.09],['m','m',1.02,1.5,.17]],{f:165,g:.8,rough:.05,breath:.1}),
  down:v=>v.vox([['o','u',1.45,1.2,.15,.06],['m','o',1.05,.95,.08],['o','u',.95,.58,.3]],{f:165,g:.7,rough:.12,breath:.25}),                                    // oh no
  win:v=>v.vox([['a','a',1.1,1.15,.09,.07],['a','A',1.75,1.4,.32]],{f:165,g:.7,rough:.1,breath:.15})},
 bear:{hi:v=>v.vox([['m','o',.95,1.15,.14],['o','m',1.15,.75,.22]],{f:82,g:.6,rough:.85,size:1.35}).tone({f:88,f2:66,t:.3,g:.3,a:.04}),
  down:v=>v.vox([['m','o',1.3,1.6,.12],['o','u',1.6,.6,.46]],{f:88,g:.65,rough:.7,breath:.3,size:1.3}).thump(.3,120,.1,.6),                                         // a sofa that somebody sits on
  win:v=>v.vox([['x','o',1.2,1.35,.1,.06],['x','o',1.25,1.4,.1,.06],['m','a',1.2,1.7,.18],['a','m',1.7,1,.24]],{f:86,g:.65,rough:.75,size:1.3})},
 cat:{hi:v=>v.vox([['i','a',.95,1.5,.14],['a','u',1.5,.85,.2]],{f:500,g:.3,rough:.04,breath:.08,size:.74}).tone({f:520,f2:900,t:.13,g:.07,a:.02}),
  down:v=>v.vox([['m','i',.8,1.55,.09],['i','a',1.55,1.25,.1],['a','u',1.25,.5,.34]],{f:470,g:.4,rough:.12,breath:.1,size:.76}),                                   // this will be reported
  win:v=>v.vox([['m','x',.42,.46,.3],['i','a',1,1.7,.12],['a','i',1.7,1.35,.24]],{f:480,g:.4,rough:.3,breath:.12,size:.76})},
 bunny:{hi:v=>peep(peep(v,0,1400,1950),.1,1650,2300,.06,.22).noise({f:5200,q:3,t:.02,g:.12,delay:.19}),
  down:v=>{peep(v,0,2300,1700,.06);peep(v,.09,1900,1350,.07);peep(v,.19,1500,620,.26,.26);peep(v,.52,900,1300,.04,.16)},                                            // and one hiccup
  win:v=>{for(let i=0;i<5;i++)peep(v,i*.085,1250+i*190,1650+i*250,.05,.22);peep(v,.47,2300,3000,.14,.24)}},
 fox:{hi:v=>v.vox([['a','i',1,1.8,.09,.06],['a','i',1.15,2,.08]],{f:540,g:.5,rough:.25,breath:.2,size:.72}).noise({f:2600,q:1.5,t:.03,g:.12}),
  down:v=>v.vox([['a','i',1.5,1.9,.07,.05],['i','a',1.85,1.3,.16],['a','o',1.3,.6,.26]],{f:480,g:.45,rough:.2,breath:.25,size:.74}),
  win:v=>v.vox([['a','e',1,1.35,.06,.05],['a','e',1.1,1.45,.06,.05],['a','e',1.2,1.6,.06,.05],['a','i',1.3,2.1,.2]],{f:470,g:.45,rough:.3,breath:.25,size:.73})},
 panda:{hi:v=>chew(v,0).noise({f:2100,q:2,t:.03,g:.34,delay:.09}).vox([['m','u',1.05,.75,.2]],{f:175,g:.6,rough:.1,breath:.35,size:1.25,delay:.15}),
  down:v=>v.noise({f:3100,q:2.5,t:.016,g:.6}).tone({type:'triangle',f:820,f2:560,t:.04,g:.3}).vox([['x','u',1.3,1.15,.14],['u','u',1.15,.55,.42]],{f:175,g:.6,rough:.08,breath:.8,size:1.2,delay:.09}),   // the bamboo breaks. Sigh
  win:v=>{for(const d of[0,.13,.26])chew(v,d,1.1);v.vox([['m','m',1.1,1.15,.1,.04],['m','a',1.4,1.1,.26]],{f:180,g:.65,rough:.08,breath:.25,size:1.2,delay:.4})}},
 frog:{hi:v=>v.vox([['o','x',1,1.15,.09,.045],['e','i',1.35,1.9,.11]],{f:104,g:.62,rough:1,size:1.05,a:.006}).tone({type:'square',f:112,f2:150,t:.08,g:.08,lp:900}).tone({type:'square',f:150,f2:215,t:.1,g:.08,delay:.135,lp:1300}),
  down:v=>v.vox([['e','i',1.9,1.5,.08,.05],['o','x',1.3,1,.1,.07],['o','m',.95,.55,.26]],{f:104,g:.65,rough:1,size:1.1,a:.006}).tone({f:300,f2:120,t:.09,g:.3,delay:.56}),          // croak, backwards, and a drop
  win:v=>v.vox([['o','x',1,1.1,.07,.03],['e','i',1.3,1.7,.08,.08],['o','x',1.1,1.2,.07,.03],['e','i',1.45,2,.08,.08],['o','x',1.2,1.35,.08,.03],['e','i',1.6,2.4,.18]],{f:104,g:.62,rough:1,size:1.05,a:.006})},
 duck:{hi:v=>reed(reed(v.vox([['A','x',1.25,.9,.11,.05],['A','x',1.15,.75,.15]],{f:300,g:.5,rough:.7,breath:.05,size:.78,a:.006}),0,420,300,.11),.16,400,255,.15),
  down:v=>{v.vox([['A','x',1.45,1.1,.1,.06],['A','x',1.1,.8,.11,.09],['A','m',.8,.42,.26]],{f:290,g:.52,rough:.75,breath:.08,size:.8,a:.006});reed(v,0,430,330,.1);reed(v,.16,330,240,.11);reed(v,.36,240,125,.24)},   // three quacks and no battery
  win:v=>{v.vox([['A','x',1.05,.95,.07,.05],['A','x',1.15,1.05,.07,.05],['A','x',1.3,1.15,.07,.06],['A','e',1.55,1.15,.27]],{f:300,g:.52,rough:.7,breath:.05,size:.78,a:.006});reed(v,.37,470,345,.27)}},
 croc:{hi:v=>clap(v.vox([['x','a',.9,1.1,.2]],{f:62,g:.5,rough:1,breath:.5,size:1.4}).noise({f:420,f2:700,q:.8,t:.2,g:.26,a:.05}),.23),
  down:v=>{clap(v,0);clap(v,.11,.8);clap(v,.2,.5);v.vox([['a','o',1.6,1.2,.14],['o','m',1.2,.65,.32]],{f:70,g:.6,rough:.9,breath:.5,size:1.35,delay:.26}).tone({f:250,f2:95,t:.1,g:.35,delay:.72})},                      // snap, snap, gulp
  win:v=>{for(const d of[0,.2,.4])clap(v,d,.9);v.vox([['x','a',1,1.7,.18],['a','a',1.7,1.35,.24]],{f:68,g:.65,rough:1,breath:.45,size:1.35,delay:.5})}},
 dog:{hi:v=>v.vox([['u','a',1.1,1.35,.05],['a','o',1.35,.7,.1]],{f:215,g:.6,rough:.55,breath:.3,size:1.02,a:.006}).noise({f:1100,f2:350,q:.8,t:.06,g:.24}).thump(.3,150,.08),
  down:v=>v.vox([['a','i',1.9,2.3,.06,.05],['u','o',1.5,1.65,.12],['o','u',1.65,.75,.32]],{f:215,g:.55,rough:.12,breath:.25,size:1}),                             // yip, and then all the sadness of a closed fridge
  win:v=>v.vox([['u','a',1.2,1.45,.04],['a','o',1.45,.8,.08,.07],['u','a',1.25,1.5,.04],['a','o',1.5,.85,.08,.08],['a','u',1.3,2,.12],['u','u',2,1.7,.3]],{f:215,g:.6,rough:.35,breath:.25,size:1,a:.006})}};
/** Made equally loud by measuring all thirty (K-weighted, .1 s): what each needs, [hi, down, win]. */
const EVEN={human:[1.05,.69,.55],bear:[1.3,1.01,1.45],cat:[.74,.89,.65],bunny:[2.6,1.5,2],fox:[.81,.65,.67],panda:[1.22,.62,1.19],frog:[1.11,1.15,1.18],duck:[.86,.82,.77],croc:[1.79,1.26,1.28],dog:[.81,.58,.84]};
/** Whose voice this toy has. */
export const voiceOf=a=>{const r=a?.look?.race||String(a?.char||'').toLowerCase();return LINES[r]?r:'human'};
/** Plays a line into a Voice. what: hi · down · win. */
export function speak(v,race,what='hi'){const r=LINES[race]?race:'human';v.g.gain.value*=(EVEN[r]||[1,1,1])[['hi','down','win'].indexOf(what)]||1;LINES[r][what](v);return v}
/** In menus: this is what I sound like. */
export const voice=(race,vol=.75)=>playFn(v=>speak(v,race),{bus:'ui',vol});
export const CAST=Object.keys(LINES);
