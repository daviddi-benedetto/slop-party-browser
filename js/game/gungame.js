// Gun Game: one gun after the other. Every knockout hands you the next one at once; whoever scores with the last one, the spear, has won. The rules of match.js for a mode with its own file (contextOf there) and `race` in modes.js: the news, the lead and the way your match went are those of Chaos.
// Your rung is simply your knockouts (a.kos): the strip on top, the table, the results and the wire (js/net/sync.js) all count it already. The knife (melee key) puts its victim one gun back, and so does knocking yourself out.
// No cards and no weapon circles (shrine.js shows them in Chaos only). Online every browser counts for itself, the owner of a toy hands it its gun, the host has the last word.
import {bus} from '../util.js';import {G} from './state.js';import {WEAPONS} from '../weapons/index.js';
/** All the guns in their order: something plain to begin with, the silly ones in between, strong and weak in turn so nobody is stuck for long, the big ones towards the end, a blade last. A new gun that is missing here stands before the last one. */
export const LADDER=['PewPistol','PlasmaRifle','PumpShotgun','Twins','Magnum','PopcornSMG','NosyNeighbour','Flamethrower','AssaultRifle','ThrowingKnives','RocketLauncher','StaticCling','SweetSlice','Tripler','GumballCannon','Minigun','BananaBlaster','FrostStaff','Sticky','Smoothie','CourtOrder','StormStaff','PirateCannon','FlameStaff','Cluster','FlyingSaucers','Vortex','Spear'];
const BACK=1.6,LATE=.7;                                                // seconds down · how long the wrong gun may stay in a hand before we hand out the right one (online the host's count comes a moment late)
const dice=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/** The guns of one match: all of them, or n: the first, the last, and one out of every stretch in between, so a short ladder tells the same story with other guns every time. The same seed gives the same ladder in every browser. */
export function ladder(n,seed=Math.random()*2**31|0){const all=LADDER.filter(id=>WEAPONS[id]),last=all.pop();for(const id in WEAPONS)if(id!==last&&!all.includes(id))all.push(id);all.push(last);
 if(!(n>1)||n>=all.length)return all;const mid=all.slice(1,-1),r=dice(seed),k=mid.length/(n-2),L=[all[0]];for(let i=0;i<n-2;i++){const p=Math.ceil(i*k-1e-9),q=Math.max(p+1,Math.ceil((i+1)*k-1e-9));L.push(mid[p+Math.floor(r()*(q-p))])}L.push(last);return L}

// In Chaos the rivals catch up with cards. There are none here, so they aim part of the way like the next level (KEEN), and wholly like it, two at a time, while a person is ahead of them all: that keeps the matches close and the chances near those of Chaos (tools/tests/gungame.mjs time). How hard they hit stays with the level. On Hard they are left as they are until somebody is three guns ahead: a casual hand has to win one match in ten there too.
const KEEN={easy:.8,normal:.8,hard:0},AHEAD={easy:1,normal:1,hard:3},NEXT={easy:'normal',normal:'hard',hard:'brutal'},keen={};
const mix=(p,q,n)=>Object.fromEntries(Object.entries(p).map(([k,v])=>[k,k==='polite'||k==='dmg'||k==='crowd'&&n<1?v:Array.isArray(v)?v.map((x,i)=>x+(q[k][i]-x)*n):typeof v==='number'?v+(q[k]-v)*n:v]));
function sharp(b,all){const T=ctx.mods.bot?.TUNE,p=T?.[b.level],q=T?.[NEXT[b.level]];if(p&&q)b.t=(keen[b.level]||=[mix(p,q,KEEN[b.level]),mix(p,q,1)])[all?1:0]}
/** Is a person that far ahead of every rival? */
function runaway(){let p=0,r=0;for(const a of G.actors)if(a._m)a.isMe||a.person?p=Math.max(p,a.kos):r=Math.max(r,a.kos);return p-r>=(AHEAD[G.match?.difficulty]||1)}
let ctx=null,L=[],off=new Map();
const at=n=>L[Math.max(0,Math.min(L.length-1,n|0))],soon=a=>off.set(a,9);
/** soon: in this very step, but after the shot that did it is done with its gun (combat.js is still in the middle of it when 'ko' arrives).
 * hand: the gun of this rung in the hand: with its equip move, its sound and its name. */
function hand(a){off.delete(a);const id=at(a.kos);a.gun=id;if(a.weapon.def?.id===id)return false;a.slots=[];ctx.arm(a,id);return true}
/** Up or down: the HUD, the sounds and the pictures listen to 'rung' {a, n: guns behind you, of, id, up}. */
const told=(a,up)=>bus.emit('rung',{a,n:a.kos,of:L.length,id:at(a.kos),up});
/** No longer one knockout short: the last point may be called again. */
function slip(a){const m=ctx.match;if(!m._called.delete(a.id))return;m.points=m.points.filter(p=>p!==a);if(m.point===a)m.point=m.points[0]||null}
function lower(v){if(v.kos<1)return false;v.kos--;slip(v);told(v,false);return true}
/** Whoever has the most now. A lead that was lost to the knife is news only when somebody else takes it. */
function lead(){const m=ctx.match;if(!m.leader)return;let b=m.leader;for(const a of G.actors)if(a._m&&a.kos>b.kos)b=a;m.leader=b}

export function start(o,c){ctx=c;off=new Map();const m=c.match;L=m.ladder=ladder(m.target,o.seed);m.target=L.length;for(const a of G.actors)if(a._m){a.cards=[];hand(a)}}
export function clear(){ctx=null;L=[];off.clear()}
export function step(dt){const all=runaway();for(const a of G.actors){if(!a._m||a.remote)continue;if(a.bot?.level&&!a.isMe)sharp(a.bot,all);
  if(!a.alive){a.respawn=Math.max(0,BACK-a._m.dead);if(a.respawn<=0){a.slots=[];ctx.revive(a,{gun:at(a.kos)})}continue}
  if(a.weapon.def?.id===at(a.kos)){if(off.size)off.delete(a);continue}
  const t=(off.get(a)||0)+dt;off.set(a,t);if(t>LATE)hand(a)}}
/** match.js has counted the knockout already. */
export function ko(e){const v=e.v,a=e.a&&e.a!==v&&e.a._m?e.a:null;
 if(!a){if(lower(v)){if(v.isMe)ctx.notice('One gun back','That was you',v.team,v);lead()}return}
 const was=a.kos-1;
 if(was===L.length-1&&e.def?.id!==L[was]){a.kos--;if(a.isMe)ctx.notice(`Only the ${WEAPONS[L[was]].name} counts now`,'',a.team,a)}      // a fire that was still burning, a rocket still in the air
 else{if(a.kos<L.length){if(!a.remote&&a.alive)soon(a);told(a,true)}ctx.score(a,v)}
 if(G.phase!=='play')return;
 if(e.kind==='melee'&&!e.def&&lower(v)){if(v.isMe)ctx.notice('One gun back',`${a.name} used the knife`,a.team,v);if(a.isMe)ctx.notice('One gun back',`for ${v.name}`,v.team,a);lead()}}
/** One knockout short (match.js calls it once per toy, again after a fall). */
export const point=(a,n,you)=>({text:'LAST WEAPON',sub:you?`One knockout with the ${WEAPONS[L.at(-1)].name} wins`:n>1?`${a.name} has it too. Next one wins`:`${a.name} is on it. The knife sends them back`});
/** How it went, in one line, where knockouts are guns. null = as in Chaos. */
export function story(m,tab,r){const w=tab[0],n=L.length-r.kos;if(r.rank===1){const q=tab[1];return q?{kind:'ahead',text:q.kos>=L.length-1?`${q.name} was on the last weapon too`:`${q.name} was stuck on the ${WEAPONS[at(q.kos)].name}`}:null}
 return{kind:'gun',text:n===1?`So close. The ${WEAPONS[L.at(-1)].name} was in your hand`:`You got as far as the ${WEAPONS[at(r.kos)].name}. ${w.kos-r.kos} more to go`}}
/** For the results: what they held at the end, and the guns of this match. */
export const over=()=>({ladder:L.slice()});
