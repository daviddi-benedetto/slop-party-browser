// What the cast has to say. Every species has a voice of its own and three short lines, no words, half a second each:
//   hi = a greeting (wardrobe, the toy on the menu's island, a friend who is back on their feet) · down = knocked out, more offended than hurt · win = on top of the podium
// voice(race) for menus; in a match combat.js decides who may speak (talk): one toy at a time, never at every hit. All of it is synthesised here: no recordings, nobody's voice, no memory.
// Below that: what they say because of who they ARE (look.temper): hums, huffs, giggles, yawns, tuts. bus.emit('voice',{a,temper,what}) from anywhere, or utter(a,what).
import {playFn,actx} from '../audio.js';import {bus} from '../util.js';import {G} from '../game/state.js';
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
export const voice=(race,vol=.75)=>{const t=now();if(t-poked<.3||mouths(t)>1)return;poked=t;till.push(t+.6);playFn(v=>speak(v,race),{bus:'ui',vol})};
export const CAST=Object.keys(LINES);

// ---- six characters (look.temper) -----------------------------------------------------------------------------------------
/* One little song for everybody, sung by ten different throats: a line is written once for each character, THROAT says who sings it (race), BODY how big the chest is (look.build), and the name gives everybody a pitch of their own.
 So a posh frog and a posh bear have the same manners and nothing else in common. */
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),rnd=(a,b)=>a+Math.random()*(b-a);
/** f = where it speaks, Hz · size of the head · rough = growl · breath · also(v,f,f2,t,delay,open) = what else rings when it opens its mouth. */
const THROAT={human:{f:165,size:1,rough:.05,breath:.14},
 bear:{f:84,size:1.34,rough:.55,breath:.2,also:(v,f,f2,t,d)=>v.tone({f,f2,t,g:.22,a:.03,delay:d})},
 cat:{f:470,size:.75,rough:.04,breath:.08,also:(v,f,f2,t,d)=>v.tone({f,f2,t,g:.09,a:.02,delay:d})},
 bunny:{f:640,size:.6,rough:0,breath:.12,also:(v,f,f2,t,d)=>v.tone({f:f*2,f2:f2*2,t,g:.17,a:.008,delay:d})},
 fox:{f:340,size:.82,rough:.36,breath:.42,also:(v,f,f2,t,d,o)=>o&&v.noise({f:2600,q:1.5,t:.03,g:.12,delay:d})},
 panda:{f:178,size:1.24,rough:.06,breath:.5},
 frog:{f:104,size:1.05,rough:1,breath:.12,also:(v,f,f2,t,d)=>v.tone({type:'square',f:f*1.07,f2:f2*1.07,t,g:.08,a:.006,lp:1100,delay:d})},
 duck:{f:285,size:.78,rough:.65,breath:.05,also:(v,f,f2,t,d)=>v.tone({type:'sawtooth',f:f*1.4,f2:f2*1.36,t:t*.9,g:.12,a:.008,lp:2400,delay:d})},
 croc:{f:64,size:1.4,rough:.9,breath:.45},
 dog:{f:225,size:1.06,rough:.4,breath:.34,also:(v,f,f2,t,d,o)=>o&&v.noise({f:1100,f2:420,q:.8,t:.05,g:.16,delay:d})}};
const BODY={tiny:[1.17,.9],slim:[1.04,.97],regular:[1,1],round:[.93,1.06],pear:[.95,1.04],chunky:[.91,1.08],buff:[.87,1.12]};
/** How each character bends the throat it has: [pitch, size, rough, breath, tremble]. */
const BEND={sunny:[1.1,.96,-.05,0],grumpy:[.8,1.06,.42,0],shy:[1.2,.93,-.2,.5,{f:7,d:.024}],cocky:[.88,.98,.16,-.05],sleepy:[.93,1.05,-.15,.62],posh:[1,1.15,-.14,-.1,{f:5.4,d:.022}]};
// Small things a face does. All take (voice, start, how big the head is).
const huff=(v,d,k=1,g=.42,t=.15)=>v.noise({f:950/k,f2:380/k,q:.7,t,g,delay:d,a:.012}).noise({type:'highpass',f:2600,t:t*.6,g:g*.22,delay:d,a:.01}),           // air out of a nose
 tsk=(v,d,k=1,g=1.1)=>v.noise({f:3600/k**.5,q:2.6,t:.03,g,delay:d}).tone({f:2100/k**.5,f2:1250/k**.5,t:.022,g:g*.45,delay:d}),                               // tongue off the teeth
 sniff=(v,d,k=1,g=.2)=>v.noise({f:1900/k,f2:3300/k,q:1.1,t:.1,g,delay:d,a:.055}),
 gasp=(v,d,k=1,g=.2,t=.2)=>v.noise({f:650/k,f2:1700/k,q:.9,t,g,delay:d,a:t*.6}),
 sigh=(v,d,k=1,t=.6,g=.3)=>v.noise({type:'lowpass',f:1500/k,f2:260/k,t,g,delay:d,a:.09}),
 zzz=(v,d,k=1)=>v.tone({f:1150/k,f2:760/k,t:.24,g:.045,delay:d,a:.05});                                                                                      // the little whistle at the end of a snore
/** [melody as in Voice.vox, what the face does (voice, size), bend: {rough,breath,size,shake,at:start}]. m = mouth shut: most of what people say to a new hat is said that way. */
const SAY={
 sunny:{move:[[[['m','m',1,1.02,.1,.03],['m','m',1.33,1.37,.22]]],                                                                                              // two notes of a song
   [[['u','o',1.05,1.5,.2],['o','u',1.5,1.32,.12]]],[[['i','e',1.45,1.38,.055,.045],['i','e',1.55,1.42,.055,.045],['i','a',1.7,1.3,.13]]]],
  poke:[[[['i','i',1.25,1.85,.09,.03],['e','i',1.65,1.45,.06,.04],['i','e',1.7,1.3,.11]]],[[['m','a',1.05,1.6,.1],['a','a',1.6,1.2,.15]]]],
  win:[[[['a','a',1,1.02,.1,.04],['a','a',1.26,1.28,.1,.04],['a','A',1.5,1.56,.34]],0,{shake:{f:6,d:.018}}],[[['u','i',1.05,1.95,.24],['i','a',1.95,1.4,.2,.05],['i','a',1.6,1.3,.11]]]],
  ko:[[[['u','o',1.15,1.95,.12],['o','u',1.95,.8,.27,.07],['m','m',1,1.3,.13]]],[[['o','u',1.1,.68,.17,.13],['i','e',1.4,1.3,.055,.05],['i','e',1.5,1.15,.1]]],[[['a','o',1.7,1.1,.14],['o','u',1.1,.62,.3,.05],['m','m',1.2,1.5,.09]]]],
  sigh:[[[['o','a',1,1.62,.26],['a','o',1.62,1.15,.2]]],[[['m','m',1.3,1.36,.09,.03],['m','a',1.5,1.08,.3]]]]},
 grumpy:{move:[[[['m','m',1.02,.84,.16]],(v,k)=>huff(v,.15,k)],[[['m','x',.92,1.06,.15],['x','m',1.06,.76,.22]],0,{rough:.2}],[[['m','m',1.1,1,.1,.07],['m','m',.9,.76,.2]]]],
  poke:[[[['e','x',1.18,.82,.13]],(v,k)=>huff(v,.15,k,.34)],[[['x','m',.78,1.12,.24]],0,{rough:.6}]],
  win:[[[['m','m',.95,1.14,.17,.1],['m','x',1.14,.82,.17]]],[[['x','e',1,.92,.08,.12],['x','e',.94,.8,.13]],(v,k)=>huff(v,.36,k,.3)]],                          // it is a laugh. Nobody may know
  ko:[[[['A','o',1.22,.95,.16],['o','m',.95,.58,.3]],(v,k)=>huff(v,.46,k,.36,.2)],[[['m','a',1.28,1.12,.08],['a','x',1.12,.68,.22]]],[[['m','x',1,.9,.1,.02],['o','m',1.04,.85,.1,.02],['u','x',.93,.8,.1,.02],['m','m',.86,.62,.22]]]],
  sigh:[[[['a','u',1.05,.58,.56]],(v,k)=>sigh(v,0,k,.66),{breath:.55,rough:-.25}],[[['m','m',.98,.68,.36]],(v,k)=>huff(v,.33,k,.4,.26),{breath:.2}]]},
 shy:{move:[[[['m','m',1.06,1.36,.14]]],[[['i','i',1.4,1.85,.075]]],[[['x','m',1.1,1,.1,.05],['m','m',1,.9,.22]]]],
  poke:[[[['i','i',1.6,2.2,.065,.07],['m','u',1.3,.98,.15]]],[[['m','m',1.5,1.4,.055,.05],['m','m',1.6,1.46,.055,.05],['m','m',1.55,1.25,.11]],(v,k)=>{for(const d of[.05,.155,.27])v.noise({f:2300/k,q:1.2,t:.045,g:.13,delay:d,a:.012})}]],
  win:[[[['o','o',1.05,1.5,.13,.14],['i','m',1.7,1.6,.06,.05],['i','m',1.75,1.45,.1]]],[[['m','m',1.12,1.18,.1,.04],['m','i',1.42,1.72,.2]]]],
  ko:[[[['o','u',1.2,.84,.19,.1],['m','m',.96,.8,.17]]],[[['u','u',1.45,1.62,.1,.03],['u','m',1.55,.86,.34]],0,{shake:{f:7.5,d:.045}}],[[['i','i',1.55,2.1,.06,.06],['u','m',1.1,.66,.22]]]],
  sigh:[[[['u','o',1.12,1.45,.2],['o','u',1.45,1,.26]],0,{breath:.3}],[[['m','m',1.15,1.38,.18]],(v,k)=>sniff(v,0,k),{at:.15}]]},
 cocky:{move:[[[['e','x',1.05,.88,.1,.07],['m','m',.9,1.28,.22]]],[[['m','m',1,1.34,.17]],(v,k)=>tsk(v,0,k),{at:.12}],[[['o','o',1.06,.98,.07,.05],['o','o',1.12,1,.07,.05],['o','a',1.22,.84,.17]]]],
  poke:[[[['x','e',1.15,1.55,.11]],(v,k)=>tsk(v,.2,k)],[[['m','m',.96,.82,.14]],(v,k)=>tsk(tsk(v,0,k),.13,k),{at:.26}]],
  win:[[[['a','a',1.5,1.36,.1,.05],['a','a',1.32,1.2,.08,.05],['a','a',1.12,.98,.16]]],[[['o','a',.95,1.6,.25],['a','a',1.6,1.66,.13],['a','o',1.66,.92,.24]]]],
  ko:[[[['u','A',1,2,.17,.05],['A','e',1.8,1.45,.13]]],[[['a','a',1.5,1.62,.13],['a','u',1.62,.52,.36]]],[[['m','x',.95,.74,.2]],(v,k)=>huff(v,0,k,.4,.1),{at:.11}]],
  sigh:[[[['m','m',.92,.86,.19,.04],['m','m',1,1.44,.26]]],[[['u','o',1.05,1.6,.17],['o','a',1.6,1.05,.21]],(v,k)=>tsk(v,.44,k,.9)]]},
 sleepy:{move:[[[['x','a',.85,1.45,.32],['a','o',1.45,.76,.34]],0,{breath:.3,a:.12}],[[['m','m',.95,1,.2],['m','x',1,.7,.32]]],[[['x','m',.74,.76,.28]],(v,k)=>zzz(v,.34,k),{rough:.7,breath:.4,a:.1}]],
  poke:[[[['m','m',.8,.78,.1,.05],['x','e',1.1,1.72,.13]]],[[['m','a',.9,1.06,.15],['a','m',1.02,.68,.26]]]],
  win:[[[['x','a',.95,1.6,.36],['a','o',1.6,1.1,.16],['o','m',1.1,.76,.24]],0,{a:.1}],[[['m','m',.95,1.32,.14,.18],['m','m',1.15,.82,.38]]]],
  ko:[[[['o','u',1.1,.58,.36,.08],['x','m',.68,.64,.26]],(v,k)=>zzz(v,.74,k)],[[['a','o',1.32,.58,.58]],0,{a:.1}],[[['m','m',.92,.8,.1,.1],['x','u',.96,.58,.42]],(v,k)=>sigh(v,.2,k,.5,.2)]],
  sigh:[[[['m','m',.85,.82,.1,.06],['m','e',1,1.55,.17]]],[[['x','u',1,.6,.5]],(v,k)=>sigh(v,0,k,.6,.24),{a:.1}]]},
 posh:{move:[[[['m','m',1.24,1.25,.1,.05],['m','m',1,1.02,.32]]],[[['x','m',.86,.8,.07,.05],['x','m',.9,.82,.07,.05],['e','m',1.12,1,.18]],0,{rough:.3}],[[['m','m',1.12,.94,.17]],(v,k)=>tsk(tsk(v,0,k,.95),.15,k,.95),{at:.29}]],
  poke:[[[['o','o',1.3,1.8,.11,.05],['o','m',1.5,1.06,.22]]],[[['m','m',1.2,1.5,.15]],(v,k)=>sniff(v,.17,k,.26)]],
  win:[[[['o','o',1.22,1.15,.1,.06],['o','o',1.12,1.05,.1,.06],['o','o',1.02,.95,.22]]],[[['m','a',1,1.5,.17],['a','a',1.5,1.51,.38]],0,{shake:{f:5.6,d:.032}}]],                 // an opera of one note
  ko:[[[['o','o',1.2,1.7,.16],['o','a',1.7,1.62,.17],['a','u',1.62,.68,.38]],0,{shake:{f:5.6,d:.03}}],[[['A','x',1.42,1.1,.1,.09],['m','m',1.12,.88,.21]],(v,k)=>huff(v,.39,k,.34)],[[['u','u',1.55,1.06,.32]],(v,k)=>gasp(v,0,k),{at:.2}]],
  sigh:[[[['m','m',1,1.27,.17],['m','m',1.27,.92,.28]]],[[['m','m',1.12,1.14,.24]],(v,k)=>sniff(v,0,k,.26),{at:.16}]]}};
/** Made equally loud by measuring all 720 (K-weighted, .1 s): one letter for each line in the order of SAY, 1 dB from one to the next. */
const EVEN2={human:'lmnmljhnokkpsuspvsqoptqrpksjlkjkmknnqtnoqomonspllqumrksoloronrqnmkkjoklp',
 bear:'tpqqooomqonquussutsrstrsssqrsntoqsprstrrtrpqpusonsupsnrppqsrotqosnnmporq',
 cat:'hejgjjedhdekmrlmslmlmolljhiikehffieikkkmkkkimpkfhisknfimhlinjkjeiegbjfii',
 bunny:'heifhgecfcdklrlnrllmlmklihihjdhfdieijkjkkkkflpjfiisimdiijlimijidicfaicih',
 fox:'kgmjkkgglmknptpptpplnsoqkjkjljjkikfjnnmosmiojsnlhkulqhknkmllkpkgklmekhkk',
 panda:'jlmiliggnjimutupvtpnospukikjlljnikljpqmnunlllspljoslqjlkknrojrjjkkhfjfjj',
 frog:'vrrsqqpptqpuwxwtxwurtvtvuuttwqvqsuruuwstwtqrrwvrquxrwptsrsvttwtqvqposptt',
 duck:'lmoklkihpljovuvquuroptqumkmlmnlojlmlrsopwpnnnurnlpumsknmmpspltlkmmihlhll',
 croc:'srssrrprtqquxyvuyyvsuxvwuqvvurtsrvqtwwtuxvrssywrquxsxqvtrtvtuwvqtqqotpsu',
 dog:'kjnjjihhominuttputqopsqukjkkmmkljkkkqqmnvolnntpmlmumrillmppokslillifkgkk'};
export const TEMPER_LINES=SAY;const PLACE={};{let n=0;for(const t in SAY)for(const w in SAY[t]){PLACE[t+w]=n;n+=SAY[t][w].length}}
const length=syl=>syl.reduce((t,y)=>t+y[4]+(y[5]||0),0);
/** What character a toy has (none = sunny). */
export const temperOf=(a,t)=>SAY[t]?t:SAY[a?.look?.temper]?a.look.temper:'sunny';
/** Sings line i of `what` into a Voice for toy a ({look,name,char}); answers how long it takes, s. One past the last = what its race always said when it was down or had won (the sunny ones still do). */
export function sing(v,a,temper,what,i){const L=SAY[temper][what][i],race=voiceOf(a);if(!L){speak(v,race,OWN[what]);return .75}const[syl,face,o={}]=L,T=THROAT[race],B=BODY[a?.look?.build]||BODY.regular,M=BEND[temper],at=o.at||0;let n=0;for(const c of String(a?.name||a?.look?.name||''))n+=c.charCodeAt(0);
 const f=T.f*M[0]*B[0]*(1+(race==='human'?.07:.03)*(n%7-3)),k=T.size*M[1]*B[1]*(o.size||1);v.g.gain.value*=10**(((EVEN2[race]?.charCodeAt(PLACE[temper+what]+i)||112)-112.5)/20);
 v.vox(syl,{f,g:.6,size:k,rough:clamp(T.rough+M[2]+(o.rough||0),0,1),breath:clamp(T.breath+M[3]+(o.breath||0),0,1),shake:o.shake||M[4]&&{f:M[4].f*rnd(.94,1.06),d:M[4].d},delay:at,a:o.a||.02,sung:1});
 if(T.also){let t=at;for(const y of syl){T.also(v,f*y[2],f*y[3],y[4],t,y[0]!=='m');t+=y[4]+(y[5]||0)}}
 if(face)face(v,k);const end=at+length(syl);if(race==='croc'&&syl.at(-1)[0]!=='m')clap(v,end+.02,.7);return end}

// ---- who may speak --------------------------------------------------------------------------------------------------------
const REST=4,OWN={ko:'down',win:'win'},rested=new Map(),spoke=new Map(),now=()=>actx()?.currentTime||0;let till=[],poked=-9,shut=0;const queue=new Set();
const mouths=t=>(till=till.filter(e=>e>t)).length;
/** The line of that kind which has rested longest; none comes back within 4 s, whoever says it. -1 = nothing to say. */
export function lineOf(temper,what){const t=now();const n=SAY[temper][what]?.length;let i=-1,b=t-REST;for(let k=0;k<(n&&temper==='sunny'&&OWN[what]?n+1:n||0);k++){const x=rested.get(temper+what+k)??-99-Math.random()*50;if(x<b){b=x;i=k}}if(i>=0)rested.set(temper+what+i,t);return i}
const LOUD={move:.5,poke:.75,win:.9,ko:.75,sigh:.68};
/** In the menu, the lobby and on the podium: toy `a` (anything with a look) says something because of who it is. what: move · poke · win · ko · sigh. At most two speak at once and nobody twice in a row;
 *  small talk (move) waits for silence, and each toy keeps it to once in 9 s; whoever is poked again and again runs out of answers and sighs. true = you hear it. */
export function utter(a,what,{temper,seat,vol=1}={}){const c=actx();if(!c||!a||c.state!=='running')return false;const o={look:a.look||a.want?.look||{},char:a.char||a.want?.char,name:a.name||''},w=temperOf(o,temper),me=(o.name||o.look.name)+voiceOf(o)+w,t=c.currentTime;if(!SAY[w][what])return false;
 if(t<shut){if(what==='move'||queue.size>1||queue.has(me))return false;setTimeout(()=>utter(a,what,{temper,seat,vol}),(shut-t)*1000+30+queue.size*600);queue.add(me);return true}
 const last=spoke.get(me+what)??-99;if(t<(spoke.get(me)??0)||t-last<(what==='move'?9:what==='poke'?0:REST)||mouths(t)>(what==='move'?0:1)||what==='poke'&&t-poked<.3)return false;
 let k=what,i=lineOf(w,k);if(what==='poke')for(const o of['move','sigh'])if(i<0)i=lineOf(w,k=o);if(i<0)return false;let end=.4;playFn(v=>{v.g.gain.value*=LOUD[what];end=sing(v,o,w,k,i)},{bus:'ui',vol,seat,life:2});till.push(t+end+.05);spoke.set(me,t+end+.15);spoke.set(me+what,t);if(what==='poke')poked=t;if(spoke.size>90)spoke.clear();return true}
/** The fanfare first: for so many seconds nobody speaks; the first two who wanted to do it right after. */
export function hold(s){shut=now()+s;queue.clear()}
bus.on('menu',()=>{shut=0});
bus.on('voice',e=>{if(e?.what&&!(e.a?.pos&&(G.phase==='play'||G.phase==='countdown')))utter(e.a,e.what,e)});                                                     // in a match: combat.js
