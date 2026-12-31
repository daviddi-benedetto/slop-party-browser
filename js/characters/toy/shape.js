// The proportions of the whole cast: SHAPE[race][build] = {body, warp}. body goes into body(o) of body.js, warp into warpOf() of warp.js (what each number means stands at the top of that file).
// Numbers by Colette, from the black shapes of the style bible: each race is ONE big idea that can be told at 60 pixels without colour, and the seven builds bend that idea without losing it.
// How it works: IDEA is a race in the build it starts with in the menu, drawn by hand. BUILD is what a build does to anybody. Another build of a race = its idea x (BUILD wanted / BUILD it starts with), softened, kept within limits.
// Plain numbers only: runs in the worker and in Node (tools/tests can import it).
const BUILD={
 regular:{body:{},warp:{}},
 slim:{body:{bw:.87,belly:.9,chest:.9,arm:.85,leg:.86,hipw:.93},warp:{leg:1.16,trunk:1.05,shoulder:.92,hip:.92,depth:.9,arm:1.08,girth:.88,thigh:.88,foot:.97,head:.97,neck:.015}},   // a beanpole
 round:{body:{bw:1.14,belly:1.32,chest:.92,arm:1.08,leg:1.12,hipw:1.06},warp:{leg:.85,trunk:.97,shoulder:.95,hip:1.14,depth:1.2,arm:.96,girth:1.08,thigh:1.1,neck:-.01}},              // a ball with a face
 chunky:{body:{bw:1.16,belly:.98,chest:1.24,arm:1.22,leg:1.22,hipw:1.26},warp:{leg:.8,trunk:1,shoulder:1.2,hip:1.2,depth:1.02,girth:1.18,thigh:1.16,hand:1.1,foot:1.08,neck:-.018}},  // a block, straight sides
 pear:{body:{belly:1.13,chest:.85,arm:.92,leg:1.16,hipw:1.3},warp:{leg:.87,trunk:1.04,shoulder:.86,hip:1.26,depth:1.06,arm:.98,girth:.94,thigh:1.15,neck:.008}},                          // small shoulders, all the weight below
 buff:{body:{bw:1.04,belly:.86,chest:1.27,arm:1.28,leg:.97,hipw:.87},warp:{leg:.95,trunk:1.04,shoulder:1.32,hip:.92,depth:1.04,arm:1.08,girth:1.25,hand:1.18,foot:1.04,head:.91,neck:-.01}}, // a wedge
 tiny:{body:{bw:.95,belly:1.06,chest:.9,arm:.97,leg:.98},warp:{leg:.7,trunk:.78,shoulder:.9,hip:.97,arm:.83,hand:1.03,foot:1.08,head:1.34}}};                                           // half of it is head
const IDEA={
 // people: slim is where they start; arms and a neck, or they are bottles again
 human:{of:'slim',body:{bw:.92,belly:.95,chest:.95,arm:.9,leg:.92,hipw:.97},warp:{leg:1.12,trunk:1.03,shoulder:.97,hip:.95,depth:.96,arm:1.05,girth:.95,thigh:.93,hand:1.08,foot:1.1,head:1.07,neck:.012}},
 // a sofa that stood up: the head is small and has no neck, the back is a hill, forearms like cushions, hardly any legs
 bear:{of:'round',body:{bw:1.24,belly:1.3,chest:1.2,arm:1.32,leg:1.24,hipw:1.06},warp:{leg:.66,trunk:1.1,shoulder:1.32,hip:1.24,depth:1.16,arm:1.12,girth:1.3,thigh:1.12,hand:1.3,foot:1.2,head:.93,neck:-.035}},
 // an exclamation mark: a pear with skis for feet, a thin top, and all the height in the ears
 bunny:{of:'slim',body:{bw:.94,belly:1.02,chest:.8,arm:.84,leg:1.16,hipw:1.28},warp:{leg:.82,trunk:1.04,shoulder:.8,hip:1.24,depth:1.04,arm:.98,girth:.84,thigh:1.18,hand:1.12,foot:1.55,head:1.06,neck:.005}},
 // a question mark: a wide head on a thin stalk
 cat:{of:'regular',body:{bw:.84,belly:.94,chest:.86,arm:.82,leg:.84,hipw:1},warp:{leg:.98,trunk:1.04,shoulder:.83,hip:.88,depth:.92,arm:1.06,girth:.84,thigh:.86,hand:1.16,foot:1.12,tail:1.2,head:1.24,neck:.008}},
 // a doorman: chest first, no hips, big hands and feet he has not grown into
 dog:{of:'regular',body:{bw:1.02,belly:.9,chest:1.32,arm:1.12,leg:.9,hipw:.86},warp:{leg:1.08,trunk:1,shoulder:1.36,hip:.84,depth:1.08,arm:1.12,girth:1.14,thigh:.92,hand:1.32,foot:1.34,head:1.02,neck:0}},
 // a flame: big head, big tail, next to nothing in between
 fox:{of:'slim',body:{bw:.86,belly:.88,chest:.84,arm:.82,leg:.88,hipw:.98},warp:{leg:1.04,trunk:.95,shoulder:.84,hip:.92,depth:.94,arm:1,girth:.84,thigh:.9,hand:1.16,foot:1.06,tail:1.36,head:1.24,neck:0}},
 // a dumpling: the opposite of the bear, the head is wider than the body and sits right on it
 panda:{of:'chunky',body:{bw:1.14,belly:1.2,chest:1,arm:1.2,leg:1.24,hipw:1.12},warp:{leg:.6,trunk:.8,shoulder:1,hip:1.1,depth:1.12,arm:.82,girth:1.14,thigh:1.16,hand:1.14,foot:1.2,head:1.36,neck:-.03}},
 // a pancake: low and wide, thin arms with big hands, webbed feet far apart
 frog:{of:'tiny',body:{bw:1.2,belly:1.2,chest:1.08,arm:.82,leg:.86,hipw:.95},warp:{leg:.66,trunk:.68,shoulder:1.16,hip:1.42,depth:1.08,arm:1.12,girth:.78,thigh:.92,hand:1.4,foot:1.42,head:1.26,neck:-.03}},
 // a bathtub: a big tub of a belly that sticks out behind, a small head on a real neck, no legs to speak of
 duck:{of:'pear',body:{bw:1.12,belly:1.3,chest:.86,arm:.84,leg:.8,hipw:1.32},warp:{leg:.6,trunk:1.12,shoulder:.84,hip:1.3,depth:1.24,arm:.88,girth:.95,thigh:.85,hand:1.22,foot:1.4,tail:1.15,head:.94,neck:.05}},
 // a doorstop: shoulders, jaw and tail in one line, short bow legs
 croc:{of:'buff',body:{bw:1.12,belly:1.02,chest:1.34,arm:1.3,leg:1,hipw:.96},warp:{leg:.68,trunk:1.04,shoulder:1.38,hip:1.12,depth:1.12,arm:1.12,girth:1.28,thigh:1.06,hand:1.32,foot:1.24,tail:1.35,head:1.08,neck:-.03}}};
const BODY={bw:1,belly:1,chest:1,arm:1,leg:1,hipw:1},WARP={leg:1,trunk:1,shoulder:1,hip:1,depth:1,arm:1,girth:1,thigh:1,hand:1,foot:1,tail:1,head:1,neck:0},R=v=>Math.round(v*1000)/1000,lim=(v,a,b)=>R(v<a?a:v>b?b:v);
/** The idea of a race, taken over into another build: the build counts for .9 of what it says, the idea for .8, and only for .4 where the two pull in opposite directions (whoever picks a round cat wants a round cat; lengths stay, or the frog gets up). Heads change less: a race is known by its head. */
const KEEP=.8,AGAINST=.4,SOFT=.9,bend=(race,b)=>{const I=IDEA[race],A=BUILD[I.of],Z=BUILD[b],same=b===I.of,k=(p,q)=>((Z[p][q]??1)/(A[p][q]??1))**(q==='head'?.6:SOFT),own=(p,q)=>(I[p][q]??1)**(same||q==='head'||q==='tail'||q==='foot'||q==='hand'?1:(p==='body'||!/leg|trunk|arm/.test(q))&&((I[p][q]??1)-1)*(k(p,q)-1)<-1e-6?AGAINST:KEEP),o={body:{},warp:{}};for(const q in BODY)o.body[q]=lim(own('body',q)*k('body',q),.76,1.36);for(const q in WARP)o.warp[q]=q==='neck'?lim((I.warp.neck??0)+(Z.warp.neck??0)-(A.warp.neck??0),-.04,.055):lim(own('warp',q)*k('warp',q),q==='head'?.86:.6,q==='head'?1.44:q==='arm'?1.16:1.6);
 // the arms have to reach round a wide belly, and big feet must not stand on each other
 if(o.warp.arm<.66+.16*o.body.bw*o.body.belly)o.warp.arm=R(.66+.16*o.body.bw*o.body.belly);if(.105*(o.warp.hip-1)+.118<.078*o.warp.foot)o.warp.foot=R((.105*(o.warp.hip-1)+.118)/.078);return o};
export const BUILDS=Object.keys(BUILD),SHAPE=Object.fromEntries(Object.keys(IDEA).map(r=>[r,Object.fromEntries(BUILDS.map(b=>[b,bend(r,b)]))]));
/** The build each race starts with (look.js says the same). */
export const START=Object.fromEntries(Object.keys(IDEA).map(r=>[r,IDEA[r].of]));
/** How a build walks (puppet.js): sway = how far it rocks from foot to foot, bob = how high it bounces, beat = how many steps for the same way (short quick ones or long lazy ones; the feet never slide), arms = how much the shoulders swing against the hips. 1, 1, 1, 0 = nothing special. The race adds its own on top. */
const GAIT={regular:[1.1,1,1,.25],slim:[.6,1.25,.93,.35],round:[2.2,.85,1.05,0],chunky:[1.7,.75,.96,.5],pear:[2.3,1,1,0],buff:[.8,.75,.94,1],tiny:[1.3,1.35,1.1,.1]},OWN={duck:[1.2,1,1],bear:[1.15,.95,.97],panda:[1.15,1,1],croc:[1.25,.85,.97],frog:[1.1,1.3,1],bunny:[.9,1.4,1],dog:[1,1.2,1.03],cat:[.75,.85,.97],fox:[.8,1.05,1.03]};
export const walkOf=(race,build)=>{const g=GAIT[build]||GAIT.regular,o=OWN[race]||[1,1,1];return{sway:Math.min(2.6,g[0]*o[0]),bob:Math.min(1.6,g[1]*o[1]),beat:g[2]*o[2],arms:g[3]}};
export default SHAPE;
