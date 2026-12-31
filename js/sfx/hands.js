// What a reload sounds like, beat by beat. viewmodel.js calls out each beat of a gun's act the moment you see it; a weapon file may bring its own sound for a kind:
//   click:{out(v,d,w,n){v.noise({…,delay:d})…}}   v = Voice (audio.js), d = delay in s, w = weight .2 light .. 1.4 heavy, n = which beat of the act (0,1,2…): good for rising notes
import {lerp} from '../util.js';import {beatsOf} from '../game/reload.js';
export const HANDS={
 lift(v,d,w){v.noise({f:520,f2:1700/(.6+w),q:1.1,t:.11,g:.26,a:.03,delay:d}).tone({type:'triangle',f:190,f2:310,t:.05,g:.13,delay:d})},
 out(v,d,w){v.noise({f:lerp(3000,1900,w),q:3,t:.022,g:.5,delay:d}).tone({type:'square',f:lerp(560,330,w),f2:lerp(360,190,w),t:.032,g:.15,lp:2200,delay:d}).noise({f:900,f2:2100,q:1.6,t:.09,g:.2,delay:d+.02,a:.03})},
 pop(v,d,w){v.tone({f:lerp(330,190,w),f2:lerp(980,620,w),t:.06,g:.5,delay:d}).noise({f:2300,q:1.4,t:.03,g:.4,delay:d}).tone({type:'triangle',f:lerp(1900,1200,w),f2:lerp(1700,1100,w),t:.16,g:.13,delay:d+.012,fm:{f:34,d:60}}).thump(.3*w,170,.06,d)},        // cork and a spring that sings on
 in(v,d,w){v.noise({f:lerp(2300,1300,w),q:1.8,t:.032,g:.55,delay:d}).tone({type:'square',f:lerp(460,250,w),f2:lerp(260,130,w),t:.042,g:.2,lp:1900,delay:d}).thump(.3+.35*w,lerp(200,125,w),.085,d)},
 tick(v,d,w){v.noise({f:lerp(3700,2600,w),q:5,t:.014,g:.42,delay:d}).tone({type:'triangle',f:lerp(1500,950,w),f2:lerp(1100,700,w),t:.024,g:.14,delay:d})},
 rack(v,d,w){v.noise({f:1000,f2:2100,q:2,t:.06,g:.24,delay:d-.05>0?d-.05:d}).noise({f:lerp(2900,2000,w),q:2.2,t:.034,g:.6,delay:d}).tone({type:'square',f:lerp(330,220,w),f2:lerp(170,105,w),t:.055,g:.24,lp:1500,delay:d}).thump(.35+.3*w,lerp(190,140,w),.08,d)},
 slam(v,d,w){v.thump(.6+.45*w,lerp(180,96,w),.12+.08*w,d).noise({f:lerp(2300,1300,w),q:1.1,t:.04,g:.65,delay:d}).tone({type:'square',f:lerp(400,210,w),f2:lerp(210,105,w),t:.05,g:.22,lp:1800,delay:d}).sample('reload',{g:.75,rate:1.1-.3*w,delay:d}).noise({type:'lowpass',f:900,f2:200,t:.12,g:.3*w,delay:d})},
 shake(v,d,w){for(let i=0;i<3;i++)v.noise({f:lerp(2600,1500,w)*(1+.13*(i%2)),q:3,t:.02,g:.3-.05*i,delay:d+i*.045}).tone({type:'triangle',f:lerp(700,420,w)*(1+.1*(i%2)),t:.022,g:.1,delay:d+i*.045})},
 hiss(v,d,w){v.noise({type:'highpass',f:3400,f2:5200,t:.32,g:.26,a:.012,delay:d}).noise({f:1500,f2:700,q:.8,t:.2,g:.16,delay:d})},
 home(v,d,w){v.thump(.42+.45*w,lerp(205,104,w),.1+.07*w,d).noise({f:lerp(2600,1500,w),q:1.2,t:.03,g:.5,delay:d}).sample('reload',{g:.8,rate:1.15-.3*w,delay:d}).noise({f:lerp(3600,2300,w),q:2.5,t:.022,g:.4,delay:d+.05}).tone({type:'triangle',f:lerp(980,560,w),t:.04,g:.15,delay:d+.05})}};
const say=(v,def,kind,d,w,n)=>(def?.click?.[kind]||HANDS[kind]||HANDS.in)(v,d,w,n);
/** One beat, now. e = the event {def,kind,w,n}, W = weight of the class. */
export const beatSound=(v,e,W)=>say(v,e.def,e.kind,0,Math.min(1.4,W*(.55+.45*e.w)),e.n);
/** The whole act at once, for somebody else's gun close by. T = seconds. */
export function actSound(v,def,T,W){const B=beatsOf(def?.reload3d?def:PLAIN);B.list.forEach((b,i)=>say(v,def,b.kind,b.t*T,W*(.5+.4*b.w),i))}
const PLAIN={beats:[[.3,'out',.7],[.7,'in',1]]};
